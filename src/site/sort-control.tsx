import type { Sort } from "./model/select.ts";

const SORTS: { value: Sort; label: string }[] = [
  { value: "stars", label: "Stars" },
  { value: "updated", label: "Recently updated" },
  { value: "name", label: "Name" },
];

export function SortControl({ value, onChange }: { value: Sort; onChange: (sort: Sort) => void }) {
  return (
    <div className="sort" role="group" aria-label="Sort by">
      {SORTS.map((sort) => (
        <button
          key={sort.value}
          type="button"
          className={sort.value === value ? "on" : undefined}
          aria-pressed={sort.value === value}
          onClick={() => onChange(sort.value)}
        >
          {sort.label}
        </button>
      ))}
    </div>
  );
}
