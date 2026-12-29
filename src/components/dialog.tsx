import type { ReactNode } from 'react';
import { useLayoutEffect, useRef } from 'react';
import { cn } from '../utils/cn';
import { floatingSurfaceClass } from './surface';

type DialogProps = {
  children: ReactNode;
  label: string;
  onClose: () => void;
};

/** Modal dialog, open for as long as it is rendered. */
export const Dialog = ({ children, label, onClose }: DialogProps) => {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    // Gives the focus back, which removing the element alone does not.
    return () => dialog?.close();
  }, []);

  return (
    // oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions -- Escape closes a native dialog
    <dialog
      aria-label={label}
      className={cn(
        'top-[12dvh] mx-auto w-full max-w-[min(36rem,calc(100%-2rem))] overflow-hidden backdrop:bg-black/20',
        floatingSurfaceClass
      )}
      onClick={(event) => {
        // The content covers the dialog: only its backdrop is clicked directly.
        if (event.target === event.currentTarget) onClose();
      }}
      onClose={onClose}
      ref={dialogRef}
    >
      {children}
    </dialog>
  );
};
