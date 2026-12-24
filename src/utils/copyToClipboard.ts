import { toast } from 'sonner';

export const copyToClipboard = (text: string): void => {
  navigator.clipboard
    .writeText(text)
    .then(() => toast('Copied to clipboard'))
    .catch(() => toast.error('Could not copy to clipboard'));
};
