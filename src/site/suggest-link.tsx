/** The form is .github/ISSUE_TEMPLATE/suggest-library.yml, GitHub finds it by the file name. */
export const SUGGEST_URL =
  "https://github.com/Toni77777/swiftui-libraries/issues/new?template=suggest-library.yml";

/** Opens the form for a new library on GitHub. */
export function SuggestLink({ className = "btn" }: { className?: string }) {
  return (
    <a className={className} href={SUGGEST_URL} target="_blank" rel="noopener">
      Suggest a library
    </a>
  );
}
