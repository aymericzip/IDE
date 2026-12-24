import type { IDockviewPanelProps } from 'dockview-react';
import type { ComponentType } from 'react';
import { useEffect, useState } from 'react';
import { imageMediaTypeOf, isBinaryPath } from '../../../utils/files';
import { Loader } from '../../loader';
import { Breadcrumbs } from '../Breadcrumbs';
import {
  EDITOR_FONT_SIZE,
  EDITOR_GUTTER_WIDTH,
  EDITOR_LINE_HEIGHT,
  EDITOR_PADDING_TOP,
} from '../editor/editorMetrics';
import { languageOf } from '../languages';
import type { PanelParams } from '../types';
import { PanelMessage } from './PanelMessage';

/** Lines beyond this cannot be on screen, and the preview is discarded anyway. */
const PREVIEW_LINES = 100;

type CodeEditorComponent = ComponentType<{
  content: string;
  isActive: boolean;
  path: string;
}>;

/** Editor and grammar of `path`, fetched the first time a file needs them. */
const loadCodeEditor = async (path: string): Promise<CodeEditorComponent> => {
  const [{ CodeEditor }, { ensureLanguage }] = await Promise.all([
    import('../editor/CodeEditor'),
    import('../editor/monaco'),
  ]);
  await ensureLanguage(languageOf(path));
  return CodeEditor;
};

/**
 * Monaco takes a moment to boot on a slow connection. Painting the raw text
 * first means the file is readable long before the editor mounts, with metrics
 * close enough that the swap is not jarring.
 */
const CodePreview = ({ content }: { content: string }) => (
  <pre
    className="h-full overflow-hidden font-mono text-foreground"
    dir="ltr"
    style={{
      fontSize: EDITOR_FONT_SIZE,
      lineHeight: EDITOR_LINE_HEIGHT,
      paddingLeft: EDITOR_GUTTER_WIDTH,
      paddingTop: EDITOR_PADDING_TOP,
    }}
  >
    {content.split('\n', PREVIEW_LINES).join('\n')}
  </pre>
);

const CodeView = ({
  content,
  isActive,
  path,
}: {
  content: string;
  isActive: boolean;
  path: string;
}) => {
  const [editor, setEditor] = useState<{ Component: CodeEditorComponent }>();

  useEffect(() => {
    let isAlive = true;
    loadCodeEditor(path)
      .then((Component) => {
        if (isAlive) setEditor({ Component });
      })
      .catch((error: unknown) => {
        // The preview stays on screen, so the file can still be read.
        console.error('Failed to load the editor', error);
      });
    return () => {
      isAlive = false;
    };
  }, [path]);

  return editor ? (
    <editor.Component content={content} isActive={isActive} path={path} />
  ) : (
    <CodePreview content={content} />
  );
};

export const FilePanel = ({
  api,
  params: { content, hasFailed, path },
}: IDockviewPanelProps<PanelParams>) => {
  const [isActive, setIsActive] = useState(api.isActive);

  useEffect(() => {
    setIsActive(api.isActive);
    const subscription = api.onDidActiveChange((event) =>
      setIsActive(event.isActive)
    );
    return () => subscription.dispose();
  }, [api]);

  const renderContent = () => {
    if (isBinaryPath(path)) {
      return <PanelMessage>This binary file cannot be displayed</PanelMessage>;
    }
    if (hasFailed) {
      return (
        <PanelMessage>
          This file could not be loaded. It may not exist, or GitHub is limiting
          requests.
        </PanelMessage>
      );
    }
    if (content === undefined) return <Loader />;
    if (content === '') return <PanelMessage>This file is empty</PanelMessage>;
    if (imageMediaTypeOf(path)) {
      return (
        <div className="flex h-full items-center justify-center p-4">
          <img
            alt={path}
            className="max-h-full max-w-full object-contain"
            src={content}
          />
        </div>
      );
    }
    return <CodeView content={content} isActive={isActive} path={path} />;
  };

  return (
    <div className="flex h-full flex-col">
      <Breadcrumbs path={path} />
      <div className="min-h-0 flex-1">{renderContent()}</div>
    </div>
  );
};
