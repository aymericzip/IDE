import type { DockviewApi, DockviewReadyEvent } from 'dockview-react';
import { useSetAtom, useStore } from 'jotai';
import { useCallback, useEffect, useRef } from 'react';
import { attachScrollFade } from '../../utils/attachScrollFade';
import { fileNameOf, isBinaryPath } from '../../utils/files';
import {
  activePathAtom,
  openFileAtom,
  pinnedTabsAtom,
  previewTabAtom,
} from './atoms';
import type { PanelParams } from './types';

const MAX_CLOSED_TABS = 20;
const MAX_HISTORY = 50;

/** Prefixes the parent folder when another tab already shows the same name. */
const titleOf = (api: DockviewApi, path: string): string => {
  const name = fileNameOf(path);
  const isTaken = api.panels.some(({ title }) => title === name);
  return isTaken ? path.split('/').slice(-2).join('/') : name;
};

const pathOf = (panel: { params?: object } | undefined): string | undefined =>
  (panel?.params as PanelParams | undefined)?.path;

type WorkspacePanelsOptions = {
  initialFiles: string[];
  /** Resolves to the content of a file, or `null` when it cannot be read. */
  loadFile: (path: string) => Promise<string | null>;
  onActivePathChange: (path: string | null) => void;
};

/** Opens, previews, closes and restores the tabs of the workspace. */
export const useWorkspacePanels = ({
  initialFiles,
  loadFile,
  onActivePathChange,
}: WorkspacePanelsOptions) => {
  const store = useStore();
  const setOpenFile = useSetAtom(openFileAtom);

  const apiRef = useRef<DockviewApi | null>(null);
  const closedPathsRef = useRef<string[]>([]);
  const historyRef = useRef({ entries: [] as string[], index: -1 });
  const cleanupsRef = useRef<(() => void)[]>([]);

  // Dockview subscribes once: the callbacks of the latest render are read here.
  const optionsRef = useRef({ loadFile, onActivePathChange });
  useEffect(() => {
    optionsRef.current = { loadFile, onActivePathChange };
  });

  const openFile = useCallback(
    (path: string, isPinned: boolean) => {
      const api = apiRef.current;
      if (!api) return;

      const existing = api.getPanel(path);
      if (existing) {
        existing.focus();
        if (isPinned && store.get(previewTabAtom) === path) {
          store.set(previewTabAtom, null);
        }
        return;
      }

      const previewTab = store.get(previewTabAtom);
      const replacedPanel =
        !isPinned && previewTab ? api.getPanel(previewTab) : undefined;
      const referenceGroup = replacedPanel?.group ?? api.activeGroup;

      const panel = api.addPanel<PanelParams>({
        component: 'file',
        id: path,
        params: { path },
        position: referenceGroup ? { referenceGroup } : undefined,
        tabComponent: 'default',
        title: titleOf(api, path),
      });
      // Removed once the new tab is in place, so its group is never empty.
      if (replacedPanel) api.removePanel(replacedPanel);
      store.set(previewTabAtom, (previous) =>
        isPinned ? (previous === path ? null : previous) : path
      );

      if (isBinaryPath(path)) return;

      void optionsRef.current
        .loadFile(path)
        .catch(() => null)
        .then((content) => {
          // The tab may have been closed while the file was loading.
          if (api.getPanel(path) !== panel) return;
          panel.api.updateParameters(
            content === null ? { hasFailed: true } : { content }
          );
        });
    },
    [store]
  );

  useEffect(() => {
    setOpenFile({ open: (path) => openFile(path, true) });
  }, [openFile, setOpenFile]);

  const handleReady = ({ api }: DockviewReadyEvent) => {
    apiRef.current = api;

    const fadeCleanups = new Map<string, () => void>();
    const attachTabsFade = (group: { element: HTMLElement; id: string }) => {
      const tabs =
        group.element.querySelector<HTMLElement>('.dv-tabs-container');
      if (!tabs) return;
      fadeCleanups.set(
        group.id,
        attachScrollFade(tabs, { orientation: 'horizontal' })
      );
    };

    const subscriptions = [
      api.onDidAddGroup(attachTabsFade),
      api.onDidRemoveGroup(({ id }) => {
        fadeCleanups.get(id)?.();
        fadeCleanups.delete(id);
      }),
      api.onDidRemovePanel((panel) => {
        const path = pathOf(panel);
        if (path) {
          closedPathsRef.current = [
            ...closedPathsRef.current.filter((closed) => closed !== path),
            path,
          ].slice(-MAX_CLOSED_TABS);
        }
        if (store.get(previewTabAtom) === panel.id) {
          store.set(previewTabAtom, null);
        }
        store.set(pinnedTabsAtom, (previous) =>
          previous.filter((id) => id !== panel.id)
        );
      }),
      api.onDidActivePanelChange(({ panel }) => {
        const path = pathOf(panel) ?? null;
        store.set(activePathAtom, path);
        optionsRef.current.onActivePathChange(path);

        const history = historyRef.current;
        if (!panel || history.entries[history.index] === panel.id) return;
        history.entries = [
          ...history.entries.slice(0, history.index + 1),
          panel.id,
        ].slice(-MAX_HISTORY);
        history.index = history.entries.length - 1;
      }),
    ];
    for (const group of api.groups) attachTabsFade(group);

    cleanupsRef.current = [
      () => {
        for (const subscription of subscriptions) subscription.dispose();
        for (const cleanup of fadeCleanups.values()) cleanup();
      },
    ];

    for (const path of initialFiles) openFile(path, true);
    api.getPanel(initialFiles[0] ?? '')?.focus();
  };

  useEffect(
    () => () => {
      for (const cleanup of cleanupsRef.current) cleanup();
      store.set(activePathAtom, null);
      store.set(previewTabAtom, null);
      store.set(pinnedTabsAtom, []);
    },
    [store]
  );

  const reopenLastClosed = () => {
    const path = closedPathsRef.current.pop();
    if (path) openFile(path, true);
  };

  const closeUnpinned = () => {
    const pinnedTabs = store.get(pinnedTabsAtom);
    const unpinned = apiRef.current?.panels.filter(
      ({ id }) => !pinnedTabs.includes(id)
    );
    for (const panel of unpinned ?? []) panel.api.close();
  };

  /** Moves through the visited tabs, skipping those closed since. */
  const navigateHistory = (step: -1 | 1) => {
    const history = historyRef.current;

    for (
      let index = history.index + step;
      index >= 0 && index < history.entries.length;
      index += step
    ) {
      const panel = apiRef.current?.getPanel(history.entries[index]);
      if (panel) {
        history.index = index;
        panel.focus();
        return;
      }
    }
  };

  return {
    apiRef,
    closeUnpinned,
    handleReady,
    navigateHistory,
    openFile,
    reopenLastClosed,
  };
};
