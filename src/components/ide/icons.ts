import { type IconManifest, undecoratedFolderName } from './iconManifest';

let iconManifest: IconManifest | null = null;

export const iconsReady = import('../_generated/icon-manifest').then(
  (module: { iconManifest: IconManifest }) => {
    iconManifest = module.iconManifest;
  }
);

export const areIconsReady = (): boolean => iconManifest !== null;

const iconSvgCache = new Map<string, string>();
const pendingIconSvgs = new Map<string, Promise<string>>();

/** Icon names come from the manifest and are interpolated into a request path. */
const SAFE_ICON_NAME = /^[a-zA-Z0-9._-]+$/;

/**
 * Icons live in `public/icons` and are fetched one by one so a repository only
 * pays for the handful of icons its tree actually shows.
 */
export const loadIconSvg = async (name: string): Promise<string> => {
  if (!SAFE_ICON_NAME.test(name)) return '';

  const cached = iconSvgCache.get(name);
  if (cached !== undefined) return cached;

  const pending = pendingIconSvgs.get(name);
  if (pending) return pending;

  const request = fetch(`${import.meta.env.BASE_URL}icons/${name}.svg`)
    .then((response) => (response.ok ? response.text() : ''))
    .catch(() => '')
    .then((svg) => {
      iconSvgCache.set(name, svg);
      pendingIconSvgs.delete(name);
      return svg;
    });

  pendingIconSvgs.set(name, request);

  return request;
};

/** Already-fetched markup for `name`, or an empty string while it loads. */
export const getIconSvg = (name: string): string =>
  iconSvgCache.get(name) ?? '';

/** VS Code language ids the icon theme uses for extensions it does not list. */
const LANGUAGE_ID_BY_EXTENSION: Record<string, string> = {
  cjs: 'javascript',
  go: 'go',
  html: 'html',
  js: 'javascript',
  json: 'json',
  jsx: 'javascriptreact',
  less: 'less',
  md: 'markdown',
  mjs: 'javascript',
  py: 'python',
  rs: 'rust',
  sass: 'sass',
  scss: 'scss',
  sh: 'shellscript',
  sql: 'sql',
  ts: 'typescript',
  tsx: 'typescriptreact',
  yaml: 'yaml',
  yml: 'yaml',
};

export const resolveFileIcon = (fileName: string): string => {
  if (!iconManifest) return '';

  const { fileExtensions, fileNames, languageIds } = iconManifest;
  const name = fileName.toLowerCase();
  if (fileNames[name]) return fileNames[name];

  // `button.test.tsx` tries `test.tsx` before `tsx`.
  const fullExtension = name.includes('.')
    ? name.slice(name.indexOf('.') + 1)
    : '';
  const lastExtension = name.split('.').at(-1) ?? '';

  return (
    fileExtensions[fullExtension] ??
    fileExtensions[lastExtension] ??
    languageIds[LANGUAGE_ID_BY_EXTENSION[lastExtension] ?? ''] ??
    iconManifest.file
  );
};

export const resolveFolderIcon = (
  folderName: string,
  isOpen: boolean
): string => {
  if (!iconManifest) return '';

  const name = folderName.toLowerCase();
  const { folder, folderNames } = iconManifest;
  const icon =
    folderNames[name] ?? folderNames[undecoratedFolderName(name)] ?? folder;

  return isOpen ? `${icon}-open` : icon;
};
