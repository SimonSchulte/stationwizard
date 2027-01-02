-- Letzte in der App erfasste Führerscheinprüfung je HiOrg-Person
-- (worker/src/fuehrerschein-angaben.ts, Konzept docs/konzept-fuehrerscheinkontrolle.md).
--
-- Zeitpunkt und Person setzt ausschließlich der Worker. Die vorherige Prüfung bleibt nur stehen,
-- damit sich eine versehentliche Erfassung zurücknehmen lässt; eine Historie ist das nicht.
ALTER TABLE fuehrerschein_angaben ADD COLUMN geprueft_am TEXT;
ALTER TABLE fuehrerschein_angaben ADD COLUMN geprueft_von TEXT;
ALTER TABLE fuehrerschein_angaben ADD COLUMN vorher_geprueft_am TEXT;
ALTER TABLE fuehrerschein_angaben ADD COLUMN vorher_geprueft_von TEXT;
