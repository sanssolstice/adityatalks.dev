import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, readFile, writeFile, readdir, cp, symlink, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { parseArticle, renderMarkdown } from "../articles.mjs";

const root=fileURLToPath(new URL("../", import.meta.url));
const fixture=[
  "---",
  'title: "Markdown integration test"',
  'description: "A temporary test article."',
  "date: 2027-01-01",
  'kind: "Test"',
  "---",
  "",
  "## Heading",
  "",
  "### Subheading",
  "",
  "**Bold**, *italic*, and `code()`.",
  "",
  "[Internal link](/writing/?view=all) and [Source](https://example.com).",
  "",
  "![Example diagram](/images/fixture.png)",
  "",
  "- First item",
  "- Second item",
  "",
  "1. Numbered item",
  "2. Another item",
  "",
  "> A quotation.",
  "",
  "| Topic | Result |",
  "| --- | --- |",
  "| Test | Passed |",
  "",
  "```js",
  "const x = 1 < 2;",
  "```",
  "",
  "Inline math $x^2$ and a display equation:",
  "",
  "$$",
  "E = mc^2",
  "$$",
  "",
  "Raw <script>alert(1)</script> and [unsafe](javascript:alert(1)).",
  "",
  "---",
].join("\n");

test("front matter, headings and security",()=>{
  const p=parseArticle("my-article",fixture);
  assert.equal(p.date,"2027-01-01");
  assert.equal(p.slug,"my-article");
  assert.throws(()=>parseArticle("Mismatched",fixture),/Invalid article filename/);
  assert.throws(()=>parseArticle("broken",fixture.replace("2027-01-01","2027-02-30")),/Invalid date/);
  assert.throws(()=>parseArticle("broken","no metadata"),/Missing YAML/);
  assert.throws(()=>parseArticle("broken",fixture.replace("kind:","unknown:")),/Unknown metadata/);
  assert.doesNotMatch(p.html,/<script>|href="javascript:/);
  assert.match(p.html,/&lt;script&gt;/);
  assert.match(renderMarkdown("# A heading"),/<h2>A heading<\/h2>/);
  assert.doesNotMatch(renderMarkdown("[bad](javascript:alert(1))"),/href=/);
  assert.doesNotMatch(renderMarkdown("$\\href{javascript:alert(1)}{x}$"),/href="javascript:/i);
});

test("complete build discovers a new Markdown article and copies local media and math fonts", async()=>{
  const work=await mkdtemp(join(tmpdir(),"aditya-markdown-"));
  try {
    for(const path of ["build.mjs","articles.mjs","content.json","style.css","articles","brand","images"]) await cp(join(root,path),join(work,path),{recursive:true});
    await symlink(join(root,"node_modules"),join(work,"node_modules"),"dir");
    await mkdir(join(work,"images"),{recursive:true});
    await cp(join(work,"brand","apple-touch-icon.png"),join(work,"images","fixture.png"));
    await writeFile(join(work,"articles","markdown-integration-test.md"),fixture);
    const proc=spawnSync(process.execPath,["build.mjs"],{cwd:work,encoding:"utf8"});
    assert.equal(proc.status,0,proc.stderr+proc.stdout);
    const html=await readFile(join(work,"dist/writing/markdown-integration-test/index.html"),"utf8");
    for(const needle of ["<h2>Heading</h2>","<h3>Subheading</h3>","<strong>Bold</strong>","<em>italic</em>","href=\"https://example.com\"","src=\"/images/fixture.png\"","alt=\"Example diagram\"","<ul>","<ol>","<blockquote>","<table>","language-js","&lt; 2","katex-display","katex-mathml","/math/katex.min.css","<hr>"]) assert.ok(html.includes(needle),"Missing "+needle);
    assert.equal((html.match(/<h1(?: |>)/g)||[]).length,1);
    assert.ok((await readdir(join(work,"dist/math/fonts"))).some(f=>f.endsWith(".woff2")));
    assert.deepEqual(await readFile(join(work,"dist/images/fixture.png")),await readFile(join(work,"brand/apple-touch-icon.png")));
    for(const path of ["index.html","writing/index.html","feed.xml","sitemap.xml"]) assert.match(await readFile(join(work,"dist",path),"utf8"),/markdown-integration-test/);
    const existing=await readFile(join(work,"dist/writing/clrs/index.html"),"utf8");
    assert.match(existing,/Introduction to Algorithms/);
    // Broken image references must fail before deployment.
    await writeFile(join(work,"articles","markdown-integration-test.md"),fixture.replace("fixture.png","absent.png"));
    const bad=spawnSync(process.execPath,["build.mjs","--check"],{cwd:work,encoding:"utf8"});
    assert.notEqual(bad.status,0);
    assert.match(bad.stderr,/Broken .*absent\.png/);
  } finally { await rm(work,{recursive:true,force:true}); }
});
