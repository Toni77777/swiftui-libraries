import Link from "next/link";
import { type CategoryChip, categoryPath } from "./model/categories.ts";

/** Links to category pages. Unlike the chips of the filter, crawlers can follow them. */
export function CategoryLinks({ title, chips }: { title: string; chips: CategoryChip[] }) {
  return (
    <section className="in cats" id="categories" aria-labelledby="categories-title">
      <h2 id="categories-title">{title}</h2>
      <ul className="chips">
        {chips.map(({ slug, name, count }) => (
          <li key={slug}>
            {/* Without prefetch: the browser would load every category that is on the screen. */}
            <Link className="chip" href={categoryPath(slug)} prefetch={false}>
              {name} <span className="ct">{count}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
