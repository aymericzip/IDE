import type { ComponentProps } from 'react';
import { cn } from '../utils/cn';
import type { IconComponent } from './icons';

/**
 * Icon-only `Button` of `@intlayer/design-system` (`hoverable` variant, size
 * `icon-md`). Exported to give links the same look.
 */
export const iconButtonClass =
  'inline-flex shrink-0 cursor-pointer items-center justify-center rounded-lg p-1.5 text-text transition-colors duration-300 [corner-shape:squircle] outline-none hover:bg-current/5 focus-visible:ring-1 focus-visible:ring-ring supports-[corner-shape:squircle]:rounded-xl';

type ButtonProps = Omit<
  ComponentProps<'button'>,
  'children' | 'className' | 'label'
> & {
  className?: string;
  Icon: IconComponent;
  /** Read by assistive technologies, and shown as a tooltip. */
  label: string;
};

export const Button = ({ className, Icon, label, ...props }: ButtonProps) => (
  <button
    aria-label={label}
    className={cn(iconButtonClass, className)}
    title={label}
    type="button"
    {...props}
  >
    <Icon className="size-4 shrink-0" />
  </button>
);
