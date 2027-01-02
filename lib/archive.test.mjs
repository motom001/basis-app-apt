import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, test } from "node:test";
import { showKey } from "../site/build.mjs";
import { texts } from "../site/content.mjs";
import { site } from "../site/frame.mjs";
import { fingerprintOf, throwawayKey, writeArchive } from "./lists.mjs";
import { build, collect, versions } from "./main.mjs";
import { entry, fields } from "./package.mjs";
import { choose } from "./releases.mjs";
import { newer, run } from "./run.mjs";

const folder = mkdtempSync(join(tmpdir(), "archive-"));
after(() => rmSync(folder, { recursive: true }));

const release = (version, day, more = {}) => ({
  tag_name: `v${version}`,
  draft: false,
  prerelease: false,
  published_at: `2026-12-${day}T00:00:00Z`,
  assets: [{ name: `demo_${version}_amd64.deb` }],
  ...more,
});
const control = (version, more = "") =>
  `Package: demo\nVersion: ${version}\nArchitecture: amd64\nDescription: Demo\n More about it.\n${more}`;
const url = "https://github.com/motom001/demo/releases/download/v1/demo_1_amd64.deb";
const made = (text, more) =>
  entry({ control: text, data: Buffer.from("deb"), url, allowed: ["demo"], ...more });
const app = {
  name: "Demo",
  repository: "motom001/demo",
  packages: ["demo"],
  what: { de: "Probe", en: "Trial" },
  manual: { de: "https://example.org/", en: "https://example.org/en/" },
};

test("latest ends at the marked release, next brings everything newer", () => {
  const releases = [
    release("1.3.0", "20", { prerelease: true }),
    release("1.2.0", "15"),
    release("1.1.0", "10"),
    release("1.0.1", "08", { assets: [{ name: "notes.txt" }] }),
    release("1.0.0", "05"),
    release("1.4.0", "25", { draft: true }),
  ];
  const tags = (list) => list.map((one) => one.tag_name);
  const chosen = choose(releases, "v1.1.0");
  assert.deepEqual(tags(chosen.latest), ["v1.1.0", "v1.0.0"]);
  assert.deepEqual(tags(chosen.next), ["v1.3.0", "v1.2.0", "v1.1.0"]);
  assert.deepEqual(choose(releases, null).latest, []);
});

test("versions are in the order of dpkg", () => {
  assert.ok(newer("1.10.0", "1.9.0"));
  assert.ok(newer("1.0.0", "1.0.0~rc1"));
  assert.ok(!newer("1.0.0", "1.0.0"));
  const found = versions(
    ["1.9.0", "1.10.0", "1.2.0"].map((version) => ({ name: "demo", version })),
  );
  assert.deepEqual(found, { demo: "1.10.0" });
});

test("an entry names the file at the release and its check sums", () => {
  const { text } = made(control("1"));
  const read = fields(text);
  assert.equal(read.Filename, "demo/releases/download/v1/demo_1_amd64.deb");
  assert.equal(read.Size, "3");
  assert.match(read.SHA256, /^[0-9a-f]{64}$/u);
  assert.equal(read.Description, "Demo\n More about it.");
});

test("an app cannot bring what does not belong to it", () => {
  assert.throws(() => made(control("1").replace("demo", "sudo")), /apps.json allows demo/u);
  assert.throws(() => made(control("1", "SHA256: 0\n")), /belongs to the archive/u);
  assert.throws(() => made(control("1").replace("amd64", "i386")), /the archive has/u);
  assert.throws(() => made(control("1"), { url: "https://example.org/demo.deb" }), /does not lie/u);
});

test("a run stops when an app has no package or a name stands twice", async () => {
  const none = async () => ({ latest: [], next: [] });
  await assert.rejects(collect([app], { read: none }), /no Debian package/u);
  await assert.rejects(collect([app, app], { read: none }), /stands twice/u);
});

test("only the key people have may sign", () => {
  const one = throwawayKey();
  const two = throwawayKey();
  const write = (key) =>
    writeArchive({
      folder: join(folder, "key"),
      bySuite: {},
      address: "https://example.org",
      key,
      secret: one.secret,
    });
  write(one.key);
  assert.throws(() => write(two.key), /does not belong/u);
});

test("apt takes the archive, and not when a list was changed", async () => {
  // A real package from a real archive, both on this disk: mirrors.txt points to them with file:.
  const tree = join(folder, "demo/DEBIAN");
  mkdirSync(tree, { recursive: true });
  writeFileSync(join(tree, "control"), control("1", "Maintainer: Demo <demo@example.org>\n"));
  run("dpkg-deb", [
    "--build",
    "--root-owner-group",
    join(folder, "demo"),
    join(folder, "demo.deb"),
  ]);
  const entries = [
    made(run("dpkg-deb", ["-f", join(folder, "demo.deb")]), {
      data: readFileSync(join(folder, "demo.deb")),
    }),
  ].map((one) => ({
    ...one,
    published: "2026-12-22T23:30:00Z",
    changes: "https://github.com/motom001/demo/releases/tag/v1",
  }));
  const dist = join(folder, "dist");
  await build(dist, {
    address: `file:${dist}`,
    apps: [app],
    bySuite: { latest: entries, next: entries },
  });

  const source = readFileSync(join(dist, "basis-app.sources"), "utf8");
  writeFileSync(join(folder, "local.sources"), source.replace(/URIs: .*/u, `URIs: file:${dist}`));
  const apt = () =>
    run("bash", [new URL("apt.sh", import.meta.url).pathname, join(folder, "local.sources")], {
      stdio: "pipe",
    });
  apt();
  for (const lang of ["index.html", "en/index.html"])
    assert.ok(readFileSync(join(dist, lang), "utf8").includes("sudo apt install demo"));
  const english = readFileSync(join(dist, "en/index.html"), "utf8");
  assert.ok(english.includes('<a href="https://github.com/motom001/demo/releases/tag/v1">What is'));
  assert.ok(english.includes(">23 December 2026</time>"));
  // The command of the page shows the fingerprint that stands on the page.
  const shown = run("bash", ["-c", showKey(join(dist, "basis-app.sources"))], { stdio: "pipe" });
  const [, print] = /^ +((?:[0-9A-F]{4} +){9}[0-9A-F]{4})$/mu.exec(shown);
  const page = readFileSync(join(dist, "index.html"), "utf8");
  const groups = [...page.matchAll(/<span>([0-9A-F]{4})<\/span>/gu)].map(([, group]) => group);
  assert.deepEqual(groups, print.split(/ +/u));
  // An app the family's street does not know gets a house of its own, and each task an address.
  for (const id of ["demo", "demo-install", "demo-update", "demo-remove", "domuspagina"])
    assert.ok(english.includes(`id="${id}"`), id);
  assert.ok(!english.includes('id="demo-early"') && !english.includes('id="demo-older"'));
  const list = join(dist, "dists/latest/InRelease");
  writeFileSync(list, readFileSync(list, "utf8").replace("Origin: basis-app", "Origin: somebody"));
  assert.throws(apt, /signature|signed/iu);
});

test("both languages of the page are complete", () => {
  assert.deepEqual(Object.keys(texts.de), Object.keys(texts.en));
});

test("the READMEs name the fingerprint of the key, as the second place to compare it with", () => {
  const read = (name) => readFileSync(new URL(`../${name}`, import.meta.url), "utf8");
  const print = fingerprintOf(read("key.asc"));
  for (const name of ["README.md", "README.de.md"])
    assert.ok(read(name).replaceAll(" ", "").includes(print), name);
});

test("the header is that of the family, in its order, and the language switch stays on the page", () => {
  const order = {
    de: ["Webseite", "Handbuch", "Vorführung", "Quellcode"],
    en: ["Website", "Manual", "Showcase", "Source code"],
  };
  for (const lang of ["de", "en"]) {
    const header = site.header({ lang, path: "", languages: { de: "", en: "en/" } });
    const nav = header.slice(header.indexOf("<nav"), header.indexOf("</nav>"));
    assert.deepEqual(
      [...nav.matchAll(/>([^<>]+)<\/a>/gu)].map(([, text]) => text),
      order[lang],
    );
    assert.match(header, /ba-site-brand__part/u);
  }
});
