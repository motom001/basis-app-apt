# Add an app

**English** · [Deutsch](add-an-app.de.md)

For Dana, whose app has a Debian package.

## What the app does

- Its release on GitHub carries the packages as files: one for amd64, one for arm64, or one for `all`. The file name ends in `.deb` and contains the version.
- The version of the package is the one of the release. A prerelease has a `~`, such as `1.2.0~rc1`, so that `apt` puts it before `1.2.0`.
- The release that has proven itself is marked "Latest"; `latest` in the archive follows it. A prerelease is marked as one.
- The files of a release never change afterwards. Otherwise their check sums no longer fit, and `apt` refuses them until the next run.

The app needs no key and no token for the archive.

## What is added here

One entry in `apps.json`:

```json
{
  "name": "Ablago",
  "repository": "motom001/dms",
  "packages": ["ablago"],
  "what": { "de": "Dokumentenablage", "en": "Document filing" },
  "manual": { "de": "https://…", "en": "https://…" }
}
```

`packages` are all package names the app may bring, the one people install first. The page finds the house of the app in `site/houses.mjs` by its `repository`; an app that has none there gets a plain one.

`npm run try` then shows whether `apt` takes the new package. After the merge it is in the archive within minutes, later versions within the hour.
