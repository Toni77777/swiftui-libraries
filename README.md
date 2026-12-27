# swiftui-libraries

The site is https://toni77777.github.io/swiftui-libraries/. It shows the libraries from
[awesome-swiftui-libraries](https://github.com/Toni77777/awesome-swiftui-libraries).
Its README.md is the only source of the list.

<a href="https://toni77777.github.io/swiftui-libraries/">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/screenshot-dark.png">
    <img src="docs/screenshot-light.png" alt="The home page of the site: a search field, category chips and filters by state, platform and minimum iOS">
  </picture>
</a>

Stack: TypeScript, Next.js with static export, Vitest, Playwright.

```sh
npm ci
npm run parse        # README.md -> data/libraries.json and data/readme-issues.json
npm run update-data  # stars, last commits, licenses, platforms, previews -> data/data.json
npm run dev          # the site on http://localhost:3000
npm run build        # the static site in out/
npm test             # unit tests
npm run test:ui      # UI tests in Chromium, they open the site from out/
npm run typecheck
npm run lint         # Oxlint, the rules are in .oxlintrc.json
```

`parse` loads the public README. To use a local file, pass its path:
`npm run parse -- path/to/README.md`. `update-data` needs a GitHub token in
`GITHUB_TOKEN`. Behind a proxy, set `NODE_USE_ENV_PROXY=1`.

The "Update library data" workflow runs both scripts every day at 03:17 UTC and
commits `data/` to `main`. It also runs when a push to `main` changes these scripts or the
manual previews. In a pull request it only prints the result.

## Code

| Folder | What it does | May use |
|---|---|---|
| `src/shared/` | requests with retries, parallel work, GitHub addresses | nothing |
| `src/catalog/` | the core: types of the data and how its parts are joined | `shared/github.ts` |
| `src/readme/` | reads the list and checks it | `shared`, `catalog` |
| `src/stats/` | stars, last commits, licenses and platforms from GitHub | `shared`, `catalog` |
| `src/preview/` | finds a picture for each library | `shared`, `catalog` |
| `src/site/`, `app/` | the page, with its logic without React in `src/site/model/` | `catalog` |
| `scripts/` | puts the parts together, the only place that reads and writes files | everything |

The site and the collection of data meet only in `data/data.json`. `npm run lint` checks these
boundaries.

## Tests

Unit tests are in `tests/`. They cover the logic without a browser and need no network.

UI tests are in `tests/ui/`. They open the built site, so run `npm run build` first. On a new
machine also run `npx playwright install chromium` once. The list changes every day, so these
tests take names and numbers from `data/data.json` and never spell them out. Requests to other
sites are blocked, pictures included.

## Site

The pages are in `app/`, their components are in `src/site/`. The design is in
[design/](design/README.md). Fonts come from Google Fonts during the build and are served
by the site itself.

`SITE_BASE_PATH` sets the path the site is served from, for example
`SITE_BASE_PATH=/swiftui-libraries npm run build`. Without it the site
expects to be at the root of a domain. `SITE_ORIGIN` is the rest of the address, for example
`https://toni77777.github.io`. Full addresses need it, such as the one of the social preview.

The "Site" workflow runs the type check, the linter, the unit tests, the build and the UI
tests on every pull request. On `main` it also publishes to
GitHub Pages: after each push and after each successful "Update library data" run. The address
comes from the Pages settings, so another repository name or a custom domain needs no
change in the code.

Publishing needs **Settings → Pages → Source: GitHub Actions**.

### Category pages

Every category with at least four libraries has a page, such as `/category/chart/`: its cards, a
table that compares them, and links to the other categories. The pages, the links to them and
their lines in `sitemap.xml` are made from `data/data.json` during the build. So a category gets
its page on the day it gets the fourth library, and loses it when it has fewer. The limit is
`MIN_LIBRARIES` in `src/site/model/categories.ts`.

### State of a library

A card shows a label made from the date of the last commit in the default branch:

| Label | Last commit |
|---|---|
| Active | within a year |
| Quiet | one to two years ago |
| Unmaintained | more than two years ago |

The age is counted from `updatedAt` in `data/data.json`, so the labels change with the daily data
update. The limits are in `src/site/model/activity.ts`. A library without a known last commit has
no label.

### Social preview

Chats and social networks show `app/opengraph-image.png` next to a link to the site. Its text
for screen readers is in `app/opengraph-image.alt.txt`. The picture is a screenshot of
`design/social-preview.html`. After a change there, take it again:

```sh
npx playwright screenshot --viewport-size=1200,630 --color-scheme=light \
  design/social-preview.html app/opengraph-image.png
```

### Screenshots in this README

The pictures at the top are the first screen of the published site, `docs/screenshot-light.png` and
`docs/screenshot-dark.png`. GitHub shows the one that fits the reader's theme. After a visible change
to the first screen is published, take them again:

```sh
for theme in light dark; do
  npx playwright screenshot --viewport-size=1440,980 --color-scheme=$theme --wait-for-timeout=3000 \
    https://toni77777.github.io/swiftui-libraries/ docs/screenshot-$theme.png
done
```

## Suggesting a library

"Suggest a library" on the site opens a
[form](https://github.com/Toni77777/swiftui-libraries/issues/new?template=suggest-library.yml) that creates an
issue in this repository. The form is `.github/ISSUE_TEMPLATE/suggest-library.yml`. The site finds
it by the file name, so rename it together with the link in `src/site/suggest-link.tsx`. GitHub
shows changes to the form only after they are on `main`.

An issue changes nothing on the site. To accept a suggestion, add the library to its category in
the README.md of [awesome-swiftui-libraries](https://github.com/Toni77777/awesome-swiftui-libraries):

```md
- [Name](https://github.com/owner/repository) - Description
```

The next "Update library data" run puts it on the site. It runs once a day and can also be
started by hand in the Actions tab. If the library does not appear, look for it in
`data/readme-issues.json`.

## data/libraries.json

```json
{
  "categories": [
    {
      "name": "Bezier Path",
      "slug": "bezier-path",
      "libraries": [{ "name": "…", "url": "…", "description": "…" }]
    }
  ]
}
```

## data/data.json

The same catalog with data from GitHub. The site needs only this file.

```json
{
  "updatedAt": "2026-12-25T03:17:42.000Z",
  "categories": [
    {
      "name": "Bezier Path",
      "slug": "bezier-path",
      "libraries": [
        {
          "name": "…",
          "url": "…",
          "description": "…",
          "github": { "stars": 120, "lastCommitAt": "2026-01-02T03:04:05Z", "license": "MIT" },
          "platforms": [{ "name": "iOS", "minVersion": "15" }],
          "preview": "https://raw.githubusercontent.com/…/demo.gif"
        }
      ]
    }
  ]
}
```

- `github` is null until GitHub has answered for the repository at least once.
  When it does not answer later, the previous values stay.
- `license` is an SPDX id, `"Other"` when GitHub can't name the license, or null
  when there is none.
- `platforms` are the minimum versions from the library's Package.swift. A platform that is
  not listed may still work. It is `[]` when the file lists none and null when there is no
  Package.swift. When the file can't be loaded or read, the previous value stays.
  Versions are stored as written there; the site raises those older than SwiftUI, such as
  iOS 11, to the first one with SwiftUI.
- `preview` is the address of a picture or GIF, or null for the placeholder of the category.

## Previews

The preview is the first picture in the library's README that loads and is not a badge, a
logo or a banner. Pictures under 120 by 60 px, wider than 6:1, in SVG, or shared by three
or more libraries are skipped. The rules are in `src/preview/`.

The site shows the picture from its own address and keeps no copy. When a README or a
picture does not load because of a network failure or a rate limit, the previous preview
stays.

A card shows the placeholder of its category until its picture is loaded and decoded.
Loading starts when the card is near the screen and the page moves slowly, and stops when
the card is scrolled away. While the page is scrolled, GIFs show their first frame.

To replace a preview or turn it off, also when the author of a library asks for it, add the
library to `data/preview-overrides.json`:

```json
{
  "https://github.com/owner/library": "https://example.com/better-demo.gif",
  "https://github.com/owner/another": null
}
```

## data/readme-issues.json

Entries with a problem in README.md. Those marked "no" stay out of the catalog
until README.md is fixed.

| kind | in the catalog | meaning |
|---|---|---|
| `broken-link` | no | the repository is deleted or private, or the page is missing |
| `name-mismatch` | no | the name does not match the linked repository |
| `duplicate-url` | yes | the link already appears higher in the list |
| `not-repository-root` | no | the link points to a file inside the repository |
| `missing-description` | yes | no text after the link |
| `unparsed-line` | no | a list line that is not `- [Name](url) - Description` |
| `unchecked-link` | yes | the server gave no clear answer, run the check again |

## Search engines and AI assistants

- Every library is in the HTML of the home page, also those behind "Show N more". Crawlers don't
  press buttons, and most crawlers of AI assistants don't run scripts.
- Every page has a canonical link and stands in `sitemap.xml`. Both use `SITE_ORIGIN`.
  Submit the sitemap in Google Search Console and Bing Webmaster Tools.
- The category pages answer searches such as "swiftui chart library". Their titles, descriptions
  and texts are made from the data. The home page links to them with plain links, because
  crawlers can't use the buttons of the filter.
- There is no `robots.txt`: crawlers read it only at the root of a domain, so on github.io it
  would do nothing here. Without it everything may be crawled.
- There is no `llms.txt`: Google
  [ignores it](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide), and
  [almost no AI crawler reads it](https://ahrefs.com/blog/llmstxt-study/).

## License

[MIT](LICENSE)
