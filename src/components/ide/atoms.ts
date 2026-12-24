import { atom } from 'jotai';
import { atomWithStorage } from 'jotai/utils';
import type { TreeNode } from './types';

export const cursorAtom = atom({ column: 1, line: 1 });
/** Path of the focused file, or `null` when no tab is open. */
export const activePathAtom = atom<string | null>(null);
/** Ids of the tabs that survive the "close all" actions. */
export const pinnedTabsAtom = atom<string[]>([]);
/** Id of the tab replaced by the next previewed file. */
export const previewTabAtom = atom<string | null>(null);
export const fontSizeAtom = atomWithStorage('idecn:fontSizeDelta', 0);
export const wordWrapAtom = atomWithStorage('idecn:wordWrap', false);
export const quickOpenAtom = atom(false);
export const treeAtom = atom<TreeNode[]>([]);
/** Opens a file in a tab that stays open. */
export const openFileAtom = atom<{ open: (path: string) => void }>({
  open: () => undefined,
});
