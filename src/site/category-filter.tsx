import { type ReactNode, useState } from "react";
import type { CategoryChip } from "./model/categories.ts";

/** The other categories are behind "+N more". */
const TOP_CATEGORIES = 10;

interface Props {
  /** Largest first. */
  chips: CategoryChip[];
  /** Category slug, null for all categories. */
  selected: string | null;
  onSelect: (slug: string | null) => void;
}

export function CategoryFilter({ chips, selected, onSelect }: Props) {
  const [expanded, setExpanded] = useState(false);
  // A category picked from the full list stays visible after the list is closed.
  const visible = expanded
    ? chips
    : chips.filter(({ slug }, index) => index < TOP_CATEGORIES || slug === selected);

  return (
    <div className="chips" role="group" aria-label="Categories">
      <Chip on={selected === null} onClick={() => onSelect(null)}>
        All
      </Chip>
      {visible.map(({ slug, name, count }) => (
        <Chip
          key={slug}
          on={slug === selected}
          onClick={() => onSelect(slug === selected ? null : slug)}
        >
          {name} <span className="ct">{count}</span>
        </Chip>
      ))}
      {chips.length > TOP_CATEGORIES && (
        <button
          type="button"
          className="chip more"
          aria-expanded={expanded}
          onClick={() => setExpanded(!expanded)}
        >
          {expanded ? "Show less" : `+${chips.length - visible.length} more`}
        </button>
      )}
    </div>
  );
}

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" className={on ? "chip on" : "chip"} aria-pressed={on} onClick={onClick}>
      {children}
    </button>
  );
}
