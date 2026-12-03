CREATE TABLE clinical_patients (
 id TEXT PRIMARY KEY, full_name TEXT NOT NULL CHECK(length(trim(full_name)) BETWEEN 2 AND 150),
 birth_date TEXT, sex TEXT NOT NULL DEFAULT 'U' CHECK(sex IN ('M','F','U')),
 cin TEXT NOT NULL DEFAULT '', phone TEXT NOT NULL DEFAULT '', email TEXT NOT NULL DEFAULT '', address TEXT NOT NULL DEFAULT '',
 version INTEGER NOT NULL DEFAULT 1 CHECK(version>0), created_at TEXT NOT NULL, updated_at TEXT NOT NULL,
 CHECK(birth_date IS NULL OR (length(birth_date)=10 AND date(birth_date,'+0 days') IS NOT NULL AND date(birth_date,'+0 days')=birth_date)),
 CHECK(cin='' OR (length(cin)=7 AND cin GLOB '[A-Z][0-9][0-9][0-9][0-9][0-9][0-9]') OR (length(cin)=8 AND cin GLOB '[A-Z][A-Z][0-9][0-9][0-9][0-9][0-9][0-9]'))
);
CREATE UNIQUE INDEX clinical_patient_cin ON clinical_patients(cin) WHERE cin<>'';
CREATE INDEX clinical_patient_name ON clinical_patients(full_name);
CREATE TABLE clinical_appointment_links (
 appointment_id TEXT PRIMARY KEY REFERENCES appointments(id) ON DELETE RESTRICT,
 patient_id TEXT NOT NULL REFERENCES clinical_patients(id) ON DELETE RESTRICT,
 arrived_at TEXT, linked_by TEXT NOT NULL, created_at TEXT NOT NULL
);
CREATE INDEX clinical_links_patient ON clinical_appointment_links(patient_id);
CREATE TABLE clinical_consultations (
 id TEXT PRIMARY KEY, appointment_id TEXT NOT NULL UNIQUE REFERENCES clinical_appointment_links(appointment_id) ON DELETE RESTRICT,
 patient_id TEXT NOT NULL REFERENCES clinical_patients(id) ON DELETE RESTRICT,
 doctor_email TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','validated')),
 clinical_json TEXT NOT NULL DEFAULT '{"notes":"","diagnosisCode":"","diagnosisLabel":"","plan":"","advice":"","acts":[],"medications":[]}' CHECK(json_valid(clinical_json)),
 version INTEGER NOT NULL DEFAULT 1 CHECK(version>0), started_at TEXT NOT NULL, updated_at TEXT NOT NULL,
 validated_at TEXT, validated_by TEXT
);
CREATE TRIGGER clinical_visit_patient BEFORE INSERT ON clinical_consultations BEGIN
 SELECT CASE WHEN NOT EXISTS(SELECT 1 FROM clinical_appointment_links l JOIN appointments a ON a.id=l.appointment_id WHERE l.appointment_id=NEW.appointment_id AND l.patient_id=NEW.patient_id AND l.arrived_at IS NOT NULL AND a.status='confirmed') THEN RAISE(ABORT,'CLINICAL_LINK_INVALID') END;
END;
CREATE TABLE clinical_revisions (
 consultation_id TEXT NOT NULL REFERENCES clinical_consultations(id) ON DELETE RESTRICT,
 version INTEGER NOT NULL, snapshot_json TEXT NOT NULL CHECK(json_valid(snapshot_json)),
 actor TEXT NOT NULL, created_at TEXT NOT NULL, reopened_reason TEXT NOT NULL DEFAULT '', PRIMARY KEY(consultation_id,version)
);
CREATE TABLE clinical_coverages (
 id TEXT PRIMARY KEY, patient_id TEXT NOT NULL REFERENCES clinical_patients(id) ON DELETE RESTRICT,
 organization TEXT NOT NULL CHECK(organization IN ('CNSS','CNOPS','MGPAP')),
 insured_patient_id TEXT NOT NULL REFERENCES clinical_patients(id) ON DELETE RESTRICT,
 membership_number TEXT NOT NULL CHECK(length(trim(membership_number)) BETWEEN 1 AND 80),
 relationship TEXT NOT NULL CHECK(relationship IN ('SELF','SPOUSE','CHILD','PARENT','OTHER')),
 valid_from TEXT, valid_until TEXT, version INTEGER NOT NULL DEFAULT 1 CHECK(version>0), created_at TEXT NOT NULL,
 CHECK((relationship='SELF' AND patient_id=insured_patient_id) OR (relationship<>'SELF' AND patient_id<>insured_patient_id)),
 CHECK(valid_from IS NULL OR (length(valid_from)=10 AND date(valid_from,'+0 days') IS NOT NULL AND date(valid_from,'+0 days')=valid_from)), CHECK(valid_until IS NULL OR (length(valid_until)=10 AND date(valid_until,'+0 days') IS NOT NULL AND date(valid_until,'+0 days')=valid_until)),
 CHECK(valid_from IS NULL OR valid_until IS NULL OR valid_until>=valid_from),
 UNIQUE(patient_id,organization,membership_number)
);
CREATE INDEX clinical_coverage_patient ON clinical_coverages(patient_id);
CREATE TRIGGER clinical_coverage_holder BEFORE INSERT ON clinical_coverages BEGIN
 SELECT CASE WHEN EXISTS(SELECT 1 FROM clinical_coverages WHERE organization=NEW.organization AND membership_number=NEW.membership_number AND insured_patient_id<>NEW.insured_patient_id) THEN RAISE(ABORT,'COVERAGE_HOLDER_CONFLICT') END;
END;
CREATE TABLE clinical_document_events (
 id TEXT PRIMARY KEY, consultation_id TEXT NOT NULL REFERENCES clinical_consultations(id) ON DELETE RESTRICT,
 version INTEGER NOT NULL, type TEXT NOT NULL CHECK(type IN ('prescription','fees','insurance-preparation')),
 snapshot_json TEXT NOT NULL CHECK(json_valid(snapshot_json)), created_by TEXT NOT NULL, created_at TEXT NOT NULL
);
CREATE INDEX clinical_doc_visit ON clinical_document_events(consultation_id,created_at);

CREATE TRIGGER clinical_patient_future_insert BEFORE INSERT ON clinical_patients WHEN NEW.birth_date>date('now') BEGIN SELECT RAISE(ABORT,'PATIENT_BIRTH_FUTURE'); END;
CREATE TRIGGER clinical_patient_future_update BEFORE UPDATE OF birth_date ON clinical_patients WHEN NEW.birth_date>date('now') BEGIN SELECT RAISE(ABORT,'PATIENT_BIRTH_FUTURE'); END;
CREATE TRIGGER clinical_json_insert BEFORE INSERT ON clinical_consultations BEGIN
 SELECT CASE WHEN json_type(NEW.clinical_json,'$.acts')<>'array' OR json_type(NEW.clinical_json,'$.medications')<>'array' OR EXISTS(SELECT 1 FROM json_each(NEW.clinical_json,'$.acts') WHERE json_type(value,'$.amountCentimes')<>'integer' OR json_extract(value,'$.amountCentimes')<0) THEN RAISE(ABORT,'CLINICAL_LINES_INVALID') END;
END;
CREATE TRIGGER clinical_json_update BEFORE UPDATE OF clinical_json ON clinical_consultations BEGIN
 SELECT CASE WHEN json_type(NEW.clinical_json,'$.acts')<>'array' OR json_type(NEW.clinical_json,'$.medications')<>'array' OR EXISTS(SELECT 1 FROM json_each(NEW.clinical_json,'$.acts') WHERE json_type(value,'$.amountCentimes')<>'integer' OR json_extract(value,'$.amountCentimes')<0) THEN RAISE(ABORT,'CLINICAL_LINES_INVALID') END;
END;
