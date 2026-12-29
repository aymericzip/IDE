import { useAtomValue, useSetAtom } from 'jotai';
import { useEffect, useRef } from 'react';
import { useTheme } from '../../../providers';
import { cursorAtom, fontSizeAtom, wordWrapAtom } from '../atoms';
import { languageOf } from '../languages';
import { EDITOR_FONT_SIZE } from './editorMetrics';
import { acquireEditor, releaseEditor } from './editorPool';
import { monaco, setEditorTheme } from './monaco';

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

  // Before the editor is created, so that it starts with its final colors.
  useEffect(() => void setEditorTheme(theme), [theme]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const model = monaco.editor.createModel(content, languageOf(path).id);
    // Set on the model: the editor option of the same name comes too late.
    model.updateOptions({
      bracketColorizationOptions: {
        enabled: false,
        independentColorPoolPerBracketType: false,
      },
    });

    const pooledEditor = acquireEditor(container);
    pooledEditor.editor.updateOptions({ ariaLabel: path });
    pooledEditor.editor.setModel(model);
    editorRef.current = pooledEditor.editor;

    return () => {
      editorRef.current = null;
      releaseEditor(pooledEditor);
      model.dispose();
    };
  }, [content, path]);

  useEffect(() => {
    editorRef.current?.updateOptions({ fontSize, wordWrap });
  }, [content, fontSize, path, wordWrap]);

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
  }, [content, isActive, path, setCursor]);

  return <div className="size-full font-mono" dir="ltr" ref={containerRef} />;
};
