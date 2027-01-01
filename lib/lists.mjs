/** Writes the lists `apt` reads, and signs them. */
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { gzipSync } from "node:zlib";
import { architectures, packagesAt } from "./package.mjs";
import { run } from "./run.mjs";

const sha256 = (data) => createHash("sha256").update(data).digest("hex");

/** `Packages` of one architecture. What is for all architectures stands in each list. */
export const list = (entries, architecture) =>
  entries
    .filter((one) => [architecture, "all"].includes(one.architecture))
    .map((one) => `${one.text}\n`)
    .join("\n");

/** `Release`: names the lists with their check sums. This is what gets signed. */
export function release(suite, files, date) {
  return [
    "Origin: basis-app",
    "Label: basis-app",
    `Suite: ${suite}`,
    `Codename: ${suite}`,
    `Date: ${date.toUTCString().replace("GMT", "+0000")}`,
    `Architectures: ${architectures.join(" ")}`,
    "Components: main",
    "Description: Apps of the basis-app family",
    "Acquire-By-Hash: yes",
    "SHA256:",
    ...files.map(({ path, data }) => ` ${sha256(data)} ${data.length} ${path}`),
    "",
  ].join("\n");
}

/** Where `apt` finds what: the lists here, the packages at the releases on GitHub. */
export const mirrors = (address) => `${address}/\ttype:index\n${packagesAt}\ttype:deb\n`;

/** The file people put into /etc/apt/sources.list.d. It carries the key, so nothing else has to be downloaded. */
export function source(address, suite, key) {
  const lines = key
    .trim()
    .split("\n")
    .map((line) => ` ${line || "."}`);
  return [
    "Types: deb",
    `URIs: mirror+${address}/mirrors.txt`,
    `Suites: ${suite}`,
    "Components: main",
    "Signed-By:",
    ...lines,
    "",
  ].join("\n");
}

/** A key ring that lives only as long as `work` runs. */
function withKeyRing(work) {
  const home = mkdtempSync(join(tmpdir(), "gpg-"));
  const gpg = (args, input) =>
    run("gpg", ["--batch", "--quiet", "--homedir", home, ...args], {
      input,
      stdio: ["pipe", "pipe", "pipe"],
    });
  try {
    return work(gpg);
  } finally {
    try {
      run("gpgconf", ["--homedir", home, "--kill", "all"]);
    } finally {
      rmSync(home, { recursive: true, force: true });
    }
  }
}

const fingerprint = (listing) =>
  listing
    .split("\n")
    .find((line) => line.startsWith("fpr:"))
    ?.split(":")[9];

/** The fingerprint of a public key. */
export const fingerprintOf = (key) =>
  withKeyRing((gpg) => fingerprint(gpg(["--with-colons", "--show-keys"], key)));

/** Makes a key for trying things out. The one of the archive is made by hand (docs/key.md). */
export const throwawayKey = () =>
  withKeyRing((gpg) => {
    gpg(["--passphrase", "", "--quick-gen-key", "Throwaway", "ed25519", "sign", "1d"]);
    return { secret: gpg(["--armor", "--export-secret-keys"]), key: gpg(["--armor", "--export"]) };
  });

/**
 * Writes the archive into `folder`. `bySuite` holds the entries of each suite, `key` is the public key people
 * have, `secret` the one that signs: both must be the same, otherwise nobody could check the lists.
 */
export function writeArchive({ folder, bySuite, address, key, secret, date = new Date() }) {
  const write = (path, data) => {
    mkdirSync(dirname(join(folder, path)), { recursive: true });
    writeFileSync(join(folder, path), data);
  };
  withKeyRing((gpg) => {
    gpg(["--import"], secret);
    const signer = fingerprint(gpg(["--with-colons", "--list-secret-keys"]));
    if (!signer || signer !== fingerprintOf(key))
      throw new Error("The secret key does not belong to the public key (key.asc)");
    for (const [suite, entries] of Object.entries(bySuite)) {
      const files = architectures.flatMap((architecture) => {
        const path = `main/binary-${architecture}/Packages`;
        const data = Buffer.from(list(entries, architecture));
        return [
          { path, data },
          { path: `${path}.gz`, data: gzipSync(data, { level: 9 }) },
        ];
      });
      for (const { path, data } of files) {
        write(`dists/${suite}/${path}`, data);
        write(`dists/${suite}/${dirname(path)}/by-hash/SHA256/${sha256(data)}`, data);
      }
      const text = release(suite, files, date);
      const sign = (...how) =>
        gpg(["--local-user", signer, "--digest-algo", "SHA512", ...how], text);
      write(`dists/${suite}/Release`, text);
      write(`dists/${suite}/InRelease`, sign("--clearsign"));
      write(`dists/${suite}/Release.gpg`, sign("--armor", "--detach-sign"));
      write(
        suite === "latest" ? "basis-app.sources" : `basis-app-${suite}.sources`,
        source(address, suite, key),
      );
    }
  });
  write("mirrors.txt", mirrors(address));
  write("basis-app.asc", key);
}
