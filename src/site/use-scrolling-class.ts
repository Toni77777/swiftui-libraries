import { useEffect } from "react";

/** The page counts as scrolling until this long after the last scroll event. */
const SCROLL_END_MS = 150;

/**
 * Marks the page while it is scrolled. Playing GIFs takes the browser's time for every
 * frame, so for that moment the styles show a still of each picture instead.
 */
export function useScrollingClass(): void {
  useEffect(() => {
    const { classList } = document.documentElement;
    let timer: ReturnType<typeof setTimeout>;
    const onScroll = () => {
      classList.add("scrolling");
      clearTimeout(timer);
      timer = setTimeout(() => classList.remove("scrolling"), SCROLL_END_MS);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      clearTimeout(timer);
      classList.remove("scrolling");
    };
  }, []);
}
