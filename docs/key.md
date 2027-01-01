# The key

**English** · [Deutsch](key.de.md)

For Mo. The key signs the lists, and `apt` takes nothing that does not fit. Whoever has the secret half can bring programs onto the computers of everybody who added the archive.

## Set it up

1. Make it: `bash lib/key.sh ~/basis-app-apt-secret.asc`. It needs `gpg`. The public half is then in `key.asc` and comes into the repository with a pull request.
2. Settings → Environments → New environment → `signing`; under "Deployment branches and tags" allow only `main`.
3. There, add the secret `APT_SIGNING_KEY` with the content of the file. With the command line:

   ```sh
   gh secret set APT_SIGNING_KEY --repo motom001/basis-app-apt --env signing < ~/basis-app-apt-secret.asc
   ```

4. Keep the file in a password manager and delete it from the disk. GitHub never shows a secret again.

## When it is lost or somebody else has it

People have the key in their file `basis-app.sources`, so a new one only reaches them when they fetch that file again. Make the new key as above, and say on the page, in the release notes of the apps and in their manuals that the first command has to be run again. Until then `apt update` reports a wrong signature and installs nothing from here; installed apps keep running.
