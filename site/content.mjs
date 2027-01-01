/** What the page says, in German and English. The apps stand in apps.json, their versions come from the lists. */
export const repository = "https://github.com/motom001/basis-app-apt";
export const support = "https://github.com/sponsors/motom001";

export const texts = {
  de: {
    title: "Debian-Pakete der Basis-App-Familie",
    description:
      "Eine Adresse für apt, und alle Apps der Basis-App-Familie lassen sich installieren und aktualisieren.",
    skip: "Zum Inhalt",
    part: "apt",
    otherLanguage: "English",
    source: "Quellcode",
    heading: "Einmal eintragen, alle Apps mit apt",
    lead: "Trage diese eine Adresse ein. Danach installierst du die Apps der Basis-App-Familie wie jedes andere Programm, und neue Versionen kommen mit „apt upgrade“.",
    addHeading: "1. Adresse eintragen",
    installHeading: "2. App installieren",
    installText: "Hier zum Beispiel Ablago:",
    appsHeading: "Die Apps",
    latest: (version) => `Version ${version}`,
    next: (version) => `Neueste Version ${version}`,
    install: "Installieren mit",
    more: "Anleitung",
    needsHeading: "Was du brauchst",
    needs: [
      "Debian 13, Ubuntu 24.04 oder neuer, auch Raspberry Pi OS auf dieser Grundlage.",
      "Ein Gerät mit 64 Bit: Intel oder AMD (amd64) oder ARM (arm64).",
      "Internetzugang zu dieser Adresse und zu GitHub. Von hier kommen die Listen, von GitHub die Pakete.",
    ],
    nextHeading: "Neue Versionen früher bekommen",
    nextText:
      "Die Adresse oben bringt Versionen, die sich bewährt haben. Mit dieser bekommst du jede neue sofort, auch Vorabversionen. Sie ersetzt die erste:",
    removeHeading: "Wieder entfernen",
    removeText: "Installierte Apps bleiben, bekommen aber keine neuen Versionen mehr.",
    keyHeading: "Der Schlüssel",
    keyText:
      "Die Listen sind unterschrieben, und apt nimmt nur an, was dazu passt. Der Schlüssel steckt schon in der Datei, die du einträgst. Sein Fingerabdruck:",
    family: "Zur Basis-App-Familie",
    licence: "Lizenz: Apache-2.0",
    support: "Projekt unterstützen",
  },
  en: {
    title: "Debian packages of the basis-app family",
    description:
      "One address for apt, and every app of the basis-app family can be installed and updated.",
    skip: "Skip to content",
    part: "apt",
    otherLanguage: "Deutsch",
    source: "Source",
    heading: "Add once, have every app with apt",
    lead: "Add this one address. After that you install the apps of the basis-app family like any other program, and new versions come with “apt upgrade”.",
    addHeading: "1. Add the address",
    installHeading: "2. Install an app",
    installText: "Ablago, for example:",
    appsHeading: "The apps",
    latest: (version) => `Version ${version}`,
    next: (version) => `Newest version ${version}`,
    install: "Install with",
    more: "Manual",
    needsHeading: "What you need",
    needs: [
      "Debian 13, Ubuntu 24.04 or newer, and Raspberry Pi OS built on them.",
      "A 64-bit device: Intel or AMD (amd64), or ARM (arm64).",
      "Internet access to this address and to GitHub. The lists come from here, the packages from GitHub.",
    ],
    nextHeading: "Get new versions earlier",
    nextText:
      "The address above brings versions that have proven themselves. With this one you get every new version at once, prereleases too. It replaces the first:",
    removeHeading: "Remove it again",
    removeText: "Installed apps stay, but get no new versions any more.",
    keyHeading: "The key",
    keyText:
      "The lists are signed, and apt only takes what fits. The key is already in the file you add. Its fingerprint:",
    family: "The basis-app family",
    licence: "Licence: Apache-2.0",
    support: "Support the project",
  },
};
