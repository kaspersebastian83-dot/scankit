# ScanKit (Spektron)

**Der 3D-Scan des Schadenorts.** ScanKit zeigt die 3D-Scans eines Projekts im Browser: drehen, hineinzoomen, Abstände messen und
einen Blick als Foto für den Bericht speichern. Gedacht für den Polycam-Export „GLTF“ (`.glb` oder `.gltf`), geht aber mit jedem
glTF-2.0-Modell. Läuft im Browser (Edge/Chrome am PC oder Laptop), eine einzige Datei, ohne Server, ohne Internet, ohne Polycam-Konto.
Büro-Werkzeug wie RundgangKit und GlasKit: SPEKTRON-LOOK, keine Leiste.

![Vorschau](docs/vorschau.png)

Adresse: `https://kaspersebastian83-dot.github.io/scankit/` (GitHub Pages muss für dieses Repo eingeschaltet sein).
Aus der Projektzentrale: `#projekt=<Ordnername>` – der Archivordner kommt wie bei den anderen Apps aus dem Browser-Speicher
`mosaik-suite` (Schlüssel `archiv`, nur gelesen).

Entwurf und Entscheidungen: Claude-Doc „ScanKit – Entwurf für die erste Fassung“ (07.12.2026, S1–S9). Basti am 07.12.2026:
„Okay, build it in the first version, please.“ – gebaut nach den Empfehlungen S1–S6.

## 0.4.1 (27.12.2026) – Durchsicht: nichts geht mehr verloren beim Neu-Einlesen

- Wer etwas umbenannte oder maß und gleich danach „Neu einlesen“ klickte oder ein anderes Projekt öffnete, verlor diese letzte
  Änderung. Jetzt wird sie vorher fertig gespeichert.
- Doppelklick auf „Neu einlesen“ zeigte alle Scans doppelt in der Liste.
- Wer ein zweites Projekt öffnete, während das erste noch geladen wurde, konnte Scans aus beiden in einer Liste haben.

## 0.4.0 (07.12.2026) – echte Fotos der Aufnahme im Rundgang

Basti hat die Rohdaten seiner Polycam-Aufnahme als ZIP hochgeladen und gesagt „ok, dann bitte baue das tool“. Gebaut: echte Fotos
im Rundgang (Punkt 1) und die Farbpunkt-Ebene (Punkt 2). Flächen je Raum, Kanten, offene Türen erst nach seinem OK.

- **Rohdaten-ZIP neben den Scan legen:** liegt im Ordner „Scans“ eine ZIP mit demselben Namen wie das Modell
  (z. B. `Erdgeschoss.glb` und `Erdgeschoss.zip`), liest ScanKit daraus die Fotos der Aufnahme. Bei „Scan-Datei öffnen“ beide Dateien
  zusammen auswählen. Gelesen werden `keyframes/cameras`, `images`, `depth`, `confidence` – der Ordner `location` (Ort) wird nicht
  angefasst. Alles bleibt im Browser.
- **Automatisch eingepasst:** Polycam legt Rohdaten und Grundriss-Modell nicht deckungsgleich ab (gedreht und verschoben). ScanKit
  vergleicht die Wandpunkte aus den Tiefenbildern mit den Wänden des Modells und dreht/verschiebt die Aufnahme passend. In der
  Seitenleiste steht, wie viel der Wandpunkte auf einer Wand liegen (unter 35 % kommt eine Warnung).
- **Foto-Ansicht:** im Raum „📷 Foto von hier“ zeigt die Aufnahme, die dem Standpunkt am nächsten ist und in dieselbe Richtung schaut.
  Die Kamera steht dann genau dort, wo das Handy war; das Foto liegt über dem Modell. Leiste unten: Schieber über alle Aufnahmen,
  ◀ ▶, Abspielen, „Mischen“ (Foto halb durchsichtig über dem Modell), „Foto speichern“ (das echte Foto, Name mit Raum und
  Aufnahme-Nummer). Esc oder ✕ zurück. Im Grundriss oben links ist der Aufnahmeweg orange gestrichelt.
- **Farbpunkte (Haken, aus):** aus den Tiefenbildern und Fotos ein Punktbild in echten Farben über dem Modell. Rechnet ein paar
  Sekunden; braucht viel Speicher.
- Test mit erfundenen Daten (`tests/testrohdaten.cjs`: L-förmiger Grundriss, 36 Aufnahmen, bekannte Drehung und Verschiebung).
  Echte Scans und Rohdaten kommen nie ins Repo.

## 0.3.0 (07.12.2026) – besserer Rundgang im Raum

Basti hat die Polycam-Bezahlansicht „Walkthrough“ gezeigt und mehr Sicht und Übersicht im Rundgang gewünscht. Vorschläge R1–R9,
Basti: „ja bitte“ (alles wie empfohlen, R8 Meter-Raster nicht).

- **Helles, gleichmäßiges Licht:** viel Umgebungslicht und zwei schräge Lichter – keine schwarzen Wände mehr, Wände je nach Richtung
  leicht verschieden hell. Im Raum ist der Hintergrund hell statt dunkelblau.
- **Wandfarben:** Polycam färbt Wände und Decken mit den Farben aus der Aufnahme, dunkle Ecken werden dabei fast schwarz. Neu sind
  Wände und Decken hell und neutral; der Haken „Wandfarben aus dem Scan“ holt die Aufnahme-Farben zurück (wichtig z. B. bei Ruß).
- **Weitwinkel im Raum:** 75° statt 50° Sichtfeld, in der Übersicht wie bisher.
- **Standpunkt:** knapp hinter einer Tür mit Blick in den Raum. Ist der Raum von dort aus zu flach (Tür mitten an der langen Seite)
  oder gibt es keine Tür, steht die Kamera in der Ecke mit der längsten freien Sicht zur gegenüberliegenden Ecke. Nie dort, wo
  etwas über dem Kopf ist (Schrank).
- **Grundriss oben links** (im Raum und im Rundflug): Böden und Wände von oben, der aktuelle Raum blau, Standort mit Blickrichtung
  als Kegel. Klick auf einen Raum geht dorthin.
- **Gehen im Raum:** Kreis unter dem Mauszeiger zeigt, wohin ein Klick geht. Klick auf den Boden → dorthin; auf Wand oder Möbel →
  bis kurz davor. Mausrad und Pfeiltasten (oder W/S) gehen vor und zurück, links/rechts (A/D) drehen; nie durch eine Wand.
- **Leiste unten wie bei Polycam:** „← Übersicht“, Raumname mit „n von N“, Schieber über alle Räume, ◀ ▶, „▶ Rundflug“ / „❚❚ Pause“.
  Pause bleibt im Raum, Weiter fliegt vom aktuellen Raum aus weiter. Im Raum schwenkt der Rundflug langsam nach links und rechts (14 s).
- **Möbel ausblenden:** Haken „Möbel und Geräte zeigen“ (Polycam-Gruppe „Objects“).
- **Namensschilder ohne Überlappung:** große Räume zuerst; ein Schild, das ein anderes verdecken würde, rückt mit Strich nach oben
  oder unten oder entfällt (der Raum steht weiter in der Liste).
- Das Beispiel ist jetzt wie ein Polycam-Grundriss-Export aufgebaut (Wände, Böden, Decken, Türen, Möbel), damit alles ohne eigenen
  Scan ausprobiert werden kann.
- Nicht möglich: Polycams „Frame 914 of 1287“ ist der Aufnahmeweg des Handys – der steckt nicht im GLTF-Export.

## 0.2.0 (07.12.2026) – Decke-Knopf, Räume und Rundflug

Basti: „like a button to cut off the ceiling of the plan, and also to be able to get a kind of fly-through tour through each room“.

- **Knopf „Decke ab“** unten in der Leiste: schaltet die Decke mit einem Klick ab und wieder an. Er nimmt die zuletzt benutzte
  Schnitthöhe (sonst 1,5 m oder 60 % der Modellhöhe). Der Schieber heißt jetzt „Schnitthöhe“.
- **Räume aus Polycam:** Im Grundriss-Modus schreibt Polycam die Raumnamen in die Datei (Boden- und Deckenteile je Raum). ScanKit
  liest sie, übersetzt die üblichen englischen Namen (Living Room → Wohnzimmer usw.) und zeigt rechts die Liste „Räume“ mit ungefährer
  Größe. Im Modell stehen die Namen als anklickbare Schilder (abschaltbar). Scans ohne Raumnamen (z. B. „Space“-Modus) zeigen keine Liste.
- **Hineinfliegen:** Klick auf einen Raum (Liste oder Schild) → die Kamera fliegt in Augenhöhe (1,60 m) in die Raummitte, die Decke ist
  dort wieder da. Ziehen dreht den Blick. „Zurück zur Übersicht“ oder „Schräg“ holen die Gesamtansicht samt Schnitt zurück.
- **Rundflug:** „▶ Rundflug durch alle Räume“ fliegt nacheinander jeden Raum an (immer zum nächstgelegenen), dreht sich dort einmal
  langsam um (12 s) und fliegt weiter. Oben eine Leiste mit ◀ / „Nächster Raum ▶“ / „Anhalten“. Ziehen mit der Maus, Mausrad oder Esc
  hält an; die Kamera bleibt dann im Raum.
- **„Ansicht als Foto“ im Raum** bekommt den Raumnamen in den Dateinamen: „<Scan> - <Raum> - Ansicht 1.jpg“.
- Das Beispiel hat jetzt fünf benannte Räume, damit man das ohne eigenen Scan ausprobieren kann.
- Geprüft mit dem echten Grundriss-Scan (14 Räume erkannt, Namen stimmen) und im Browser-Test mit dem Beispiel.

## 0.1.1 (07.12.2026) – erster echter Polycam-Scan

Geprüft mit einem echten Export aus einem Projekt (Polycam-Grundriss-Modus, unter 1 MB; die Datei liegt nicht im Repository):
lädt in unter einer Sekunde. Von oben, Decke abschneiden, Messen und „Ansicht als Foto“ laufen. Maße plausibel: Türen 0,7–0,8 m
breit und rund 2 m hoch, eine Messung quer durch einen Raum stimmt mit der Raumgröße in der Datei überein.

- **Licht nur bei Fotofarben aus:** Polycam färbt im Grundriss-Modus jede Wand mit einem winzigen Farbbild (4 × 1 Bildpunkte).
  0.1.0 zeigte alles mit Farbbild ohne Licht, dadurch sahen alle Wände gleich hell aus. Jetzt gilt das nur für echte Fotofarben
  (Farbbild ab 256 Bildpunkten Kante); kleine Farbbilder bekommen Licht und Schatten wie die übrigen Teile.
- Noch nicht geprüft: ein Scan im Modus mit Fotofarben (Polycam „Space“), der deutlich größer wird.

## 0.1.0 (07.12.2026) – erste Fassung

- **Scans finden:** alle `.glb` und `.gltf` im Ordner `Scans` des Projekts, auch in Unterordnern (bis 3 Ebenen, z. B. je Ortstermin;
  Ordner mit `_` oder `.` vorn zählen nicht). Liste mit Name, Datum und Größe. Andere Formate im Ordner (ZIP, OBJ, USDZ, Punktwolken …)
  nennt eine gelbe Zeile. „Scans hinzufügen …“ kopiert Dateien nach `Scans` und überschreibt nie.
- **Laden** mit Fortschrittsbalken. `.gltf` liest die Dateien daneben (`.bin`, Bilder) mit. Gepackte Modelle (Draco, Meshopt) werden
  entpackt; der Draco-Entpacker steckt in der Datei. Sehr schwere Scans (Farbbilder zusammen über 96 Megapixel oder größer, als die
  Grafikkarte kann) zeigt ScanKit mit gröberen Farben (längste Kante 2048) und sagt das. Die Scan-Datei wird nie verändert.
- **Ansehen:** Drehen (linke Maustaste), Verschieben (rechte Maustaste), Zoom (Mausrad, zum Mauszeiger hin), Doppelklick nimmt eine
  Stelle in die Mitte. „Von oben“ zeigt den Scan wie einen Grundriss und schneidet beim ersten Mal die Decke ab (60 % der Höhe,
  höchstens 1,5 m). „Decke abschneiden“ ist ein Schieber: alles oberhalb der Höhe wird ausgeblendet. Die Höhe wird je Scan gemerkt.
  Das Modell wird mittig auf den Boden gestellt; die Farben erscheinen ohne Lichtrechnung (ein Scan hat das Licht schon im Foto).
- **Messen:** Modus „Messen“, zwei Punkte im Modell anklicken → Abstand als Richtwert („ca. 3,42 m“, auf den Zentimeter). Messungen
  bekommen einen Namen, stehen im Bild und in der Liste, lassen sich umbenennen und löschen. Abgeschnittenes zählt beim Klicken nicht.
  Kennungen (`m1`, `m2` …) werden nie neu vergeben.
- **Ansicht als Foto:** speichert den aktuellen Blick als JPG (2400 Bildpunkte breit, weißer Grund) nach `Fotos\Scan Ansichten` –
  FotoKit liest diesen Unterordner mit, die Beschreibung trägt man dort ein. Name „<Scan> - Ansicht 1.jpg“, zählt hoch, überschreibt
  nie. Haken „Messungen auf ‚Ansicht als Foto‘ zeigen“ (Vorgabe an, S5).
- **Scan-Datei öffnen …** zeigt eine einzelne Datei ohne Projekt (bei `.gltf` alle Dateien des Exports zusammen wählen). Dabei wird
  nichts gespeichert, das Foto wird heruntergeladen. **Beispiel ansehen** zeigt eine gezeichnete Wohnung.
- Nur Spektron-Projekte (ab 26.0560 oder mit `_Spektron`), wie RundgangKit.

![Messung](docs/messung.png)

### Ablage

| Was | Wo |
|---|---|
| Scans (von dir, werden nie verändert) | `<Projekt>\Scans\` |
| Messungen, Schnitthöhe, Einstellungen | `<Projekt>\_Spektron\ScanKit\_ScanKit.json` (Fassung davor: `_ScanKit.vorher.json`) |
| Ansichten als Foto | `<Projekt>\Fotos\Scan Ansichten\` |

`_ScanKit.json`: `{format:'spektron-scankit', version:1, app, projekt, geaendert, zaehler:{messung}, messungenImFoto,
scans:{[Pfad unter Scans]:{messungen:[{id,name,a:[x,y,z],b:[x,y,z]}], schnitt?}}}`. Punkte stehen in den Koordinaten der Scan-Datei
(Meter), nicht in der verschobenen Anzeige. Hat jemand anderes inzwischen gespeichert, überschreibt ScanKit nicht und bittet ums Neuladen.

### NICHT geprüft

- **Nur ein echter Scan, und der ist klein** (Grundriss-Modus, 615 KB, siehe 0.1.1). Ladezeit, Speicherbedarf und Bildqualität
  bei Scans mit Fotofarben (50–200 MB) sind offen. Die Prüfung im Repository nutzt weiter den erfundenen Raum (`tests/testscan.cjs`),
  der echte Scan kommt nicht ins Repository.
- **Gepackte Modelle (Draco, Meshopt):** eingebaut, aber ohne Testdatei nicht geprüft.
- **Gröbere Farben bei schweren Scans:** eingebaut, nicht mit einem schweren Scan geprüft.
- Nicht am Terminal über Remote Desktop, nicht an einem echten Laptop, nicht mit Touch geprüft – nur in Chromium mit
  Software-Grafik im Test.
- **Suite-Anschluss fehlt noch:** kein Knopf in der Projektzentrale, kein Kapitel im Handbuch (der Link „Handbuch“ führt zur
  Startseite), kein Eintrag in der Rückmeldung-App. Das sind Änderungen in anderen Repos.

### Später (aus dem Entwurf)

Marken im Modell · Grundriss-Bild aus dem Scan für PlanKit · Proben aus PlanKit im Modell · Standorte aus RundgangKit ·
Weitergabe als Datei · Vorher/Nachher zweier Scans.

## Bauen und Prüfen

`index.html` wird aus `src/app.html` gebaut – bitte nie von Hand ändern:

    node tools/bauen.mjs            # baut index.html (rund 1 MB: three.js, Draco-Entpacker, spektron-ordner.js, Logo eingebettet)
    node tools/bauen.mjs --pruefen  # Fehler, wenn index.html nicht zu src/app.html passt
    NODE_PATH=<node_modules mit playwright> node tests/scankit-check.cjs   # Prüfung im Browser, Bildschirmfotos in tests/out/

`spektron-ordner.js` ist die byte-gleiche Kopie aus der Projektzentrale (die Prüfung vergleicht sie jede Nacht).

three.js liegt gebündelt in `vendor/three-0.187.0/` (MIT, © three.js authors; Draco-Entpacker Apache-2.0, © Google). Neu bündeln nur
beim Wechsel der three.js-Fassung: in einem Ordner `npm install three@<Fassung> esbuild`, dann
`node tools/three-bauen.mjs <dieser Ordner>` und den Pfad in `tools/bauen.mjs` anpassen. Was gebündelt wird, steht in
`vendor/three-eintrag.mjs`.
