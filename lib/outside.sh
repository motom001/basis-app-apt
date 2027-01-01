#!/usr/bin/env bash
# Does what the page tells people, on a fresh Debian and a fresh Ubuntu: adds the published address, then
# installs every app. Needs Docker.
#
#   bash lib/outside.sh [address]
set -euo pipefail
cd "$(dirname "$0")/.."
address=${1:-https://apt.basis-app.de}
packages=$(node -p 'JSON.parse(require("fs").readFileSync("apps.json", "utf8")).flatMap((app) => app.packages).join(" ")')
for system in debian:13 ubuntu:24.04; do
  echo "== $system, $(dpkg --print-architecture)"
  docker run --rm -e DEBIAN_FRONTEND=noninteractive "mirror.gcr.io/library/$system" sh -ec "
    apt-get -qq update && apt-get -qq install -y curl gpg ca-certificates >/dev/null 2>&1
    curl -fsSLo /etc/apt/sources.list.d/basis-app.sources $address/basis-app.sources
    sed -n 's/^ \.*//p' /etc/apt/sources.list.d/basis-app.sources | gpg --show-keys --fingerprint 2>/dev/null
    apt-get -o APT::Update::Error-Mode=any update
    apt-get install -y $packages >/tmp/log 2>&1 || { tail -n 40 /tmp/log; exit 1; }
    dpkg-query -W -f '\${Package} \${Version} \${Status}\n' $packages
    apt-cache policy $packages"
done
