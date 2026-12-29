import { observeScrollExtent } from './observeScrollExtent';

export type ScrollFadeOptions = {
  /** Scroll axis. Defaults to `vertical`. */
  orientation?: 'vertical' | 'horizontal';
  /** Maximum length of each fade, in pixels. Defaults to `32`. */
  fadeSize?: number;
};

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
