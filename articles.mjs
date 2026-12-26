import { readFile, readdir } from "node:fs/promises";
import { join } from "node:path";
import MarkdownIt from "markdown-it";
import texmath from "markdown-it-texmath";
import katex from "katex";
import { parseDocument } from "yaml";

const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const dateOk = value => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  Number.isFinite(new Date(value).getTime()) && new Date(value).toISOString().slice(0,10) === value;

const md = new MarkdownIt({ html: false, linkify: false, typographer: false })
  .use(texmath, { engine: katex, delimiters: "dollars", katexOptions: { trust: false, throwOnError: false, strict: "warn", maxExpand: 1000, maxSize: 20 } });
const defaultValidate = md.validateLink.bind(md);
md.validateLink = url => defaultValidate(url) && !/^\/\//.test(url) && (!/^[a-z][a-z0-9+.-]*:/i.test(url) || /^(https?:|mailto:)/i.test(url));
const renderImage = md.renderer.rules.image;
md.renderer.rules.image = (tokens, idx, options, env, self) => {
  tokens[idx].attrSet("loading", "lazy");
  tokens[idx].attrSet("decoding", "async");
  return renderImage(tokens, idx, options, env, self);
};
md.renderer.rules.table_open = () => '<div class="table-scroll" tabindex="0" role="region" aria-label="Article table"><table>\n';
md.renderer.rules.table_close = () => "</table></div>\n";
// The article title is the sole h1. Authors may use ## and ### for sections.
md.core.ruler.push("article_headings", state => {
  for (const token of state.tokens) if ((token.type === "heading_open" || token.type === "heading_close") && token.tag === "h1") token.tag = "h2";
});

export function renderMarkdown(body) {
  return md.render(body);
}

export function parseArticle(slug, source) {
  if (!slugPattern.test(slug)) throw Error("Invalid article filename: " + slug + ".md");
  const normalized = source.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n");
  const match = /^---\n([\s\S]*?)\n---(?:\n|$)([\s\S]*)$/.exec(normalized);
  if (!match) throw Error("Missing YAML front matter in " + slug + ".md");
  const doc = parseDocument(match[1], { schema: "core", uniqueKeys: true });
  if (doc.errors.length) throw Error("Invalid front matter in " + slug + ": " + doc.errors[0].message);
  const meta = doc.toJS({ maxAliasCount: 0 });
  if (!meta || typeof meta !== "object" || Array.isArray(meta)) throw Error("Invalid metadata in " + slug);
  const allowed = new Set(["title", "description", "date", "kind", "archive"]);
  for (const key of Object.keys(meta)) if (!allowed.has(key)) throw Error("Unknown metadata " + key + " in " + slug);
  for (const key of ["title", "description", "kind"]) if (typeof meta[key] !== "string" || !meta[key].trim()) throw Error("Missing " + key + " in " + slug);
  if (!dateOk(meta.date)) throw Error("Invalid date in " + slug + "; use YYYY-MM-DD");
  if (meta.archive !== undefined && (typeof meta.archive !== "string" || !meta.archive.trim())) throw Error("Invalid archive note in " + slug);
  const markdown = match[2].trim();
  if (!markdown) throw Error("Empty article: " + slug);
  const html = renderMarkdown(markdown);
  return { ...meta, slug, markdown, html };
}

export async function loadArticles(directory, order = []) {
  const entries = await readdir(directory, { withFileTypes: true });
  const posts = await Promise.all(entries.filter(item => item.isFile() && item.name.endsWith(".md")).map(async item =>
    parseArticle(item.name.slice(0, -3), await readFile(join(directory, item.name), "utf8"))));
  const lookup = new Map(posts.map(p => [p.slug, p]));
  if (!Array.isArray(order) || new Set(order).size !== order.length || !order.every(slug => lookup.has(slug))) throw Error("Invalid readingOrder in content.json");
  const curated = order.map(slug => lookup.get(slug));
  const remaining = posts.filter(p => !order.includes(p.slug)).sort((a,b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug));
  return [...curated, ...remaining];
}

// Copy local publication images, preserving directories. No untrusted HTML or script files.
export async function loadImages(directory, prefix = "images") {
  let entries;
  try { entries = await readdir(directory, { withFileTypes: true }); }
  catch (error) { if (error.code === "ENOENT") return {}; throw error; }
  const out = {};
  for (const entry of entries) {
    if (entry.name.startsWith(".")) continue;
    if (!/^[a-zA-Z0-9][a-zA-Z0-9._-]*$/.test(entry.name)) throw Error("Image path must use letters, numbers, dots, dashes or underscores: " + entry.name);
    const source = join(directory, entry.name), target = prefix + "/" + entry.name;
    if (entry.isDirectory()) Object.assign(out, await loadImages(source, target));
    else if (entry.isFile() && /\.(png|jpe?g|webp|gif|avif|ico)$/i.test(entry.name)) out[target] = await readFile(source);
    else throw Error("Unsupported image file: " + target);
  }
  return out;
}
