import { useEffect, useState } from "react";

const LABELS = { idle: "Copy SPM URL", copied: "URL copied", failed: "Copy failed" };

/** How long the button shows the result. */
const RESULT_MS = 2000;

export function CopyUrlButton({ name, url }: { name: string; url: string }) {
  // `at` restarts the two seconds when the button is pressed again.
  const [result, setResult] = useState<{ status: keyof typeof LABELS; at: number }>({
    status: "idle",
    at: 0,
  });

  useEffect(() => {
    if (result.status === "idle") return;
    const timer = setTimeout(() => setResult({ status: "idle", at: 0 }), RESULT_MS);
    return () => clearTimeout(timer);
  }, [result]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setResult({ status: "copied", at: Date.now() });
    } catch {
      setResult({ status: "failed", at: Date.now() });
    }
  }

  return (
    <button type="button" className="btn copy" onClick={copy}>
      <span aria-live="polite">{LABELS[result.status]}</span>
      <span className="vh"> for {name}</span>
    </button>
  );
}
