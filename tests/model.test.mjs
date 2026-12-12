import test from 'node:test';
import assert from 'node:assert/strict';
import {makeReport,counts,parseTemplate,parseReport,parseBackup,mergeBackup,csvReport} from '../app/model.mjs';
import {templates} from '../app/templates.mjs';
const date=new Date(2026,11,12,10);
const create=()=>makeReport(templates[0],{title:'Giro prova',site:'Sede demo'},date);
const wrap=(reports=[],templates=[])=>({kind:'giroverbale-backup',version:1,reports,templates});
test('all bundled checklists validate and initialize unanswered',()=>{
  for(const t of templates){
    assert.deepEqual(parseTemplate(t),t);
    const r=makeReport(t,{},date);
    assert.equal(r.date,'2026-12-12');assert.equal(counts(r).empty,t.items.length);
  }
});
test('invalid dates fall back; malicious or malformed shapes cannot become controls',()=>{
  assert.equal(makeReport(templates[0],{date:'2026-02-31'},date).date,'2026-12-12');
  assert.throws(()=>parseTemplate({...templates[0],items:[{label:' '}]}));
  assert.throws(()=>parseTemplate({...templates[0],version:99}));
});
test('draft statuses and actions are counted and preserved',()=>{
  const r=create();r.items[0].status='ok';Object.assign(r.items[1],{status:'check',owner:'Team demo',due:'2026-12-13',note:'Riga 1\nRiga 2'});r.items[2].status='na';
  assert.deepEqual(counts(r),{ok:1,check:1,na:1,empty:3,total:6,done:3});
  assert.deepEqual(parseBackup(JSON.parse(JSON.stringify(wrap([r])))).reports[0],r);
});
test('rejects unknown status, malformed dates and invalid backup shapes',()=>{
  const r=create();r.items[0].status='approved';
  assert.throws(()=>parseReport(r));assert.throws(()=>parseReport({...create(),date:'2026-02-31'}));
  assert.throws(()=>parseBackup({...wrap(),version:81}));assert.throws(()=>parseBackup({...wrap(),reports:{}}));
});
test('merge skips duplicates and preserves distinct content with colliding IDs',()=>{
  const r=create(), input={reports:[r],templates:[templates[0]]};
  const merged=mergeBackup(input,{reports:[r,{...r,title:'Altra copia'}],templates:[templates[0]]});
  assert.equal(merged.reports.length,2);assert.notEqual(merged.reports[1].id,r.id);
  assert.equal(merged.reports[0].title,'Giro prova');assert.equal(merged.templates.length,1);
});
test('CSV escapes formula prefixes, quotes and multiline text',()=>{
  const r=create();r.items[0].note='  =1+1';r.items[1].note='A "B";\nC';r.items[2].note='\tTEST';
  const csv=csvReport(r);assert.equal(csv[0],'\uFEFF');
  assert.ok(csv.includes("\"'  =1+1\""));assert.ok(csv.includes('"A ""B"";\nC"'));assert.ok(csv.includes("\"'\tTEST\""));
  assert.ok(csv.includes('Unanswered'));
});
