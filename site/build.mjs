/** Writes the page for people beside the lists: German at /, English at /en/. Static HTML, a script only for choosing and copying. */
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { fingerprintOf } from "../lib/lists.mjs";
import { links, repository, texts } from "./content.mjs";
import { family, houses } from "./houses.mjs";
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

const file = "/etc/apt/sources.list.d/basis-app.sources";

/** Takes the key out of the file people added. */
export const showKey = (path = file) =>
  `sed -n 's/^ \\.*//p' ${path} | gpg --show-keys --fingerprint`;

const code = (t, ...lines) =>
  `<div class="code"><pre tabindex="0"><code>${lines.map(escape).join("\n")}</code></pre><button type="button" data-copy="${escape(t.copied)}" hidden>${escape(t.copy)}</button></div>`;

/** One version of an app: its date and the way to what is new in it. */
function state(label, { version, published, changes }, lang, t) {
  const day = new Date(published);
  const date = day.toLocaleDateString(lang === "de" ? "de-DE" : "en-GB", {
    dateStyle: "long",
    timeZone: "Europe/Berlin",
  });
  return `<p class="version"><span>${escape(label)}</span> <strong>${escape(version)}</strong> <time datetime="${day.toISOString()}">${escape(date)}</time> <a href="${escape(changes)}">${escape(t.changes)}<span class="unseen">: ${escape(version)}</span></a></p>`;
}

const house = (id) =>
  `<svg class="house" viewBox="0 0 120 150" aria-hidden="true" focusable="false">${houses[id] ?? houses.other}</svg>`;

/** The houses: every app with a package, and those of the family that have none yet. */
function street(apps) {
  const known = new Set(family.map((one) => one.repository));
  const all = [
    ...family.map((one) => ({
      ...one,
      app: apps.find((app) => app.repository === one.repository),
    })),
    ...apps
      .filter((app) => !known.has(app.repository))
      .map((app) => ({ id: app.packages[0], name: app.name, app })),
  ];
  // The first app with a package is open at the start, even when page.js does not arrive.
  const first = all.find((one) => one.app);
  return all.map((one) => ({ ...one, chosen: one === first }));
}

/** What people can do with an app: id, heading, steps and a last line. */
function tasksOf(app, { t, get, print }, chosen) {
  const [name] = app.packages;
  const { latest, next, older } = app.versions;
  const update = code(t, "sudo apt update && sudo apt upgrade");
  const source = latest[name] ? "basis-app.sources" : "basis-app-next.sources";
  const step = (heading, ...body) =>
    `<li><h4>${escape(heading)}</h4>${body.filter(Boolean).join("\n")}</li>`;
  const early = latest[name] && next[name].version !== latest[name].version;
  return [
    [
      "install",
      [
        step(t.steps.add, code(t, "sudo apt install -y curl gpg", get(source))),
        step(t.steps.check, code(t, showKey()), print(chosen && "key")),
        step(t.steps.install, code(t, `sudo apt update && sudo apt install ${name}`)),
      ],
    ],
    ["update", [step(t.steps.update, update)]],
    early && [
      "early",
      [
        step(t.steps.exchange, code(t, get("basis-app-next.sources"))),
        step(t.steps.update, update),
      ],
      t.notes.early,
    ],
    older[name] && [
      "older",
      [
        step(t.steps.older, code(t, `sudo apt install ${name}=${older[name].version}`)),
        step(t.steps.hold, code(t, `sudo apt-mark hold ${name}`)),
      ],
      t.notes.older(name),
    ],
    [
      "remove",
      [
        step(t.steps.remove, code(t, `sudo apt remove ${name}`)),
        step(t.steps.forget, code(t, `sudo rm ${file}`, "sudo apt update")),
      ],
      t.notes.remove,
    ],
  ].filter(Boolean);
}

/** An app with its versions, tasks and commands. */
function counter({ id, app, chosen }, lang, helpers) {
  const { t } = helpers;
  const [name] = app.packages;
  const { latest, next } = app.versions;
  const tasks = tasksOf(app, helpers, chosen);
  const shown = [
    latest[name] && state(t.latest, latest[name], lang, t),
    next[name].version !== latest[name]?.version && state(t.next, next[name], lang, t),
  ].filter(Boolean);
  return `<section class="counter${chosen ? " is-chosen" : ""}" id="${id}" data-app-panel>
  <div class="counter__app">
    <h2 class="ba-site-h2">${escape(app.name)}</h2>
    <p class="counter__what">${escape(app.what[lang])}. <a href="${escape(app.manual[lang])}">${escape(t.more)}<span class="unseen">: ${escape(app.name)}</span></a></p>
    ${shown.join("\n")}
    <nav class="tasks" aria-label="${escape(`${t.tasksLabel}: ${app.name}`)}">${tasks
      .map(([task]) => `<a href="#${id}-${task}" data-task>${escape(t.tasks[task])}</a>`)
      .join("")}</nav>
  </div>
  <div class="counter__do">${tasks
    .map(
      (
        [task, steps, note],
        at,
      ) => `<section class="task${at ? "" : " is-chosen"}" id="${id}-${task}" data-task-panel>
    <h3 class="ba-site-h3">${escape(t.headings[task](app.name))}</h3>
    ${note ? `<p class="task__note">${escape(note)}</p>` : ""}
    <ol>${steps.join("\n")}</ol>
  </section>`,
    )
    .join("\n")}</div>
</section>`;
}

/** DE | EN, the switch of the family. */
function language(lang, t) {
  const one = (is) =>
    is === lang
      ? `<span aria-current="true">${NAMES[is][0]}</span>`
      : `<a href="${lang === "de" ? "en/" : "../"}" hreflang="${is}" lang="${is}" title="${NAMES[is][1]}">${NAMES[is][0]}</a>`;
  return `<div class="ba-site-language" role="group" aria-label="${escape(t.language)}">${Object.keys(NAMES).map(one).join("")}</div>`;
}

/** The fingerprint to compare with: ten groups in two rows, as gpg shows them, beside its seal. */
function print(fingerprint, lang, t, id) {
  const groups = fingerprint.split(" ").map((group) => `<span>${group}</span>`);
  return `<div class="print"${id ? ` id="${id}"` : ""}>${seal(fingerprint)}<div>
    <p>${escape(t.print)}</p>
    <code class="digits">${groups.slice(0, 5).join(" ")} ${groups.slice(5).join(" ")}</code>
    <p class="print__more"><a href="${links.compare[lang]}">${escape(t.compare)}</a> <a href="${links.report}">${escape(t.report)}</a></p>
  </div></div>`;
}

export function page(lang, { address, apps, fingerprint, stamps }) {
  const t = texts[lang];
  const root = lang === "de" ? "" : "../";
  const get = (name) => `sudo curl -fsSLo ${file} ${address}/${name}`;
  const link = (href, text) => `<a href="${href}">${escape(text)}</a>`;
  const list = (...items) => `<ul>${items.map((item) => `<li>${item}</li>`).join("")}</ul>`;
  const row = street(apps);
  const helpers = { t, get, print: (id) => print(fingerprint, lang, t, id) };
  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(t.title)}</title>
<meta name="description" content="${escape(t.description)}">
<meta property="og:type" content="website">
<meta property="og:title" content="${escape(t.title)}">
<meta property="og:description" content="${escape(t.description)}">
<meta property="og:image" content="https://basis-app.de/social/basis-app-apt-${lang}.png">
<meta property="og:image:width" content="1280">
<meta property="og:image:height" content="640">
<meta name="twitter:card" content="summary_large_image">
<link rel="canonical" href="${SITE}${lang === "de" ? "" : "en/"}">
<link rel="alternate" hreflang="de" href="${SITE}">
<link rel="alternate" hreflang="en" href="${SITE}en/">
<link rel="alternate" hreflang="x-default" href="${SITE}en/">
<link rel="icon" href="${root}${stamps["logo.svg"]}" type="image/svg+xml">
<link rel="stylesheet" href="${root}${stamps["tokens.css"]}">
<link rel="stylesheet" href="${root}${stamps["web.css"]}">
<link rel="stylesheet" href="${root}${stamps["style.css"]}">
<script>document.documentElement.classList.add("has-script");</script>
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
<section id="apps">
  <div class="hero"><div class="ba-site-wrap">
    <h1 class="ba-site-title">${escape(t.heading)}</h1>
    <p class="ba-site-lead">${escape(t.lead)}</p>
    <ul class="street">${row
      .map(
        ({ id, name, app }) =>
          `<li data-app="${id}"${app ? "" : ' class="is-dark"'}><a href="#${id}" data-app-link><span class="street__name">${escape(name)}</span><span class="street__state">${escape(app ? (app.versions.latest[app.packages[0]] ?? app.versions.next[app.packages[0]]).version : t.none)}</span>${house(id)}</a></li>`,
      )
      .join("")}</ul>
  </div></div>
  <div class="ground"><div class="ba-site-wrap">
    ${row
      .map((one) =>
        one.app
          ? counter(one, lang, helpers)
          : `<section class="counter counter--empty" id="${one.id}" data-app-panel><h2 class="ba-site-h2">${escape(one.name)}</h2><p>${escape(t.soon)} <a href="${links.family[lang]}#${one.id}">${escape(t.about)}<span class="unseen">: ${escape(one.name)}</span></a></p></section>`,
      )
      .join("\n")}
  </div></div>
</section>

<section class="how" id="how">
  <div class="ba-site-wrap how__head"><h2 class="ba-site-h2">${escape(t.howHeading)}</h2>
    <button type="button" data-pause="${escape(t.pause)}" data-play="${escape(t.play)}" hidden>${escape(t.pause)}</button></div>
  <div class="ba-site-wrap">${scene(fingerprint, t.picture)}</div>
  <div class="ground ground--top"><ol class="ba-site-wrap stations">
    ${t.stations.map(([name, text]) => `<li><strong>${escape(name)}</strong><span>${escape(text)}</span></li>`).join("\n    ")}
  </ol></div>
</section>
</main>
<footer class="ba-site-footer"><div class="ba-site-wrap">
  <div><p class="footer__family">${escape(t.belongs[0])} ${link(links.family[lang], t.belongs[1])}.</p><p class="footer__note">${escape(t.footNote)}</p></div>
  <div><h2>${escape(t.footProject)}</h2>${list(
    link(repository, t.source),
    link(links.licence, t.licence),
    link(links.support, t.support),
  )}</div>
  <div><h2>${escape(t.footLegal)}</h2>${list(link(links.notice[lang], t.notice), link(links.privacy[lang], t.privacy))}</div>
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
