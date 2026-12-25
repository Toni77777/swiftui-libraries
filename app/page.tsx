import type { Metadata } from "next";
import data from "../data/data.json";
import { LIST_URL } from "../src/catalog/source.ts";
import type { SiteData } from "../src/catalog/types.ts";
import { Art } from "../src/site/art.tsx";
import { siteAddress } from "../src/site/base-path.ts";
import { Catalog } from "../src/site/catalog.tsx";
import { StarIcon } from "../src/site/icons.tsx";
import { toCards, toChips } from "../src/site/model/cards.ts";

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
      <div className="in">
        <header className="top" id="top">
          <a className="logo" href="#top">
            Awesome SwiftUI Libraries
          </a>
          <nav aria-label="Sections">
            <a href="#gallery">Gallery</a>
          </nav>
          <a className="btn solid" href={LIST_URL} target="_blank" rel="noopener">
            <StarIcon />
            Star on GitHub
          </a>
        </header>
      </div>
      <main>
        <Catalog cards={cards} chips={chips}>
          <div className="mos" aria-hidden="true">
            {MOSAIC.map(({ art, tile }) => (
              <div key={art} className={`t ${tile}`}>
                <Art name={art} />
              </div>
            ))}
          </div>
        </Catalog>
      </main>
      <footer>
        <div className="in">
          <div className="fw">
            <p className="fl">This site is generated from README.md. Spotted something missing?</p>
            <a className="btn solid" href={LIST_URL} target="_blank" rel="noopener">
              Add a library on GitHub
            </a>
          </div>
          <p className="fine">
            Not affiliated with Apple. Swift and SwiftUI are trademarks of Apple Inc.
          </p>
        </div>
      </footer>
    </div>
  );
}
