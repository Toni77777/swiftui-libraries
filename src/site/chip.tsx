import type { ReactNode } from "react";

interface Props {
  on: boolean;
  onClick: () => void;
  /** Added to the look of a chip. */
  className?: string;
  /** Shown on hover. */
  hint?: string;
  children: ReactNode;
}

/** A filter that is on or off. */
export function Chip({ on, onClick, className = "", hint, children }: Props) {
  return (
    <button
      type="button"
      className={`chip ${className} ${on ? "on" : ""}`}
      title={hint}
      aria-pressed={on}
      onClick={onClick}
    >
      {children}
    </button>
  );
}
