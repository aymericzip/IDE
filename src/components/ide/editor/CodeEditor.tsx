import { useAtomValue, useSetAtom } from 'jotai';
import { useEffect, useRef } from 'react';
import { useTheme } from '../../../providers';
import { cursorAtom, fontSizeAtom, wordWrapAtom } from '../atoms';
import { languageOf } from '../languages';
import {
  EDITOR_FONT_SIZE,
  EDITOR_LINE_HEIGHT,
  EDITOR_PADDING_TOP,
} from './editorMetrics';
import { monaco, setEditorTheme } from './monaco';

/** Below this editor width, the minimap would hide the code it summarizes. */
const MINIMAP_MIN_WIDTH = 640;

const EDITOR_OPTIONS: monaco.editor.IStandaloneEditorConstructionOptions = {
  automaticLayout: true,
  // Marks Monaco's hidden textarea readonly instead of only swallowing edits,
  // so the browser blocks pasting rather than Monaco cancelling paste events.
  domReadOnly: true,
  fontLigatures: true,
  lineHeight: EDITOR_LINE_HEIGHT,
  padding: { top: EDITOR_PADDING_TOP },
  readOnly: true,
  scrollBeyondLastLine: false,
  scrollbar: { horizontalScrollbarSize: 8, verticalScrollbarSize: 8 },
  stickyScroll: { enabled: true },
};

/** Read-only editor. The grammar of `path` has to be loaded beforehand. */
export const CodeEditor = ({
  content,
  isActive,
  path,
}: {
  content: string;
  isActive: boolean;
  path: string;
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const editorRef = useRef<monaco.editor.IStandaloneCodeEditor | null>(null);
  const { theme } = useTheme();
  const fontSizeDelta = useAtomValue(fontSizeAtom);
  const isWordWrapped = useAtomValue(wordWrapAtom);
  const setCursor = useSetAtom(cursorAtom);

  const fontSize = EDITOR_FONT_SIZE + fontSizeDelta;
  const wordWrap = isWordWrapped ? 'on' : 'off';

  // Read once, when the editor is created; later changes go through the effects.
  const initialOptions = useRef({ content, fontSize, wordWrap } as const);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const options = initialOptions.current;
    const model = monaco.editor.createModel(
      options.content,
      languageOf(path).id
    );
    // Set on the model: the editor option of the same name comes too late.
    model.updateOptions({
      bracketColorizationOptions: {
        enabled: false,
        independentColorPoolPerBracketType: false,
      },
    });
    const hasReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    const editor = monaco.editor.create(container, {
      ...EDITOR_OPTIONS,
      ariaLabel: path,
      fontFamily: getComputedStyle(container).fontFamily,
      fontSize: options.fontSize,
      minimap: {
        enabled: container.clientWidth >= MINIMAP_MIN_WIDTH,
        maxColumn: 69,
        renderCharacters: false,
        scale: 2,
      },
      model,
      smoothScrolling: !hasReducedMotion,
      wordWrap: options.wordWrap,
    });
    editorRef.current = editor;

    let isMinimapShown = container.clientWidth >= MINIMAP_MIN_WIDTH;
    editor.onDidLayoutChange(({ width }) => {
      if (width === 0 || width >= MINIMAP_MIN_WIDTH === isMinimapShown) return;
      isMinimapShown = !isMinimapShown;
      editor.updateOptions({ minimap: { enabled: isMinimapShown } });
    });

    return () => {
      editorRef.current = null;
      editor.dispose();
      model.dispose();
    };
  }, [path]);

  useEffect(() => setEditorTheme(theme), [theme]);

  useEffect(() => {
    editorRef.current?.updateOptions({ fontSize, wordWrap });
  }, [fontSize, wordWrap]);

  // The status bar follows the cursor of the active tab only.
  useEffect(() => {
    const editor = editorRef.current;
    if (!editor || !isActive) return;

    const updateCursor = () => {
      const position = editor.getPosition();
      if (position) {
        setCursor({ column: position.column, line: position.lineNumber });
      }
    };

    updateCursor();
    const subscription = editor.onDidChangeCursorPosition(updateCursor);

    return () => subscription.dispose();
  }, [isActive, path, setCursor]);

  return <div ref={containerRef} className="size-full font-mono" dir="ltr" />;
};
