import {mediaSource} from './word-cards.js';
import {canDisplay} from './custom.js';
import {hubs,browseGroups,browsingTitle,findTerms,groupFor,hubFor,lookupGuidance,referenceMatch,nearbyExample,quickHints} from './browse-model.js';
import {wipeSets} from './comparison-view.js';
import {sceneCue,sceneObservation} from './scene-reading.js';

// A lens on the original catalogue. Never owns a selection, draft, or its own copy of a term.
const make=(tag,cls,text)=>{
 const node=document.createElement(tag);
 if(cls)node.className=cls;
 if(text)node.textContent=text;
 return node;
};
function thumb(t){
 const img=make('img');img.alt='';img.loading='lazy';img.decoding='async';img.src=mediaSource(t);if(t.wordCue)img.alt=t.imageStatus==='personal'?'个人配图':'词卡：'+t.wordCue;return img;
}
function button(cls,text){
 const b=make('button',cls,text);b.type='button';return b;
}
export function searchFacets(matches,hits){
 const totals=new Map();
 for(const t of matches){const hub=hubFor(t);totals.set(hub,(totals.get(hub)||0)+1)}
 if(totals.size<2)return;
 const nav=make('nav','result-facets');
 nav.setAttribute('aria-label','只看一类查找结果');
 for(const {id,name} of [{id:'',name:'全部'},...hubs.filter(h=>totals.has(h.id))]){
  const b=button('',name);b.dataset.facet=id;
  b.append(make('span','',String(id?totals.get(id):matches.length)));
  b.setAttribute('aria-pressed',String(hits===id));nav.append(b);
 }
 return nav;
}
// The index is a temporary view. Navigation and selection remain in the
// original gallery; opening a detail uses the same term and the same target.
export function installAtlas(map,read,current){
 const index=document.querySelector('#scene-index'),search=index.querySelector('input');
 const select=index.querySelector('select'),clear=index.querySelector('[data-index-clear]');
 const host=index.querySelector('.atlas-shelves'),status=index.querySelector('[role="status"]');
 const guide=index.querySelector('.atlas-note'),nav=index.querySelector('.atlas-hubs');
 const tabs=hubs.map(h=>{
  const tab=button('',h.name);tab.dataset.atlasHub=h.id;nav.append(tab);return tab;
 });
 let trigger,lastTerm,active,groups;
 function choose(hub,q='',id=''){
  active=hubs.find(h=>h.id===hub);
  groups=browseGroups.filter(g=>g.hub===hub);
  index.dataset.hubId=hub;
  for(const tab of tabs)tab.setAttribute('aria-pressed',String(tab.dataset.atlasHub===hub));
  select.replaceChildren(new Option('全部分组',''));
  for(const g of groups){
   const size=hub==='scenes'?g.sections.length+' 词':g.ids.length+' 项';
   select.add(new Option(g.name+' · '+size,g.id));
  }
  select.hidden=groups.length===1;
  if(groups.length>1&&groups.some(g=>g.id===id))select.value=id;
  search.placeholder=hub==='person'?'搜造型或基础表达':'搜'+active.name;
  search.setAttribute('aria-label','在'+active.name+'图鉴中查找');
  search.value=q;display();
 }
 // An unfiltered shelf is a table of contents. A search instead ranks
 // across shelves, and a precise hit opens out into the actual matching plates.
 function coversFor(hits,filtered=false){
  const covers=make('div','atlas-covers');
  for(const {section,ids,group} of hits){
   const cover=map.get(ids[0]),b=button('atlas-cover');b.dataset.atlasCover=cover.id;
   const label=make('span','',section.name),pic=make('span','cover-image');
   b.title=sceneCue(cover.original);
   const count=filtered&&ids.length<section.ids.length?'匹配 '+ids.length+' / '+section.ids.length:ids.length+' 幅';
   pic.append(thumb(cover),make('small','',count));
   b.append(pic,label);
   if(filtered){
    const ref=referenceMatch(cover,search.value);
    b.append(make('small','cover-caption',group+' · '+browsingTitle(cover)));
    if(ref)b.append(make('small','cover-caption','参照：'+ref));
   }
   covers.append(b);
  }
  return covers;
 }
 function preview(hits){
  const page=make('section','atlas-preview'),one=hits.length===1;
  const rows=hits.flatMap(hit=>hit.ids.map(id=>map.get(id))),r=rows[0].original;
  const title=make('h3','',one?r.term:'匹配的画面');
  if(one){
   title.append(make('span','',hits[0].group+'  /  '+r.englishTerm));
   page.append(title,make('p','atlas-definition',sceneCue(r)));
  }else page.append(title);
  page.append(plates(rows,one));return page;
 }
 function plates(rows,sameScene=false){
  const grid=make('div','atlas-plates');
  for(const t of rows){
   const b=button('atlas-plate'),pic=thumb(t),caption=make('span','plate-legend');
   b.dataset.atlasCover=t.id;
   const label=make('strong','',browsingTitle(t));
   const scene=t.album==='scenes';
   if(!sameScene)caption.append(make('small','',scene?t.original.term:groupFor(t)?.name||'人物基础表达'));
   const ref=scene&&referenceMatch(t,search.value);
   caption.append(label);
   if(ref)caption.append(make('small','ref-hit','参照：'+ref));
   caption.append(make('span','plate-observation',scene?sceneObservation(t.original):quickHints[t.id]||t.description),make('span','plate-read','查看详情 →'));
   b.append(pic,caption);grid.append(b);
  }
  return grid;
 }
 function sceneShelf(fragment,q,id){
  const rank=new Map(q?findTerms(q,'scenes').map((t,i)=>[t.id,i]):[]);
  const results=[];
  for(const group of groups){
   if(id&&group.id!==id)continue;
   const hits=[];
   for(const section of group.sections){
    const ids=q?section.ids.filter(k=>rank.has(k)).sort((a,b)=>rank.get(a)-rank.get(b)):section.ids;
    if(ids.length)hits.push({section,ids,group:group.name});
   }
   if(!hits.length)continue;
   results.push(...hits);
   if(!q){
    const page=make('section'),title=make('h3','',group.name);
    title.append(make('span','',hits.length+' 词'));
    page.append(title,coversFor(hits));fragment.append(page);
   }
  }
  const count=results.length;
  if(q&&count){
   results.sort((a,b)=>rank.get(a.ids[0])-rank.get(b.ids[0]));
   if(count===1||(count<=3&&results.every(h=>h.ids.length===1)))fragment.append(preview(results));
   else fragment.append(make('h3','','匹配的场景'),coversFor(results,true));
  }
  const plates=results.reduce((n,r)=>n+r.ids.length,0);
  status.textContent=count+' 个场景词'+(count?' · '+plates+' 幅':'');
  return count;
 }
 // A small contact sheet, not another gallery. Only a precise search shows
 // the visual cue; a normal shelf keeps the pictures and names side by side.
 function sheet(fragment,name,items){
  const page=make('section'),title=make('h3','',name),grid=make('div','atlas-covers term-covers');
  title.append(make('span','',items.length+' 项'));
  for(const t of items){
   const cover=button('atlas-cover'),pic=make('span','cover-image');
   cover.dataset.atlasCover=t.id;pic.append(thumb(t));
   cover.append(pic,make('span','cover-title',browsingTitle(t)));
   if(t.basicOnly)cover.append(make('small','cover-caption','人物基础表达'));
   grid.append(cover);
  }
  page.append(title,grid);fragment.append(page);
 }
 function termShelf(fragment,q,id){
  let count=0;
  if(q){
   const matches=findTerms(q,active.id,id||null);
   count=matches.length;
   if(count&&count<=4)fragment.append(plates(matches));
   else if(count)sheet(fragment,'匹配的画面',matches);
  }else{
   for(const g of groups){
    if(id&&id!==g.id)continue;
    // A shelf can be a large collection (e.g. classic painters), or a single
    // family of actions. Use existing subheadings instead of inventing tags.
    const divided=g.sections?.length&&(id||g.ids.length>=25||active.id==='poses');
    const parts=divided?g.sections:[g];
    for(const part of parts){
     const prefix=divided&&!id?g.name+' / ':'';
     sheet(fragment,prefix+part.name,part.ids.map(k=>map.get(k)));
     count+=part.ids.length;
    }
   }
  }
  status.textContent=active.name+' · '+count+' 项';
  return count;
 }
 function jump(hub,query,text){
  const b=button('atlas-query',text);b.dataset.query=query;b.dataset.jumpHub=hub;return b;
 }
 function noResults(q,id){
  const empty=make('div','atlas-empty');
  const elsewhere=new Set(findTerms(q).map(hubFor));
  const near=!elsewhere.size&&nearbyExample(q);
  const heading=near?'还没收录「'+q+'」':id?'这个分组里没有找到':'「'+active.name+'」里没有找到';
  empty.append(make('strong','',heading));
  if(near){
   empty.append(make('p','',near.text));
   const target=findTerms(near.next).find(groupFor);
   if(target)empty.append(jump(hubFor(target),near.next,'另查「'+near.next+'」'));
  }else if(id&&elsewhere.has(active.id)){
   empty.append(make('p','','取消分组限制，就能在「'+active.name+'」里找到「'+q+'」。'));
   const reset=button('atlas-reset','查看所有分组');reset.dataset.keepQuery='';empty.append(reset);
  }else if(elsewhere.size){
   empty.append(make('p','','在这些地方能找到「'+q+'」：'));
   for(const h of hubs)if(elsewhere.has(h.id))empty.append(jump(h.id,q,h.name+' →'));
  }else empty.append(make('p','','试试短一点的词，或直接看图找。'));
  if(!empty.querySelector('.atlas-reset'))empty.append(button('atlas-reset','浏览全部'+active.name));
  return empty;
 }
 function display(){
  const q=search.value.trim(),id=select.value,fragment=document.createDocumentFragment();
  const count=(active.id==='scenes'?sceneShelf:termShelf)(fragment,q,id);
  if(!count)fragment.append(noResults(q,id));
  // The guidance scrolls with the pictures, even on a short landscape screen.
  host.replaceChildren(guide,fragment);host.scrollTop=0;clear.hidden=!search.value;
  const [note]=lookupGuidance(q,active.id);
  guide.hidden=!note||!count;guide.replaceChildren();
  if(note&&count){
   guide.append((note.related?'相关画面 · ':'')+note.text);
   if(note.next){
    const target=findTerms(note.next).find(groupFor);
    if(target)guide.append(jump(hubFor(target),note.next,note.next+' →'));
   }
  }
 }
 function focusIndex(){
  (matchMedia('(pointer:coarse)').matches?index.querySelector('h2'):search).focus({preventScroll:true});
 }
 function show(source){
  trigger=source;lastTerm=null;
  const state=current();
  choose(state.category,state.query,state.group);
  index.showModal();focusIndex();host.scrollTop=0;
 }
 document.addEventListener('click',e=>{const b=e.target.closest('[data-scene-index]');if(b)show(b)});
 index.addEventListener('click',e=>{
  const b=e.target.closest('button');
  if(b?.matches('[data-index-close]'))index.close();
  if(b?.dataset.atlasHub&&b.dataset.atlasHub!==active.id)choose(b.dataset.atlasHub);
  if(b?.dataset.query){
   choose(b.dataset.jumpHub,b.dataset.query);host.querySelector('[data-atlas-cover]')?.focus({preventScroll:true});
  }
  if(b?.matches('[data-index-clear]')){search.value='';display();focusIndex()}
  if(b?.matches('.atlas-reset')){choose(active.id,b.hasAttribute('data-keep-query')?search.value:'');focusIndex()}
  if(b?.dataset.atlasCover){lastTerm=b;read(b.dataset.atlasCover)}
  if(e.target===index){const r=index.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)index.close()}
 });
 search.oninput=e=>{if(!e.isComposing)display()};
 search.oncompositionend=select.onchange=display;
 search.onkeydown=e=>{
  if(e.isComposing||e.keyCode===229)return;
  if(e.key==='Enter'){e.preventDefault();host.querySelector('[data-atlas-cover]')?.click()}
  if(e.key==='Escape'&&search.value){e.preventDefault();search.value='';display()}
 };
 index.addEventListener('keydown',e=>{
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();search.focus();search.select()}
 });
 index.addEventListener('close',()=>{if(!document.querySelector('dialog[open]'))trigger?.focus({preventScroll:true})});
 return {get open(){return index.open},resume(){lastTerm?.focus({preventScroll:true})}};
}

function sceneCompare(ids){
 const b=button('scene-compare','选这 '+ids.length+' 幅对比');b.dataset.compareSet=ids.join(',');
 b.title='把这 '+ids.length+' 幅加入对比，保留已挑的图';b.setAttribute('aria-label',b.title);
 return b;
}
const contrasts=new Map([
 ['style-014',['style-015','style-007']],['style-015',['style-014','style-007']],
 ['medium-2',['medium-3','medium-4']],['medium-4',['medium-2','medium-11']],
 ['direction-2',['direction-1','direction-3']],['direction-3',['direction-2','direction-6']],
 ['quality-1',['quality-2','quality-4']],['quality-2',['quality-1','quality-4']],
 ['layout-2',['layout-1','layout-3']],['angle-2',['angle-4','angle-3']],
 ['space-3',['space-4','space-7']],['optics-1',['optics-2','optics-3']]
]);
// Only matched illustration templates can use the sliding divider.
// Scene plates are different compositions: offer parallel reading, not an overlay.
export function illustrateNeighbors(t,map,media){
 if(!media||t.hidden||t.withdrawn||!canDisplay(t))return;
 const group=groupFor(t),shelf=make('section','detail-neighbors');
 if(!group)return;
 if(t.album==='scenes'){
  const ids=group.sections.find(s=>s.ids.includes(t.id))?.ids;
  if(!ids||ids.length<2)return;
  const heading=make('div','neighbor-title'),rail=make('div','sibling-row');
  heading.append(make('strong','',t.original.term),sceneCompare(ids));
  for(const id of ids){
   const item=map.get(id),b=button('sibling');
   b.dataset.sibling=id;b.setAttribute('aria-current',String(id===t.id));
   b.append(thumb(item),make('span','',browsingTitle(item)));
   rail.append(b);
  }
  shelf.append(heading,rail);
 }else{
  if(t.album||['focus-1','focus-5'].includes(t.id))return;
  const peers=wipeSets(group.ids.map(id=>map.get(id))).find(s=>s.terms.includes(t))?.terms;
  if(!peers)return;
  const at=peers.indexOf(t);
  const candidates=[...(contrasts.get(t.id)||[]).map(id=>map.get(id)),peers[at+1],peers[at-1],...peers];
  const choices=[...new Set(candidates.filter(p=>p!==t&&peers.includes(p)))].slice(0,2);
  const row=make('div','compare-links');
  for(const peer of choices){
   const b=button('quick-wipe');b.dataset.trayWipe=t.id+','+peer.id;
   b.append(thumb(peer),make('span','',browsingTitle(peer)));
   b.setAttribute('aria-label','与'+browsingTitle(peer)+'拖线对比');row.append(b);
  }
  shelf.classList.add('pair-neighbors');
  shelf.append(make('strong','neighbor-title','同一场景，拖线看差别'),row);
 }
 media.append(shelf);
}
