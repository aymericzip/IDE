import { ChevronsDownUp, ChevronsUpDown, Copy, Download } from 'lucide-react';
import type { KeyboardEvent, MouseEvent } from 'react';
import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { cn } from '../../../utils/cn';
import { copyToClipboard } from '../../../utils/copyToClipboard';
import { Button } from '../../button';
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger,
} from '../../context-menu';
import { ScrollFade } from '../../scroll-fade';
import type { TreeNode } from '../types';
import { FileIcon, FolderIcon } from './TreeIcons';
import {
  buildRows,
  defaultOpenFolders,
  parentFoldersOf,
  type TreeRow,
} from './treeRows';
import { useVirtualRows } from './useVirtualRows';

const ROW_HEIGHT = 28;
const INDENT = 14;

/** Folders are open down to this depth when a repository loads. */
const DEFAULT_OPEN_DEPTH = 2;
const CLOSED_BY_DEFAULT = ['node_modules'];

const rowIdOf = (index: number) => `file-tree-row-${index}`;

type FileTreeProps = {
  activePath: string | null;
  onDownload: (row: TreeRow) => void;
  /** Opens a file, in the preview tab unless `isPinned`. */
  onOpenFile: (path: string, isPinned: boolean) => void;
  tree: TreeNode[];
};

export const FileTree = memo(
  ({ activePath, onDownload, onOpenFile, tree }: FileTreeProps) => {
    const scrollRef = useRef<HTMLDivElement>(null);
    const [openFolders, setOpenFolders] = useState<ReadonlySet<string>>(() =>
      defaultOpenFolders(tree, DEFAULT_OPEN_DEPTH, CLOSED_BY_DEFAULT)
    );
    const [focusedPath, setFocusedPath] = useState<string | null>(null);
    const [menuRow, setMenuRow] = useState<TreeRow | null>(null);

    const rows = useMemo(
      () => buildRows(tree, openFolders),
      [tree, openFolders]
    );
    const { end, scrollToRow, start } = useVirtualRows({
      containerRef: scrollRef,
      rowCount: rows.length,
      rowHeight: ROW_HEIGHT,
    });

    const focusedIndex = rows.findIndex(
      ({ path }) => path === (focusedPath ?? activePath)
    );

    // Reveals the file of the tab that has just been focused.
    const [pathToReveal, setPathToReveal] = useState<string | null>(null);
    useEffect(() => {
      if (!activePath) return;
      setFocusedPath(activePath);
      setOpenFolders((previous) => {
        const closed = parentFoldersOf(activePath).filter(
          (folder) => !previous.has(folder)
        );
        return closed.length > 0 ? new Set([...previous, ...closed]) : previous;
      });
      setPathToReveal(activePath);
    }, [activePath]);
    useEffect(() => {
      if (!pathToReveal) return;
      scrollToRow(rows.findIndex(({ path }) => path === pathToReveal));
      setPathToReveal(null);
    }, [pathToReveal, rows, scrollToRow]);

    const toggleFolder = (path: string) =>
      setOpenFolders((previous) => {
        const next = new Set(previous);
        if (!next.delete(path)) next.add(path);
        return next;
      });

    const activateRow = (row: TreeRow) => {
      setFocusedPath(row.path);
      if (row.isFolder) toggleFolder(row.path);
      else onOpenFile(row.path, false);
    };

    const focusRow = (index: number) => {
      const row = rows[index];
      if (!row) return;
      setFocusedPath(row.path);
      scrollToRow(index);
    };

    const rowFromEvent = (event: MouseEvent): TreeRow | null => {
      const element = (event.target as HTMLElement).closest<HTMLElement>(
        '[data-row]'
      );
      return element ? (rows[Number(element.dataset.row)] ?? null) : null;
    };

    const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const row = rows[focusedIndex];

      switch (event.key) {
        case 'ArrowDown':
          focusRow(Math.min(focusedIndex + 1, rows.length - 1));
          break;
        case 'ArrowUp':
          focusRow(Math.max(focusedIndex - 1, 0));
          break;
        case 'Home':
          focusRow(0);
          break;
        case 'End':
          focusRow(rows.length - 1);
          break;
        case 'ArrowRight':
          if (row?.isFolder && !row.isOpen) toggleFolder(row.path);
          else if (row?.isFolder) focusRow(focusedIndex + 1);
          break;
        case 'ArrowLeft':
          if (row?.isOpen) toggleFolder(row.path);
          else if (row) {
            focusRow(
              rows.findLastIndex(
                ({ depth }, index) =>
                  index < focusedIndex && depth === row.depth - 1
              )
            );
          }
          break;
        case 'Enter':
        case ' ':
          if (row) activateRow(row);
          break;
        default:
          return;
      }

      event.preventDefault();
    };

    const isCollapsed = openFolders.size === 0;
    const toggleLabel = isCollapsed ? 'Expand folders' : 'Collapse folders';

    return (
      <div className="flex h-full flex-col">
        <div className="flex h-10 shrink-0 items-center justify-between pr-2 pl-4">
          <h2 className="text-xs font-medium tracking-wider text-text/50 uppercase">
            Explorer
          </h2>
          <Button
            Icon={isCollapsed ? ChevronsUpDown : ChevronsDownUp}
            label={toggleLabel}
            onClick={() =>
              setOpenFolders(
                isCollapsed
                  ? defaultOpenFolders(
                      tree,
                      DEFAULT_OPEN_DEPTH,
                      CLOSED_BY_DEFAULT
                    )
                  : new Set()
              )
            }
          />
        </div>
        <ContextMenu>
          <ContextMenuTrigger
            className="min-h-0 flex-1"
            onContextMenuCapture={(event) => setMenuRow(rowFromEvent(event))}
          >
            <ScrollFade
              ref={scrollRef}
              aria-activedescendant={
                focusedIndex >= start && focusedIndex < end
                  ? rowIdOf(focusedIndex)
                  : undefined
              }
              aria-label="File tree"
              className="group/tree h-full [scrollbar-width:thin] px-2 text-xs outline-none"
              onClick={(event) => {
                const row = rowFromEvent(event);
                if (row) activateRow(row);
              }}
              onDblClick={(event) => {
                const row = rowFromEvent(event);
                if (row && !row.isFolder) onOpenFile(row.path, true);
              }}
              onKeyDown={handleKeyDown}
              role="tree"
              tabIndex={0}
            >
              <div
                className="relative"
                role="presentation"
                style={{ height: rows.length * ROW_HEIGHT }}
              >
                {rows.slice(start, end).map((row, offset) => {
                  const index = start + offset;
                  const isActive = row.path === activePath;

                  return (
                    <div
                      aria-expanded={row.isFolder ? row.isOpen : undefined}
                      aria-level={row.depth + 1}
                      aria-selected={isActive}
                      className={cn(
                        'absolute inset-x-0 flex cursor-pointer items-center gap-2 rounded-lg pr-2 text-text/80 select-none hover:bg-text/5 hover:text-text',
                        isActive &&
                          'bg-text/10 font-medium text-text hover:bg-text/10',
                        index === focusedIndex &&
                          'group-focus-visible/tree:ring-1 group-focus-visible/tree:ring-ring group-focus-visible/tree:ring-inset'
                      )}
                      data-row={index}
                      id={rowIdOf(index)}
                      key={row.path}
                      role="treeitem"
                      style={{
                        height: ROW_HEIGHT,
                        paddingLeft: row.depth * INDENT + 8,
                        top: index * ROW_HEIGHT,
                      }}
                      tabIndex={-1}
                      title={row.path}
                    >
                      {Array.from({ length: row.depth }, (_, level) => (
                        <span
                          aria-hidden="true"
                          className="absolute inset-y-0 w-px bg-border"
                          // oxlint-disable-next-line react/no-array-index-key -- the level is the identity
                          key={level}
                          style={{ left: level * INDENT + 16 }}
                        />
                      ))}
                      {row.isFolder ? (
                        <FolderIcon isOpen={row.isOpen} name={row.name} />
                      ) : (
                        <FileIcon name={row.name} />
                      )}
                      <span className="truncate">{row.name}</span>
                    </div>
                  );
                })}
              </div>
            </ScrollFade>
          </ContextMenuTrigger>
          {menuRow ? (
            <ContextMenuContent>
              <ContextMenuItem onClick={() => onDownload(menuRow)}>
                <Download /> Download
              </ContextMenuItem>
              <ContextMenuItem onClick={() => copyToClipboard(menuRow.path)}>
                <Copy /> Copy path
              </ContextMenuItem>
            </ContextMenuContent>
          ) : null}
        </ContextMenu>
      </div>
    );
  }
);
