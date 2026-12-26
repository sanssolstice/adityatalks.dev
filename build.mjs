import { readFile, writeFile, mkdir, rm, readdir } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import { loadArticles, loadImages } from "./articles.mjs";

function publicResumePdf(projects) {
 const ascii=s=>s.normalize("NFKD").replace(/[\u0300-\u036f]/g,"").replace(/[‘’]/g,"'").replace(/[^\x20-\x7e]/g,"-").replace(/[\\()]/g,c=>"\\"+c);
 const text=(x,y,size,s,font="F1")=>`BT /${font} ${size} Tf 1 0 0 1 ${x} ${y} Tm (${ascii(s)}) Tj ET\n`;
 const wrap=s=>s.split(" ").reduce((out,w)=>(out.at(-1)?.length+w.length<84?out[out.length-1]+=" "+w:out.push(w),out),[]);
 let stream="0.13 0.17 0.14 rg\n"+text(56,775,32,"Aditya Soni","F2")+text(56,750,11,"adityatalks.dev  |  github.com/sanssolstice  |  adityasonikrb@outlook.com")+"0.15 0.34 0.26 RG\n56 731 m 539 731 l S\n"+text(56,704,17,"Education","F2")+text(56,681,12,"B.Sc. (Hons.) Computer Science")+text(56,663,11,"Hansraj College, University of Delhi")+text(56,622,17,"Selected projects","F2");
 let y=589;
 for(const p of projects){stream+=text(56,y,13,p.title+" | "+p.label,"F2");y-=19;for(const l of wrap(p.description)){stream+=text(56,y,11,l);y-=16;}stream+=text(56,y-1,10,p.url.startsWith("/")?"adityatalks.dev"+p.url:p.url.replace("https://",""));y-=40;}
 const objects=["<< /Type /Catalog /Pages 2 0 R >>","<< /Type /Pages /Kids [3 0 R] /Count 1 >>","<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>","<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>","<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>",`<< /Length ${stream.length} >>\nstream\n${stream}endstream`];
 let pdf="%PDF-1.4\n", offsets=[];
 objects.forEach((obj,i)=>{offsets.push(pdf.length);pdf+=`${i+1} 0 obj\n${obj}\nendobj\n`;});
 const xref=pdf.length;pdf+=`xref\n0 ${offsets.length+1}\n0000000000 65535 f \n`+offsets.map(o=>String(o).padStart(10,"0")+" 00000 n \n").join("")+`trailer\n<< /Size ${offsets.length+1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
 return pdf;
}

function render(data, css, assets) {
 const origin="https://adityatalks.dev", name="Aditya Talks", bio="A personal magazine about learning, making things, and changing my mind.";
 const email="adityasonikrb@outlook.com", gh="https://github.com/sanssolstice";
 const e=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const slug=/^[a-z0-9]+(?:-[a-z0-9]+)*$/;
 const dateOk=s=>/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(new Date(s).getTime())&&new Date(s).toISOString().slice(0,10)===s;
 const all=data.posts;
 if (!Array.isArray(all)||all.length<2||new Set(all.map(x=>x.slug)).size!==all.length||!all.every(x=>slug.test(x.slug)&&dateOk(x.date)&&[x.kind,x.title,x.description].every(v=>typeof v==="string"&&v.trim())&&typeof x.markdown==="string"&&x.markdown.trim()&&typeof x.html==="string")) throw Error("Invalid or duplicate posts.");
 const byDate=[...all].sort((a,b)=>b.date.localeCompare(a.date));
 const featured=all.find(x=>x.slug===data.featured);
 if(!featured)throw Error("Missing featured post.");
 for (const p of data.projects) if(!/^(\/[a-z0-9/-]+|https:\/\/github\.com\/[a-zA-Z0-9._/-]+)$/.test(p.url))throw Error("Project URL not allowed.");
 const fmt=s=>new Intl.DateTimeFormat("en-GB",{day:"numeric",month:"short",year:"numeric",timeZone:"UTC"}).format(new Date(s+"T00:00:00Z"));
 const url=p=>"/writing/"+p.slug+"/";
 const link=(href,txt,cl="")=>`<a${cl?` class="${cl}"`:""} href="${e(href)}">${e(txt)}</a>`;
 const year=byDate[0].date.slice(0,4);
 function layout({title,description,path,tab,body,hasMath=false}) {
  const full=title?`${title} · ${name}`:name;
  return `<!doctype html>
<html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${e(full)}</title><meta name="description" content="${e(description)}"><meta name="theme-color" content="#F4F1EA">
<link rel="canonical" href="${origin}${path}"><meta property="og:type" content="${path.startsWith("/writing/")&&path!=="/writing/"?"article":"website"}"><meta property="og:title" content="${e(full)}"><meta property="og:description" content="${e(description)}"><meta property="og:url" content="${origin}${path}">
<link rel="alternate" type="application/rss+xml" title="${name}" href="/feed.xml"><link rel="icon" href="/favicon.ico" sizes="16x16 32x32 48x48"><link rel="icon" href="/mark.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="/apple-touch-icon.png"><link rel="stylesheet" href="/style.css">${hasMath?'<link rel="stylesheet" href="/math/katex.min.css">':""}</head>
<body><a class="skip" href="#main">Skip to content</a><header><div class="wrap sitebar"><a class="wordmark" href="/"><img src="/logo.svg" alt="Aditya Talks" width="1380" height="264"></a><nav aria-label="Main navigation"><a href="/writing/"${tab==="writing"?' aria-current="page"':""}>Writing</a><a href="/about/"${tab==="about"?' aria-current="page"':""}>About</a></nav></div></header>
<main id="main" class="wrap">${body}</main>
<footer><div class="wrap"><p>Aditya Soni · Delhi · ${year}</p><p>${link("/feed.xml","RSS")} &nbsp; ${link(gh,"GitHub")} &nbsp; ${link("mailto:"+email,"Email")}</p></div></footer></body></html>`;
 }
 const meta=p=>`<p class="meta">${e(p.kind)} <span aria-hidden="true">·</span> <time datetime="${e(p.date)}">${fmt(p.date)}</time></p>`;
 const card=(p,n)=>`<li>${meta(p)}<h${n}>${link(url(p),p.title)}</h${n}><p>${e(p.description)}</p></li>`;
 const out={};
 const page=(path,opts)=>out[path==="/"? "index.html":path.slice(1)+"index.html"]=layout({...opts,path});
 page("/",{description:bio,body:`<div class="intro"><p class="eyebrow">A notebook, edited</p><p class="subtitle">On learning, making things, and changing my mind.</p></div>
<section class="hero" aria-labelledby="featured"><div><p class="eyebrow">Start here · Featured note</p><h1 id="featured">${e(featured.title)}</h1><p class="standfirst">${e(featured.description)}</p>${link(url(featured),"Read the note →","read")}</div><div class="art" aria-hidden="true"><b>?</b><small>Questions worth keeping</small></div></section>
<section class="section" aria-labelledby="latest"><div class="section-head"><h2 id="latest">Latest writing</h2>${link("/writing/","Browse all writing →")}</div><ul class="posts">${byDate.filter(p=>p!==featured).slice(0,3).map(p=>card(p,3)).join("\n")}</ul></section>`});
 page("/writing/",{title:"Writing",description:"Essays and shorter notes by Aditya Soni, in reverse chronological order.",tab:"writing",body:`<div class="reading"><p class="eyebrow">The archive</p><h1>Writing</h1><p class="standfirst">Learning in public, without pretending the ideas are finished.</p><ul class="archive">${byDate.map(p=>card(p,2)).join("\n")}</ul></div>`});
 for(const p of byDate){
  const i=all.indexOf(p), next=all[(i+1)%all.length];
  page(url(p),{title:p.title,description:p.description,hasMath:p.html.includes('class="katex"'),body:`<article class="reading">${meta(p)}<h1>${e(p.title)}</h1><p class="standfirst">${e(p.description)}</p>${p.archive?`<p class="annotation">${e(p.archive)}</p>`:""}<div class="prose">${p.html.trimEnd()}</div><aside class="next" aria-label="Next read"><p class="eyebrow">Read next</p><h2>${link(url(next),next.title+" →")}</h2></aside></article>`});
 }
 const projects=data.projects.map(p=>`<li><p class="meta">${e(p.label)}</p><h3>${link(p.url,p.title)}</h3><p>${e(p.description)}</p></li>`).join("");
 page("/about/",{title:"About",description:"About Aditya Soni, with selected projects and résumé.",tab:"about",body:`<div class="reading"><p class="eyebrow">About</p><h1>Aditya Soni</h1><div class="prose"><p>I’m Aditya, a computer science student at Hansraj College. This is where I write about what I’m learning, the things I’m building, and the questions I’m still working through.</p></div><section><h2>Two things I’m building</h2><ul class="about-list">${projects}</ul></section><p class="quiet">${link("/resume/","Résumé")} &nbsp; · &nbsp; ${link(gh,"GitHub")} &nbsp; · &nbsp; ${link("mailto:"+email,"Email")}</p></div>`});
 page("/resume/",{title:"Résumé",description:"Public résumé of Aditya Soni: education and selected projects.",body:`<div class="reading"><p class="eyebrow">Résumé</p><h1>Aditya Soni</h1><p>${link(gh,"GitHub")} &nbsp; · &nbsp; ${link("mailto:"+email,"Email")}</p><section class="quiet"><h2>Education</h2><p>B.Sc. (Hons.) Computer Science<br>Hansraj College, University of Delhi</p></section><section class="quiet"><h2>Selected projects</h2><ul class="about-list">${projects}</ul></section><p class="screen-only annotation">${link("/resume.pdf","Download the public résumé (PDF)")}</p></div>`});
 out["404.html"]=layout({title:"Not found",description:"Page not found.",path:"/404",body:`<div class="reading"><h1>That page isn’t here.</h1><p>${link("/writing/","Browse the writing archive")}</p></div>`});
 out["resume.pdf"]=publicResumePdf(data.projects);
 out["style.css"]=css;
 Object.assign(out,assets);
 out["robots.txt"]=`User-agent: *\nAllow: /\nSitemap: ${origin}/sitemap.xml\n`;
 const pages=["/","/writing/","/about/","/resume/",...byDate.map(url)];
 out["sitemap.xml"]=`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${pages.map(p=>`<url><loc>${origin}${p}</loc></url>`).join("")}</urlset>\n`;
 out["feed.xml"]=`<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel><title>${name}</title><link>${origin}</link><description>${e(bio)}</description>${byDate.map(p=>`<item><title>${e(p.title)}</title><link>${origin}${url(p)}</link><guid>${origin}${url(p)}</guid><pubDate>${new Date(p.date+"T00:00:00Z").toUTCString()}</pubDate><description>${e(p.description)}</description></item>`).join("")}</channel></rss>\n`;
 return out;
}

function validate(out) {
 const htmls=Object.entries(out).filter(([p])=>p.endsWith(".html"));
 for(const [p,h] of htmls){
  if((h.match(/<h1(?: |>)/g)||[]).length!==1||!h.includes('href="#main"')||!h.includes('id="main"'))throw Error("Heading/accessibility issue: "+p);
  for(const [,href] of h.matchAll(/(?:href|src)="([^"]*)"/g)){
   if(!href || href.startsWith("#"))continue;
   const location=new URL("/"+p.replace(/index\.html$/, ""), "https://adityatalks.dev");
   const destination=new URL(href.replace(/&amp;/g,"&"),location);
   if(destination.origin!==location.origin)continue;
   const path=decodeURIComponent(destination.pathname).slice(1);
   const target=path===""||path.endsWith("/")?path+"index.html":path;
   if(!Object.hasOwn(out,target)&&!Object.hasOwn(out,path+"/index.html")&&!(p==="404.html"&&path==="404"))throw Error(`Broken ${p}: ${href}`);
  }
  if(!h.includes('src="/logo.svg"')||!h.includes('href="/mark.svg"')||!h.includes('href="/favicon.ico"')||!h.includes('href="/apple-touch-icon.png"'))throw Error("Missing brand assets: "+p);
  if(p.startsWith("writing/")&&p!=="writing/index.html"&&(h.match(/aria-label="Next read"/g)||[]).length!==1)throw Error("Missing next article: "+p);
 }
 if((out["index.html"].match(/<li>/g)||[]).length!==3) throw Error("Latest writing must have 3 posts");
 if(out["resume/index.html"].includes("tel:"))throw Error("Public resume must not include private phone");
}

const data = JSON.parse(await readFile(new URL("content.json", import.meta.url), "utf8"));
data.posts = await loadArticles(fileURLToPath(new URL("articles/", import.meta.url)), data.readingOrder ?? []);
const css = await readFile(new URL("style.css", import.meta.url), "utf8");
const brand = Object.fromEntries(await Promise.all([["logo.svg","logo.svg"],["mark.svg","favicon.svg"],["favicon.ico","favicon.ico"],["apple-touch-icon.png","apple-touch-icon.png"]].map(async ([path, source]) => [path, await readFile(new URL("brand/"+source, import.meta.url))])));
const assets = { ...brand, ...await loadImages(fileURLToPath(new URL("images/", import.meta.url))) };
const require = createRequire(import.meta.url);
const mathDir = dirname(require.resolve("katex/dist/katex.min.css"));
assets["math/katex.min.css"] = await readFile(join(mathDir,"katex.min.css"));
assets["math/LICENSE.txt"] = await readFile(join(mathDir,"..","LICENSE"));
for (const filename of await readdir(join(mathDir,"fonts"))) assets["math/fonts/"+filename] = await readFile(join(mathDir,"fonts",filename));
const output = render(data, css, assets);
validate(output);
if (!process.argv.includes("--check")) {
 const base = fileURLToPath(new URL("dist/", import.meta.url));
 await rm(base, { recursive: true, force: true });
 for (const [path, body] of Object.entries(output)) {
  const dest = join(base, path);
  await mkdir(dirname(dest), { recursive: true });
  await writeFile(dest, body);
 }
}
console.log("Validated " + Object.keys(output).length + " outputs.");
