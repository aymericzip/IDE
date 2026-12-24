import 'dockview-react/dist/styles/dockview.css';
import './workspace.css';
import { DockviewReact } from 'dockview-react';
import { useAtomValue, useSetAtom } from 'jotai';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Group,
  Panel,
  type PanelImperativeHandle,
  Separator,
} from 'react-resizable-panels';
import { toast } from 'sonner';
import { fetchDownload, fetchFile } from '../../repo-api';
import { replaceSearchParam } from '../../url-utils';
import { cn } from '../../utils/cn';
import { Toaster } from '../sonner';
import { activePathAtom, treeAtom } from './atoms';
import { FilePanel } from './Panels/FilePanel';
import { PanelMessage } from './Panels/PanelMessage';
import { QuickOpenDialog } from './QuickOpenDialog';
import { StatusBar } from './StatusBar';
import { TabHeader } from './Tabs/TabHeader';
import { FileTree } from './Tree/FileTree';
import type { TreeRow } from './Tree/treeRows';
import type { TreeNode } from './types';
import { useWorkspacePanels } from './useWorkspacePanels';
import { useWorkspaceShortcuts } from './useWorkspaceShortcuts';

/** Saves a file, or a folder as a zip archive, on the visitor's device. */
const downloadPath = async (repo: string, target: TreeRow): Promise<void> => {
  const download = await fetchDownload(repo, target).catch(() => null);
  if (!download) {
    toast.error(`Could not download ${target.path}`);
    return;
  }

  const url = URL.createObjectURL(download.blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = download.name;
  link.click();
  URL.revokeObjectURL(url);
  toast(`Downloaded ${download.name}`);
};

const PANEL_COMPONENTS = { file: FilePanel };
const TAB_COMPONENTS = { default: TabHeader };
const EmptyWorkspace = () => <PanelMessage>Open a file</PanelMessage>;

const SIDEBAR_WIDTH_STORAGE_KEY = 'ide:sidebar-size';
const SIDEBAR_DEFAULT_WIDTH = 240;
const SIDEBAR_MIN_WIDTH = 180;
const SIDEBAR_MAX_WIDTH = 480;

const readSidebarWidth = (): number => {
  try {
    const width = Number.parseFloat(
      localStorage.getItem(SIDEBAR_WIDTH_STORAGE_KEY) ?? ''
    );
    if (Number.isNaN(width)) return SIDEBAR_DEFAULT_WIDTH;
    return Math.min(Math.max(width, SIDEBAR_MIN_WIDTH), SIDEBAR_MAX_WIDTH);
  } catch {
    return SIDEBAR_DEFAULT_WIDTH;
  }
};

const storeSidebarWidth = (width: number): void => {
  try {
    localStorage.setItem(SIDEBAR_WIDTH_STORAGE_KEY, String(Math.round(width)));
  } catch {
    // Storage may be unavailable (private mode, blocked site data).
  }
};

type WorkspaceProps = {
  initialFiles: string[];
  isSidebarOpen: boolean;
  onSidebarOpenChange: (isOpen: boolean) => void;
  repo: string;
  tree: TreeNode[];
};

export const Workspace = ({
  initialFiles,
  isSidebarOpen,
  onSidebarOpenChange,
  repo,
  tree,
}: WorkspaceProps) => {
  const activePath = useAtomValue(activePathAtom);
  const setTree = useSetAtom(treeAtom);
  const { handleReady, openFile, ...panels } = useWorkspacePanels({
    initialFiles,
    loadFile: (path) => fetchFile(repo, path),
    onActivePathChange: (path) => replaceSearchParam('file', path),
  });
  const handleDownload = useCallback(
    (target: TreeRow) => void downloadPath(repo, target),
    [repo]
  );

  useWorkspaceShortcuts({
    ...panels,
    toggleSidebar: () => onSidebarOpenChange(!isSidebarOpen),
  });

  useEffect(() => setTree(tree), [setTree, tree]);

  const sidebarRef = useRef<PanelImperativeHandle | null>(null);
  const [initialWidth] = useState(readSidebarWidth);
  /** Last open width: `expand()` alone would restore the minimum one. */
  const sidebarWidthRef = useRef(initialWidth);
  const [isInitiallyOpen] = useState(isSidebarOpen);

  useEffect(() => {
    const sidebar = sidebarRef.current;
    if (!sidebar || sidebar.isCollapsed() !== isSidebarOpen) return;
    if (isSidebarOpen) sidebar.resize(sidebarWidthRef.current);
    else sidebar.collapse();
  }, [isSidebarOpen]);

  /**
   * Only a drag or the arrow keys change the state from here. Sizes reported
   * after `resize()` or `collapse()` can be a step late, and reopened it.
   */
  const handleLayoutChanged = (
    _layout: unknown,
    { isUserInteraction }: { isUserInteraction: boolean }
  ) => {
    const sidebar = sidebarRef.current;
    if (!isUserInteraction || !sidebar) return;

    const isOpen = !sidebar.isCollapsed();
    if (isOpen) {
      sidebarWidthRef.current = sidebar.getSize().inPixels;
      storeSidebarWidth(sidebarWidthRef.current);
    }
    onSidebarOpenChange(isOpen);
  };

  return (
    <Group
      className="min-h-0 flex-1"
      onLayoutChanged={handleLayoutChanged}
      orientation="horizontal"
    >
      <Panel
        collapsedSize={0}
        collapsible
        defaultSize={isInitiallyOpen ? initialWidth : 0}
        groupResizeBehavior="preserve-pixel-size"
        id="sidebar"
        inert={!isSidebarOpen}
        maxSize={SIDEBAR_MAX_WIDTH}
        minSize={SIDEBAR_MIN_WIDTH}
        panelRef={sidebarRef}
      >
        <FileTree
          activePath={activePath}
          onDownload={handleDownload}
          onOpenFile={openFile}
          tree={tree}
        />
      </Panel>
      <Separator
        className={cn(
          'w-px bg-border transition-colors outline-none hover:bg-text/40 focus-visible:bg-text/40 data-[separator=active]:bg-text/40',
          !isSidebarOpen && 'hidden'
        )}
      />
      <Panel className="flex h-full flex-col" id="main" minSize={120}>
        <DockviewReact
          className="ide-dockview min-h-0 flex-1"
          components={PANEL_COMPONENTS}
          onReady={handleReady}
          tabComponents={TAB_COMPONENTS}
          watermarkComponent={EmptyWorkspace}
        />
        <StatusBar />
      </Panel>
      <QuickOpenDialog />
      <Toaster />
    </Group>
  );
};
