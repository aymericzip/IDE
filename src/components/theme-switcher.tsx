import { MoonIcon, SunIcon } from 'lucide-react';
import { type Theme, useTheme } from '../providers';
import { replaceSearchParam } from '../url-utils';
import { cn } from '../utils/cn';

const CHOICES = [
  { Icon: SunIcon, label: 'Light mode', value: 'light' },
  { Icon: MoonIcon, label: 'Dark mode', value: 'dark' },
] as const satisfies { Icon: unknown; label: string; value: Theme }[];

/** Same look as the `SwitchSelector` of `@intlayer/design-system`. */
export const ThemeSwitcher = () => {
  const { setTheme, theme } = useTheme();

  return (
    <fieldset className="relative flex shrink-0 rounded-full border p-0.5">
      <legend className="sr-only">Theme</legend>
      <span
        aria-hidden="true"
        className={cn(
          'absolute inset-y-0.5 left-0.5 w-7 rounded-full bg-foreground transition-transform duration-300 ease-in-out motion-reduce:transition-none',
          theme === 'dark' && 'translate-x-full'
        )}
      />
      {CHOICES.map(({ Icon, label, value }) => (
        <label
          className="relative flex h-5.5 w-7 cursor-pointer items-center justify-center rounded-full transition-colors duration-300 has-checked:text-background has-focus-visible:ring-2 has-focus-visible:ring-ring"
          key={value}
          title={label}
        >
          <input
            aria-label={label}
            checked={theme === value}
            className="sr-only"
            name="theme"
            onChange={() => {
              setTheme(value);
              replaceSearchParam('theme', value);
            }}
            type="radio"
            value={value}
          />
          <Icon aria-hidden="true" size={14} />
        </label>
      ))}
    </fieldset>
  );
};
