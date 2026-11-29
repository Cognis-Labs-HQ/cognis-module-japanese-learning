# Dokumentation und Hostverträge

**Feature-Zweig:** feature-documentation-core-alignment

## Gemeinsame Beitragsstruktur

Die Hinweise für Mitwirkende folgen der zusammengeführten X-SSO-Grundlage; modulspezifische Anforderungen stehen in einem eigenen Abschnitt. Autorenvorlagen und Dokumentationsprüfung verwenden dieselbe rollenspezifische Struktur. XML-Dateien verwenden vier Leerzeichen zur Einrückung, ohne Übersetzungswerte zu ändern. Die Prüfung der Routenmetadaten verlangt ausdrückliche Pfad- und Zugriffsangaben; vorhandene modulspezifische Sicherheitsprüfungen bleiben erhalten.

## Rollenspezifische Autorenvorlagen

Die Autorenvorlagen nennen README, USAGE und TECHNICAL im Titel und in sichtbaren Anweisungsmarkern. Jeder Abschnitt erklärt Zielgruppe und benötigten Inhalt. Die Validierung lehnt unvollständige Autorenmarker in veröffentlichten Dokumenten einschließlich Kommentaren und Codebeispielen ab; Tests verhindern wiederholte oder dem falschen Dokumenttyp zugeordnete Hinweise.

## Modulspezifische Dokumentation

Info, Anwendung und technische Referenz beschreiben konkrete Aufgaben, Einrichtung, öffentliche Schnittstellen und Betriebsgrenzen dieses Moduls in allen vier Sprachen. Die Anwendung enthält Abläufe und erwartete Ergebnisse, die Referenz Administratorfelder, installierte Befehlssyntax und eigene Quelldateien. Marketplace-Links führen zum selben Paket. Prüfungen lehnen allgemeine Fülltexte ab und vergleichen dokumentierte Felder und Befehle mit Manifest und realer CLI-Registrierung.

## Strukturierte Dokumentation

Info, Anwendung und Technik bilden vollständige lokalisierte Dokumentfamilien im Modulmanifest. Einführung, praktische Abläufe und aktuelle API-/Konfigurationsverträge besitzen eigene Ansichten. Strikte Gliederungs-, Verweis- und Dateinamenprüfungen laufen in eigenständigen Tests und CI. Quelldateilinks folgen dem Standardzweig; Änderungslinks behalten kurze Commitbezeichnungen.

## Gatewaydiagnosen

Laufzeitdiagnosen verwenden das Logging-Gateway des Hosts und dessen Ausgaberichtlinie. Befehlsberichte nutzen Terminalausgaben. Die Prüfung nativer Konsole umfasst Modul-JavaScript einschließlich Aliasen und berechneter Zugriffe. Anbieterlebenszyklen, Berechtigungen und Anleitungsabschluss-IDs bleiben erhalten.

## Aussagekräftige Bindungsnamen

Die Syntaxbaumprüfung erfasst JavaScript- und TypeScript-Quelltext, Werkzeuge, Tests und Testdaten ohne Altbestands- oder Dateiausnahmen. Sie prüft Laufzeitbindungen, Signaturparameter, private Mitglieder sowie eigene zusammengesetzte Typ- und Methodennamen. Übliche Kurzformen bleiben als direkte Namen wie `db`, `this.db`, `args` und LDAP-`dn` zulässig. Zusammengesetzte Namen schreiben andere Kurzformen als Maßeinheiten aus, auch bei übernommenen Bezeichnern: `DatabaseExecutor`, `KeyringDatabaseExecutor`, `createDatabaseExecutor`, `baseDistinguishedName` und `registerStaticDirectory`. Undurchsichtige Kurzformen, nummerierte Platzhalter und verwendete ignorierte Bindungen lassen die Prüfung fehlschlagen. Ein ungenutztes, nicht exportiertes `_`, `id` und arithmetische `i`/`j`/`k`-Zähler behalten ihre festgelegten Rollen. Generische Typparameter, kanonische Abhängigkeits- und Plattformnamen sowie öffentliche Nutzdatenschlüssel behalten ihre Verträge. Eigene API-Deklarationen, Importe, Exporte und Aufrufer verwenden denselben Namen; reine Umbenennungsaliase einschließlich Typaliasen schlagen fehl. Regressionstestfälle sichern die Unterscheidung direkter und zusammengesetzter Namen sowie kanonische Plattform-APIs. Lokalisierte Handbücher, Beitragsrichtlinien, Modulversionen, Sperrdateien und Paketprüfsummen sind synchronisiert. Maßeinheiten wie `ms`, `sec`, `px`, `rad` und `deg` bleiben in zusammengesetzten Namen abgekürzt. Zeit- und Pixelangaben verwenden wieder Formen wie `INVITE_EXPIRY_MS`, `timeoutMs` und `widthPx`. Regressionstestfälle sichern die Einheitenausnahme, ohne undurchsichtige benachbarte Wörter zuzulassen.

## Commits

- [d578e19](https://github.com/Cognis-Labs-HQ/cognis-module-japanese-learning/commit/d578e19927699ee1b980bb821c5ce97b67473cd3)
- [7807a07](https://github.com/Cognis-Labs-HQ/cognis-module-japanese-learning/commit/7807a07671caeee95c0d9c70c83f19736a70e602)
- [a484a61](https://github.com/Cognis-Labs-HQ/cognis-module-japanese-learning/commit/a484a610c4dab936af664038d8db3b5878e669b9)
- [c9c96c2](https://github.com/Cognis-Labs-HQ/cognis-module-japanese-learning/commit/c9c96c2e99ea54769e706a673c0a2823ecdf7027)
- [a669644](https://github.com/Cognis-Labs-HQ/cognis-module-japanese-learning/commit/a6696446ec4732b382fd27a48053694928f2e82c)
- [3fb6bf3](https://github.com/Cognis-Labs-HQ/cognis-module-japanese-learning/commit/3fb6bf37fda6980dd00603aa5d0e3ac79eb76327)
- [694c169](https://github.com/Cognis-Labs-HQ/cognis-module-japanese-learning/commit/694c1696faf368bd43c6feec100efd9f0782d0ed)
- [bc168bd](https://github.com/Cognis-Labs-HQ/cognis-module-japanese-learning/commit/bc168bd226cfd942c5083985cc41f664ef193efe)
