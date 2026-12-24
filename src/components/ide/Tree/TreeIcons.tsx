import { useEffect, useState } from 'react';
import {
  areIconsReady,
  getIconSvg,
  iconsReady,
  loadIconSvg,
  resolveFileIcon,
  resolveFolderIcon,
} from '../icons';

const ICON_CLASS = 'size-4 shrink-0 [&_svg]:size-4';

const useIconsReady = () => {
  const [isReady, setIsReady] = useState(areIconsReady);

  useEffect(() => {
    if (isReady) return;
    iconsReady.then(() => setIsReady(true)).catch(() => undefined);
  }, [isReady]);

  return isReady;
};

/** Theme icon, fetched on first use and cached across components. */
const IconSvg = ({ iconName }: { iconName: string }) => {
  // Only used to re-render once a fetch has filled the shared icon cache.
  const [, setLoadedIcon] = useState('');

  useEffect(() => {
    if (!iconName || getIconSvg(iconName)) return;

    let isAlive = true;
    void loadIconSvg(iconName).then(() => {
      if (isAlive) setLoadedIcon(iconName);
    });

    return () => {
      isAlive = false;
    };
  }, [iconName]);

  return (
    <span
      aria-hidden="true"
      className={ICON_CLASS}
      // oxlint-disable-next-line react/no-danger -- SVG from the bundled material-icon-theme set
      dangerouslySetInnerHTML={{ __html: getIconSvg(iconName) }}
    />
  );
};

export const FileIcon = ({ name }: { name: string }) => {
  const isReady = useIconsReady();
  return <IconSvg iconName={isReady ? resolveFileIcon(name) : ''} />;
};

export const FolderIcon = ({
  isOpen = false,
  name,
}: {
  isOpen?: boolean;
  name: string;
}) => {
  const isReady = useIconsReady();
  return <IconSvg iconName={isReady ? resolveFolderIcon(name, isOpen) : ''} />;
};
