import {STATUS,LIMIT,makeReport,counts,parseTemplate,parseBackup,mergeBackup,localDate,csvReport} from './model.mjs';
import {templates as defaults} from './templates.mjs';
const $=q=>document.querySelector(q);
const app=$('#app'), paper=$('#paper'), banner=$('#banner'), live=$('#live');
const storageKey='giroverbale:en:v1:'+new URL('./',location.href).pathname;
const backup=value=>({kind:'giroverbale-backup',version:1,reports:value.reports,templates:value.templates});
let pendingSave = 0;
let db={reports:[],templates:[]}, storageWarning='', loadBlocked=false, unsaved=false, active=null, screen='home', filter='all';
const say=t=>{live.textContent='';requestAnimationFrame(()=>live.textContent=t);};
function inform() {
  banner.hidden=!storageWarning; banner.textContent=storageWarning;
}
try {
  const raw=localStorage.getItem(storageKey);
  if(raw) {
    try {db=parseBackup(JSON.parse(raw));}
    catch {loadBlocked=true;storageWarning='The local archive could not be read. Existing data will not be overwritten.';}
  }
} catch {storageWarning='Local storage is unavailable. Export a backup before closing this page.';}
inform();
function save() {
  clearTimeout(pendingSave); pendingSave=0;
  try {
    if(loadBlocked) throw Error();
    const json=JSON.stringify(backup(db));
    if(new Blob([json]).size>LIMIT) throw Error();
    localStorage.setItem(storageKey,json);
    storageWarning='';unsaved=false;inform();return true;
  } catch {
    unsaved=true;storageWarning='Changes are not saved to this device. Export a backup before closing this page.';inform();return false;
  }
}
document.addEventListener('visibilitychange',()=>{if(document.hidden && pendingSave) save();});
window.addEventListener('beforeunload',event=>{
  if(pendingSave) save();
  if(unsaved){event.preventDefault();event.returnValue='';}
});
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const dateText=v=>v?new Intl.DateTimeFormat('en',{dateStyle:'long',timeZone:'UTC'}).format(new Date(v+'T00:00:00Z')):'';
const statuses={ok:'✓',check:'!',na:'—'};
const marker=t=>'<span class="marker" aria-hidden="true">'+t+'</span>';
const slug=t=>(t.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'inspection');
const renderHeader=(title,desc,extra='')=>`<div class="page-head"><div><h1>${esc(title)}</h1><p class="lead">${esc(desc)}</p></div>${extra}</div>`;
const btn=(label,action,style='ghost',other='')=>`<button type="button" class="btn ${style}" data-action="${action}" ${other}>${esc(label)}</button>`;
function download(content, name, mime) {
  const url=URL.createObjectURL(new Blob([content],{type:mime}));
  const a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),30_000);
}
function downloadBackup(){
  download(JSON.stringify(backup(db)),'field-checklist-backup-'+localDate()+'.json','application/json');say('Backup exported.');
}
function go(next, focus=true) {
  screen=next;render();if(focus){window.scrollTo(0,0);app.focus();}
}
function overview(){
  const entries=[...db.reports].sort((a,b)=>b.updated.localeCompare(a.updated));
  return renderHeader('Your inspections','From a checklist to a report, even offline.',btn('+ New inspection','new','primary'))+
  `<div class="home-grid"><section class="panel records"><h2>Local archive <span class="count">${entries.length}</span></h2>
  ${entries.length?'<div class="record-list">'+entries.map(r=>{
    const c=counts(r);
    return `<article class="record"><div><h3>${esc(r.title)}</h3><p>${esc([dateText(r.date),r.site].filter(Boolean).join(' · '))}</p><small>${c.done}/${c.total} answered · ${c.check} to review</small></div>
    ${btn('Open','open','ghost','data-id="'+esc(r.id)+'" aria-label="Open '+esc(r.title)+'"')}</article>`;
  }).join('')+'</div>':`<div class="empty"><img src="./icons/icon.svg" width="56" alt=""><h3>Start your next inspection here</h3><p>Start with a built-in template or use your own checklist.</p>${btn('Try an example','demo','ghost')}</div>`}</section>
  <aside class="panel intro"><h2>Take it into the field</h2><ol><li>Choose a checklist.</li><li>Record results, notes and actions.</li><li>Print or save the report.</li></ol><p>Inspections stay in this browser profile. Export a backup to keep or move them.</p>${btn('Open data & templates','data','link')}</aside></div>`;
}
const field=(label,key,type='text',value='',limit=120,extra='')=>`<label class="field"><span>${label}</span><input name="${key}" type="${type}" value="${esc(value)}" ${type==='text'?'maxlength="'+limit+'"':''} ${extra}></label>`;
function form(){
  const all=[...defaults,...db.templates];
  return btn('Back to inspections','home','link')+renderHeader('New inspection','Choose a template and enter the inspection details.')+
  `<form id="new-form" class="panel editor"><div class="form-grid">
    ${field('Title','title','text','',120,'required placeholder="e.g. North workshop walk-through"')}
    ${field('Location / site','site','text','',160,'placeholder="Optional"')}
    ${field('Inspection date','date','date',localDate(),0,'required')}
    ${field('Prepared by','author','text','',120,'placeholder="Optional"')}
    </div><fieldset class="template-options"><legend>Checklist</legend>
    ${all.map((t,i)=>`<label class="tpl"><input name="template" type="radio" value="${i}" ${i===0?'checked':''}><span><strong>${esc(t.name)}</strong><small>${esc(t.summary||'Custom template')} · ${t.items.length} checks</small></span></label>`).join('')}
    </fieldset><div class="form-actions"><button class="btn primary" type="submit">Start inspection</button></div></form>`;
}
function getActive(){return db.reports.find(r=>r.id===active);}
function badge(status){return `<span class="badge ${status||'empty'}">${esc(STATUS[status]||'Unanswered')}</span>`;}
function rich(label,key,val,i,limit,kind='textarea') {
  const attr=`data-field="${key}" data-index="${i}" ${kind==='date'?'':'maxlength="'+limit+'"'}`;
  return `<label class="field"><span>${label}</span>${kind==='textarea'?`<textarea rows="2" ${attr}>${esc(val)}</textarea>`:`<input type="${kind}" ${attr} value="${esc(val)}">`}</label>`;
}
function row(x,i){
  return `<article class="inspection-item" id="question-${i}">
    <div class="question"><span class="q-num">${String(i+1).padStart(2,'0')}</span><h3 id="ql-${i}">${esc(x.label)}</h3></div>
    <div class="statuses" role="group" aria-labelledby="ql-${i}">${Object.entries(STATUS).map(([k,name])=>`<button type="button" class="choice ${k}" aria-pressed="${x.status===k}" data-action="status" data-key="${k}" data-index="${i}">${marker(statuses[k])}${name}</button>`).join('')}</div>
    ${rich('Note (optional)','note',x.note,i,1800)}
    ${x.status==='check'||x.action||x.owner||x.due?`<div class="action-box"><h4>Follow-up action</h4>${rich('What to do','action',x.action,i,400,'text')}<div class="form-grid">${rich('Owner','owner',x.owner,i,120,'text')}${rich('Due date','due',x.due,i,0,'date')}</div></div>`:''}</article>`;
}
function edit(){
  const r=getActive();if(!r)return overview();
  const c=counts(r);
  const items=r.items.map((x,i)=>[x,i]).filter(([x])=>filter==='all'||(filter==='empty'?!x.status:x.status===filter));
  let prev='';
  const body=items.map(([x,i])=>{
    const title=x.group!==prev?`<h2 class="group-label">${esc(x.group)}</h2>`:'';
    prev=x.group;return title+row(x,i);
  }).join('');
  return btn('Back to inspections','home','link')+renderHeader(r.title,[dateText(r.date),r.site,r.author].filter(Boolean).join(' · '),btn('Edit details','details','ghost'))+
   `<div class="edit-grid"><section class="checks"><div class="filter-row">${[['all','All'],['empty','Unanswered'],['check','Needs review']].map(([key,title])=>btn(title,'filter','filter','data-key="'+key+'" aria-pressed="'+(key===filter)+'"')).join('')}</div>
    ${body||'<div class="panel"><p>No checks match this filter.</p></div>'}
    <section class="panel concluding"><h2>Final note</h2>${rich('General observations','summary',r.summary,-1,2500)}</section></section>
    <aside class="side"><section class="panel progress"><h2>Progress</h2><p class="big">${c.done}<span> / ${c.total}</span></p><progress value="${c.done}" max="${c.total}" aria-label="Checks answered"></progress><dl><div><dt>OK</dt><dd>${c.ok}</dd></div><div><dt>Needs review</dt><dd>${c.check}</dd></div><div><dt>N/A</dt><dd>${c.na}</dd></div><div><dt>Unanswered</dt><dd>${c.empty}</dd></div></dl></section>
    <section class="panel"><h2>Report</h2><p>${c.empty?'Unanswered checks remain visible in the report.':'Every check has an answer.'}</p>
    ${btn('Preview report','report','primary full')}${btn('Export CSV','csv','ghost full')}
    </section><div class="bottom-actions">${btn('Delete inspection','delete','danger link')}</div></aside></div>
    <div class="mobile-bar"><span>${c.done}/${c.total} answered</span>${btn('Report','report','primary compact')}</div>`;
}
function detailForm(r){
  return btn('Back to inspection','edit','link')+renderHeader('Inspection details','Existing answers stay with this report.')+
    `<form id="detail-form" class="panel editor"><div class="form-grid">${field('Title','title','text',r.title,120,'required')}
    ${field('Location / site','site','text',r.site,160)}${field('Inspection date','date','date',r.date,0,'required')}
    ${field('Prepared by','author','text',r.author)}</div><div class="form-actions"><button class="btn primary">Save details</button></div></form>`;
}
function reportBody(r){
  const c=counts(r);
  return `<div class="report-brand">FIELD INSPECTION REPORT</div><h1>${esc(r.title)}</h1><p class="report-meta">${esc([dateText(r.date),r.site,r.author].filter(Boolean).join(' · '))}</p>
    <p class="report-count">${c.ok} OK · ${c.check} to review · ${c.na} not applicable · ${c.empty} unanswered</p>
    ${c.empty?'<p class="incomplete"><strong>Incomplete report:</strong> Some checks are unanswered.</p>':''}
    <ol class="report-lines">${r.items.map(x=>`<li><div class="report-row"><div><small>${esc(x.group)}</small><strong>${esc(x.label)}</strong></div>${badge(x.status)}</div>
       ${x.note?`<p class="multiline"><b>Note:</b> ${esc(x.note)}</p>`:''}
       ${x.action||x.owner||x.due?`<p class="multiline"><b>Action:</b> ${esc([x.action,x.owner&&'Owner: '+x.owner,x.due&&'Due: '+dateText(x.due)].filter(Boolean).join(' · '))}</p>`:''}
    </li>`).join('')}</ol>
    ${r.summary?`<h2>General observations</h2><p class="multiline">${esc(r.summary)}</p>`:''}
    <p class="report-footer">Template: ${esc(r.template)}. Working notes, not a certificate of compliance.</p>`;
}
function reportView(){
  const r=getActive();
  return btn('Back to checks','edit','link')+renderHeader('Preview report','Print on paper or choose “Save as PDF” in the print dialog.',btn('Print / PDF','print','primary'))+
    `<article class="report-preview">${reportBody(r)}</article>`;
}
function dataView(){
  return btn('Back to inspections','home','link')+renderHeader('Data & templates','Files are processed on this device. The app does not upload content. On shared project hosting, use synthetic data only.')+
    `<div class="home-grid"><section class="panel"><h2>Inspection backups</h2><p>Your browser can erase local data. Export a JSON copy before changing devices. Exported reports are not encrypted.</p><div class="form-actions">${btn('Export JSON backup','backup','primary')}</div>
    <label class="field file"><span>Import JSON backup</span><input id="import-backup" type="file" accept=".json,application/json"></label><p class="muted">Imports add copies without overwriting existing inspections.</p></section>
    <section class="panel"><h2>Custom checklists</h2><p>Start from a JSON template or make one from a list. Existing reports will not change.</p><div class="form-actions">${btn('Create checklist','template','primary')}${btn('Download sample template','sample','ghost')}</div>
    <label class="field file"><span>Import JSON checklist</span><input id="import-template" type="file" accept=".json,application/json"></label>
    ${db.templates.length?`<ul class="custom-list">${db.templates.map((t,i)=>`<li><strong>${esc(t.name)}</strong> ${btn('Download','tpl-export','link','data-index="'+i+'"')} ${btn('Remove','tpl-delete','danger link','data-index="'+i+'"')}</li>`).join('')}</ul>`:''}
    </section><section class="panel"><h2>Clear local data</h2><p>Delete all inspections and custom templates from this browser. Download a backup first if you need to keep them.</p>${btn('Clear local data','wipe','danger link')}</section></div><p class="muted">Works offline after the first online load. Installation depends on your browser. Built-in templates are examples, not compliance checks.</p>`;
}
function templateForm(){
  return btn('Back to data & templates','data','link')+renderHeader('Create a checklist','Write one check per line. You can share the JSON template later.')+
    `<form id="template-form" class="panel editor">${field('Template name','name','text','',100,'required')}<label class="field"><span>Checks (one per line)</span><textarea rows="8" name="items" maxlength="36500" required placeholder="e.g. Is the passage clear?"></textarea></label><div class="form-actions"><button class="btn primary">Save template</button></div></form>`;
}
function render(){
  const fn={home:overview,new:form,edit,report:reportView,data:dataView,details:()=>detailForm(getActive()),template:templateForm}[screen];
  app.innerHTML=fn();
}
function add(r) {
  if(db.reports.length>=250){alert('The local archive is full. Export a backup and remove inspections you no longer need here.');return;}
  db.reports.push(r);save();active=r.id;filter='all';go('edit');
}
function sample(){
  download(JSON.stringify(defaults[0],null,2),'field-checklist-sample.json','application/json');
}
let offlineReady=false;
function network(){
  $('#network').textContent=!navigator.onLine?'Offline · Local data':(offlineReady?'Offline ready · Local data':'Data on this device');
}
window.addEventListener('online',network);window.addEventListener('offline',network);network();
if('serviceWorker' in navigator){
  navigator.serviceWorker.register('./sw.js').then(()=>navigator.serviceWorker.ready).then(()=>{offlineReady=true;network();}).catch(()=>{});
}
$('#home').addEventListener('click',()=>go('home'));
$('#data').addEventListener('click',()=>go('data'));
app.addEventListener('click',event=>{
  const b=event.target.closest('button[data-action]');if(!b)return;
  const {action,key,id,index}=b.dataset,i=Number(index),r=getActive();
  switch(action){
    case 'home':case 'new':case 'data':case 'edit':case 'report':case 'details':case 'template': go(action);break;
    case 'demo':{
      const d=makeReport(defaults[0],{title:'Sample · Workshop walk-through',site:'Demo site'});
      Object.assign(d.items[1],{status:'check',note:'A box is partly blocking the passage.',action:'Clear the passage',owner:'Workshop lead'});
      d.items[0].status='ok';d.items[2].status='na';add(d);break;
    }
    case 'open':active=id;filter='all';go('edit');break;
    case 'filter':filter=key;render();app.querySelector(`[data-action="filter"][data-key="${key}"]`)?.focus();break;
    case 'status':{
      const x=r.items[i];x.status=x.status===key?'':key;r.updated=new Date().toISOString();
      const saved=save();render();
      (app.querySelector(`[data-action="status"][data-index="${i}"][data-key="${key}"]`)||app.querySelector('[data-action="filter"][aria-pressed="true"]'))?.focus({preventScroll:true});
      say((STATUS[x.status]||'Answer cleared')+(saved?' · saved.':' · not saved.'));break;
    }
    case 'print':paper.innerHTML=reportBody(r);window.print();break;
    case 'csv':download(csvReport(r),slug(r.title)+'.csv','text/csv;charset=utf-8');break;
    case 'delete':if(confirm('Delete this inspection from this browser? This cannot be undone.')){db.reports=db.reports.filter(x=>x.id!==active);save();active=null;go('home');}break;
    case 'backup':downloadBackup();break;
    case 'wipe':
      if(confirm('Permanently delete all inspections and custom templates from this browser?')) {
        try { localStorage.removeItem(storageKey); } catch { alert('Local data could not be cleared. Use this browser’s site-data settings.'); break; }
        clearTimeout(pendingSave); pendingSave=0; db={reports:[],templates:[]}; active=null; loadBlocked=false; unsaved=false; storageWarning=''; inform(); render(); say('Local data cleared.');
      }
      break;
    case 'sample':sample();break;
    case 'tpl-export':download(JSON.stringify(db.templates[i],null,2),slug(db.templates[i].name)+'.json','application/json');break;
    case 'tpl-delete':if(confirm('Remove this template? Existing reports will not change.')){db.templates.splice(i,1);save();go('data');}break;
  }
});
app.addEventListener('input',event=>{
  const el=event.target,key=el.dataset.field;if(!key)return;
  const r=getActive(),i=Number(el.dataset.index);
  if(i<0)r.summary=el.value;else r.items[i][key]=el.value;
  r.updated=new Date().toISOString();unsaved=true;clearTimeout(pendingSave);pendingSave=setTimeout(save,300);
});
app.addEventListener('submit',event=>{
  event.preventDefault();
  const f=event.target,d=Object.fromEntries(new FormData(f));
  if(f.id==='new-form'){if(!d.title.trim()){f.elements.title.focus();return;}add(makeReport([...defaults,...db.templates][Number(d.template)],d));}
  if(f.id==='detail-form'){
    if(!d.title.trim()){f.elements.title.focus();return;}
    Object.assign(getActive(),{title:d.title.trim(),site:d.site.trim(),date:d.date,author:d.author.trim(),updated:new Date().toISOString()});save();go('edit');
  }
  if(f.id==='template-form'){
    try {
      if(db.templates.length>=50)throw Error('The limit of 50 custom templates has been reached.');
      db.templates.push(parseTemplate({kind:'giroverbale-template',version:1,name:d.name,items:d.items.split(/\r?\n/).map(x=>x.trim()).filter(Boolean).map(label=>({label}))}));
      save();go('data');say('Checklist added.');
    }catch(e){alert(e.message);}
  }
});
app.addEventListener('change',async event=>{
  const el=event.target,file=el.files?.[0];if(!file)return;
  try {
    if(file.size>LIMIT) throw Error('The file exceeds the 2 MB limit.');
    const data=JSON.parse(await file.text());
    if(el.id==='import-backup'){
      const merged=mergeBackup(db,parseBackup(data));
      if(merged.reports.length>250||merged.templates.length>50)throw Error('Merging would exceed the local archive limits.');
      db=merged;
    }else if(el.id==='import-template'){
      if(db.templates.length>=50)throw Error('The limit of 50 custom templates has been reached.');
      db=mergeBackup(db,{reports:[],templates:[parseTemplate(data)]});
    }else return;
    save();render();say('Import complete.');
  } catch(e){alert('Import failed: '+e.message);el.value='';}
});
render();
