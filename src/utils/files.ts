/** Image types shown in the image panel, with the media type of each. */
const IMAGE_MEDIA_TYPES: Record<string, string> = {
  apng: 'image/apng',
  avif: 'image/avif',
  bmp: 'image/bmp',
  gif: 'image/gif',
  ico: 'image/x-icon',
  jpeg: 'image/jpeg',
  jpg: 'image/jpeg',
  png: 'image/png',
  svg: 'image/svg+xml',
  webp: 'image/webp',
};

const BINARY_EXTENSIONS = new Set(
  '7z bin bz2 dat db dll dylib eot exe gz otf pdf rar so sqlite tar ttf wasm woff woff2 xz zip'.split(
    ' '
  )
);

export const fileNameOf = (path: string): string =>
  path.slice(path.lastIndexOf('/') + 1);

export const extensionOf = (path: string): string =>
  fileNameOf(path).split('.').at(-1)?.toLowerCase() ?? '';

export const imageMediaTypeOf = (path: string): string | undefined =>
  IMAGE_MEDIA_TYPES[extensionOf(path)];

export const isBinaryPath = (path: string): boolean =>
  BINARY_EXTENSIONS.has(extensionOf(path));
