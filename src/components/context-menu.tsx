import { ContextMenu as ContextMenuPrimitive } from '@base-ui/react/context-menu';
import type { ReactNode } from 'react';
import { cn } from '../utils/cn';
import { floatingSurfaceClass } from './surface';

export const ContextMenu = ContextMenuPrimitive.Root;
export const ContextMenuTrigger = ContextMenuPrimitive.Trigger;

export const ContextMenuContent = ({ children }: { children: ReactNode }) => (
  <ContextMenuPrimitive.Portal>
    <ContextMenuPrimitive.Positioner className="isolate z-50 outline-none">
      <ContextMenuPrimitive.Popup
        className={cn(
          'min-w-44 origin-(--transform-origin) p-1',
          floatingSurfaceClass
        )}
      >
        {children}
      </ContextMenuPrimitive.Popup>
    </ContextMenuPrimitive.Positioner>
  </ContextMenuPrimitive.Portal>
);

export const ContextMenuItem = ({
  children,
  onClick,
}: {
  children: ReactNode;
  onClick: () => void;
}) => (
  <ContextMenuPrimitive.Item
    className="flex h-8 cursor-pointer items-center gap-2 rounded-lg px-2 text-xs text-text/80 outline-none select-none data-highlighted:bg-text/10 data-highlighted:text-text [&_svg]:size-3.5 [&_svg]:shrink-0"
    onClick={onClick}
  >
    {children}
  </ContextMenuPrimitive.Item>
);

export const ContextMenuSeparator = () => (
  <ContextMenuPrimitive.Separator className="-mx-1 my-1 h-px bg-border" />
);

export const ContextMenuShortcut = ({ children }: { children: ReactNode }) => (
  <span className="ml-auto pl-4 text-muted-foreground">{children}</span>
);
