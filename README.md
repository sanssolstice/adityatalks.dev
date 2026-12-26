# Aditya Talks

A personal magazine, generated as static HTML and CSS. Articles are individual
Markdown files; there is no runtime server or database.

## Run

- `npm ci` installs the pinned build-time dependencies.
- `npm test` checks Markdown rendering, metadata, local assets, article navigation and the build.
- `npm run build` writes the site to `dist/`.
- Serve `dist/` locally with `python3 -m http.server 8000 --directory dist`.

## Write and publish

See [ARTICLE-GUIDE.md](ARTICLE-GUIDE.md) for a copyable article template and formatting examples.

1. Add a Markdown file inside `articles/`. Its filename, without `.md`, is the permanent slug.
2. Fill in the YAML front matter (title, description, date and kind), then write the article below it.
3. For local images, put files in `images/` and reference them with `/images/filename.png`.
4. Optionally change `featured` in `content.json` to the desired article slug.
5. Run `npm test` and commit to GitHub. Vercel deploys the production branch `master`.

The writing archive and RSS are generated in date order. The homepage lists the
three newest non-featured posts. `readingOrder` in `content.json` preserves
the curated article recommendations; articles not listed there are appended
automatically in descending date order. `projects` continues to control the About page.

Existing article slugs and historic annotations were preserved in the Markdown
migration. Do not rename a published file unless you also configure a redirect.
The résumé is a print-friendly public HTML page with a generated PDF; omit private contact info.

Markdown is rendered with markdown-it and KaTeX at build time. Raw HTML is
escaped; equations are rendered locally without a CDN or runtime JavaScript.
The site ships the KaTeX styles and fonts along with the generated pages.
