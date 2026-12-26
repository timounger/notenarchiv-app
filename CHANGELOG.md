# Änderungen

Jede Version des Notenarchivs mit dem, was neu ist. Vereine tragen die
Version in ihren Workflow-Dateien ein (siehe
[docs/neuer-verein.md](docs/neuer-verein.md)).

**Datenbankregeln:** Steht bei einer Version "Regeln neu veröffentlichen",
muss jeder Verein beim Wechsel auf diese Version `website/database.rules.json`
dieser Version in seiner Firebase-Konsole (Realtime Database -> Regeln)
einfügen und veröffentlichen - am besten **vor** dem Update der Seite.

Versionsnummern: `Haupt.Neben.Fehler` - `1.2.3`

- **Haupt** (2.0.0): Der Verein muss beim Wechsel etwas tun, das über
  "Regeln neu veröffentlichen" hinausgeht (z. B. `config.json` ergänzen).
- **Neben** (1.1.0): neue Funktionen.
- **Fehler** (1.0.1): nur Korrekturen.

## 1.1.1

Regeln bleiben unverändert.

- Sicherheitsupdates der verwendeten Pakete (unter anderem Next.js 16.4.5 und
  Firebase 12.19.0)
- Die Seiten der Vereine werden mit Node.js 24 gebaut (bisher 20)
- Der Code steht jetzt unter der MIT-Lizenz

## 1.1.0

Regeln bleiben unverändert.

- Play: Das erste Video nach dem Öffnen lädt nicht mehr endlos. Vor der
  ersten Berührung startet es stumm, die erste Berührung schaltet den Ton ein
- Play: Beim schnellen Durchscrollen geht der Ton nicht mehr ständig aus -
  ein Video, das noch lädt, schaltet den Feed nicht mehr stumm
- Play: Der Hinweis **🔊 Tippen für Ton** ist größer und deutlicher sichtbar
- Posteingang: **⭐ Bewertungen** nennt zu den Likes und Bewertungen eines
  Tages auch, von wie vielen Personen sie stammen - weiter ohne Namen
- Posteingang: Die Chats sind nach der neuesten Nachricht sortiert, der
  zuletzt aktive steht oben
- Posteingang: Ein geöffneter Chat zeigt gleich die neueste Nachricht unten
- Posteingang: Die Zurück-Taste im Chat führt zur Chat-Übersicht statt
  zurück zu Play

## 1.0.1

Regeln bleiben unverändert.

- Posteingang anonymer: Likes und Bewertungen erscheinen nicht mehr einzeln
  mit Namen, sondern einmal am Tag als Anzahl in der neuen Gruppe
  **⭐ Bewertungen** (Tage ohne Likes und Bewertungen ohne Nachricht)
- Posteingang: neue Gruppe **🎵 Neue Musikstücke** listet einmal am Tag
  jedes neu hinzugekommene Stück
- **📣 News vom Archiv** bleibt der Chat, in dem nur Verwalter schreiben;
  darunter stehen weiter die Kommentare der anderen

## 1.0.0

Erste Version als eigenständige App für beliebige Vereine.

**Regeln neu veröffentlichen.**

- Play: Swipen durch die Stücke mit YouTube-Ausschnitten, Feeds Neu / Für
  dich / Trend, Sterne, Likes, Kommentare, Gemerkt, Teilen, Melden
- Play: Suche mit Vorschaubildern, Auswahl mehrerer Sparten (gespeichert)
- Archiv: Liste mit Suche, Filtern und Sortierung
- **＋** Neues Stück: jeder Musiker kann Stücke anlegen
- Posteingang: News-Chat der Verwaltung, Likes, Bewertungen, Kommentare und
  neue Stücke der anderen; roter Punkt am Logo bei Neuem
- Profil: Name, Profilbild (nur auf dem Gerät), eigene Zahlen, Anzeige- und
  Wiedergabe-Einstellungen, Auswertung
- Verwaltung (Passwort im Profil): Stücke ändern und löschen, Video mit
  Startpunkt wählen, Meldungen erledigen, News schreiben
- Nächtlicher Job für Länge und Höhepunkt neuer Videos
- Wartungsmodus
- Vereinsordner `verein/` mit `config.json` und `logo.png`; Symbole entstehen
  aus dem Logo
