import { LIST_URL } from "../catalog/source.ts";

export function Footer() {
  return (
    <footer>
      <div className="in">
        <div className="fw">
          <p className="fl">This site is generated from README.md. Spotted something missing?</p>
          <a className="btn solid" href={LIST_URL} target="_blank" rel="noopener">
            Add a library on GitHub
          </a>
        </div>
        <p className="fine">
          Not affiliated with Apple. Swift and SwiftUI are trademarks of Apple Inc.
        </p>
      </div>
    </footer>
  );
}
