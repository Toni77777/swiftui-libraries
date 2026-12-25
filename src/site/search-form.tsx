import { type RefObject, useEffect } from "react";
import { SearchIcon } from "./icons.tsx";

/** Cmd+K or Ctrl+K puts the focus in the field. */
function useSearchShortcut(input: RefObject<HTMLInputElement | null>): void {
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      // `code` is the physical key, so the shortcut also works in a non-Latin layout.
      const isK = event.code === "KeyK" || event.key.toLowerCase() === "k";
      if (!isK || !(event.metaKey || event.ctrlKey) || event.shiftKey || event.altKey) return;
      event.preventDefault();
      input.current?.focus();
      input.current?.select();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [input]);
}

interface Props {
  inputRef: RefObject<HTMLInputElement | null>;
  query: string;
  onChange: (query: string) => void;
  onSubmit: () => void;
}

export function SearchForm({ inputRef, query, onChange, onSubmit }: Props) {
  useSearchShortcut(inputRef);
  return (
    <form
      className="search"
      role="search"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
    >
      <SearchIcon />
      <label className="vh" htmlFor="q">
        Search libraries
      </label>
      <input
        ref={inputRef}
        id="q"
        type="search"
        placeholder="Search by name, category or description"
        autoComplete="off"
        value={query}
        onChange={(event) => onChange(event.target.value)}
      />
      <kbd>⌘K</kbd>
    </form>
  );
}
