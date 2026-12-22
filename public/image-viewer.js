import {mediaSource,isWordCard} from './word-cards.js';
import {canDisplay} from './custom.js';
import {termToTemplate} from './comparison-reference.js';
import {browsingTitle,groupFor} from './browse-model.js';
import {lessons,guideSVG,lessonDetailsHTML} from './teaching.js';
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let defaultMode='effect',visibleIDs=[];
const overrides=new Map(),steps=new Map();
export function hasGuide(id){return Object.hasOwn(lessons,id);}
export function teachingMode(id){return overrides.get(id)||defaultMode;}
export function setTeachingMode(mode,ids){if(!['effect','guide'].includes(mode))throw Error('Unknown image mode');if(ids){for(const id of ids)if(hasGuide(id)){overrides.set(id,mode);steps.set(id,2);}}else{defaultMode=mode;overrides.clear();steps.clear();}}
export function teachingDetails(t){return lessonDetailsHTML(t.id);}
const caption=id=>teachingMode(id)==='guide'?lessons[id].hint:'效果图';
function overlay(id){return '<span class="teaching-overlay" '+(teachingMode(id)==='guide'?'':'hidden')+'>'+guideSVG(id,steps.get(id)??2)+'</span>';}
export function mediaHTML(t,baseline,full=false){
 if(!t.withdrawn&&t.imageStatus==='text-only')return '<div class="preview-caption">文字词条</div>';if(t.withdrawn)return '<div class="card-media image-pending"><span>已撤下 · 旧稿保留</span></div>';
 if(!canDisplay(t))return `<div class="card-media image-pending"><img src="placeholder.svg" alt="${escape(t.zh)}示例待修订" loading="lazy"><span>示例待修订</span></div>`;
 const teach=hasGuide(t.id),on=teachingMode(t.id)==='guide';
 const word=isWordCard(t),kind=word?'词卡':t.wordCue?'个人配图':'效果示例';
 return `<div class="card-media" data-media="${t.id}" data-kind="${word?'words':'image'}" data-name="${escape(t.zh)}"><button class="image-open" data-image="${escape(t.id)}" aria-label="放大${escape(t.zh)}${teach&&on?'图解':word?'词卡':'示例'}"><img src="${escape(mediaSource(t,full))}" alt="${escape(t.zh)}${kind}${word?'：'+escape(t.wordCue+' · '+t.en):''}" loading="lazy" decoding="async">${teach?overlay(t.id):''}</button><button type="button" class="image-zoom" data-magnify="${escape(t.id)}" aria-label="放大查看：${escape(browsingTitle(t))}"><svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" fill="none" aria-hidden="true"><circle cx="10" cy="10" r="6.5"/><path d="M15 15l6 6M7 10h6m-3-3v6"/></svg></button>${teach?`<div class="teaching-strip"><span class="teaching-caption">${caption(t.id)}</span><button data-teach="${t.id}" aria-pressed="${on}" aria-label="${on?'看效果图':'看图解'}：${escape(t.zh)}">${on?'看效果图':'看图解'}</button></div>`:''}${t.id==='optics-7'&&baseline?.imageStatus==='reviewed'?fringeHTML(t,baseline):''}</div>`;
}
export function syncTeachingUI(ids){
 if(ids)visibleIDs=ids;
 if(typeof document==='undefined')return;
 const toolbar=document.querySelector('#teaching-modes'),supported=visibleIDs.filter(hasGuide);
 if(toolbar){toolbar.hidden=!supported.length;const modes=new Set(supported.map(teachingMode));for(const b of toolbar.querySelectorAll('[data-image-mode]'))b.setAttribute('aria-pressed',String(modes.size===1&&modes.has(b.dataset.imageMode)));toolbar.title=modes.size>1?'部分图片已切换':'';}
 for(const bar of document.querySelectorAll('[data-guide-ids]')){const modes=new Set(bar.dataset.guideIds.split(',').map(teachingMode));for(const b of bar.querySelectorAll('[data-image-mode]'))b.setAttribute('aria-pressed',String(modes.size===1&&modes.has(b.dataset.imageMode)));}
 for(const el of document.querySelectorAll('[data-media]')){const id=el.dataset.media;if(!hasGuide(id))continue;const on=teachingMode(id)==='guide',layer=el.querySelector('.teaching-overlay');if(layer){layer.hidden=!on||!!el.querySelector('img[data-failed]');layer.innerHTML=on?guideSVG(id,steps.get(id)??2):'';}const open=el.querySelector('[data-image]');if(open)open.setAttribute('aria-label','放大'+el.dataset.name+(on?'图解':'示例'));const c=el.querySelector('.teaching-caption');if(c)c.textContent=caption(id);const b=el.querySelector('[data-teach]');if(b){b.textContent=on?'看效果图':'看图解';b.setAttribute('aria-pressed',String(on));b.setAttribute('aria-label',(on?'看效果图':'看图解')+'：'+(el.dataset.name||'当前图片'));}}
 for(const b of document.querySelectorAll('[data-teach-step]'))b.setAttribute('aria-pressed',String((teachingMode(b.dataset.lesson)==='effect'?0:steps.get(b.dataset.lesson)??2)===Number(b.dataset.teachStep)));
}
export function installImageViewer(termMap,selectionMarkup){
 const d=document.createElement('dialog');d.id='image-viewer';d.setAttribute('aria-labelledby','image-title');
 d.innerHTML='<div class="image-heading"><h2 id="image-title"></h2><div class="viewer-modes" role="group" aria-label="图片模式"><button data-viewer-mode="effect">效果图</button><button data-viewer-mode="guide">图解</button></div><span class="viewer-zoom" role="group" aria-label="相对全图的缩放倍数"><button data-view-zoom="1">适应窗口</button><button data-view-zoom="2">2 倍</button><button data-view-zoom="4">4 倍</button></span><span data-image-paging><button data-image-step="-1" aria-label="同组上一张">上一张</button> <button data-image-step="1" aria-label="同组下一张">下一张</button></span><button class="image-close" autofocus aria-label="关闭大图">×</button></div><div class="image-stage" tabindex="0" aria-label="大图；滚轮缩放，拖动或方向键平移，0 恢复全图"><div class="image-frame"><img alt=""><span class="teaching-overlay"></span></div></div><div class="viewer-fringe"></div><p class="image-caption"></p><div class="viewer-lesson"></div>';
 const selection=document.createElement('div');selection.className='m-viewer-select';d.append(selection);
 function refreshSelection(){if(originId&&d.open)selection.innerHTML='<button class="viewer-info" data-detail="'+originId+'">词条详情 ›</button>'+selectionMarkup(termMap.get(originId));}
 // A swipe on the stage can suppress the following compatibility click. Handle an
 // actual tap on this toolbar, leaving mouse, keyboard and assistive clicks native.
 let pendingTap=null;
 selection.addEventListener('touchstart',e=>{const b=e.target.closest('button'),p=e.touches[0];pendingTap=b&&!b.disabled&&e.touches.length===1?{b,x:p.clientX,y:p.clientY}:null},{passive:true});
 selection.addEventListener('touchcancel',()=>pendingTap=null);
 selection.addEventListener('touchend',e=>{const tap=pendingTap;pendingTap=null;if(!tap||e.touches.length||!e.cancelable)return;const p=e.changedTouches[0];if(Math.hypot(p.clientX-tap.x,p.clientY-tap.y)>10||!tap.b.contains(document.elementFromPoint(p.clientX,p.clientY)))return;e.preventDefault();tap.b.click()},{passive:false});
 document.body.append(d);let originId,originButton,siblings=[];
 let picture=d.querySelector('img');const captionEl=d.querySelector('.image-caption');
 function updateViewer(){if(!d.open||!originId||picture.hidden)return;const t=termMap.get(originId),teach=hasGuide(originId),on=teachingMode(originId)==='guide';d.querySelector('.viewer-modes').hidden=!teach;for(const b of d.querySelectorAll('[data-viewer-mode]'))b.setAttribute('aria-pressed',String((on?'guide':'effect')===b.dataset.viewerMode));const layer=d.querySelector('.image-frame .teaching-overlay');layer.hidden=!teach||!on;layer.innerHTML=teach&&on?guideSVG(originId,steps.get(originId)??2):'';captionEl.textContent=teach&&on?lessons[originId].hint:'';captionEl.hidden=!captionEl.textContent;}
 function sync(){syncTeachingUI();updateViewer();}
 const stage=d.querySelector('.image-stage'),frame=d.querySelector('.image-frame');let zoom=1,drag=null;
 // Open on the click. Only the pixels are upgraded asynchronously.
 let pending=null,following=null,zoomJob=null,entry=null,desired=null,warmTimer;
 const status=document.createElement('span'),message=document.createElement('span'),retry=document.createElement('button');
 status.className='viewer-status';message.setAttribute('role','status');retry.type='button';retry.textContent='重试';status.append(message,retry);d.querySelector('.image-heading').append(status);
 function note(msg,canRetry=false){message.textContent=msg;retry.hidden=!canRetry;status.hidden=!msg;}
 note('');
 function sizedSource(t,button){
  const thumb=(button||document.querySelector('[data-image="'+t.id+'"]'))?.querySelector('img');
  const r=thumb?.naturalWidth&&thumb.naturalHeight?thumb.naturalWidth/thumb.naturalHeight:4/3;
  const need=Math.ceil(Math.min(innerWidth*.96,innerHeight*.96*r)*(window.devicePixelRatio||1));
  if(thumb&&!thumb.dataset.failed&&thumb.complete&&thumb.naturalWidth>=need)return thumb.getAttribute("src")===t.imageFull?t.imageFull:t.image;
  return t.imageFit&&t.imageFitWidth>=need?t.imageFit:t.imageFull;
 }
 function load(src,priority){
  const im=new Image();im.draggable=false;im.decoding='async';im.fetchPriority=priority;im.src=src;
  return {src,im,done:im.decode().then(()=>true,()=>false)};
 }
 function drop(job){if(job)job.im.removeAttribute('src');}
 function stopPending(){drop(pending);pending=null;}
 function stopZoom(){drop(zoomJob);zoomJob=null;desired=null;}
 function warmNext(t){
  const id=siblings[siblings.indexOf(t.id)+1],next=id&&termMap.get(id),network=navigator.connection;
  drop(following);following=null;
  clearTimeout(warmTimer);if(!next||isWordCard(next)||network?.saveData||['slow-2g','2g','3g'].includes(network?.effectiveType))return;
  warmTimer=setTimeout(()=>{if(d.open&&entry===t&&!pending&&!zoomJob)following=load(sizedSource(next),'low');},240);
 }
 function openPicture(t,button){
  clearTimeout(warmTimer);stopPending();stopZoom();note('');
  if(button){originButton=button;const g=groupFor(t),ids=g?.sections?.find(s=>s.ids.includes(t.id))?.ids||g?.ids||[t.id];siblings=ids.filter(id=>canDisplay(termMap.get(id))&&termToTemplate[id]===termToTemplate[t.id]);}
  // The large viewer can page and zoom a typeset card without giving it an image path in the catalogue.
  if(isWordCard(t)){
   const src=mediaSource(t);
   t={...t,image:src,imageFull:src};
  }
  const thumb=new Image();thumb.draggable=false;thumb.src=t.image;
  showImage(t,thumb);fitPicture(t,button);
 }
 async function fitPicture(t,button){
  const src=sizedSource(t,button);
  if(src===t.image&&picture.complete&&picture.naturalWidth){note('');warmNext(t);return;}
  note('正在加载清晰图…');
  let job;
  if(following?.src===src){job=following;following=null;job.im.fetchPriority='high';}
  else{drop(following);following=null;job=load(src,'high');}
  pending=job;
  let ok=await job.done;
  if(pending!==job||!d.open)return;
  if(!ok&&src!==t.imageFull){pending=job=load(t.imageFull,'high');ok=await job.done;}
  if(pending!==job||!d.open)return;
  pending=null;
  if(!ok){note('清晰图未载入',true);return;}
  job.im.alt=picture.alt;picture.replaceWith(job.im);picture=job.im;note('');fitDialog();warmNext(t);
 }
 retry.onclick=()=>{if(entry)fitPicture(entry);};
 function requestZoom(n,px,py){
  desired=[n,px,py];if(zoomJob)return;stopPending();
  clearTimeout(warmTimer);drop(following);following=null;
  const job=zoomJob=load(entry.imageFull,'high');note('正在准备高清图…');
  job.done.then(ok=>{if(zoomJob!==job||!d.open)return;zoomJob=null;const args=desired;desired=null;
   if(!ok){note('高清图未载入，请再试一次放大');return;}
   job.im.alt=picture.alt;picture.replaceWith(job.im);picture=job.im;note('');fitDialog();scale(...args);
  });
 }

 function fitWidth(){const r=picture.naturalWidth/picture.naturalHeight||4/3;return Math.min(stage.clientWidth,(parseFloat(getComputedStyle(stage).maxHeight)||stage.clientHeight)*r);}
 function scale(n,px,py){
  if(entry&&n>1&&picture.getAttribute('src')!==entry.imageFull){requestZoom(n,px,py);return;}
  if(n===1&&zoomJob){stopZoom();note('');}
  const before=frame.getBoundingClientRect(),sr=stage.getBoundingClientRect();
  px??=sr.left+stage.clientWidth/2;py??=sr.top+stage.clientHeight/2;
  const x=(px-before.left)/Math.max(1,before.width),y=(py-before.top)/Math.max(1,before.height);
  zoom=n;stage.dataset.zoom=n;frame.style.width=n>1&&picture.naturalWidth?fitWidth()*n+'px':'';
  const after=frame.getBoundingClientRect();stage.scrollLeft=n>1?stage.scrollLeft+after.left+x*after.width-px:0;stage.scrollTop=n>1?stage.scrollTop+after.top+y*after.height-py:0;
  for(const b of d.querySelectorAll('[data-view-zoom]'))b.setAttribute('aria-pressed',String(n>0&&Math.abs(n-Number(b.dataset.viewZoom))<.001));
 }
 function fitDialog(){if(!d.open||!picture.naturalWidth)return;const r=picture.naturalWidth/picture.naturalHeight;
  d.style.setProperty('--image-ratio',r);const head=d.querySelector('.image-heading').offsetHeight;
  d.style.setProperty('--viewer-height',Math.max(96,Math.floor(innerHeight*.96)-head-4)+'px');
 }
 function stepZoom(direction,px,py){if(!picture.naturalWidth)return;scale(Math.min(4,Math.max(1,zoom*(direction>0?2:.5))),px,py);
 }
 d.querySelector('[data-view-zoom]').parentElement.onclick=e=>{const b=e.target.closest('[data-view-zoom]');if(b)scale(+b.dataset.viewZoom);};
 stage.addEventListener('wheel',e=>{e.preventDefault();if(e.deltaY)stepZoom(-e.deltaY,e.clientX,e.clientY);},{passive:false});
 stage.addEventListener('dblclick',()=>scale(1));stage.addEventListener('keydown',e=>{if(['0','+','=','-'].includes(e.key)){e.preventDefault();if(e.key==='0')scale(1);else stepZoom(e.key==='-'?-1:1);}});
 window.addEventListener('resize',()=>{
  if(!d.open)return;
  fitDialog();scale(zoom);
  if(!pending && !zoomJob && zoom===1 && entry && picture.getAttribute('src')!==entry.imageFull && frame.getBoundingClientRect().width*(devicePixelRatio||1)>picture.naturalWidth+1)requestZoom(1);
 });
 stage.onpointerdown=e=>{if(zoom===1||e.button!==0||e.offsetX>=stage.clientWidth&&e.target===stage)return;e.preventDefault();stage.focus({preventScroll:true});stage.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,stage.scrollLeft,stage.scrollTop];};
 stage.onpointermove=e=>{if(drag){stage.scrollLeft=drag[2]+drag[0]-e.clientX;stage.scrollTop=drag[3]+drag[1]-e.clientY;}};stage.onlostpointercapture=()=>drag=null;
 stage.onkeydown=e=>{if(zoom===1||!e.key.startsWith('Arrow'))return;e.stopPropagation();e.preventDefault();stage.scrollBy({left:({ArrowLeft:-60,ArrowRight:60})[e.key]||0,top:({ArrowUp:-60,ArrowDown:60})[e.key]||0});};
 function showImage(t,im){entry=t;originId=t.id;im.alt=t.zh+(isWordCard(t)?'词卡：'+t.wordCue+' · '+t.en:t.wordCue?'个人配图':'效果示例大图');picture.replaceWith(im);picture=im;const pos=siblings.indexOf(t.id);d.querySelector('h2').textContent=browsingTitle(t)+(isWordCard(t)?' · 词卡':t.wordCue?' · 个人配图':'');d.querySelector('[data-image-paging]').hidden=siblings.length<2;for(const b of d.querySelectorAll('[data-image-step]'))b.disabled=!siblings[pos+Number(b.dataset.imageStep)];d.querySelector('.viewer-fringe').innerHTML=t.id==='optics-7'?fringeHTML(t,termMap.get('optics-1')):'';d.querySelector('.viewer-lesson').innerHTML=teachingDetails(t);if(!d.open)d.showModal();fitDialog();scale(1);refreshSelection();updateViewer();}
 function page(step){const id=siblings[siblings.indexOf(originId)+step];if(id)openPicture(termMap.get(id),null);}
 // Only the artwork owns these gestures. Browser pinch zoom remains enabled elsewhere.
 let gesture=null;
 const distance=(a,b)=>Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);
 stage.addEventListener('touchstart',e=>{
  if(!document.documentElement.classList.contains('mobile-ui'))return;
  const [a,b]=e.touches;
  if(b){drag=null;gesture={kind:'pinch',base:zoom,d:Math.max(1,distance(a,b))};}
  else gesture=zoom===1?{kind:'page',x:a.clientX,y:a.clientY}:null;
 },{passive:true});
 stage.addEventListener('touchmove',e=>{
  const [a,b]=e.touches;
  if(gesture?.kind==='pinch'&&b){e.preventDefault();scale(Math.max(1,Math.min(4,gesture.base*distance(a,b)/gesture.d)),(a.clientX+b.clientX)/2,(a.clientY+b.clientY)/2);}
 },{passive:false});
 stage.addEventListener('touchend',e=>{
  if(gesture?.kind==='page'&&!e.touches.length){const a=e.changedTouches[0],dx=a.clientX-gesture.x,dy=a.clientY-gesture.y;
   if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(dy)*1.6){if(e.cancelable)e.preventDefault();page(dx<0?1:-1);}}
  gesture=null;
 },{passive:false});
 stage.addEventListener('touchcancel',()=>gesture=null,{passive:true});
 d.querySelector('[data-image-paging]').onclick=e=>{const b=e.target.closest('[data-image-step]');if(b)page(Number(b.dataset.imageStep));};
 d.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();page(e.key==='ArrowLeft'?-1:1);}});
 d.querySelector('.image-close').onclick=()=>d.close();
 d.addEventListener('click',e=>{if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close();}});
 d.addEventListener('close',()=>{(originButton?.isConnected?originButton:document.querySelector(`[data-image="${originId}"]`))?.focus({preventScroll:true});clearTimeout(warmTimer);stopPending();stopZoom();drop(following);following=null;entry=null;picture.removeAttribute('src');});
 document.addEventListener('click',e=>{
  const toggle=e.target.closest('[data-teach]');if(toggle){const id=toggle.dataset.teach;setTeachingMode(teachingMode(id)==='guide'?'effect':'guide',[id]);sync();return;}
  const batch=e.target.closest('[data-image-mode]');if(batch){setTeachingMode(batch.dataset.imageMode,batch.closest('[data-guide-ids]')?.dataset.guideIds.split(',')||visibleIDs);sync();return;}
  const mode=e.target.closest('[data-viewer-mode]');if(mode){setTeachingMode(mode.dataset.viewerMode,[originId]);sync();return;}
  const step=e.target.closest('[data-teach-step]');if(step){const id=step.dataset.lesson,n=Number(step.dataset.teachStep);setTeachingMode(n===0?'effect':'guide',[id]);steps.set(id,n);sync();return;}
  const b=e.target.closest('[data-image],[data-magnify]');if(!b)return;const t=termMap.get(b.dataset.image||b.dataset.magnify);if(!t||!canDisplay(t))return;openPicture(t,b);
 });
 document.addEventListener('error',e=>{const im=e.target;if(im.tagName!=='IMG'||!im.closest('.image-open')||im.dataset.failed)return;im.dataset.failed='true';im.src='placeholder.svg';im.alt='图片加载失败，可点击尝试打开大图';const layer=im.parentElement.querySelector('.teaching-overlay');if(layer)layer.hidden=true;},true);
 return refreshSelection;
}
function fringeHTML(t,base){return '<div class="fringe-pair" aria-label="同一小窗边缘放大对照">'+[[base,'基准 · 无明显彩边'],[t,'色差示意 · 边缘彩边']].map(([term,label])=>`<figure><svg viewBox="140 35 85 128" role="img" aria-label="${label}"><image href="${escape(term.imageFull)}" width="1440" height="1080"/></svg><figcaption>${label}</figcaption></figure>`).join('')+'</div>';}
