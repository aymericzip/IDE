import { cn } from '../../lib/utils';
import { CENTER } from '../constants';

export const WatermarkPanel = () => (
  <div className={cn(CENTER, 'text-xs text-muted-foreground/30')}>
    Open a file
  </div>
);
