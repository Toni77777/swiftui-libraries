import type { Card } from "./model/cards.ts";
import { formatDay, formatMonth, formatStars, minimumIos } from "./model/format.ts";

interface Props {
  /** Name of the category. */
  category: string;
  cards: Card[];
  updatedAt: string;
}

export function CompareTable({ category, cards, updatedAt }: Props) {
  return (
    <section className="in compare" id="compare" aria-labelledby="compare-title">
      <h2 id="compare-title">Compare {category} libraries</h2>
      {/* The focus lets the keyboard scroll the table sideways on a narrow screen. */}
      {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex */}
      <div className="scroll" role="region" aria-labelledby="compare-title" tabIndex={0}>
        <table className="cmp">
          <thead>
            <tr>
              <th scope="col">Library</th>
              <th scope="col">Stars</th>
              <th scope="col">Last commit</th>
              <th scope="col">Minimum iOS</th>
              <th scope="col">Platforms</th>
              <th scope="col">License</th>
            </tr>
          </thead>
          <tbody>
            {cards.map((card) => (
              <tr key={card.id}>
                <th scope="row">
                  <a href={card.url} target="_blank" rel="noopener">
                    {card.name}
                  </a>
                </th>
                <td>{card.stars === null ? "Unknown" : formatStars(card.stars)}</td>
                <td>{card.lastCommitAt === null ? "Unknown" : formatMonth(card.lastCommitAt)}</td>
                <td>{minimumIos(card.platforms) ?? "Not listed"}</td>
                <td>{card.platforms.map(({ name }) => name).join(", ") || "Not listed"}</td>
                <td>{card.license ?? "Not found"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="note">
        Data from GitHub, checked on {formatDay(updatedAt)}. Platforms come from Package.swift. One
        that is not listed there may still work.
      </p>
    </section>
  );
}
