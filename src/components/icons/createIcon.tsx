import type { FC, SVGProps } from 'react';
import { cn } from '../../utils/cn';

/** Animation played when the action that holds the icon is hovered or focused. */
type IconMotion =
  | 'hop'
  | 'quarter-turn'
  | 'slide-down'
  | 'slide-left'
  | 'slide-right'
  | 'spin'
  | 'stagger-lift'
  | 'swing';

export type IconProps = Omit<SVGProps<SVGSVGElement>, 'className'> & {
  className?: string;
};

export type IconComponent = FC<IconProps>;

/**
 * Builds an icon from paths drawn in a 24 × 24 box. Port of `createIcon` from
 * `@intlayer/design-system`: the motions are in `icons.css`, and `stagger-lift`
 * moves the paths one after the other.
 *
 * Icons are hidden from assistive technologies: label the action instead.
 */
export const createIcon = (
  paths: string[],
  motion?: IconMotion
): IconComponent => {
  const Icon: IconComponent = ({ className, ...props }) => (
    <svg
      aria-hidden="true"
      className={cn('icon', className)}
      data-motion={motion}
      fill="none"
      height={24}
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={1.5}
      viewBox="0 0 24 24"
      width={24}
      xmlns="http://www.w3.org/2000/svg"
      {...props}
    >
      {paths.map((path) => (
        <path d={path} key={path} />
      ))}
    </svg>
  );

  return Icon;
};
