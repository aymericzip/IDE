import type { IDockviewPanel, IDockviewPanelHeaderProps } from 'dockview-react';
import { useAtom, useAtomValue } from 'jotai';
import {
  ArrowRightToLine,
  Columns2,
  Copy,
  CopyX,
  Pin,
  PinOff,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { cn } from '../../../utils/cn';
import { copyToClipboard } from '../../../utils/copyToClipboard';
import { fileNameOf } from '../../../utils/files';
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuShortcut,
  ContextMenuTrigger,
} from '../../context-menu';
import { pinnedTabsAtom, previewTabAtom } from '../atoms';
import { splitPanel } from '../splitPanel';
import { FileIcon } from '../Tree/TreeIcons';
import type { PanelParams } from '../types';

export const TabHeader = ({
  api,
  containerApi,
  params: { path },
}: IDockviewPanelHeaderProps<PanelParams>) => {
  const previewTab = useAtomValue(previewTabAtom);
  const [pinnedTabs, setPinnedTabs] = useAtom(pinnedTabsAtom);
  const [isActive, setIsActive] = useState(api.isActive);

  const isPinned = pinnedTabs.includes(api.id);

  useEffect(() => {
    const subscription = api.onDidActiveChange((event) =>
      setIsActive(event.isActive)
    );
    return () => subscription.dispose();
  }, [api]);

  const togglePin = () =>
    setPinnedTabs((previous) =>
      isPinned ? previous.filter((id) => id !== api.id) : [...previous, api.id]
    );

  const closePanels = (panels: IDockviewPanel[]) => {
    const unpinned = panels.filter(({ id }) => !pinnedTabs.includes(id));
    for (const panel of unpinned) panel.api.close();
  };

  const closeOthers = () =>
    closePanels(containerApi.panels.filter(({ id }) => id !== api.id));

  const closeToTheRight = () => {
    const { panels } = api.group;
    const index = panels.findIndex(({ id }) => id === api.id);
    closePanels(panels.slice(index + 1));
  };

  const CloseIcon = isPinned ? Pin : X;

  return (
    <ContextMenu>
      <ContextMenuTrigger
        className={cn(
          'group/tab flex h-full items-center gap-2 px-3 text-xs whitespace-nowrap transition-colors select-none',
          isActive ? 'text-text' : 'text-text/60 hover:text-text',
          previewTab === api.id && 'italic'
        )}
        onMouseDown={(event) => {
          if (event.button === 1 && !isPinned) {
            event.preventDefault();
            api.close();
          }
        }}
        title={path}
      >
        <FileIcon name={fileNameOf(path)} />
        {api.title}
        <button
          aria-label={isPinned ? `Unpin ${path}` : `Close ${path}`}
          className={cn(
            '-mr-1.5 flex size-5 shrink-0 cursor-pointer items-center justify-center rounded-md text-text/60 transition outline-none hover:bg-text/10 hover:text-text focus-visible:opacity-100 focus-visible:ring-1 focus-visible:ring-ring',
            !isActive &&
              !isPinned &&
              'opacity-0 group-hover/tab:opacity-100 pointer-coarse:opacity-100'
          )}
          onClick={(event) => {
            event.stopPropagation();
            if (isPinned) togglePin();
            else api.close();
          }}
          type="button"
        >
          <CloseIcon aria-hidden="true" className="size-3" />
        </button>
      </ContextMenuTrigger>
      <ContextMenuContent>
        <ContextMenuItem onClick={() => api.close()}>
          <X /> Close <ContextMenuShortcut>⌥W</ContextMenuShortcut>
        </ContextMenuItem>
        <ContextMenuItem onClick={closeOthers}>
          <CopyX /> Close others
        </ContextMenuItem>
        <ContextMenuItem onClick={closeToTheRight}>
          <ArrowRightToLine /> Close to the right
        </ContextMenuItem>
        <ContextMenuItem onClick={() => closePanels(containerApi.panels)}>
          <X /> Close all
        </ContextMenuItem>
        <ContextMenuSeparator />
        <ContextMenuItem onClick={() => copyToClipboard(path)}>
          <Copy /> Copy path
        </ContextMenuItem>
        <ContextMenuItem onClick={togglePin}>
          {isPinned ? <PinOff /> : <Pin />} {isPinned ? 'Unpin' : 'Pin'}
        </ContextMenuItem>
        <ContextMenuSeparator />
        <ContextMenuItem
          onClick={() => {
            const panel = containerApi.getPanel(api.id);
            if (panel) splitPanel(containerApi, panel);
          }}
        >
          <Columns2 /> Split right
        </ContextMenuItem>
      </ContextMenuContent>
    </ContextMenu>
  );
};
