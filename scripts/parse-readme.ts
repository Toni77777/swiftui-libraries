import { countLibraries, excludeProblemEntries } from "../src/readme/exclude.ts";
import { checkLinks } from "../src/readme/links.ts";
import { parseReadme } from "../src/readme/parse.ts";
import { validateEntries } from "../src/readme/validate.ts";
import { loadReadme, writeJson } from "./files.ts";

const { catalog, entries, issues: parseIssues } = parseReadme(await loadReadme(process.argv[2]));
if (entries.length === 0) throw new Error("No libraries found, files in data/ are unchanged");

const issues = [...parseIssues, ...validateEntries(entries), ...(await checkLinks(entries))].sort(
  (a, b) => a.line - b.line,
);
const published = excludeProblemEntries(catalog, issues);

await writeJson("libraries.json", published);
await writeJson("readme-issues.json", issues);

console.log(
  `${entries.length} libraries in README.md, ${countLibraries(published)} in the catalog, ${issues.length} issues`,
);
for (const { kind, line, name, url, detail } of issues) {
  console.log(`line ${line}: ${kind}: ${name} ${url} (${detail})`);
}
