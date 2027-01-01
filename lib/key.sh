#!/usr/bin/env bash
# Makes the key that signs the archive: the public half into key.asc of this repository, the secret half into
# the file you name, which must lie outside of it. What to do with it: docs/key.md.
#
#   bash lib/key.sh <file for the secret key>
set -euo pipefail
secret=${1:?Name a file for the secret key}
here=$(cd "$(dirname "$0")/.." && pwd)
[ ! -e "$secret" ] || { echo "$secret exists already" >&2; exit 1; }
case "$(cd "$(dirname "$secret")" && pwd)/" in "$here"/*) echo "$secret lies inside this repository" >&2; exit 1 ;; esac
home=$(mktemp -d)
trap 'gpgconf --homedir "$home" --kill all; rm -rf "$home"' EXIT
gpg=(gpg --batch --quiet --homedir "$home")
"${gpg[@]}" --passphrase '' --quick-gen-key "basis-app apt archive" ed25519 sign never
(umask 077 && "${gpg[@]}" --armor --export-secret-keys > "$secret")
"${gpg[@]}" --armor --export > "$here/key.asc"
"${gpg[@]}" --fingerprint
echo "Public key: key.asc. Secret key: $secret"
