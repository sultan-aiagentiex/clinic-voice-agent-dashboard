import { useRef } from "react";

/**
 * Sends the keyboard back to the button that opened a window.
 * If that button is gone, the first element that matches the fallback is used.
 */
export const useReturnFocus = (fallbackSelector?: string) => {
  const opener = useRef<HTMLElement | null>(null);
  return {
    rememberOpener: () => {
      opener.current = document.activeElement as HTMLElement | null;
    },
    returnFocus: () => {
      const target = opener.current?.isConnected && opener.current !== document.body
        ? opener.current
        : fallbackSelector && document.querySelector<HTMLElement>(fallbackSelector);
      if (target) target.focus();
    },
  };
};
