/**
 * Monaco and Shiki, wired together. Only `CodeEditor` imports this module, and
 * it is itself lazy, so the file tree never waits for the editor.
 *
 * Monaco is bundled rather than read from a CDN, so no third party can run code
 * in an origin whose `localStorage` holds the visitor's GitHub token.
 *
 * The IDE is read-only: the editor core is imported with the few features that
 * help reading. The TypeScript, CSS, HTML and JSON language services are left
 * out, as they cost megabytes of workers and, seeing one file at a time, cannot
 * resolve its imports.
 */

import { shikiToMonaco, textmateThemeToMonacoTheme } from '@shikijs/monaco';
import * as monaco from 'monaco-editor/editor/editor.api.js';
import editorWorker from 'monaco-editor/editor/editor.worker.js?worker';
import 'monaco-editor/features/bracketMatching/register.js';
import 'monaco-editor/features/clipboard/register.js';
import 'monaco-editor/features/codicon/register.js';
import 'monaco-editor/features/contextmenu/register.js';
import 'monaco-editor/features/find/register.js';
import 'monaco-editor/features/folding/register.js';
import 'monaco-editor/features/gotoLine/register.js';
import 'monaco-editor/features/links/register.js';
import 'monaco-editor/features/multicursor/register.js';
import 'monaco-editor/features/smartSelect/register.js';
import 'monaco-editor/features/stickyScroll/register.js';
import 'monaco-editor/features/wordHighlighter/register.js';
import 'monaco-editor/features/wordOperations/register.js';
import { createHighlighterCore, type ThemeRegistration } from 'shiki/core';
import { createOnigurumaEngine } from 'shiki/engine/oniguruma';
import githubDark from 'shiki/themes/github-dark.mjs';
import githubLight from 'shiki/themes/github-light.mjs';
import type { Theme } from '../../../providers';
import type { Language } from '../languages';

globalThis.MonacoEnvironment = { getWorker: () => new editorWorker() };

/**
 * Same themes, and same replacements of low-contrast colors, as the code blocks
 * of `@intlayer/design-system` (`IDE/shikiThemes.ts`).
 */
const COLOR_REPLACEMENTS: Record<Theme, Record<string, string>> = {
  light: { '#e36209': '#b84a00', '#22863a': '#176f2c' },
  dark: { '#6a737d': '#8b949e' },
};

const withReadableColors = (
  registration: ThemeRegistration,
  theme: Theme
): ThemeRegistration => {
  let source = JSON.stringify(registration);
  for (const [color, replacement] of Object.entries(
    COLOR_REPLACEMENTS[theme]
  )) {
    source = source.replaceAll(new RegExp(color, 'gi'), replacement);
  }
  return JSON.parse(source) as ThemeRegistration;
};

const THEME_IDS: Record<Theme, string> = {
  light: 'github-light',
  dark: 'github-dark',
};

/** Hex values of the tokens in `main.css`: Monaco does not accept `oklch()`. */
const SURFACES: Record<Theme, Record<string, string>> = {
  light: {
    background: '#ffffff',
    border: '#e5e5e5',
    foreground: '#0a0a0a',
    mutedForeground: '#737373',
    popover: '#ffffff',
  },
  dark: {
    background: '#0a0a0a',
    border: '#2e2e2e',
    foreground: '#fafafa',
    mutedForeground: '#737373',
    popover: '#171717',
  },
};

/** Replaces GitHub's blue-tinted surfaces with the neutral ones of the app. */
const surfaceColors = (theme: Theme): Record<string, string> => {
  const surface = SURFACES[theme];
  const ink = surface.foreground;

  return {
    'editor.background': surface.background,
    'editorGutter.background': surface.background,
    'editorStickyScroll.background': surface.background,
    'editorStickyScrollGutter.background': surface.background,
    'editorStickyScrollHover.background': surface.popover,
    'editorStickyScroll.border': surface.border,
    'editorStickyScroll.shadow': '#00000000',
    'minimap.background': surface.background,
    'editorOverviewRuler.background': surface.background,
    'editorOverviewRuler.border': '#00000000',
    'editor.lineHighlightBackground': `${ink}0a`,
    'editor.lineHighlightBorder': '#00000000',
    'editorLineNumber.foreground': surface.mutedForeground,
    'editorLineNumber.activeForeground': ink,
    'editorIndentGuide.background1': `${ink}14`,
    'editorIndentGuide.activeBackground1': `${ink}33`,
    'editorWidget.background': surface.popover,
    'editorWidget.border': surface.border,
    'menu.background': surface.popover,
    'menu.border': surface.border,
    'menu.foreground': ink,
    'menu.selectionBackground': `${ink}1a`,
    'menu.selectionForeground': ink,
    'input.background': surface.background,
    'input.border': surface.border,
    'input.foreground': ink,
    focusBorder: '#00000000',
    'scrollbar.shadow': '#00000000',
    'scrollbarSlider.background': `${ink}1a`,
    'scrollbarSlider.hoverBackground': `${ink}33`,
    'scrollbarSlider.activeBackground': `${ink}4d`,
    'minimapSlider.background': `${ink}0f`,
    'minimapSlider.hoverBackground': `${ink}1a`,
    'minimapSlider.activeBackground': `${ink}26`,
  };
};

const highlighterPromise = createHighlighterCore({
  // Oniguruma tokenizes 1.5-3x faster than the pure-JS engine, which matters
  // more here than its transfer size: the first paint of a file is bound by
  // main-thread time.
  engine: createOnigurumaEngine(import('shiki/wasm')),
  themes: [
    withReadableColors(githubLight, 'light'),
    withReadableColors(githubDark, 'dark'),
  ],
});

let currentTheme: Theme = 'dark';

export const setEditorTheme = (theme: Theme): void => {
  currentTheme = theme;
  monaco.editor.setTheme(THEME_IDS[theme]);
};

const registeredLanguages = new Map<string, Promise<void>>();

const registerLanguage = async ({
  id,
  loadGrammar,
}: Language): Promise<void> => {
  const [highlighter, grammar] = await Promise.all([
    highlighterPromise,
    loadGrammar?.().catch((error: unknown) => {
      // Shown as plain text, and tried again with the next file.
      registeredLanguages.delete(id);
      console.error(`Failed to load the grammar of ${id}`, error);
      return undefined;
    }),
  ]);
  if (grammar) await highlighter.loadLanguage(grammar.default);

  if (id !== 'plaintext') {
    monaco.languages.register({ id });
    monaco.languages.setLanguageConfiguration(id, {
      brackets: [
        ['{', '}'],
        ['[', ']'],
        ['(', ')'],
      ],
    });
  }

  // Restricted to the new language: passing Monaco's whole registry would reset
  // the tokenizer of every language already on screen.
  shikiToMonaco(highlighter, {
    ...monaco,
    languages: { ...monaco.languages, getLanguages: () => [{ id }] },
  } as unknown as Parameters<typeof shikiToMonaco>[1]);

  // `shikiToMonaco` defines the themes from the raw TextMate data and selects
  // the first one, so the surfaces and the current theme are put back.
  for (const theme of ['light', 'dark'] as const) {
    const definition = textmateThemeToMonacoTheme(
      highlighter.getTheme(THEME_IDS[theme])
    ) as monaco.editor.IStandaloneThemeData;
    Object.assign(definition.colors, surfaceColors(theme));
    monaco.editor.defineTheme(THEME_IDS[theme], definition);
  }
  setEditorTheme(currentTheme);
};

/** Loads the grammar of `language` once, and binds it to Monaco. */
export const ensureLanguage = (language: Language): Promise<void> => {
  const registered = registeredLanguages.get(language.id);
  if (registered) return registered;

  const registration = registerLanguage(language);
  registeredLanguages.set(language.id, registration);

  return registration;
};

export { monaco };
