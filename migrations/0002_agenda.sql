-- Mise à jour additive uniquement : ne pas rejouer 0001_initial.sql.
ALTER TABLE appointments ADD COLUMN preferred_time TEXT NOT NULL DEFAULT '';
CREATE TABLE calendar_blocks (
 id TEXT PRIMARY KEY, starts_at TEXT NOT NULL, ends_at TEXT NOT NULL,
 created_at TEXT NOT NULL, created_by TEXT NOT NULL,
 CHECK(unixepoch(ends_at)>unixepoch(starts_at))
);
CREATE INDEX calendar_blocks_start ON calendar_blocks(starts_at);
CREATE INDEX appointments_confirmed ON appointments(status,confirmed_at);
CREATE TRIGGER agenda_appointment_insert BEFORE INSERT ON appointments
 WHEN NEW.status='confirmed'
 BEGIN
 SELECT CASE WHEN NEW.confirmed_at IS NULL OR unixepoch(NEW.confirmed_at) IS NULL THEN RAISE(ABORT,'AGENDA_INVALID') END;
 SELECT CASE WHEN EXISTS(SELECT 1 FROM appointments a WHERE a.id<>NEW.id AND a.status='confirmed' AND unixepoch(a.confirmed_at)<unixepoch(NEW.confirmed_at)+1200 AND unixepoch(a.confirmed_at)+1200>unixepoch(NEW.confirmed_at)) OR EXISTS(SELECT 1 FROM calendar_blocks b WHERE unixepoch(b.starts_at)<unixepoch(NEW.confirmed_at)+1200 AND unixepoch(b.ends_at)>unixepoch(NEW.confirmed_at)) THEN RAISE(ABORT,'AGENDA_CONFLICT') END;
 END;
CREATE TRIGGER agenda_appointment_update BEFORE UPDATE OF status,confirmed_at ON appointments
 WHEN NEW.status='confirmed'
 BEGIN
 SELECT CASE WHEN NEW.confirmed_at IS NULL OR unixepoch(NEW.confirmed_at) IS NULL THEN RAISE(ABORT,'AGENDA_INVALID') END;
 SELECT CASE WHEN EXISTS(SELECT 1 FROM appointments a WHERE a.id<>NEW.id AND a.status='confirmed' AND unixepoch(a.confirmed_at)<unixepoch(NEW.confirmed_at)+1200 AND unixepoch(a.confirmed_at)+1200>unixepoch(NEW.confirmed_at)) OR EXISTS(SELECT 1 FROM calendar_blocks b WHERE unixepoch(b.starts_at)<unixepoch(NEW.confirmed_at)+1200 AND unixepoch(b.ends_at)>unixepoch(NEW.confirmed_at)) THEN RAISE(ABORT,'AGENDA_CONFLICT') END;
 END;
CREATE TRIGGER agenda_block_insert BEFORE INSERT ON calendar_blocks BEGIN
 SELECT CASE WHEN EXISTS(SELECT 1 FROM appointments a WHERE a.status='confirmed' AND unixepoch(a.confirmed_at)<unixepoch(NEW.ends_at) AND unixepoch(a.confirmed_at)+1200>unixepoch(NEW.starts_at)) THEN RAISE(ABORT,'AGENDA_CONFLICT') END;
 END;
