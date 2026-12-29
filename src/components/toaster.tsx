import { useAtom } from 'jotai';
import { useEffect, useState } from 'react';
import { cn } from '../utils/cn';
import { type Toast, toastsAtom } from '../utils/toast';

const TOAST_DURATION_MS = 5000;

const ToastItem = ({
  onDismiss,
  toast: { message, variant },
}: {
  onDismiss: () => void;
  toast: Toast;
}) => {
  const [isHovered, setIsHovered] = useState(false);

  useEffect(() => {
    if (isHovered) return;
    const timer = setTimeout(onDismiss, TOAST_DURATION_MS);
    return () => clearTimeout(timer);
    // `onDismiss` is new on every render, which must not restart the timer.
  }, [isHovered]);

  return (
    <li
      className={cn(
        'rounded-xl px-4 py-3 text-sm wrap-break-word text-foreground shadow-lg backdrop-blur transition-[opacity,translate] duration-400 ease-out [corner-shape:squircle] supports-[corner-shape:squircle]:rounded-3xl motion-reduce:transition-none starting:translate-y-full starting:opacity-0',
        variant === 'error' ? 'bg-error/40' : 'border bg-card/80'
      )}
      onPointerEnter={() => setIsHovered(true)}
      onPointerLeave={() => setIsHovered(false)}
    >
      {message}
    </li>
  );
};

/** Messages sent with `toast()`. Look of the design system's `Toaster`. */
export const Toaster = () => {
  const [toasts, setToasts] = useAtom(toastsAtom);

  return (
    <ol
      aria-label="Notifications"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-4 bottom-4 z-50 flex flex-col gap-3 *:pointer-events-auto sm:left-auto sm:w-88"
    >
      {toasts.map((toast) => (
        <ToastItem
          key={toast.id}
          onDismiss={() =>
            setToasts((previous) =>
              previous.filter(({ id }) => id !== toast.id)
            )
          }
          toast={toast}
        />
      ))}
    </ol>
  );
};
