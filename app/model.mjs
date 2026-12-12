export const STATUS = { ok:'OK', check:'Needs review', na:'N/A' };
export const SCHEMA = 1;
export const LIMIT = 2_000_000;
const clean = (x,n=200) => typeof x === 'string' ? x.trim().slice(0,n) : '';
const editable = (x,n=200) => typeof x === 'string' ? x.slice(0,n) : '';
const day = x => typeof x === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x || '') && Number.isFinite(Date.parse(x)) && new Date(x).toISOString().slice(0,10) === x ? x : '';
export function localDate(d=new Date()) {
  return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
}
const uid = () => globalThis.crypto.randomUUID?.() || Array.from(globalThis.crypto.getRandomValues(new Uint8Array(16)), x=>x.toString(16).padStart(2,'0')).join('');
export function parseTemplate(x) {
  if (x?.kind !== 'giroverbale-template' || x.version !== SCHEMA) throw Error('Unsupported checklist format (version 1 required).');
  const name=clean(x.name,100);
  if (!name || !Array.isArray(x.items) || !x.items.length || x.items.length>100) throw Error('Provide a name and 1 to 100 checks.');
  const items=x.items.map(k=>{
    const label=clean(k?.label,360);
    if (!label) throw Error('Every check must have a label.');
    return { label, group: clean(k.group,70) || 'Checks' };
  });
  return {kind:'giroverbale-template',version:SCHEMA,name,summary:clean(x.summary,240),items};
}
export function makeReport(t, details={}, now=new Date()) {
  const tpl=parseTemplate(t);
  return {id:uid(),title:clean(details.title,120)||tpl.name,site:clean(details.site,160),
    date:day(details.date)||localDate(now),author:clean(details.author,120),template:tpl.name,
    created:now.toISOString(), updated:now.toISOString(), summary:'',
    items:tpl.items.map(x=>({...x,status:'',note:'',action:'',owner:'',due:''}))};
}
export function parseReport(x) {
  if (!x || typeof x.id !== 'string' || !/^[a-z0-9-]{8,70}$/i.test(x.id||'') || !clean(x.title,120) || !day(x.date) ||
      !Array.isArray(x.items) || !x.items.length || x.items.length>100) throw Error('Invalid inspection in the backup.');
  return {id:x.id,title:clean(x.title,120),site:editable(x.site,160),date:x.date,author:editable(x.author,120),
    template:clean(x.template,100),summary:editable(x.summary,2500),created:clean(x.created,40),updated:clean(x.updated,40),
    items:x.items.map(k=>{
      if(!clean(k?.label,360) || !['','ok','check','na'].includes(k.status)) throw Error('Invalid check in the backup.');
      return {label:clean(k.label,360),group:clean(k.group,70)||'Checks',status:k.status,
        note:editable(k.note,1800),action:editable(k.action,400),owner:editable(k.owner,120),due:day(k.due)};
    })};
}
export function parseBackup(value) {
  if(value?.kind !== 'giroverbale-backup' || value.version!==SCHEMA ||
     !Array.isArray(value.reports)||value.reports.length>250 || !Array.isArray(value.templates)||value.templates.length>50) {
    throw Error('Unsupported or oversized backup.');
  }
  return {reports:value.reports.map(parseReport),templates:value.templates.map(parseTemplate)};
}
export function mergeBackup(current, imported) {
  const reports=[...current.reports], templates=[...current.templates];
  for(const record of imported.reports) {
    if(reports.some(r=>r.id===record.id && JSON.stringify(r)===JSON.stringify(record))) continue;
    reports.push(reports.some(r=>r.id===record.id)?{...record,id:uid()}:record);
  }
  for(const t of imported.templates) if(!templates.some(existing=>JSON.stringify(existing)===JSON.stringify(t))) templates.push(t);
  return {reports,templates};
}
export function counts(report) {
  const out={ok:0,check:0,na:0,empty:0,total:report.items.length};
  for(const item of report.items) out[item.status || 'empty']++;
  return {...out, done:out.total-out.empty};
}
export function csvReport(report) {
  const cell=v=>{
    let s=String(v??'');
    if (/^[\s\u0000-\u001F\u200B-\u200F\u202A-\u202E\u2060-\u206F]*[=+\-@＝＋－＠]|^[\t\r\n]/u.test(s)) s="'"+s;
    return '"'+s.replaceAll('"','""')+'"';
  };
  return '\uFEFF'+[
    ['Title','Date','Location','Prepared by','Section','Check','Result','Note','Action','Owner','Due'],
    ...report.items.map(x=>[report.title,report.date,report.site,report.author,x.group,x.label,
      STATUS[x.status]||'Unanswered',x.note,x.action,x.owner,x.due])
  ].map(row=>row.map(cell).join(';')).join('\r\n')+'\r\n';
}
