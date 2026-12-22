import scenes from './scene-atlas.json' with {type:'json'};
import poses from './pose-atlas.json' with {type:'json'};
// Browse records; scene draft IDs and pose bindings stay compatible with the local version.
export const extraHubs=[{id:'poses',name:'姿态',color:'#885588'},{id:'scenes',name:'场景',color:'#276d70'}];
export const extraGroups=[],extraTerms=[];
for(const [hub,rows] of [['poses',poses],['scenes',scenes]]){
 const groups=new Map();
 for(const [i,r] of rows.entries()){
  const scene=hub==='scenes',id=(scene?'scene-atlas.':'pose-card.')+r.id,primary=r.parts[0],label=scene?r.term:r.sub;
  let g=groups.get(r.group);
  if(!g){g={id:hub+'-group-'+(groups.size+1),hub,name:r.group,ids:[],sections:[]};groups.set(r.group,g);extraGroups.push(g)}
  g.ids.push(id);let sec=g.sections.find(x=>x.name===label);if(!sec){sec={name:label,ids:[]};g.sections.push(sec)}sec.ids.push(id);
  extraTerms.push({id,category:scene?'technique':'person',sub:scene?'scene-atlas':'pose',order:8000+i,
   displayName:r.title,zh:primary.zh,en:primary.en,expressions:{zh:[primary.zh],en:[primary.en]},description:primary.zh,
   aliases:[r.id,r.group,r.sub,r.section,r.englishTerm,r.definition,r.reading,...(r.searchAliases||[]),...(r.references||[]).filter(v=>v.role!=='辨认反例'&&v.role!=='旁参对照').map(v=>v.title),...r.parts.flatMap(v=>[v.zh,v.en])].filter(Boolean),
   image:r.thumb,imageFull:r.src,imageStatus:'reviewed',sourceRefs:r.references||[],relatedTermIds:[],relations:{},atlasRow:r.id,album:hub,original:r})
 }
}

// Scene terms group several distinct plates. Use the stable termId, not the title or number of batches.
export function sceneQuantity(rows){return new Set(rows.map(row=>row.termId)).size+' 个场景词 · '+rows.length+' 幅图';}
export const sceneQuantities=new Map([['',sceneQuantity(scenes)],...extraGroups.filter(g=>g.hub==='scenes').map(g=>[g.id,sceneQuantity(scenes.filter(r=>r.group===g.name))])]);

// The site keeps its original group IDs (and the approved cover within each term);
// navigation follows the reading catalogue rather than the order of production batches.
const ranks=new Map(scenes.map(r=>['scene-atlas.'+r.id,r.browseOrder]));
for(const g of extraGroups.filter(g=>g.hub==='scenes')){
 g.sections.sort((a,b)=>ranks.get(a.ids[0])-ranks.get(b.ids[0]));g.ids=g.sections.flatMap(s=>s.ids);
}
extraGroups.sort((a,b)=>a.hub===b.hub&&a.hub==='scenes'?ranks.get(a.ids[0])-ranks.get(b.ids[0]):0);
