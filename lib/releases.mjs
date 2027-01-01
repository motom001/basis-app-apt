/**
 * Which releases of an app stand in which suite.
 *
 * - `latest`: the release GitHub marks as "Latest", and the ones before it
 * - `next`: the newest releases, with prereleases
 *
 * Older versions stay so that people can go back: `apt install ablago=0.355.1`.
 */
export const suites = ["latest", "next"];
const keep = 3;

const debs = (release) => release.assets.filter((asset) => asset.name.endsWith(".deb"));
const time = (release) => Date.parse(release.published_at);

/** `releases` as GitHub lists them, `latest` is the tag of the release marked "Latest" or `null`. */
export function choose(releases, latest) {
  const withPackages = releases
    .filter((release) => !release.draft && debs(release).length)
    .sort((a, b) => time(b) - time(a));
  const marked = releases.find((release) => release.tag_name === latest);
  return {
    latest: marked
      ? withPackages
          .filter((release) => !release.prerelease && time(release) <= time(marked))
          .slice(0, keep)
      : [],
    next: withPackages.slice(0, keep),
  };
}

async function github(path) {
  const token = process.env.GITHUB_TOKEN;
  const response = await fetch(`https://api.github.com/${path}`, {
    headers: {
      accept: "application/vnd.github+json",
      ...(token && { authorization: `Bearer ${token}` }),
    },
  });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`GitHub answers ${response.status} for ${path}`);
  return response.json();
}

/** The releases of an app by suite, read from GitHub. */
export async function readReleases(repository) {
  const releases = await github(`repos/${repository}/releases?per_page=50`);
  if (!releases) throw new Error(`${repository}: no such repository, or it is not public`);
  const latest = await github(`repos/${repository}/releases/latest`);
  // The marked release can be older than the 50 newest ones.
  if (latest && !releases.some((release) => release.tag_name === latest.tag_name))
    releases.push(latest);
  return choose(releases, latest?.tag_name ?? null);
}

/** The Debian packages of a release. */
export const packagesOf = debs;
