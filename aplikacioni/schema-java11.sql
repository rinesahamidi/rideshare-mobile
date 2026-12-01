-- Java 11: njoftimet personale për udhëtarin.
-- Ekzekutohet në Neon SQL Editor pas schema-java10.sql.
-- Një njoftim krijohet vetëm nga serveri, në të njëjtën deklaratë SQL me pranimin.
CREATE TABLE IF NOT EXISTS njoftimet (
  id          SERIAL PRIMARY KEY,
  -- Marrësi është udhëtari i kërkesës; e cakton serveri, jo telefoni.
  marresi_id  TEXT NOT NULL REFERENCES profilet(github_id) ON DELETE CASCADE,
  kerkesa_id  INTEGER NOT NULL REFERENCES kerkesat(id) ON DELETE CASCADE,
  lloji       TEXT NOT NULL CHECK (lloji IN ('pranuar', 'refuzuar')),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  read_at     TIMESTAMPTZ NULL,
  -- E njëjta përgjigje për të njëjtën kërkesë nuk krijon njoftim të dytë.
  UNIQUE (kerkesa_id, lloji)
);

CREATE INDEX IF NOT EXISTS njoftimet_marresi ON njoftimet (marresi_id, created_at DESC);

-- Refuzimi: kërkesa mund të jetë edhe 'refuzuar'.
ALTER TABLE kerkesat DROP CONSTRAINT IF EXISTS kerkesat_statusi_check;
ALTER TABLE kerkesat ADD CONSTRAINT kerkesat_statusi_check
  CHECK (statusi IN ('ne_pritje', 'pranuar', 'refuzuar'));
-- Nëse tabela njoftimet ishte krijuar më parë vetëm me 'pranuar':
ALTER TABLE njoftimet DROP CONSTRAINT IF EXISTS njoftimet_lloji_check;
ALTER TABLE njoftimet ADD CONSTRAINT njoftimet_lloji_check
  CHECK (lloji IN ('pranuar', 'refuzuar'));

-- Para çdo rasti (vetëm të dhëna fiktive të udhëtimit 2):
-- DELETE FROM kerkesat WHERE udhetimi_id = '2';   -- fshin edhe njoftimet (CASCADE)
-- UPDATE udhetimet SET vende = 2 WHERE id = '2';

-- Kontrolli: sa rekorde ka për çdo kërkesë (duhet të jetë 1) dhe a është lexuar.
SELECT n.id, n.kerkesa_id, n.marresi_id, n.lloji, n.created_at, n.read_at
FROM njoftimet n JOIN kerkesat k ON k.id = n.kerkesa_id
WHERE k.udhetimi_id = '2' ORDER BY n.id;
