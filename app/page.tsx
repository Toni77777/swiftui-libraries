import data from "../data/data.json";
import { LIST_URL } from "../src/catalog/source.ts";
import type { SiteData } from "../src/catalog/types.ts";
import { Art } from "../src/site/art.tsx";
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

export default function Home() {
  const site: SiteData = data;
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
        <Catalog cards={toCards(site)} chips={toChips(site)}>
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
