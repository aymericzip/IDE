import type { DockviewApi } from 'dockview-react';
import { useSetAtom } from 'jotai';
import type { RefObject } from 'react';
import { useEffect, useRef } from 'react';
import { isApplePlatform } from '../../utils/platform';
import { fontSizeAtom, quickOpenAtom, wordWrapAtom } from './atoms';
import { splitPanel } from './splitPanel';

/**
 * Name of the shortcut typed, such as `Mod+Shift+W` or `Alt+KeyZ`. `Mod` is
 * Command on Apple devices and Control elsewhere.
 *
 * Alt shortcuts are named after the physical key: on macOS, the character typed
 * with Option held is a symbol. So are digits, which some layouts shift.
 */
const shortcutOf = (event: KeyboardEvent): string | null => {
  const { altKey, code, ctrlKey, key, metaKey, shiftKey } = event;
  const isMod = isApplePlatform ? metaKey : ctrlKey;
  const hasOtherMod = isApplePlatform ? ctrlKey : metaKey;
  if (hasOtherMod || isMod === altKey) return null;

  const shift = shiftKey ? 'Shift+' : '';
  if (altKey) return `Alt+${shift}${code}`;

  const digit = /^Digit(\d)$/.exec(code)?.[1];
  // `-` and `=` are on digit keys in some layouts, and keep their own name.
  const name = digit && !/^[-=\\]$/.test(key) ? digit : key.toUpperCase();
  return `Mod+${shift}${name}`;
};

export const useWorkspaceShortcuts = ({
  apiRef,
  closeUnpinned,
  navigateHistory,
  reopenLastClosed,
  toggleSidebar,
}: {
  apiRef: RefObject<DockviewApi | null>;
  closeUnpinned: () => void;
  navigateHistory: (step: -1 | 1) => void;
  reopenLastClosed: () => void;
  toggleSidebar: () => void;
}) => {
  const setQuickOpen = useSetAtom(quickOpenAtom);
  const setFontSizeDelta = useSetAtom(fontSizeAtom);
  const setWordWrap = useSetAtom(wordWrapAtom);

  const splitActivePanel = () => {
    const api = apiRef.current;
    if (api?.activePanel) splitPanel(api, api.activePanel);
  };

  const focusNextTab = () => {
    const { activePanel, panels = [] } = apiRef.current ?? {};
    if (!activePanel) return;
    panels[(panels.indexOf(activePanel) + 1) % panels.length].focus();
  };

  const shortcuts: Record<string, () => void> = {
    'Alt+ArrowLeft': () => navigateHistory(-1),
    'Alt+ArrowRight': () => navigateHistory(1),
    'Alt+KeyE': focusNextTab,
    'Alt+KeyT': reopenLastClosed,
    'Alt+KeyW': () => apiRef.current?.activePanel?.api.close(),
    'Alt+KeyZ': () => setWordWrap((isWrapped) => !isWrapped),
    'Mod+-': () => setFontSizeDelta((delta) => Math.max(delta - 2, -6)),
    'Mod+0': () => setFontSizeDelta(0),
    'Mod+=': () => setFontSizeDelta((delta) => delta + 2),
    'Mod+B': toggleSidebar,
    'Mod+P': () => setQuickOpen((isOpen) => !isOpen),
    'Mod+Shift+T': reopenLastClosed,
    'Mod+Shift+W': closeUnpinned,
    'Mod+\\': splitActivePanel,
  };

  // The listener is added once, and reads the shortcuts of the last render.
  const shortcutsRef = useRef(shortcuts);
  useEffect(() => {
    shortcutsRef.current = shortcuts;
  });

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const run = shortcutsRef.current[shortcutOf(event) ?? ''];
      if (!run) return;

      event.preventDefault();
      run();
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);
};
