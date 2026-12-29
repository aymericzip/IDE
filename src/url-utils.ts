import { OWNER_REPO, repoFromPathname } from '../shared/repoPath';

const GITHUB = /github\.com\/([^/]+)\/([^/]+?)(?:\.git)?(?:\/|$)/i;

/** Repository named by `owner/repo` or by a GitHub URL. */
export const repoFromInput = (input: string): string | null => {
  const value = input.trim();
  const match = GITHUB.exec(value);
  if (match) return `${match[1]}/${match[2]}`;

  return OWNER_REPO.test(value) ? value : null;
};

const repoFromSearch = (search: string): string | null => {
  const params = new URLSearchParams(search);
  const repo = params.get('repo')?.trim() ?? '';

  return OWNER_REPO.test(repo) ? repo : repoFromInput(params.get('url') ?? '');
};

/** Path `/owner/repo` first; otherwise `?repo=` / `?url=` (legacy). */
export const repoFromLocation = (
  pathname: string,
  search: string
): string | null => repoFromPathname(pathname) ?? repoFromSearch(search);

/** Files listed in `?file=` and `?files=`, comma-separated or repeated. */
export const filesFromSearch = (search: string): string[] => {
  const params = new URLSearchParams(search);
  const paths = [params.get('files') ?? '', ...params.getAll('file')]
    .flatMap((value) => value.split(','))
    .map((path) => path.trim())
    .filter(Boolean);

  return [...new Set(paths)];
};

/** Updates one search parameter in place, or removes it when `null`. */
export const replaceSearchParam = (
  name: string,
  value: string | null
): void => {
  const url = new URL(window.location.href);
  if (value === null) url.searchParams.delete(name);
  else url.searchParams.set(name, value);
  window.history.replaceState(null, '', url);
};
