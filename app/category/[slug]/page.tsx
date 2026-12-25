import type { Metadata, ResolvingMetadata } from "next";
import Link from "next/link";
import data from "../../../data/data.json";
import type { SiteData } from "../../../src/catalog/types.ts";
import { Art, placeholderFor } from "../../../src/site/art.tsx";
import { siteAddress } from "../../../src/site/base-path.ts";
import { CardGrid } from "../../../src/site/card-grid.tsx";
import { CategoryLinks } from "../../../src/site/category-links.tsx";
import { CompareTable } from "../../../src/site/compare-table.tsx";
import { Footer } from "../../../src/site/footer.tsx";
import { Header } from "../../../src/site/header.tsx";
import {
  categoryCards,
  categoryPath,
  highlights,
  pagedChips,
} from "../../../src/site/model/categories.ts";

const site: SiteData = data;
const chips = pagedChips(site);

interface Props {
  params: Promise<{ slug: string }>;
}

/** Other addresses have no page. */
export const dynamicParams = false;

export function generateStaticParams() {
  return chips.map(({ slug }) => ({ slug }));
}

async function load(params: Props["params"]) {
  const { slug } = await params;
  const chip = chips.find((one) => one.slug === slug);
  if (!chip) throw new Error(`No page for the category "${slug}"`);
  return { ...chip, cards: categoryCards(site, slug) };
}

export async function generateMetadata(
  { params }: Props,
  parent: ResolvingMetadata,
): Promise<Metadata> {
  const { name, slug, count, cards } = await load(params);
  const title = `SwiftUI ${name} libraries: ${count} compared, with previews`;
  const examples = cards.slice(0, 3).map((card) => card.name);
  const description = `Compare ${count} ${name} libraries for SwiftUI, such as ${examples.join(", ")}. See previews, GitHub stars, last commits, platforms and the minimum iOS version.`;
  const { SITE_ORIGIN, SITE_BASE_PATH } = process.env;
  const url = siteAddress(SITE_ORIGIN, SITE_BASE_PATH, categoryPath(slug));
  // These tags replace all the ones from the layout, so the picture is passed on.
  const { openGraph } = await parent;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      siteName: "Awesome SwiftUI Libraries",
      title,
      description,
      url,
      images: openGraph?.images ?? [],
    },
  };
}

export default async function CategoryPage({ params }: Props) {
  const { name, slug, count, cards } = await load(params);
  const { art, field } = placeholderFor(slug);
  return (
    <div className="page">
      <Header>
        <a href="#gallery">Gallery</a>
        <a href="#compare">Compare</a>
        <a href="#categories">Categories</a>
      </Header>
      <main className="category">
        <section className="in hero">
          <div>
            <nav className="crumbs" aria-label="Breadcrumb">
              <Link href="/">All libraries</Link>
              <span aria-hidden="true">/</span>
              <span aria-current="page">{name}</span>
            </nav>
            <h1>SwiftUI {name} libraries</h1>
            <p className="lead">
              {count} {name} libraries for SwiftUI. Look at the components, then compare stars, last
              commits, platforms and the minimum iOS version. {highlights(cards)}
            </p>
          </div>
          <div className={`t ${field}`} aria-hidden="true">
            <Art name={art} />
          </div>
        </section>
        <section className="in gallery" id="gallery" aria-label="Gallery">
          <CardGrid cards={cards} />
        </section>
        <CompareTable category={name} cards={cards} updatedAt={site.updatedAt} />
        <CategoryLinks
          title="More categories"
          chips={chips.filter((chip) => chip.slug !== slug)}
        />
      </main>
      <Footer />
    </div>
  );
}
