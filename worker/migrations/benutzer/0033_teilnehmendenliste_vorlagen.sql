-- Word-Formulare der Seite „Teilnehmendenliste“: eine Zeile je Formular mit fester id
-- 'teilnehmendenliste' beziehungsweise 'alarmierungsnachweis' (dasselbe Formular mit Uhrzeit).
-- Sonst gleiches Muster wie `fuehrerschein_vorlage` (0012): Der Worker verwahrt die Datei nur,
-- gefüllt wird sie im Browser.
CREATE TABLE teilnehmendenliste_vorlagen (
  id TEXT PRIMARY KEY,
  dateiname TEXT NOT NULL,
  inhalt BLOB NOT NULL,
  version INTEGER NOT NULL,
  geaendert_am TEXT NOT NULL,
  geaendert_von TEXT NOT NULL
);
