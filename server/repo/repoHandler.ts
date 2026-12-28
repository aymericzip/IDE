/**
 * Read-through cache in front of GitHub, for public repositories only.
 *
 *   /api/repo/tree/<owner>/<repo>          files and folders, as JSON
 *   /api/repo/file/<owner>/<repo>/<path>   raw bytes of a file
 *
 * Visitors share these answers instead of each spending their own GitHub and
 * jsDelivr quota. `s-maxage` lets Cloudflare keep them at the edge.
 */
const ROUTE_PREFIX = '/api/repo/';

const NAME = /^[\w.-]+$/;

const CACHE_TTL_MS = 30 * 60 * 1000;
const MISSING_TTL_MS = 60 * 1000;
const MAX_CACHE_BYTES = 64 * 1024 * 1024;
/** Bounds the misses too, which hold no bytes. */
const MAX_CACHE_ENTRIES = 5000;
const MAX_FILE_BYTES = 5 * 1024 * 1024;
const FILE_TIMEOUT_MS = 10_000;
const TREE_TIMEOUT_MS = 45_000;

const FOUND_CACHE_CONTROL =
  'public, max-age=300, s-maxage=1800, stale-while-revalidate=86400, stale-if-error=86400';
const MISSING_CACHE_CONTROL = 'public, max-age=60';

/** `null` when GitHub says the repository or the file does not exist. */
type Content = Uint8Array<ArrayBuffer> | null;
type CacheEntry = { content: Content; expiresAt: number };

/** Ordered from the least to the most recently used. */
const cache = new Map<string, CacheEntry>();
const pending = new Map<string, Promise<Content>>();
let cacheBytes = 0;

const forget = (key: string): void => {
  cacheBytes -= cache.get(key)?.content?.byteLength ?? 0;
  cache.delete(key);
};

const remember = (key: string, content: Content): void => {
  forget(key);
  cache.set(key, {
    content,
    expiresAt: Date.now() + (content ? CACHE_TTL_MS : MISSING_TTL_MS),
  });
  cacheBytes += content?.byteLength ?? 0;

  for (const oldestKey of cache.keys()) {
    if (cacheBytes <= MAX_CACHE_BYTES && cache.size <= MAX_CACHE_ENTRIES) break;
    forget(oldestKey);
  }
};

/** Concurrent readers share one request, and an outage serves the old copy. */
const readThrough = async (
  key: string,
  load: () => Promise<Content>
): Promise<Content> => {
  const cached = cache.get(key);
  if (cached) {
    cache.delete(key);
    cache.set(key, cached);
    if (cached.expiresAt > Date.now()) return cached.content;
  }

  let request = pending.get(key);
  if (!request) {
    request = load()
      .then((content) => {
        remember(key, content);
        return content;
      })
      .finally(() => pending.delete(key));
    pending.set(key, request);
  }

  try {
    return await request;
  } catch (error) {
    if (cached?.content) return cached.content;
    throw error;
  }
};

const getServerToken = (): string | undefined =>
  process.env.GITHUB_TOKEN ?? process.env.GH_TOKEN;

const fetchGithubApi = (endpoint: string): Promise<Response> => {
  const token = getServerToken();
  return fetch(`https://api.github.com/repos/${endpoint}`, {
    headers: {
      Accept: 'application/vnd.github+json',
      'User-Agent': 'Intlayer-IDE',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    signal: AbortSignal.timeout(TREE_TIMEOUT_MS),
  });
};

const loadTree = async (repo: string): Promise<Content> => {
  // The server's token may read private repositories; visitors must not.
  if (getServerToken()) {
    const response = await fetchGithubApi(repo);
    if (response.status === 404) return null;
    if (!response.ok) throw new Error(`GitHub answered ${response.status}`);
    const data = (await response.json()) as { private?: boolean };
    if (data.private !== false) return null;
  }

  const response = await fetchGithubApi(`${repo}/git/trees/HEAD?recursive=1`);
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`GitHub answered ${response.status}`);

  const { tree = [] } = (await response.json()) as {
    tree?: { path: string; type: string }[];
  };
  // Hashes and URLs are most of the payload, and the IDE reads neither.
  return new TextEncoder().encode(
    JSON.stringify({ tree: tree.map(({ path, type }) => ({ path, type })) })
  );
};

const loadFile = async (repo: string, path: string): Promise<Content> => {
  const encodedPath = path.split('/').map(encodeURIComponent).join('/');
  // Sent without the token, so only public files can be read.
  const response = await fetch(
    `https://raw.githubusercontent.com/${repo}/HEAD/${encodedPath}`,
    { signal: AbortSignal.timeout(FILE_TIMEOUT_MS) }
  );
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`GitHub answered ${response.status}`);

  // Counted while reading: the announced length is that of the compressed body.
  const chunks: Uint8Array[] = [];
  let size = 0;
  for await (const chunk of response.body ?? []) {
    size += chunk.byteLength;
    if (size > MAX_FILE_BYTES) throw new Error('File too large to proxy');
    chunks.push(chunk);
  }

  const content = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    content.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return content;
};

type Route = { kind: 'file' | 'tree'; path: string; repo: string };

const parseRoute = (pathname: string): Route | null => {
  let segments: string[];
  try {
    segments = pathname
      .slice(ROUTE_PREFIX.length)
      .split('/')
      .map(decodeURIComponent);
  } catch {
    return null;
  }

  // Dot segments and encoded slashes would point at another GitHub endpoint.
  if (segments.some((part) => /^\.{0,2}$|\//.test(part))) {
    return null;
  }

  const [kind, owner, name, ...rest] = segments;
  if (!owner || !name || !NAME.test(owner) || !NAME.test(name)) return null;

  const repo = `${owner}/${name}`;
  if (kind === 'tree' && rest.length === 0) return { kind, path: '', repo };
  if (kind === 'file' && rest.length > 0) {
    return { kind, path: rest.join('/'), repo };
  }
  return null;
};

const respond = (
  body: Content | string,
  status: number,
  cacheControl: string,
  contentType = 'text/plain; charset=utf-8'
): Response =>
  new Response(body, {
    status,
    headers: {
      'Cache-Control': cacheControl,
      // Repository files are untrusted: never a page or script of this origin.
      'Content-Security-Policy': "default-src 'none'; sandbox",
      'Content-Type': contentType,
      'X-Content-Type-Options': 'nosniff',
    },
  });

export const isRepoRequest = (pathname: string): boolean =>
  pathname.startsWith(ROUTE_PREFIX);

export const handleRepoRequest = async (
  request: Request
): Promise<Response> => {
  if (request.method !== 'GET') {
    return respond('Method Not Allowed', 405, 'no-store');
  }

  const route = parseRoute(new URL(request.url).pathname);
  if (!route) return respond('Bad Request', 400, 'no-store');

  const { kind, path, repo } = route;
  try {
    const content = await readThrough(
      `${kind}:${repo.toLowerCase()}:${path}`,
      () => (kind === 'tree' ? loadTree(repo) : loadFile(repo, path))
    );
    if (!content) return respond('Not Found', 404, MISSING_CACHE_CONTROL);

    return respond(
      content,
      200,
      FOUND_CACHE_CONTROL,
      kind === 'tree' ? 'application/json; charset=utf-8' : undefined
    );
  } catch (error) {
    console.error(`[API /api/repo] ${kind} ${repo} ${path}:`, error);
    // The browser then asks jsDelivr and GitHub by itself.
    return respond('Upstream unavailable', 502, 'no-store');
  }
};
