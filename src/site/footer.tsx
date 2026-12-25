import { SuggestLink } from "./suggest-link.tsx";

export function Footer() {
  return (
    <footer>
      <div className="in">
        <div className="fw">
          <p className="fl">This site is generated from README.md. Spotted something missing?</p>
          <SuggestLink className="btn solid" />
        </div>
        <p className="fine">
          Not affiliated with Apple. Swift and SwiftUI are trademarks of Apple Inc.
        </p>
      </div>
    </footer>
  );
}
