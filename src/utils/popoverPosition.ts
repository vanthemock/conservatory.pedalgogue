import React from 'react';

export type PopoverPreferredAlign = 'right' | 'left';

export interface PopoverPositionInput {
  anchorLeft: number;
  anchorRight: number;
  preferredWidth: number;
  viewportWidth: number;
  margin?: number;
  preferredAlign?: PopoverPreferredAlign;
}

export interface PopoverPositionResult {
  leftOffset: number;
  width: number;
  viewportLeft: number;
  viewportRight: number;
}

/**
 * Pure calculation for an absolutely positioned popover inside a `position: relative`
 * anchor wrapper so it never clips off the left or right edge of the viewport on
 * mobile, tablet, or narrow wrapped header rows.
 */
export function computeViewportClampedPopoverPosition({
  anchorLeft,
  anchorRight,
  preferredWidth,
  viewportWidth,
  margin = 12,
  preferredAlign = 'right'
}: PopoverPositionInput): PopoverPositionResult {
  const safeViewportWidth = Math.max(240, viewportWidth);
  const safeMargin = Math.max(4, Math.min(margin, Math.floor(safeViewportWidth / 8)));
  const maxAvailableWidth = Math.max(180, safeViewportWidth - safeMargin * 2);
  const width = Math.round(Math.min(preferredWidth, maxAvailableWidth));
  const maxViewportLeft = Math.max(safeMargin, safeViewportWidth - safeMargin - width);

  const rightAlignedLeft = anchorRight - width;
  const leftAlignedLeft = anchorLeft;

  const fitsViewport = (candidateLeft: number) =>
    candidateLeft >= safeMargin && candidateLeft + width <= safeViewportWidth - safeMargin;

  let viewportLeft: number;

  if (preferredAlign === 'left') {
    if (fitsViewport(leftAlignedLeft)) {
      viewportLeft = leftAlignedLeft;
    } else if (fitsViewport(rightAlignedLeft)) {
      viewportLeft = rightAlignedLeft;
    } else {
      viewportLeft = Math.max(
        safeMargin,
        Math.min(Math.round((safeViewportWidth - width) / 2), maxViewportLeft)
      );
    }
  } else {
    if (fitsViewport(rightAlignedLeft)) {
      viewportLeft = rightAlignedLeft;
    } else if (fitsViewport(leftAlignedLeft)) {
      viewportLeft = leftAlignedLeft;
    } else {
      viewportLeft = Math.max(
        safeMargin,
        Math.min(Math.round((safeViewportWidth - width) / 2), maxViewportLeft)
      );
    }
  }

  viewportLeft = Math.round(Math.max(safeMargin, Math.min(viewportLeft, maxViewportLeft)));

  return {
    leftOffset: Math.round(viewportLeft - anchorLeft),
    width,
    viewportLeft,
    viewportRight: viewportLeft + width
  };
}

/**
 * Keeps an absolutely positioned dropdown/popover anchored to `anchorRef` strictly
 * inside the browser viewport without shifting off the left or right edge.
 */
export function useViewportClampedPopover(
  anchorRef: React.RefObject<HTMLElement | null>,
  isOpen: boolean,
  preferredWidth: number,
  margin: number = 12,
  preferredAlign: PopoverPreferredAlign = 'right'
): React.CSSProperties | undefined {
  const [style, setStyle] = React.useState<React.CSSProperties | undefined>(undefined);

  const updatePosition = React.useCallback(() => {
    if (!isOpen || typeof window === 'undefined' || !anchorRef.current) return;
    const rect = anchorRef.current.getBoundingClientRect();
    const viewportWidth = document.documentElement?.clientWidth || window.innerWidth;
    const pos = computeViewportClampedPopoverPosition({
      anchorLeft: rect.left,
      anchorRight: rect.right,
      preferredWidth,
      viewportWidth,
      margin,
      preferredAlign
    });
    setStyle({
      left: `${pos.leftOffset}px`,
      right: 'auto',
      width: `${pos.width}px`
    });
  }, [anchorRef, isOpen, preferredWidth, margin, preferredAlign]);

  React.useLayoutEffect(() => {
    if (!isOpen) return;
    updatePosition();
    window.addEventListener('resize', updatePosition);
    window.addEventListener('orientationchange', updatePosition);
    return () => {
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('orientationchange', updatePosition);
    };
  }, [isOpen, updatePosition]);

  return style;
}
