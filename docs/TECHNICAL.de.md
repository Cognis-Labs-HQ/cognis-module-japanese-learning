# Technische Referenz

Das Japanisch-Paket stellt Sprachinhalte, Wörterbuchergänzungen, Schreibmuster und Aufnahmen über öffentliche Study-Anbieter bereit.

## Schnittstellen

`bootstrapModule(ctx)` benötigt `study:library:provider` mit `transformationModel: "generated"`, `ingestContentPack`, `registerLookupProvider` und `deleteContentPack` sowie `study:audio:provider`. Es registriert Inhalts- und Medienanbieter, übernimmt `data/library/` und veröffentlicht `study:language:ja`. Die Sprachbeschreibung enthält Paket und Startdecks; Cognis besitzt Navigation, Berechtigungen und Lernoberfläche.

Die administratorgeschützten Routen `GET`, `PUT` und `DELETE /api/v1/modules/study-language-ja/config` führen die Lese-, Speicher- und Löschabläufe des Moduls aus. PUT akzeptiert `voiceId` als Zeichenfolge: leer entfernt die Vorgabe, nichtleere Werte enthalten 1–128 Buchstaben, Ziffern, Unterstriche oder Bindestriche. Der Anfragekörper ist auf 2048 Byte begrenzt. Das Modul deklariert keinen deaktivierten API-Einstiegspunkt.

Beim Start veröffentlicht das Modul das mitgelieferte Objekt `study-language-ja:gamePack` (Vertragsversion 1) über `system:contracts` für die optionale Spielübersicht und globale Suche. In `data/games.json` wählt `source.layer` Zeichen oder Wörter, `source.starterDeck` folgt einem bestehenden Startdeck und `source.script: "Han"` wählt sichtbare Vokabeln mit Kanji. Die Selektoren in `data/library-games.json` unterstützen außerdem verfasste englische Bedeutungen, Satzlesungen und die genaue Wiederherstellung von Bestandteilen aus geordneten Wort- und Partikelreferenzen. Öffentliche Decks verwenden nur mitgelieferte Inhalte; der Wortreihenfolgemodus ist der Bibliothekspraxis vorbehalten. Spieletitel und Bereichsformate verwenden Schlüssel unter `module.study.language.ja.games` in den vier XML-Ressourcen des Moduls. Das Modul löst jeden Titel in die bestehende Sprachzuordnung auf, verlangt englischen Text, nutzt diesen bei fehlender Übersetzung und führt Entitätsdekodierung sowie Einsetzung jeweils nur einmal aus. Spiele ist als optionale Modulabhängigkeit deklariert. Fehlt das Modul oder ist es deaktiviert, bleiben Anmeldung für Japanisch, Bibliotheksimport, Aussprache, Wörterbücher, Zeichnen und Anleitungen unverändert. Das Sprachmodul besitzt die veröffentlichten Datenanbieter; Spiele erkennt diese bei Verfügbarkeit und verwaltet Raumsteuerung, Anleitungen und Platzvergabe.

Wenn der Library-Anbieter des Hosts `readPracticeContent` bereitstellt, veröffentlicht das Modul auch das kontobezogene Objekt `study-language-ja:gameSource` (Vertragsversion 1). Sein asynchrones `read(actor)` ruft bei jeder Anfrage `readPracticeContent(actor, "japanese-core")` auf und liefert `{ games }`. Der Host authentifiziert den Akteur, autorisiert globale, persönliche und lesbare Klassendatensätze und löst Transformationen kanonisch auf; das Modul implementiert weder Zugriffsregeln noch eigene Konjugationen. Verborgene Definitionsdatensätze dürfen über autorisierte Referenzen eine verfasste englische Bedeutung liefern, aber keine Fragen bilden. Transformierte Referenzen müssen exakt zur aufgelösten Menge und zum Pfad passen, und Lückentexte müssen den verfassten Satz rekonstruieren. Widersprüchliche Fragen, fehlende Bedeutungen und nicht aufgelöste Bestandteile werden ausgeschlossen.

`library-*`-Decks verbinden autorisierte Datensätze und priorisieren nichtglobale Quellen; `library-my-*` beschränkt Fragen auf persönliche und Klassenkarten unter Beibehaltung autorisierter Definitions- und Bestandteilreferenzen. Der Anbieter liefert nur lokalisierte Deckmetadaten, geeignete Modi und alle geeigneten eindeutigen Frage-Antwort-Paare ohne Quellselektoren, Konto-IDs, Klassen-IDs oder Orte. Decks mit weniger als zwei Paaren entfallen. Wiederholte Antworten verwenden in dynamischer Praxis einen Vertreter; Lückentextbeispiele werden pro Lesezugriff erneut ausgewählt. Die Wortreihenfolge erfordert 2–24 wortartige Segmente und Antworten mit höchstens 200 UTF-16-Einheiten; Zeichenbausteine erfordern 2–32 Einheiten und mindestens zwei Grapheme. Spiele verwaltet Einzeldarstellung, Fortschritt und Zugriff beim Start; diese Decks dienen weder öffentlichen Mehrspielerräumen noch Belohnungen. Clients ohne dynamische Bibliothekspraxis behalten den mitgelieferten Katalog. Deaktivieren des Moduls entfernt beide Fähigkeiten mit ihren lebenszyklusgebundenen Registrierungen. Der Anbieter-Lesezugriff läuft durch den lebenszyklusgebundenen Flow `study-language-ja:readLibraryGames` mit den Stufen `readContent` und `buildGames`. Gespeicherte und laufende Lesevorgänge werden nach der Modulabschaltung abgelehnt. Geeignete private Quellen werden vor globalen Inhalten abwechselnd nach Bereich berücksichtigt, damit große persönliche Bibliotheken Klassendatensätze nicht verdrängen.

Ergänze Nomen und Adjektive, lies das markierte Wort im Satz, bestimme seine Wörterbuchform und bilde den geschriebenen Satz aus Kana und seiner hinterlegten englischen Bedeutung. Die Übungen stammen aus zugänglichen Studiokarten. Bei einer transformierten Wortform werden Schreibweise und Aussprache des Hosts verwendet; unvollständige oder widersprüchliche Referenzen werden ausgeschlossen. Fortgeschrittene Verbübungen umfassen höfliche Vergangenheits-, Passiv-, Kausativ- sowie bejahte und verneinte Konditionalformen und die Bestimmung der Wörterbuchform aus einer ausgewählten Konjugation.

## Konfiguration

Die optionale `voiceId` wählt erzeugte Sprache ohne Änderung der Herkunft gebündelter Aufnahmen. Einstellungen liegen über `db:executor` in der moduleigenen Tabelle `module_study_language_ja_config`, überstehen Deaktivierung und Neustart und werden bei Deinstallation entfernt. Bibliotheksschema, Inhaltsmanifest, Startdecks und Referenzinventare liegen unter `data/`; diese Inventare bestimmen die Verfügbarkeit statt festgeschriebener Gesamtzahlen im Handbuch.

## Verhalten

### Inhalte und Beziehungen

`data/library/schema.json` deklariert `characters`, `alt-characters`, `definitions`, `words`, `particles`, `sentences`. Datensätze besitzen stabile paketlokale IDs und Bedeutungen in vier Sprachen. Geordnete Referenzen zeigen auf echte Datensätze und bewahren die Zusammensetzungsreihenfolge. Study besitzt UUID-Auflösung, Schemaprüfung, ACLs, Importe, Schreibvorgänge und erzeugte Oberflächen. Sprachcode, unveränderliche Modul-UUID und Anleitungsabschluss-IDs sind keine Übersetzungsschlüssel.

Erzeugte Formen benötigen ein anwendbares Grundkarten-Flag und werden über das Transformationsmodell des Hosts aufgelöst. Sie sind Ansichten aus Grundidentität und Transformationspfad, keine eigenständig gebündelten Karten. Unbekannte oder unanwendbare Transformationen werden abgelehnt statt durch eine Grundform ersetzt.

### Aufnahmen und Schreibmuster

`data/audio/recordings.json` deklariert Inventarformat 2. Zweckindizes in `data/audio/indexes/` verweisen auf prüfsummengeschützte Teile in `data/audio/inventories/`; der Lader prüft Hashes und Anzahlen vor der Audiobereitstellung. `data/audio/unavailable.json` erfasst fehlende Aufnahmen. Die Zuordnung verwendet verfasste Lesung und Transformationspfad; fehlendes Transformationsaudio wird nie durch eine Grundform ersetzt. Satzkomposition verwendet Bestandteilaufnahmen. `elevenlabs-tts:synthesis` wird nur eingerichtet genutzt; die Study-Berechtigung bleibt beim Aufrufer.

Schreibmuster bewahren Strichreihenfolge und Zeichengruppen. Gebündelte Medien verwenden die autorisierten Paketressourcen des Hosts. Deaktivierung entfernt Such-, Audio- und statische Beiträge; fehlgeschlagener Start nimmt Teilregistrierungen zurück. Deinstallation erhält Lerninhalte, außer `deleteContent` ist wahr; dann wird `deleteContentPack` der Bibliothek aufgerufen.

### Wörterbuch und Referenzdaten

Jisho ergänzt japanische Wörter und Kanji über moduleigene Anfrageprüfung. Anfragen haben 15 Sekunden Zeit; abgelehnte Antwortkörper werden abgebrochen. KANJIDIC2-Teile erhalten EDRDG-Quellenangaben und lizenzierte Lesungen/Bedeutungen. Vollständige Kana-Lesungen und geordnete lexikalische Zusammensetzung bleiben maßgeblich; fehlende Werte werden nicht erfunden. Cognis besitzt Abfragecaches und Veröffentlichung.

### Lebenszyklus der Anleitung

Die Sprachanleitung benötigt ausdrückliche Lernsprachenauswahl und registriert sich über `study:libraryTutorials`. Der Host besitzt Ziele und Editorlebenszyklen. Erkennung navigiert nicht; ausdrücklicher Start darf Inhalte öffnen. Der Host speichert Abschlüsse je Konto und stabiler Anleitungs-ID. Zurück, Neustart und Anbieterentfernung geben Flächen ohne automatisches Kartenspeichern frei.

### Lesungsbeziehungen

Kanji erreichen atomare Kana über vollständige Lesungsdatensätze, nicht durch direkte Kana-Verweise. Die inverse Nutzung zeigt daher zuerst die unmittelbare Lesung und dann das Kanji, etwa `あ` → `あめ` → `雨`. So bleibt die Lesungsidentität erhalten, statt jedes Kanji mit einem Laut als direkten Nutzer des einzelnen Kana darzustellen.

## Sicherheit

Bibliotheksrechte bleiben auch bei privilegierten Sprachpaketen verbindlich. Abfragen und Medien müssen im deklarierten Anbieterbereich bleiben. Wörterbuchquellen und Lizenzen bleiben an Ergebnissen; unvollständige Lesungen oder Bedeutungen werden nicht erfunden. Protokolle enthalten sichere Ereignismetadaten statt Zugangsdaten, vollständiger Nutzlasten oder privater Lerninhalte.

## Referenz

Die folgenden Implementierungs- und Datenquellen definieren den unterstützten Vertrag. Hosthandbücher erklären gemeinsame Darstellung und Persistenz.

- [bootstrap.js](https://github.com/Cognis-Labs-HQ/cognis-module-japanese-learning/blob/HEAD/bootstrap.js)
- [api/routes/config/index.js](https://github.com/Cognis-Labs-HQ/cognis-module-japanese-learning/blob/HEAD/api/routes/config/index.js)
- [api/dictionary/index.js](https://github.com/Cognis-Labs-HQ/cognis-module-japanese-learning/blob/HEAD/api/dictionary/index.js)
- [data/library/schema.json](https://github.com/Cognis-Labs-HQ/cognis-module-japanese-learning/blob/HEAD/data/library/schema.json)
- [data/audio/recordings.json](https://github.com/Cognis-Labs-HQ/cognis-module-japanese-learning/blob/HEAD/data/audio/recordings.json)
- [data/reference/manifest.json](https://github.com/Cognis-Labs-HQ/cognis-module-japanese-learning/blob/HEAD/data/reference/manifest.json)

- [Host-Standards für Module und Dokumentation](https://github.com/Cognis-Labs-HQ/Cognis/blob/HEAD/src/docs/standard/TECHNICAL.de.md)
