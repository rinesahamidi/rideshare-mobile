-- Java 12: pranim i vlefshëm dhe vende të sakta.
-- Ekzekutohet në Neon SQL Editor pas schema-java11.sql. Nuk shton tabela të reja.

-- Mbrojtja e fundit: vendet nuk bëhen kurrë negative. schema.sql e kishte tashmë
-- CHECK (vende >= 0); këtu sigurohemi që ekziston me emër të njohur.
-- Ky kufizim NUK zëvendëson rrjedhën e saktë (kushti atomik te src/lib/pranimi.ts).
ALTER TABLE udhetimet DROP CONSTRAINT IF EXISTS udhetimet_vende_check;
ALTER TABLE udhetimet ADD CONSTRAINT udhetimet_vende_check CHECK (vende >= 0);

-- Kontrolli: kufizimet e tabelave të pranimit.
SELECT conrelid::regclass AS tabela, conname, pg_get_constraintdef(oid) AS kushti
FROM pg_constraint
WHERE conrelid IN ('udhetimet'::regclass, 'kerkesat'::regclass, 'njoftimet'::regclass)
  AND contype IN ('c', 'u')
ORDER BY 1, 2;

-- Provat automatike (scripts/prova-java12.ts) krijojnë dhe fshijnë vetë të dhënat
-- fiktive me prefiksin J12-. Kontroll që nuk mbeti asgjë pas provës:
SELECT id, vende FROM udhetimet WHERE id LIKE 'J12-%';
SELECT github_id FROM profilet WHERE github_id LIKE 'J12-%';
