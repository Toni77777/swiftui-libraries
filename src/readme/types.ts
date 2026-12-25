import type { Library } from "../catalog/types.ts";

export type IssueKind =
  | "unparsed-line"
  | "missing-description"
  | "name-mismatch"
  | "not-repository-root"
  | "duplicate-url"
  | "broken-link"
  | "unchecked-link";

export interface Issue {
  kind: IssueKind;
  /** 1-based line in README.md. */
  line: number;
  category: string;
  name: string;
  url: string;
  detail: string;
}

/** A library together with its position in README.md. */
export interface Entry extends Library {
  category: string;
  line: number;
}
