import type { KeyboardEvent, ReactNode, TouchEvent } from 'react';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { cn } from '../utils/cn';
import { floatingSurfaceClass } from './surface';

type Point = { x: number; y: number };

/** Space kept between the menu and the edges of the window. */
const VIEWPORT_MARGIN = 4;

/** iOS has no `contextmenu` event: a long press stands in for it. */
const LONG_PRESS_MS = 500;

const Menu = ({
  children,
  onClose,
  position,
}: {
  children: ReactNode;
  onClose: () => void;
  position: Point;
}) => {
  const menuRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });

  useLayoutEffect(() => {
    const menu = menuRef.current;
    if (!menu) return;

    const previousFocus = document.activeElement;
    menu.showPopover();
    menu.focus();

    return () => {
      if (menu.contains(document.activeElement)) {
        (previousFocus as HTMLElement | null)?.focus?.();
      }
    };
  }, []);

  useLayoutEffect(() => {
    const menu = menuRef.current;
    if (!menu) return;

    const maxX = window.innerWidth - menu.offsetWidth - VIEWPORT_MARGIN;
    const maxY = window.innerHeight - menu.offsetHeight - VIEWPORT_MARGIN;
    menu.style.left = `${Math.max(VIEWPORT_MARGIN, Math.min(position.x, maxX))}px`;
    menu.style.top = `${Math.max(VIEWPORT_MARGIN, Math.min(position.y, maxY))}px`;
  }, [position]);

  // Not left to `popover="auto"`: on macOS and Linux, releasing the button of
  // the right click that opened the menu would close it.
  useLayoutEffect(() => {
    const close = () => onCloseRef.current();
    const closeFromOutside = (event: Event) => {
      if (!menuRef.current?.contains(event.target as Node)) close();
    };

    document.addEventListener('pointerdown', closeFromOutside, true);
    document.addEventListener('wheel', closeFromOutside, { passive: true });
    window.addEventListener('blur', close);
    window.addEventListener('resize', close);

    return () => {
      document.removeEventListener('pointerdown', closeFromOutside, true);
      document.removeEventListener('wheel', closeFromOutside);
      window.removeEventListener('blur', close);
      window.removeEventListener('resize', close);
    };
  }, []);

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const items = [
      ...event.currentTarget.querySelectorAll<HTMLElement>('[role=menuitem]'),
    ];
    const index = items.indexOf(document.activeElement as HTMLElement);

    switch (event.key) {
      case 'ArrowDown':
        items[(index + 1) % items.length].focus();
        break;
      case 'ArrowUp':
        items.at(index <= 0 ? -1 : index - 1)?.focus();
        break;
      case 'Home':
        items[0].focus();
        break;
      case 'End':
        items.at(-1)?.focus();
        break;
      case 'Escape':
      case 'Tab':
        onClose();
        break;
      default:
        return;
    }

    event.preventDefault();
    event.stopPropagation();
  };

  return (
    <div
      className={cn('fixed min-w-44 origin-top-left p-1', floatingSurfaceClass)}
      onClick={(event) => {
        if ((event.target as Element).closest('[role=menuitem]')) onClose();
      }}
      onContextMenu={(event) => event.preventDefault()}
      onKeyDown={handleKeyDown}
      popover="manual"
      ref={menuRef}
      role="menu"
      tabIndex={-1}
    >
      {children}
    </div>
  );
};

type ContextMenuProps = {
  /** Area answering to a right click or a long press. */
  children: ReactNode;
  className?: string;
  /** Items of the menu. Nothing opens when it is empty. */
  menu: ReactNode;
  onMouseDown?: (event: MouseEvent) => void;
  /** Called with the pressed element, before the menu opens. */
  onOpen?: (target: Element) => void;
  title?: string;
};

export const ContextMenu = ({
  children,
  menu,
  onOpen,
  ...props
}: ContextMenuProps) => {
  const [position, setPosition] = useState<Point | null>(null);
  const longPressRef = useRef<{ hasOpened: boolean; timer: number }>(null);

  const open = (target: EventTarget | null, point: Point) => {
    onOpen?.(target as Element);
    setPosition(point);
  };

  const cancelLongPress = () => {
    clearTimeout(longPressRef.current?.timer);
  };
  useEffect(() => cancelLongPress, []);

  const startLongPress = ({ target, touches }: TouchEvent<HTMLDivElement>) => {
    cancelLongPress();
    if (touches.length !== 1) return;

    const { clientX: x, clientY: y } = touches[0];
    const press = {
      hasOpened: false,
      timer: window.setTimeout(() => {
        press.hasOpened = true;
        open(target, { x, y });
      }, LONG_PRESS_MS),
    };
    longPressRef.current = press;
  };

  return (
    <>
      <div
        onContextMenu={(event) => {
          event.preventDefault();
          cancelLongPress();
          open(event.target, { x: event.clientX, y: event.clientY });
        }}
        onTouchCancel={cancelLongPress}
        onTouchEnd={(event) => {
          cancelLongPress();
          // Lifting the finger must not click what is under the menu.
          if (longPressRef.current?.hasOpened) event.preventDefault();
        }}
        onTouchMove={cancelLongPress}
        onTouchStart={startLongPress}
        {...props}
      >
        {children}
      </div>
      {position && menu
        ? createPortal(
            <Menu onClose={() => setPosition(null)} position={position}>
              {menu}
            </Menu>,
            document.body
          )
        : null}
    </>
  );
};

export const ContextMenuItem = ({
  children,
  onClick,
}: {
  children: ReactNode;
  onClick: () => void;
}) => (
  <button
    className="flex h-8 w-full cursor-pointer items-center gap-2 rounded-lg px-2 text-xs text-text/80 outline-none select-none focus:bg-text/10 focus:text-text [&_svg]:size-3.5 [&_svg]:shrink-0"
    onClick={onClick}
    // The focus marks the current item, for the mouse and the keyboard alike.
    onPointerMove={(event) => event.currentTarget.focus()}
    role="menuitem"
    tabIndex={-1}
    type="button"
  >
    {children}
  </button>
);

export const ContextMenuSeparator = () => (
  <hr className="-mx-1 my-1 border-border" />
);

export const ContextMenuShortcut = ({ children }: { children: ReactNode }) => (
  <span className="ml-auto pl-4 text-muted-foreground">{children}</span>
);
