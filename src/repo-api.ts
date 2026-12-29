import type { TreeNode } from './components/ide/types';
import { fileNameOf, imageMediaTypeOf } from './utils/files';

const TOKEN_STORAGE_KEY = 'GH_TOKEN';

const readStoredToken = (): string | null => {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    // Storage may be unavailable (private mode, blocked site data).
    return null;
  }
};

let githubToken = readStoredToken();

/** Files already read in this session, keyed by `repo:path`. */
const fileCache = new Map<string, Promise<string | null>>();
const branchCache = new Map<string, string>();

export const setGithubToken = (token: string | null): void => {
  githubToken = token;
  fileCache.clear();
  try {
    if (token) localStorage.setItem(TOKEN_STORAGE_KEY, token);
    else localStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch {
    // The token still applies to this visit.
  }
};

const fetchGithub = (
  endpoint: string,
  headers: Record<string, string> = {}
): Promise<Response> =>
  fetch(`https://api.github.com/repos/${endpoint}`, {
    headers: githubToken
      ? { ...headers, Authorization: `Bearer ${githubToken}` }
      : headers,
  });

const getDefaultBranch = async (repo: string): Promise<string> => {
  const cached = branchCache.get(repo);
  if (cached) return cached;

  const response = await fetchGithub(repo);

  if (response.ok) {
    const data = (await response.json()) as { default_branch?: string };
    const branch = data.default_branch ?? 'main';
    branchCache.set(repo, branch);
    return branch;
  }

  if (response.status === 404 || response.status === 401) {
    if (!githubToken) {
      const token = window.prompt(
        'This repository is private or not found. Please enter a GitHub Personal Access Token (PAT):'
      );
      if (token) {
        setGithubToken(token);
        window.location.reload();
      }
    }
    throw new Error('PRIVATE_REPO_OR_NOT_FOUND');
  }

  return 'main';
};

type GithubTreeItem = { path: string; type: string };

/** Every file and folder of a repository, or `null` when GitHub refuses. */
const fetchGithubTree = async (
  repo: string,
  branch: string
): Promise<GithubTreeItem[] | null> => {
  const response = await fetchGithub(`${repo}/git/trees/${branch}?recursive=1`);
  if (!response.ok) return null;

  const { tree } = (await response.json()) as { tree?: GithubTreeItem[] };
  return tree?.length ? tree : null;
};

/** One collator for the whole sort: `localeCompare` is far slower at 20k paths. */
const { compare } = new Intl.Collator();

const byFolderThenName = (a: TreeNode, b: TreeNode): number =>
  Number(!a.children) - Number(!b.children) || compare(a.name, b.name);

const treeFromGithub = (items: GithubTreeItem[]): TreeNode[] => {
  const root: TreeNode[] = [];
  const childrenByFolder = new Map<string, TreeNode[]>([['', root]]);

  // GitHub lists a folder before its content.
  for (const { path, type } of items) {
    const node: TreeNode = { name: fileNameOf(path), path };
    if (type === 'tree') {
      node.children = [];
      childrenByFolder.set(path, node.children);
    }
    const parent = path.slice(0, Math.max(0, path.lastIndexOf('/')));
    childrenByFolder.get(parent)?.push(node);
  }

  for (const children of childrenByFolder.values()) {
    children.sort(byFolderThenName);
  }

  return root;
};

type JsdelivrFile = { files?: JsdelivrFile[]; name: string };

const treeFromJsdelivr = (files: JsdelivrFile[], parent = ''): TreeNode[] =>
  files
    .map(({ files: children, name }): TreeNode => {
      const path = `${parent}${name}`;
      return children
        ? { children: treeFromJsdelivr(children, `${path}/`), name, path }
        : { name, path };
    })
    .toSorted(byFolderThenName);

/** Answer of this app's own cache (`server/repo`), `null` if unreachable. */
const fetchCached = async (
  kind: 'file' | 'tree',
  path: string
): Promise<Response | null> => {
  try {
    return await fetch(`/api/repo/${kind}/${path}`);
  } catch {
    return null;
  }
};

export const fetchTree = async (repo: string): Promise<TreeNode[]> => {
  if (!githubToken) {
    const cached = await fetchCached('tree', repo);
    if (cached?.ok) {
      const { tree } = (await cached.json()) as { tree: GithubTreeItem[] };
      if (tree.length) return treeFromGithub(tree);
    }
  }

  const branch = await getDefaultBranch(repo);

  if (githubToken) {
    const items = await fetchGithubTree(repo, branch);
    if (items) return treeFromGithub(items);
  }

  // Without a token, jsDelivr spares the hourly quota of the GitHub API.
  const response = await fetch(
    `https://data.jsdelivr.com/v1/packages/gh/${repo}@${branch}`
  );
  if (response.ok) {
    const { files } = (await response.json()) as { files?: JsdelivrFile[] };
    if (files?.length) return treeFromJsdelivr(files);
  }

  // jsDelivr refuses repositories over 50 MB.
  const items = githubToken ? null : await fetchGithubTree(repo, branch);
  return items ? treeFromGithub(items) : [];
};

/** Response holding the raw bytes of a file, or `null` when it is missing. */
const fetchRawFile = async (
  repo: string,
  path: string
): Promise<Response | null> => {
  const encodedPath = path.split('/').map(encodeURIComponent).join('/');

  if (githubToken) {
    const branch = await getDefaultBranch(repo).catch(() => 'main');
    const response = await fetchGithub(
      `${repo}/contents/${encodedPath}?ref=${branch}`,
      { Accept: 'application/vnd.github.v3.raw' }
    );
    if (response.ok) return response;
    console.error(`GitHub answered ${response.status} for ${path}`);
  }

  const cached = await fetchCached('file', `${repo}/${encodedPath}`);
  if (cached?.ok) return cached;
  if (cached?.status === 404) return null;

  // Both resolve the default branch by themselves, and either may refuse:
  // jsDelivr can answer a bot challenge, and GitHub limits requests per visitor.
  for (const url of [
    `https://cdn.jsdelivr.net/gh/${repo}/${encodedPath}`,
    `https://raw.githubusercontent.com/${repo}/HEAD/${encodedPath}`,
  ]) {
    const response = await fetch(url).catch(() => null);
    if (response?.ok) return response;
  }
  return null;
};

const toDataUrl = (blob: Blob): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });

const readFile = async (repo: string, path: string): Promise<string | null> => {
  const response = await fetchRawFile(repo, path);
  if (!response) return null;

  const mediaType = imageMediaTypeOf(path);
  if (!mediaType) return response.text();

  return toDataUrl(
    new Blob([await response.arrayBuffer()], { type: mediaType })
  );
};

/** Text of a file, or the data URL of an image. `null` when it is missing. */
export const fetchFile = (
  repo: string,
  path: string
): Promise<string | null> => {
  const key = `${repo}:${path}`;
  const cached = fileCache.get(key);
  if (cached) return cached;

  const request = readFile(repo, path);
  fileCache.set(key, request);

  // A failure is not kept, so that opening the file again retries.
  const forget = () => {
    if (fileCache.get(key) === request) fileCache.delete(key);
  };
  request.then((content) => {
    if (content === null) forget();
  }, forget);

  return request;
};

/** Files of a folder requested at the same time. */
const DOWNLOAD_CONCURRENCY = 8;

type Download = { blob: Blob; name: string };

const fetchFolder = async (
  repo: string,
  path: string
): Promise<Download | null> => {
  const branch = await getDefaultBranch(repo);
  const items = await fetchGithubTree(repo, branch);
  const files = (items ?? []).filter(
    (item) => item.type === 'blob' && item.path.startsWith(`${path}/`)
  );
  if (files.length === 0) return null;

  const entries: { input: ArrayBuffer; name: string }[] = [];
  const queue = files.values();
  const downloadNext = async () => {
    for (const file of queue) {
      const response = await fetchRawFile(repo, file.path);
      // An archive with missing files would look complete.
      if (!response) throw new Error(`Could not download ${file.path}`);
      entries.push({
        input: await response.arrayBuffer(),
        name: file.path.slice(path.length + 1),
      });
    }
  };
  await Promise.all(Array.from({ length: DOWNLOAD_CONCURRENCY }, downloadNext));

  // Few visitors download a folder: the archiver is only loaded for them.
  const { downloadZip } = await import('client-zip');
  return {
    blob: await downloadZip(entries).blob(),
    name: `${fileNameOf(path)}.zip`,
  };
};

/** A file as is, or a folder as a zip archive. */
export const fetchDownload = async (
  repo: string,
  { isFolder, path }: { isFolder: boolean; path: string }
): Promise<Download | null> => {
  if (isFolder) return fetchFolder(repo, path);

  const response = await fetchRawFile(repo, path);
  return response
    ? { blob: await response.blob(), name: fileNameOf(path) }
    : null;
};
