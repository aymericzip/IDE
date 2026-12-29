import type { ReactNode } from 'react';
import { useId, useRef, useState } from 'react';
import { cn } from '../utils/cn';
import { floatingSurfaceClass } from './surface';

const OFFSET = 4;
const WIDTH = 224;

type PopoverProps = {
  /** Rendered while the popover is open. */
  children: (close: () => void) => ReactNode;
  isCurrentPage: boolean;
  trigger: ReactNode;
  triggerClassName: string;
};

/** Button opening a panel below it. The browser handles its dismissal. */
export const Popover = ({
  children,
  isCurrentPage,
  trigger,
  triggerClassName,
}: PopoverProps) => {
  const id = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const [isOpen, setIsOpen] = useState(false);

  const placeBelowTrigger = () => {
    const popover = popoverRef.current;
    const rect = triggerRef.current?.getBoundingClientRect();
    if (!popover || !rect) return;

    const maxLeft = window.innerWidth - WIDTH - OFFSET;
    popover.style.left = `${Math.max(OFFSET, Math.min(rect.left, maxLeft))}px`;
    popover.style.top = `${rect.bottom + OFFSET}px`;
  };

  return (
    <>
      <button
        aria-current={isCurrentPage ? 'page' : undefined}
        className={triggerClassName}
        popoverTarget={id}
        ref={triggerRef}
        type="button"
      >
        {trigger}
      </button>
      <div
        className={cn('fixed w-56 overflow-hidden', floatingSurfaceClass)}
        id={id}
        onBeforeToggle={({ newState }) => {
          if (newState === 'open') placeBelowTrigger();
          setIsOpen(newState === 'open');
        }}
        popover="auto"
        ref={popoverRef}
      >
        {isOpen ? children(() => popoverRef.current?.hidePopover()) : null}
      </div>
    </>
  );
};
