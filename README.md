# Aditya Talks

A small personal magazine, generated as plain HTML and CSS. No runtime dependencies, database, analytics scripts, or framework.

## Run

- `npm test` checks content, navigation, latest-post selection and article recommendations.
- `npm run build` writes the site to `dist/`.
- Serve `dist/` locally with `python3 -m http.server 8000 --directory dist`.

## Edit

Add an entry to `content.json` with a unique kebab-case `slug`, `title`, `description`, ISO `date`, `kind` (for example `Essay` or `Note`), and plain-text `paragraphs`. Optionally add an `archive` note for historical context. Change `featured` to select the homepage lead. The homepage lists the three newest remaining posts. Array order curates the one linked follow-up at the end of each article, cycling back from the last to the first. The writing archive and RSS are generated in date order.

Résumé is a print-friendly public HTML page with a small generated PDF; omit private contact info. About links to two selected projects. Use the GitHub deployment integration on `master` for Vercel; domain configuration lives in Vercel, not this repo.
