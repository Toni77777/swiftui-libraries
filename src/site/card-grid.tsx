"use client";

import { LibraryCard } from "./library-card.tsx";
import type { Card } from "./model/cards.ts";
import { useScrollingClass } from "./use-scrolling-class.ts";

/** All cards at once, without the filters of the home page. */
export function CardGrid({ cards }: { cards: Card[] }) {
  useScrollingClass();
  return (
    <div className="grid even">
      {cards.map((card) => (
        <LibraryCard key={card.id} card={card} later={false} />
      ))}
    </div>
  );
}
