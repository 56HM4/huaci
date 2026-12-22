// Display-only: report sources without translating, rewriting, or persisting text.
import {attributeFields,participates,activeItems,targetLabel} from './draft-entities.js';
import {specs} from './pose-terms.js';
import {bindings,sentence} from './pose-model.js';
const hasHan=s=>typeof s==='string'&&/\p{Script=Han}/u.test(s);
const fallback=v=>!v?.en&&hasHan(v?.zh);
const fields=new Map(attributeFields.map(([key,name])=>[key,name]));
export function englishOutputNotes(d,map,output){
 if(!output)return [];
 const notes=[],people=new Set(),who=t=>targetLabel(t,d,map);
 for(const p of d.people)if(p.inScene===true)people.add(p.id);
 for(const o of d.objects){
  const target={kind:'object',id:o.id};if(!participates(target,d))continue;
  people.add(o.person);
  if(!o.termId&&fallback(o.name))notes.push({label:who(target)+' · 名称',text:o.name.zh,target,field:'object-name'});
 }
 for(const a of d.attributes){
  if(!participates(a.target,d))continue;if(a.target.kind==='person')people.add(a.target.id);
  if(fallback(a.value))notes.push({label:who(a.target)+' · '+fields.get(a.key),text:a.value.zh,target:a.target,field:'attr',key:a.key});
 }
 for(const x of activeItems(d,map)){
  if(x.target?.kind==='person')people.add(x.target.id);else if(!x.target&&map.get(x.id)?.category==='person')people.add(x.person);
 }
 for(const r of d.relations)if([r.from,r.to].every(id=>participates({kind:'person',id},d))&&(!r.object||participates({kind:'object',id:r.object},d))){people.add(r.from);people.add(r.to);}
 for(const [i,p] of d.panels.entries()){
  if(p.person!==undefined&&!participates({kind:'person',id:p.person},d))continue;
  people.add(p.person);
  if(fallback(p.content))notes.push({label:'第 '+(i+1)+' 格 · 内容',text:p.content.zh,target:{kind:'scene'},field:'panel',key:p.id});
 }
 if(d.version>=4)for(const s of specs)for(const b of bindings(d,s)){
  const action=b.action&&[b.from,b.to].every(id=>id==null||participates({kind:'person',id},d));
  if(!action&&!b.view)continue;
  if(action||s.kind==='relation'){people.add(b.from);people.add(b.to);}
  for(const [i,v] of [b.slot,b.slot?.support].entries()){
   if(v?.kind!=='custom'||!fallback(v))continue;
   if(!(action&&sentence(s,b.slot,'en').includes(v.zh)||b.view&&sentence(s,b.slot,'en',true).includes(v.zh)))continue;
   notes.push({label:s.label+' · '+(i?s.support.slotLabel:s.slotLabel),text:v.zh,pose:{id:s.row,owner:b.from,to:b.to,focus:i?'en2':'en'}});
  }
 }
 for(const p of d.people)if(people.has(p.id)&&hasHan(p.label)&&output.includes('Person '+p.label))
  notes.push({label:'人物名称（中英共用，可保留）',text:p.label,target:{kind:'person',id:p.id},field:'person-label'});
 return notes;
}
export function showEnglishNotes(node,notes,openList){
 node.replaceChildren();node.hidden=!notes.length;
 if(!notes.length)return;
 const button=document.createElement('button');button.type='button';
 button.textContent='英文保留原文 · 查看 '+notes.length+' 个字段';button.onclick=()=>openList(notes);node.append(button);
}
