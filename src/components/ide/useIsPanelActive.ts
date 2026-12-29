import type { DockviewPanelApi } from 'dockview-react';
import { useCallback, useSyncExternalStore } from 'react';

/** Whether a Dockview panel is the focused one, kept up to date. */
export const useIsPanelActive = (api: DockviewPanelApi): boolean => {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const subscription = api.onDidActiveChange(onChange);
      return () => subscription.dispose();
    },
    [api]
  );

  return useSyncExternalStore(subscribe, () => api.isActive);
};
