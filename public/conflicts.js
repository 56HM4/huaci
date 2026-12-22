import {targetKey} from './draft-entities.js';
import {terms} from './catalog.js';
// Rules describe one unspecified subject/global setting. Do not infer exclusions from category membership.
export const conflictGroups=[
 {id:'shot-size',name:'景别',compatiblePairs:[['size-5','size-6'],['size-6','size-7']],ids:['size-1','size-2','size-3','size-4','size-5','size-6','size-7']},
 {id:'base-pose',name:'基本姿态',ids:['pose-1','pose-2','pose-9']},
 {id:'head-pitch',name:'头部俯仰',ids:['pose-12','pose-13']},
 {id:'camera-height',name:'机位高低',ids:['angle-1','angle-3']},
 {id:'depth',name:'景深范围',ids:['focus-1','focus-2']},
 {id:'field-of-view',name:'视野范围',ids:['optics-1','optics-2']},
 {id:'key-level',name:'整体明暗调性',ids:['quality-6','quality-7']},
 {id:'saturation',name:'饱和度',ids:['tone-1','tone-2']}
];

const n=id=>'lex-'+id.toLowerCase();
const exclusive=(id,name,ids,compatiblePairs=[])=>({id,name,ids:ids.map(n),compatiblePairs:compatiblePairs.map(pair=>pair.map(n))});
conflictGroups.push(
 exclusive('v13-shoulders','肩宽',['N003','N004']),exclusive('v13-eyelids','眼睑褶皱',['N014','N015']),
 exclusive('v13-eyebrows','眉毛粗细',['N016','N017']),exclusive('v13-lips','嘴唇厚薄',['N020','N021']),
 exclusive('v13-lip-finish','唇妆光泽',['N031','N032']),exclusive('v13-hair-length','发长',['N034','N035','N036']),
 exclusive('v13-gaze-camera','视线与镜头',['U011','U012']),exclusive('v13-gaze-vertical','视线上下',['N056','N057']),
 exclusive('v13-background','同一背景',['N151','N152']),exclusive('v13-font-weight','同一文字字重',['N162','N163']),
 exclusive('v13-font-serif','同一文字衬线',['N159','N160'])
);

const personIds=new Set(terms.filter(t=>t.category==='person').map(t=>t.id));
// Cross-subcategory pair; no reviewed production constraint yet requires three or more terms.
export const combinationRules=[{
 id:'achromatic-saturation',name:'整体无彩与高饱和',scope:'global',allOf:['palette-6','tone-1'],
 basis:'同一整幅配色无色相，不能同时要求具有高饱和度的有彩颜色',
 context:'两词默认都作用于整体；局部灰色与局部彩色不等同整幅无彩',
 sourceTermIds:['palette-6','tone-1'],reviewedAt:'2026-10-30'
}];
const extraPair=(id,name,a,b,scope='person')=>({id,name,scope,allOf:[a,b],basis:name,context:'同一对象同一时刻；不会替换已有选择',reviewedAt:'2026-11-16'});
combinationRules.push(extraPair('v13-height','同一人物高矮','body-4',n('N002')),
 ...['U011','U012','N056','N057','N058','N059'].map(id=>extraPair('v13-closed-'+id,'双眼闭合与可见视线/部分闭眼',n('U013'),n(id))),
 ...Array.from({length:18},(_,i)=>'N'+String(33+i).padStart(3,'0')).map(id=>extraPair('v13-bald-'+id,'光头与头发造型',n('N051'),n(id))),
 ...['N035','N036','N042','N043','N044','N045','N046','N047','N048'].map(id=>extraPair('v13-buzz-'+id,'寸头与所需发长',n('N033'),n(id))),
 ...['N072','N073'].map(id=>extraPair('v13-seated-'+id,'坐姿细化与站立','pose-1',n(id)))
);
export const rules=conflictGroups.map(g=>({id:g.id,name:g.name,scope:g.ids.every(id=>personIds.has(id))?'person':'global',anyOf:g.ids.map((id,i)=>g.ids.slice(i+1).map(other=>[id,other])).flat().filter(pair=>!(g.compatiblePairs||[]).some(allowed=>allowed.every(id=>pair.includes(id)))),basis:'同一主要设定的相反属性；条件兼容不得推导为互斥',unlessAny:['shot-size','camera-height','depth','field-of-view'].includes(g.id)?['medium-8']:[],reviewedAt:'2026-10-30',context:g.id==='head-pitch'?'同一人物同一时刻的头部俯仰，不约束眼睛视线或相机高度':g.id==='base-pose'?'同一人物同一时刻的主要支承姿态，不约束手臂动作':g.id==='shot-size'?'同一主画面的主要取景；拼贴可含多个局部画面':g.id==='depth'?'同一主要清晰范围；不据此限制局部或混合画面':'同一对象或整体设定',sourceTermIds:[...g.ids]})).concat(combinationRules);
const scopeKey=(x,r)=>x.target?targetKey(x.target):r.scope==='person'?'person:'+(x.person??0):'scene';
export function evaluateRules(items,definitions=rules){
 const hits=[];
 for(const r of definitions){const eligible=items.filter(x=>r.scope!=='person'||personIds.has(x.id)||r.synthetic);const scopes=[...new Set(eligible.map(x=>scopeKey(x,r)))];
  for(const scope of scopes){const pool=eligible.filter(x=>scopeKey(x,r)===scope),ids=new Set(pool.map(x=>x.id));
   for(const required of r.anyOf||[r.allOf]){if(required?.length>1&&required.every(id=>ids.has(id))&&!(r.unlessAny||[]).some(id=>ids.has(id)))hits.push({ruleId:r.id,person:scope.startsWith('person:')?Number(scope.slice(7)):null,target:scope,items:pool.filter(x=>required.includes(x.id))});}
  }
 }
 return hits;
}
export function createConflictEngine(definitions=rules){return {
 blockers(items,candidate){const hits=evaluateRules([...items.filter(x=>!(x.id===candidate.id&&(x.person??0)===(candidate.person??0)&&(x.target?targetKey(x.target):'legacy')===(candidate.target?targetKey(candidate.target):'legacy'))),candidate],definitions);return [...new Set(hits.filter(h=>h.items.some(x=>x===candidate)).flatMap(h=>h.items.filter(x=>x!==candidate)))];},
 conflictsIn(items){return [...new Set(evaluateRules(items,definitions).flatMap(h=>h.items))];}
};}
const engine=createConflictEngine();
export const blockers=(items,candidate)=>engine.blockers(items,candidate);
export const conflictsIn=items=>engine.conflictsIn(items);

// The same engine checks a relation pair, independently of either person's other relations.
const relationRules=[{id:'v13-pair-position',name:'同一对人物的相对站位',scope:'global',anyOf:[[n('N144'),n('N145')],[n('N144'),n('N146')],[n('N145'),n('N146')]]}];
const relationItem=r=>({id:r.termId,person:r.from,target:{kind:'pair',id:[r.from,r.to].sort((a,b)=>a-b).join('-')},source:r});
export const relationBlockers=(relations,candidate)=>createConflictEngine(relationRules).blockers(relations.map(relationItem),relationItem(candidate)).map(x=>x.source);
export const relationConflicts=relations=>createConflictEngine(relationRules).conflictsIn(relations.map(relationItem)).map(x=>x.source);
