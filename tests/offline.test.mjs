import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFile,access} from 'node:fs/promises';
const script=await readFile(new URL('../app/sw.js',import.meta.url),'utf8');
test('the offline worker preloads existing files, respects the site path and serves cached navigation without fetch',async()=>{
  const root='https://example.test/giroverbale/';
  const hooks={}, byURL=new Map(), names=['other-app:1','giroverbale:/giroverbale/:old'];
  const store={match:async q=>byURL.get(typeof q==='string'?q:q.url),addAll:async urls=>{
    for(const url of urls){const file=url.slice(root.length)||'index.html';await access(new URL('../app/'+file,import.meta.url));byURL.set(url,{cached:file});}
  }};
  let network=0;
  vm.runInNewContext(script,{URL,caches:{open:async()=>store,keys:async()=>[...names],delete:async name=>names.splice(names.indexOf(name),1)},
    self:{location:{href:root+'sw.js'},clients:{claim:async()=>{}},addEventListener:(name,fn)=>hooks[name]=fn},
    fetch:()=>{network++;throw Error('offline');}});
  let result;
  hooks.install({waitUntil:p=>{result=p;}});await result;
  hooks.activate({waitUntil:p=>{result=p;}});await result;
  assert.deepEqual(names,['other-app:1']);
  hooks.fetch({request:{method:'GET',mode:'navigate',url:root},respondWith:p=>{result=p;}});
  assert.deepEqual(await result,{cached:'index.html'});
  hooks.fetch({request:{method:'GET',mode:'cors',url:root+'main.mjs'},respondWith:p=>{result=p;}});
  assert.deepEqual(await result,{cached:'main.mjs'});
  hooks.fetch({request:{method:'GET',mode:'cors',url:'https://example.test/other/'},respondWith:()=>assert.fail('wrong scope')});
  assert.equal(network,0);
});
