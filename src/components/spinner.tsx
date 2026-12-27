import { cn } from '../utils/cn';

/** Number of squares on each side of the grid. */
const GRID_SIZE = 4;

/** Distance between the centers of two squares, in SVG units. */
const CELL_SIZE = 10;

const SPINNER_SIZE = GRID_SIZE * CELL_SIZE;

/** Duration of one wave, in seconds. */
const WAVE_DURATION = 1.6;

/** Part of the wave spent crossing the grid, then its irregularity. */
const TRAVEL_RATIO = 0.55;
const JITTER_RATIO = 0.2;

/** Deterministic 2D hash in [0, 1), the one of the design system patterns. */
const hash2d = (x: number, y: number, seed: number): number => {
  let hash =
    Math.imul(x, 374761393) +
    Math.imul(y, 668265263) +
    Math.imul(seed, 1442695041);
  hash = Math.imul(hash ^ (hash >>> 13), 1274126177);
  hash ^= hash >>> 16;
  return (hash >>> 0) / 4294967296;
};

/**
 * Squares placed by their center. The wave goes from the bottom left corner to
 * the top right one. `begin` is negative, so every square is already running.
 */
const SPINNER_SQUARES = Array.from({ length: GRID_SIZE ** 2 }, (_, index) => {
  const column = index % GRID_SIZE;
  const row = Math.floor(index / GRID_SIZE);
  const distance = (column + GRID_SIZE - 1 - row) / (2 * (GRID_SIZE - 1));
  const delayRatio =
    distance * TRAVEL_RATIO + hash2d(column, row, 7331) * JITTER_RATIO;

  return {
    x: (column + 0.5) * CELL_SIZE,
    y: (row + 0.5) * CELL_SIZE,
    begin: `${((delayRatio - 1) * WAVE_DURATION).toFixed(3)}s`,
  };
});

/** The squares swell on the first part of the wave, then rest. */
const WAVE_TIMING = {
  dur: `${WAVE_DURATION}s`,
  calcMode: 'spline',
  keyTimes: '0; 0.3; 0.75; 1',
  keySplines: '0.33 0 0.2 1; 0.4 0 0.6 1; 0 0 1 1',
  repeatCount: 'indefinite',
} as const;

/**
 * Grid of squares crossed by a wave that makes them grow and light up, in the
 * current text color. Ported from the Intlayer design system.
 */
export const Spinner = ({ className }: { className?: string }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width={SPINNER_SIZE}
    height={SPINNER_SIZE}
    viewBox={`0 0 ${SPINNER_SIZE} ${SPINNER_SIZE}`}
    fill="none"
    stroke="currentColor"
    strokeLinecap="square"
    aria-hidden="true"
    className={cn('size-full', className)}
  >
    {SPINNER_SQUARES.map(({ x, y, begin }) => (
      /* A dot with square caps: its stroke width is the side of the square */
      <path
        key={`${x}-${y}`}
        d={`M${x} ${y}h.01`}
        strokeWidth={2.5}
        strokeOpacity={0.15}
      >
        <animate
          attributeName="stroke-width"
          values="2.5; 6.5; 2.5; 2.5"
          begin={begin}
          {...WAVE_TIMING}
        />
        <animate
          attributeName="stroke-opacity"
          values="0.15; 0.8; 0.15; 0.15"
          begin={begin}
          {...WAVE_TIMING}
        />
      </path>
    ))}
  </svg>
);
