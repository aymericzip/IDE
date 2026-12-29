import type { ComponentType } from 'react';
import { imageMediaTypeOf, isBinaryPath } from '../../../utils/files';
import { languageOf } from '../languages';

export type CodeEditorComponent = ComponentType<{
  content: string;
  isActive: boolean;
  path: string;
}>;

const importEditor = () =>
  Promise.all([import('./CodeEditor'), import('./monaco')]);

/** Editor and grammar of `path`, fetched the first time a file needs them. */
export const loadCodeEditor = async (
  path: string
): Promise<CodeEditorComponent> => {
  const language = languageOf(path);
  // Fetched along with the editor, which asks for it again once it is there
  // and reports a failure then.
  language.loadGrammar?.().catch(() => undefined);

  const [{ CodeEditor }, { ensureLanguage }] = await importEditor();
  await ensureLanguage(language);

  return CodeEditor;
};

/**
 * Starts loading what `path` will need, without waiting for its content. With
 * no path, only the editor is loaded, once the browser has nothing else to do.
 */
export const preloadCodeEditor = (path?: string): void => {
  if (path) {
    if (isBinaryPath(path) || imageMediaTypeOf(path)) return;
    loadCodeEditor(path).catch(() => undefined);
    return;
  }

  const preload = () => void importEditor().catch(() => undefined);
  // Safari has no `requestIdleCallback`.
  if ('requestIdleCallback' in window) requestIdleCallback(preload);
  else setTimeout(preload, 1000);
};
