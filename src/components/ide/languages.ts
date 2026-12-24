import type { LanguageRegistration } from 'shiki/core';
import { extensionOf, fileNameOf } from '../../utils/files';

type GrammarModule = { default: LanguageRegistration[] };

export type Language = {
  /** Shiki id, also registered as the Monaco language id. */
  id: string;
  label: string;
  /** Loaded on demand; unset for plain text. */
  loadGrammar?: () => Promise<GrammarModule>;
};

const PLAIN_TEXT: Language = { id: 'plaintext', label: 'Plain text' };

/**
 * Every highlighted language, with its extensions. Grammars are imported one
 * by one rather than through Shiki's full bundle, which would emit a chunk for
 * each of the 200+ languages it knows.
 */
const LANGUAGES: (Language & { extensions: string[] })[] = [
  {
    id: 'astro',
    label: 'Astro',
    extensions: ['astro'],
    loadGrammar: () => import('shiki/langs/astro.mjs'),
  },
  {
    id: 'c',
    label: 'C',
    extensions: ['c', 'h'],
    loadGrammar: () => import('shiki/langs/c.mjs'),
  },
  {
    id: 'cpp',
    label: 'C++',
    extensions: ['cc', 'cpp', 'cxx', 'hpp'],
    loadGrammar: () => import('shiki/langs/cpp.mjs'),
  },
  {
    id: 'csharp',
    label: 'C#',
    extensions: ['cs'],
    loadGrammar: () => import('shiki/langs/csharp.mjs'),
  },
  {
    id: 'css',
    label: 'CSS',
    extensions: ['css'],
    loadGrammar: () => import('shiki/langs/css.mjs'),
  },
  {
    id: 'dart',
    label: 'Dart',
    extensions: ['dart'],
    loadGrammar: () => import('shiki/langs/dart.mjs'),
  },
  {
    id: 'docker',
    label: 'Dockerfile',
    extensions: ['dockerfile'],
    loadGrammar: () => import('shiki/langs/docker.mjs'),
  },
  {
    id: 'go',
    label: 'Go',
    extensions: ['go'],
    loadGrammar: () => import('shiki/langs/go.mjs'),
  },
  {
    id: 'graphql',
    label: 'GraphQL',
    extensions: ['gql', 'graphql'],
    loadGrammar: () => import('shiki/langs/graphql.mjs'),
  },
  {
    id: 'html',
    label: 'HTML',
    extensions: ['htm', 'html'],
    loadGrammar: () => import('shiki/langs/html.mjs'),
  },
  {
    id: 'java',
    label: 'Java',
    extensions: ['java'],
    loadGrammar: () => import('shiki/langs/java.mjs'),
  },
  {
    id: 'javascript',
    label: 'JavaScript',
    extensions: ['cjs', 'js', 'mjs'],
    loadGrammar: () => import('shiki/langs/javascript.mjs'),
  },
  {
    id: 'json',
    label: 'JSON',
    extensions: ['json', 'webmanifest'],
    loadGrammar: () => import('shiki/langs/json.mjs'),
  },
  {
    id: 'jsonc',
    label: 'JSON with comments',
    extensions: ['json5', 'jsonc'],
    loadGrammar: () => import('shiki/langs/jsonc.mjs'),
  },
  {
    id: 'jsx',
    label: 'JavaScript JSX',
    extensions: ['jsx'],
    loadGrammar: () => import('shiki/langs/jsx.mjs'),
  },
  {
    id: 'kotlin',
    label: 'Kotlin',
    extensions: ['kt', 'kts'],
    loadGrammar: () => import('shiki/langs/kotlin.mjs'),
  },
  {
    id: 'less',
    label: 'Less',
    extensions: ['less'],
    loadGrammar: () => import('shiki/langs/less.mjs'),
  },
  {
    id: 'markdown',
    label: 'Markdown',
    extensions: ['md'],
    loadGrammar: () => import('shiki/langs/markdown.mjs'),
  },
  {
    id: 'mdx',
    label: 'MDX',
    extensions: ['mdx'],
    loadGrammar: () => import('shiki/langs/mdx.mjs'),
  },
  {
    id: 'php',
    label: 'PHP',
    extensions: ['php'],
    loadGrammar: () => import('shiki/langs/php.mjs'),
  },
  {
    id: 'python',
    label: 'Python',
    extensions: ['py'],
    loadGrammar: () => import('shiki/langs/python.mjs'),
  },
  {
    id: 'ruby',
    label: 'Ruby',
    extensions: ['rb'],
    loadGrammar: () => import('shiki/langs/ruby.mjs'),
  },
  {
    id: 'rust',
    label: 'Rust',
    extensions: ['rs'],
    loadGrammar: () => import('shiki/langs/rust.mjs'),
  },
  {
    id: 'sass',
    label: 'Sass',
    extensions: ['sass'],
    loadGrammar: () => import('shiki/langs/sass.mjs'),
  },
  {
    id: 'scss',
    label: 'SCSS',
    extensions: ['scss'],
    loadGrammar: () => import('shiki/langs/scss.mjs'),
  },
  {
    id: 'shellscript',
    label: 'Shell',
    extensions: ['bash', 'sh', 'zsh'],
    loadGrammar: () => import('shiki/langs/shellscript.mjs'),
  },
  {
    id: 'sql',
    label: 'SQL',
    extensions: ['sql'],
    loadGrammar: () => import('shiki/langs/sql.mjs'),
  },
  {
    id: 'stylus',
    label: 'Stylus',
    extensions: ['styl'],
    loadGrammar: () => import('shiki/langs/stylus.mjs'),
  },
  {
    id: 'svelte',
    label: 'Svelte',
    extensions: ['svelte'],
    loadGrammar: () => import('shiki/langs/svelte.mjs'),
  },
  {
    id: 'swift',
    label: 'Swift',
    extensions: ['swift'],
    loadGrammar: () => import('shiki/langs/swift.mjs'),
  },
  {
    id: 'toml',
    label: 'TOML',
    extensions: ['toml'],
    loadGrammar: () => import('shiki/langs/toml.mjs'),
  },
  {
    id: 'tsx',
    label: 'TypeScript JSX',
    extensions: ['tsx'],
    loadGrammar: () => import('shiki/langs/tsx.mjs'),
  },
  {
    id: 'typescript',
    label: 'TypeScript',
    extensions: ['cts', 'mts', 'ts'],
    loadGrammar: () => import('shiki/langs/typescript.mjs'),
  },
  {
    id: 'vue',
    label: 'Vue',
    extensions: ['vue'],
    loadGrammar: () => import('shiki/langs/vue.mjs'),
  },
  {
    id: 'xml',
    label: 'XML',
    extensions: ['svg', 'xml'],
    loadGrammar: () => import('shiki/langs/xml.mjs'),
  },
  {
    id: 'yaml',
    label: 'YAML',
    extensions: ['yaml', 'yml'],
    loadGrammar: () => import('shiki/langs/yaml.mjs'),
  },
];

const LANGUAGE_BY_EXTENSION = new Map(
  LANGUAGES.flatMap(({ extensions, ...language }) =>
    extensions.map((extension) => [extension, language] as const)
  )
);

export const languageOf = (path: string): Language => {
  // `tsconfig.json` and its variants accept comments.
  if (/^(ts|js)config.*\.json$/.test(fileNameOf(path))) {
    return LANGUAGE_BY_EXTENSION.get('jsonc') ?? PLAIN_TEXT;
  }

  return LANGUAGE_BY_EXTENSION.get(extensionOf(path)) ?? PLAIN_TEXT;
};
