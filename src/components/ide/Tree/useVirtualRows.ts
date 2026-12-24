import { type RefObject, useCallback, useEffect, useState } from 'react';

/** Rows rendered beyond each edge, so a fast scroll does not show blanks. */
const OVERSCAN = 12;

type RowRange = { end: number; start: number };

/**
 * Range of the fixed-height rows visible in a scroll container. A repository
 * can hold tens of thousands of files: only these rows are rendered.
 */
export const useVirtualRows = ({
  containerRef,
  rowCount,
  rowHeight,
}: {
  containerRef: RefObject<HTMLElement | null>;
  rowCount: number;
  rowHeight: number;
}) => {
  const [range, setRange] = useState<RowRange>({ end: 60, start: 0 });

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const updateRange = () => {
      const { clientHeight, scrollTop } = container;
      const start = Math.max(0, Math.floor(scrollTop / rowHeight) - OVERSCAN);
      const end = Math.ceil((scrollTop + clientHeight) / rowHeight) + OVERSCAN;

      setRange((previous) =>
        previous.start === start && previous.end === end
          ? previous
          : { end, start }
      );
    };

    updateRange();
    container.addEventListener('scroll', updateRange, { passive: true });
    const resizeObserver = new ResizeObserver(updateRange);
    resizeObserver.observe(container);

    return () => {
      container.removeEventListener('scroll', updateRange);
      resizeObserver.disconnect();
    };
  }, [containerRef, rowHeight]);

  /** Scrolls just enough to show the row, clear of the edge fades. */
  const scrollToRow = useCallback(
    (index: number) => {
      const container = containerRef.current;
      if (!container || index < 0) return;

      const top = index * rowHeight;
      const { clientHeight, scrollTop } = container;

      if (top < scrollTop + rowHeight) {
        container.scrollTop = top - rowHeight;
      } else if (top + rowHeight * 2 > scrollTop + clientHeight) {
        container.scrollTop = top + rowHeight * 2 - clientHeight;
      }
    },
    [containerRef, rowHeight]
  );

  return {
    end: Math.min(range.end, rowCount),
    scrollToRow,
    start: Math.min(range.start, rowCount),
  };
};
