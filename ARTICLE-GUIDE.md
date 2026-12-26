# How to write for Aditya Talks

## 1. Create a file

In GitHub, open the `articles/` folder and choose **Add file → Create new file**.
Give your file a descriptive lowercase, hyphen-separated filename, such as
`why-aditya-talks-exists.md`. Its URL will be
`https://adityatalks.dev/writing/why-aditya-talks-exists/`.

Paste the following template and replace the example text.

````markdown
---
title: "My article title"
description: "A short introduction to the article."
date: 2027-01-01
kind: "Personal essay"
---

Your first paragraph goes here.

Leave a blank line between paragraphs.

## The first section

Write your thoughts here. Use **bold** or *italics* for emphasis.

### A smaller subsection

Add details here.
````

The top block is YAML metadata. Keep both `---` separators. The date must use
`YYYY-MM-DD`; quote text values, and use single quotes around a value containing
literal double quotes, or escape the double quotes. The site renders the main
title automatically, so start article sections with `##`, not `#`.
Optional `archive: "Historical context for an older article."` displays a note
above the article body. The filename is the slug; don't add a slug field.

## 2. Formatting reference

| What | Markdown |
| --- | --- |
| Section | `## Heading` |
| Subsection | `### Subheading` |
| Bold | `**important**` |
| Italics | `*emphasis*` |
| Link | `[Read more](https://example.com)` |
| Internal link | `[Writing](/writing/)` |
| Image | `![Describe the image](/images/diagram.png)` |
| Inline code | `` `code()` `` |
| Quote | `> A quotation.` |
| Horizontal divider | `---` |

Lists:

```markdown
- First point
- Second point

1. First step
2. Second step
```

Tables:

```markdown
| Concept | Meaning |
| --- | --- |
| Bit | 0 or 1 |
| Qubit | A quantum system |
```

Code blocks (optional language label; rendered as readable monospace code):

````markdown
```python
def greet(name):
    return f"Hello, {name}"
```
````

Mathematics is rendered with KaTeX. Use single dollar signs around inline math,
and double-dollar delimiters on separate lines around a display equation.

```markdown
Einstein's equation is $E = mc^2$.

$$
\frac{1}{\sqrt{2}} \left( |0\rangle + |1\rangle \right)
$$
```

Escape a literal dollar sign as `\$` if it might be mistaken for math. Raw HTML
is escaped for safety. Use Markdown rather than HTML tags.

## 3. Add images

Upload PNG, JPEG, WebP, GIF, AVIF or ICO files to `images/`, optionally in a
subfolder. Use letters, numbers, hyphens, underscores and dots in paths; avoid spaces.

```markdown
![A diagram of a quantum circuit](/images/quantum/circuit.png)
```

Give meaningful alt text. You can also use a full HTTPS URL to a permitted image.
Use your own or appropriately licensed images and credit the source when required.
A missing local image or internal link causes the build to fail.

## 4. Publish

Commit the new article and any images together to `master`. Vercel builds and
publishes the site automatically. Check the deployment before sharing the URL.

You don't need to edit `content.json` to add a new article. It appears in the
writing archive automatically and may appear under Latest writing according to its date.
To feature it on the homepage, change `featured` in `content.json` to the filename
without `.md`. Keep `readingOrder` only if you want to curate the "Read next" links.

For a local preview:

```sh
npm ci
npm test
npm run build
python3 -m http.server 8000 --directory dist
```

Open http://localhost:8000 and review the article before committing. Do not put
unpublished drafts into `articles/` on the production branch; use a separate branch
or keep them outside that folder.
