/** Reads a Debian package from a release and writes its entry for the lists of `apt`. */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { run } from "./run.mjs";

export const architectures = ["amd64", "arm64"];

/** Everything the archive offers lies below this address; `Filename` in the lists is the rest of it. */
export const packagesAt = "https://github.com/motom001/";

const hash = (kind, data) => createHash(kind).update(data).digest("hex");

/** The fields of a control file. Lines that go on belong to the field before. */
export function fields(control) {
  const found = {};
  let name;
  for (const line of control.split("\n")) {
    if (/^[ \t]/u.test(line) && name) found[name] += `\n${line}`;
    else if (line.includes(":")) {
      name = line.slice(0, line.indexOf(":"));
      found[name] = line.slice(line.indexOf(":") + 1).trim();
    }
  }
  return found;
}

/** Checks what a package says about itself and gives back its entry. */
export function entry({ control, data, url, allowed }) {
  const own = fields(control);
  const wrong = (why) => new Error(`${url}: ${why}`);
  if (!url.startsWith(packagesAt)) throw wrong(`does not lie below ${packagesAt}`);
  if (!allowed.includes(own.Package))
    throw wrong(`brings the package "${own.Package}", apps.json allows ${allowed.join(", ")}`);
  if (![...architectures, "all"].includes(own.Architecture))
    throw wrong(`is for "${own.Architecture}", the archive has ${architectures.join(", ")}`);
  if (!own.Version) throw wrong("has no version");
  for (const name of ["Filename", "Size", "SHA256", "SHA512", "MD5sum"])
    if (own[name]) throw wrong(`sets the field ${name}, which belongs to the archive`);
  const text = [
    control.trimEnd(),
    `Filename: ${url.slice(packagesAt.length)}`,
    `Size: ${data.length}`,
    `SHA256: ${hash("sha256", data)}`,
    `SHA512: ${hash("sha512", data)}`,
  ].join("\n");
  return { name: own.Package, version: own.Version, architecture: own.Architecture, text };
}

/**
 * The entry of one file of a release. What was read once is kept in `cache` under the check sum GitHub names,
 * so that a run only downloads what is new.
 */
export async function readPackage(asset, allowed, cache) {
  const url = asset.browser_download_url;
  const sum = /^sha256:([0-9a-f]{64})$/u.exec(asset.digest ?? "")?.[1];
  const kept = sum && join(cache, `${hash("sha256", `${url} ${sum} ${allowed}`)}.json`);
  if (kept && existsSync(kept)) return JSON.parse(readFileSync(kept, "utf8"));

  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url}: GitHub answers ${response.status}`);
  const data = Buffer.from(await response.arrayBuffer());
  if (sum && hash("sha256", data) !== sum) throw new Error(`${url}: the check sum does not fit`);

  const folder = mkdtempSync(join(tmpdir(), "deb-"));
  try {
    const file = join(folder, "package.deb");
    writeFileSync(file, data);
    const made = entry({ control: run("dpkg-deb", ["-f", file]), data, url, allowed });
    if (kept) {
      mkdirSync(cache, { recursive: true });
      writeFileSync(kept, JSON.stringify(made));
    }
    return made;
  } finally {
    rmSync(folder, { recursive: true });
  }
}
