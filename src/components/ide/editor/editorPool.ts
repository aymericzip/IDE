import { EDITOR_LINE_HEIGHT, EDITOR_PADDING_TOP } from './editorMetrics';
import { monaco } from './monaco';

/** Below this editor width, the minimap would hide the code it summarizes. */
const MINIMAP_MIN_WIDTH = 640;

/** Previewing files one after the other needs a single spare editor. */
const MAX_IDLE_EDITORS = 1;

type PooledEditor = {
  editor: monaco.editor.IStandaloneCodeEditor;
  element: HTMLDivElement;
};

const idleEditors: PooledEditor[] = [];

const createEditor = (container: HTMLElement): PooledEditor => {
  const element = document.createElement('div');
  element.className = 'size-full';
  container.append(element);

  let isMinimapShown = container.clientWidth >= MINIMAP_MIN_WIDTH;
  const editor = monaco.editor.create(element, {
    automaticLayout: true,
    // Marks Monaco's hidden textarea readonly instead of only swallowing edits,
    // so the browser blocks pasting rather than Monaco cancelling paste events.
    domReadOnly: true,
    fontFamily: getComputedStyle(container).fontFamily,
    fontLigatures: true,
    lineHeight: EDITOR_LINE_HEIGHT,
    minimap: {
      enabled: isMinimapShown,
      maxColumn: 69,
      renderCharacters: false,
      scale: 2,
    },
    model: null,
    padding: { top: EDITOR_PADDING_TOP },
    readOnly: true,
    scrollBeyondLastLine: false,
    scrollbar: { horizontalScrollbarSize: 8, verticalScrollbarSize: 8 },
    smoothScrolling: !window.matchMedia('(prefers-reduced-motion: reduce)')
      .matches,
    stickyScroll: { enabled: true },
  });

  editor.onDidLayoutChange(({ width }) => {
    if (width === 0 || width >= MINIMAP_MIN_WIDTH === isMinimapShown) return;
    isMinimapShown = !isMinimapShown;
    editor.updateOptions({ minimap: { enabled: isMinimapShown } });
  });

  return { editor, element };
};

/**
 * Puts an editor in `container`. Creating one takes far longer than giving it
 * another file, so the editor of a closed tab is used again.
 */
export const acquireEditor = (container: HTMLElement): PooledEditor => {
  const idleEditor = idleEditors.pop();
  if (!idleEditor) return createEditor(container);

  container.append(idleEditor.element);
  idleEditor.editor.layout();

  return idleEditor;
};

/** Takes the editor off the page, and keeps it for the next file. */
export const releaseEditor = (pooledEditor: PooledEditor): void => {
  const { editor, element } = pooledEditor;

  if (idleEditors.length >= MAX_IDLE_EDITORS) {
    editor.dispose();
    element.remove();
    return;
  }

  // The search of a file would otherwise still be open in the next one.
  editor.trigger('pool', 'closeFindWidget', null);
  editor.setModel(null);
  element.remove();
  idleEditors.push(pooledEditor);
};
