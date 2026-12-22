import {installBench} from './flow-bench.js';
import {lookupCore} from './flow-intent.js';
import {illustratedPairs} from './lookups.js';
import {installAtlas,illustrateNeighbors,searchFacets} from './explore.js';
import {searchPages} from './search-pages.js';
import {sceneObservation,sceneReading,sceneSources,sceneJumps} from './scene-reading.js';
import {englishOutputNotes,showEnglishNotes} from './english-output-notes.js';
import {extraHubs,sceneQuantities} from './atlas.js';
import {choiceNote,extraNote} from './read-cues.js';
import {mountPromptReading} from './reading-loader.js';
import {installMobile,touchWorkspace} from './mobile.js';
import {installTour} from './tour.js';
import {findSettings,settingEntries} from './settings-search.js';
import {installEntityEditor} from './entity-editor.js';
import {hasDraftContent,activeItems,targetLabel,targetKey,deletionImpact,deleteEntity} from './draft-entities.js';
import {mediaHTML,installImageViewer,hasGuide,syncTeachingUI,teachingDetails} from './image-viewer.js';
import {installWipeComparison,comparisonSets,wipeSets,nearHint} from './comparison-view.js';
import {browsingTitle,hubs,browseGroups,hubFor,groupFor,browseOrder,findTerms,toggleComparison,quickHints,lookupGuidance,suggestedSearches,nearbyExample,referenceMatch} from './browse-model.js';
import {categories,subcategories,terms,catalogVersion} from './catalog.js';
import {blockers,conflictsIn,relationConflicts} from './conflicts.js';
import {termMap,subMap,sorted,selectionKey,output,draftOutput,inspectDraft,emptyDraft,clone,createHistory,expression,labelPerson} from './pose-model.js';
import {DRAFT_KEY} from './draft-store.js';
import {RecentDraftStore} from './recent-drafts.js';
const $=s=>document.querySelector(s),esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let draft=emptyDraft(),category='art',sub=null,person=0,comparison=[],layout='auto',poolLayout='compact',surfaceStyle='workbench',theme='light',ready=false,located=null,toastTimer,locateTimer,restoreTimer,restoreClosingTimer,restoreOpenFrame,activeDraftId=null,unsaved=false;
let query=$('#term-search').value.trim(),searchLocal=false,viewMode='browse',detailId=null,materialTarget=null;
let syncMobileComparison,facet='',searchHome=null;
const atlas=installAtlas(termMap,openDetail,()=>{
 if(!query||viewMode==='compare')return {category,group:sub};
 const first=galleryResults().list[0]||findTerms((nearbyExample(query)||nearbyExample(lookupCore(query)))?.next||query)[0];
 return {category:facet||(first?hubFor(first):category),query};
});
const viewScroll={browse:0,compare:0};
const navigation=new Map(),collapsed=new Set(),history=createHistory(20),prefsKey='visual-prompt-lexicon:preferences:v1';
let storage;try{storage=window.localStorage;}catch{storage={getItem(){throw Error('存储访问受限');},setItem(){throw Error('存储访问受限');}};}
// The local test server supplies an isolated storage key; hosted pages never use it.
const qaKey=['localhost','127.0.0.1'].includes(location.hostname)?$('meta[name="qa-storage"]')?.content:null;
const store=new RecentDraftStore(storage,qaKey||DRAFT_KEY);
const personName=id=>'人物 '+(draft.people.find(p=>p.id===id)?.label||labelPerson(id));
const darkCategoryColors={poses:'#e3afd9',scenes:'#9ed8d2',person:'#f6a36f',camera:'#8bb5ff',composition:'#72cfdd',light:'#e5c46e',color:'#75d9ab',art:'#c5a2ff',technique:'#eda2cd',material:'#b5c3d5'};
const categoryColor=id=>theme==='dark'?(darkCategoryColors[id]||'#c5a2ff'):(categories.find(c=>c.id===id)||extraHubs.find(c=>c.id===id)).color;
const tint=t=>categoryColor(hubFor(t));
const itemFor=t=>({id:t.id,person:t.category==='person'?person:0,zh:t.zh,en:t.en,...(t.category==='material'&&materialTarget?{target:{kind:'object',id:materialTarget}}:{})});
function poseInDraft(t){const id='atlas.pose.'+t.atlasRow;return draft.items.some(x=>x.id===id&&x.person===person||x.id===id+'.camera')||draft.relations.some(x=>x.termId===id||x.termId===id+'.camera')}
const selected=t=>t.album==='poses'?poseInDraft(t):draft.items.find(x=>selectionKey(x)===selectionKey(itemFor(t)));
const locks=t=>blockers(draft.items,itemFor(t));
function notify(message){$('#toast').textContent=message;$('#toast').classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').classList.remove('visible'),3000);}
// Compare user content, not save timestamps, format revisions or the next unused ID.
const contentKey=d=>JSON.stringify([d.items,d.people,d.objects,d.attributes,d.relations,d.panels,d.memo]);
let savedContent=contentKey(draft);
function warnOnLeave(event){event.preventDefault();event.returnValue='';}
function setDirty(value){
 if(value===unsaved)return;
 unsaved=value;
 if(value)window.addEventListener('beforeunload',warnOnLeave);
 else window.removeEventListener('beforeunload',warnOnLeave);
}
function recordSaved(){savedContent=contentKey(draft);setDirty(false);}
function banner(message){
 if(!message)$('#pending-recovery').hidden=true;
 $('#storage-banner').hidden=!message;
 $('#storage-message').textContent=(unsaved?'当前修改尚未保存。':'')+(message||'');
 $('#save-state').textContent=message?(unsaved?'修改未保存':'存储需处理'):'已保存';
}
function remember(label,value=draft){history.push({...clone(value),savedRecordId:activeDraftId},label);}
function persist(options={}){
 $('#save-state').textContent='正在保存…';
 const result=ready?store.write(draft,{id:activeDraftId,...options}):{ok:false,error:'浏览器暂时无法保存，请先导出当前稿。'};
 if(result.ok){activeDraftId=result.id;draft.savedAt=result.modifiedAt;recordSaved();}
 else setDirty(contentKey(draft)!==savedContent);
 banner(result.ok?'':result.error);return result.ok;
}
const palettes={
 workbench:{light:'瓷白靛蓝',teal:'鼠尾草绿',orange:'陶土暖橘',rose:'雾紫梅色',dark:'石墨夜色'},
 glass:{light:'亮色 · 晴空冰川',dark:'深色 · 深空星幕'},
 editorial:{light:'亮色 · 日光书房',dark:'深色 · 暗金藏书阁'}
};
const surfaceTones={workbench:'light',glass:'light',editorial:'light'};
function savePrefs(){try{storage.setItem(qaKey?qaKey+':prefs':prefsKey,JSON.stringify({layout,poolLayout,theme,surfaceStyle,surfaceTones,language:$('#language').value,format:$('#format').value}));}catch{notify('外观或布局偏好未保存；当前选择仍可导出。');}}
try{const p=JSON.parse(storage.getItem(qaKey?qaKey+':prefs':prefsKey)||'{}');if(['auto','list','grid'].includes(p.layout))layout=p.layout;if(['compact','rows'].includes(p.poolLayout))poolLayout=p.poolLayout;if(['workbench','editorial','glass'].includes(p.surfaceStyle))surfaceStyle=p.surfaceStyle;if(['light','teal','orange','rose','dark'].includes(p.theme))theme=p.theme;surfaceTones.workbench=theme;surfaceTones[surfaceStyle]=Object.hasOwn(palettes[surfaceStyle],theme)?theme:'light';for(const style of Object.keys(palettes)){const saved=p.surfaceTones?.[style];if(Object.hasOwn(palettes[style],saved))surfaceTones[style]=saved;}if(['zh','en'].includes(p.language))$('#language').value=p.language;if(['plain','A','B'].includes(p.format))$('#format').value=p.format;}catch{}
function applySurface(){
 const root=document.documentElement, select=$('#theme');theme=surfaceTones[surfaceStyle];
 root.dataset.style=surfaceStyle;root.dataset.theme=theme;$('#surface-style').value=surfaceStyle;
 $('#palette-label').textContent=surfaceStyle==='workbench'?'配色':'明暗';
 select.replaceChildren(...Object.entries(palettes[surfaceStyle]).map(([value,name])=>new Option(name,value)));select.value=theme;
}
applySurface();
$('#surface-style').onchange=e=>{surfaceStyle=e.target.value;applySurface();savePrefs();renderAll('#surface-style');};
function download(name,text,type='application/json'){const a=document.createElement('a'),url=URL.createObjectURL(new Blob([text],{type}));a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}
function exportDraft(){download('画词当前草稿.json',JSON.stringify({...draft,catalogVersion,savedAt:new Date().toISOString()},null,2));}
function exportBackup(){try{const backup=storage.getItem(store.baseKey+':recovery');const current=storage.getItem(store.key);const legacy=storage.getItem(store.baseKey);download('画词恢复备份.json',JSON.stringify({notice:'恢复备份包含原始记录；不是可直接导入的当前稿。',records:backup,currentRaw:current,legacyRaw:legacy},null,2));}catch{notify('浏览器无法读取备份；请先导出当前内存草稿。');}}
let decisionCancel=()=>{};
function dialog(title,body,actions,cancel=()=>{}){const d=$('#decision');if(d.open)d.close();$('#decision-title').textContent=title;$('#decision-body').innerHTML=body;$('#decision-actions').innerHTML='';decisionCancel=cancel;for(const action of actions){const button=document.createElement('button');button.textContent=action.label;if(action.primary)button.className='primary';if(action.id)button.id=action.id;button.onclick=()=>{d.close();action.run();};$('#decision-actions').append(button);}d.showModal();}
$('#decision').addEventListener('cancel',()=>decisionCancel());
function reportHTML(report){const d=report.draft;return `<p>${d?`可恢复 ${d.items.length} 项词条、${d.people.length} 个人物、${d.objects.length} 个对象、${d.attributes.length} 项设置、${d.relations.length} 条关系、${d.panels.length} 格内容。保存时间：${esc(d.savedAt?new Date(d.savedAt).toLocaleString():'未记录')}`:'未能读取可用内容。'}</p>${report.migrated?`<p>旧版草稿将升级为第 ${esc(d.version)} 版；原文先留恢复备份。</p>` :''}${report.issues.length?`<div class="issue-list"><b>需要注意</b><ul>${report.issues.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div>`:''}<p class="muted">确认后更新这份草稿的修改时间；异常原文保留在恢复备份。</p>`;}
function hideRestore(immediate=false){clearTimeout(restoreTimer);clearTimeout(restoreClosingTimer);cancelAnimationFrame(restoreOpenFrame);const panel=$('#restore-notice');panel.dataset.open='false';$('#restore-draft').setAttribute('aria-expanded','false');const finish=()=>{panel.hidden=true;$('#restore-actions').replaceChildren();};if(immediate||panel.hidden||matchMedia('(prefers-reduced-motion: reduce)').matches)finish();else restoreClosingTimer=setTimeout(finish,220);}
function scheduleRestoreHide(){clearTimeout(restoreTimer);const panel=$('#restore-notice');if(panel.hidden||panel.matches(':hover')||panel.querySelector(':focus-visible'))return;restoreTimer=setTimeout(()=>{if(!panel.matches(':hover')&&!panel.querySelector(':focus-visible'))hideRestore();},3000);}
function restoreNotice(title,body,actions){hideRestore(true);$('#restore-title').textContent=title;$('#restore-body').innerHTML=body;for(const action of actions){const button=document.createElement('button');button.textContent=action.label;button.id=action.id;if(action.primary)button.className='primary';button.onclick=()=>{hideRestore();action.run();};$('#restore-actions').append(button);}const panel=$('#restore-notice');panel.hidden=false;$('#draft-menu').open=false;const entry=$('#draft-menu').getBoundingClientRect();panel.style.transformOrigin=`${entry.left+entry.width/2-panel.offsetLeft}px ${entry.top+entry.height/2-panel.offsetTop}px`;panel.getBoundingClientRect();$('#restore-draft').setAttribute('aria-expanded','true');restoreOpenFrame=requestAnimationFrame(()=>panel.dataset.open='true');scheduleRestoreHide();}
function newWorkingDraft(){if((unsaved||(!activeDraftId&&hasDraftContent(draft)))&&!persist())return;const blank=store.markBlank();if(!blank.ok){banner(blank.error);return;}ready=true;banner('');$('#draft-menu').open=false;if(activeDraftId||draft.items.length||draft.memo)remember('新建构思');activeDraftId=null;draft=emptyDraft();recordSaved();person=0;comparison=[];resetDraftView();hideRestore();renderAll();$('#save-state').textContent='新稿 · 编辑后保存';}
function openRecent(){const snapshot=store.snapshot();if(snapshot.error){banner(snapshot.error);return;}const cards=snapshot.entries.map(entry=>{const report=inspectDraft(entry.raw),d=report.draft;return `<article class="recent-draft" data-record="${esc(entry.id)}"><div><strong>${entry.modifiedAt.startsWith('1970-')?'时间未记录':esc(new Date(entry.modifiedAt).toLocaleString())}</strong><p>${d?d.items.length+' 项词条 · '+d.people.length+' 个人物 · '+d.objects.length+' 个对象 · '+d.attributes.length+' 项设置':'记录无法读取'}${entry.id===activeDraftId?' · 当前':''}</p>${d?'<small class="recent-preview">'+esc(d.items.slice(0,4).map(x=>termMap.get(x.id).zh).join('、')||d.memo.slice(0,40)||draftOutput(d).slice(0,40)||'空白构思')+'</small>':''}${report.issues.length?'<details class="recent-issues"><summary>需要检查 '+report.issues.length+' 项</summary><ul>'+report.issues.map(issue=>'<li>'+esc(issue)+'</li>').join('')+'</ul></details>':''}</div><button data-restore-record="${esc(entry.id)}" ${d?'':'disabled'}>恢复</button></article>`;}).join('');restoreNotice('最近的构思',cards||'<p>还没有保存的构思，开始选词即可自动保存。</p>',[{label:'新建构思',id:'new-draft',run:newWorkingDraft},{label:'收起',id:'close-recent',run:()=>{}}]);for(const button of $('#restore-body').querySelectorAll('[data-restore-record]')){const entry=snapshot.entries.find(e=>e.id===button.dataset.restoreRecord);button.onclick=()=>restoreEntry(entry);}}
function restoreEntry(entry){const latest=store.snapshot();if(latest.error){banner(latest.error);return;}const current=latest.entries.find(e=>e.id===entry.id);if(!current||current.raw!==entry.raw){notify('草稿内容有更新，请重新选择。');openRecent();return;}const report=inspectDraft(current.raw);if(!report.draft)return;const apply=()=>{const checked=store.snapshot();if(checked.error){banner(checked.error);return;}if(checked.entries.find(e=>e.id===current.id)?.raw!==current.raw){notify('草稿有更新，请重新选择。');openRecent();return;}store.accept(checked);remember('恢复构思');draft=report.draft;activeDraftId=current.id;person=draft.people[0].id;comparison=[];resetDraftView();ready=true;hideRestore();persist({backup:report.migrated||report.issues.length>0,reason:'恢复与迁移草稿'});renderAll();};if(report.issues.length){hideRestore();dialog('恢复可用内容？',reportHTML(report),[{label:'取消',run:()=>{}},{label:'保留原文并恢复',id:'confirm-recent',primary:true,run:apply}]);}else apply();}
$('#hide-restore').onclick=()=>{hideRestore();$('#draft-menu>summary').focus();};
$('#restore-notice').onpointerenter=()=>clearTimeout(restoreTimer);
$('#restore-notice').onpointerleave=scheduleRestoreHide;
$('#restore-notice').onfocusin=e=>{if(e.target.matches(':focus-visible'))clearTimeout(restoreTimer);};
$('#restore-notice').onfocusout=()=>requestAnimationFrame(scheduleRestoreHide);
$('#restore-notice').addEventListener('keydown',e=>{if(e.key==='Escape'){hideRestore();$('#draft-menu>summary').focus();}});
$('#restore-draft').onclick=()=>{if(!$('#restore-notice').hidden&&$('#restore-notice').dataset.open==='true'){hideRestore();return;}openRecent();};
$('#new-working-draft').onclick=newWorkingDraft;
$('#clear-comparison').onclick=()=>{comparison=[];renderComparisonOnly('#clear-comparison');notify('已清空对比，已选词条未改变。');};
$('#theme').onchange=e=>{theme=e.target.value;surfaceTones[surfaceStyle]=theme;document.documentElement.dataset.theme=theme;savePrefs();renderAll('#theme');};
function commit(label,change,focus){remember(label);change();persist();if(['取消词条','加入词条','删除词条','修改表达'].includes(label))renderSelection(focus);else renderAll(focus);}
function syncUndo(){const b=$('#undo');b.disabled=!history.size;b.title=history.size?'撤销：'+history.label:'暂无可撤销的操作';b.setAttribute('aria-label',b.title);b.textContent='↶ 撤销';$('#removed-feedback').hidden=true;}
function renderSelection(focus){
 // A choice changes buttons and conflict labels, not every photograph in the gallery.
 // Paged search owns its own markup cache. List view includes output examples.
 if(viewMode==='browse'&&!query&&(layout!=='list'||category==='scenes')){
  for(const card of document.querySelectorAll('#compare [data-card]')){
   const t=termMap.get(card.dataset.card),active=!!selected(t);
   const changed=active!==card.classList.contains('in-pool');
   if(!changed&&(t.album||active))continue;
   const b=card.querySelector('[data-add]');if(!b)continue;
   if(!changed&&!b.disabled&&!locks(t).length)continue;
   card.classList.toggle('in-pool',active);
   const body=b.closest('.card-body');cardBodyMarkup.delete(body);
   body.querySelector('.conflict-cause')?.remove();
   b.outerHTML=toggleButton(t,true,false,true);
  }
 }else renderCompare();
 bench.outputChanged();refreshDetail();
 const pool=$('#selected'),top=pool.scrollTop;renderPool();pool.scrollTop=top;
 syncUndo();
 if(focus)focusAt(focus);
}
function renderComparisonOnly(focus){
 if(viewMode==='browse'&&!query){
  for(const b of document.querySelectorAll('#compare .compare-choice')){
   const id=b.dataset.view;
   if(String(comparison.includes(id))===b.getAttribute('aria-pressed'))continue;
   cardBodyMarkup.delete(b.closest('.card-body'));b.outerHTML=compareChoice(termMap.get(id));
  }
  renderCompareTray();$('#compare-count').textContent=comparison.length||'';
  $('#clear-comparison').disabled=!comparison.length;syncMobileComparison?.();
 }else renderCompare();
 if(focus)focusAt(focus);
}
function focusAt(selector){requestAnimationFrame(()=>{const e=typeof selector==='string'?$(selector):null;e?.focus({preventScroll:true});});}
function renderAll(focus,parts){if(materialTarget&&!draft.objects.some(o=>o.id===materialTarget))materialTarget=null;if(!draft.people.some(p=>p.id===person))person=draft.people[0].id;const scrolls=['browse','compare','selected'].map(id=>[id,$('#'+id).scrollTop]);const expanded=[...document.querySelectorAll('#compare [data-card] details[open][data-section]')].map(e=>[e.closest('[data-card]').dataset.card,e.dataset.section]);renderNav();renderBrowse();renderCompare(parts);renderPool();for(const [id,key] of expanded){const d=$(`#compare [data-card="${id}"] [data-section="${key}"]`);if(d)d.open=true;}for(const [id,top] of scrolls)$('#'+id).scrollTop=top;refreshDetail();$('#memo').value=draft.memo;syncUndo();for(const b of document.querySelectorAll('[data-layout]'))b.setAttribute('aria-pressed',String(b.dataset.layout===layout));for(const b of document.querySelectorAll('[data-pool-layout]'))b.setAttribute('aria-pressed',String(b.dataset.poolLayout===poolLayout));if(focus)focusAt(focus);}
function centerWithinRow(current){
 const row=current.parentElement;
 if(row.scrollWidth<=row.clientWidth)return;
 const diff=current.getBoundingClientRect().left-row.getBoundingClientRect().left;
 row.scrollLeft+=diff+(current.offsetWidth-row.clientWidth)/2;
}
// Every top-level number counts a card. The scene heading still distinguishes
// the number of parent terms from the individual pictures that can be added.
const hubSizes=new Map(hubs.map(h=>[h.id,findTerms('',h.id).length]));
const gallery=findTerms(),pictures=gallery.filter(t=>t.image).length;
$('#library-size').textContent=pictures+' 图 · '+(gallery.length-pictures)+' 词卡';
$('#library-size').title='分享版共 '+gallery.length+' 项，部分示例以中英词卡呈现。另有 '+terms.filter(t=>t.basicOnly&&!t.hidden).length+' 项人物基础表达可搜索。';
function countLabel(name,hub,count,group=''){
 const text=esc(name+'，'+(hub==='scenes'?sceneQuantities.get(group):count+' 项'));
 return 'title="'+text+'" aria-label="'+text+'"';
}
function renderNav(){
 document.documentElement.style.setProperty('--accent',categoryColor(category));
 $('#categories').innerHTML=hubs.map(c=>{
  const n=hubSizes.get(c.id);
  return (c.id==='poses'?'<span class="picture-divider" aria-hidden="true"></span>':'')+
   '<button style="--cat:'+categoryColor(c.id)+'" data-category="'+c.id+'" aria-pressed="'+(category===c.id)+'" '+countLabel(c.name,c.id,n)+'><span>'+c.name+'</span><small>'+n+'</small></button>';
 }).join('');
 // A global query can show hair while browsing materials and vice versa.
 // Only offer targets for the cards on screen. A mixed result needs both.
 const list=bench.targets(galleryResults().list),showPeople=list.some(t=>t.category==='person');
 const materials=list.some(t=>t.category==='material');
 const showMaterial=materials&&(!showPeople||category==='material'||materialTarget||draft.objects.some(o=>o.type!=='text'));
 $('#people').innerHTML=showPeople?'<div class="person-context">人物词加入：<strong>'+esc(personName(person))+'</strong></div><div class="person-tabs">'+draft.people.map(p=>'<button data-person="'+p.id+'" aria-pressed="'+(person===p.id)+'">'+esc(personName(p.id))+'</button>').join('')+'<button data-new-person '+(draft.people.length>=26?'disabled':'')+'>＋ 人物</button></div><button class="quiet" data-delete-person '+(draft.people.length===1?'disabled':'')+'>移除'+esc(personName(person))+'</button>':'';
 if(showMaterial)$('#people').insertAdjacentHTML('beforeend','<label class="material-target">材质用于<select id="material-target"><option value="">整幅画面</option>'+draft.objects.filter(o=>o.type!=='text').map(o=>'<option value="'+esc(o.id)+'" '+(o.id===materialTarget?'selected':'')+'>'+esc(targetLabel({kind:'object',id:o.id},draft,termMap))+'</option>').join('')+'<option value="__new">＋ 新建衣物或物品…</option></select></label>');
 const current=$('#people .person-tabs [aria-pressed="true"]');
 if(current)centerWithinRow(current);
}
function toggleButton(t,full=false,whole=false,tile=false){if(t.album==='poses'){const used=poseInDraft(t);return '<button class="add '+(used?'checked':'')+'" data-add="'+t.id+'" aria-label="编辑姿态：'+esc(t.displayName)+'">'+(full?(used?'✓ 编辑动作 / 机位…':'选择动作 / 机位…'):(used?'✓':'＋'))+'</button>';}if(t.panelPreset||t.relation||t.action||t.objectDefinition||t.targetTypes&&!t.targetTypes.includes('person')&&!t.targetTypes.includes('scene')){const label=t.panelPreset?'设置多格内容':t.relation?'设置人物关系':t.action?'选择人物与物品':t.objectDefinition?'添加给人物':'选择作用对象';return '<button class="add" data-add="'+t.id+'" aria-label="'+esc(label+'：'+t.zh)+'" '+(t.withdrawn?'disabled':'')+'>'+ (full?label+'…':'＋')+'</button>';}const active=!!selected(t),blocked=locks(t),unavailable=t.withdrawn||blocked.length,who=t.category==='person'?personName(person):t.category==='material'&&materialTarget?targetLabel({kind:'object',id:materialTarget},draft,termMap):'';const label=active?(who?'取消'+who+'的'+t.zh:'从提示词移除'+t.zh):(who?'加入'+who+'的'+t.zh:'加入提示词：'+t.zh);const reason=!active&&blocked.length?'与已选「'+blocked.map(x=>browsingTitle(termMap.get(x.id))).join('、')+'」冲突':'';
 return `<button class="add ${active?'checked':''}" data-add="${t.id}" data-recipient="${esc(who.replace(/^人物 +/,""))}" aria-label="${esc(reason?t.zh+'暂不可选，'+reason:label)}" aria-pressed="${active}" ${!active&&unavailable?'disabled':''} title="${esc(t.withdrawn&&!active?'此词条已撤下':reason||label)}">${full?(active?'✓ '+(who?'已加入 · '+who:'已加入提示词'):(t.withdrawn?'已撤下':blocked.length?'暂不可选':who?'＋ 加入'+who:t.album==='scenes'?(tile?'＋ 加入描述':'＋ 加入本幅场景描述'):whole?'＋ 加入整词':'＋ 加入提示词')):active?'✓':blocked.length?'−':'＋'}</button>${full&&reason?'<span class="conflict-cause">'+esc(reason)+'</span>':''}`;}
const artBand={anime:'成片风格',movement:'流派、传统与画家',media:'媒介与技法'};
function renderBrowse(){
 const groups=browseGroups.filter(g=>g.hub===category);
 const row=(name,id,n)=>'<button class="filter" data-filter="'+id+'" aria-pressed="'+((sub||'')===id)+'" '+countLabel(name,category,n,id)+'>'+name+' <span>'+n+'</span></button>';
 $('#browse').innerHTML=groups.length>1?row('全部','',hubSizes.get(category))+groups.map(g=>
  (artBand[g.id]?'<p class="filter-divider">'+artBand[g.id]+'</p>':'')+row(g.name,g.id,g.ids.length)
 ).join(''):'';
 $('#library-pane').classList.toggle('searching',!!query);
 $('#scope-name').textContent='优先查「'+hubs.find(h=>h.id===category).name+'」';$('#search-local').checked=searchLocal;$('#search-scope').hidden=!query;
}
const cardBodyMarkup=new WeakMap();
function partRows(t,copy=false){
 return t.original.parts.map((p,i)=>'<div class="picture-part"><strong>'+esc(p.label)+'</strong>'+
 (copy?['zh','en'].map(l=>'<div class="part-copy"><p lang="'+l+'">'+esc(p[l])+'</p><button data-part-id="'+t.id+'" data-part-index="'+i+'" data-part-lang="'+l+'">复制'+(t.album==='poses'?'原图'+esc(p.label)+' · ':'')+(l==='zh'?'中文':'英文')+'</button> <span role="status"></span></div>').join(''):'<p>'+esc(p.zh)+'</p>')+'</div>').join('');
}
document.addEventListener('click',async e=>{
 const b=e.target.closest('[data-part-id]');if(!b)return;
 const part=termMap.get(b.dataset.partId)?.original?.parts[Number(b.dataset.partIndex)];if(!part)return;
 const status=b.nextElementSibling;
 try{await navigator.clipboard.writeText(part[b.dataset.partLang]);status.textContent='已复制，工作区未改变'}
 catch{const range=document.createRange();range.selectNodeContents(b.previousElementSibling);const s=getSelection();s.removeAllRanges();s.addRange(range);status.textContent='已选中文字，请手动复制'}
});
function cardHeading(t){
 return '<button class="card-name" data-detail="'+t.id+'"><h3>'+cardTitle(t)+'</h3><span class="detail-link">查看详情 →</span></button>';
}
function takeActions(t,fromCompare){
 const remove='<button class="compare-remove" data-view="'+t.id+'" aria-label="取消对比'+esc(browsingTitle(t))+'">移出对比</button>';
 return '<div class="card-footer">'+toggleButton(t,true,false,fromCompare)+(fromCompare?remove:compareChoice(t))+'</div>';
}
// The comparison subgrid has exactly five fields below its image. Keep all
// prompt parts together, including both pose rows, so none can overlap sources.
function pictureDetail(t,fromCompare){
 const r=t.original,scene=t.album==='scenes';
 const identity=scene?'<p class="plate-meta">母词：'+esc(r.term)+' · 本幅 '+esc(r.id)+'</p>':
  fromCompare?'<p class="plate-meta">'+esc(r.group)+' · '+esc(r.sub)+' · '+esc(r.id)+'</p>':'';
 const info=scene?sceneReading(r,esc):fromCompare?'<section class="scene-reading"><h4>动作要点</h4><p>'+esc(observation(t))+'</p></section>':
  '<h3 class="read-heading">动作要点</h3><p class="pose-read">'+esc(observation(t))+'</p><p class="effect">动作和机位可以单独选，也可以一起用。</p>';
 const copy=partRows(t,true),expressions=fromCompare?'<div class="card-details"><details data-section="plate-phrases"><summary>'+
  (scene?'场景描述':'动作与机位')+' · 中英</summary>'+copy+'</details>':copy+'<div class="card-details">';
 const definition=r.definition?'<details data-section="definition"><summary>母词释义</summary><p>'+esc(r.definition)+'</p></details>':'';
 return '<article class="card" data-card="'+t.id+'" style="--term:'+tint(t)+'">'+mediaHTML(t,null,!fromCompare)+'<div class="card-body">'+
 (fromCompare?cardHeading(t):'')+identity+info+
 takeActions(t,fromCompare)+expressions+
 (scene?sceneSources(r,esc):'')+definition+'</div></div></article>';
}
function detailCard(t,inline=false,fromCompare=false){
 if(t.album)return pictureDetail(t,fromCompare);
 const id=t.id,item=selected(t),advice=choiceNote(t);
 const title=fromCompare?cardHeading(t):'';
 const cue=fromCompare?'':'<h3 class="read-heading">'+readingHeading(t)+'</h3>';
 const peer=!fromCompare&&(id==='focus-1'||id==='focus-5')?(id==='focus-1'?'focus-5':'focus-1'):null;
 const contrast=peer&&wipeSets([t,termMap.get(peer)]).length?'<div class="focus-pair"><p>浅景深看清晰范围，散景看焦外的形状与质感。两者可以同时出现。</p><button data-tray-wipe="'+id+','+peer+'">与'+esc(browsingTitle(termMap.get(peer)))+'比较</button></div>':'';
 const scope=!fromCompare&&!locks(t).length&&!t.withdrawn&&!t.relation&&!t.action&&!t.objectDefinition&&!t.panelPreset?'<span class="whole-scope">'+(item?'已在工作区，再点可移除。':t.wordCue?'加入工作区，只取词条表达。':'加入工作区，不复制示例原文。')+'</span>':'';
 return `<article class="card ${t.withdrawn?'withdrawn':''} ${item?'in-pool':''} ${located===id?'located':''}" style="--term:${tint(t)}" data-card="${id}">${mediaHTML(t,termMap.get("optics-1"),!fromCompare)}<div class="card-body">
 ${title}${cue}${fromCompare?'<div class="comparison-meaning">':''}${clothingCue(t)}<p class="description">${esc(observation(t))}</p>
 ${t.wordCue&&!fromCompare?`<p class="share-caption">${esc(t.imageNote)} <span>词卡编号：<code>${esc(t.id)}</code></span></p>`:''}
  ${t.withdrawalReason?`<p class="image-provenance" role="note">已撤下独立选项：${esc(t.withdrawalReason)} 旧稿表达保留，不自动替换。</p>`:""}
 ${fromCompare?'</div>':''}${advice?`<p class="effect"><b>怎么选</b>${esc(advice)}</p>`:fromCompare?'<div class="effect-spacer"></div>':''}${contrast}
 ${fromCompare?takeActions(t,true):'<div class="card-footer">'+toggleButton(t,true,true)+compareChoice(t)+scope+'</div>'}
 <div class="card-details">${teachingDetails(t)}${boundary(t,inline)}${expressionsAndSources(t,item)}</div></div></article>`;
}
function readingHeading(t){
 if(t.wordCue)return '词义与用法';
 return ({art:'画法与特征',person:'如何辨认',camera:'看图要点',light:'观察光影',color:'观察配色',material:'观察表面'})[hubFor(t)]||'看图要点';
}
function observation(t){
 return t.album==='scenes'?sceneObservation(t.original):quickHints[t.id]||t.description;
}
function boundary(t,inline){
 const id=t.id,related=t.relatedTermIds.filter(x=>!termMap.get(x)?.hidden);
 const notes=[...new Set([t.description,extraNote(t)].filter(line=>line&&line!==observation(t)&&line!==choiceNote(t)))];
 if(!notes.length&&!related.length)return '';
 return `<details ${inline?'open':''} data-section="${id}-detail"><summary>${notes.length?'词义与区别':'相关词条'}</summary>${notes.map(line=>'<p>'+esc(line)+'</p>').join('')}${related.map(x=>`<button class="related" data-related="${x}">${t.relations?.broader?.includes(x)?'上位：':t.relations?.narrower?.includes(x)?'下位：':''}${esc(browsingTitle(termMap.get(x)))}</button>`).join('')}</details>`;
}
function expressionsAndSources(t,item){
 const id=t.id;
 return `<details data-section="${id}-expression"><summary>输出表达</summary>${['zh','en'].map(lang=>{const value=item?.[lang]||t[lang],options=[...new Set([...(t.expressions?.[lang]||[t[lang]]),...(item?.[lang]?[item[lang]]:[])])];return `<label>${lang==='zh'?'中文':'English'}<select data-expression="${id}" data-lang="${lang}" ${!item?'disabled':''}>${options.map(s=>`<option value="${esc(s)}" ${s===value?'selected':''}>${esc(s)}${!t.expressions[lang].includes(s)?'（旧稿表达，待核）':''}</option>`).join('')}</select></label>`;}).join('')}<p>${item?'选择其他说法会替换当前表达，不会重复添加。':'加入后可以选择输出表达。'}${t.aliases.length?'关联写法：'+esc(t.aliases.join('、'))+'。这些写法用于查找，不一定能替换原词。':''}</p></details><details data-section="${id}-source"><summary>资料来源与审校</summary><p>${t.definitionStatus==='checked'?'基本定义已核对；边界与使用建议为词典说明':t.definitionStatus==='visual-reviewed'?'视觉方向已整理；名称保留来源，特点为词典归纳':'待逐条审校；参考入口不代表定义已核实'} · ${catalogVersion}</p>${t.imageNote?`<p class="image-provenance">配图：${esc(t.imageNote)}</p>`:''}${t.sourceRefs.map(r=>`<p><a href="${esc(r.url)}" target="_blank" rel="noopener noreferrer">${esc(r.title)}</a><br>${esc(r.section)}${r.checkedAt?' · '+r.checkedAt:''}${r.supports?'<br>'+esc(r.supports):''}</p>`).join('')}</details>`;
}
function compareChoice(t){
 const on=comparison.includes(t.id),label=(on?'取消对比':'选作对比')+browsingTitle(t);
 return '<button class="compare-choice" data-view="'+t.id+'" aria-pressed="'+on+'" aria-label="'+esc(label)+'" title="'+esc(label)+'">'+
  '<span class="compare-check" aria-hidden="true">'+(on?'✓':'')+'</span><span><span class="compare-verb">'+(on?'已选':'选作')+'</span>对比</span></button>';
}
function readingNotes(t,item){
 const hint=observation(t),rows=[];
 const add=(name,value)=>{if(value&&value!==hint&&!rows.some(r=>r[1]===value))rows.push([name,value]);};
 add('怎么选',choiceNote(t));add('词义',t.description);
 rows.push(['输出表达',[(item?.zh||t.zh),(item?.en||t.en)].filter(Boolean).join(' · ')]);
 return '<dl class="reading-notes">'+rows.map(([k,v])=>'<div><dt>'+k+'</dt><dd>'+esc(v)+'</dd></div>').join('')+'</dl>';
}
function cardTitle(t){
 // Keep short Latin names with their brackets; preserve the exact dictionary spelling.
 return esc(browsingTitle(t)).replace(/(《[^》]*?：)([\u3400-\u9fff]{2,5}》)/g,'$1<span class="name-unit">$2</span>').replace(/[（(][A-Za-zÀ-ž0-9 .’-]{1,18}[）)]/g,name=>'<span class="name-unit">'+name+'</span>');
}
function clothingCue(t){return !t.album&&t.browseCue?'<p class="clothing-cue">'+esc(t.browseCue)+'</p>':'';}
function searchPath(t){
 if(!query)return '';
 const ref=referenceMatch(t,query),hub=hubs.find(h=>h.id===hubFor(t)).name;
 const group=t.album==='scenes'?t.original.term:groupFor(t)?.name||'基础表达';
 return '<p class="card-context">'+esc(hub)+' / '+esc(group)+(ref?'<span class="ref-hit">参照：'+esc(ref)+'</span>':'')+'</p>';
}
function browseCard(t){const item=selected(t);return '<article class="card '+(item?'in-pool ':'')+(located===t.id?'located':'')+'" style="--term:'+tint(t)+'" data-card="'+t.id+'">'+mediaHTML(t,termMap.get('optics-1'))+'<div class="card-body"><div class="card-title">'+searchPath(t)+cardHeading(t)+'</div>'+clothingCue(t)+'<p class="description">'+esc(observation(t))+'</p>'+(t.album==='poses'&&layout==='list'?'<div class="pose-caption">'+partRows(t)+'</div>':'')+(layout==='list'&&!t.album?readingNotes(t,item):'')+'<div class="card-footer">'+toggleButton(t,true,false,true)+compareChoice(t)+'</div></div></article>';}
function mobileCompareCard(t){
 const scene=t.album==='scenes';
 const meta=scene?'<small class="plate-identity">'+esc(t.original.term)+' · '+esc(t.atlasRow)+'</small>':'';
 const cue=observation(t);
 return '<article class="card m-plate" data-card="'+t.id+'" style="--term:'+tint(t)+'">'+mediaHTML(t,termMap.get('optics-1'))+'<div class="card-body">'+cardHeading(t)+meta+'<p>'+esc(cue)+'</p><div class="plate-actions">'+toggleButton(t,true)+'<button data-view="'+t.id+'" aria-label="移出对比：'+esc(t.zh)+'">移出对比</button></div></div></article>';
}
function renderCompareTray(){
 const tray=$('#comparison-tray');tray.hidden=viewMode!=='browse'||!comparison.length;
 if(tray.hidden){tray.replaceChildren();return;}
 const sets=wipeSets(comparison.map(id=>termMap.get(id)));const wipe=sets.length?'<button data-tray-wipe="'+comparison.join(',')+'">拖线看差别</button>':'';
 tray.innerHTML='<div class="tray-heading"><div><strong>待对比 · '+comparison.length+' 项</strong>'+(comparison.length===1?'<span>可以继续勾选其他词条</span>':'')+'</div><div class="tray-actions">'+wipe+'<button id="clear-pending">清空</button><button class="primary" data-mode="compare">查看对比（'+comparison.length+'） →</button></div></div><div class="tray-terms">'+comparison.map(id=>{const t=termMap.get(id);return '<button data-view="'+id+'" aria-label="取消对比'+esc(browsingTitle(t))+'" title="取消对比">'+esc(browsingTitle(t))+' <span aria-hidden="true">×</span></button>';}).join('')+'</div>';
}
function visibleTerms(library){return !library&&viewMode==='compare'?comparison.map(id=>termMap.get(id)):query?findTerms(query,searchLocal?category:null):bench.collection()||findTerms('',category,sub);}
// A scoped miss can show real results elsewhere without changing the user's filter.
function galleryResults(library=false){
 const local=visibleTerms(library);
 if(!query||!library&&viewMode==='compare')return {list:local,other:false};
 const other=searchLocal&&!local.length;
 const matches=other?findTerms(query):local;
 return {list:facet?matches.filter(t=>hubFor(t)===facet):matches,other,matches};
}
function groupActions(ids){
 const actions=document.createElement('span');actions.className='group-actions';
 const guided=ids.filter(hasGuide);
 if(guided.length){const toggles=document.createElement('span');toggles.className='image-mode-buttons';toggles.dataset.guideIds=guided.join(',');toggles.setAttribute('role','group');toggles.setAttribute('aria-label','本组 '+guided.length+' 张图解');toggles.title='仅切换本组有图解的 '+guided.length+' 张';toggles.innerHTML='<button data-image-mode="effect">效果图</button><button data-image-mode="guide">图解</button>';actions.append(toggles);}
 return actions.childElementCount?actions:null;
}
const searchPager=searchPages($('#compare'));
function renderCompare(reopen){
 renderCompareTray();
 const {list,other,matches}=galleryResults(),ids=list.map(t=>t.id),isCompare=viewMode==='compare',settings=isCompare||facet?[]:findSettings(query,searchLocal?category:null);
 syncWipe(isCompare?list:[]);
 syncTeachingUI(ids);
 $('#clear-comparison').hidden=!isCompare;$('#clear-comparison').disabled=!comparison.length;
 $('#compare-count').textContent=comparison.length||'';
 syncMobileComparison?.();
 for(const b of document.querySelectorAll('[data-mode]'))b.setAttribute('aria-pressed',String(b.dataset.mode===viewMode));
 $('#compare-label').textContent=isCompare?'已挑选 '+list.length+' 项'+(nearHint(list)?' · '+nearHint(list):' · 切换分类不会清空'):query?(facet?hubs.find(h=>h.id===facet).name:searchLocal?'当前入口':'全库')+'查找「'+query+'」 · '+(other?0:list.length)+(list.some(t=>t.album==='scenes')?' 项结果':' 项词条')+(other&&list.length?' · 其他目录 '+list.length+' 项':'')+(settings.length?' · '+settings.length+' 项设置':''):hubs.find(h=>h.id===category).name+' / '+(browseGroups.find(g=>g.id===sub)?.name||'全部')+' · '+(category==='scenes'?sceneQuantities.get(sub||''):list.length+' 项');
 const panel=$('#compare'),top=panel.scrollTop;
 panel.className='scroll '+layout+(isCompare?' comparison':' gallery');
 panel.dataset.items=String(list.length);
 panel.dataset.search=String(!isCompare&&!!query);
 if(bench.render({list,other,matches,settings,isCompare,panel})){syncTeachingUI();return;}

 const topic=!isCompare&&!query&&category==='art'&&(!sub||sub==='classic-artists')?browseGroups.find(g=>g.id==='classic-artists'):null;
 const openParts=new Set(reopen||[...panel.querySelectorAll('details.artist-part[open]')].map(d=>d.dataset.artistPart));
 const paged=!isCompare&&query&&list.length>24;
 if(!paged)searchPager.stop();
 const markup=(paged?[]:topic?list.filter(t=>!topic.ids.includes(t.id)):list).map(t=>isCompare?(document.documentElement.classList.contains('mobile-ui')?mobileCompareCard(t):detailCard(t,layout==='list',true)):browseCard(t)).join('');const settingMarkup=settings.length?'<section class="setting-results" aria-label="设置查找结果"><h2>设置 · '+settings.length+' 项</h2><p>选好人物或物品后再保存。打开设置不会自动加入词条。</p><div>'+settings.map(s=>'<button data-setting="'+s.id+'">'+esc(s.label)+' →</button>').join('')+'</div></section>':'';
 const nearby=query&&!isCompare&&!list.length&&!settings.length&&(nearbyExample(query)||nearbyExample(lookupCore(query)));
 if(nearby){
  panel.innerHTML='<div class="empty nearby"><b>还没收录「'+esc(nearbyExample(query)?query:lookupCore(query))+'」</b><p>'+esc(nearby.text)+'</p><button data-search-instead="'+esc(nearby.next)+'">另查「'+esc(nearby.next)+'」</button> <button id="empty-clear">清除查找</button></div>';return;
 }
 if(query&&!isCompare&&!list.length&&!settings.length&&suggestedSearches(query).length){
  panel.innerHTML='<div class="empty"><b>没有找到「'+esc(query)+'」</b><p>也许你想查：</p>'+suggestedSearches(query).map(word=>'<button data-search-instead="'+esc(word)+'">'+esc(word)+'</button>').join(' ')+'</div>';return;
 }
 if(other&&!list.length){
  panel.innerHTML=settingMarkup+'<div class="empty"><b>在「'+esc(hubs.find(h=>h.id===category).name)+'」没有找到「'+esc(query)+'」的词条</b><p>其他目录也没有匹配的词条。</p><button id="empty-clear">清除查找</button></div>';return;
 }
 if(!isCompare&&query&&!list.length&&!settings.length){panel.innerHTML=bench.miss(query);return;}if(!list.length&&settings.length){panel.innerHTML=settingMarkup;return;}if(!list.length){panel.innerHTML='<div class="empty"><b>'+(isCompare?'挑几张图，放在一起看':query?'没有找到这个词':'这里还没有词条')+'</b><p>'+(isCompare?document.documentElement.classList.contains('mobile-ui')?'回到图库，点「挑图对比」，再挑两张图。':'先在图卡上勾选“选作对比”，再点底部“查看对比”。':'试试更短的关键词，或换个常用说法。')+'</p><button '+(isCompare?'data-mode="browse"':'id="empty-clear"')+'>'+(isCompare?'返回浏览':'清除查找')+'</button></div>';return;}
 if(paged){
  const groups=other?hubs.map(h=>({hub:h,rows:list.filter(t=>hubFor(t)===h.id)})):null;
  const headers=groups&&new Map(groups.map(g=>[g.hub.id,'其他目录 · '+esc(g.hub.name)+'（'+g.rows.length+'）']));
  searchPager.start(JSON.stringify([query,searchLocal,category,facet]),groups?groups.flatMap(g=>g.rows):list,browseCard,headers?t=>headers.get(hubFor(t)):null);
 }else{
 const template=document.createElement('template');template.innerHTML=markup;
 const cards=new Map([...panel.querySelectorAll('[data-card]')].map(card=>[card.dataset.card,card]));
 for(const card of [...panel.children])if(!ids.includes(card.dataset.card))card.remove();
 let index=0;
 for(const next of [...template.content.children]){
  const previous=cards.get(next.dataset.card);
  if(previous){
   previous.className=next.className;previous.style.setProperty('--term',next.style.getPropertyValue('--term'));
   const body=previous.querySelector('.card-body'),newBody=next.querySelector('.card-body');
   const fresh=newBody.innerHTML;
   if(cardBodyMarkup.get(body)!==fresh){
    for(const d of body.querySelectorAll('details[open]')){
     const match=newBody.querySelector('[data-section="'+d.dataset.section+'"]');if(match)match.open=true;
    }
    cardBodyMarkup.set(newBody,fresh);
    body.replaceWith(newBody);
   }
  }else{const body=next.querySelector('.card-body');cardBodyMarkup.set(body,body.innerHTML);}
  const card=previous||next;if(panel.children[index]!==card)panel.insertBefore(card,panel.children[index]||null);
  index++;
 }
 }
 // Group boundaries belong to gallery navigation, never to the comparison grid.
 if(!isCompare&&query){const guides=lookupGuidance(query,facet||(!other&&searchLocal?category:null));if(guides.length){const box=document.createElement('aside');box.className='lookup-guidance';box.setAttribute('aria-label','查找建议');box.innerHTML=guides.map(g=>'<p>'+(g.related?'<strong>相关画面</strong>':'')+esc(g.text)+'</p>'+(g.next?'<button data-search-instead="'+esc(g.next)+'">'+esc(g.next)+' →</button>':'')+g.ids.map(id=>termMap.get(id)).filter(t=>t&&!t.hidden&&(!searchLocal||hubFor(t)===category)).map(t=>'<button data-related="'+t.id+'">'+esc(browsingTitle(t))+'</button>').join(' ')).join('');panel.prepend(box);}}
 const mounted=new Map([...panel.querySelectorAll('[data-card]')].map(el=>[el.dataset.card,el]));
 if(!isCompare&&!query)for(const g of browseGroups.filter(g=>g.hub===category&&(!sub||g.id===sub))){
  const parts=g.sections||comparisonSets(g.ids.map(id=>termMap.get(id))).map(set=>({name:set.key.replace(/-v\d+$/,''),ids:set.terms.map(t=>t.id)}));
  const scoped=g.ids.some(hasGuide),single=parts.length<=1;
  const hideTitle=!scoped&&(sub||browseGroups.filter(v=>v.hub===category).length===1)&&single;
  if(hideTitle&&(sub||!document.documentElement.classList.contains('mobile-ui')))continue;
  const first=mounted.get(g.ids[0]);if(!first)continue;
  const section=document.createElement('section');section.className='gallery-chapter';section.setAttribute('aria-label',g.name);panel.insertBefore(section,first);
  for(const id of g.ids){const card=mounted.get(id);if(card)section.append(card);}
  if(!single&&!sub){const chapter=document.createElement('h2');chapter.className='gallery-group-heading';chapter.textContent=g.name;section.prepend(chapter);}
  function heading(parent,ids,partName){
   const h=document.createElement(partName?'h3':'h2');h.className='gallery-group-heading'+(partName?' section-label':'');h.dataset.galleryGroup=g.id;h.textContent=partName||g.name;
   const actions=groupActions(ids);if(actions)h.append(actions);parent.prepend(h);
  }
  if(single)heading(section,g.ids,'');
  else for(const part of parts){
   const leaf=document.createElement('section');leaf.className='gallery-part';leaf.setAttribute('aria-label',part.name);section.append(leaf);
   for(const id of part.ids){const card=mounted.get(id);if(card)leaf.append(card);}
   heading(leaf,part.ids,part.name);
  }
  if(category==='scenes'&&sub===g.id)sceneJumps(section);
 }
 if(topic){
  const host=document.createElement('section');host.className='artist-topic';
  if(!sub){
   const b=document.createElement('button');b.type='button';b.className='artist-topic-entry';b.dataset.filter=topic.id;
   b.innerHTML='<strong>经典画家</strong><span>按题材与技法翻看 · '+topic.sections.length+' 组　›</span>';host.append(b);
   const after=browseGroups[browseGroups.indexOf(topic)+1],first=after&&panel.querySelector('[data-card="'+after.ids[0]+'"]');
   panel.insertBefore(host,first?.closest('.gallery-chapter')||first||null);
  }else{
   const title=document.createElement('h2');title.textContent='经典画家';host.append(title);
   for(const p of topic.sections){
    const d=document.createElement('details');d.className='artist-part';d.dataset.artistPart=p.name;
    const h=document.createElement('summary');h.append(document.createTextNode(p.name));const n=document.createElement('span');n.textContent=p.ids.length+' 项';h.append(n);
    const body=document.createElement('div');body.className='artist-cards';const fill=()=>{if(!body.childElementCount){body.innerHTML=p.ids.map(i=>browseCard(termMap.get(i))).join('')}};
    if(openParts.has(p.name)){fill();d.open=true}d.append(h,body);d.addEventListener('toggle',()=>{if(d.open)fill()});host.append(d);
   }panel.append(host);
  }
 }
 if(other){
  const frag=document.createDocumentFragment(),note=document.createElement('p');note.className='scope-miss';note.textContent='在「'+hubs.find(h=>h.id===category).name+'」没有找到「'+query+'」的词条';frag.append(note);
  for(const hub of (paged?[]:hubs)){
   const matches=list.filter(t=>hubFor(t)===hub.id);if(!matches.length)continue;
   const heading=document.createElement('h2');heading.className='other-scope-title';heading.textContent='其他目录 · '+hub.name+'（'+matches.length+'）';frag.append(heading);
   for(const t of matches)frag.append(panel.querySelector('[data-card="'+t.id+'"]'));
  }
  panel.prepend(frag);
 }
 if(settingMarkup){const box=document.createElement('template');box.innerHTML=settingMarkup;panel.prepend(box.content);}
 if(matches){
  panel.querySelector(':scope > .result-facets')?.remove();
  const filters=searchFacets(matches,facet);
  if(filters){
   panel.prepend(filters);
   const active=filters.querySelector('[aria-pressed="true"]');
   if(facet&&active)centerWithinRow(active);
  }
 }
 panel.scrollTop=top;syncTeachingUI();
}
function refreshDetail(){
 if(!detailId||!$('#term-detail').open)return;
 const t=termMap.get(detailId),template=document.createElement('template');
 template.innerHTML=detailCard(t);
 const body=$('#term-detail .card-body'),next=template.content.querySelector('.card-body');
 for(const d of body.querySelectorAll('details[open][data-section]')){
  const match=next.querySelector('[data-section="'+d.dataset.section+'"]');if(match)match.open=true;
 }
 // Preserve the original reading node: checked fragments, selected language and raw-text scroll.
 const guide=body.querySelector('.sample-reading,.reading-load');
 if(guide)next.querySelector('.card-details').before(guide);
 body.replaceWith(next);syncTeachingUI();
}
let detailOrigin;
$('#compare').addEventListener('click',e=>{const p=e.target.closest('.gallery .description,.flow-gallery .description');if(p)openDetail(p.closest('[data-card]').dataset.card);});
function openDetail(id){const t=termMap.get(id);if(!t)return;
 if($('#term-detail').open&&detailId===id)return;
 if(!$('#term-detail').open)detailOrigin={id,scroll:$('#compare').scrollTop,from:document.activeElement};
 detailId=id;
 const g=groupFor(t),section=g?.sections?.find(s=>s.ids.includes(id));
 $('#detail-path').textContent=[hubs.find(h=>h.id===hubFor(t))?.name,t.basicOnly?'基础表达':g?.name,section?.name].filter(Boolean).join(' / ');
 $('#detail-back').textContent=atlas.open?'← 返回图鉴':readingItem?'← 返回已选':viewMode==='compare'?'← 返回对比':'← 返回图库';
 $('#term-detail-title').textContent=browsingTitle(t);$('#term-detail-content').innerHTML=detailCard(t);
 illustrateNeighbors(t,termMap,$('#term-detail-content .card-media'));
 mountPromptReading($('#term-detail-content .card'),t,hubFor(t)==='art');if(!$('#term-detail').open)$('#term-detail').showModal();
 $('#term-detail-content').scrollTop=0;
 const current=$('#term-detail-content [data-sibling][aria-current="true"]');
 if(current)current.parentNode.scrollLeft=current.offsetLeft-(current.parentNode.clientWidth-current.clientWidth)/2;
 syncTeachingUI();}
let browseParts=[];
const openArtistGroups=()=>[...document.querySelectorAll('#compare details.artist-part[open]')].map(d=>d.dataset.artistPart);
function rememberMode(){
 viewScroll[viewMode]=$('#compare').scrollTop;
 if(viewMode==='browse')browseParts=openArtistGroups();
}
function switchMode(mode){
 if(mode!==viewMode)bench.switching(mode);
 if(mode===viewMode)return;
 rememberMode();viewMode=mode;renderNav();renderCompare(mode==='browse'?browseParts:null);$('#compare').scrollTop=viewScroll[mode];
}
function galleryPlace(){
 return {sub,scroll:viewMode==='browse'?$('#compare').scrollTop:viewScroll.browse,left:$('#browse').scrollTop,
  parts:viewMode==='browse'?openArtistGroups():browseParts};
}
function resetLookup(){
 query='';facet='';searchHome=null;$('#term-search').value='';searchPager.reset();
}
function changeQuery(next){
 if(next!==query)bench.searching(next);
 if(next===query&&viewMode==='browse')return;
 if(!query&&next)searchHome=galleryPlace();
 if(viewMode==='compare')rememberMode();
 if(query!==next){searchPager.reset();facet=''}
 const home=next?null:searchHome;
 if(!next)searchHome=null;
 query=next;viewMode='browse';renderNav();renderBrowse();renderCompare(home?.parts);
 $('#compare').scrollTop=home?.scroll||0;
 if(home)$('#browse').scrollTop=home.left;
}
function clearQuery(){
 $('#term-search').value='';changeQuery('');$('#term-search').focus({preventScroll:true});
}
function changeFilter(cat,group){
 bench.leaveHome();
 if(viewMode==='compare')rememberMode();
 category=cat;sub=group;viewMode='browse';resetLookup();renderNav();renderBrowse();renderCompare();$('#compare').scrollTop=0;
}
let poolNeedle='',poolGroup='',readingItem=null,returnPlace=null;
function resetDraftView(){
 $('#pool-find').value=poolNeedle=poolGroup='';collapsed.clear();
 $('#selected').scrollTop=0;returnPlace=null;located=null;$('#return-place').hidden=true;
 materialTarget=null;if(viewMode==='compare')viewMode='browse';
}
$('#pool-group').onchange=e=>{poolGroup=e.target.value;renderPool();$('#selected').scrollTop=0;};
$('#pool-find').oninput=e=>{poolNeedle=e.target.value.trim().toLocaleLowerCase();renderPool();};
const rabbitIDs=illustratedPairs[0].ids,skipKey=(qaKey?qaKey+':prefs':prefsKey)+':skip-rabbit';let skipRabbit=false;
try{skipRabbit=storage.getItem(skipKey)==='1'}catch{}
function syncExample(){
 $('#pool-pane').classList.toggle('example-skipped',skipRabbit);
 const show=!skipRabbit&&!activeDraftId&&!hasDraftContent(draft)&&draft.people.length===1&&draft.people[0].label==='A';
 for(const el of document.querySelectorAll('[data-example-entry]'))el.hidden=!show;bench.study();
}
document.addEventListener('click',e=>{if(!e.target.closest('[data-skip-example]'))return;skipRabbit=true;try{storage.setItem(skipKey,'1')}catch{}syncExample();$('#term-search').focus();});
function renderPool(){
 const groups=new Map(),totals=new Map(),lang=$('#language').value;
 const matches=poolNeedle?new Set(findTerms(poolNeedle).map(t=>t.id)):null;
 for(const x of [...draft.items].sort((a,b)=>browseOrder(a.id,b.id)||(a.person??0)-(b.person??0))){
  const t=termMap.get(x.id),cat=hubFor(t),group=t.category==='person'?personName(x.person):hubs.find(h=>h.id===cat).name;
  const targetText=x.target||x.object?targetLabel(x.target||{kind:'object',id:x.object},draft,termMap):'';
  const key=t.category==='person'?'person-'+x.person:cat;
  if(!totals.has(key))totals.set(key,{group,n:0});totals.get(key).n++;
  if(poolNeedle&&!matches.has(visualTerm(t.id)?.id)&&![t.zh,t.en,browsingTitle(t),x.zh,x.en,group,groupFor(t)?.name,targetText].some(v=>v?.toLocaleLowerCase().includes(poolNeedle)))continue;
  if(!groups.has(key))groups.set(key,{group,cat,list:[]});
  groups.get(key).list.push({x,t,targetText});
 }
 const n=draft.items.length;$('#pool-pane').classList.toggle('pool-blank',!n&&!poolNeedle);$('#count').textContent=n;renderDrawerSummary(n);
 const picker=$('#pool-group');if(!totals.has(poolGroup))poolGroup='';picker.hidden=!(poolGroup||n>=12&&totals.size>1);
 picker.replaceChildren(new Option('全部分组 · '+n,''),...[...totals].map(([key,v])=>new Option(v.group+' · '+v.n,key)));picker.value=poolGroup;
 if(poolGroup)for(const key of [...groups.keys()])if(key!==poolGroup)groups.delete(key);
 const panel=$('#selected');panel.className='scroll '+poolLayout;
 const found=[...groups.values()].reduce((sum,g)=>sum+g.list.length,0);
 panel.innerHTML=(poolNeedle||poolGroup?'<p class="pool-hits" role="status">找到 '+found+' / '+n+' 项 <button data-clear-pool>清除筛选</button></p>':'')+
 [...groups].map(([key,{group,cat,list}])=>{
  let last=null;
  return `<details class="selection-group" data-group="${esc(key)}" style="--cat:${categoryColor(cat)}" ${poolNeedle||!collapsed.has(key)?'open':''}><summary><span>${esc(group)}</span><span>${list.length} 项</span></summary><div class="term-wrap">${list.map(({x,t,targetText})=>{
   const g=groupFor(t),section=g?.id||t.sub,k=esc(selectionKey(x)),word=esc(expression(x,lang)),heading=poolLayout==='rows'&&section!==last?'<div class="sub-label">'+esc(g?.name||subMap.get(t.sub).name)+'</div>':'';last=section;
   return `${heading}<div class="chip"><button class="word" data-inspect="${k}" title="查看${esc(t.zh)}详情">${word}${targetText?'<small>'+esc(targetText)+'</small>':''}</button><button data-locate="${k}" title="定位到图库" aria-label="定位${esc(t.zh)}">↗</button><button data-remove="${k}" title="移除" aria-label="删除${esc(t.zh)}"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="m6 6 12 12M18 6 6 18"/></svg></button></div>`;
  }).join('')}</div></details>`;
 }).join('')+(!n&&!poolNeedle&&!draftOutput(draft)?'<section class="rabbit-study" data-example-entry hidden><div class="study-top"><span>读图练习 · 01 / '+illustratedPairs.length+'</span><button data-skip-example aria-label="跳过视觉练习">×</button></div><h3>都在虚化，区别在哪？</h3><div class="study-sample"><div class="study-pair">'+rabbitIDs.map(id=>{const t=termMap.get(id);return '<figure><img src="'+t.image+'" alt="'+esc(t.zh)+'兔子示例"><figcaption>'+esc(t.zh)+'</figcaption></figure>'}).join('')+'</div><p>先看兔子前面的叶子，再看瓶边的光斑。</p><button class="study-open" data-tray-wipe="focus-1,focus-5">开始读图练习 →</button></div></section><p class="skipped-hint">在图库点 ＋ 加入词条，在这里整理和复制。</p>':'');syncExample();renderOutput();
}
function renderOutput(){refreshViewerSelection();$('#copy-feedback').hidden=true;renderEntitySummary();const conflicts=conflictsIn(activeItems(draft,termMap)),relations=relationConflicts(draft.relations.filter(r=>draft.people.find(p=>p.id===r.from)?.inScene!==false&&draft.people.find(p=>p.id===r.to)?.inScene!==false));const blocked=conflicts.length||relations.length;$('#conflict-note').innerHTML=(conflicts.length?'当前选择存在冲突：'+[...new Set(conflicts.map(x=>termMap.get(x.id).zh))].map(esc).join('、')+'。 <button data-locate="'+selectionKey(conflicts[0])+'">查看冲突</button>':'')+(relations.length?' 同一对人物有相反站位。<button data-edit-relations>修改人物关系</button>':'');$('#output').value=blocked?'请先处理冲突词条或关系。':draftOutput(draft,$('#language').value,$('#format').value);$('#copy').disabled=!$('#output').value.trim()||!!blocked;
 const notes=!blocked&&$('#language').value==='en'?englishOutputNotes(draft,termMap,$('#output').value):[];
 showEnglishNotes($('#english-notes'),notes,openEnglishFields);
 $('#read-output').hidden=$('#copy').disabled;
 if(reader.open){if($('#copy').disabled)reader.close();else fillReader()}
}

function navigate(cat){
 if(!bench.collection())navigation.set(category,searchHome||galleryPlace());bench.leaveHome();if(viewMode==='compare')rememberMode();
 category=cat;const remembered=navigation.get(cat);sub=remembered?.sub||null;
 resetLookup();viewMode='browse';renderNav();renderBrowse();renderCompare(remembered?.parts);
 $('#browse').scrollTop=remembered?.left||0;$('#compare').scrollTop=remembered?.scroll||0;
 focusAt('[data-category="'+cat+'"]');
}
$('#return-place').onclick=()=>{if(!returnPlace)return;const p=returnPlace;returnPlace=null;$('#return-place').hidden=true;
 bench.restore(p.bookmark);category=p.category;sub=p.sub;query=p.query;searchLocal=p.searchLocal;facet=p.facet;searchHome=p.searchHome;viewScroll.browse=p.browseScroll;browseParts=p.parts;viewMode=p.viewMode;person=draft.people.some(x=>x.id===p.person)?p.person:draft.people[0].id;materialTarget=p.materialTarget;located=null;
 $('#term-search').value=query;searchPager.restore(p.pages);renderAll(null,p.parts);$('#compare').scrollTop=p.scroll;$('#browse').scrollTop=p.left;const origin=$('#pool-pane').inert?$('#toggle-pool'):$('#selected [data-locate="'+CSS.escape(p.key)+'"]')||$('#pool-find');origin.focus({preventScroll:true});};
function openEnglishFields(notes){
 dialog('英文中保留的原文','<p>人物名称在中英文中共用。其他字段可保留专名，也可点选补填英文。</p><div class="original-fields"></div>',[{label:'返回预览',run:()=>{}}]);
 const list=$('#decision-body .original-fields');
 for(const n of notes){
  const b=document.createElement('button');b.type='button';b.textContent=n.label+'：'+n.text;list.append(b);
  b.onclick=()=>{$('#decision').close();if(n.pose)window.dispatchEvent(new CustomEvent('atlas:pose',{detail:n.pose}));else entityEditor.openOutputField(n);};
 }
}
function visualTerm(id){
 const pose=/^atlas\.pose\.([PD]\d+)(?:\.camera)?$/.exec(id);
 return termMap.get(pose?'pose-card.'+pose[1]:id);
}
function locate(key){const item=draft.items.find(x=>selectionKey(x)===key);if(!item)return;
 if($('main').classList.contains('pool-open'))$('#close-pool').click();
 if(!returnPlace)returnPlace={bookmark:bench.bookmark(),key,category,sub,query,searchLocal,viewMode,person,materialTarget,facet,searchHome,parts:galleryPlace().parts,browseScroll:viewScroll.browse,pages:searchPager.position(),scroll:$('#compare').scrollTop,left:$('#browse').scrollTop};$('#return-place').hidden=false;const t=visualTerm(item.id);bench.locate(t.id);materialTarget=item.target?.kind==='object'?item.target.id:null;if(termMap.get(item.id).category==='person')person=item.person;category=hubFor(t);sub=groupFor(t)?.id||null;located=t.id;resetLookup();viewMode='browse';renderAll();if(t.hidden||t.basicOnly){openDetail(t.id);return;}requestAnimationFrame(()=>{const row=$('#compare [data-card="'+t.id+'"]');row?.scrollIntoView({block:'nearest'});row?.querySelector('[data-detail]')?.focus({preventScroll:true});});clearTimeout(locateTimer);locateTimer=setTimeout(()=>{located=null;document.querySelectorAll('.located').forEach(e=>e.classList.remove('located'));},2200);}
function toggle(id,origin){const t=termMap.get(id);if(t?.album==='poses'){window.dispatchEvent(new CustomEvent('atlas:pose',{detail:{id:t.atlasRow}}));return;}if(!t||t.withdrawn)return;if(t.panelPreset||t.relation||t.action||t.objectDefinition||t.targetTypes&&!t.targetTypes.includes('person')&&!t.targetTypes.includes('scene')){entityEditor.openTerm(t);return;}const item=selected(t);if(!item&&(t.withdrawn||locks(t).length))return;commit(item?'取消词条':'加入词条',()=>{if(item)draft.items=draft.items.filter(x=>selectionKey(x)!==selectionKey(item));else draft.items.push(itemFor(t));},origin+` [data-add="${id}"]`);}
function remove(key){const name=draft.items.find(i=>selectionKey(i)===key)?.zh;const buttons=[...$('#selected').querySelectorAll('[data-remove]')],index=buttons.findIndex(b=>b.dataset.remove===key);const adjacent=buttons[index+1]||buttons[index-1];const group=buttons[index]?.closest('[data-group]').dataset.group;const next=adjacent?`[data-remove="${adjacent.dataset.remove}"]`:`[data-group="${group}"]>summary`;commit('删除词条',()=>{draft.items=draft.items.filter(x=>selectionKey(x)!==key);},next);const f=$('#removed-feedback');f.textContent='已移除「'+name+'」';const u=document.createElement('button');u.textContent='撤销';u.onclick=()=>$('#undo').click();f.append(u);f.hidden=false;requestAnimationFrame(()=>{if(!$(next))$('#undo').focus({preventScroll:true});});}
function archiveAndRepair(){let archive;try{archive=store.captureArchive();download('画词完整恢复归档-'+new Date().toISOString().replace(/[:.]/g,'-')+'.json',JSON.stringify({...archive,notice:'包含最近列表、旧稿、技术备份原文及当前编辑。currentDraft可单独保存为JSON后导入。',currentDraft:clone(draft)},null,2));}catch{banner('无法读取或导出归档，尚未改变记录。请先导出当前稿。');return;}
 dialog('确认归档已保存','<p>请先确认浏览器已下载完整恢复归档，并保留该文件。未下载成功请取消。</p><p>继续后，浏览器中的技术备份转由该文件保管，并保存当前编辑。有效的最近列表仍保留最多3份；若列表本身损坏，将以当前编辑重建，旧列表原文保留在归档文件。</p>',[{label:'取消',run:()=>{}},{label:'已保存归档，修复并继续',id:'confirm-archive-repair',primary:true,run:()=>{const result=store.resumeFromArchive(draft,archive,{id:activeDraftId});if(!result.ok){banner(result.error);return;}activeDraftId=result.id;draft.savedAt=result.modifiedAt;recordSaved();ready=true;banner('');renderAll('#restore-draft');notify('已恢复保存；请保留下载的归档文件。');}}]);}
function resolveStorage(){hideRestore(true);const snapshot=store.snapshot();dialog('处理保存问题',(snapshot.error?'<p>最近列表无法读取。可以先导出完整原文，再确认重建；当前编辑会保留。</p>':'<p>可以保存当前编辑或查看最近草稿。备份达到上限、损坏或空间不足时，请先导出归档再修复。</p>')+(unsaved?'<p>建议先导出当前稿。浏览器可能在离开时提醒，但手机强制关闭应用或浏览器崩溃时，可能来不及提醒。</p>':''),[{label:'取消',run:()=>{}},...(!snapshot.error?[{label:'查看最近草稿',run:()=>openRecent()},{label:'保存当前编辑',run:()=>{const latest=store.read();if(latest.error){banner(latest.error);return;}if(activeDraftId&&!latest.entries.some(e=>e.id===activeDraftId))activeDraftId=null;ready=true;persist({backup:true,reason:'确认保存当前编辑'});}}]:[]),{label:'导出归档并修复',id:'archive-repair',primary:true,run:archiveAndRepair}]);}
function importError(title,reason){dialog(title,'<p>'+esc(reason)+'</p><p>当前草稿没有发生替换。</p>',[{label:'返回当前稿',id:'cancel-import',run:()=>{}}]);}
function importRaw(raw){
 let value;
 try{value=JSON.parse(raw);}catch{return importError('无法解析 JSON','请重新选择画词导出的单稿 JSON 文件。');}
 if(value&&typeof value==='object'&&['records','currentRaw','legacyRaw'].every(key=>Object.hasOwn(value,key))){
  return importError('这是技术恢复备份',value.currentDraft?'请保留备份；如需导入其中的当前编辑，将 currentDraft 单独另存为单稿 JSON。':'请保留备份用于恢复；跨设备编辑请选择“导出当前草稿”生成的 JSON。');
 }
 if(!value||typeof value!=='object'||Array.isArray(value)||!Number.isInteger(value.version)||!Array.isArray(value.items))return importError('不是完整的画词单稿','单稿必须含版本号和词条列表。请检查所选文件。');
 if(![1,2,3,4,5].includes(value.version))return importError('不支持此草稿版本','请用支持该版本的画词打开，保留原文件。');
 let report;
 try{report=inspectDraft(value);}catch{return importError('草稿结构无法读取','无法安全还原字段；请检查原文件或从来源重新导出。');}
 if(!report.draft)return importError('无法安全恢复此稿',report.issues.join('；'));
 dialog('导入当前草稿',reportHTML(report)+`<p>确认后替换当前 ${draft.items.length} 项选择、${draft.people.length} 个人物、${draft.objects.length} 个对象、${draft.attributes.length} 项设置、${draft.relations.length} 条关系、${draft.panels.length} 格内容和备忘录；可以撤销。</p>`,[{label:'取消导入',id:'cancel-import',run:()=>{}},...(report.draft?[{label:'确认替换当前稿',id:'confirm-import',primary:true,run:()=>{if(report.issues.length||report.migrated){try{store.backup(raw,'导入升级或含异常字段，保留完整原文');}catch{notify('无法保存导入备份，未替换当前稿。请保留原文件后重试。');return;}}remember('导入草稿');draft=report.draft;person=draft.people[0].id;comparison=[];resetDraftView();if(ready)persist({backup:true,reason:'导入替换'});else persist();renderAll();}}]:[])]);}
$('#import-file').onchange=async e=>{const f=e.target.files[0];if(!f)return;if(f.size>2*1024*1024){importError('文件过大','单稿上限为 2 MiB，请检查是否选成了整份备份。');e.target.value='';return;}let raw;try{raw=await f.text();}catch{importError('无法读取文件','请确认文件可读取后重新选择。');}e.target.value='';if(raw!==undefined)importRaw(raw);};
$('#draft-transfer').onclick=()=>dialog('导入 / 导出','<div class="transfer-list"><button id="import-draft"><b>导入草稿</b><small>选择 JSON 文件，预览后再替换</small></button><button id="export-draft"><b>导出当前草稿</b><small>可在另一台设备继续编辑</small></button><button id="export-backup"><b>导出恢复备份</b><small>保留原始记录，用于排查保存问题</small></button></div>',[{label:'关闭',run:()=>{}}]);$('#decision-body').addEventListener('click',e=>{const id=e.target.closest('.transfer-list button')?.id;if(!id)return;$('#decision').close();if(id==='import-draft')$('#import-file').click();else if(id==='export-draft')exportDraft();else if(id==='export-backup')exportBackup();});$('#emergency-export').onclick=exportDraft;$('#resolve-storage').onclick=resolveStorage;
$('#undo').onclick=()=>{const previous=history.pop();if(!previous)return;const {savedRecordId,...restored}=previous.draft;const switching=['恢复构思','新建构思'].includes(previous.label);const target=savedRecordId||(!switching?activeDraftId:null);draft=restored;if(switching||previous.label==='导入草稿')resetDraftView();activeDraftId=store.entries.some(e=>e.id===target)?target:null;if(!draft.people.some(p=>p.id===person))person=draft.people[0].id;const blankWorkspace=switching&&!activeDraftId&&!hasDraftContent(draft);const blankResult=blankWorkspace?store.markBlank():null;if(!blankWorkspace)persist();else if(!blankResult.ok){setDirty(contentKey(draft)!==savedContent);banner(blankResult.error);}else{recordSaved();banner('');}renderAll('#undo');if(blankWorkspace&&blankResult.ok)$('#save-state').textContent='新稿 · 编辑后保存';notify('已撤销'+previous.label);};
for(const event of ['pointerdown','focusin'])document.addEventListener(event,e=>{for(const m of document.querySelectorAll('.layout-menu[open],#draft-menu[open],#appearance-menu[open]'))if(!m.contains(e.target))m.open=false;});
document.addEventListener('pointerdown',e=>{const panel=$('#restore-notice');if(!panel.hidden&&!panel.contains(e.target)&&!e.target.closest('#draft-menu,#pending-recovery,dialog'))hideRestore();});
$('#draft-menu').addEventListener('click',e=>{if(e.target.closest('button'))$('#draft-menu').open=false;});
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled)return;
 if(b.dataset.setting){const setting=settingEntries.find(s=>s.id===b.dataset.setting);if(setting)entityEditor.openSetting(setting);}
 if(b.hasAttribute('data-edit-entities'))entityEditor.open({kind:'person',id:person});
 if(b.dataset.editPoseBinding){window.dispatchEvent(new CustomEvent('atlas:pose',{detail:{id:b.dataset.editPoseBinding,owner:Number(b.dataset.poseOwner),to:Number(b.dataset.poseTo)}}));}
 if(b.hasAttribute('data-edit-relations'))entityEditor.openRelations();
 if(b.dataset.editObject)entityEditor.open({kind:'object',id:b.dataset.editObject});
 if(b.dataset.category)navigate(b.dataset.category);
 if(b.dataset.person!==undefined){person=Number(b.dataset.person);renderAll(`[data-person="${person}"]`);}
 if(b.matches('#people [data-new-person]'))commit('新增人物',()=>{person=draft.nextPerson++;draft.people.push({id:person,label:labelPerson(person)});},'[data-new-person]');
 if(b.hasAttribute('data-delete-person')){const id=person,target={kind:'person',id},hit=deletionImpact(draft,target,termMap);dialog('移除'+personName(id)+'？',`<p>将移除该人物及 ${hit.items.length} 项词条、${hit.objects.length} 个对象、${hit.attributes.length} 项设置、${hit.relations.length} 条关系、${hit.panels.length} 格内容。可一次撤销恢复。</p>`,[{label:'保留人物',run:()=>{}},{label:'确认移除',id:'confirm-person-remove',primary:true,run:()=>commit('移除人物',()=>{deleteEntity(draft,target,termMap);person=draft.people[0].id;},'[data-new-person]')}]);}
 if(b.hasAttribute('data-filter')){changeFilter(category,b.dataset.filter||null);focusAt('[data-filter="'+(sub||'')+'"]');}
 if(b.dataset.mode){switchMode(b.dataset.mode);focusAt('[data-mode="'+b.dataset.mode+'"]');}
 if(b.id==='clear-pending'){comparison=[];renderComparisonOnly();refreshDetail();focusAt('[data-mode="browse"]');}
 if(b.dataset.sibling){
  openDetail(b.dataset.sibling);
  $('#term-detail-content [aria-current="true"][data-sibling]')?.focus({preventScroll:true});
 }
 if(b.hasAttribute('data-facet')){
  facet=b.dataset.facet;searchPager.reset();renderNav();renderCompare();$('#compare').scrollTop=0;
  $('#compare [data-facet="'+facet+'"]')?.focus({preventScroll:true});
 }
 if(b.dataset.detail){if(b.closest('#image-viewer'))$('#image-viewer').close();openDetail(b.dataset.detail);}
 if(b.dataset.view){const id=b.dataset.view;const origin=b.closest('#term-detail')?'#term-detail':b.closest('#comparison-tray')?'#comparison-tray':'#compare';comparison=toggleComparison(comparison,id);if(viewMode==='compare')renderNav();renderComparisonOnly();refreshDetail();requestAnimationFrame(()=>{const next=$(origin+' [data-view="'+id+'"]')||$(origin+' [data-view]')||$('#compare [data-view]')||$('[data-mode="browse"]');next.focus({preventScroll:true});});}
 if(b.dataset.related)openDetail(b.dataset.related);
 if(b.dataset.compareSet){
  // Only the plates explicitly shown in this scene's detail, never all
  // cards that happen to share an illustration template.
  const ids=b.dataset.compareSet.split(',').filter(id=>termMap.get(id)?.album==='scenes'&&!termMap.get(id).hidden);
  if(!ids.length)return;
  comparison=[...new Set([...comparison,...ids])].sort(browseOrder);rememberMode();
  detailOrigin=null;
  if(readingItem){({person,materialTarget}=readingItem);readingItem=null}
  $('#term-detail').close();if(atlas.open)$('#scene-index').close();
  if($('main').classList.contains('pool-open'))$('#close-pool').click();
  bench.setChosen(ids);viewMode='compare';renderNav();renderCompare();
  const host=$('#compare'),first=host.querySelector('[data-card="'+ids[0]+'"]');
  host.scrollTo(0,0);
  if(comparison[0]!==ids[0])first?.scrollIntoView({block:'start',inline:'start'});
  focusAt('.mobile-ui .m-pick, .view-tabs [data-mode="compare"]');
 }
 if(b.dataset.add)toggle(b.dataset.add,b.closest('#image-viewer')?'#image-viewer':b.closest('#term-detail')?'#term-detail':'#compare');
 if(b.id==='empty-clear')clearQuery();
 if(b.dataset.searchInstead){const input=$('#term-search');input.value=b.dataset.searchInstead;input.dispatchEvent(new Event('input',{bubbles:true}));}
 if(b.dataset.remove)remove(b.dataset.remove);
 if(b.hasAttribute('data-clear-pool')){$('#pool-find').value=poolNeedle=poolGroup='';renderPool();$('#pool-find').focus();}
 if(b.dataset.inspect){const x=draft.items.find(i=>selectionKey(i)===b.dataset.inspect);if(x){readingItem={key:b.dataset.inspect,person,materialTarget};if(termMap.get(x.id).category==='person')person=x.person;if(termMap.get(x.id).category==='material')materialTarget=x.target?.id||null;openDetail(visualTerm(x.id).id);}}
 if(b.dataset.locate)locate(b.dataset.locate);
 if(b.dataset.layout){layout=b.dataset.layout;savePrefs();renderAll(`[data-layout="${layout}"]`);}
 if(b.dataset.poolLayout){poolLayout=b.dataset.poolLayout;savePrefs();renderAll(`[data-pool-layout="${poolLayout}"]`);}
});
$('#selected').addEventListener('toggle',e=>{const d=e.target;if(poolNeedle||!d.isConnected||!d.dataset.group)return;if(d.open)collapsed.delete(d.dataset.group);else collapsed.add(d.dataset.group);},true);
document.addEventListener('change',e=>{if(e.target.id==='material-target'){if(e.target.value==='__new'){e.target.value=materialTarget||'';entityEditor.openNewObject(id=>{materialTarget=id;renderAll('#material-target');});return;}materialTarget=e.target.value||null;renderAll('#material-target');return;}const id=e.target.dataset.expression;if(!id)return;const t=termMap.get(id),item=selected(t),lang=e.target.dataset.lang;if(item&&t.expressions[lang].includes(e.target.value)){const value=e.target.value;commit('修改表达',()=>{item[lang]=value;},`${e.target.closest('#term-detail')?'#term-detail':'#compare'} [data-expression="${id}"][data-lang="${lang}"]`);}});
$('#language').onchange=()=>{savePrefs();renderPool();bench.outputChanged($('#language').value);};$('#format').onchange=()=>{savePrefs();renderOutput();};
let memoStart='';$('#memo').onfocus=()=>memoStart=draft.memo;$('#memo').oninput=e=>{draft.memo=e.target.value;persist();syncExample();};$('#memo').onchange=()=>{if(memoStart!==draft.memo){const previous=clone(draft);previous.memo=memoStart;remember('修改备忘录',previous);syncUndo();memoStart=draft.memo;}};
// Read from the final preview, never assemble a second prompt from the
// visible chips: their filter, collapsed groups and display order are local.
const reader=$('#prompt-reader');
function fillReader(){
 const text=$('#reader-text'),language=$('#language'),format=$('#format');
 text.value=$('#output').value;text.lang=language.value;text.scrollTop=0;
 const fragments=[language.selectedOptions[0].textContent,format.selectedOptions[0].textContent,[...text.value].length+' 字符'];
 if(!$('#english-notes').hidden)fragments.push('部分字段保留原文');
 $('#reader-format').textContent=fragments.join(' · ');
 $('#reader-feedback').textContent='';
}
$('#read-output').onclick=()=>{
 if($('#copy').disabled)return;
 fillReader();reader.showModal();
};
$('#reader-close').onclick=()=>reader.close();
reader.addEventListener('click',e=>{
 if(e.target!==reader)return;
 const r=reader.getBoundingClientRect();
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)reader.close();
});
reader.onclose=()=>{
 if(reader.open)return;
 $('#reader-text').value='';$('#reader-feedback').textContent='';
 if(!document.querySelector('dialog[open]'))$('#read-output').focus({preventScroll:true});
};
async function copyPrompt(full){
 if($('#copy').disabled||full&&!reader.open)return;
 const source=$(full?'#reader-text':'#output'),hint=$(full?'#reader-feedback':'#copy-feedback'),value=source.value;
 try{
  await navigator.clipboard.writeText(value);
  if(full){if(reader.open&&value===source.value)hint.textContent='已复制完整提示词'}
  else {hint.hidden=true;notify('提示词已复制')}
 }catch{
  if((full&&!reader.open)||value!==source.value)return;
  const mobile=document.documentElement.classList.contains('mobile-ui');
  if(!full&&mobile&&!$('main').classList.contains('pool-open'))$('#toggle-pool').click();
  source.focus();source.select();
  hint.textContent=mobile?'请长按已选中的提示词，点“复制”。':'未能自动复制，已选中提示词。请按 '+(/Mac|iPhone|iPad/.test(navigator.platform)?'⌘C':'Ctrl+C')+' 复制。';
  hint.hidden=false;
 }
}
$('#copy').onclick=()=>copyPrompt(false);
$('#reader-copy').onclick=()=>copyPrompt(true);
installTour();window.addEventListener('storage',e=>{if(e.key===store.key&&e.newValue!==store.expected)banner('其他标签页更新了草稿；自动保存已暂停，请选择处理方式。');});

$('#term-search').addEventListener('input',e=>{if(!e.isComposing)changeQuery(e.target.value.trim())});
$('#term-search').addEventListener('compositionend',e=>changeQuery(e.target.value.trim()));
$('#search-local').onchange=e=>{searchLocal=e.target.checked;facet='';searchPager.reset();renderNav();renderCompare();$('#compare').scrollTop=0;};
$('#clear-search').onclick=clearQuery;
$('#term-detail').addEventListener('click',e=>{const d=e.currentTarget,r=d.getBoundingClientRect();if(e.target===d&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))d.close();});
$('#detail-back').onclick=$('#close-term-detail').onclick=()=>$('#term-detail').close();
$('#term-detail').addEventListener('close',()=>{
 if($('#term-detail').open)return;
 const id=detailOrigin?.id||detailId,from=detailOrigin?.from;
 detailId=null;if(detailOrigin)$('#compare').scrollTop=detailOrigin.scroll;detailOrigin=null;
 if(atlas.open){atlas.resume();return}
 if(readingItem){const r=readingItem;readingItem=null;person=r.person;materialTarget=r.materialTarget;renderAll();($('#selected [data-inspect="'+CSS.escape(r.key)+'"]')||$('#pool-find')).focus({preventScroll:true});return;}
 if(!from)return;
 if(from.isConnected&&from.matches('button,input')&&!from.disabled){from.focus({preventScroll:true});return}
 ($('#compare [data-detail="'+id+'"]')||$('#compare [data-view="'+id+'"]')||$('#term-search')).focus({preventScroll:true});});
document.addEventListener('keydown',e=>{
 const menu=document.querySelector('.layout-menu[open],#draft-menu[open],#appearance-menu[open]');if(e.key==='Escape'&&menu&&!document.querySelector('dialog[open]')){e.preventDefault();menu.open=false;menu.querySelector('summary').focus();return;}
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){if(document.querySelector('dialog[open]')||!$('#term-search').getClientRects().length)return;e.preventDefault();$('#term-search').focus();$('#term-search').select();}
 if(document.querySelector('dialog[open]'))return;
 if(e.isComposing||e.keyCode===229)return;
 if(e.target.id==='term-search'&&e.key==='Enter'){
  if(document.documentElement.classList.contains('mobile-ui')){e.preventDefault();e.target.blur();return;}
 }
 if(e.target.id==='term-search'&&['ArrowDown','Enter'].includes(e.key)){e.preventDefault();const first=$('#compare [data-detail]')||$('#compare [data-setting]');if(first){if(e.key==='Enter'){if(first.dataset.detail)openDetail(first.dataset.detail);else entityEditor.openSetting(settingEntries.find(s=>s.id===first.dataset.setting));}else first.focus();}}
 else if(e.target.matches('[data-detail]')&&['ArrowDown','ArrowUp'].includes(e.key)){if(e.key==='ArrowDown'&&e.target===$('#compare').querySelector('[data-card]:has(+ .search-more) [data-detail]'))searchPager.more();const buttons=[...$('#compare').querySelectorAll('[data-detail]')],i=buttons.indexOf(e.target);e.preventDefault();buttons[Math.max(0,Math.min(buttons.length-1,i+(e.key==='ArrowDown'?1:-1)))]?.focus();}
 if(e.key==='Escape'&&query&&!e.isComposing&&(e.target.id==='term-search'||e.target.closest('#compare'))){e.preventDefault();clearQuery()}
});
function entityCounts(){
 return [[draft.people.filter(p=>p.inScene===true).length,' 位参与人物'],[draft.people.filter(p=>p.inScene===false).length,' 位仅记录人物'],[draft.objects.length,' 个对象'],[draft.attributes.length,' 项设置'],[draft.relations.length,' 条人物关系'],[draft.panels.length,' 格画面']].filter(([n])=>n).map(([n,label])=>n+label);
}
function renderDrawerSummary(n){
 const button=$('#toggle-pool'),badge=$('#drawer-count'),summary=entityCounts(),onlyEntities=!n&&summary.length;
 button.firstChild.textContent=onlyEntities?(draft.relations.length?'关系 ':'看构思'):'已选 ';
 badge.textContent=onlyEntities?(draft.relations.length||''):n;
 button.setAttribute('aria-label','查看已选：'+[n+' 个词条',...summary].join('、'));
}
function renderEntitySummary(){
 const node=$('#entity-summary'),summary=entityCounts();node.hidden=!summary.length;
 if(node.hidden){node.replaceChildren();return;}
 const poses=new Map(),other=[];for(const r of draft.relations){
  const id=/^atlas\.pose\.(D\d+)(?:\.camera)?$/.exec(r.termId)?.[1];
  if(!id){other.push(r);continue}const key=[id,r.from,r.to].join(':');
  const group=poses.get(key)||{id,from:r.from,to:r.to,mode:r.mode,action:false,camera:false};group[r.termId.endsWith('.camera')?'camera':'action']=true;poses.set(key,group);
 }
 const people=r=>esc(personName(r.from)+(r.mode==='mutual'?' ↔ ':' → ')+personName(r.to));
 node.innerHTML='<button data-edit-entities>'+summary.join(' · ')+'</button>'+draft.objects.map(o=>'<button data-edit-object="'+esc(o.id)+'">'+esc(targetLabel({kind:'object',id:o.id},draft,termMap))+'</button>').join('')+(other.length?'<button data-edit-relations>人物关系：'+other.map(r=>people(r)+' · '+esc(termMap.get(r.termId).zh)).join('；')+'</button>':'')+[...poses.values()].map(r=>'<button data-edit-pose-binding="'+r.id+'" data-pose-owner="'+r.from+'" data-pose-to="'+r.to+'">编辑姿态：'+people(r)+' · '+esc(termMap.get('pose-card.'+r.id).displayName)+' · '+[r.action?'动作':'',r.camera?'机位':''].filter(Boolean).join('和')+'</button>').join('');
}

const entityEditor=installEntityEditor({getDraft:()=>draft,commit,map:termMap,inspect:inspectDraft,getPerson:()=>person});
$('#edit-entities').onclick=()=>entityEditor.open({kind:'person',id:person});
const refreshViewerSelection=installImageViewer(termMap,t=>toggleButton(t,true));

const syncWipe=installWipeComparison(termMap);
const bench=installBench({
 renderNav,
 termMap,hubs,browseGroups,hubFor,groupFor,browsingTitle,observation,choiceNote,extraNote,esc,
 illustratedPairs,comparisonSets,nearHint,wipeSets,cardHeading,mediaHTML,compareChoice,toggleButton,
 selected,locks,tint,clothingCue,searchPath,readingNotes,partRows,syncTeachingUI,searchFacets,lookupGuidance,groupActions,
 centerWithinRow,changeQuery,switchMode,openDetail,notify,touchWorkspace,savePrefs,searchPager,
 getState:()=>({category,sub,query,facet,viewMode,layout,searchLocal,comparison,located,theme,surfaceStyle,materialTarget}),
 browse:()=>galleryResults(true).list,paint:()=>renderCompare(),redraw:()=>renderAll(),
 home(keepPlace){if(keepPlace)navigation.set(category,searchHome||galleryPlace());category='art';sub=null;query='';searchLocal=false;viewMode='browse';located=null;
   returnPlace=null;$('#return-place').hidden=true;resetLookup();renderAll();
   $('#compare').scrollTop=0;$('#browse').scrollTop=0;},
});

renderAll();const initial=store.read();if(initial.error){ready=false;banner(initial.error);}else{ready=true;$('#save-state').textContent='新稿 · 编辑后保存';const current=initial.entries.find(entry=>entry.id===initial.activeId);
 if(current){const report=inspectDraft(current.raw);if(report.draft&&!report.migrated&&!report.issues.length){draft=report.draft;activeDraftId=current.id;recordSaved();person=draft.people[0].id;renderAll();$('#save-state').textContent='已接续当前稿';}
 else{$('#pending-recovery').hidden=false;$('#pending-recovery').onclick=openRecent;$('#save-state').textContent='选词将另存新稿';}}}
function installPaneLayout(){
 const main=$('main'),library=$('#library-pane'),pool=$('#pool-pane');
 const toggle=$('#toggle-pool'),close=$('#close-pool'),reset=$('#reset-panes');
 const key=(qaKey?qaKey+':prefs':prefsKey)+':pane-widths';
 const base={left:218,right:300},bounds={left:[200,380],right:[270,720]},gap=20,minimumMiddle=516;
 let saved={...base};
 try{const value=JSON.parse(storage.getItem(key));for(const side of ['left','right'])if(Number.isFinite(value?.[side]))saved[side]=value[side];}catch{}
 const handles={};
 const clamp=(x,min,max)=>Math.max(min,Math.min(max,x));
 const available=()=>main.clientWidth-2*parseFloat(getComputedStyle(main).paddingLeft)-gap;
 const storeWidths=()=>{try{storage.setItem(key,JSON.stringify(saved));}catch{}};
 function drawer(open,returnFocus=false){
  const active=main.classList.contains('narrow-panes')&&open;
  main.classList.toggle('pool-open',active);toggle.setAttribute('aria-expanded',String(active));
  pool.inert=main.classList.contains('narrow-panes')&&!active;
  if(returnFocus)toggle.focus();
 }
 document.addEventListener('pointerdown',e=>{if(main.classList.contains('pool-open')&&!pool.contains(e.target)&&!toggle.contains(e.target)&&!document.querySelector('dialog[open]'))drawer(false)});
 function update(prefer){
  const width=available(),narrow=touchWorkspace.matches||width<bounds.left[0]+bounds.right[0]+minimumMiddle;
  const hadFocus=pool.contains(document.activeElement);
  main.classList.toggle('narrow-panes',narrow);
  toggle.hidden=close.hidden=!narrow;
  drawer(narrow&&main.classList.contains('pool-open'),narrow&&hadFocus&&!main.classList.contains('pool-open'));
  const budget=width-minimumMiddle;
  let left=clamp(saved.left,...bounds.left),right=clamp(saved.right,...bounds.right);
  if(!narrow){
   if(prefer==='left')left=Math.min(left,budget-right);
   else right=Math.min(right,budget-left);
   if(right<bounds.right[0]){right=bounds.right[0];left=Math.min(left,budget-right);}
   if(left<bounds.left[0]){left=bounds.left[0];right=Math.min(right,budget-left);}
  }
  main.style.setProperty('--left-pane',Math.round(left)+'px');main.style.setProperty('--right-pane',Math.round(right)+'px');
  for(const [side,value,other] of [['left',left,right],['right',right,left]]){
   const el=handles[side];el.hidden=narrow;
   el.setAttribute('aria-valuemin',bounds[side][0]);
   el.setAttribute('aria-valuemax',Math.round(clamp(budget-other,...bounds[side])));
   el.setAttribute('aria-valuenow',Math.round(value));
   el.setAttribute('aria-valuetext',Math.round(value)+' 像素');
  }
 }
 for(const [side,pane,after,label] of [['left',library,library,'调整找词栏宽度'],['right',pool,$('.middle'),'调整已选栏宽度']]){
  const el=document.createElement('div');handles[side]=el;el.className='pane-divider';el.tabIndex=0;
  el.setAttribute('role','separator');el.setAttribute('aria-orientation','vertical');el.setAttribute('aria-label',label);el.setAttribute('aria-controls',pane.id);after.after(el);
  const sign=side==='left'?1:-1;
  const apply=value=>{saved[side]=clamp(value,Number(el.getAttribute('aria-valuemin')),Number(el.getAttribute('aria-valuemax')));update(side);};
  let drag=null;
  el.onpointerdown=e=>{if(e.button!==0||drag)return;drag={id:e.pointerId,x:e.clientX,width:pane.getBoundingClientRect().width};el.setPointerCapture(e.pointerId);el.focus();el.classList.add('dragging');};
  el.onpointermove=e=>{if(drag?.id===e.pointerId)apply(drag.width+sign*(e.clientX-drag.x));};
  el.onlostpointercapture=()=>{if(!drag)return;drag=null;el.classList.remove('dragging');storeWidths();};
  el.onkeydown=e=>{const val=Number(el.getAttribute('aria-valuenow'));const next={ArrowLeft:val-sign*16,ArrowRight:val+sign*16,Home:Number(el.getAttribute('aria-valuemin')),End:Number(el.getAttribute('aria-valuemax'))}[e.key];if(next!==undefined){e.preventDefault();apply(next);storeWidths();}};
  el.ondblclick=()=>{saved[side]=base[side];update(side);storeWidths();};
 }
 toggle.onclick=()=>{const open=toggle.getAttribute('aria-expanded')!=='true';drawer(open,!open);if(open)close.focus();};
 close.onclick=()=>drawer(false,true);
 pool.addEventListener('keydown',e=>{if(e.key==='Escape'&&main.classList.contains('pool-open')){e.preventDefault();drawer(false,true);}});
 reset.onclick=()=>{saved={...base};update();storeWidths();layout='auto';savePrefs();renderAll('#reset-panes');};
 new ResizeObserver(()=>update()).observe(main);touchWorkspace.addEventListener('change',()=>update());update();
}
installPaneLayout();
syncMobileComparison=installMobile({requestEntityBack:()=>entityEditor.requestExit(),refreshGallery:renderCompare,hubs,groups:browseGroups,terms:termMap,switchMode,current:()=>({category,sub,query,viewMode,comparisonCount:comparison.length}),applyFilter:changeFilter});


/* Resize the reading area, not the textarea (which grows with its parent). */
{
 const grip=$('.output-divider'),box=grip.parentElement,pane=$('#pool-pane');let drag=null;
 const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
 function size(h){const ph=pane.clientHeight;if(!ph)return;const pct=clamp(h/ph*100,Math.min(150/ph*100,50),50);box.style.height=pct+'%';grip.setAttribute('aria-valuenow',Math.round(pct));}
 grip.setAttribute('aria-valuemin','0');grip.setAttribute('aria-valuemax','50');
 new ResizeObserver(()=>{if(pane.clientHeight)grip.setAttribute('aria-valuenow',Math.round(100*box.offsetHeight/pane.clientHeight));}).observe(box);
 grip.onpointerdown=e=>{if(e.button!==0)return;e.preventDefault();grip.focus({preventScroll:true});drag=[e.clientY,box.offsetHeight];grip.setPointerCapture(e.pointerId);};
 grip.onpointermove=e=>{if(drag)size(drag[1]+drag[0]-e.clientY);};
 grip.onlostpointercapture=()=>drag=null;grip.ondblclick=()=>box.style.removeProperty('height');
 grip.onkeydown=e=>{if(!['ArrowUp','ArrowDown','Home','End'].includes(e.key))return;e.preventDefault();size(e.key==='Home'?0:e.key==='End'?pane.clientHeight/2:box.offsetHeight+(e.key==='ArrowUp'?20:-20));};
}

bench.ready();document.documentElement.classList.remove('lexicon-boot');

import {installPosePanel} from './pose-panel.js';installPosePanel({draft:()=>draft,person:()=>person,commit,notify,lang:()=>document.querySelector('#language').value});
