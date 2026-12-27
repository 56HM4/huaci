import {inspectDraft as inspectPublished,draftOutput as outputPublished,selectionKey,termMap} from './core.js';
import {publicDefaults20261205} from './dictionary-defaults-20261205.js';
// Prior dual-person drafts saved the relation, not its wording. Only a new
// D07 action opts into the revised line; the camera is unchanged.
const handTurn='atlas.pose.D07';
const legacyHandTurn=lang=>publicDefaults20261205['pose-card.D07'][lang].replace(/\b[AB]\b/g,a=>a==='A'?'{from}':'{to}');
import {participates} from './draft-entities.js';
import {specs,additions} from './pose-terms.js';
for(const t of additions){if(termMap.has(t.id))throw Error('姿态 ID 重复：'+t.id);termMap.set(t.id,t)}
export * from './core.js';
const byId=new Map(specs.flatMap(s=>[[s.id,s],[s.camera.id,s]]));
const require=(ok,msg)=>{if(!ok)throw Error(msg)};
const valid=s=>typeof s==='string'&&s.trim().length>0&&s.length<=180;
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const fields=(o,keys)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).every(k=>keys.includes(k));
const preset=o=>({kind:'preset',key:o.key,zh:o.zh,en:o.en});
export const defaultSlot=s=>s.slot?preset(s.options[0]):null;
export function checkedSlot(s,v){
 if(s.support&&v&&own(v,'support')){
  const {support,...main}=v;const val=checkedSlot(s,main),second=checkedSlot(s.support,support);
  return second.kind==='preset'&&second.key==='0'?val:{...val,support:second}
 }
 if(!s.slot){require(!v,'此动作没有可替换位置');return null}
 if(v?.kind==='custom'){require(fields(v,['kind','zh','en'])&&valid(v.zh)&&(v.en===undefined||valid(v.en)),'自填物品无效');return {kind:'custom',zh:v.zh,...(v.en?{en:v.en}:{})}}
 if(v?.kind==='none'){require(s.omitted&&fields(v,['kind']),'此动作不能省略物品');return {kind:'none'}}
 const o=s.options.find(o=>o.key===v?.key);require(fields(v,['kind','key','zh','en'])&&v.kind==='preset'&&o&&v.zh===o.zh&&v.en===o.en,'预设与当前图位不符');return preset(o)
}
export function sentence(s,v,lang,camera=false){
 const original=camera?s.camera.text:s.text;
 let text=original[lang];
 if(v?.kind==='none')text=(camera?s.omitted.camera:s.omitted)[lang];
 else if(s.slot&&v&&!(v.kind==='preset'&&v.key==='0'))text=(camera?s.viewVariant:s.variant)?.[lang]||text;
 if(s.support&&v?.support&&!(v.support.kind==='preset'&&v.support.key==='0'))text=s.support.render(text,v.support[lang]||v.support.zh,lang,camera);
 return text.includes('{物}')?text.replaceAll('{物}',()=>v[lang]||v.zh):text
}
const slots=(s,v)=>{if(!s.slot)return {};const {support,...prop}=v;return {[s.slot]:prop,...(support?{support}:{})}};
const slotIn=(s,raw)=>{const prop=raw?.[s.slot];return raw?.support&&prop?{...prop,support:raw.support}:prop};
const readSlot=(s,raw,old=false)=>{
 require(raw===undefined||fields(raw,s.slot?[s.slot,...(s.support?['support']:[])]:[]),'多余或未知的替换字段');
 if(!s.slot)return null;
 if((old||raw===undefined)&&!raw?.[s.slot])return defaultSlot(s);
 return checkedSlot(s,slotIn(s,raw))
};
export function poseItem(s,person,slot){const v=checkedSlot(s,slot);return {id:s.id,person,poseSlots:slots(s,v),zh:sentence(s,v,'zh'),en:sentence(s,v,'en')}}
const camItem=(s,person,v)=>({id:s.camera.id,person:0,poseOwner:person,poseSlots:slots(s,v),zh:sentence(s,v,'zh',true),en:sentence(s,v,'en',true)});
const pair=(s,a,b,c,d)=>a===c&&b===d||s.mode==='mutual'&&a===d&&b===c;
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const fatal=msg=>({draft:null,issues:[msg],fatal:true,migrated:false});
function oldText(s,v,lang){
 if(!v||!['P08','P18','P24'].includes(s.row))return s.text[lang];
 let template=s.text[lang].replace(s.options[0][lang],'{value}');if(s.row==='P24'&&lang==='zh')template=template.replace('从布下钻过','从下方钻过');
 return template.replace('{value}',()=>v[lang]||v.zh)
}
export function inspectDraft(raw,map=termMap){
 let v;try{v=typeof raw==='string'?JSON.parse(raw):raw}catch{return inspectPublished(raw,map)}
 if(![4,5].includes(v?.version)){
  if([1,2,3].includes(v?.version)&&(v.items?.some?.(x=>x&&(own(x,'poseSlots')||byId.has(x.id)))||v.relations?.some?.(r=>r&&byId.has(r.termId))))return fatal('草稿含姿态，但版本标记不符；未覆盖原稿。');
  return inspectPublished(v,map)
 }
 try{
  const old=v.version===4,items=new Map(),rels=new Map();
  require(Array.isArray(v.items)&&Array.isArray(v.relations),'缺少词条或关系列表');
  const base={...v,version:3,items:v.items.map(x=>{
   if(!x)return x;const s=byId.get(x.id);
   if(!s){require(!own(x,'poseSlots')&&!own(x,'poseOwner'),'未知姿态字段');return x}
   const camera=x.id===s.camera.id;require(s.kind!=='relation','双人机位需要明确两位人物');
   require(fields(x,['id','person','zh','en','poseSlots',...(camera?['poseOwner']:[])]),'姿态含未识别的字段');
   const existing=v.items.filter(y=>y.id===s.id);
   const owner=camera?(own(x,'poseOwner')?x.poseOwner:old&&existing.length===1?existing[0].person:null):x.person;
   require(camera?(x.person===0&&(owner===null||Number.isInteger(owner))):Number.isInteger(owner),'姿态归属无效');
   const rv=camera&&old&&existing.length===1?existing[0].poseSlots:x.poseSlots;
   require(camera&&old||x.poseSlots!==undefined,'缺少替换结构');const val=readSlot(s,rv,old);
   const item=camera?camItem(s,owner,val):poseItem(s,owner,val);
   for(const lang of ['zh','en']){
    const legacy=camera?s.camera[lang]:oldText(s,val,lang);
    const canUseLegacy=old||!camera&&!val?.support&&['P08','P18','P24'].includes(s.row);
    require(x[lang]===item[lang]||canUseLegacy&&x[lang]===legacy,'文字与已保存的姿态不符');
    // Retain historical action wording. Cameras need the selected prop too.
    if(!camera)item[lang]=x[lang];
   }
   require(!items.has(selectionKey(x)),'姿态重复，无法无损恢复');items.set(selectionKey(x),item);
   return {id:x.id,person:x.person,zh:map.get(x.id).zh,en:map.get(x.id).en}
  }),relations:v.relations.map(r=>{
   const s=byId.get(r?.termId);if(!s){require(!r||!own(r,'poseSlots'),'未知关系替换字段');return r}
   require(s.kind==='relation'&&fields(r,['id','termId','from','to','mode','poseSlots','wording']),'双人关系含未识别的字段');
   if(own(r,'wording'))require(r.termId===handTurn&&r.wording==='2.0.2','双人动作措辞版本无效');
   const {poseSlots,wording,...clean}=r;const val=readSlot(s,poseSlots,old);
   if(old&&s.mode==='mutual'&&clean.mode==='directed')clean.mode='mutual';
   rels.set(r.id,{poseSlots:slots(s,val),...(wording?{wording}:{})});return clean
  })};
  const report=inspectPublished(base,map);if(!report.draft)return report;
  report.draft.items=report.draft.items.map(x=>items.get(selectionKey(x))||x);
  report.draft.relations=report.draft.relations.map(r=>rels.has(r.id)?{...r,...rels.get(r.id)}:r);
  report.draft.version=5;report.migrated=old;report.originalVersion=v.version;return report
 }catch(e){return fatal('新版姿态无法无损读取：'+e.message)}
}
const resolve=(text,d,from,to,lang)=>text.replace(/\{(from|to)\}/g,(_,k)=>(lang==='zh'?'人物 ':'Person ')+d.people.find(p=>p.id===(k==='from'?from:to)).label);
export function draftOutput(d,lang='zh',format='A'){
 if(d.version!==4&&d.version!==5)return outputPublished(d,lang,format);
 const base=outputPublished({...d,items:d.items.filter(x=>!byId.has(x.id)),relations:d.relations.filter(r=>!byId.has(r.termId))},lang,format);
 const lines=[base];const scene=lang==='zh'?'画面机位：':'Camera: ';
 for(const x of d.items){const s=byId.get(x.id);if(!s)continue;if(x.id===s.camera.id)lines.push(scene+x[lang]);else if(participates({kind:'person',id:x.person},d))lines.push((lang==='zh'?'人物 ':'Person ')+d.people.find(p=>p.id===x.person).label+(lang==='zh'?'：':': ')+x[lang])}
 for(const r of d.relations){const s=byId.get(r.termId);if(!s)continue;const camera=r.termId===s.camera.id;if(!camera&&(!participates({kind:'person',id:r.from},d)||!participates({kind:'person',id:r.to},d)))continue;lines.push((camera?scene:'')+resolve(r.termId===handTurn&&!r.wording?legacyHandTurn(lang):sentence(s,slotIn(s,r.poseSlots),lang,camera),d,r.from,r.to,lang))}
 return lines.filter(Boolean).join('\n')
}
// One record per binding; a scene-level camera remembers its originating binding
// so reopening a card edits the selection actually made, not a new default.
const cameraOwner=(d,x)=>d.people.some(p=>p.id===x.poseOwner)?x.poseOwner:null;
export function bindings(d,s){
 const records=[];function take(from,to,action,view,v){
  let b=records.find(b=>pair(s,b.from,b.to,from,to));if(!b){b={from,to,action:false,view:false,slot:null};records.push(b)}
  b.action||=action;b.view||=view;if(action||!b.slot)b.slot=v||defaultSlot(s)
 }
 if(s.kind==='relation'){for(const r of d.relations){if(r.termId===s.id||r.termId===s.camera.id)take(r.from,r.to,r.termId===s.id,r.termId===s.camera.id,slotIn(s,r.poseSlots))}}
 else for(const x of d.items){if(x.id===s.id||x.id===s.camera.id)take(x.id===s.id?x.person:cameraOwner(d,x),undefined,x.id===s.id,x.id===s.camera.id,slotIn(s,x.poseSlots))}
 return records
}
export function savePose(d,s,{person,to,action=true,view=false,slot=defaultSlot(s)},previous=null){
 const rel=s.kind==='relation';if(previous&&!action&&!view){person=previous.from;to=previous.to}if(!rel)to=undefined;const val=checkedSlot(s,previous&&!action&&!view?previous.slot:slot);
 const unbound=!rel&&person===null&&!action&&previous?.from===null;
 require(unbound||d.people.some(p=>p.id===person)&&(!rel||person!==to&&d.people.some(p=>p.id===to)),'请选择有效人物；双人不能选择同一位。');
 const bs=bindings(d,s),target=bs.find(b=>pair(s,b.from,b.to,person,to));
 if(target&&(!previous||!pair(s,previous.from,previous.to,target.from,target.to))&&(action||view))throw Error('这一人物或组合已有此姿态，请选择已有条目编辑。');
 if(previous&&previous.from===person&&previous.to===to&&previous.action===action&&previous.view===view&&equal(previous.slot,val))return false;
 const keepWording=s.id===handTurn&&previous?.action&&d.relations.some(r=>r.termId===handTurn&&r.from===previous.from&&r.to===previous.to&&!r.wording);
 if(previous){
  if(rel)d.relations=d.relations.filter(r=>![s.id,s.camera.id].includes(r.termId)||!pair(s,r.from,r.to,previous.from,previous.to));
  else d.items=d.items.filter(x=>!(x.id===s.id&&x.person===previous.from)&&!(x.id===s.camera.id&&cameraOwner(d,x)===previous.from));
 }
 if(rel){for(const part of [action&&s,view&&s.camera].filter(Boolean))d.relations.push({id:'pose_'+crypto.randomUUID(),termId:part.id,from:person,to,mode:s.mode,poseSlots:slots(s,val),...(part.id===handTurn&&!keepWording?{wording:"2.0.2"}:{})})}
 else{
  if(action)d.items.push(poseItem(s,person,val));
  if(view){d.items=d.items.filter(x=>x.id!==s.camera.id);d.items.push(camItem(s,person,val))}
 }
 d.version=5;return true
}
export function enqueue(d,s,{person,to,slot=defaultSlot(s),view=false}){
 const old=bindings(d,s).find(b=>pair(s,b.from,b.to,person,s.kind==='relation'?to:undefined));
 if(old&&s.mode==='mutual'){person=old.from;to=old.to}
 return savePose(d,s,{person,to,slot,action:true,view:view||!!old?.view},old)
}

