import { useAtom, useAtomValue } from 'jotai';
import type { KeyboardEvent } from 'react';
import {
  useDeferredValue,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react';
import { cn } from '../../utils/cn';
import { fileNameOf } from '../../utils/files';
import { Dialog } from '../dialog';
import { Search } from '../icons';
import { ScrollFade } from '../scroll-fade';
import { openFileAtom, quickOpenAtom, treeAtom } from './atoms';
import { flattenFiles, searchFiles } from './searchFiles';
import { FileIcon } from './Tree/TreeIcons';

const FileSearch = ({ onSelect }: { onSelect: (path: string) => void }) => {
  const tree = useAtomValue(treeAtom);
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const deferredQuery = useDeferredValue(query);
  const listId = useId();
  const listRef = useRef<HTMLDivElement>(null);

  const paths = useMemo(() => flattenFiles(tree), [tree]);
  const results = useMemo(
    () => searchFiles(paths, deferredQuery),
    [paths, deferredQuery]
  );

  const optionIdOf = (index: number) => `${listId}-${index}`;

  useEffect(() => {
    listRef.current?.children[selectedIndex]?.scrollIntoView({
      block: 'nearest',
    });
  }, [results, selectedIndex]);

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.isComposing) return;

    switch (event.key) {
      case 'ArrowDown':
        setSelectedIndex(Math.min(selectedIndex + 1, results.length - 1));
        break;
      case 'ArrowUp':
        setSelectedIndex(Math.max(selectedIndex - 1, 0));
        break;
      case 'Enter':
        if (results[selectedIndex]) onSelect(results[selectedIndex]);
        break;
      default:
        return;
    }

    event.preventDefault();
  };

  return (
    <>
      <div className="flex items-center gap-3 border-b px-4">
        <Search className="size-4 shrink-0 text-neutral" />
        <input
          aria-activedescendant={
            results.length > 0 ? optionIdOf(selectedIndex) : undefined
          }
          aria-autocomplete="list"
          aria-controls={listId}
          aria-expanded="true"
          aria-label="Search files"
          autoComplete="off"
          className="h-12 w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
          onInput={(event) => {
            setQuery(event.currentTarget.value);
            setSelectedIndex(0);
          }}
          onKeyDown={handleKeyDown}
          placeholder="Search files…"
          role="combobox"
          spellcheck={false}
          type="text"
          value={query}
        />
      </div>
      <ScrollFade className="max-h-80 [scrollbar-width:thin] p-2">
        <div aria-label="Files" id={listId} ref={listRef} role="listbox">
          {results.map((path, index) => {
            const name = fileNameOf(path);
            const isSelected = index === selectedIndex;

            return (
              // oxlint-disable-next-line jsx-a11y/click-events-have-key-events -- the input handles the keyboard
              <div
                aria-selected={isSelected}
                className={cn(
                  'flex h-9 cursor-pointer scroll-my-2 items-center gap-2 rounded-lg px-2 text-xs select-none',
                  isSelected ? 'bg-text/10 text-text' : 'text-text/80'
                )}
                id={optionIdOf(index)}
                key={path}
                onClick={() => onSelect(path)}
                onPointerMove={() => setSelectedIndex(index)}
                role="option"
                tabIndex={-1}
              >
                <FileIcon name={name} />
                <span className="shrink-0">{name}</span>
                <span className="min-w-0 truncate text-muted-foreground">
                  {path.slice(0, -name.length - 1)}
                </span>
              </div>
            );
          })}
        </div>
        {results.length === 0 ? (
          <p className="py-6 text-center text-xs text-muted-foreground">
            No files found
          </p>
        ) : null}
      </ScrollFade>
    </>
  );
};

export const QuickOpenDialog = () => {
  const [isOpen, setIsOpen] = useAtom(quickOpenAtom);
  const { open } = useAtomValue(openFileAtom);

  if (!isOpen) return null;

  return (
    <Dialog label="Search files" onClose={() => setIsOpen(false)}>
      <FileSearch
        onSelect={(path) => {
          setIsOpen(false);
          open(path);
        }}
      />
    </Dialog>
  );
};
