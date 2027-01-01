#!/usr/bin/env bash
# Builds the archive from the real releases with a throwaway key, serves it on this computer and lets the apt of
# Debian and Ubuntu read it and download every package. Without Docker only the apt of this system tries it.
set -euo pipefail
cd "$(dirname "$0")/.."
export APT_ADDRESS=http://127.0.0.1:8099
env -u APT_SIGNING_KEY node lib/main.mjs dist
python3 -I -m http.server 8099 --bind 127.0.0.1 --directory dist >/dev/null 2>&1 &
server=$!
trap 'kill "$server"' EXIT
curl -fsS --noproxy 127.0.0.1 --retry 10 --retry-connrefused --retry-delay 1 -o /dev/null "$APT_ADDRESS/mirrors.txt"
packages=$(node -p 'JSON.parse(require("fs").readFileSync("apps.json", "utf8")).flatMap((app) => app.packages).join(" ")')
for file in dist/*.sources; do
  if docker info >/dev/null 2>&1; then
    for system in debian:13 ubuntu:24.04; do
      echo "== $file, $system"
      docker run --rm --network host -v "$PWD:/archive:ro" "mirror.gcr.io/library/$system" \
        sh -c "apt-get -qq update && apt-get -qq install -y ca-certificates >/dev/null && bash /archive/lib/apt.sh /archive/$file $packages"
    done
  else
    echo "== $file, this system"
    # shellcheck disable=SC2086 # several package names
    bash lib/apt.sh "$file" $packages
  fi
done
