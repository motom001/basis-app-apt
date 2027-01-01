/**
 * Builds the archive with its page into a folder.
 *
 *   node lib/main.mjs [folder]
 *
 * APT_SIGNING_KEY   the secret key (armoured); without it a throwaway key signs, good for trying only
 * APT_ADDRESS       where the folder will be reachable; otherwise https://apt.basis-app.de
 * GITHUB_TOKEN      optional, only against the limit for calls without a sign-in
 *
 * Every app must be readable: with one missing, its packages would vanish from the lists. So a fault stops the
 * run, and what is published stays as it was.
 */
import { createHash } from "node:crypto";
import { readFileSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { writeSite } from "../site/build.mjs";
import { throwawayKey, writeArchive } from "./lists.mjs";
import { readPackage } from "./package.mjs";
import { packagesOf, readReleases, suites } from "./releases.mjs";
import { newer } from "./run.mjs";

const at = (path) => fileURLToPath(new URL(`../${path}`, import.meta.url));

/** In `latest` nothing may be newer than the release marked "Latest": `apt` always takes the highest version. */
function upTo(marked, entries) {
  return entries.filter((one) => {
    const limit = marked.find((other) => other.name === one.name);
    return !limit || !newer(one.version, limit.version);
  });
}

export async function collect(apps, { read = readReleases, cache = at(".cache") } = {}) {
  const bySuite = Object.fromEntries(suites.map((suite) => [suite, []]));
  const names = apps.flatMap((app) => app.packages);
  if (new Set(names).size !== names.length)
    throw new Error("apps.json: a package name stands twice");
  for (const app of apps) {
    const chosen = await read(app.repository);
    for (const suite of suites) {
      const byRelease = [];
      for (const release of chosen[suite]) {
        const entries = [];
        for (const asset of packagesOf(release))
          entries.push({
            ...(await readPackage(asset, app.packages, cache)),
            published: release.published_at,
            changes: release.html_url,
          });
        byRelease.push(entries);
      }
      const all = byRelease.flat();
      bySuite[suite].push(...(suite === "latest" ? upTo(byRelease[0] ?? [], all) : all));
    }
    if (!bySuite.next.some((one) => app.packages.includes(one.name)))
      throw new Error(`${app.repository}: no Debian package in its newest releases`);
  }
  return bySuite;
}

/** The entry with the highest version of each package in a suite. */
function newest(entries) {
  const found = {};
  for (const one of entries)
    if (!found[one.name] || newer(one.version, found[one.name].version)) found[one.name] = one;
  return found;
}

/** The version before the newest one of each package, to go back to. */
function before(entries) {
  const top = newest(entries);
  return newest(entries.filter((one) => one.version !== top[one.name].version));
}

/** The highest version of each package in a suite. */
export const versions = (entries) =>
  Object.fromEntries(Object.entries(newest(entries)).map(([name, { version }]) => [name, version]));

/** Changes only when something in the archive or on the page does; `Date` and signatures stay out of it. */
const state = (...parts) => createHash("sha256").update(JSON.stringify(parts)).digest("hex") + "\n";

export async function build(folder, { address, secret, apps, bySuite }) {
  const own = secret ? { secret, key: readFileSync(at("key.asc"), "utf8") } : throwawayKey();
  rmSync(folder, { recursive: true, force: true });
  writeArchive({ folder, bySuite, address, ...own });
  const pages = writeSite(folder, {
    address,
    key: own.key,
    apps: apps.map((app) => ({
      ...app,
      versions: {
        ...Object.fromEntries(suites.map((suite) => [suite, newest(bySuite[suite])])),
        older: before(bySuite.latest),
      },
    })),
  });
  writeFileSync(join(folder, "state.txt"), state(bySuite, address, own.key, pages));
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const folder = resolve(process.argv[2] ?? at("dist"));
  const apps = JSON.parse(readFileSync(at("apps.json"), "utf8"));
  const bySuite = await collect(apps);
  const secret = process.env.APT_SIGNING_KEY;
  await build(folder, {
    address: process.env.APT_ADDRESS || "https://apt.basis-app.de",
    secret,
    apps,
    bySuite,
  });
  for (const suite of suites) console.log(`${suite}:`, JSON.stringify(versions(bySuite[suite])));
  console.log(`Archive written to ${folder}${secret ? "" : ", signed with a throwaway key"}`);
}
