import placeholders from "../../design/placeholders.json";

const categories: Record<string, { art: string; field: string }> = placeholders.categories;
const drawings: Record<string, Record<string, string>> = placeholders.art;

/** For a category that has no drawing in placeholders.json yet. */
const FALLBACK = { art: "braces", field: "blue" };

export function placeholderFor(categorySlug: string) {
  return categories[categorySlug] ?? FALLBACK;
}

/** A drawing from design/placeholders.json. Its colours come from the field class around it. */
export function Art({ name }: { name: string }) {
  const drawing = drawings[name] ?? {};
  return (
    <svg className="art" viewBox={placeholders.viewBox} aria-hidden="true">
      {placeholders.layers.map(([layer = ""]) =>
        drawing[layer] ? <path key={layer} className={`r${layer}`} d={drawing[layer]} /> : null,
      )}
    </svg>
  );
}
