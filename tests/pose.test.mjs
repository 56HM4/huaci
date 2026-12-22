import A from 'node:assert/strict';
import {specs} from '../public/pose-terms.js';
import {emptyDraft,defaultSlot,savePose,enqueue,bindings,inspectDraft,draftOutput} from '../public/pose-model.js';
const make=()=>({...emptyDraft(),people:[{id:0,label:'A'},{id:1,label:'B'},{id:2,label:'C'}],nextPerson:3});
const spec=row=>specs.find(s=>s.row===row);
const restored=d=>{const r=inspectDraft(JSON.stringify(d));A.deepEqual(r.issues,[],JSON.stringify(r.issues));return r.draft};
A.equal(specs.length,58);
for(const s of specs){
 const opts=s.slot?[defaultSlot(s),...s.options.slice(1).map(o=>({kind:'preset',key:o.key,zh:o.zh,en:o.en})),{kind:'custom',zh:'自填物',en:'custom prop'},{kind:'custom',zh:'没有英文'},...(s.omitted?[{kind:'none'}]:[])]:[null];
 for(const opt of opts){
  const d=make();enqueue(d,s,{person:1,to:2,slot:opt,view:true});
  const after=restored(d);
  for(const l of ['zh','en'])for(const f of ['plain','A','B']){
   const t=draftOutput(after,l,f);A.equal(t,draftOutput(d,l,f));A(t.trim()&&!/\{(?:物|slot|from|to)\}|atlas\.pose\./.test(t),s.row+' bad text: '+t);
   if(opt?.kind==='custom')A(t.includes(opt[l]||opt.zh),s.row);
  }
 }
}
const d=make(),s=spec('D07');enqueue(d,s,{person:1,to:0,view:true});let bs=bindings(d,s);A.deepEqual(bs[0],{from:1,to:0,action:true,view:true,slot:null});
savePose(d,s,{person:0,to:1,view:false},bs[0]);A.equal(d.relations.length,1);A.match(draftOutput(d),/人物 A 向前迈步/);
savePose(d,s,{person:1,to:2,view:true});bs=bindings(d,s);A.equal(bs.length,2);
A.throws(()=>savePose(d,s,{person:1,to:2},bs[0]));A.equal(bindings(d,s).length,2);
const symmetric=spec('D06');enqueue(d,symmetric,{person:0,to:1});enqueue(d,symmetric,{person:1,to:0});A.equal(bindings(d,symmetric).length,1);
const x=make();savePose(x,spec('D14'),{person:1,to:2,action:false,view:true});x.people[2].inScene=false;A.match(draftOutput(x,'en'),/Camera: .*Person B.*Person C/);
const custom={kind:'custom',zh:'旅行杂志',en:'travel magazine'};
const z=make();savePose(z,spec('P08'),{person:1,slot:custom,view:true});A((draftOutput(z,'en').match(/travel magazine/g)||[]).length===2);
z.people[1].inScene=false;A(!draftOutput(z).includes('人物 B：'));A(draftOutput(z).includes('画面机位：'));
const legacy=make();legacy.version=4;const p=spec('P08');
legacy.items=[{id:p.id,person:1,zh:p.text.zh.replace('书','旅行杂志'),en:p.text.en.replace('book','travel magazine'),poseSlots:{prop:custom}},{id:p.camera.id,person:0,zh:p.camera.zh,en:p.camera.en}];
const migrated=restored(legacy);A.equal(migrated.version,5);A.equal(migrated.items[0].en,legacy.items[0].en);A.match(migrated.items[1].en,/travel magazine/);A.deepEqual(restored(migrated).items,migrated.items);
for(const row of ['P01','P24','D06','D14']){
 const s=spec(row),d=make();d.version=4;if(s.kind==='relation')d.relations=[s,s.camera].map((part,i)=>({id:'s'+i,termId:part.id,from:1,to:2,mode:'directed'}));else{let slot=row==='P24'?defaultSlot(s):null;d.items=[{id:s.id,person:0,poseSlots:slot?{prop:slot}:{},zh:s.text.zh.replace('从布下钻过','从下方钻过'),en:s.text.en}]}
 const after=restored(d);A.equal(bindings(after,s).length,1);restored(after);
}
const ab=make();enqueue(ab,spec('D10'),{person:1,to:2});A.match(draftOutput(ab,'en'),/A step behind and to the side, Person C watches Person B/);
const corrupted=structuredClone(z);corrupted.items[0].poseSlots.prop.bogus='no';A(inspectDraft(corrupted).fatal);
for(const row of ['P06','D18']){
 const s=spec(row),d=make();const val={...custom,support:{kind:'custom',zh:'替换二',en:'second choice'}};savePose(d,s,{person:1,to:2,slot:val,view:true});
 const after=restored(d);A.deepEqual(bindings(after,s)[0].slot,val);for(const lang of ['zh','en']){
  const out=draftOutput(after,lang);A(out.includes(val[lang]));A(out.includes(val.support[lang]));if(row==='P06')A.equal(out.split(val.support[lang]).length,3)
 }
 const prev=bindings(after,s)[0];savePose(after,s,{person:1,to:2,slot:{...defaultSlot(s),support:val.support},view:true},prev);
 A(!draftOutput(after,'en').includes('travel magazine'));A(draftOutput(after,'en').includes('second choice'));
 const b=bindings(after,s)[0];savePose(after,s,{person:1,to:1,slot:{kind:'custom',zh:''},action:false,view:false},b);A.equal(bindings(after,s).length,0)
}
const multi=structuredClone(legacy);multi.items.push({...multi.items[0],person:2});const kept=restored(multi);
const unbound=bindings(kept,p).find(i=>i.view);A.equal(unbound.from,null);A(!unbound.action);A.deepEqual(bindings(restored(kept),p),bindings(kept,p));
savePose(kept,p,{person:null,action:false,view:true,slot:custom},unbound);A.match(draftOutput(kept,'en'),/Camera: .*travel magazine/);
console.log('OK:',specs.length,'poses;',specs.filter(s=>s.slot).length,'replaceable props; all presets/custom/omissions, previous bindings, camera ownership, old v4, import/export and invalid input');

