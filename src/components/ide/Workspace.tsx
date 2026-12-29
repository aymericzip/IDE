import 'dockview-react/dist/styles/dockview.css';
import './workspace.css';
import { DockviewReact } from 'dockview-react';
import { useAtomValue, useSetAtom } from 'jotai';
import { useCallback, useEffect } from 'react';
import { fetchDownload, fetchFile } from '../../repo-api';
import { replaceSearchParam } from '../../url-utils';
import { toast } from '../../utils/toast';
import { Toaster } from '../toaster';
import { activePathAtom, treeAtom } from './atoms';
import { FilePanel } from './Panels/FilePanel';
import { PanelMessage } from './Panels/PanelMessage';
import { QuickOpenDialog } from './QuickOpenDialog';
import { Sidebar } from './Sidebar';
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
    toast(`Could not download ${target.path}`, 'error');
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

  return (
    <div className="flex min-h-0 flex-1">
      <Sidebar isOpen={isSidebarOpen} onOpenChange={onSidebarOpenChange}>
        <FileTree
          activePath={activePath}
          onDownload={handleDownload}
          onOpenFile={openFile}
          tree={tree}
        />
      </Sidebar>
      <div className="flex min-w-0 flex-1 flex-col">
        <DockviewReact
          className="ide-dockview min-h-0 flex-1"
          components={PANEL_COMPONENTS}
          onReady={handleReady}
          tabComponents={TAB_COMPONENTS}
          watermarkComponent={EmptyWorkspace}
        />
        <StatusBar />
      </div>
      <QuickOpenDialog />
      <Toaster />
    </div>
  );
};
