import { atom, getDefaultStore } from 'jotai';

export type Toast = {
  id: number;
  message: string;
  variant: 'default' | 'error';
};

/** Older toasts make room for the new ones. */
const MAX_TOASTS = 3;

let lastId = 0;

/** Messages on screen, from the oldest to the newest. */
export const toastsAtom = atom<Toast[]>([]);

/** Shows a short message in the corner of the screen. */
export const toast = (
  message: string,
  variant: Toast['variant'] = 'default'
): void => {
  lastId += 1;
  const newToast = { id: lastId, message, variant };
  getDefaultStore().set(toastsAtom, (previous) =>
    [...previous, newToast].slice(-MAX_TOASTS)
  );
};
