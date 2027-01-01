# Der Schlüssel

[English](key.md) · **Deutsch**

Für Mo. Der Schlüssel unterschreibt die Listen, und `apt` nimmt nichts an, was nicht dazu passt. Wer die geheime Hälfte hat, kann Programme auf die Rechner aller bringen, die das Archiv eingetragen haben.

## Einrichten

1. Erzeugen: `bash lib/key.sh ~/basis-app-apt-secret.asc`. Dafür braucht es `gpg`. Die öffentliche Hälfte steht danach in `key.asc` und kommt mit einem Pull Request ins Repository.
2. Settings → Environments → New environment → `signing`; unter „Deployment branches and tags“ nur `main` erlauben.
3. Dort das Secret `APT_SIGNING_KEY` mit dem Inhalt der Datei anlegen. Auf der Kommandozeile:

   ```sh
   gh secret set APT_SIGNING_KEY --repo motom001/basis-app-apt --env signing < ~/basis-app-apt-secret.asc
   ```

4. Die Datei in einem Passwortmanager aufbewahren und von der Platte löschen. GitHub zeigt ein Secret nie wieder an.

## Wenn er verloren ist oder jemand anderes ihn hat

Der Schlüssel steckt bei allen in der Datei `basis-app.sources`, ein neuer kommt also erst an, wenn sie die Datei neu holen. Den neuen Schlüssel wie oben erzeugen und auf der Seite, in den Release-Texten der Apps und in ihren Anleitungen sagen, dass der erste Befehl noch einmal nötig ist. Bis dahin meldet `apt update` eine falsche Unterschrift und installiert nichts von hier; installierte Apps laufen weiter.
