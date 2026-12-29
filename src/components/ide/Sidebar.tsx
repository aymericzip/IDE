import type { KeyboardEvent, PointerEvent, ReactNode } from 'react';
import { useRef, useState } from 'react';
import { cn } from '../../utils/cn';

const WIDTH_STORAGE_KEY = 'ide:sidebar-size';
const DEFAULT_WIDTH = 240;
const MIN_WIDTH = 180;
const MAX_WIDTH = 480;

/** Dragged below this width, the sidebar closes. */
const COLLAPSE_WIDTH = MIN_WIDTH / 2;

/** Width added or removed by one arrow key press. */
const KEYBOARD_STEP = 24;

const clampWidth = (width: number): number =>
  Math.min(Math.max(width, MIN_WIDTH), MAX_WIDTH);

const readWidth = (): number => {
  try {
    const width = Number.parseFloat(
      localStorage.getItem(WIDTH_STORAGE_KEY) ?? ''
    );
    return Number.isNaN(width) ? DEFAULT_WIDTH : clampWidth(width);
  } catch {
    return DEFAULT_WIDTH;
  }
};

const storeWidth = (width: number): void => {
  try {
    localStorage.setItem(WIDTH_STORAGE_KEY, String(Math.round(width)));
  } catch {
    // Storage may be unavailable (private mode, blocked site data).
  }
};

type SidebarProps = {
  children: ReactNode;
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
};

/** Left column, resized or closed by dragging its edge. */
export const Sidebar = ({ children, isOpen, onOpenChange }: SidebarProps) => {
  const [width, setWidth] = useState(readWidth);
  const [isDragging, setIsDragging] = useState(false);
  /** Distance between the pointer and the edge when the drag started. */
  const dragOffsetRef = useRef(0);

  const drag = (event: PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;

    const nextWidth = event.clientX - dragOffsetRef.current;
    const shouldOpen = nextWidth >= COLLAPSE_WIDTH;
    if (shouldOpen !== isOpen) onOpenChange(shouldOpen);
    if (shouldOpen) setWidth(clampWidth(nextWidth));
  };

  const stopDragging = () => {
    setIsDragging(false);
    storeWidth(width);
  };

  const resizeWithKeyboard = (event: KeyboardEvent<HTMLDivElement>) => {
    const nextWidth = {
      ArrowLeft: width - KEYBOARD_STEP,
      ArrowRight: width + KEYBOARD_STEP,
      End: MAX_WIDTH,
      Home: MIN_WIDTH,
    }[event.key];
    if (nextWidth === undefined) return;

    event.preventDefault();
    setWidth(clampWidth(nextWidth));
    storeWidth(clampWidth(nextWidth));
  };

  return (
    <>
      <div
        className="max-w-[calc(100%-7.5rem)] shrink-0 overflow-hidden"
        inert={!isOpen}
        style={{ width: isOpen ? width : 0 }}
      >
        {children}
      </div>
      {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- a focusable separator is a widget */}
      <div
        aria-label="Resize sidebar"
        aria-orientation="vertical"
        aria-valuemax={MAX_WIDTH}
        aria-valuemin={MIN_WIDTH}
        aria-valuenow={Math.round(width)}
        className={cn(
          'relative z-10 w-px shrink-0 cursor-ew-resize touch-none transition-colors outline-none after:absolute after:-inset-x-1 after:inset-y-0 hover:bg-text/40 focus-visible:bg-text/40',
          isDragging ? 'bg-text/40' : 'bg-border',
          // Still there while it is dragged, to open the sidebar again.
          !isOpen && 'pointer-events-none -ml-px opacity-0'
        )}
        onKeyDown={resizeWithKeyboard}
        onLostPointerCapture={stopDragging}
        onPointerDown={(event) => {
          if (event.button !== 0) return;
          // Keeps the text of the page from being selected by the drag.
          event.preventDefault();
          event.currentTarget.setPointerCapture(event.pointerId);
          dragOffsetRef.current = event.clientX - width;
          setIsDragging(true);
        }}
        onPointerMove={drag}
        role="separator"
        tabIndex={isOpen ? 0 : -1}
      />
    </>
  );
};
