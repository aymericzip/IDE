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
import { createShikiPrimitiveAsync, type ThemeRegistration } from 'shiki/core';
import { createOnigurumaEngine } from 'shiki/engine/oniguruma';
import { INITIAL, type StateStack } from 'shiki/textmate';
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

const THEMES: Record<Theme, ThemeRegistration> = {
  light: withReadableColors(githubLight, 'light'),
  dark: withReadableColors(githubDark, 'dark'),
};

// The colors of the code come from the color map, set along with the theme.
for (const theme of ['light', 'dark'] as const) {
  monaco.editor.defineTheme(THEME_IDS[theme], {
    base: theme === 'light' ? 'vs' : 'vs-dark',
    colors: { ...THEMES[theme].colors, ...surfaceColors(theme) },
    inherit: false,
    rules: [],
  });
}

const highlighterPromise = createShikiPrimitiveAsync({
  // Oniguruma tokenizes 1.5-3x faster than the pure-JS engine, which matters
  // more here than its transfer size: the first paint of a file is bound by
  // main-thread time.
  engine: createOnigurumaEngine(import('shiki/wasm')),
  themes: Object.values(THEMES),
});

let currentTheme: Theme | undefined;

/** Themes Monaco and Shiki together, so their color ids always match. */
export const setEditorTheme = async (theme: Theme): Promise<void> => {
  if (theme === currentTheme) return;
  currentTheme = theme;

  const highlighter = await highlighterPromise;
  // Another theme may have been chosen in the meantime.
  if (theme !== currentTheme) return;

  const { colorMap } = highlighter.setTheme(THEME_IDS[theme]);
  monaco.languages.setColorMap(colorMap);
  monaco.editor.setTheme(THEME_IDS[theme]);
};

/** Longer lines, found in minified files, are left without colors. */
const MAX_TOKENIZED_LINE_LENGTH = 20_000;
const LINE_TIME_LIMIT_MS = 500;

/** Bits of a token's metadata holding its language. */
const LANGUAGE_ID_MASK = 0xff;
/** Metadata of an uncolored token: the first color is the default one. */
const PLAIN_TOKEN = 1 << 15;

type Highlighter = Awaited<typeof highlighterPromise>;

/**
 * Hands the tokens of TextMate to Monaco as they are: both store the color, the
 * font style and the kind of a token in the same bits. `@shikijs/monaco` turns
 * each token into a scope name instead, which Monaco then has to match again.
 */
const createTokensProvider = (
  highlighter: Highlighter,
  id: string
): monaco.languages.EncodedTokensProvider => {
  const grammar = highlighter.getLanguage(id);
  const languageId = monaco.languages.getEncodedLanguageId(id);

  return {
    getInitialState: () => INITIAL,
    tokenizeEncoded: (line, state) => {
      if (line.length > MAX_TOKENIZED_LINE_LENGTH) {
        return {
          endState: state,
          tokens: new Uint32Array([0, PLAIN_TOKEN | languageId]),
        };
      }

      const { ruleStack, tokens } = grammar.tokenizeLine2(
        line,
        state as StateStack,
        LINE_TIME_LIMIT_MS
      );
      // Pairs of start offset and metadata. Shiki numbers languages its own way.
      for (let index = 1; index < tokens.length; index += 2) {
        tokens[index] = (tokens[index] & ~LANGUAGE_ID_MASK) | languageId;
      }

      return { endState: ruleStack, tokens };
    },
  };
};

const registerLanguage = async ({
  id,
  loadGrammar,
}: Language): Promise<void> => {
  if (!loadGrammar) return;

  const [highlighter, grammar] = await Promise.all([
    highlighterPromise,
    loadGrammar(),
  ]);
  await highlighter.loadLanguage(grammar.default);

  monaco.languages.register({ id });
  monaco.languages.setLanguageConfiguration(id, {
    brackets: [
      ['{', '}'],
      ['[', ']'],
      ['(', ')'],
    ],
  });
  monaco.languages.setTokensProvider(id, createTokensProvider(highlighter, id));
};

const registeredLanguages = new Map<string, Promise<void>>();

/** Loads the grammar of `language` once, and binds it to Monaco. */
export const ensureLanguage = (language: Language): Promise<void> => {
  const { id } = language;
  const registered = registeredLanguages.get(id);
  if (registered) return registered;

  const registration = registerLanguage(language).catch((error: unknown) => {
    // Shown as plain text, and tried again with the next file.
    registeredLanguages.delete(id);
    console.error(`Failed to load the grammar of ${id}`, error);
  });
  registeredLanguages.set(id, registration);

  return registration;
};

export { monaco };
