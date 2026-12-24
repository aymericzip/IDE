import { Command } from 'cmdk';
import { useAtom, useAtomValue } from 'jotai';
import { Search } from 'lucide-react';
import { useDeferredValue, useMemo, useState } from 'react';
import { fileNameOf } from '../../utils/files';
import { Dialog, DialogContent } from '../dialog';
import { ScrollFade } from '../scroll-fade';
import { openFileAtom, quickOpenAtom, treeAtom } from './atoms';
import { flattenFiles, searchFiles } from './searchFiles';
import { FileIcon } from './Tree/TreeIcons';

const FileSearch = ({ onSelect }: { onSelect: (path: string) => void }) => {
  const tree = useAtomValue(treeAtom);
  const [query, setQuery] = useState('');
  const deferredQuery = useDeferredValue(query);

  const paths = useMemo(() => flattenFiles(tree), [tree]);
  const results = useMemo(
    () => searchFiles(paths, deferredQuery),
    [paths, deferredQuery]
  );

  return (
    <Command label="Search files" shouldFilter={false}>
      <div className="flex items-center gap-3 border-b px-4">
        <Search aria-hidden="true" className="size-4 shrink-0 text-neutral" />
        <Command.Input
          className="h-12 w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
          onValueChange={setQuery}
          placeholder="Search files…"
          value={query}
        />
      </div>
      <ScrollFade className="max-h-80 [scrollbar-width:thin] p-2">
        <Command.List>
          <Command.Empty className="py-6 text-center text-xs text-muted-foreground">
            No files found
          </Command.Empty>
          {results.map((path) => {
            const name = fileNameOf(path);

            return (
              <Command.Item
                className="flex h-9 cursor-pointer items-center gap-2 rounded-lg px-2 text-xs text-text/80 select-none data-[selected=true]:bg-text/10 data-[selected=true]:text-text"
                key={path}
                onSelect={() => onSelect(path)}
                value={path}
              >
                <FileIcon name={name} />
                <span className="shrink-0">{name}</span>
                <span className="min-w-0 truncate text-muted-foreground">
                  {path.slice(0, -name.length - 1)}
                </span>
              </Command.Item>
            );
          })}
        </Command.List>
      </ScrollFade>
    </Command>
  );
};

export const QuickOpenDialog = () => {
  const [isOpen, setIsOpen] = useAtom(quickOpenAtom);
  const { open } = useAtomValue(openFileAtom);

  return (
    <Dialog onOpenChange={setIsOpen} open={isOpen}>
      <DialogContent aria-label="Search files">
        <FileSearch
          onSelect={(path) => {
            open(path);
            setIsOpen(false);
          }}
        />
      </DialogContent>
    </Dialog>
  );
};
