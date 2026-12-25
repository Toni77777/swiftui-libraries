import { memo } from "react";
import { CopyUrlButton } from "./copy-button.tsx";
import { StarIcon } from "./icons.tsx";
import { ACTIVITY_HINT } from "./model/activity.ts";
import type { Card } from "./model/cards.ts";
import { formatMonth, formatStars, platformBadge } from "./model/format.ts";
import { Preview } from "./preview.tsx";

interface Props {
  card: Card;
  /** The card waits for "Show more": it is in the page without its picture and is not visible. */
  later: boolean;
}

/** Memoized: a key press in the search would otherwise render every card on the page again. */
export const LibraryCard = memo(function LibraryCard({ card, later }: Props) {
  return (
    <article className={later ? "lib later" : "lib"}>
      {!later && (
        <Preview name={card.name} categorySlug={card.categorySlug} src={card.preview} />
      )}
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
        <p className="upd">
          {card.activity !== null && (
            <span
              className={`state ${card.activity.toLowerCase()}`}
              title={ACTIVITY_HINT[card.activity]}
            >
              {card.activity}
            </span>
          )}
          <span>Updated {formatMonth(card.lastCommitAt)}</span>
        </p>
      )}
      <div className="act">
        <CopyUrlButton name={card.name} url={card.url} />
      </div>
    </article>
  );
});
