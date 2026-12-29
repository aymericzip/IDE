import type { FC, HTMLAttributes, Ref } from 'react';
import { useEffect, useMemo, useRef } from 'react';
import {
  attachScrollFade,
  type ScrollFadeOptions,
} from '../utils/attachScrollFade';
import { cn } from '../utils/cn';
import { composeRefs } from '../utils/composeRefs';

type ScrollFadeProps = Omit<HTMLAttributes<HTMLDivElement>, 'className'> &
  ScrollFadeOptions & {
    className?: string;
    ref?: Ref<HTMLDivElement>;
  };

/**
 * Scroll container that fades out the edges where content continues.
 *
 * Port of `ScrollFade` from `@intlayer/design-system`. A fade grows with the
 * distance already scrolled (up to `fadeSize`) and vanishes once the edge is
 * reached. Values are written straight to CSS variables, without re-rendering.
 */
export const ScrollFade: FC<ScrollFadeProps> = ({
  orientation = 'vertical',
  fadeSize = 32,
  className,
  children,
  ref,
  ...props
}) => {
  const elementRef = useRef<HTMLDivElement>(null);
  // A new callback ref on every render would detach and re-attach the caller's.
  const composedRef = useMemo(() => composeRefs(elementRef, ref), [ref]);

  useEffect(() => {
    if (!elementRef.current) return;
    return attachScrollFade(elementRef.current, { orientation, fadeSize });
  }, [orientation, fadeSize]);

  return (
    <div
      ref={composedRef}
      className={cn(
        orientation === 'vertical' ? 'overflow-y-auto' : 'overflow-x-auto',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
};
