import { Spinner } from './spinner';

/** Centered spinner filling its container. */
export const Loader = () => (
  <output
    aria-label="Loading"
    className="flex size-full items-center justify-center"
  >
    <Spinner className="size-10" />
  </output>
);
