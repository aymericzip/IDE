import type { DockviewApi, IDockviewPanel } from 'dockview-react';

/** Opens a second view of the same file, to the right of the first. */
export const splitPanel = (api: DockviewApi, panel: IDockviewPanel): void => {
  api.addPanel({
    component: panel.view.contentComponent,
    id: `${panel.id}:split-${Date.now()}`,
    params: panel.params,
    position: { direction: 'right', referencePanel: panel },
    tabComponent: 'default',
    title: panel.title ?? '',
  });
};
