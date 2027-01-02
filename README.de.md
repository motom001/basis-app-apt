# basis-app-apt

[English](README.md) · **Deutsch**

[![Lizenz](https://img.shields.io/badge/Lizenz-Apache--2.0-blue)](LICENSE)
[![Projekt unterstützen](https://img.shields.io/badge/Unterst%C3%BCtzen-GitHub_Sponsors-ea4aaa?logo=githubsponsors&logoColor=white)](https://github.com/sponsors/motom001)

Eine Adresse für `apt`, die die Apps der [Basis-App](https://github.com/motom001/basis-app)-Familie als Debian-Pakete bringt.

Was es gibt, und die Befehle für jede App: **[apt.basis-app.de](https://apt.basis-app.de/)**. Hier ist der technische Teil.

## Benutzen

Auf Debian 13, Ubuntu 24.04 oder neuer, mit amd64 oder arm64:

```sh
sudo curl -fsSLo /etc/apt/sources.list.d/basis-app.sources https://apt.basis-app.de/basis-app.sources
sudo apt update
sudo apt install ablago
```

Was es gibt, wie du neue Versionen früher bekommst und wie du die Adresse wieder entfernst: [apt.basis-app.de](https://apt.basis-app.de/).

![Die Seite: die Häuser der Apps, darunter was man mit der gewählten App tun kann, und die Befehle](docs/screenshots/page-de.png)

## Der Fingerabdruck

Mit diesem Schlüssel sind die Listen unterschrieben. Vergleiche ihn vor dem ersten `apt update` mit dem, was dein Gerät zeigt, und mit [der Seite](https://apt.basis-app.de/#key): Zwei Stellen lassen sich schwerer fälschen als eine.

```text
D742 3B0D BA9D 9B68 0D2C  EF23 9959 0DC1 5A06 CC62
```

```sh
sed -n 's/^ \.*//p' /etc/apt/sources.list.d/basis-app.sources | gpg --show-keys --fingerprint
```

## Wie es funktioniert

**Die Pakete bleiben am Release ihrer App auf GitHub. Hier liegen nur die unterschriebenen Listen.** So liegt kein Paket doppelt, und das Archiv kann viele Apps aufnehmen, ohne an die Größengrenze von GitHub Pages zu stoßen.

1. Jede Stunde sieht ein Workflow die Releases der Apps aus `apps.json` durch und liest die Debian-Pakete, die er noch nicht kennt.
2. Er schreibt die Listen für zwei Suiten, unterschreibt sie und veröffentlicht sie mit der Seite:
   - `latest`: das Release, das auf GitHub als „Latest“ markiert ist, und bis zu zwei davor
   - `next`: die drei neuesten Releases, auch Vorabversionen
3. Die Quelle, die man einträgt, nennt `mirrors.txt`. Darin steht für `apt`: die Listen von `apt.basis-app.de` (GitHub Pages), die Pakete vom Release ihrer App ([apt-transport-mirror](https://manpages.debian.org/trixie/apt/apt-transport-mirror.1.de.html), ein Teil von `apt`).

Lässt sich eine App nicht lesen, schlägt der Lauf fehl, und das Veröffentlichte bleibt. Eine App kann nur die Paketnamen bringen, die in `apps.json` bei ihr stehen.

## Was liegt wo

| Ort         | Inhalt                                                                                                         |
| ----------- | -------------------------------------------------------------------------------------------------------------- |
| `apps.json` | Die Apps: Repository, Paketnamen, Anleitung ([eine aufnehmen](docs/add-an-app.de.md))                          |
| `key.asc`   | Der öffentliche Schlüssel; der geheime liegt nur in den Einstellungen auf GitHub ([Schlüssel](docs/key.de.md)) |
| `lib/`      | Was die Releases liest und die Listen schreibt                                                                 |
| `site/`     | Die Seite für Menschen, deutsch und englisch                                                                   |

`npm run check` führt die Tests aus, `npm run try` baut das Archiv aus den echten Releases und lässt das `apt` von Debian und Ubuntu daraus lesen. Nach jeder Veröffentlichung trägt `lib/outside.sh` die Adresse auf einem frischen Debian und Ubuntu ein und installiert jede App.

## Regeln

Wie wir arbeiten: [AGENTS.de.md](AGENTS.de.md). Eine Sicherheitslücke melden: [SECURITY.de.md](SECURITY.de.md).

## Lizenz

Skripte und Texte dieses Repositories stehen unter [Apache-2.0](LICENSE). Jedes Paket steht unter der Lizenz seiner App.
