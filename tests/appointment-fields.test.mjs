import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizePhone,reasons,reasonLabel} from '../shared/appointment-fields.js';
test('Moroccan and international phone numbers normalize without imposing Morocco on foreign numbers',()=>{assert.equal(normalizePhone('06 12 34 56 78'),'+212612345678');assert.equal(normalizePhone('05 39 32 04 07'),'+212539320407');assert.equal(normalizePhone('00212612345678'),'+212612345678');assert.equal(normalizePhone('+33 6 12 34 56 78'),'+33612345678');});
test('All eight consultation reasons have French and Arabic labels',()=>{assert.equal(reasons.length,8);for(const [id,fr,ar] of reasons){assert.equal(reasonLabel(id),fr);assert.equal(reasonLabel(id,'ar'),ar);assert.match(ar,/[\u0600-\u06ff]/);}assert.equal(reasonLabel(''),'Non renseigné');});
