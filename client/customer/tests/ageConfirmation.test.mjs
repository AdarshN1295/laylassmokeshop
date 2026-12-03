import {test} from 'node:test';import assert from 'node:assert/strict';import {ageFromBirthdate} from '../src/lib/ageConfirmation.js';
test('birthdate validation uses the full birthday and rejects invalid/future dates',()=>{
 const today=new Date(2026,11,3);
 assert.equal(ageFromBirthdate('2008-12-03',today),18);
 assert.equal(ageFromBirthdate('2008-12-04',today),17);
 assert.equal(ageFromBirthdate('2000-02-29',today),26);
 for(const date of ['2026-12-04','2008-02-30','2008-13-01','','1899-01-01'])assert.equal(ageFromBirthdate(date,today),null);
});
