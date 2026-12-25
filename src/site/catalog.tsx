"use client";

import { type ReactNode, useMemo, useRef, useState } from "react";
import { CategoryFilter } from "./category-filter.tsx";
import { LibraryCard } from "./library-card.tsx";
import type { Card } from "./model/cards.ts";
import type { CategoryChip } from "./model/categories.ts";
import { type Sort, selectCards } from "./model/select.ts";
import { SearchForm } from "./search-form.tsx";
import { SortControl } from "./sort-control.tsx";
import { SuggestLink } from "./suggest-link.tsx";
import { useScrollingClass } from "./use-scrolling-class.ts";

/** The first card spans two columns, so 11 cards fill the grid at every width. */
const FIRST_PAGE = 11;

interface Props {
  cards: Card[];
  /** Largest first. */
  chips: CategoryChip[];
  /** Pictures next to the heading. */
  children: ReactNode;
}

export function Catalog({ cards, chips, children }: Props) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string | null>(null);
  const [sort, setSort] = useState<Sort>("stars");
  const [showAll, setShowAll] = useState(false);
  const search = useRef<HTMLInputElement>(null);
  const gallery = useRef<HTMLElement>(null);
  useScrollingClass();

  const found = useMemo(
    () => selectCards(cards, { query, category, sort }),
    [cards, query, category, sort],
  );
  const filtered = category !== null || query.trim() !== "";
  const shown = filtered || showAll ? found.length : Math.min(found.length, FIRST_PAGE);
  const hidden = found.length - shown;

  function clear() {
    setQuery("");
    setCategory(null);
    search.current?.focus();
  }

  return (
    <>
      <section className="in hero">
        <div>
          <h1>See it before you add it.</h1>
          <p className="lead">
            A visual catalog of {cards.length} SwiftUI libraries. Look at the component, check how
            alive the repo is, copy the package URL.
          </p>
          <SearchForm
            inputRef={search}
            query={query}
            onChange={setQuery}
            // On a phone the results are below the pictures.
            onSubmit={() => gallery.current?.scrollIntoView()}
          />
          <p className="meta">{chips.length} categories. Generated from README.md.</p>
        </div>
        {children}
      </section>
      <section className="in gallery" id="gallery" aria-label="Gallery" ref={gallery}>
        <CategoryFilter chips={chips} selected={category} onSelect={setCategory} />
        <div className="bar">
          <p className="count" aria-live="polite">
            <b>{shown}</b> of {cards.length} libraries
          </p>
          <SortControl value={sort} onChange={setSort} />
        </div>
        {found.length > 0 ? (
          <div className="grid">
            {/* The cards behind "Show more" are in the page too: crawlers don't press buttons. */}
            {found.map((card, index) => (
              <LibraryCard key={card.id} card={card} later={index >= shown} />
            ))}
          </div>
        ) : (
          <div className="empty">
            <h2>Nothing matches these filters</h2>
            <p>Try another category or clear the search. Know a library that fits? Suggest it.</p>
            <div className="acts">
              <button type="button" className="btn solid" onClick={clear}>
                Clear filters
              </button>
              <SuggestLink />
            </div>
          </div>
        )}
        {hidden > 0 && (
          <div className="rest">
            <button type="button" className="btn wide" onClick={() => setShowAll(true)}>
              Show {hidden} more
            </button>
          </div>
        )}
      </section>
    </>
  );
}
