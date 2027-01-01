/** Writes the page for people beside the lists: German at /, English at /en/. Static HTML, a script only for buttons. */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { fingerprintOf } from "../lib/lists.mjs";
import { links, repository, texts } from "./content.mjs";
import { scene, seal } from "./picture.mjs";

const SITE = "https://apt.basis-app.de/";
const NAMES = { de: ["DE", "Deutsch"], en: ["EN", "English"] };
const at = (path) => fileURLToPath(new URL(path, import.meta.url));
const ui = (path) => fileURLToPath(import.meta.resolve(`@basis-app/ui/${path}`));

const escape = (text) =>
  String(text)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

const logo = (app) => `${app.packages[0]}.svg`;
const file = "/etc/apt/sources.list.d/basis-app.sources";

/** Takes the key out of the file people added. */
export const showKey = (path = file) =>
  `sed -n 's/^ \\.*//p' ${path} | gpg --show-keys --fingerprint`;

const code = (t, ...lines) =>
  `<div class="code"><pre tabindex="0"><code>${lines.map(escape).join("\n")}</code></pre><button type="button" data-copy="${escape(t.copied)}" hidden>${escape(t.copy)}</button></div>`;

const step = (number, heading) =>
  `<h2 class="ba-site-h2 step"><span class="step__number">${number}</span>${escape(heading)}</h2>`;

/** One version of an app: its date and the way to what is new in it. */
function state(text, { version, published, changes }, lang, t) {
  const day = new Date(published);
  const date = day.toLocaleDateString(lang === "de" ? "de-DE" : "en-GB", {
    dateStyle: "long",
    timeZone: "Europe/Berlin",
  });
  return `<p class="app__version"><strong>${escape(text(version))}</strong> <time datetime="${day.toISOString()}">${escape(date)}</time> <a href="${escape(changes)}">${escape(t.changes)}<span class="unseen">: ${escape(version)}</span></a></p>`;
}

function card(app, lang, t, root, stamps) {
  const [name] = app.packages;
  const { latest, next } = app.versions;
  const shown = [
    latest[name] && state(t.latest, latest[name], lang, t),
    next[name].version !== latest[name]?.version && state(t.next, next[name], lang, t),
  ].filter(Boolean);
  const image = stamps[logo(app)];
  return `<li class="app">
  ${image ? `<img src="${root}${image}" alt="" width="64" height="64">` : ""}
  <div class="app__words">
    <h3 class="ba-site-h3">${escape(app.name)}</h3>
    <p>${escape(app.what)}</p>
  </div>
  <div class="app__versions">${shown.join("")}</div>
  ${code(t, `sudo apt install ${name}`)}
  <p><a href="${escape(app.manual)}">${escape(t.more)}<span class="unseen">: ${escape(app.name)}</span></a></p>
</li>`;
}

/** DE | EN, the switch of the family. */
function language(lang, t) {
  const one = (is) =>
    is === lang
      ? `<span aria-current="true">${NAMES[is][0]}</span>`
      : `<a href="${lang === "de" ? "en/" : "../"}" hreflang="${is}" lang="${is}" title="${NAMES[is][1]}">${NAMES[is][0]}</a>`;
  return `<div class="ba-site-language" role="group" aria-label="${escape(t.language)}">${Object.keys(NAMES).map(one).join("")}</div>`;
}

/** The ten groups of a fingerprint in two rows, as gpg shows them. */
function digits(fingerprint) {
  const groups = fingerprint.split(" ").map((group) => `<span>${group}</span>`);
  return `<code class="digits">${groups.slice(0, 5).join(" ")} ${groups.slice(5).join(" ")}</code>`;
}

export function page(lang, { address, apps, fingerprint, stamps }) {
  const t = texts[lang];
  const root = lang === "de" ? "" : "../";
  const get = (name) => `sudo curl -fsSLo ${file} ${address}/${name}`;
  const link = (href, text) => `<a href="${href}">${escape(text)}</a>`;
  const list = (...items) => `<ul>${items.map((item) => `<li>${item}</li>`).join("")}</ul>`;
  const own = apps.map((app) => ({ ...app, what: app.what[lang], manual: app.manual[lang] }));
  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(t.title)}</title>
<meta name="description" content="${escape(t.description)}">
<link rel="canonical" href="${SITE}${lang === "de" ? "" : "en/"}">
<link rel="alternate" hreflang="de" href="${SITE}">
<link rel="alternate" hreflang="en" href="${SITE}en/">
<link rel="alternate" hreflang="x-default" href="${SITE}en/">
<link rel="icon" href="${root}${stamps["logo.svg"]}" type="image/svg+xml">
<link rel="stylesheet" href="${root}${stamps["tokens.css"]}">
<link rel="stylesheet" href="${root}${stamps["web.css"]}">
<link rel="stylesheet" href="${root}${stamps["style.css"]}">
<script type="module" src="${root}${stamps["page.js"]}"></script>
</head>
<body class="ba-site">
<a class="ba-site-skip" href="#content">${escape(t.skip)}</a>
<header class="ba-site-header"><div class="ba-site-wrap ba-site-header__bar">
  <a class="ba-site-brand" href="./"><img src="${root}${stamps["logo.svg"]}" alt="" width="32" height="32">basis-app <span class="ba-site-brand__part">${escape(t.part)}</span></a>
  <nav class="ba-site-nav" aria-label="${escape(t.navLabel)}">${Object.entries(t.nav)
    .map(([id, text]) => link(`#${id}`, text))
    .join(
      "",
    )}<span class="nav__family">${link(links.licences, t.licences)}${link(links.family[lang], "basis-app.de")}</span></nav>
  <div class="ba-site-header__end">${language(lang, t)}</div>
</div></header>
<main id="content">
<section class="hero">
  <div class="ba-site-wrap hero__words">
    <h1 class="ba-site-title">${escape(t.heading)}</h1>
    <p class="ba-site-lead">${escape(t.lead)}</p>
  </div>
  <div class="ba-site-wrap">${scene(fingerprint, t.picture)}</div>
  <div class="ground"><ol class="ba-site-wrap stations">
    ${t.stations.map(([name, text]) => `<li><strong>${escape(name)}</strong><span>${escape(text)}</span></li>`).join("\n    ")}
  </ol>
  <p class="ba-site-wrap ground__note">${escape(t.both)}</p></div>
  <div class="ground ground--key"><div class="ba-site-wrap strip">
    <a href="#key">${seal(fingerprint)}<span>${escape(t.strip)}</span><code>${fingerprint}</code></a>
    <button type="button" data-pause="${escape(t.pause)}" data-play="${escape(t.play)}" hidden>${escape(t.pause)}</button>
  </div></div>
</section>

<section class="ba-site-band ba-site-band--surface" id="add"><div class="ba-site-wrap ba-site-stack">
  ${step(1, t.addHeading)}
  <p>${escape(t.addText)}</p>
  ${code(t, "sudo apt install -y curl gpg", get("basis-app.sources"))}
</div></section>

<section class="ba-site-band ba-site-band--deep" id="key"><div class="ba-site-wrap key">
  ${seal(fingerprint, "seal--large")}
  <div class="ba-site-stack">
    ${step(2, t.keyHeading)}
    <p class="key__text">${escape(t.keyText)}</p>
    ${digits(fingerprint)}
    <p>${escape(t.keyCommand)}</p>
    ${code(t, showKey())}
    <p class="key__text">${escape(t.keyCompare)} ${link(links.compare[lang], t.keyElsewhere)}.</p>
    <p class="key__text">${escape(t.keyWrong)} ${link(links.report, t.keyReport)}.</p>
  </div>
</div></section>

<section class="ba-site-band" id="apps"><div class="ba-site-wrap ba-site-stack">
  ${step(3, t.installHeading)}
  <p>${escape(t.installText)}</p>
  ${code(t, "sudo apt update")}
  <ul class="apps">
  ${own.map((app) => card(app, lang, t, root, stamps)).join("\n")}
  </ul>
</div></section>

<section class="ba-site-band ba-site-band--surface"><div class="ba-site-wrap further">
  <div class="ba-site-stack">
    <h2 class="ba-site-h3">${escape(t.needsHeading)}</h2>
    <ul class="ba-site-checks">${t.needs.map((line) => `<li>${escape(line)}</li>`).join("\n")}</ul>
  </div>
  <div class="ba-site-stack">
    <h2 class="ba-site-h3">${escape(t.nextHeading)}</h2>
    <p>${escape(t.nextText)}</p>
    ${code(t, get("basis-app-next.sources"), "sudo apt update")}
  </div>
  <div class="ba-site-stack">
    <h2 class="ba-site-h3">${escape(t.removeHeading)}</h2>
    <p>${escape(t.removeText)}</p>
    ${code(t, `sudo rm ${file}`, "sudo apt update")}
  </div>
</div></section>
</main>
<footer class="ba-site-footer"><div class="ba-site-wrap">
  <div><p class="ba-site-brand">basis-app</p><p class="footer__note">${escape(t.footNote)}</p></div>
  <div><h2>${escape(t.footFamily)}</h2>${list(link(links.family[lang], "basis-app.de"), link(links.licences, t.licences), ...own.map((app) => link(`https://github.com/${app.repository}`, app.name)))}</div>
  <div><h2>${escape(t.footMore)}</h2>${list(
    link(repository, t.source),
    link(links.licence, t.licence),
    link(links.support, t.support),
    link(links.notice[lang], t.notice),
    link(links.privacy[lang], t.privacy),
  )}</div>
</div></footer>
</body>
</html>
`;
}

/** Writes both pages with their files and gives back what people get to see. */
export function writeSite(folder, { address, key, apps }) {
  const fingerprint = fingerprintOf(key).replace(/(.{4})(?=.)/gu, "$1 ");
  const files = {
    "tokens.css": ui("tokens.css"),
    "web.css": ui("web.css"),
    "style.css": at("style.css"),
    "page.js": at("page.js"),
    "logo.svg": at("logo.svg"),
  };
  for (const app of apps) if (existsSync(at(logo(app)))) files[logo(app)] = at(logo(app));
  mkdirSync(join(folder, "en"), { recursive: true });
  // Browsers keep files for a while: a stamp of the content gives a changed one a new address.
  const stamps = {};
  for (const [name, path] of Object.entries(files)) {
    const data = readFileSync(path);
    stamps[name] = `${name}?v=${createHash("sha256").update(data).digest("hex").slice(0, 8)}`;
    writeFileSync(join(folder, name), data);
  }
  const pages = ["de", "en"].map((lang) => page(lang, { address, apps, fingerprint, stamps }));
  writeFileSync(join(folder, "index.html"), pages[0]);
  writeFileSync(join(folder, "en/index.html"), pages[1]);
  return pages;
}
