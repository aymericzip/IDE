/** Address of a repository page, read by both the server and the browser. */

export const OWNER_REPO = /^[\w.-]+\/[\w.-]+$/;

/** Second path segment looks like a built asset, not a repo name. */
const STATIC_SEGMENT =
  /\.(js|mjs|cjs|css|map|json|ico|svg|png|jpe?g|gif|webp|woff2?|ttf|eot|html?)$/i;

const RESERVED_PATH_ROOTS = new Set([
  'assets',
  '_vite',
  'api',
  'fonts',
  'icons',
  'healthz',
]);

/** Repository of `/owner/repo` or `/github.com/owner/repo`, `null` elsewhere. */
export const repoFromPathname = (pathname: string): string | null => {
  const parts = pathname.split('/').filter(Boolean);
  if (parts.length === 3 && /^github(\.com)?$/i.test(parts[0])) parts.shift();
  if (parts.length !== 2) return null;

  const [owner, repo] = parts;
  if (RESERVED_PATH_ROOTS.has(owner) || STATIC_SEGMENT.test(repo)) return null;

  const candidate = `${owner}/${repo}`;
  return OWNER_REPO.test(candidate) ? candidate : null;
};
