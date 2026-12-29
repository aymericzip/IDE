import { useAtomValue } from 'jotai';
import { Fragment, useMemo, useState } from 'react';
import { ChevronRight } from '../icons';
import { Popover } from '../popover';
import { ScrollFade } from '../scroll-fade';
import { openFileAtom, treeAtom } from './atoms';
import { FileIcon, FolderIcon } from './Tree/TreeIcons';
import type { TreeNode } from './types';

/** Files and folders found next to the segment at `depth` of a path. */
const findSiblings = (
  tree: TreeNode[],
  segments: string[],
  depth: number
): TreeNode[] => {
  let nodes = tree;

  for (const segment of segments.slice(0, depth)) {
    nodes = nodes.find(({ name }) => name === segment)?.children ?? [];
  }

  return nodes;
};

const PickerItem = ({
  depth = 0,
  node,
  onOpen,
}: {
  depth?: number;
  node: TreeNode;
  onOpen: (path: string) => void;
}) => {
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <>
      <button
        aria-expanded={node.children ? isExpanded : undefined}
        className="flex h-7 w-full shrink-0 cursor-pointer items-center gap-2 rounded-lg pr-2 text-left text-text/80 outline-none hover:bg-text/5 hover:text-text focus-visible:bg-text/10"
        onClick={() => {
          if (node.children) setIsExpanded((isOpen) => !isOpen);
          else onOpen(node.path);
        }}
        style={{ paddingLeft: depth * 14 + 8 }}
        type="button"
      >
        {node.children ? (
          <FolderIcon isOpen={isExpanded} name={node.name} />
        ) : (
          <FileIcon name={node.name} />
        )}
        <span className="truncate">{node.name}</span>
      </button>
      {isExpanded
        ? node.children?.map((child) => (
            <PickerItem
              depth={depth + 1}
              key={child.path}
              node={child}
              onOpen={onOpen}
            />
          ))
        : null}
    </>
  );
};

const SegmentPicker = ({
  depth,
  onClose,
  segments,
}: {
  depth: number;
  onClose: () => void;
  segments: string[];
}) => {
  const tree = useAtomValue(treeAtom);
  const { open } = useAtomValue(openFileAtom);
  const siblings = useMemo(
    () => findSiblings(tree, segments, depth),
    [tree, segments, depth]
  );

  return (
    <ScrollFade className="flex max-h-72 [scrollbar-width:thin] flex-col p-1 text-xs">
      {siblings.map((node) => (
        <PickerItem
          key={node.path}
          node={node}
          onOpen={(path) => {
            open(path);
            onClose();
          }}
        />
      ))}
    </ScrollFade>
  );
};

/** Path of a file, where each segment opens the list of its siblings. */
export const Breadcrumbs = ({ path }: { path: string }) => {
  const segments = useMemo(() => path.split('/'), [path]);

  return (
    <nav aria-label="File path" className="shrink-0 border-b" dir="ltr">
      <ScrollFade
        className="flex h-8 [scrollbar-width:none] items-center gap-0.5 px-3 text-xs text-muted-foreground"
        orientation="horizontal"
      >
        {segments.map((segment, depth) => (
          <Fragment key={segments.slice(0, depth + 1).join('/')}>
            {depth > 0 ? (
              <ChevronRight className="size-3 shrink-0 text-neutral/60" />
            ) : null}
            <Popover
              isCurrentPage={depth === segments.length - 1}
              trigger={segment}
              triggerClassName="cursor-pointer rounded-md px-1 py-0.5 whitespace-nowrap outline-none hover:text-foreground focus-visible:ring-1 focus-visible:ring-ring aria-[current]:text-foreground"
            >
              {(close) => (
                <SegmentPicker
                  depth={depth}
                  onClose={close}
                  segments={segments}
                />
              )}
            </Popover>
          </Fragment>
        ))}
      </ScrollFade>
    </nav>
  );
};
