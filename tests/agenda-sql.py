"""Run: python3 tests/agenda-sql.py. Local in-memory database only."""
import sqlite3
from pathlib import Path
root=Path(__file__).resolve().parents[1]
db=sqlite3.connect(':memory:')
db.executescript((root/'migrations/0001_initial.sql').read_text())
def add(id,status='pending',at=None):
 db.execute("INSERT INTO appointments(id,name,phone,preferred_date,preferred_period,language,status,confirmed_at,created_at,updated_at) VALUES(?,?,?,'2026-12-03','morning','fr',?,?,?,?)",(id,'TEST','+212600000000',status,at,'now','now'))
add('existing')
db.executescript((root/'migrations/0002_agenda.sql').read_text())
assert db.execute("SELECT preferred_time FROM appointments WHERE id='existing'").fetchone()==('',)
add('confirmed','confirmed','2026-12-03T08:00:00.000Z')
add('pending-1');add('pending-2')
def conflict(fn):
 try: fn()
 except sqlite3.IntegrityError as e: assert 'AGENDA_CONFLICT' in str(e)
 else: raise AssertionError('Conflict accepted')
conflict(lambda:add('double','confirmed','2026-12-03T09:00:00+01:00'))
conflict(lambda:add('overlap','confirmed','2026-12-03T08:10:00.000Z'))
conflict(lambda:db.execute("UPDATE appointments SET status='confirmed',confirmed_at='2026-12-03T08:00:00.000Z' WHERE id='pending-1'"))
add('adjacent','confirmed','2026-12-03T08:20:00.000Z')
conflict(lambda:db.execute("INSERT INTO calendar_blocks VALUES('conflict','2026-12-03T08:00:00.000Z','2026-12-03T08:20:00.000Z','now','staff')"))
db.execute("INSERT INTO calendar_blocks VALUES('block','2026-12-03T09:00:00.000Z','2026-12-03T09:20:00.000Z','now','staff')")
conflict(lambda:add('blocked','confirmed','2026-12-03T09:00:00.000Z'))
db.execute("DELETE FROM calendar_blocks WHERE id='block'")
add('unblocked','confirmed','2026-12-03T09:00:00.000Z')
db.execute("UPDATE appointments SET status='cancelled' WHERE id='confirmed'")
add('released','confirmed','2026-12-03T08:00:00.000Z')
assert db.execute("SELECT count(*) FROM appointments WHERE status='pending'").fetchone()[0]==3
db.executescript((root/'migrations/0003_appointment_details.sql').read_text())
assert db.execute("SELECT consultation_reason,patient_message FROM appointments WHERE id='existing'").fetchone()==('','')
print('PASS: additive migration preserves existing data; pending requests coexist; insert/update/overlap/timezone conflicts blocked; absence blocked; deletion/cancellation release slots.')
