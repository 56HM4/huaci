// Schema 3 extensions. No storage or UI side effects; old, untargeted items stay unchanged.
export const objectTypes={garment:'衣物',accessory:'配饰',aid:'辅助器具',prop:'物品',text:'文字块'};
export const attributeFields=[
 ['identity','基本描述',['person']],['age','年龄',['person']],['skin-depth','肤色深浅',['person']],['skin-undertone','肤色底色',['person']],
 ['hair-color','发色',['person']],['eye-color','瞳色',['person']],['color','颜色',['object']],['pattern','图案',['garment']],
 ['pattern-scale','图案尺度',['garment']],['pattern-color','图案颜色',['garment']],['sleeve','袖长',['garment']],['length','长度',['garment']],
 ['direction','方向位置',['scene','person','object']],['text','实际文案',['text']],['literal','补充描述',['scene','person','object']]
];
export const targetKey=t=>t.kind==='scene'?'scene':`${t.kind}:${t.id}`;
export const sameTarget=(a,b)=>!!a&&!!b&&targetKey(a)===targetKey(b);
export const valueIn=(v,lang)=>v?.[lang]||v?.zh||v?.en||'';
export const hasDraftContent=d=>!!(d.items.length||d.memo||(d.objects||[]).length||(d.attributes||[]).length||(d.relations||[]).length||(d.panels||[]).length||d.people.some(p=>p.inScene!==undefined));
export function participates(target,d){if(!target||target.kind==='scene')return true;const id=target.kind==='person'?target.id:d.objects.find(o=>o.id===target.id)?.person;return id===undefined||d.people.find(p=>p.id===id)?.inScene!==false;}
export const activeItems=(d,map)=>d.items.filter(x=>participates(x.target|| (map.get(x.id)?.category==='person'?{kind:'person',id:x.person}:{kind:'scene'}),d)&&(!x.object||d.objects.some(o=>o.id===x.object)&&participates({kind:'object',id:x.object},d)));
export function validTarget(t,d){return !!t&&typeof t==='object'&&(t.kind==='scene'&&t.id===undefined||t.kind==='person'&&d.people.some(p=>p.id===t.id)||t.kind==='object'&&d.objects.some(o=>o.id===t.id));}
export function itemTargetAllowed(term,target,d,person){
 if(!validTarget(target,d))return false;
 if(target.kind==='person')return target.id===person&&(term.targetTypes?.includes('person')||!term.targetTypes&&term.category==='person');
 if(target.kind==='scene')return term.targetTypes?.includes('scene')||!term.targetTypes&&term.category!=='person';
 const object=d.objects.find(o=>o.id===target.id);
 return term.targetTypes?term.targetTypes.includes(object.type)&&(!term.targetParts||!object.part||term.targetParts.includes(object.part)):term.category==='material';
}
export function validAction(term,item,d){return !!term.action&&(!term.action.requiresObject||typeof item.object==='string')&&(item.object===undefined||d.objects.some(o=>o.id===item.object&&o.type==='prop'))&&['zh','en'].every(lang=>typeof term.action.output?.[lang]==='string');}
export function fieldAllowed(key,target,d){const f=attributeFields.find(f=>f[0]===key),o=target?.kind==='object'?d.objects.find(o=>o.id===target.id):null;return !!f&&validTarget(target,d)&&(f[2].includes(target.kind)||o&&f[2].includes(o.type))&&!(key==='sleeve'&&o?.part&&!['上装','连体','外套'].includes(o.part));}
const safeTarget=t=>t.kind==='scene'?{kind:'scene'}:{kind:t.kind,id:t.id};
const identifier=v=>typeof v==='string'&&/^[A-Za-z0-9_-]{1,80}$/.test(v);
const textValue=(v,max=2000)=>v&&!Array.isArray(v)&&typeof v==='object'&&['zh','en'].every(k=>v[k]===undefined||typeof v[k]==='string'&&v[k].length<=max)&&['zh','en'].some(k=>v[k]?.trim())?Object.fromEntries(['zh','en'].filter(k=>v[k]?.trim()).map(k=>[k,v[k]])):null;
const unknown=(v,keys,label,issues)=>{if(v&&Object.keys(v).some(k=>!keys.includes(k)))issues.push(label+' 含不支持的字段，完整原文保留在恢复备份。');};
function rows(v,key,issues){if(v[key]===undefined){issues.push(key+' 缺少数组，按空记录恢复；原文保留。');return [];}if(!Array.isArray(v[key])){issues.push(key+' 格式无效，原文保留。');return [];}return v[key];}
export function inspectEntities(v,d,map,issues){
 d.objects=[];d.attributes=[];d.relations=[];d.panels=[];
 if(v.version!==3)return;
 unknown(v,['version','catalogVersion','items','memo','people','nextPerson','objects','attributes','relations','panels','savedAt'],'草稿',issues);
 for(const p of d.people){const src=v.people?.find(x=>x?.id===p.id);if(src?.inScene!==undefined){if(typeof src.inScene==='boolean')p.inScene=src.inScene;else issues.push('人物 '+p.label+' 的参与画面设置无效。');}}
 for(const o of rows(v,'objects',issues)){
  const name=textValue(o?.name,200),term=o?.termId?map.get(o.termId):null;
  if(!o||!identifier(o.id)||d.objects.some(x=>x.id===o.id)||!Object.hasOwn(objectTypes,o.type)||(o.person!==undefined&&!d.people.some(p=>p.id===o.person))||(['garment','accessory','aid'].includes(o.type)&&o.person===undefined)||(!name&&!term)||(o.termId!==undefined&&(!term||term.objectDefinition?.type!==o.type))||['part','layer'].some(k=>o[k]!==undefined&&(typeof o[k]!=='string'||o[k].length>80))){issues.push('对象无效或引用缺失：'+String(o?.id??'无ID')+'；未猜测替代。');continue;}
  unknown(o,['id','type','person','name','termId','part','layer'],'对象 '+o.id,issues);
  d.objects.push({id:o.id,type:o.type,...(o.person!==undefined?{person:o.person}:{}),...(term?{termId:term.id}: {name}),...Object.fromEntries(['part','layer'].filter(k=>o[k]).map(k=>[k,o[k]]))});
  if(term&&name)issues.push('对象 '+o.id+' 同时有单品词与自填名，按词ID恢复；自填名保留在原文。');
 }
 for(const a of rows(v,'attributes',issues)){
  const value=textValue(a?.value);
  if(!a||!value||!fieldAllowed(a.key,a.target,d)||d.attributes.some(x=>x.key===a.key&&sameTarget(x.target,a.target))){issues.push('属性无效、重复或目标缺失：'+String(a?.key??'无名称'));continue;}
  unknown(a,['key','target','value'],'属性 '+a.key,issues);d.attributes.push({key:a.key,target:safeTarget(a.target),value});
 }
 for(const r of rows(v,'relations',issues)){
  const term=map.get(r?.termId),modes=term?.relation?.modes;
  if(!r||!identifier(r.id)||d.relations.some(x=>x.id===r.id)||!modes?.includes(r.mode)||!['zh','en'].every(lang=>typeof term.relation.output?.[r.mode]?.[lang]==='string')||!d.people.some(p=>p.id===r.from)||!d.people.some(p=>p.id===r.to)||r.from===r.to||(r.object!==undefined&&!d.objects.some(o=>o.id===r.object&&o.type==='prop'))||(term.relation.requiresObject&&!r.object)) {issues.push('关系无效或参与者/物品缺失：'+String(r?.id??'无ID'));continue;}
  unknown(r,['id','termId','from','to','mode','object'],'关系 '+r.id,issues);
  const safe={id:r.id,termId:r.termId,from:r.from,to:r.to,mode:r.mode,...(r.object?{object:r.object}:{})};
  if(d.relations.some(x=>relationKey(x)===relationKey(safe))){issues.push('重复关系：'+r.id+'，仅恢复一份。');continue;}d.relations.push(safe);
 }
 for(const p of rows(v,'panels',issues)){
  const content=textValue(p?.content),views=['front','side','back'];
  if(!p||!identifier(p.id)||d.panels.some(x=>x.id===p.id)||(p.person!==undefined&&!d.people.some(x=>x.id===p.person))||(p.view!==undefined&&!views.includes(p.view))||(!content&&!p.view)||p.view&&p.person===undefined){issues.push('画格无效或人物引用缺失：'+String(p?.id??'无ID'));continue;}
  unknown(p,['id','person','view','content'],'画格 '+p.id,issues);d.panels.push({id:p.id,...(p.person!==undefined?{person:p.person}:{}),...(p.view?{view:p.view}:{}),...(content?{content}:{})});
 }
}
export const relationKey=r=>`${r.termId}:${r.mode}:${r.mode==='mutual'?[r.from,r.to].sort((a,b)=>a-b).join(':'):[r.from,r.to].join(':')}:${r.object||''}`;
export function targetLabel(target,d,map,lang='zh'){
 const person=id=>(lang==='en'?'Person ':'人物 ')+(d.people.find(p=>p.id===id)?.label??String(id));
 if(target.kind==='scene')return lang==='en'?'Scene':'画面';
 if(target.kind==='person')return person(target.id);
 const o=d.objects.find(o=>o.id===target.id);if(!o)return '';
 const name=o.termId?map.get(o.termId)?.[lang]:valueIn(o.name,lang);
 return (o.person!==undefined?person(o.person)+(lang==='en'?" / ":'的'):'')+name+(o.part?' · '+o.part:'')+(o.layer?' · '+o.layer:'');
}
export function entityOutput(d,map,lang='zh'){
 d={...d,objects:d.objects.filter(o=>participates({kind:'object',id:o.id},d)),attributes:d.attributes.filter(a=>participates(a.target,d)),items:activeItems(d,map),relations:d.relations.filter(r=>participates({kind:'person',id:r.from},d)&&participates({kind:'person',id:r.to},d)&&(!r.object||d.objects.some(o=>o.id===r.object)&&participates({kind:'object',id:r.object},d))),panels:d.panels.filter(p=>p.person===undefined||participates({kind:'person',id:p.person},d))};
 const lines=[],en=lang==='en',pLabel=id=>targetLabel({kind:'person',id},d,map,lang);
 const explicit=d.people.filter(p=>p.inScene===true);if(explicit.length)lines.push((en?'In the scene: ':'参与画面：')+explicit.map(p=>pLabel(p.id)).join(en?', ':'、'));
 const fieldNames={identity:['基本描述','description'],age:['年龄','age'],'skin-depth':['肤色深浅','skin tone depth'],'skin-undertone':['肤色底色','skin undertone'],'hair-color':['发色','hair color'],'eye-color':['瞳色','eye color'],color:['颜色','color'],pattern:['图案','pattern'],'pattern-scale':['图案尺度','pattern scale'],'pattern-color':['图案颜色','pattern color'],sleeve:['袖长','sleeves'],length:['长度','length'],direction:['方向位置','direction / position'],text:['文案','text'],literal:['补充描述','description']};
 const describe=a=>{const value=valueIn(a.value,lang);if(a.key==='literal'||a.key==='identity')return value;if(a.key==='hair-color')return en?value+' hair':value+'头发';if(a.key==='eye-color')return en?value+' eyes':value+'眼睛';if(a.key==='text')return (en?'text: ':'文案：')+'“'+value+'”';return fieldNames[a.key][en?1:0]+(en?': ':'：')+value;};
 for(const person of d.people){const attrs=d.attributes.filter(a=>a.target.kind==='person'&&a.target.id===person.id);if(attrs.length)lines.push(pLabel(person.id)+(en?': ':'：')+attrs.map(describe).join(en?', ':'、'));}
 for(const o of d.objects){
  const attrs=d.attributes.filter(a=>a.target.kind==='object'&&a.target.id===o.id),color=attrs.find(a=>a.key==='color');
  const name=(color?valueIn(color.value,lang)+(en?' ':''):'')+(o.termId?map.get(o.termId)?.[lang]:valueIn(o.name,lang));
  const detail=attrs.filter(a=>a.key!=='color').map(describe);
  const itemWords=d.items.filter(x=>x.target?.kind==='object'&&x.target.id===o.id).map(x=>x[lang]||map.get(x.id)?.[lang]||'');
  detail.push(...itemWords);
  const isSharedUsed=o.type==='prop'&&(d.relations.some(r=>r.object===o.id)||d.items.some(x=>x.object===o.id&&map.get(x.id)?.action));if(isSharedUsed&&!detail.length&&!color)continue;
  const parts={上装:'upper body',下装:'lower body',连体:'one-piece',外套:'outerwear',鞋:'feet',眼部:'eyes',手部:'hands',肩部:'shoulder',耳部:'ears',颈部:'neck',头部:'head',手腕:'wrist',背部:'back',内层:'inner layer',外层:'outer layer'};
  const placement=[o.part,o.layer].filter(Boolean).map(v=>en?parts[v]||v:v).join(en?', ':'、');
  const verbs={garment:['穿',' wears '],accessory:['佩戴',' wears '],aid:['使用',' uses ']};
  const prefix=o.person!==undefined?(verbs[o.type]?pLabel(o.person)+verbs[o.type][en?1:0]:pLabel(o.person)+(en?' — ':'的')):'';
  lines.push(prefix+name+(placement?(en?' (':'（')+placement+(en?')':'）'):'')+(detail.length?(en?': ':'：')+detail.join(en?', ':'、'):''));
 }
 const sceneAttrs=d.attributes.filter(a=>a.target.kind==='scene');if(sceneAttrs.length)lines.push((en?'Scene: ':'画面：')+sceneAttrs.map(describe).join(en?', ':'、'));
 for(const x of d.items.filter(x=>x.target&&x.target.kind!=='object'&&!map.get(x.id)?.action))lines.push(targetLabel(x.target,d,map,lang)+(en?': ':'：')+(x[lang]||map.get(x.id)?.[lang]||''));
 for(const x of d.items.filter(x=>map.get(x.id)?.action&&participates({kind:'person',id:x.person},d)&&(!x.object||participates({kind:'object',id:x.object},d)))){const template=map.get(x.id).action.output[lang],values={person:pLabel(x.person),object:x.object?targetLabel({kind:'object',id:x.object},d,map,lang):''};lines.push(template.replace(/\{(person|object)\}/g,(_,key)=>values[key]));}
 for(const r of d.relations||[]){const term=map.get(r.termId),template=term?.relation?.output?.[r.mode]?.[lang];if(!template)continue;const values={from:pLabel(r.from),to:pLabel(r.to),object:r.object?targetLabel({kind:'object',id:r.object},d,map,lang):''};lines.push(template.replace(/\{(from|to|object)\}/g,(_,key)=>values[key]));}
 if(d.panels?.length){lines.push(en?`${d.panels.length} panels:`:`${d.panels.length} 格画面：`);const names={front:['正面','front view'],side:['侧面','side view'],back:['背面','back view']};d.panels.forEach((p,i)=>lines.push(`${i+1}. `+[(p.person!==undefined?pLabel(p.person):''),p.view?names[p.view][en?1:0]:'',valueIn(p.content,lang)].filter(Boolean).join(en?' — ':' · ')));}
 return lines.join('\n');
}
export function deletionImpact(d,target,map){
 const objects=d.objects.filter(o=>target.kind==='object'?o.id===target.id:o.person===target.id).map(o=>o.id),affected=t=>t&&(sameTarget(t,target)||t.kind==='object'&&objects.includes(t.id));
 return {objects,items:d.items.filter(x=>affected(x.target)||objects.includes(x.object)||!x.target&&target.kind==='person'&&map.get(x.id)?.category==='person'&&x.person===target.id),attributes:d.attributes.filter(a=>affected(a.target)),relations:d.relations.filter(r=>target.kind==='person'&&(r.from===target.id||r.to===target.id)||objects.includes(r.object)),panels:d.panels.filter(p=>target.kind==='person'&&p.person===target.id)};
}
export function deleteEntity(d,target,map){const hit=deletionImpact(d,target,map);if(target.kind==='person'){if(d.people.length<=1)throw Error('至少保留一个人物记录。');d.people=d.people.filter(p=>p.id!==target.id);}d.objects=d.objects.filter(o=>!hit.objects.includes(o.id));for(const key of ['items','attributes','relations','panels'])d[key]=d[key].filter(x=>!hit[key].includes(x));return hit;}
