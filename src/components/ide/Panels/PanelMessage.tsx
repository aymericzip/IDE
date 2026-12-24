/** Centered line shown when a tab has no code or image to display. */
export const PanelMessage = ({ children }: { children: string }) => (
  <div className="flex h-full items-center justify-center p-4 text-center text-xs text-muted-foreground">
    {children}
  </div>
);
