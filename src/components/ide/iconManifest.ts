/** Icon names of the file theme, written by `scripts/generate-icon-theme.mts`. */
export type IconManifest = {
  file: string;
  fileExtensions: Record<string, string>;
  fileNames: Record<string, string>;
  folder: string;
  folderNames: Record<string, string>;
  languageIds: Record<string, string>;
};

/** `src` for `.src`, `_src`, `-src` and `__src__`, which share its icon. */
export const undecoratedFolderName = (name: string): string =>
  name.replace(/^[._-]+/, '').replace(/_+$/, '');
