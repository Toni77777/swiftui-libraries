import { useEffect, useRef, useState } from "react";
import { Art, placeholderFor } from "./art.tsx";
import { drawStill, isStatic } from "./still.ts";
import { useNearScreen } from "./use-near-screen.ts";

interface Props {
  name: string;
  categorySlug: string;
  /** Address of the picture, null to show only the placeholder. */
  src: string | null;
}

/**
 * The placeholder of the category, replaced by the picture of the library once it is
 * loaded and decoded. `loading="lazy"` is not enough here: browsers start such pictures
 * thousands of pixels ahead, and a quick scroll through the page would load them all.
 */
export function Preview({ name, categorySlug, src }: Props) {
  const { art, field } = placeholderFor(categorySlug);
  const box = useRef<HTMLDivElement>(null);
  const still = useRef<HTMLCanvasElement>(null);
  const picture = useRef<HTMLImageElement>(null);
  const [ready, setReady] = useState(false);
  const near = useNearScreen(box, src !== null && !ready);

  useEffect(() => {
    const img = picture.current;
    if (src === null || !near || !img) return;
    let cancelled = false;
    img.src = src;
    // Decoding here keeps it off the main thread. A picture that fails leaves the placeholder.
    img.decode().then(
      () => {
        if (cancelled) return;
        if (still.current) drawStill(still.current, img);
        setReady(true);
      },
      () => {},
    );
    return () => {
      cancelled = true;
      // Stops the download when the card is scrolled away before it ends.
      img.removeAttribute("src");
    };
  }, [src, near]);

  return (
    <div
      ref={box}
      className={`pv ${field}${ready ? " ready" : ""}`}
      {...(ready && { role: "img", "aria-label": `${name} preview` })}
    >
      {!ready && <Art name={art} />}
      {src !== null && near && (
        <>
          {!isStatic(src) && <canvas ref={still} />}
          <img ref={picture} referrerPolicy="no-referrer" alt="" />
        </>
      )}
    </div>
  );
}
