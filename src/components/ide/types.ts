export type IconManifest = {
  file: string;
  fileExtensions: Record<string, string>;
  fileNames: Record<string, string>;
  folder: string;
  folderExpanded: string;
  folderNames: Record<string, string>;
  folderNamesExpanded: Record<string, string>;
  languageIds: Record<string, string>;
};

/** A file, or a folder when `children` is set. `path` identifies the node. */
export type TreeNode = {
  children?: TreeNode[];
  name: string;
  path: string;
};

/** Parameters shared by every Dockview panel of the workspace. */
export type PanelParams = {
  /** File content, or data URL of an image. Unset while loading. */
  content?: string;
  hasFailed?: boolean;
  /** Path in the repository. The panel id differs from it in a split. */
  path: string;
};
