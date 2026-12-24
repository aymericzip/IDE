import { Popover as PopoverPrimitive } from '@base-ui/react/popover';
import type { BaseUIProps } from '../utils/base-ui-props';
import { cn } from '../utils/cn';
import { floatingSurfaceClass } from './surface';

export const Popover = PopoverPrimitive.Root;
export const PopoverTrigger = PopoverPrimitive.Trigger;

export const PopoverContent = (
  props: Omit<BaseUIProps<PopoverPrimitive.Popup.Props>, 'className'>
) => (
  <PopoverPrimitive.Portal>
    <PopoverPrimitive.Positioner
      align="start"
      className="isolate z-50"
      sideOffset={4}
    >
      <PopoverPrimitive.Popup
        className={cn(
          'w-56 origin-(--transform-origin) overflow-hidden',
          floatingSurfaceClass
        )}
        {...props}
      />
    </PopoverPrimitive.Positioner>
  </PopoverPrimitive.Portal>
);
