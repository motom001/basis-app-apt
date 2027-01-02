# basis-app-apt

**English** · [Deutsch](README.de.md)

[![Licence](https://img.shields.io/badge/Licence-Apache--2.0-blue)](LICENSE)
[![Support the project](https://img.shields.io/badge/Support-GitHub_Sponsors-ea4aaa?logo=githubsponsors&logoColor=white)](https://github.com/sponsors/motom001)

One address for `apt` that brings the apps of the [basis-app](https://github.com/motom001/basis-app) family as Debian packages.

What there is, and the commands for each app: **[apt.basis-app.de](https://apt.basis-app.de/en/)**. This page is the technical part.

## Use it

On Debian 13, Ubuntu 24.04 or newer, with amd64 or arm64:

```sh
sudo curl -fsSLo /etc/apt/sources.list.d/basis-app.sources https://apt.basis-app.de/basis-app.sources
sudo apt update
sudo apt install ablago
```

What there is, how to get new versions earlier and how to remove it again: [apt.basis-app.de](https://apt.basis-app.de/en/).

![The page: the houses of the apps, below them what one can do with the chosen app, and the commands](docs/screenshots/page-en-dark.png)

## The fingerprint

The lists are signed with this key. Compare it with what your device shows before the first `apt update`, and with [the page](https://apt.basis-app.de/en/#key): two places are harder to forge than one.

```text
D742 3B0D BA9D 9B68 0D2C  EF23 9959 0DC1 5A06 CC62
```

```sh
sed -n 's/^ \.*//p' /etc/apt/sources.list.d/basis-app.sources | gpg --show-keys --fingerprint
```

## How it works

**The packages stay at the release of their app on GitHub. Here are only the signed lists.** So no package lies twice, and the archive can take in many apps without reaching the size limit of GitHub Pages.

1. Every hour a workflow looks at the releases of the apps in `apps.json` and reads the Debian packages it does not know yet.
2. It writes the lists for two suites, signs them and publishes them with the page:
   - `latest`: the release marked "Latest" on GitHub, and up to two before it
   - `next`: the three newest releases, prereleases too
3. The source people add names `mirrors.txt`. It tells `apt` to fetch the lists from `apt.basis-app.de` (GitHub Pages) and the packages from the release of their app ([apt-transport-mirror](https://manpages.debian.org/trixie/apt/apt-transport-mirror.1.en.html), part of `apt`).

When an app cannot be read, the run fails and what is published stays. An app can only bring the package names that stand beside it in `apps.json`.

## Where is what

| Place       | Content                                                                               |
| ----------- | ------------------------------------------------------------------------------------- |
| `apps.json` | The apps: repository, package names, manual ([add one](docs/add-an-app.md))           |
| `key.asc`   | The public key; the secret one is only in the settings on GitHub ([key](docs/key.md)) |
| `lib/`      | What reads the releases and writes the lists                                          |
| `site/`     | The page for people, German and English                                               |

`npm run check` runs the tests, `npm run try` builds the archive from the real releases and lets the `apt` of Debian and Ubuntu read it. After each publishing, `lib/outside.sh` adds the published address on a fresh Debian and Ubuntu and installs every app.

## Rules

How we work: [AGENTS.md](AGENTS.md). Report a vulnerability: [SECURITY.md](SECURITY.md).

## Licence

The scripts and texts of this repository are under [Apache-2.0](LICENSE). Each package is under the licence of its app.
