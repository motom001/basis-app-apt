# Working rules for basis-app-apt

**English** · [Deutsch](AGENTS.de.md)

The [rules of the family](https://github.com/motom001/basis-app/blob/main/AGENTS.md) hold here: language, commits and pull requests, personal data, CI. This file adds only what is special to this repository.

- **What it is:** the one address people add to `apt` for all apps of the family. It holds the signed lists, never the packages: they stay at the release of their app.
- **What is signed here gets onto other people's computers,** and packages are installed there as root. The secret key stays in the environment `signing` and is never printed, copied or given to another repository. Only `publish.yml` on `main` uses it.
- **The address, the names of the suites and the key stay.** They stand in files on computers we cannot reach.
- **Only public repositories of `motom001`** go into `apps.json`. Name no private one and nothing from it.
- **Personas** are those of [basis-app](https://github.com/motom001/basis-app/blob/main/docs/personas.md): Sam installs the apps at home, Dana publishes the package of an app, Mo looks after this repository.
- **Issues** are kept in basis-app.
- **No version of its own:** nothing is released from here.
- **The schedule must not fall asleep.** GitHub turns off the hourly run of a public repository after 60 days without a commit. Dependabot's pull requests are merged, and that keeps it awake.
- **Check before a pull request:** `npm run check`, and `npm run try` when `lib/` changed.
