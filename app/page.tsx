import type { Metadata } from "next";
import data from "../data/data.json";
import type { SiteData } from "../src/catalog/types.ts";
import { Art } from "../src/site/art.tsx";
import { siteAddress } from "../src/site/base-path.ts";
import { Catalog } from "../src/site/catalog.tsx";
import { CategoryLinks } from "../src/site/category-links.tsx";
import { Footer } from "../src/site/footer.tsx";
import { Header } from "../src/site/header.tsx";
import { toCards } from "../src/site/model/cards.ts";
import { pagedChips, toChips } from "../src/site/model/categories.ts";
import { toFilterOptions } from "../src/site/model/select.ts";

const MOSAIC = [
  { art: "calendar", tile: "blue x" },
  { art: "confetti", tile: "pink" },
  { art: "slider", tile: "yellow" },
  { art: "chart", tile: "mint" },
  { art: "card", tile: "coral" },
  { art: "toast", tile: "lilac h" },
  { art: "rating", tile: "yellow h" },
];

const site: SiteData = data;
const cards = toCards(site);
const chips = toChips(site);
const options = toFilterOptions(cards);
const largest = chips.slice(0, 3).map(({ name }) => name);

export const metadata: Metadata = {
  title: "Awesome SwiftUI Libraries: a visual catalog with previews",
  description: `Browse ${cards.length} SwiftUI libraries in ${chips.length} categories, such as ${largest.join(", ")}. See previews, GitHub stars, last commits and platforms before you add one.`,
  // The same page opens with any query string, this is its only address for search engines.
  alternates: { canonical: siteAddress(process.env.SITE_ORIGIN, process.env.SITE_BASE_PATH) },
};

export default function Home() {
  return (
    <div className="page">
      <Header>
        <a href="#gallery">Gallery</a>
        <a href="#categories">Categories</a>
      </Header>
      <main>
        <Catalog cards={cards} chips={chips} options={options}>
          <div className="mos" aria-hidden="true">
            {MOSAIC.map(({ art, tile }) => (
              <div key={art} className={`t ${tile}`}>
                <Art name={art} />
              </div>
            ))}
          </div>
        </Catalog>
        <CategoryLinks title="Compare by category" chips={pagedChips(site)} />
      </main>
      <Footer />
    </div>
  );
}
