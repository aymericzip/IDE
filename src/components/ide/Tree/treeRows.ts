import type { TreeNode } from '../types';

/** One visible line of the file tree. */
export type TreeRow = {
  depth: number;
  isFolder: boolean;
  isOpen: boolean;
  /** Folders holding a single folder are merged into one `a/b/c` row. */
  name: string;
  path: string;
};

const compactFolder = (
  folder: TreeNode
): { children: TreeNode[]; name: string } => {
  let current = folder;
  let { name } = folder;

  while (current.children?.length === 1 && current.children[0].children) {
    [current] = current.children;
    name += `/${current.name}`;
  }

  return { children: current.children ?? [], name };
};

/** Rows to display, given the open folders. Closed folders are not walked. */
export const buildRows = (
  nodes: TreeNode[],
  openFolders: ReadonlySet<string>
): TreeRow[] => {
  const rows: TreeRow[] = [];

  const visit = (siblings: TreeNode[], depth: number) => {
    for (const node of siblings) {
      const { path } = node;

      if (!node.children) {
        rows.push({
          depth,
          isFolder: false,
          isOpen: false,
          name: node.name,
          path,
        });
        continue;
      }

      const { children, name } = compactFolder(node);
      const isOpen = openFolders.has(path);
      rows.push({ depth, isFolder: true, isOpen, name, path });
      if (isOpen) visit(children, depth + 1);
    }
  };

  visit(nodes, 0);

  return rows;
};

/** Folders open at first: every one above `maxDepth`, except the excluded. */
export const defaultOpenFolders = (
  nodes: TreeNode[],
  maxDepth: number,
  excludedPaths: readonly string[]
): Set<string> => {
  const openFolders = new Set<string>();

  const visit = (siblings: TreeNode[], depth: number) => {
    if (depth >= maxDepth) return;

    for (const node of siblings) {
      if (!node.children) continue;
      if (excludedPaths.some((excluded) => node.path.startsWith(excluded))) {
        continue;
      }
      openFolders.add(node.path);
      visit(compactFolder(node).children, depth + 1);
    }
  };

  visit(nodes, 0);

  return openFolders;
};

/** Paths of the folders containing `path`, from the root down. */
export const parentFoldersOf = (path: string): string[] => {
  const segments = path.split('/').slice(0, -1);
  return segments.map((_, index) => segments.slice(0, index + 1).join('/'));
};
