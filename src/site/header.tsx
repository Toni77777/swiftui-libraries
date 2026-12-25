import Link from "next/link";
import type { ReactNode } from "react";
import { LIST_URL } from "../catalog/source.ts";
import { StarIcon } from "./icons.tsx";
import { SuggestLink } from "./suggest-link.tsx";

/** `children` are the links to the sections of the page. */
export function Header({ children }: { children: ReactNode }) {
  return (
    <div className="in">
      <header className="top">
        <Link className="logo" href="/">
          Awesome SwiftUI Libraries
        </Link>
        <nav aria-label="Sections">{children}</nav>
        <SuggestLink className="btn suggest" />
        <a className="btn solid" href={LIST_URL} target="_blank" rel="noopener">
          <StarIcon />
          Star on GitHub
        </a>
      </header>
    </div>
  );
}
