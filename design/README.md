# Design: Component wall

The approved design of the home page. Open `mockup.html` in a browser: it follows the system theme and
works at any width.

| File | What it is |
|---|---|
| `mockup.html` | static markup of the whole page |
| `mockup.css` | all styles, light and dark |
| `placeholders.json` | placeholder art and colour field for every category |
| `social-preview.html` | source of the picture shown next to a shared link, 1200 by 630 px, always light |
| `screenshots/` | the page at 1440 px and 390 px, light and dark |

Names, links, descriptions and categories come from `data/libraries.json`. Stars, dates, versions, platforms,
minimum iOS and licenses in the mockup are sample values. Do not copy them, and leave out the footer line that
starts with "Mockup:".

## Tokens

Fonts: Gabarito 800 for headings, library names and large numbers. Figtree 400 to 700 for everything else.
JetBrains Mono for code.

| Token | Light | Dark | Use |
|---|---|---|---|
| `--bg` | `#fff` | `#121217` | page |
| `--ink` | `#14141a` | `#f4f4f7` | text, primary buttons |
| `--dim` | `#5f606c` | `#a6a7b4` | secondary text |
| `--soft` | `#f1f1f4` | `#212129` | search, chips, quiet buttons, footer |
| `--line` | `#dedee4` | `#34343f` | table lines, hover |
| `--active` | `#16855a` | `#5fd6a3` | dot of the "Active" label |
| `--quiet` | `#b87700` | `#e3b341` | dot of the "Quiet" label |
| `--old` | `#b02a12` | `#ff9b85` | dot of the "Unmaintained" label |
| `--focus` | `#2f6bff` | `#8fb0ff` | focus ring |
| `--star` | `#eac54f` | `#e3b341` | star icon next to the number of stars, the colour GitHub uses |

Six colour fields carry the previews: `blue`, `yellow`, `mint`, `pink`, `coral`, `lilac`. Each class sets the
field (`--f`), its accent (`--a`) and a muted tone (`--m`). The Package builder band is yellow in light and blue
in dark.

Radius: 28 px for library cards and code, 20 px for search, 14 px for buttons. Controls are at least 40 px high.

## Previews

A library without a preview shows the art of its category. In `placeholders.json`, `categories[slug]` gives the
art name and the field, and `art[name]` gives one SVG path per layer. Draw the layers in the order of `layers`,
with `fill-rule: evenodd`. The view box is 320 by 200. A category that is missing from the file needs new art or
a fallback.

A real preview goes in the same field, centred, whole (`object-fit: contain`), up to 230 px high.

## Behaviour

- Grid: 4 columns, 3 below 1100 px, 2 below 860 px, 1 below 560 px. The first card spans two columns, so
  11 cards fill the grid at every width. "Show N more" opens the rest. With a search or any filter, all matches
  are shown.
- A library is a card on `--soft`, unlike in the mockup, where the text stands on the page. The preview fills its top
  edge to edge, the button and the platform badges are on `--bg`. The gap between cards is the same both ways. No shadows.
- Chips: "All" and the 10 largest categories, then "+N more" for the rest. One chip is active. Pressing it again
  returns to "All". A category picked from the full list stays visible after the list is closed.
- Under the categories stand the filters by state, platform and minimum iOS, which are not in the mockup. The states
  are chips with the dot of their label, one is active, pressing it again turns it off. Platform and minimum iOS are
  native lists that look like chips, solid while a value is chosen. "iOS 15 or lower" shows the libraries that run on
  iOS 15. A library that does not list its platforms is hidden while one of these two lists is in use. All filters
  work together with the category and the search.
- Sort: Stars (default), Recently updated, Name.
- Platforms are badges on `--bg` next to the category, not plain text as in the mockup: "iOS 15+", "macOS",
  "tvOS". Only iOS shows its minimum version, the others have it in the hint. A version older than
  SwiftUI is shown as the first one with SwiftUI: "iOS 13+" instead of "iOS 11+". A library that lists no
  platforms in Package.swift has no badges.
- A label before "Updated …" gives the state of the library: "Active", "Quiet" or "Unmaintained". It replaces
  "may be abandoned" from the mockup. It is a badge on `--bg` with a coloured dot, the text is always `--ink`, so the state
  never depends on the colour alone. The rule is in the hint. Without a known last commit there is no label.
- "Copy SPM URL" reads "URL copied" for two seconds.
- "Add" becomes "Added" with a solid fill, pressing again removes the library.
- Empty result: "Nothing matches these filters", "Remove a filter or change the search. Know a library that
  fits? Suggest it." and a "Clear filters" button, in place of the grid.
- "Suggest a library" opens the form on GitHub. It is a quiet button in the header, the solid button in the footer
  instead of "Add a library on GitHub" from the mockup, and stands next to "Clear filters" in the empty result.
  Below 980 px the header has no room for it.
- Empty builder: one comment line in the code, "Press Add on a library to put it here".
- Cmd+K puts the focus in the search field.
- Below 640 px the shortcut hint is hidden and the section links take a row of their own. Code and the table scroll sideways.
- Preview art grows slightly on hover, except with reduced motion.

## Category page

It has no mockup of its own. It reuses the blocks of the home page, in this order:

- The first screen with a link back, the heading "SwiftUI Chart libraries" and the art of the category in its
  field. Below 860 px the art is hidden, so that the cards start higher.
- The card grid with all libraries, most stars first. When their number divides by four, the first card
  does not span two columns: the rows are full without it.
- The comparison table from the mockup, in the same order. It has no state label. An unknown value is
  written out, such as "Not listed" for platforms.
- Links to the other categories, which look like the chips of the filter. The home page has the same block under the
  gallery.
