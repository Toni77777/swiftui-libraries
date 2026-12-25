import { memo } from "react";
import { CopyUrlButton } from "./copy-button.tsx";
import { StarIcon } from "./icons.tsx";
import type { Card } from "./model/cards.ts";
import { formatMonth, formatStars, platformBadge } from "./model/format.ts";
import { Preview } from "./preview.tsx";

/** Memoized: a key press in the search would otherwise render every card on the page again. */
export const LibraryCard = memo(function LibraryCard({ card }: { card: Card }) {
  return (
    <article className="lib">
      <Preview name={card.name} categorySlug={card.categorySlug} src={card.preview} />
      <div className="hd">
        <h3>
          <a href={card.url} target="_blank" rel="noopener">
            {card.name}
          </a>
        </h3>
        {card.stars !== null && (
          <span className="stars">
            <StarIcon />
            <span className="vh">Stars: </span>
            {formatStars(card.stars)}
          </span>
        )}
      </div>
      <p className="desc">{card.description}</p>
      <div className="tags">
        <b>{card.category}</b>
        {card.platforms.length > 0 && (
          <ul className="plats" aria-label="Platforms">
            {card.platforms.map((platform) => {
              const { label, hint } = platformBadge(platform);
              return (
                <li key={platform.name} title={hint}>
                  {label}
                </li>
              );
            })}
          </ul>
        )}
      </div>
      {card.lastCommitAt !== null && (
        <p className="upd">Updated {formatMonth(card.lastCommitAt)}</p>
      )}
      <div className="act">
        <CopyUrlButton name={card.name} url={card.url} />
      </div>
    </article>
  );
});
