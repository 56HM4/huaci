import {publicDefaults20261205} from './dictionary-defaults-20261205.js';
import {relationConflicts} from './conflicts.js';
import {inspectEntities,itemTargetAllowed,validAction,targetKey,entityOutput,participates} from './draft-entities.js';
import {legacyDefaults,legacyVersion,catalogDefaultsByVersion} from './catalog-history.js';
import {categories,subcategories,terms,catalogVersion} from './catalog.js';
// The 12/06 production dictionary kept the 12/05 defaults except for this corrected costume.
const publicDefaults20261206={...publicDefaults20261205,'look-c06':{zh:'盘裙舞装',en:'classical pancake tutu'}};
export const termMap=new Map(terms.map(t=>[t.id,t]));
export const subMap=new Map(subcategories.map(s=>[s.id,s]));
export const labelPerson=id=>id<26?String.fromCharCode(65+id):String(id+1);
export const selectionKey=x=>x.object?`${x.person??0}:${x.id}:object:${x.object}`:x.target?.kind==='object'?`${targetKey(x.target)}:${x.id}`:`${x.target?.kind==='person'?x.target.id:x.target?.kind==='scene'?0:x.person??0}:${x.id}`;
export const emptyDraft=()=>({version:3,catalogVersion,items:[],memo:'',people:[{id:0,label:'A'}],nextPerson:1,objects:[],attributes:[],relations:[],panels:[]});
export const clone=x=>JSON.parse(JSON.stringify(x));
export function sorted(items,map=termMap){return [...items].filter(x=>map.has(x.id)).sort((a,b)=>{const ta=map.get(a.id),tb=map.get(b.id);return categories.findIndex(c=>c.id===ta.category)-categories.findIndex(c=>c.id===tb.category)||(ta.category==='person'?(a.person??0)-(b.person??0):0)||(subMap.get(ta.sub)?.order??0)-(subMap.get(tb.sub)?.order??0)||ta.order-tb.order;});}
export const compareOrder=(a,b)=>termMap.get(a).order-termMap.get(b).order||a.localeCompare(b);
export function compareToggle(current,id){const t=termMap.get(id);if(!t)return current;const list=current.length&&termMap.get(current[0])?.sub!==t.sub?[]:[...current];return list.includes(id)?list.filter(x=>x!==id):[...list,id].sort(compareOrder);}
export const expression=(item,lang)=>item[lang]||termMap.get(item.id)?.[lang]||'';
export function output(items,lang='zh',format='A',people=[]){
 if(format==='plain'){
  const global=[],byPerson=new Map(),sep=lang==='en'?', ':'，';
  for(const item of sorted(items)){const word=expression(item,lang);if(termMap.get(item.id).category!=='person'){global.push(word);continue;}const id=item.person??0;if(!byPerson.has(id))byPerson.set(id,[]);byPerson.get(id).push(word);}
  return [global.join(sep),...[...byPerson].map(([id,words])=>(lang==='en'?'Person ':'人物 ')+(people.find(p=>p.id===id)?.label||labelPerson(id))+(lang==='en'?': ':'：')+words.join(sep))].filter(Boolean).join('\n');
 }
 const groups=new Map();for(const x of sorted(items)){const t=termMap.get(x.id);const key=t.category==='person'?(format==='A'?'person:'+x.person:x.person+':'+t.sub):t.sub;if(!groups.has(key))groups.set(key,[]);groups.get(key).push(x);}
 const templates={size:['景别采用','Use the following shot size: '],angle:['拍摄角度采用','Use the following camera angle: '],focus:['焦点与景深采用','Use the following focus and depth of field: '],optics:['光学表现采用','Use the following optical effects: '],layout:['构图采用','Use the following composition: '],space:['空间与透视采用','Use the following spatial treatment: '],direction:['照明方向采用','Use the following light direction: '],quality:['光线性质采用','Use the following light quality: '],setup:['布光采用','Use the following lighting setup: '],palette:['配色采用','Use the following color harmony: '],tone:['色彩表现采用','Use the following color attributes: '],medium:['媒介采用','Use the following medium: '],movement:['风格采用','Use the following art movement: '],line:['线条采用','Use the following line work: '],paint:['涂绘采用','Use the following painting technique: '],print:['版画与数字表现采用','Use the following print or digital technique: '],surface:['表面呈现','Use the following surface attributes: ']};
 return [...groups].map(([,list])=>{const t=termMap.get(list[0].id),s=subMap.get(t.sub),words=list.map(x=>expression(x,lang)).join(lang==='en'?', ':'、');const isPerson=t.category==='person';const name=(lang==='en'?'Person ':'人物 ')+(people.find(p=>p.id===list[0].person)?.label||labelPerson(list[0].person));const title=isPerson?name:(lang==='en'?s.en:s.name);
 if(format==='A')return title+': '+words;
 if(isPerson&&list.some(x=>termMap.get(x.id).detailOutput)){
   const sentence=list.map(x=>{const v=termMap.get(x.id),custom=expression(x,lang);return v.detailOutput&&custom===v[lang]?v.detailOutput[lang]:custom;}).join(lang==='en'?' ':'；').replace(/[。；]+；/g,'。');
   return name+(lang==='en'?' — ':'：')+sentence;
 }
 if(!isPerson&&list.some(x=>termMap.get(x.id).detailOutput)){
  const template=s.outputTemplate||templates[t.sub];
  return list.map(x=>{const v=termMap.get(x.id),word=expression(x,lang);if(v.detailOutput&&word===v[lang])return v.detailOutput[lang];return template?template[lang==='en'?1:0]+word+(lang==='en'?'.':'。'):title+': '+word;}).join(lang==='en'?' ':'');
 }
 if(isPerson){if(t.sub==='pose'&&lang==='zh')return name+'：'+list.map(x=>expression(x,lang)).join('并')+'。';return lang==='zh'?name+'的'+s.name+'采用'+words+'。':name+' — '+s.en+': '+words+'.';}
 const template=s.outputTemplate||templates[t.sub];return template?template[lang==='en'?1:0]+words+(lang==='en'?'.':'。'):title+': '+words;
 }).join('\n');
}
export function draftOutput(draft,lang='zh',format='A'){return [output(draft.items.filter(x=>!x.target&&!termMap.get(x.id)?.action&&(termMap.get(x.id)?.category!=='person'||participates({kind:'person',id:x.person},draft))),lang,format,draft.people),entityOutput(draft,termMap,lang)].filter(Boolean).join('\n');}
export function inspectDraft(raw,map=termMap){
 const issues=[];let v;try{v=typeof raw==='string'?JSON.parse(raw):raw;}catch{return {draft:null,issues:['JSON损坏，无法解析；原文保留。'],fatal:true};}
 if(!v||![1,2,3].includes(v.version)||!Array.isArray(v.items))return {draft:null,issues:['未知草稿版本或缺少词条数组，不能自动恢复。'],fatal:true};
 const d=emptyDraft();d.catalogVersion=typeof v.catalogVersion==='string'?v.catalogVersion:legacyVersion;const previousDefaults=d.catalogVersion==='2026.12.05-local-integrated'?publicDefaults20261205:d.catalogVersion==='2026.12.06-public-v2'?publicDefaults20261206:catalogDefaultsByVersion[d.catalogVersion];const knownVersion=!!previousDefaults||v.catalogVersion===catalogVersion;if(!knownVersion)issues.push('词库版本未知：'+v.catalogVersion+'；未记录的旧表达无法确认，请核对。');d.savedAt=typeof v.savedAt==='string'?v.savedAt:null;
 if(v.version===1){const refs=v.items.filter(x=>x&&Number.isInteger(x.person)&&x.person>=0&&x.person<26).map(x=>x.person+1);const count=Math.max(1,Number.isInteger(v.persons)&&v.persons<=26&&v.persons>0?v.persons:1,...refs);d.people=Array.from({length:count},(_,id)=>({id,label:labelPerson(id)}));}
 else{d.people=[];for(const p of Array.isArray(v.people)?v.people:[]){if(!p||!Number.isSafeInteger(p.id)||p.id<0||p.id>100000||typeof p.label!=='string'||!p.label.trim()||p.label.length>30||d.people.some(x=>x.id===p.id)||d.people.length>=26){issues.push('人物字段无效或重复，已列为不可用。');continue;}d.people.push({id:p.id,label:p.label});}if(!d.people.length){issues.push('缺少有效人物，保留空的人物 A 供继续编辑。');d.people=[{id:0,label:'A'}];}}
 d.nextPerson=Math.max(...d.people.map(p=>p.id+1),Number.isSafeInteger(v.nextPerson)&&v.nextPerson<=100001?v.nextPerson:1);
 inspectEntities(v,d,map,issues);
 if(relationConflicts(d.relations).length)issues.push('同一对人物有相反站位关系；保留选择，请检查。');
 const seen=new Set();for(const x of v.items){if(!x||typeof x.id!=='string'||!map.has(x.id)){issues.push('失效词条：'+String(x?.id??'缺少ID')+'，未猜测替代。');continue;}const t=map.get(x.id);if(t.relation||t.objectDefinition||t.targetTypes&&!t.targetTypes.includes('person')&&!t.targetTypes.includes('scene')&&x.target===undefined){issues.push('词条需要明确对象或关系结构：'+x.id);continue;}if(!Number.isInteger(x.person)||x.person<0||(t.category==='person'&&!d.people.some(p=>p.id===x.person))){issues.push('人物归属无效：'+x.id);continue;}const safe={id:x.id,person:t.category==='person'?x.person:0};if(x.target!==undefined){if(v.version!==3||!itemTargetAllowed(t,x.target,d,x.person)){issues.push('词条目标无效：'+x.id+'；未改为全局。');continue;}safe.target=x.target.kind==='scene'?{kind:'scene'}:{kind:x.target.kind,id:x.target.id};}if(t.action||x.object!==undefined){if(v.version!==3||!validAction(t,x,d)){issues.push('动作物品无效或缺失：'+x.id+'；未猜测道具。');continue;}if(x.object)safe.object=x.object;}for(const lang of ['zh','en']){if(x[lang]===undefined){const previous=previousDefaults?.[x.id]?.[lang];if(previous)safe[lang]=previous;else if(v.catalogVersion===catalogVersion)safe[lang]=t[lang];continue;}if(typeof x[lang]!=='string'||!x[lang].trim()||(x[lang].length>300&&!(t.atlasRow&&x[lang]===t[lang]))){issues.push(x.id+' 的'+lang+'表达无效，恢复默认表达。');}else{safe[lang]=x[lang];if(!t.expressions?.[lang]?.includes(x[lang]))issues.push(x.id+' 保留旧稿表达「'+x[lang]+'」，尚未纳入已审核表达。');}}
 if(t.canonicalId&&map.has(t.canonicalId)){safe.id=t.canonicalId;issues.push(x.id+' 与 '+t.canonicalId+' 为同一概念，确认恢复后归并；原文保留。');}
 if(t.withdrawn)issues.push(x.id+' 已从当前可选库撤下；保留旧稿选择和原输出，可手动移除。');
 const key=selectionKey(safe);if(seen.has(key)){issues.push('重复选择：'+x.id+'，仅恢复一份。');continue;}seen.add(key);d.items.push(safe);}
 if(typeof v.memo!=='string'){issues.push('备忘录字段无效，原字段保留在备份中。');d.memo='';}else{d.memo=v.memo.slice(0,20000);if(v.memo.length>20000)issues.push('备忘录超出20000字：当前恢复前20000字，完整原文留在恢复备份。');}
 return {draft:d,issues,fatal:false,migrated:v.version!==3,originalVersion:v.version};
}
export function validateDraft(value){const r=inspectDraft(value);if(r.fatal)throw Error(r.issues.join(' '));return {...r.draft,persons:r.draft.people.length,issues:r.issues};}
export function createHistory(limit=20){const stack=[];return {push(d,label){stack.push({draft:clone(d),label});if(stack.length>limit)stack.shift();},pop(){return stack.pop();},get size(){return stack.length;},get label(){return stack.at(-1)?.label||'';}};}
