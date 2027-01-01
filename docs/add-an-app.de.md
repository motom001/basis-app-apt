# Eine App aufnehmen

[English](add-an-app.md) · **Deutsch**

Für Dana, deren App ein Debian-Paket hat.

## Was die App tut

- Ihr Release auf GitHub trägt die Pakete als Dateien: eines für amd64, eines für arm64, oder eines für `all`. Der Dateiname endet auf `.deb` und enthält die Version.
- Die Version des Pakets ist die des Releases. Eine Vorabversion hat ein `~`, etwa `1.2.0~rc1`, damit `apt` sie vor `1.2.0` einordnet.
- Das Release, das sich bewährt hat, ist als „Latest“ markiert; `latest` im Archiv folgt ihm. Eine Vorabversion ist als solche markiert.
- Die Dateien eines Releases ändern sich danach nie. Sonst passen ihre Prüfsummen nicht mehr, und `apt` lehnt sie bis zum nächsten Lauf ab.

Einen Schlüssel oder ein Token für das Archiv braucht die App nicht.

## Was hier dazukommt

Ein Eintrag in `apps.json`:

```json
{
  "name": "Ablago",
  "repository": "motom001/dms",
  "packages": ["ablago"],
  "what": { "de": "Dokumentenablage", "en": "Document filing" },
  "manual": { "de": "https://…", "en": "https://…" }
}
```

`packages` sind alle Paketnamen, die die App bringen darf, zuerst der, den man installiert. Das Haus der App findet die Seite über `repository` in `site/houses.mjs`; eine App, die dort keines hat, bekommt ein schlichtes.

`npm run try` zeigt dann, ob `apt` das neue Paket annimmt. Nach dem Merge ist es in wenigen Minuten im Archiv, spätere Versionen innerhalb einer Stunde.
