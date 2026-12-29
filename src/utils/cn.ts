/**
 * Joins class names, skipping the falsy ones. Conflicting Tailwind classes are
 * not merged: pick one or the other with a condition.
 */
export const cn = (
  ...classNames: (string | false | null | undefined)[]
): string => classNames.filter(Boolean).join(' ');
