#!/usr/bin/env bash
# Tries a .sources file with the apt of this system, in folders of its own, so the system stays as it is:
# reads the lists, then downloads each package for its architecture. apt checks signature and check sums.
#
#   lib/apt.sh <file.sources> <package> …
set -euo pipefail
source=$(realpath "$1")
shift
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
mkdir -p "$work"/{state/lists/partial,cache/archives/partial,parts,files}
touch "$work/status"
cp "$source" "$work/parts/basis-app.sources"
options=(
  -o "Dir::State=$work/state" -o "Dir::State::status=$work/status" -o "Dir::Cache=$work/cache"
  -o Dir::Etc::sourcelist=/dev/null -o "Dir::Etc::sourceparts=$work/parts"
  -o APT::Sandbox::User=root -o Acquire::http::Proxy::127.0.0.1=DIRECT
  -o APT::Update::Error-Mode=any
  -o APT::Architectures::=amd64 -o APT::Architectures::=arm64
)
[ -z "${SSL_CERT_FILE:-}" ] || options+=(-o "Acquire::https::CaInfo=$SSL_CERT_FILE")
apt-get "${options[@]}" update
for package in "$@"; do
  for architecture in amd64 arm64; do
    (cd "$work/files" && apt-get "${options[@]}" download "$package:$architecture")
  done
done
ls -l "$work/files"
