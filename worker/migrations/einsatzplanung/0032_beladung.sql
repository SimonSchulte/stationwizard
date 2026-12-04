-- Beladung (Konzept: docs/konzept-beladung.md): die dauerhafte Ordnung eines Fahrzeugtyps, also
-- Ladefläche (Raster), Wagen mit Platz und Kisten der Kisten-Stammdaten. Muster wie `aufbau_vorlagen`:
-- eine Zeile je Beladung, Inhalt als vom Worker streng geprüftes JSON in fester Schlüsselfolge
-- (`{ ladeflaeche, wagen[] }`), eigene `version`. Die Kennzahlen `wagen` und `kisten` setzt nur der Worker.
-- `kisteId` im Inhalt ist kein Fremdschlüssel; der Worker prüft sie beim Schreiben und sperrt das Löschen
-- einer Kiste, solange eine Beladung auf sie verweist (Suche `inhalt LIKE '%"kisteId":"<id>"%'`).

CREATE TABLE beladungen (
  id TEXT PRIMARY KEY,
  -- Fahrzeugtyp, zum Beispiel „72 GW BT02“.
  titel TEXT NOT NULL,
  -- Vergleichsform wie bei Lager und Artikel, nur vom Worker gesetzt.
  titel_vergleich TEXT NOT NULL,
  inhalt TEXT NOT NULL,
  wagen INTEGER NOT NULL,
  kisten INTEGER NOT NULL,
  version INTEGER NOT NULL DEFAULT 1,
  angelegt_am TEXT NOT NULL,
  angelegt_von TEXT NOT NULL,
  geaendert_am TEXT NOT NULL,
  geaendert_von TEXT NOT NULL
);

CREATE UNIQUE INDEX beladungen_titel_vergleich ON beladungen (titel_vergleich);

-- Zuordnung zu Fahrzeugen. `fahrzeug_id` ist der Primärschlüssel: ein Fahrzeug hat höchstens eine
-- Beladung. Kein Fremdschlüssel auf `fahrzeuge`, denn die liegen in `FAHRZEUGE_DB`; eine Zeile eines
-- gelöschten Fahrzeugs bleibt liegen und wird vom Client ignoriert.
CREATE TABLE beladung_fahrzeuge (
  fahrzeug_id TEXT PRIMARY KEY,
  beladung_id TEXT NOT NULL REFERENCES beladungen (id) ON DELETE CASCADE
);

CREATE INDEX beladung_fahrzeuge_beladung ON beladung_fahrzeuge (beladung_id);
