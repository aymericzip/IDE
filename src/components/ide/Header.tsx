import { SiGithub } from '@icons-pack/react-simple-icons';
import { useSetAtom } from 'jotai';
import { PanelLeft, Search } from 'lucide-react';
import { useState } from 'react';
import { useTheme } from '../../providers';
import { repoFromInput } from '../../url-utils';
import { cn } from '../../utils/cn';
import { Button, iconButtonClass } from '../button';
import { ThemeSwitcher } from '../theme-switcher';
import { quickOpenAtom } from './atoms';

const SEARCH_SHORTCUT = /mac|iphone|ipad/i.test(navigator.userAgent)
  ? '⌘ P'
  : 'Ctrl P';

/** Asks for the repository to open, when the address names none. */
const RepoForm = ({ onSubmit }: { onSubmit: (repo: string) => void }) => {
  const [input, setInput] = useState('');
  const [isInvalid, setIsInvalid] = useState(false);

  const submit = () => {
    const repo = repoFromInput(input);
    setIsInvalid(!repo);
    if (repo) onSubmit(repo);
  };

  return (
    <form
      className="flex min-w-0 flex-1 items-center gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <input
        aria-invalid={isInvalid}
        aria-label="GitHub repository"
        autoComplete="off"
        className="h-8 w-full max-w-md min-w-0 rounded-lg border border-transparent bg-transparent px-2 text-xs font-medium text-text transition-colors outline-none [corner-shape:squircle] placeholder:text-muted-foreground hover:border-text/15 focus:border-text/40 aria-invalid:border-error supports-[corner-shape:squircle]:rounded-xl"
        onChange={(event) => {
          setInput(event.currentTarget.value);
          setIsInvalid(false);
        }}
        placeholder="owner/repo or GitHub URL"
        spellcheck={false}
        type="text"
        value={input}
      />
      {isInvalid ? (
        <p className="shrink-0 text-xs text-error max-md:sr-only" role="alert">
          Enter owner/repo or a GitHub URL
        </p>
      ) : null}
    </form>
  );
};

type HeaderProps = {
  /** Whether the file tree is on screen, and so can be searched or hidden. */
  isReady: boolean;
  isSidebarOpen: boolean;
  onRepoChange: (repo: string) => void;
  onToggleSidebar: () => void;
  repo: string | null;
};

export const Header = ({
  isReady,
  isSidebarOpen,
  onRepoChange,
  onToggleSidebar,
  repo,
}: HeaderProps) => {
  const { isHostControlled } = useTheme();
  const setQuickOpen = useSetAtom(quickOpenAtom);

  return (
    <header className="flex h-12 shrink-0 items-center gap-2 border-b px-2">
      <Button
        aria-pressed={isSidebarOpen}
        className="disabled:opacity-50"
        disabled={!isReady}
        Icon={PanelLeft}
        label="Toggle sidebar"
        onClick={onToggleSidebar}
      />
      {repo ? (
        <p
          className="min-w-0 flex-1 truncate px-2 text-xs font-medium text-text"
          title={repo}
        >
          {repo}
        </p>
      ) : (
        <RepoForm onSubmit={onRepoChange} />
      )}
      {isReady ? (
        <button
          aria-label="Search files"
          className="flex h-8 shrink-0 cursor-pointer items-center gap-2 rounded-lg border border-text/15 px-2 text-xs text-muted-foreground transition-colors outline-none [corner-shape:squircle] hover:border-text/30 hover:text-text focus-visible:ring-1 focus-visible:ring-ring supports-[corner-shape:squircle]:rounded-xl md:w-56"
          onClick={() => setQuickOpen(true)}
          type="button"
        >
          <Search aria-hidden="true" className="size-4 shrink-0" />
          <span className="max-md:hidden">Search files…</span>
          <kbd className="ml-auto rounded-md border px-1 font-sans max-md:hidden">
            {SEARCH_SHORTCUT}
          </kbd>
        </button>
      ) : null}
      {repo ? (
        <a
          aria-label="Open on GitHub"
          className={cn(iconButtonClass)}
          href={`https://github.com/${repo}`}
          rel="noopener noreferrer nofollow"
          target="_blank"
          title="Open on GitHub"
        >
          <SiGithub aria-hidden="true" size={18} />
        </a>
      ) : null}
      {isHostControlled ? null : <ThemeSwitcher />}
    </header>
  );
};
