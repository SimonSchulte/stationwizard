-- Zusatzangaben zum Führerschein, die HiOrg nicht liefert (worker/src/fuehrerschein-angaben.ts,
-- Seite „Führerscheinliste“; Konzept docs/konzept-fuehrerscheinkontrolle.md).
--
-- Eine Zeile je HiOrg-Person; weitere Angaben kommen als eigene Spalte dazu. Name, Nummer und
-- Datum des Führerscheins bleiben bei HiOrg und stehen bewusst nicht hier. Ohne Version
-- (idempotenter Einzelwert) und ohne Fremdschlüssel, weil die Person nur bei HiOrg geführt wird.
CREATE TABLE fuehrerschein_angaben (
  hiorg_id TEXT NOT NULL PRIMARY KEY,
  ausstellungsbehoerde TEXT,
  geaendert_am TEXT NOT NULL,
  geaendert_von TEXT NOT NULL
);
