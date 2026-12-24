import { useHotkeys } from '@tanstack/react-hotkeys';
import type { DockviewApi } from 'dockview-react';
import { useSetAtom } from 'jotai';
import type { RefObject } from 'react';
import { useEffect, useRef } from 'react';
import { fontSizeAtom, quickOpenAtom, wordWrapAtom } from './atoms';
import { splitPanel } from './splitPanel';

/**
 * Bindings on Option/Alt, matched on the physical key: on macOS the character
 * typed with Option held is a symbol, not the letter.
 */
const useAltKeys = (bindings: Record<string, () => void>) => {
  const bindingsRef = useRef(bindings);
  useEffect(() => {
    bindingsRef.current = bindings;
  });

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (!event.altKey || event.metaKey || event.ctrlKey) return;

      const binding = bindingsRef.current[event.code];
      if (!binding) return;

      event.preventDefault();
      binding();
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);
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

  useHotkeys(
    [
      { callback: toggleSidebar, hotkey: 'Mod+B' },
      { callback: () => setQuickOpen((isOpen) => !isOpen), hotkey: 'Mod+P' },
      { callback: splitActivePanel, hotkey: 'Mod+\\' },
      {
        callback: () => setFontSizeDelta((delta) => delta + 2),
        hotkey: 'Mod+=',
      },
      {
        callback: () => setFontSizeDelta((delta) => Math.max(delta - 2, -6)),
        hotkey: 'Mod+-',
      },
      { callback: () => setFontSizeDelta(0), hotkey: 'Mod+0' },
      { callback: closeUnpinned, hotkey: 'Mod+Shift+W' },
      { callback: reopenLastClosed, hotkey: 'Mod+Shift+T' },
    ],
    { preventDefault: true }
  );

  useAltKeys({
    ArrowLeft: () => navigateHistory(-1),
    ArrowRight: () => navigateHistory(1),
    KeyE: focusNextTab,
    KeyT: reopenLastClosed,
    KeyW: () => apiRef.current?.activePanel?.api.close(),
    KeyZ: () => setWordWrap((isWrapped) => !isWrapped),
  });
};
