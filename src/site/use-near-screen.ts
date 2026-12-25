import { type RefObject, useEffect, useState } from "react";

/** How far below or above the screen an element may be to count as near. */
const MARGIN = "300px 0px";

/** An element that moves more than this many pixels in this time is only passing by. */
const PASSING = { ms: 150, px: 150 };

/**
 * True while the element is near the screen, from the moment the page moves slowly.
 * Keeps its last value once `active` is false, and stops watching.
 */
export function useNearScreen(ref: RefObject<Element | null>, active: boolean): boolean {
  const [near, setNear] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!active || !element) return;
    let timer: ReturnType<typeof setTimeout>;
    const settle = (before: number) => {
      timer = setTimeout(() => {
        const now = element.getBoundingClientRect().top;
        if (Math.abs(now - before) <= PASSING.px) setNear(true);
        else settle(now);
      }, PASSING.ms);
    };
    const observer = new IntersectionObserver(
      (entries) => {
        clearTimeout(timer);
        const entry = entries.at(-1);
        if (entry?.isIntersecting) settle(entry.boundingClientRect.top);
        else setNear(false);
      },
      { rootMargin: MARGIN },
    );
    observer.observe(element);
    return () => {
      clearTimeout(timer);
      observer.disconnect();
    };
  }, [ref, active]);

  return near;
}
