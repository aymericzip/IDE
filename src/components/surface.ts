/**
 * Frame of every floating surface: menus, popovers and dialogs. Corners are
 * squircles where the browser supports them, as in `@intlayer/design-system`.
 */
export const floatingSurfaceClass =
  'rounded-xl border bg-popover text-popover-foreground shadow-lg outline-none [corner-shape:squircle] supports-[corner-shape:squircle]:rounded-2xl transition-[opacity,scale] duration-100 starting:scale-95 starting:opacity-0 motion-reduce:transition-none';
