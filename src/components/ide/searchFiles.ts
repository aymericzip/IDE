import { fileNameOf } from '../../utils/files';
import type { TreeNode } from './types';

/** Results beyond this are not worth scrolling to: a longer query is. */
const MAX_RESULTS = 50;

export const flattenFiles = (nodes: TreeNode[]): string[] => {
  const paths: string[] = [];

  const visit = (siblings: TreeNode[]) => {
    for (const { children, path } of siblings) {
      if (children) visit(children);
      else paths.push(path);
    }
  };
  visit(nodes);

  return paths;
};

const isSubsequence = (query: string, text: string): boolean => {
  let position = -1;
  for (const character of query) {
    position = text.indexOf(character, position + 1);
    if (position === -1) return false;
  }
  return true;
};

/** Lower is better; `null` when the path does not match. */
const rankPath = (path: string, query: string): number | null => {
  const lowerPath = path.toLowerCase();
  const name = fileNameOf(lowerPath);

  if (name === query) return 0;
  if (name.startsWith(query)) return 1;
  if (name.includes(query)) return 2;
  if (lowerPath.includes(query)) return 3;
  return isSubsequence(query, lowerPath) ? 4 : null;
};

/** Best matches for `query`, shortest paths first within a rank. */
export const searchFiles = (paths: string[], query: string): string[] => {
  const normalizedQuery = query.toLowerCase().replaceAll(/\s+/g, '');
  if (!normalizedQuery) return paths.slice(0, MAX_RESULTS);

  const matches: { path: string; rank: number }[] = [];
  for (const path of paths) {
    const rank = rankPath(path, normalizedQuery);
    if (rank !== null) matches.push({ path, rank });
  }

  return matches
    .toSorted((a, b) => a.rank - b.rank || a.path.length - b.path.length)
    .slice(0, MAX_RESULTS)
    .map(({ path }) => path);
};
