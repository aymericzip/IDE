import type { FC, HTMLAttributes, Ref } from 'react';
import { useEffect, useMemo, useRef } from 'react';
import { cn } from '../utils/cn';
import { composeRefs } from '../utils/composeRefs';
import { observeScrollExtent } from '../utils/observeScrollExtent';

export type ScrollFadeOrientation = 'vertical' | 'horizontal';

export type ScrollFadeProps = HTMLAttributes<HTMLDivElement> & {
  /** Scroll axis. Defaults to `vertical`. */
  orientation?: ScrollFadeOrientation;
  /** Maximum length of each fade, in pixels. Defaults to `32`. */
  fadeSize?: number;
  ref?: Ref<HTMLDivElement>;
};

type ScrollFadeOptions = Pick<ScrollFadeProps, 'orientation' | 'fadeSize'>;

const START_VARIABLE = '--scroll-fade-start';
const END_VARIABLE = '--scroll-fade-end';
const DIRECTION_VARIABLE = '--scroll-fade-direction';

const MASK_GRADIENT = `linear-gradient(var(${DIRECTION_VARIABLE},to bottom),transparent,black var(${START_VARIABLE},0px),black calc(100% - var(${END_VARIABLE},0px)),transparent)`;

/**
 * Applies the fade of `ScrollFade` to a scroll container this app does not
 * render itself, such as the tab strip owned by Dockview.
 *
 * @returns A function removing the listeners.
 */
export const attachScrollFade = (
  element: HTMLElement,
  { orientation = 'vertical', fadeSize = 32 }: ScrollFadeOptions = {}
): (() => void) => {
  const isVertical = orientation === 'vertical';

  const updateFade = () => {
    const scrollStart = Math.abs(
      isVertical ? element.scrollTop : element.scrollLeft
    );
    const maxScroll = isVertical
      ? element.scrollHeight - element.clientHeight
      : element.scrollWidth - element.clientWidth;
    const scrollEnd = Math.max(0, maxScroll - scrollStart);

    element.style.setProperty(
      START_VARIABLE,
      `${Math.min(scrollStart, fadeSize)}px`
    );
    element.style.setProperty(
      END_VARIABLE,
      `${Math.min(scrollEnd, fadeSize)}px`
    );
  };

  element.style.setProperty(
    DIRECTION_VARIABLE,
    isVertical ? 'to bottom' : 'to right'
  );
  element.style.maskImage = MASK_GRADIENT;

  updateFade();
  element.addEventListener('scroll', updateFade, { passive: true });
  const stopObserving = observeScrollExtent(element, updateFade);

  return () => {
    element.removeEventListener('scroll', updateFade);
    stopObserving();
  };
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
