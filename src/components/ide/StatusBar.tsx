import { useAtomValue } from 'jotai';
import { activePathAtom, cursorAtom } from './atoms';
import { languageOf } from './languages';

export const StatusBar = () => {
  const cursor = useAtomValue(cursorAtom);
  const activePath = useAtomValue(activePathAtom);

  if (!activePath) return null;

  return (
    <div className="flex h-7 shrink-0 items-center justify-between gap-3 border-t px-4 text-xs whitespace-nowrap text-muted-foreground">
      <span>{languageOf(activePath).label}</span>
      <span className="tabular-nums">
        Ln {cursor.line}, Col {cursor.column}
      </span>
    </div>
  );
};
