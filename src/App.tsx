import type { ReactNode } from 'react';
import { lazy, Suspense, useEffect, useState } from 'react';
import { preloadCodeEditor } from './components/ide/editor/loadCodeEditor';
import { Header } from './components/ide/Header';
import type { TreeNode } from './components/ide/types';
import { Loader } from './components/loader';
import { ThemeProvider } from './providers';
import { fetchFile, fetchTree, setGithubToken } from './repo-api';
import { filesFromSearch, repoFromLocation } from './url-utils';
import './main.css';

const loadWorkspace = () => import('./components/ide/Workspace');
const Workspace = lazy(() =>
  loadWorkspace().then((module) => ({ default: module.Workspace }))
);

/** Below this width, the sidebar would leave no room to read the open file. */
const SIDEBAR_BREAKPOINT = 640;

const Notice = ({
  children,
  title,
}: {
  children?: ReactNode;
  title: string;
}) => (
  <div className="flex h-full flex-col items-center justify-center gap-2 p-8 text-center">
    <h1 className="text-lg font-medium text-balance">{title}</h1>
    <p className="max-w-md text-sm text-pretty text-muted-foreground">
      {children}
    </p>
  </div>
);

const IdeApp = () => {
  const [repo, setRepo] = useState(() =>
    repoFromLocation(window.location.pathname, window.location.search)
  );
  const [initialFiles, setInitialFiles] = useState(() =>
    filesFromSearch(window.location.search)
  );
  const [entry, setEntry] = useState<{ repo: string; tree: TreeNode[] }>();
  const [error, setError] = useState<{ detail: string; title: string }>();
  const [tokenRevision, setTokenRevision] = useState(0);
  const [isSidebarOpen, setIsSidebarOpen] = useState(
    () => window.innerWidth >= SIDEBAR_BREAKPOINT || initialFiles.length === 0
  );

  // Intlayer Studio hands over the token of a connected private repository.
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.data?.type !== 'INTLAYER_SET_TOKEN') return;
      setGithubToken(event.data.token);
      setTokenRevision((revision) => revision + 1);
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  useEffect(() => {
    if (!repo) return;

    // The server renders `/owner/repo` pages with their own title and meta
    // tags (`server/seo`). The generic shell — legacy `?repo=` links, or the
    // service worker's navigation fallback — still carries the home canonical.
    const canonical = document.querySelector<HTMLLinkElement>(
      'link[rel="canonical"]'
    )?.href;
    if (!canonical?.endsWith(`/${repo}`)) {
      document.title = `${repo} — Intlayer online IDE`;
    }
  }, [repo]);

  useEffect(() => {
    if (!repo) return;

    let isAlive = true;
    setError(undefined);

    // Fetched along with the tree rather than after it; the workspace then
    // reads both from the cache.
    const [firstFile] = initialFiles;
    void loadWorkspace();
    if (firstFile) void fetchFile(repo, firstFile).catch(() => null);

    fetchTree(repo)
      .then((tree) => {
        if (!isAlive) return;
        if (tree.length > 0) {
          setEntry({ repo, tree });
          // Not sooner: the editor is by far the largest download, and would
          // delay the tree and the text of the file.
          preloadCodeEditor(firstFile);
          return;
        }
        setError({
          detail: 'Check the name of the repository, or try again later.',
          title: 'No files found',
        });
      })
      .catch((cause: unknown) => {
        if (!isAlive) return;
        console.error(cause);
        const isPrivate =
          cause instanceof Error &&
          cause.message === 'PRIVATE_REPO_OR_NOT_FOUND';
        setError(
          isPrivate
            ? {
                detail:
                  'It may be private, and need a GitHub token, or not exist.',
                title: 'Repository not available',
              }
            : {
                detail: 'Check your connection, then reload the page.',
                title: 'The repository could not be loaded',
              }
        );
      });

    return () => {
      isAlive = false;
    };
  }, [initialFiles, repo, tokenRevision]);

  const changeRepo = (nextRepo: string) => {
    const params = new URLSearchParams(window.location.search);
    for (const name of ['repo', 'url', 'file', 'files']) params.delete(name);
    const search = params.toString();
    window.history.replaceState(
      null,
      '',
      search ? `/${nextRepo}?${search}` : `/${nextRepo}`
    );

    setInitialFiles([]);
    setRepo(nextRepo);
  };

  const isReady = !error && entry !== undefined && entry.repo === repo;

  const renderContent = () => {
    if (!repo) {
      return (
        <Notice title="Open a GitHub repository">
          Type its name above, or add it to the address:{' '}
          <code className="text-foreground">/owner/repo</code>
        </Notice>
      );
    }
    if (error) return <Notice title={error.title}>{error.detail}</Notice>;
    if (!isReady) return <Loader />;

    return (
      <Suspense fallback={<Loader />}>
        <Workspace
          initialFiles={initialFiles}
          isSidebarOpen={isSidebarOpen}
          key={entry.repo}
          onSidebarOpenChange={setIsSidebarOpen}
          repo={entry.repo}
          tree={entry.tree}
        />
      </Suspense>
    );
  };

  return (
    <>
      <Header
        isReady={isReady}
        isSidebarOpen={isSidebarOpen}
        onRepoChange={changeRepo}
        onToggleSidebar={() => setIsSidebarOpen((isOpen) => !isOpen)}
        repo={repo}
      />
      <main className="flex min-h-0 flex-1 flex-col">{renderContent()}</main>
    </>
  );
};

export const App = () => (
  <ThemeProvider>
    <IdeApp />
  </ThemeProvider>
);
