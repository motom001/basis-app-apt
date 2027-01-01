/** Writes the page for people beside the lists: German at /, English at /en/. Static HTML without scripts. */
import { copyFileSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { fingerprintOf } from "../lib/lists.mjs";
import { repository, support, texts } from "./content.mjs";

const at = (path) => fileURLToPath(new URL(path, import.meta.url));

const escape = (text) =>
  String(text)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

const code = (...lines) =>
  `<pre class="code" tabindex="0"><code>${lines.map(escape).join("\n")}</code></pre>`;

const logo = (app) => `${app.packages[0]}.svg`;
const file = "/etc/apt/sources.list.d/basis-app.sources";

function card(app, lang, root) {
  const t = texts[lang];
  const [name] = app.packages;
  const { latest, next } = app.versions;
  const version = latest[name] ? t.latest(latest[name]) : t.next(next[name]);
  return `<li class="app">
  ${existsSync(at(logo(app))) ? `<img src="${root}${logo(app)}" alt="" width="56" height="56">` : ""}
  <div>
    <h3 class="ba-site-h3">${escape(app.name)}</h3>
    <p class="app__what">${escape(app.what[lang])}</p>
    <p class="app__state app__state--ready">${escape(version)}</p>
    <p>${escape(t.install)} <code>sudo apt install ${escape(name)}</code></p>
    <p><a href="${escape(app.manual[lang])}">${escape(t.more)}<span class="unseen">: ${escape(app.name)}</span></a></p>
  </div>
</li>`;
}

export function page(lang, { address, apps, fingerprint }) {
  const t = texts[lang];
  const root = lang === "de" ? "" : "../";
  const other = lang === "de" ? "en" : "de";
  const get = (name) => `sudo curl -fsSLo ${file} ${address}/${name}`;
  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(t.title)}</title>
<meta name="description" content="${escape(t.description)}">
<link rel="icon" href="${root}logo.svg" type="image/svg+xml">
<link rel="stylesheet" href="${root}tokens.css">
<link rel="stylesheet" href="${root}web.css">
<link rel="stylesheet" href="${root}style.css">
</head>
<body class="ba-site">
<a class="ba-site-skip" href="#content">${escape(t.skip)}</a>
<header class="ba-site-header"><div class="ba-site-wrap ba-site-header__bar">
  <a class="ba-site-brand" href="./"><img src="${root}logo.svg" alt="" width="32" height="32">basis-app <span class="ba-site-brand__part">${escape(t.part)}</span></a>
  <div class="ba-site-header__end"><a href="${lang === "de" ? "en/" : "../"}" lang="${other}" hreflang="${other}">${escape(t.otherLanguage)}</a><a href="${repository}">${escape(t.source)}</a></div>
</div></header>
<main id="content">
<section class="ba-site-band ba-site-band--surface"><div class="ba-site-wrap ba-site-stack">
  <h1 class="ba-site-title">${escape(t.heading)}</h1>
  <p class="ba-site-lead">${escape(t.lead)}</p>
  <h2 class="ba-site-h3">${escape(t.addHeading)}</h2>
  ${code("sudo apt install -y curl", get("basis-app.sources"), "sudo apt update")}
  <h2 class="ba-site-h3">${escape(t.installHeading)}</h2>
  <p>${escape(t.installText)}</p>
  ${code("sudo apt install ablago")}
</div></section>

<section class="ba-site-band"><div class="ba-site-wrap ba-site-stack">
  <h2 class="ba-site-h2">${escape(t.appsHeading)}</h2>
  <ul class="apps">
  ${apps.map((app) => card(app, lang, root)).join("\n")}
  </ul>
</div></section>

<section class="ba-site-band ba-site-band--surface"><div class="ba-site-wrap ba-site-stack">
  <h2 class="ba-site-h2">${escape(t.needsHeading)}</h2>
  <ul class="ba-site-checks">${t.needs.map((line) => `<li>${escape(line)}</li>`).join("\n")}</ul>
</div></section>

<section class="ba-site-band"><div class="ba-site-wrap ba-site-stack">
  <h2 class="ba-site-h2">${escape(t.nextHeading)}</h2>
  <p>${escape(t.nextText)}</p>
  ${code(get("basis-app-next.sources"), "sudo apt update")}
  <h2 class="ba-site-h2">${escape(t.removeHeading)}</h2>
  <p>${escape(t.removeText)}</p>
  ${code(`sudo rm ${file}`, "sudo apt update")}
  <h2 class="ba-site-h2">${escape(t.keyHeading)}</h2>
  <p>${escape(t.keyText)}</p>
  <p class="break"><code>${fingerprint}</code></p>
</div></section>
</main>
<footer class="ba-site-footer"><div class="ba-site-wrap">
  <p><a href="https://basis-app.de/${lang === "de" ? "" : "en/"}">${escape(t.family)}</a></p>
  <p><a href="${repository}/blob/main/LICENSE">${escape(t.licence)}</a></p>
  <p><a href="${support}">${escape(t.support)}</a></p>
</div></footer>
</body>
</html>
`;
}

/** Writes both pages and gives them back. */
export function writeSite(folder, { address, key, apps }) {
  const fingerprint = fingerprintOf(key).replace(/(.{4})(?=.)/gu, "$1 ");
  const pages = ["de", "en"].map((lang) => page(lang, { address, apps, fingerprint }));
  mkdirSync(join(folder, "en"), { recursive: true });
  writeFileSync(join(folder, "index.html"), pages[0]);
  writeFileSync(join(folder, "en/index.html"), pages[1]);
  const ui = (path) => fileURLToPath(import.meta.resolve(`@basis-app/ui/${path}`));
  copyFileSync(ui("tokens.css"), join(folder, "tokens.css"));
  copyFileSync(ui("web.css"), join(folder, "web.css"));
  copyFileSync(at("style.css"), join(folder, "style.css"));
  copyFileSync(at("logo.svg"), join(folder, "logo.svg"));
  for (const app of apps)
    if (existsSync(at(logo(app)))) copyFileSync(at(logo(app)), join(folder, logo(app)));
  return pages;
}
