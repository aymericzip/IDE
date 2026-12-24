/**
 * Frame of every floating surface: menus, popovers and dialogs. Corners are
 * squircles where the browser supports them, as in `@intlayer/design-system`.
 */
export const floatingSurfaceClass =
  'rounded-xl border bg-popover text-popover-foreground shadow-lg outline-none [corner-shape:squircle] supports-[corner-shape:squircle]:rounded-2xl duration-100 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 motion-reduce:animate-none';
