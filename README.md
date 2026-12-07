# Germle – Das tägliche Mikroben-Labor 🧫

**Zweisprachig DE/EN.** Der Knopf `DE/EN` oben rechts schaltet die komplette Oberfläche *und* die Inhalte um: alle 323 Steckbriefe mit Trivialnamen und Fakten, die Fachbegriffe (Gilden, Nährböden, Lebensräume, Formen, Seltenheiten), 57 Errungenschaften und das Lexikon. Lateinische Namen bleiben wie sie sind. Beim ersten Besuch entscheidet die Browsersprache, danach die Wahl (`localStorage`). Der Spielstand ist sprachunabhängig – Gilden-Sets werden intern immer unter dem deutschen Schlüssel geführt.

Ein webbasiertes Tagesspiel für **playle.io** (`germle.playle.io`). Jeden Tag liegen 3 unbekannte Proben in der Petrischale – Bakterien, Archaeen, Pilze und Viren. Bestimme sie, bevor die Kolonie die Schale sprengt. Ziel: **den Kartenatlas komplett füllen** – und jede Karte in allen sechs Ausführungen.

## Spielen

Kein Build, keine Abhängigkeiten: `index.html` im Browser öffnen oder lokal ausliefern:

```bash
python -m http.server 5333
```

Dann <http://localhost:5333> öffnen. Mit `?dev=1` erscheinen Testknöpfe (neuer Tag, Gratisprobe, Reset) und `window.germle` in der Konsole.

Nach Änderungen die Versionsnummer `?v=` in `index.html` erhöhen, damit Browser und GitHub Pages keine alten Dateien mischen.

## Coreloop

1. **3 Proben pro Tag**, Reset um Mitternacht (lokale Zeit).
2. Pro Probe **7 Integritätspunkte**. Jede falsche Bestimmung und jeder Nährboden-Test kostet einen.
3. **Bestimmen:** 7 Spalten Feedback – Typ, Gilde, Nährboden, O₂, Temperatur, Habitat, Form (🟩 Treffer, 🟨 gleiche Gruppe / Nachbarstufe, ⬛ falsch).
4. **Nährboden-Test:** Plättchen (Nitrat, Eisen(II), Sulfat, Methan, Licht, Holz, Wirt: Bakterium …) zeigt starkes, schwaches oder kein Wachstum.
5. **Tipps:** Der erste ist gratis, jede weitere Aktion deckt einen weiteren auf – bis zu 12. Die Kategorie ist jedes Mal zufällig (Typ, Gilde, Gildengruppe, Nährboden, Nährbodengruppe, Lebensraum, Fundort, Sauerstoff, Temperatur, Form, Seltenheit, Anfangsbuchstabe) und pro Probe fest gemischt. Ein Klick auf einen Tipp öffnet das **Lexikon**, bereits danach gefiltert – damit wird Nachschlagen zum eigentlichen Spielzug. Die Koloniefarbe ist reine Deko und verrät nichts.
6. Integrität 0 → **☣ BIOHAZARD ALARM** (Sirene, Blinken, Vibration) – Game Over für diese Probe, die Mikrobe entkommt.

## Dopaminzyklus

- **Variable Belohnung:** Ziehung gewichtet nach Seltenheit (Häufig → Legendär), legendäre Funde mit Gold-Glow und Extra-Konfetti.
- **Gratisprobe:** Gratis-Meter füllt sich mit jeder Entdeckung (5 = 1 Gratisprobe), dazu alle 3 Tage Streak eine. Max. 3 lagerbar.
- **Fortschritt:** XP, 12 Laborlevel (Praktikant:in → Nobelpreisträger:in), Gilden- und Gruppen-Sets mit Bonus-XP, Atlas-Prozent, 61 Errungenschaften, sechs Kartenausführungen von Normal bis Ghost Rare (variable Belohnung zusätzlich zur Seltenheit).
- **Verknappung & Rückkehr:** Countdown bis Mitternacht, Streak 🔥, „fast voll“-Blinken am Gratis-Meter.
- **Teilen:** Wordle-artiges Emoji-Ergebnis in die Zwischenablage.
- **Geheimnis:** Im Labor ist ein geheimer Knopf versteckt, der einmal pro Tag eine zusätzliche Probe freischaltet und sofort startet. Zwei geheime Errungenschaften hängen daran. <details><summary>Spoiler: wo?</summary>Der kleine Punkt am Ende der Fußzeile – er wird beim Darüberfahren sichtbar. Alternativ irgendwo `agar` tippen.</details>

## Lexikon, Karten & Errungenschaften

- **📚 Lexikon der Keime – fest im Labor.** Kein Popup mehr: Das Lexikon steht direkt unter der Petrischale und ist das zentrale Werkzeug beim Bestimmen. Jeder der 323 Steckbriefe hat
  - **🔬 Bestimmen** – reicht die Art direkt als Rate ein. Zweistufig (erster Klick „Sicher? −1 Integrität“, zweiter Klick schickt ab), weil ein Fehlklick Integrität kostet.
  - **📋 Namen kopieren** – neben jedem lateinischen Namen.
  - **🃏 Karte** – öffnet die Kartenlupe, sobald die Art entdeckt ist.
  - **„passt zu x/y Tipps“** – wie viele der aufgedeckten Tipps auf die Art zutreffen; Volltreffer leuchten grün.
  - Eine Statuszeile im Kopf zeigt Integrität und das Farbergebnis der letzten Bestimmung, damit man im Lexikon bleiben kann.
  - **19 Sortierungen:** passt zu den Tipps, A–Z / Z–A lateinisch, A–Z Trivialname, Reich, Gildengruppe, Gilde, Nährbodengruppe, Nährboden, Lebensraumtyp, Fundort, Sauerstoffbedarf, Temperatur (kalt → heiß), Form, Seltenheit auf- und absteigend, entdeckte zuerst, fehlende zuerst, meiste Karten zuerst.
  - Volltextsuche, 10 Filter, jeder auch **ausschließend** („nicht Pilze“, rot markiert); ein Minus in der Suche schließt Wörter aus (`sediment -virus`). Ein Klick auf einen Tipp filtert das Lexikon und springt hin.
- **🃏 Holo-Karten wie in Shroomle.** Karten-Engine aus Shroomle/Cardle übernommen: Rahmen nach Seltenheit (Legendär mit drehendem Diamant-Rahmen), Federneigung mit Glanzlicht, Glitzer-Textur, Rückseite mit Germle-Logo, Mikroskop-Bild der Art. Jede Bestimmung würfelt eine **Ausführung**: Normal, Reverse Holo (1 von 20), Color Rare (1 von 40), Holo (1 von 80), Secret Rare (1 von 300), Ghost Rare (1 von 1000) – ein **Volltreffer verfünffacht die Chance**, besondere Ausführungen geben Bonus-XP. Neue Arten und neue Ausführungen werden mit einer **Kartenzeremonie** enthüllt (Strahlen, Karte dreht sich aus der Rückseite, Holo-Klang). Der **Kartenatlas** (früher Codex) ordnet alle Karten nach Gildengruppe, Kartengröße = Seltenheit; Drüberfahren vergrößert und lässt schimmern, die **Kartenlupe** zeigt alle sechs Ausführungen mit Anzahl oder Schloss.
- **🏅 61 Errungenschaften** in vier Stufen (Bronze, Silber, Gold, Platin) mit Fortschrittsbalken: Reiche komplettieren, Stoffkreisläufe schließen, Seltenheiten jagen, Holo- und Ghost-Rare-Karten ziehen, Volltreffer, Biohazards überstehen, Streaks und Laborlevel. Freischaltungen erscheinen als Toast und werden mit Datum gespeichert; ältere Spielstände werden beim Laden nachgerechnet (schon entdeckte Arten bekommen ihre Normal-Karte).

## Aufbau

| Datei | Inhalt |
| --- | --- |
| `js/i18n.js` | Alle Oberflächentexte DE/EN (`T('key')`) und das Fachwörterbuch (`V('Begriff')`) |
| `js/data-en.js` | Englische Trivialnamen und Fakten, nach lateinischem Namen verschlüsselt |
| `js/data.js` | Mikroben-Datenbank, Gilden, Nährböden, Habitate, Formen, Seltenheiten. Deutsche Begriffe sind die Schlüssel (`deGuild`, `deHabitat` …), die angezeigten Felder sind Getter, die der aktiven Sprache folgen |
| `js/achievements.js` | Errungenschaften: Bedingungen als `p(S)`-Funktionen, Stufen, Fortschritt |
| `js/book.js` | Lexikon im Labor: Filter, Suche, 19 Sortierungen, Tipp-Passung, Bestimmen, Namen kopieren |
| `js/karte.js`, `css/karte.css` | Mikrobenkarten aus der Shroomle-/Cardle-Engine: Ausführungen, Holo-Schichten, Federneigung, Zeremonie, Tooltip |
| `js/game.js` | Spiellogik ohne DOM: Tag, Proben, Vergleich, XP, Streak, Gratisproben, Teilen. Alle Balancing-Werte in `CFG` |
| `js/dish.js` | Petrischale (Canvas: Kolonien, Testplättchen, Risse, Ausbruch) und Mikroskop-Ansicht |
| `js/audio.js` | Synthetisierte Töne und Biohazard-Sirene (WebAudio) |
| `js/ui.js` | Oberfläche, Kartenatlas, Kartenlupe, Modale, Konfetti |
| `DESIGN.md` | 5 Spielkonzepte mit Coreloop und Dopaminzyklus |

Spielstand liegt in `localStorage` (`germle_v1`).

## Datenbank erweitern

Neue Zeile im Array `RAW` in `js/data.js` – und denselben lateinischen Namen als Schlüssel in `js/data-en.js` (`"Name": ["common name", "fact."]`):

```js
['Lateinischer Name', 'Deutscher Name', 'B', 'Gilde', 'Nährboden', 'aerob', 'mesophil', 'Boden', 'Stäbchen', 3, 'Fakt.'],
```

Typ `B`/`A`/`P`/`V`. Gilde, Nährboden, Habitat und Form müssen in den Tabellen oben in der Datei stehen – unbekannte Werte meldet die Konsole beim Laden.
Neue Begriffe gehören zusätzlich ins Wörterbuch `VOC` in `js/i18n.js`, sonst erscheinen sie auf Englisch unübersetzt.
