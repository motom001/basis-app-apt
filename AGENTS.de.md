# Arbeitsregeln für basis-app-apt

[English](AGENTS.md) · **Deutsch**

Hier gelten die [Regeln der Familie](https://github.com/motom001/basis-app/blob/main/AGENTS.de.md): Sprache, Commits und Pull Requests, persönliche Daten, CI. Diese Datei ergänzt nur, was hier besonders ist.

- **Was es ist:** die eine Adresse, die man für alle Apps der Familie in `apt` einträgt. Hier liegen die unterschriebenen Listen, nie die Pakete: Die bleiben am Release ihrer App.
- **Was hier unterschrieben wird, kommt auf fremde Rechner,** und Pakete werden dort als root installiert. Der geheime Schlüssel bleibt in der Umgebung `signing` und wird nie ausgegeben, kopiert oder an ein anderes Repository gegeben. Nur `publish.yml` auf `main` benutzt ihn.
- **Adresse, Namen der Suiten und Schlüssel bleiben.** Sie stehen in Dateien auf Rechnern, an die wir nicht herankommen.
- **Nur öffentliche Repositories von `motom001`** kommen in `apps.json`. Kein privates nennen und nichts daraus.
- **Personas** sind die von [Basis-App](https://github.com/motom001/basis-app/blob/main/docs/personas.de.md): Sam installiert die Apps zu Hause, Dana veröffentlicht das Paket einer App, Mo betreut dieses Repository.
- **Issues** liegen in basis-app.
- **Keine eigene Version:** Von hier wird nichts veröffentlicht, was eine bräuchte.
- **Der Zeitplan darf nicht einschlafen.** GitHub schaltet den stündlichen Lauf eines öffentlichen Repositories nach 60 Tagen ohne Commit ab. Die Pull Requests von Dependabot werden gemergt, das hält ihn wach.
- **Vor einem Pull Request prüfen:** `npm run check`, und `npm run try`, wenn sich `lib/` geändert hat.
