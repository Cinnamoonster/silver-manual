-- Private extension of the existing catalog. All paths are relative to the archive.
CREATE TABLE visual_asset (
  path TEXT PRIMARY KEY,
  sha256 TEXT NOT NULL CHECK(length(sha256)=64),
  bytes INTEGER NOT NULL CHECK(bytes>0),
  width INTEGER CHECK(width>0),
  height INTEGER CHECK(height>0),
  source_url TEXT NOT NULL,
  scope TEXT NOT NULL DEFAULT 'research_only' CHECK(scope='research_only')
) STRICT;

CREATE TABLE brand (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  aliases TEXT NOT NULL,
  mark_kind TEXT NOT NULL CHECK(mark_kind IN ('brand','seasonal','organization','pending')),
  mark_path TEXT REFERENCES visual_asset(path),
  source TEXT NOT NULL,
  note TEXT NOT NULL,
  CHECK((mark_kind='pending')=(mark_path IS NULL))
) STRICT;

-- An archive item may have more than one outside scan, or no outside at all.
-- The complete UUID of part zero identifies the item in this snapshot.
CREATE TABLE specimen (
  id TEXT PRIMARY KEY REFERENCES scan(uuid) DEFERRABLE INITIALLY DEFERRED,
  source_index INTEGER NOT NULL UNIQUE,
  brand_id TEXT NOT NULL REFERENCES brand(id),
  product TEXT NOT NULL,
  format TEXT NOT NULL,
  iso TEXT NOT NULL,
  process TEXT NOT NULL,
  expiry_raw TEXT NOT NULL,
  subtype TEXT NOT NULL,
  quantity TEXT NOT NULL,
  unit TEXT NOT NULL
) STRICT;

CREATE TABLE scan (
  uuid TEXT PRIMARY KEY CHECK(length(uuid)=32),
  specimen_id TEXT NOT NULL REFERENCES specimen(id),
  part INTEGER NOT NULL CHECK(part>=0),
  kind TEXT NOT NULL,
  preview TEXT NOT NULL UNIQUE REFERENCES visual_asset(path),
  original TEXT UNIQUE REFERENCES visual_asset(path),
  md5 TEXT NOT NULL,
  author TEXT NOT NULL,
  notes TEXT NOT NULL,
  date_added TEXT NOT NULL,
  UNIQUE(specimen_id,part),
  CHECK((part=0)=(uuid=specimen_id))
) STRICT;

CREATE TABLE inspection (
  scan_uuid TEXT PRIMARY KEY REFERENCES scan(uuid),
  keywords TEXT NOT NULL,
  label TEXT NOT NULL,
  printed_format TEXT NOT NULL,
  mark_text TEXT NOT NULL,
  box TEXT NOT NULL CHECK(json_array_length(box)=4),
  observation TEXT NOT NULL,
  checked_on TEXT NOT NULL
) STRICT;

-- Only explicit editorial comparisons. No positive same-edition status.
CREATE TABLE catalog_link (
  scan_uuid TEXT NOT NULL REFERENCES inspection(scan_uuid),
  entry_id TEXT NOT NULL REFERENCES entry(id),
  relation TEXT NOT NULL CHECK(relation IN ('版式相近','版式不同','型号对照','规格不同')),
  PRIMARY KEY(scan_uuid,entry_id)
) STRICT;
CREATE INDEX catalog_link_entry ON catalog_link(entry_id);

CREATE TABLE photo_hold (
  entry_id TEXT PRIMARY KEY REFERENCES entry(id),
  reason TEXT NOT NULL
) STRICT;

CREATE VIEW packaging AS
WITH pages AS (
  SELECT specimen_id, count(*) AS pages, count(original) AS originals,
    sum(kind='film_box_outside') AS outsides, sum(kind='film_box_inside') AS insides
  FROM scan GROUP BY specimen_id
)
SELECT p.*, b.name AS brand, b.aliases, s.preview AS cover, s.kind AS cover_kind,
  t.pages, t.originals, t.outsides, t.insides,
  i.scan_uuid AS reviewed_scan, i.label, i.printed_format, i.keywords, i.mark_text,
  i.observation, i.checked_on
FROM specimen p JOIN brand b ON p.brand_id=b.id
JOIN pages t ON t.specimen_id=p.id JOIN scan s ON s.uuid=p.id
LEFT JOIN inspection i ON i.scan_uuid=s.uuid;

-- Pic uses an exact, case-sensitive filename. Title tokens are search hints only.
CREATE VIEW catalog_image AS
WITH raw AS (
  SELECT id, source_line, title, duplicate_of,
    json_extract(detail,'$.Pic') AS pic,
    json_extract(detail,'$."DX full"') AS dx,
    lower(substr(trim(title),1,instr(trim(title)||' ',' ')-1)) AS token
  FROM entry WHERE kind='raw'
)
SELECT r.id, r.source_line, r.title, r.duplicate_of, r.pic, r.dx,
  b.id AS brand_hint, a.path AS matched_path,
  CASE WHEN h.reason IS NULL THEN a.path END AS thumbnail,
  h.reason AS hold,
  CASE WHEN a.path IS NOT NULL THEN count(*) OVER (PARTITION BY a.path) END AS references_count
FROM raw r LEFT JOIN brand b ON b.id=CASE
  WHEN r.token IN ('fuji','fujicolor','fujichrome') THEN 'fujifilm' ELSE r.token END
LEFT JOIN visual_asset a ON a.path='Images/'||r.pic
LEFT JOIN photo_hold h ON r.id=h.entry_id;
