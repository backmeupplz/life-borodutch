# life.borodutch.com

The ideas from *We Don't Live a Thousand Years* by Nikita Kolmogorov and Juliya Carlucci, one sentence each, with the book's endnotes as inline sources.

- `content/{A..F}.json` holds the ideas, one file per part of the book, and `content/notes.json` the book's endnotes (`tools/parse_notes.py`). The book text itself isn't in the repo; `build.mjs` keeps the number of the last endnote of each part to check that every idea cites notes from its own part.
- Russian and Ukrainian live at `/ru/` and `/uk/`: idea and section copy in `content/i18n/{ru,uk}/{A..F}.json` (keyed by slug), UI copy in `src/i18n.mjs`. The build fails on a missing translation or on letters from the other language.
- `node build.mjs` builds `dist/`: the page, a share page per idea (`/i/<slug>`) and section (`/s/<slug>`), sitemap. It fails on an unknown ref or a duplicate slug.
- `npm i && npm run og` re-renders the share cards in `public/og/` (and `public/og/{ru,uk}/`) with local Chrome; `npm run og ru/` does one language; run it after changing ideas. `npm run shots` takes screenshots of a running copy.
- Pushing to `main` deploys through Tugport (`borodutch.life`, Dockerfile).

## Fixing a translation

The Russian and Ukrainian text of every idea is in `content/i18n/ru/` and `content/i18n/uk/`, one file per part of the book (`A.json` to `F.json`), keyed by the idea's slug, which is the last part of its share link (`life.borodutch.com/ru/i/<slug>`). Buttons, headings and the rest of the interface are in `src/i18n.mjs`. Edit the text there, check that `node build.mjs` still passes, and open a pull request with the fix. Leave the share card images in `public/og/` as they are; the maintainer re-renders them after merging.
