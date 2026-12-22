import {mediaSource} from './word-cards.js';
import {ico,btn} from './flow-icons.js';
import {examples,makeTopics} from './flow-topics.js';
import {comparisons} from './flow-compare.js';
import {makeViews} from './flow-views.js';
const $=s=>document.querySelector(s);
const root=document.documentElement;
const lenses={skim:'速览',read:'精读',compare:'比较',play:'沉浸'};
const modal=()=>!!$('dialog[open]');
const focus=selector=>$(selector)?.focus({preventScroll:true});
const galleryWidth=(ctx)=>Math.min(6,Math.max(2,Math.floor(ctx.clientWidth/178)));
const onlyVisible=e=>e?.getClientRects().length>0;

// Keep both directions within one small movement. The image itself still
// opens on a click; the overlay never takes a slice of the picture as a hit area.
function makeTurns(host,move){
  const bar=document.createElement('div');
  bar.className='near-turns';
  bar.innerHTML=`<button type="button" data-turn="-1" aria-label="上一幅" aria-description="也可向右拖图">${ico('left',21)}</button>
    <button type="button" data-turn="1" aria-label="下一幅" aria-description="也可向左拖图">${ico('right',21)}</button>`;
  // After the pointer rests, reveal the whole image again. Keep the
  // buttons in place when the user parks on them for repeated clicks.
  let idle;
  host.addEventListener('pointermove',e=>{
    if(e.pointerType!=='mouse'||!bar.isConnected||bar.hidden||e.buttons)return;
    if(bar.classList.contains('resting')&&!e.movementX&&!e.movementY)return;
    clearTimeout(idle);bar.classList.remove('resting');
    if(!bar.contains(e.target))idle=setTimeout(()=>bar.classList.add('resting'),1600);
  });
  bar.onclick=e=>{
    const button=e.target.closest('[data-turn]');
    if(button&&!button.disabled)move(+button.dataset.turn);
  };
  return bar;
}
function showTurns(bar,previous,next){
  bar.hidden=!previous&&!next;
  bar.firstElementChild.disabled=!previous;
  bar.lastElementChild.disabled=!next;
}
// Only the picture moves. Its hit area, the controls and any text stay put.
const reduced=matchMedia('(prefers-reduced-motion:reduce)');
function land(node,dir){
  if(!node||!dir||reduced.matches)return;
  const distance=Math.sign(dir)*Math.min(42,node.clientWidth*.09);
  const art=node.querySelectorAll(':scope > img,:scope > .teaching-overlay,:scope > .image-frame');
  for(const el of art)el.animate([
    {translate:distance+'px 0',opacity:.55},{translate:'0px 0',opacity:1}
  ],{id:'flow-land',duration:180,easing:'cubic-bezier(.2,.75,.3,1)'});
}
// At the narrowest desktop split, each tab is just 48px including its progress icon.
const tabCue={'继续左拉':'左拉','继续右拉':'右拉','松开翻页':'松手','松开取消':'取消',
  '已是第一幅':'首幅','已是最后一幅':'末幅','只有这一幅':'单幅'};
// Keep the cue on the same line as the pager, outside the artwork. Measure
// once on axis lock. Neither a changing caption nor the drag can move that line.
function dockTurnCue(frame,tip){
  const view=frame.closest('#flow-view');
  const pad=56; // half the longest message, with room on both sides
  let slot,row,left=0,right=0;
  if(view){
    const nav=view.querySelector('.frame-nav'),clip=view.parentElement.getBoundingClientRect();
    row=nav.getBoundingClientRect();
    if(view.dataset.kind==='read'&&(row.top<clip.top||row.bottom>clip.bottom)){
      // The scroller can hide the pager. Borrow just the selected tab, not the whole bar.
      slot=$('.middle .view-tabs [data-lens=read]');
      tip.dataset.compact='';
    }else{
      slot=nav;
      const path=nav.previousElementSibling;
      const before=onlyVisible(path)?path:path.previousElementSibling;
      left=before.getBoundingClientRect().right;
      right=row.left;
    }
  }else{
    const viewer=frame.closest('#image-viewer');
    const label=viewer?viewer.querySelector('#image-title'):$('#detail-path');
    // Titles flex across the remaining space, so measure their ink, not just the box.
    const range=document.createRange();
    range.selectNodeContents(label);
    row=label.getBoundingClientRect();
    left=range.getBoundingClientRect().right;
    right=row.right;
    if(viewer&&(right-left<2*pad||onlyVisible(viewer.querySelector('.viewer-status')))){
      // The loading notice can vanish mid-drag. Follow the pager itself,
      // leaving its first/last children intact for previous/next navigation.
      const pager=[...viewer.querySelectorAll('.list-turns,[data-image-paging]')].find(onlyVisible)
        ||viewer.querySelector('.viewer-zoom');
      pager.lastElementChild.before(tip);
      return;
    }
    slot=label;
  }
  const art=frame.getBoundingClientRect();
  let center=art.left+art.width/2;
  if(right-left>=2*pad){
    center=Math.max(left+pad,Math.min(center,right-pad));
  }else{
    row=slot.getBoundingClientRect();
    const prev=slot.querySelector('[data-fn=prev]');
    center=((prev?prev.getBoundingClientRect().left:row.left)+row.right)/2;
    tip.dataset.swap='';
  }
  const host=slot.parentElement,box=host.getBoundingClientRect();
  tip.style.left=center-box.left-host.clientLeft+'px';
  tip.style.top=row.top+row.height/2-box.top-host.clientTop+'px';
  slot.before(tip);
}
function listenForTurns(host,plate,turn,neighbor){
  // Track the displacement from the starting point, never the speed or the
  // farthest point reached. A release is the only way to commit a turn.
  let start=null,skipClick=false,clearTrail;
  const capture={capture:true,passive:false};
  function begin(p,target){
    cancel();
    clearTrail?.();
    const node=plate(target);
    if(!node)return;
    const frame=node.querySelector('.image-frame')||node;
    const width=frame.clientWidth;
    start={x:p.clientX,y:p.clientY,id:p.identifier??p.pointerId,node,frame,
      mat:node===frame?node.parentElement:node,limit:Math.max(44,Math.min(104,Math.round(width*.16)))};
  }
  function prepare(a){
    const {frame,mat,node}=a;
    for(const anim of node.getAnimations({subtree:true}))if(anim.id==='flow-land')anim.cancel();
    const peek=document.createElement('span'),tip=document.createElement('i');
    peek.className='pull-peek';tip.className='pull-tip';
    peek.ariaHidden=tip.ariaHidden='true';
    tip.innerHTML=`<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <circle cx="12" cy="12" r="10.5" opacity=".22"/>
      <circle class="pull-track" cx="12" cy="12" r="10.5" pathLength="1" stroke-dasharray="1" transform="rotate(-90 12 12)"/>
      <path class="pull-arrow" d="m13 7-5 5 5 5m-5-5h9"/>
      <path class="pull-check" d="m7 12 3.5 3.5L17 9"/></svg><span></span>`;
    dockTurnCue(frame,tip);
    mat.querySelector('.near-turns')?.classList.add('resting');
    frame.append(peek);
    mat.dataset.pulling='';frame.dataset.sliding='';
    Object.assign(a,{peek,tip,track:tip.querySelector('.pull-track')});
  }
  function release(a,rebound){
    if(!a?.tip)return;
    const {frame,mat,tip,peek}=a;
    tip.remove();
    let timer;
    function clear(){
      clearTimeout(timer);clearTrail=null;
      peek.remove();
      delete mat.dataset.pulling;delete frame.dataset.sliding;
      frame.style.removeProperty('--pull-x');
    }
    if(!rebound||reduced.matches||!frame.isConnected){clear();return}
    mat.dataset.pulling='return';
    frame.style.setProperty('--pull-x','0px');
    clearTrail=clear;
    timer=setTimeout(clear,190);
  }
  function cancel(){
    const a=start;start=null;
    if(a?.axis)skipClick=true;
    release(a,false);
  }
  function move(p,e){
    const a=start;
    if(!a||a.id!==(p.identifier??p.pointerId))return;
    const dx=p.clientX-a.x,x=Math.abs(dx),y=Math.abs(p.clientY-a.y);
    if(!a.axis){
      if(Math.hypot(x,y)<=8)return;
      a.axis=x>y*1.4?'x':'y';
      if(a.axis==='x')prepare(a);
    }
    if(a.axis!=='x')return;
    if(e.cancelable)e.preventDefault();
    const dir=dx<0?1:-1;
    if(a.dir!==dir){
      a.dir=dir;a.crossed=false;
      const other=neighbor(dir);
      a.edge=!other;
      a.single=a.edge&&!neighbor(-dir);
      a.peek.hidden=!other;
      if(other)a.peek.style.backgroundImage='url("'+mediaSource(other)+'")';
      a.peek.style.setProperty('--from',dir===1?'100%':'-100%');
      a.tip.dataset.dir=dir;
    }
    const {limit,edge,tip}=a;
    const aligned=x>=y*1.25&&x>8;
    a.ready=!edge&&aligned&&x>=limit;
    if(a.ready)a.crossed=true;
    const withdrawing=!aligned||!a.ready&&a.crossed;
    const message=withdrawing?'松开取消':a.single?'只有这一幅':edge?(dir>0?'已是最后一幅':'已是第一幅'):
      a.ready?'松开翻页':dir>0?'继续左拉':'继续右拉';
    const text=tip.hasAttribute('data-compact')?tabCue[message]:message;
    if(tip.lastElementChild.textContent!==text){
      tip.lastElementChild.textContent=text;
      tip.dataset.state=withdrawing||edge?'stop':a.ready?'ready':'pull';
      a.peek.toggleAttribute('data-ready',a.ready);
    }
    a.track.style.strokeDashoffset=aligned&&!edge?1-Math.min(1,x/limit):1;
    // Direct travel up to the gate, then a soft stop. No screen-wide fling.
    const tail=limit*.6;
    const shift=edge?18*(1-Math.exp(-x/48)):x<=limit?x:limit+tail*(1-Math.exp((limit-x)/tail));
    a.frame.style.setProperty('--pull-x',-dir*shift+'px');
  }
  function end(p,e){
    const a=start;
    if(!a||a.id!==(p.identifier??p.pointerId))return;
    if(!a.node.isConnected||plate(a.node)!==a.node){cancel();return}
    move(p,e);start=null;
    if(!a.axis)return;
    if(e.type==='pointerup')skipClick=true;
    if(e.cancelable)e.preventDefault();
    e.stopPropagation();
    release(a,!a.ready);
    if(a.ready)turn(a.dir);
  }
  host.addEventListener('touchstart',e=>{
    if(e.touches.length!==1){cancel();return}
    begin(e.touches[0],e.target);
    // Only one pager owns a one-finger gesture. The native viewer still
    // receives the second finger for pinching, and all input while zoomed.
    if(start?.node.matches('.image-stage'))e.stopPropagation();
  },{capture:true,passive:true});
  host.addEventListener('touchmove',e=>{
    if(e.touches.length!==1)cancel();else move(e.touches[0],e);
  },capture);
  host.addEventListener('touchend',e=>{
    if(!e.touches.length)end(e.changedTouches[0],e);
  },capture);
  host.addEventListener('touchcancel',cancel,{passive:true});
  host.addEventListener('pointerdown',e=>{
    skipClick=false;
    if(e.pointerType==='touch'||e.button!==0||!e.isPrimary)return;
    begin(e,e.target);
    start?.node.setPointerCapture(e.pointerId);
  });
  host.addEventListener('dragstart',e=>{if(start)e.preventDefault()});
  host.addEventListener('pointermove',e=>{if(e.pointerType!=='touch')move(e,e)});
  host.addEventListener('pointerup',e=>{if(e.pointerType!=='touch')end(e,e)});
  for(const event of ['pointercancel','lostpointercapture'])
    host.addEventListener(event,e=>{if(e.pointerType!=='touch'&&e.pointerId===start?.id)cancel()});
  host.addEventListener('click',e=>{
    if(skipClick&&e.detail){skipClick=false;e.preventDefault();e.stopImmediatePropagation()}
  },true);
  host.addEventListener('wheel',e=>{
    if(start){e.preventDefault();e.stopImmediatePropagation()}
  },capture);
  window.addEventListener('keydown',e=>{
    if(!start)return;
    cancel();
    if(e.key==='Escape'){e.preventDefault();e.stopPropagation()}
  },true);
  window.addEventListener('blur',cancel);
  window.addEventListener('resize',cancel);
}

export function installBench(api){
  const topics=makeTopics(api),pair=comparisons(api,topics),views=makeViews(api,topics);
  const panel=$('#compare'),tabs=$('.view-tabs'),library=$('#library-pane'),rail=$('#browse');
  const input=$('#term-search'),find=$('.search-field'),choices=$('#categories');
  const state=api.getState;
  const places=new Map();
  let stripSource=null;
  let lastDeck=topics.initial,deck=lastDeck,reading=false,session=null,searchOrigin=false,arriving='',reel=null,timer=0,columns=0;
  const mobile=()=>api.touchWorkspace.matches;
  const shelf=()=>topics.decks[deck];
  const collection=()=>shelf()?.rows;
  const queryList=()=>examples.map((line,i)=>`<button type="button" data-search-instead="${line}">${ico('search',15)}<span>${line}</span></button>`).join('');
  // Keep the real search element, including its IME handling and shortcuts.
  const findHome=$('#library-pane .search-box');
  const findPop=document.createElement('div');
  findPop.id='word-examples';findPop.hidden=true;
  findPop.innerHTML='<div>试着描述画面</div>'+queryList();
  find.append(findPop);
  const hideExamples=()=>{findPop.hidden=true};
  function onFocus(){
    if(!input.value.trim()&&!modal()&&(!shelf()||mobile()))findPop.hidden=false;
  }
  input.addEventListener('focus',onFocus);
  input.addEventListener('pointerup',onFocus);
  input.addEventListener('input',hideExamples);
  find.addEventListener('focusout',()=>requestAnimationFrame(()=>{if(!find.contains(document.activeElement))hideExamples()}));
  findPop.addEventListener('click',hideExamples);
  findPop.addEventListener('pointerdown',e=>e.preventDefault());
  document.addEventListener('pointerdown',e=>{if(!find.contains(e.target))hideExamples()},true);
  find.addEventListener('keydown',e=>{
    if(findPop.hidden||e.isComposing)return;
    if(e.key==='Escape'){e.preventDefault();e.stopPropagation();input.focus();hideExamples();return}
    const items=[input,...findPop.querySelectorAll('button')],i=items.indexOf(e.target);
    if(i>=0&&['ArrowDown','ArrowUp'].includes(e.key)){
      e.preventDefault();e.stopPropagation();items[(i+(e.key==='ArrowDown'?1:-1)+items.length)%items.length].focus();
    }
  });
  function placeSearch(){
    if(mobile()){
      if(find.parentElement!==findHome)findHome.querySelector('label').after(find);
    }else if(find.previousElementSibling!==$('.brand'))$('.brand').after(find);
    input.placeholder=mobile()?'描述画面，或搜词名':'描述你想要的画面，试试「人物边缘发亮」';
    input.setAttribute('aria-label','搜词名，或用一句话描述画面');
    hideExamples();
  }
  const appearance=$('#appearance-menu');
  const theme=$('#theme'),surface=$('#surface-style'),box=$('.appearance-pop');
  const skins=[['workbench','简洁'],['editorial','纸感'],['glass','玻璃']];
  surface.replaceChildren(...skins.map(([id,title])=>new Option(title,id)));
  surface.value=state().surfaceStyle;
  const visual=document.createElement('div');
  visual.id='surfaces';visual.setAttribute('role','group');visual.setAttribute('aria-label','选择外观');
  visual.innerHTML=skins.map(([key,label])=>`<button type="button" data-material="${key}"><i></i>${label}</button>`).join('');
  visual.onclick=e=>{
    const b=e.target.closest('[data-material]');if(!b)return;
    surface.value=b.dataset.material;
    surface.dispatchEvent(new Event('change',{bubbles:true}));syncSkin();
    requestAnimationFrame(()=>b.focus({preventScroll:true}));
  };
  box.prepend(visual);
  surface.parentElement.classList.add('native-material');
  function syncSkin(){
    for(const b of visual.children)b.setAttribute('aria-pressed',String(b.dataset.material===state().surfaceStyle));
    const dark=state().theme==='dark';
    const tone=$('#night-toggle');
    tone.title=tone.ariaLabel=dark?'换成亮色':'换成深色';
    tone.innerHTML=ico(dark?'light':'night',18);
  }
  const header=$('body>header');
  const brand=$('.brand');
  brand.querySelector('span').textContent='图片提示词词典';
  brand.setAttribute('role','button');brand.setAttribute('aria-label','画词 · 回到发现');
  brand.tabIndex=0;
  brand.onclick=()=>{if(mobile()&&root.dataset.mobilePage!=='gallery')$('[data-tab=gallery]')?.click();goHome(lastDeck)};
  brand.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();brand.click()}};
  appearance.querySelector('summary').innerHTML=ico('appearance')+'外观'+ico('down',14);
  $('#draft-menu summary').innerHTML=ico('drafts')+'草稿'+ico('down',14);
  $('#study-again').innerHTML=ico('read')+'读图练习';
  $('#help').innerHTML=ico('question',19)+'<span>操作引导</span>';
  $('#help').title='操作引导';$('#help').setAttribute('aria-label','操作引导');
  $('#new-working-draft').innerHTML=ico('more',17)+'新建构思';
  $('#copy').innerHTML=ico('copy')+'复制提示词';
  header.append($('#study-again'),appearance,$('#draft-menu'),$('#new-working-draft'),$('#help'));
  appearance.insertAdjacentHTML('afterend','<button type="button" id="night-toggle"></button>');
  const priorLight=new Map();
  function switchTone(){
    const {surfaceStyle,theme:current}=state();
    if(current!=='dark')priorLight.set(surfaceStyle,current);
    theme.value=current==='dark'?priorLight.get(surfaceStyle)||'light':'dark';
    theme.dispatchEvent(new Event('change',{bubbles:true}));
    requestAnimationFrame(()=>focus(reel?'[data-fn="tone"]':'#night-toggle'));
  }
  $('#night-toggle').onclick=switchTone;
  theme.addEventListener('change',syncSkin);
  surface.addEventListener('change',syncSkin);
  syncSkin();
  const home=document.createElement('button');
  home.type='button';home.id='discover';home.innerHTML=ico('discover',20)+'发现';
  home.onclick=()=>goHome(lastDeck);choices.before(home);
  const marker=document.createElement('div');marker.id='ai-note';marker.textContent='图库含 AI 示意图';
  library.append(marker);
  const cap=$('.middle>.panel-heading');
  tabs.innerHTML=Object.entries(lenses).map(([k,v])=>`<button type="button" data-lens="${k}" ${k==='skim'?'data-mode="browse"':k==='compare'?'data-mode="compare"':''}>${ico(k,17)}<span>${v}</span>${k==='compare'?'<b id="compare-count"></b>':''}</button>`).join('');
  tabs.setAttribute('aria-label','看图方式');
  const counter=$('#compare-label');counter.classList.add('spoken-status');
  tabs.parentElement.classList.add('lens-bar');
  const title=document.createElement('div');title.id='flow-place';title.setAttribute('role','status');
  cap.prepend(title);
  const guideSlot=document.createElement('div');guideSlot.id='flow-guides';
  $('.compare-actions').prepend(guideSlot);
  $('.layout-menu summary').innerHTML=ico('knobs')+'<span>布局</span>';
  const size=document.createElement('div');size.id='columns';
  size.innerHTML=btn('fewer','少一列，放大缩略图','less')+'<span></span>'+btn('more','多一列，缩小缩略图','more');
  $('.layout-options').prepend(size);
  tabs.onclick=e=>{
    const b=e.target.closest('[data-lens]');if(!b)return;
    e.stopPropagation();go(b.dataset.lens);
  };
  function nav(){
    const {query,category,sub,searchLocal}=state();
    const on=shelf()&&!query;
    root.dataset.discover=String(!!on);
    root.dataset.finding=String(!!query);
    home.setAttribute('aria-pressed',String(!!on));
    for(const b of choices.querySelectorAll('[data-category]')){
      if(!b.querySelector('.flow-icon'))b.insertAdjacentHTML('afterbegin',ico(b.dataset.category,19));
      b.setAttribute('aria-pressed',String(!on&&!shelf()&&category===b.dataset.category));
    }
    if(shelf()&&!searchLocal)$('#search-scope').hidden=true;
    if(shelf()){
      if(!rail.querySelector('.phrase-list'))rail.innerHTML=`<div class="phrase-list"><h3>试试这样搜</h3>${queryList()}</div>`;
    }
    root.dataset.group=String(!!sub&&!query);
    for(const b of rail.querySelectorAll('[data-search-instead]'))
      b.setAttribute('aria-pressed',String(query===b.dataset.searchInstead));
  }
  // Keep position per source and filter. A lens never owns a second draft.
  function position(key,rows){
    let pos=places.get(key);
    if(!pos||pos.at>=rows.length){
      pos={at:0,scroll:0,rail:0};places.set(key,pos);
      if(places.size>96)places.delete(places.keys().next().value);
    }
    if(arriving){
      const n=rows.findIndex(t=>t.id===arriving);
      if(n>=0)pos.at=n;
      arriving='';
    }
    return pos;
  }
  function remember(chosen){
    const s=session;
    if(!s||s.lens!=='skim')return;
    s.pos.scroll=panel.scrollTop;
    // A click on a partly visible tile is more precise than our estimate
    // of which row someone is reading at this scroll position.
    if(chosen){mark(chosen);return}
    const box=panel.getBoundingClientRect(),current=panel.querySelector('.tile[data-current]');
    if(current){
      const r=current.getBoundingClientRect();
      if(r.top<box.bottom-30&&r.bottom>box.top+50)return;
    }
    if(panel.scrollTop<5){if(current)mark(s.rows[0].id);return}
    const tiles=[...panel.querySelectorAll('.tile')];
    const card=tiles.find(el=>{
      const r=el.getBoundingClientRect();return r.top>box.top-55&&r.top<box.bottom-16;
    })||tiles.find(el=>{
      const r=el.getBoundingClientRect();return r.bottom>box.top&&r.top<box.bottom;
    });
    if(card)mark(card.dataset.card);
  }
  function mark(id){
    const s=session;
    if(!s||!id||s.lens!=='skim')return;
    const n=s.rows.findIndex(t=>t.id===id);
    if(n<0)return;
    if(s.paged)api.searchPager.through(n);
    s.pos.at=n;s.active=s.rows[n];
    panel.querySelector('[data-current]')?.removeAttribute('data-current');
    panel.querySelector('[data-card="'+id+'"]')?.setAttribute('data-current','');
  }
  function scrollToFocus(){
    if(!session||session.lens!=='skim')return;
    panel.scrollTop=session.pos.scroll;
    const el=panel.querySelector('[data-current]');
    if(!el)return;
    const r=el.getBoundingClientRect(),p=panel.getBoundingClientRect();
    if(r.top>p.bottom-46||r.bottom<p.top+46)el.scrollIntoView({block:'center'});
  }
  // Use a real bottom rail outside the scrolling area. It can never cover
  // another card's "add" or "compare", and remains above the comparison tray.
  const way=document.createElement('div');
  way.id='flow-way';way.hidden=true;
  way.innerHTML=`<div class="way-slot"></div>
    <input type="range" min="0" max="1000" step="1" value="0" aria-label="拖动浏览图库" title="拖动浏览图库">
    <span class="percent" aria-hidden="true"></span><button type="button" class="lift"></button>`;
  const [slot,range,percent,lift]=way.children;
  panel.after(way);
  let waypoint=null,jump=null,heads=[];
  function setWay(point){
    waypoint=point;
    lift.innerHTML=point?ico('restore',18)+'原位':ico('top',18)+'顶部';
    lift.title=lift.ariaLabel=point?'回到刚才的位置':'回到顶部';
  }
  // Writing a native slider value on every tick invalidates styles across
  // the gallery in Chromium. Paint its position directly while coasting.
  // Hand control back before any keyboard, pointer or assistive interaction.
  let lastPos=-1,settle=0;
  function syncRange(){
    if(lastPos>=0&&range.valueAsNumber!==lastPos)range.valueAsNumber=lastPos;
    range.classList.remove('tracking');
  }
  function settled(){
    clearTimeout(settle);settle=0;
    syncRange();
    panel.classList.remove('coasting');
  }
  for(const ev of ['pointerdown','focus','keydown'])range.addEventListener(ev,syncRange);
  function scrolling(){
    if(!settle){
      panel.classList.add('coasting');
      if(!way.hidden&&!range.matches(':active,:focus-visible'))range.classList.add('tracking');
    }
    clearTimeout(settle);
    settle=setTimeout(settled,140);
    watchWay();
  }
  function watchWay(){
    const top=panel.scrollTop;
    if(waypoint&&top>2)setWay(null);
    const muted=!waypoint&&top<1;
    if(lift.disabled!==muted)lift.disabled=muted;
    if(way.hidden)return;
    const height=panel.scrollHeight-panel.clientHeight;
    const progress=height>0?Math.min(1,Math.max(0,top/height))*api.searchPager.share():0;
    const pos=Math.round(progress*1000),text=Math.round(progress*100)+'%';
    if(jump){
      const limit=panel.getBoundingClientRect().top+Math.min(65,panel.clientHeight*.2);
      const i=heads.findLastIndex(h=>h.getBoundingClientRect().top<=limit);
      if(jump.selectedIndex!==Math.max(0,i))jump.selectedIndex=Math.max(0,i);
    }
    if(lastPos!==pos){
      lastPos=pos;
      range.style.setProperty('--position',pos/10+'%');
    }
    if(!range.classList.contains('tracking')&&range.valueAsNumber!==pos)range.valueAsNumber=pos;
    if(percent.textContent!==text){
      if(percent.firstChild)percent.firstChild.nodeValue=text;
      else percent.textContent=text;
      range.setAttribute('aria-valuetext',text);
    }
  }
  function fitRail(){
    if(!session||session.lens==='play'||!panel.clientHeight){way.hidden=true;return}
    const height=panel.clientHeight+way.offsetHeight;
    const travel=panel.scrollHeight-height;
    const show=!mobile()&&travel>=Math.min(144,height*.35);
    if(show===way.hidden)way.hidden=!show;
    if(jump){
      const target=show?slot:heads[0];
      if(!target.contains(jump))target.append(jump.parentElement);
    }
    watchWay();
  }
  function placeLift(){
    const holder=mobile()&&$('.m-nav')||way;
    if(lift.parentElement!==holder)holder.append(lift);
    fitRail();
  }
  // Ask for the next rows before native lazy loading catches up, without
  // queuing all 437 thumbnails or interfering with the full-size reader.
  const ahead='IntersectionObserver' in window&&!navigator.connection?.saveData?
    new IntersectionObserver(entries=>{
      for(const {target,isIntersecting} of entries){
        if(!isIntersecting||!target.isConnected)continue;
        ahead.unobserve(target);
        if(!target.complete){
          // Reserve bandwidth for on-screen images before the speculative rows.
          const box=target.getBoundingClientRect();
          if(box.top>innerHeight+1200||box.bottom< -1200)target.fetchPriority='low';
          target.loading='eager';
        }
      }
    },{root:panel,rootMargin:'1200px 0px '+Math.min(2800,Math.max(1550,Math.round(innerHeight*2.1)))+'px'}):null;
  function planAhead(area){
    ahead?.disconnect();
    if(!ahead||!area||area.dataset.kind!=='skim')return;
    for(const img of area.querySelectorAll('.tile img[loading=lazy]'))ahead.observe(img);
  }
  const fitWay=new ResizeObserver(fitRail);
  range.oninput=()=>{
    const target=Number(range.value)/1000;
    if(session?.paged)api.searchPager.through(Math.ceil(session.rows.length*target)+12);
    panel.scrollTop=target/api.searchPager.share()*(panel.scrollHeight-panel.clientHeight);
    watchWay();
  };
  range.onchange=()=>remember();
  const cardOffset=()=>panel.querySelector('[data-current]')?.getBoundingClientRect().top-panel.getBoundingClientRect().top;
  lift.onclick=()=>{
    if(waypoint){
      const {id,y,offset}=waypoint;
      setWay(null);mark(id);
      const delta=cardOffset()-offset;
      panel.scrollTop=Number.isFinite(delta)?panel.scrollTop+delta:y;
    }else{
      remember();
      setWay({id:session.active.id,y:panel.scrollTop,offset:cardOffset(),key:session.key,lens:session.lens});
      mark(session.rows[0].id);panel.scrollTop=0;
    }
    remember();watchWay();
  };
  setWay(null);
  panel.addEventListener('scroll',scrolling,{passive:true});

  function leaveHome(){
    stop();deck=-1;reel=null;pair.reset();searchOrigin=false;
  }
  function goHome(index,stay=false,batch){
    const keepPlace=!shelf();
    if(session?.home)remember();
    stop();reading=stay;deck=index;reel=null;pair.reset();searchOrigin=false;
    if(batch!==undefined)topics.visit(index,batch);
    else if(index!==lastDeck)topics.store(index);
    lastDeck=index;
    if(batch===undefined&&mobile()&&root.classList.contains('m-picking'))$('.m-pick').click();
    api.home(keepPlace);if(!reading)scrollToFocus();
  }
  function changeBatch(to,selector){
    const d=shelf();
    if(!session?.home||!d||to<0||to>d.pages.length||to===d.index)return;
    const dir=Math.sign(to-d.index);
    goHome(deck,session.lens==='read',to);
    const grid=panel.querySelector('.quick-grid');
    if(grid&&!reduced.matches)grid.animate([{opacity:.68,translate:'0 5px'},{opacity:1,translate:'0 0'}],
      {duration:180,easing:'ease-out'});
    if(!grid)land(panel.querySelector('.page .image-open'),dir);
    focus($(selector)?selector:'.shelf-head [data-fn="batch-next"]');
  }
  function searching(next){
    stop();reel=null;pair.reset();hideExamples();
    // A newly typed query starts from the first page. Locate / Return
    // uses its explicit bookmark; switching lenses keeps the current item.
    if(session?.query)places.delete(session.key);
    if(!state().query&&next){remember();searchOrigin=reading}
    reading=next?false:searchOrigin;
  }
  function switching(mode){
    stop();if(mode==='compare')remember();else pair.leave();
  }
  function bookmark(){
    remember();
    return {deck,reading,searchOrigin,pair:pair.bookmark(),home:session?.home,key:session?.key,pos:session?{...session.pos}:null};
  }
  function restore(place){
    if(!place)return;
    stop();reel=null;pair.reset();
    ({deck,reading,searchOrigin}=place);pair.restore(place.pair);
    if(place.home&&shelf())shelf().current.pos=place.pos;
    else if(place.pos)places.set(place.key,place.pos);
  }
  function locate(id){
    leaveHome();reading=false;arriving=id;
  }
  function lensBar(s,any){
    const current=s?.lens||(state().viewMode==='compare'?'compare':'skim');
    root.dataset.viewing=current;
    for(const b of tabs.querySelectorAll('[data-lens]')){
      b.setAttribute('aria-pressed',String(b.dataset.lens===current));
      b.disabled=!any&&(b.dataset.lens==='play'||b.dataset.lens==='read'||b.dataset.lens==='compare'&&state().comparison.length<2);
    }
    const {category,sub,query,facet,viewMode}=state();
    const hub=api.hubs.find(h=>h.id===(facet||category));
    const group=api.browseGroups.find(g=>g.id===sub);
    const label=viewMode==='compare'?'比较':query?(facet?hub?.name:'查找结果'):shelf()?'发现':group?.name||hub?.name;
    const count=s?.rows.length;
    title.innerHTML=`<b>${api.esc(label||'词库')}</b>${count&&viewMode!=='compare'?`<span>${count} ${s.rows.some(t=>t.wordCue)?'项':'幅'}</span>`:''}`;
    title.title=viewMode==='compare'?'图片对比':shelf()&&!query?shelf().label:counter.textContent;
    if(s?.home&&viewMode!=='compare')counter.textContent='发现 · '+shelf().label+' · 第 '+shelf().current.number+' 批 · '+count+' 幅';
    guideSlot.replaceChildren();
    if(s){
      const shown=s.duo?.pair||(current==='skim'?s.rows:[s.active]);
      const actions=api.groupActions(shown.map(t=>t.id));
      if(actions)guideSlot.append(actions);
    }
    if(current==='compare'&&s?.duo){
      $('#clear-comparison').hidden=!state().comparison.length;
      // The two visible pictures already have their own wipe control.
      // Keep the full picker only when it can offer a larger set.
      const picker=$('#wipe-compare');
      picker.hidden=s.duo.kind!=='chosen'||s.marked.length<=2||picker.disabled;
      if(!picker.hidden)picker.textContent='按组拖线';
    }
  }
  function chooseColumns(){
    const grid=panel.querySelector('.quick-grid');
    const width=panel.clientWidth;
    const compact=state().layout==='grid';
    const maximum=galleryWidth(panel);
    const n=Math.min(session?.rows.length||maximum,maximum,columns||Math.max(2,Math.min(compact?6:5,Math.floor((width-12)/(compact?183:231)))));
    size.hidden=!grid||mobile()||grid.classList.contains('quick-list');
    if(grid&&!mobile()){
      grid.style.setProperty('--cols',n);
      grid.classList.toggle('small-tiles',!session?.list&&(width-32)/n<226);
    }
    size.querySelector('span').textContent=n+' 列';
    size.querySelector('[data-fn=fewer]').disabled=n<=2;
    size.querySelector('[data-fn=more]').disabled=n>=Math.min(maximum,session?.rows.length||maximum);
  }
  function adjust(delta){
    const grid=panel.querySelector('.quick-grid');
    if(!grid)return;
    remember();
    columns=Math.min(galleryWidth(panel),Math.max(2,Number(grid.style.getPropertyValue('--cols'))+delta));
    chooseColumns();scrollToFocus();
  }
  // On startup the shell lays out the sidebars after the first grid.
  // Keep a restored card in view through that reflow, never fight a user scroll.
  let opening=null;
  new ResizeObserver(()=>{
    chooseColumns();
    if(opening&&opening===session)scrollToFocus();
  }).observe(panel);
  size.onclick=e=>{const b=e.target.closest('[data-fn]');if(b)adjust(b.dataset.fn==='more'?1:-1)};
  $('.layout-options').addEventListener('click',e=>{
    if(e.target.closest('[data-layout],#reset-panes'))columns=0;
  },true);
  function centerFrame(left,turn){
    const strip=panel.querySelector('.flow-strip');
    if(!strip)return;
    const sel=strip.querySelector('[aria-pressed=true]');
    strip.scrollLeft=left;
    if(sel){
      const r=sel.getBoundingClientRect(),box=strip.getBoundingClientRect();
      if(r.left<box.left||r.right>box.right){
        const target=strip.scrollLeft+r.left-box.left+(r.width-box.width)/2;
        strip.scrollTo({left:target,behavior:Math.abs(turn)===1&&!reduced.matches?'smooth':'instant'});
      }
    }
  }
  function draw(keep=true,turn=0){
    const s=session;
    const old=panel.querySelector('.flow-strip');
    const top=keep?panel.scrollTop:0;
    s.active=s.rows[s.pos.at];s.running=!!timer;
    lensBar(s,true);
    const left=keep||turn?old?.scrollLeft||0:0;
    const area=document.createElement('div');
    area.id='flow-view';
    area.dataset.kind=s.lens;
    const facets=s.query&&s.lens==='skim'?api.searchFacets(s.matches,state().facet):null;
    const line=s.duo?.source||s.rows;
    // Keep the whole order for reading, zoom and compare. Only the skim
    // grid is paged, using the same cursor as Locate / Return and the keyboard.
    s.paged=s.lens==='skim'&&!!s.query&&s.rows.length>24;
    area.innerHTML=views.content(s,old&&stripSource===line?line:null);
    const pager=api.searchPager;
    if(s.paged){
      let grid=area.querySelector('.quick-grid');
      const mounted=pager.reuse(s.key);
      if(mounted){
        mounted.className=grid.className;
        grid.replaceWith(mounted);grid=mounted;
      }
      pager.start(s.key,s.rows,t=>views.tile(t,s),null,grid);
      pager.through(s.pos.at);
    }else pager.stop();
    const token=area.querySelector('[data-reuse]');
    if(token){
      const pos=s.duo?.slot,frame=s.duo?s.duo.pair[pos]:s.active,peer=s.duo?.pair[1-pos];
      old.querySelector('[aria-pressed=true]')?.setAttribute('aria-pressed','false');
      old.querySelector('[data-peer]')?.removeAttribute('data-peer');
      old.children[line.indexOf(frame)]?.setAttribute('aria-pressed','true');
      if(peer)old.children[line.indexOf(peer)]?.setAttribute('data-peer','');
      token.replaceWith(old);
    }
    stripSource=line;
    if(facets)area.prepend(facets);
    if(s.lens==='skim')area.querySelector('[data-card="'+s.active.id+'"]')?.setAttribute('data-current','');
    if(s.lens==='read'||s.lens==='play'){
      showTurns(galleryTurns,s.pos.at>0,s.pos.at<s.rows.length-1);
      area.querySelector('.image-open')?.after(galleryTurns);
    }
    fitWay.disconnect();
    if(waypoint&&(s.key!==waypoint.key||s.lens!==waypoint.lens||s.lens!=='skim'&&s.active.id!==waypoint.id))setWay(null);
    heads=[...area.querySelectorAll('.chapter-row')];
    jump=area.querySelector('.jump-to select');
    slot.textContent=s.home&&s.lens==='skim'?shelf().label:'';
    if(settle)settled();
    panel.replaceChildren(area);
    planAhead(area);
    if(s.lens!=='play'){fitWay.observe(panel);fitWay.observe(area)}
    if(facets&&state().facet)api.centerWithinRow(facets.querySelector('[aria-pressed=true]'));
    chooseColumns();centerFrame(left,turn);api.syncTeachingUI();
    if(turn)land(area.querySelector('.image-open'),turn);
    panel.scrollTop=top;placeLift();
    study();
  }
  function render({list,other,matches,settings,isCompare}){
    nav();
    const st=state(),edition=!st.query&&shelf()?.current;
    const key=JSON.stringify([deck,st.category,st.sub,st.query,st.searchLocal,st.facet,edition?.number]);
    if(!reel)stop();
    // New / restored drafts can return to browsing without switchMode.
    // An example pair must not override the next comparison in that draft.
    if(!isCompare&&!reel)pair.leave();
    const source=isCompare?api.browse():list;
    const {rows,breaks}=shelf()||st.query?{rows:source,breaks:[]}:views.chapters(source);
    const valid=rows.length>0&&rows.every(topics.valid);
    const pos=edition?edition.pos:position(key,rows);
    const active=rows[pos.at];
    const lens=reel?'play':isCompare?'compare':reading?'read':'skim';
    const duo=lens==='compare'?pair.resolve({picked:list,rows:rows.filter(topics.valid),active,query:st.query,key}):null;
    const fallback=lens==='compare'?(!duo||list.some(t=>!topics.valid(t))):!reel&&!valid;
    panel.classList.toggle('flow-gallery',!fallback);
    if(fallback){
      if(settle)settled();planAhead(null);
      fitWay.disconnect();way.hidden=true;setWay(null);
      if($('#flow-view'))panel.replaceChildren();
      lensBar(null,valid);size.hidden=true;
      session=null;stripSource=null;study();
      return false;
    }
    const data=reel||{rows,pos};
    session={key,lens,breaks,other,settings,fromRead:reading,list:st.layout==='list'&&!mobile(),rows:data.rows,pos:data.pos,active:data.rows[data.pos.at],home:!!shelf()&&!st.query,deck,query:st.query,matches,duo,marked:st.comparison};
    if(duo){api.renderNav();nav()}
    draw(true);
    return true;
  }
  function go(which,id){
    const s=session;
    stop();hideExamples();
    if(which==='play'){
      if(!s||reel)return;
      remember();
      const shown=s.duo?s.duo.source:s.rows;
      const at=s.duo?Math.max(0,shown.indexOf(s.duo.pair[s.duo.focus])):s.pos.at;
      reel={rows:shown,pos:{at},offset:panel.scrollTop,prior:s};
      if(mobile()&&root.classList.contains('m-picking'))$('.m-pick').click();
      if($('main.pool-open'))$('#close-pool').click();
      api.paint();panel.scrollTop=0;focus('[data-fn=return]');
      return;
    }
    if(which==='compare'){
      if(mobile()&&root.classList.contains('m-picking'))$('.m-pick').click();
      if(state().viewMode!=='compare')api.switchMode('compare');else api.paint();
      if(session?.duo?.kind==='example')panel.scrollTop=0;
      return;
    }
    remember(id);reading=which==='read';
    if(state().viewMode==='compare')api.switchMode('browse');
    else api.paint();
    if(reading)panel.scrollTop=0;else scrollToFocus();
    focus('[data-lens="'+which+'"]');
  }
  function back(){
    if(!reel)return;
    stop();
    const {prior,offset,pos}=reel;
    if(!prior.duo)prior.pos.at=pos.at;
    reel=null;api.paint();
    panel.scrollTop=offset;
    if(prior.lens==='skim')scrollToFocus();
    focus('[data-lens=play]');
  }
  function stop(){
    if(!timer)return;
    clearInterval(timer);timer=0;
    const run=panel.querySelector('[data-fn="run"]');
    if(run){
      run.innerHTML=ico('next')+'连看';run.setAttribute('aria-pressed','false');
      run.title=run.ariaLabel='每五秒换一幅图';
    }
  }
  function step(index,selector){
    const s=session;
    if(!s||index<0||index>=s.rows.length){stop();return}
    const turn=index-s.pos.at;
    s.pos.at=index;
    if(index===s.rows.length-1)stop();
    draw(s.lens!=='read',turn);
    if(selector){
      const b=panel.querySelector(selector);
      if(b&&!b.disabled)b.focus({preventScroll:true});else focus('#flow-view [data-detail]');
    }
  }
  function run(){
    if(timer){stop();return}
    if(!reel||reel.rows.length<2)return;
    if(reel.pos.at===reel.rows.length-1)reel.pos.at=0;
    timer=setInterval(()=>{
      if(!reel||document.hidden||modal()||!onlyVisible(panel)){stop();return}
      step(reel.pos.at+1,'[data-fn=run]');
    },5000);
    draw();focus('[data-fn=run]');
  }
  function returnToShelf(){
    if(state().viewMode==='compare')go(reading?'read':'skim');
  }
  function activate(b){
    const {fn,id,frame,one,two,topic,slot}=b.dataset;
    const s=session,sel='[data-fn="'+fn+'"]';
    if(!s)return;
    switch(fn){
      case 'read':go('read',id);break;
      case 'lang':outputChanged(b.dataset.locale);focus('[data-locale="'+b.dataset.locale+'"]');break;
      case 'copy-line':copyLine(b);break;
      case 'topic':goHome(+topic,s.lens==='read');focus('[data-topic="'+topic+'"]');break;
      case 'batch-prev':changeBatch(shelf().index-1,sel);break;
      case 'batch-next':case 'batch-end':changeBatch(shelf().index+1,'.shelf-head [data-fn=batch-next]');break;
      case 'return':back();break;
      case 'run':run();break;
      case 'tone':switchTone();break;
      case 'next':case 'prev':step(s.pos.at+(fn==='next'?1:-1),sel);break;
      case 'pair':pair.show(one,two);go('compare');focus('[data-lens=compare]');break;
      case 'marked':
        pair.reset();
        if(s.marked.length){api.paint();focus('[data-lens=compare]')}
        else returnToShelf();
        break;
      case 'slot':s.duo.focus=s.duo.slot=+slot;draw();focus(sel+'[data-slot="'+slot+'"]');break;
      case 'zoom':pair.zoom();break;
      case 'swap':pair.swap();draw();focus(sel);break;
      case 'frame':{
        const target='.flow-strip [data-frame="'+frame+'"]';
        if(s.duo){pair.select(api.termMap.get(id));api.renderNav();nav();draw();focus(target)}
        else step(+frame,target);
      }break;
    }
  }
  function flip(delta){
    stop();
    step(session.pos.at+delta);
  }
  const galleryTurns=makeTurns(panel,flip);
  listenForTurns(panel,node=>{
    if(modal()||root.classList.contains('m-picking')||!session||session.rows.length<2)return;
    return node.closest('.page .image-open,.full-frame .image-open');
  },flip,dir=>session.rows[session.pos.at+dir]);
  // Scroll the picture to turn. The caption, explanation and controls
  // still scroll the page; a continuous touchpad gesture only turns once.
  let wheelSum=0,lastWheel=0,wheelDirection=0,wheelUsed=false;
  panel.addEventListener('wheel',e=>{
    if(!session||session.rows.length<2||modal()||e.ctrlKey||e.altKey||e.metaKey||
       root.classList.contains('m-picking')||e.target.closest('.teaching-strip')||
       !e.target.closest('.page .image-open,.page .near-turns,.page .image-zoom,.full-frame .card-media'))return;
    const delta=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY;
    if(!delta)return;
    const now=performance.now(),dir=Math.sign(delta);
    if(now-lastWheel>145||dir!==wheelDirection){wheelSum=0;wheelUsed=false}
    lastWheel=now;wheelDirection=dir;
    if(!wheelUsed&&!session.rows[session.pos.at+dir])return;
    e.preventDefault();
    if(wheelUsed)return;
    wheelSum+=e.deltaMode?50:Math.abs(delta);
    if(wheelSum<40)return;
    wheelUsed=true;
    root.dataset.wheelUsed='';
    flip(dir);
  },{passive:false});
  panel.addEventListener('click',e=>{
    const card=e.target.closest('.tile');
    if(card)mark(card.dataset.card);
    const b=e.target.closest('button[data-fn]');
    if(b&&!b.disabled)activate(b);
  },true);
  panel.addEventListener('focusin',e=>{
    const card=e.target.closest('.tile');
    if(card)mark(card.dataset.card);
  });
  document.addEventListener('click',e=>{
    const b=e.target.closest('button');
    if(b?.id==='clear-comparison')returnToShelf();
    if(b?.id==='clear-search'||b?.id==='empty-clear')hideExamples();
    if(b?.matches('[data-layout]')){if(state().viewMode==='compare')returnToShelf();else go('skim')}
    const tap=b?.dataset.fn==='frame'||b?.closest('#flow-view');
    if(b?.hasAttribute('data-search-instead')&&!tap&&!modal()){
      hideExamples();if(mobile())input.blur();
    }
  });
  document.addEventListener('keydown',e=>{
    if(e.isComposing||e.ctrlKey||e.altKey||e.metaKey||modal()||$('main.pool-open')||
       !session||!onlyVisible(panel)||e.target.closest('input,select,textarea,[contenteditable],[role=separator],details[open]'))return;
    if(e.key==='Escape'&&(reel||session.lens==='read'||session.lens==='compare')){
      e.preventDefault();e.stopPropagation();
      if(reel)back();else if(session.lens==='compare')returnToShelf();else go('skim');
      return;
    }
    if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key)||
        !['read','play'].includes(session.lens)||
        (e.target!==document.body&&!e.target.closest('#flow-view,.view-tabs')))return;
    e.preventDefault();stop();
    const at=e.key==='Home'?0:e.key==='End'?session.rows.length-1:session.pos.at+(e.key==='ArrowRight'?1:-1);
    step(at,'#flow-view [data-detail]');
  },true);
  for(const ev of ['pointerdown','input','keydown','click'])
    document.addEventListener(ev,e=>{if(timer&&!e.target.closest('[data-fn=run]'))stop()},true);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
  window.addEventListener('pagehide',stop);
  async function copyLine(button){
    const row=button.closest('.quote-row'),node=row.querySelector('p'),status=row.querySelector('[role=status]');
    try{
      await navigator.clipboard.writeText(node.textContent);
      status.textContent='已复制';
      button.hidden=true;
      setTimeout(()=>{if(row.isConnected){status.textContent='';button.hidden=false}},1550);
    }catch{
      const range=document.createRange();range.selectNodeContents(node);
      const selection=getSelection();selection.removeAllRanges();selection.addRange(range);
      status.textContent='已选中文字，请手动复制';
    }
  }
  function outputChanged(lang){
    if(lang)views.setLanguage(lang);
    const node=panel.querySelector('.page .quoted');
    if(node&&session){
      node.outerHTML=views.takeText(session.active);
    }
  }
  panel.parentElement.addEventListener('change',e=>{
    if(e.target.matches('.batch-menu select')){changeBatch(+e.target.value,'.batch-menu select');return}
    if(e.target!==jump)return;
    const id=e.target.value,head=panel.querySelector('[data-destination="'+id+'"]');
    if(!head)return;
    mark(id);
    panel.scrollTop+=head.getBoundingClientRect().top-panel.getBoundingClientRect().top-9;
    panel.querySelector('[data-detail="'+id+'"]')?.focus({preventScroll:true});
    if(way.hidden)e.target.selectedIndex=0;
    watchWay();remember();
  });
  // Small, optional practice while the selection is empty. No answer makes
  // a choice in the draft or in the comparison list.
  const lessons=[
    ['哪一朵花的光是从下面照上来的？','direction-4','direction-5',1,'底光让花底和贴近它的桌面亮起来，花心反而暗一些。'],
    ['哪一片叶子摸起来会更粗糙？','surface-5','surface-9',0,'看叶片中脊旁边。许多小凹坑的边缘会留下碎阴影。'],
    ['哪幅更像一道光勾出了花瓣？','direction-1','direction-6',1,'看轮廓光照亮的那道窄边，花瓣正面仍然偏暗。'],
    ['哪一幅的颜色更浓？','tone-1','tone-2',0,'对照红瓶和绿布，高饱和度的颜色更鲜明。'],
    ['哪一幅把花瓶放在画面正中？','layout-2','layout-1',1,'比较瓶口到画面两侧的距离。中心构图让它们更接近。']
  ];
  let lesson=0,answer=null;
  function study(){
    const node=$('#selected .rabbit-study');
    if(!node||node.hidden)return;
    const [line,a,b,index,why]=lessons[lesson];
    if(node.dataset.lesson===lesson+':'+answer)return;
    node.dataset.lesson=lesson+':'+answer;
    node.classList.add('mini-study');
    node.innerHTML=`<div class="study-top"><span>${ico('read',16)}读图一问</span>${btn('again','下一题','','换一题') }
       <button type="button" data-skip-example aria-label="跳过读图一问">${ico('close',15)}</button></div>
      <h3>${line}</h3>
      <div class="mini-pair">${[a,b].map((id,i)=>{
        const t=api.termMap.get(id);
        return `<button data-answer="${i}" aria-label="选择第 ${i+1} 幅" ${answer!==null?'data-correct="'+(index===i)+'"':''}>
         <img alt="" src="${api.esc(t.image)}"><span>${answer===null?['左图','右图'][i]:api.esc(api.browsingTitle(t))}</span></button>`;
      }).join('')}</div>
      <p class="mini-feedback" role="status">${answer===null?'点一幅图，看看区别。':(answer===index?'选对了。':'再看看'+['左图','右图'][index]+'。')+why}</p>
      ${answer!==null?btn('more-study','并排看这两幅图','compare','并排看'):''}`;
    node.onclick=e=>{
      const hit=e.target.closest('button');if(!hit)return;
      if(hit.hasAttribute('data-answer')){
        answer=+hit.dataset.answer;study();focus('[data-answer="'+answer+'"]');
      }else if(hit.dataset.fn==='again'){
        lesson=(lesson+1)%lessons.length;answer=null;study();focus('[data-fn=again]');
      }else if(hit.dataset.fn==='more-study'){
        if($('main.pool-open'))$('#close-pool').click();
        pair.show(a,b);go('compare');
      }
    };
  }
  // The site's viewer owns image loading, guides, zoom and selection. Feed
  // it the next actual term via its normal data-image buttons. Only a picture
  // opened from our gallery gets the gallery order; detail keeps its group.
  function connectViewer(){
    const viewer=$('#image-viewer'),stage=viewer.querySelector('.image-stage');
    const group=viewer.querySelector('[data-image-paging]');
    stage.setAttribute('aria-label','大图。全图时横拖或按左右键翻页；滚轮缩放，放大后拖动或按方向键平移，按 0 恢复全图。');
    const nav=document.createElement('span');
    nav.className='list-turns';nav.hidden=true;
    nav.innerHTML=`<button type="button" aria-label="上一幅">${ico('left')}</button>
      <span role="status"></span><button type="button" aria-label="下一幅">${ico('right')}</button>`;
    const [prev,count,next]=nav.children;
    nav.title='跟着当前列表翻 · 在图上左右拖动，滚轮缩放';
    group.after(nav);
    let line=null;
    const source=()=>line?nav:group;
    const normal=()=>stage.dataset.zoom==='1';
    function turn(dir){
      const bar=source();
      if(bar.hidden)return;
      const button=dir<0?bar.firstElementChild:bar.lastElementChild;
      if(!button.disabled)button.click();
    }
    function neighbor(dir){
      if(line)return line.rows[line.at+dir];
      if(group.hidden||(dir<0?group.firstElementChild:group.lastElementChild).disabled)return;
      const id=viewer.querySelector('.viewer-info')?.dataset.detail;
      return topics.neighbor(id,dir);
    }
    group.addEventListener('click',e=>{
      const b=e.target.closest('[data-image-step]');
      if(!line&&b)land(stage,Number(b.dataset.imageStep));
    });
    const turns=makeTurns(stage,turn);
    stage.append(turns);
    function syncTurns(){
      const bar=source();
      showTurns(turns,!bar.hidden&&!bar.firstElementChild.disabled,!bar.hidden&&!bar.lastElementChild.disabled);
    }
    new MutationObserver(syncTurns).observe(group,{attributes:true,subtree:true,attributeFilter:['hidden','disabled']});
    function update(){
      nav.hidden=!line||line.rows.length<2;
      viewer.toggleAttribute('data-from-list',!!line);
      for(const [b,dir] of [[prev,-1],[next,1]]){
        const to=line?.rows[line.at+dir];
        b.disabled=!to;
        if(to)b.dataset.image=to.id;else delete b.dataset.image;
      }
      count.textContent=line?(line.at+1)+' / '+line.rows.length:'';
      syncTurns();
    }
    // Set the right heading width before the native viewer fits the image.
    panel.addEventListener('click',e=>{
      const entry=e.target.closest('#flow-view [data-image],#flow-view [data-magnify]');
      if(!entry||!session||e.defaultPrevented)return;
      const id=entry.dataset.image||entry.dataset.magnify;
      const rows=session.duo?session.duo.pair.slice():session.rows;
      const at=rows.findIndex(t=>t.id===id);
      if(at===-1)return;
      line={rows,at,origin:at,key:session.key,lens:session.lens};
      update();
    });
    // The stock click handler has now loaded the requested term. Advance the
    // two targets only afterwards, including for repeated keyboard presses.
    document.addEventListener('click',e=>{
      if(!line||!nav.contains(e.target)||!viewer.open)return;
      const b=e.target.closest('[data-image]');
      if(!b)return;
      const from=line.at;
      line.at=line.rows.findIndex(t=>t.id===b.dataset.image);
      land(stage,line.at-from);
      viewer.scrollTop=0;
      update();
      if(b.disabled)stage.focus({preventScroll:true});
    });
    viewer.addEventListener('keydown',e=>{
      if(e.key==='0'&&!e.ctrlKey&&!e.metaKey&&!e.altKey){
        e.preventDefault();e.stopPropagation();
        viewer.querySelector('[data-view-zoom="1"]').click();
        return;
      }
      if(normal()&&line&&['Home','End'].includes(e.key)&&!e.ctrlKey&&!e.metaKey&&!e.altKey){
        e.preventDefault();e.stopPropagation();
        const last=e.key==='End',to=last?line.rows.length-1:0;
        if(line.at!==to){
          const button=last?next:prev;
          button.dataset.image=line.rows[to].id;
          button.click();
        }
        return;
      }
      if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return;
      if(!normal()){
        if(stage.contains(e.target))return;
        e.preventDefault();e.stopPropagation();
        stage.scrollBy({left:e.key==='ArrowRight'?60:-60});
      }else if(line||!group.hidden){
        e.preventDefault();e.stopPropagation();
        if(!e.ctrlKey&&!e.altKey&&!e.metaKey)turn(e.key==='ArrowRight'?1:-1);
      }
    },true);
    // Zoomed panning is already handled by pointer capture. Don't let
    // a compatibility click swallow the next tap on Close or Fit.
    stage.addEventListener('touchmove',e=>{
      if(e.cancelable&&!normal()&&e.touches.length===1)e.preventDefault();
    },{passive:false});
    listenForTurns(viewer,node=>{
      if(normal()&&(line||!group.hidden)&&!node.closest('.near-turns'))return node.closest('.image-stage');
    },turn,neighbor);
    function resume({key,lens,rows,at,origin}){
      const s=session;
      if(!s||s.key!==key||s.lens!==lens)return;
      const id=rows[at].id;
      const i=(s.duo?.pair||s.rows).findIndex(t=>t.id===id);
      if(i<0)return;
      if(s.duo)s.duo.focus=i;
      else if(lens==='skim'){
        mark(id);
        const el=panel.querySelector('[data-current] .image-open');
        const r=el?.getBoundingClientRect(),p=panel.getBoundingClientRect();
        if(at!==origin&&r&&(r.top<p.top||r.bottom>p.bottom))el.scrollIntoView({block:'center'});
        remember(id);
      }else if(s.pos.at!==i)step(i);
      if(!modal())focus('#flow-view [data-image="'+id+'"]');
    }
    viewer.addEventListener('close',()=>{
      if(viewer.open||!line)return;
      const place=line;
      line=null;update();
      const detail=$('#term-detail');
      // Going straight to details restores the old opener on close. Resume
      // after that restoration, not behind the still-open sheet.
      if(detail.open)detail.addEventListener('close',()=>resume(place),{once:true});
      else resume(place);
    });
  }

  function connectDetail(){
    const detail=$('#term-detail'),body=$('#term-detail-content');
    const current=()=>body.querySelector('[data-sibling][aria-current=true]');
    const adjacent=dir=>dir<0?current()?.previousElementSibling:current()?.nextElementSibling;
    function turn(dir){
      const target=adjacent(dir);
      if(!target)return;
      target.click();
      land(body.querySelector('.image-open'),dir);
    }
    const bar=makeTurns(body,turn);
    new MutationObserver(()=>{
      const item=current();
      if(!item)return;
      body.querySelector('.image-open')?.after(bar);
      // In swipeable details there is already an action row below the art.
      const zoom=body.querySelector('.image-zoom');
      if(zoom)body.querySelector('.neighbor-title .scene-compare')?.before(zoom);
      showTurns(bar,item.previousElementSibling,item.nextElementSibling);
    }).observe(body,{childList:true});
    listenForTurns(body,node=>current()&&node.closest('.image-open'),turn,
      dir=>api.termMap.get(adjacent(dir)?.dataset.sibling));
    detail.addEventListener('keydown',e=>{
      if(!current()||e.altKey||e.ctrlKey||e.metaKey||e.target.closest('input,textarea,select,[contenteditable]'))return;
      if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
        e.preventDefault();turn(e.key==='ArrowLeft'?-1:1);
      }
    });
    $('#image-viewer').addEventListener('close',()=>{
      if(!detail.open||!current())return;
      const id=$('#image-viewer .viewer-info')?.dataset.detail;
      if(id&&id!==current().dataset.sibling)body.querySelector('[data-sibling="'+id+'"]')?.click();
    });
  }

  function ready(){
    connectViewer();connectDetail();
    placeSearch();placeLift();
    api.touchWorkspace.addEventListener('change',()=>{
      placeSearch();placeLift();chooseColumns();
      requestAnimationFrame(placeSearch);
    });
    // Preserve the touch history and the original settings/drawer controls.
    new MutationObserver(()=>{
      if(root.dataset.mobilePage&&root.dataset.mobilePage!=='gallery'){
        hideExamples();if(reel)back();
      }
    }).observe(root,{attributes:true,attributeFilter:['data-mobile-page']});
    syncSkin();nav();study();
    // The shell is hidden until ready() returns. Measure the restored
    // tile only after the gallery has a real height, before opening a lens.
    queueMicrotask(()=>{
      chooseColumns();placeLift();
      if(session?.home&&session.lens==='skim'&&session.pos.at){
        opening=session;
        for(const event of ['pointerdown','keydown','wheel','touchstart'])
          window.addEventListener(event,()=>{opening=null},{once:true,capture:true,passive:true});
        scrollToFocus();
      }
      const params=new URL(location.href).searchParams;
      const q=params.get('q');
      if(q&&q.length<=128){
        input.value=q;
        api.changeQuery(q.trim());
      }
      const mode=params.get('view');
      if(['compare','read','play'].includes(mode)&&session)go(mode);
    });
  }
  function targets(rows){
    if(state().viewMode!=='compare')return rows;
    return [...rows,...(session?.duo?.pair||[])];
  }
  function miss(query){
    const tryAgain=mobile()||!shelf()?`<div class="try-again">${queryList()}</div>`:'';
    return `<section class="empty search-miss"><b>没找到「${api.esc(query)}」</b>
      <p>试着只说一个看得见的特点，比如光落在哪儿、哪里清楚，或画面里有什么。</p>
      ${tryAgain}<button id="empty-clear">清除查找</button></section>`;
  }
  function setChosen(ids){
    stop();reel=null;pair.reset();
    pair.prefer(ids);
  }
  return {ready,collection,searching,render,leaveHome,bookmark,restore,locate,switching,study,outputChanged,targets,setChosen,miss};
}
