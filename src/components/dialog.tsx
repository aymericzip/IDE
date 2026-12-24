import { Dialog as DialogPrimitive } from '@base-ui/react/dialog';
import type { BaseUIProps } from '../utils/base-ui-props';
import { cn } from '../utils/cn';
import { floatingSurfaceClass } from './surface';

export const Dialog = DialogPrimitive.Root;

export const DialogContent = (
  props: Omit<BaseUIProps<DialogPrimitive.Popup.Props>, 'className'>
) => (
  <DialogPrimitive.Portal>
    <DialogPrimitive.Backdrop className="fixed inset-0 isolate z-50 bg-black/20 duration-100 data-closed:animate-out data-closed:fade-out-0 data-open:animate-in data-open:fade-in-0" />
    <DialogPrimitive.Popup
      className={cn(
        'fixed top-[12dvh] left-1/2 z-50 w-full max-w-[min(36rem,calc(100%-2rem))] -translate-x-1/2 overflow-hidden',
        floatingSurfaceClass
      )}
      {...props}
    />
  </DialogPrimitive.Portal>
);
