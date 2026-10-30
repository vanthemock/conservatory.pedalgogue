export interface StudioToastOptions {
  icon?: string;
  actionLabel?: string;
  onAction?: () => void;
  duration?: number;
}

export interface StudioToastEventDetail {
  id: string;
  message: string;
  icon: string;
  actionLabel?: string;
  onAction?: () => void;
  duration: number;
}

export const STUDIO_TOAST_EVENT = 'pedalgogue:studio-toast';

export function showStudioToast(
  message: string,
  options: StudioToastOptions = {}
): void {
  const { icon = '✨', actionLabel, onAction, duration = 2400 } = options;
  const detail: StudioToastEventDetail = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    message,
    icon,
    actionLabel,
    onAction,
    duration,
  };

  if (typeof window !== 'undefined' && typeof CustomEvent !== 'undefined') {
    window.dispatchEvent(new CustomEvent<StudioToastEventDetail>(STUDIO_TOAST_EVENT, { detail }));
  }
}
