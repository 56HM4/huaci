// Mobile navigation is presentation state. Terms, comparison and drafts belong to app.js.
import {sceneQuantities} from './atlas.js';
export const touchWorkspace=matchMedia('(max-width:820px), (pointer:coarse) and (max-width:1280px), (pointer:coarse) and (max-width:1440px) and (min-height:960px)');
export function installMobile({requestEntityBack,refreshGallery,hubs,groups,terms,applyFilter,current,switchMode}){
 const $=s=>document.querySelector(s),root=document.documentElement,main=$('main');
 const media=touchWorkspace;
 const el=(tag,cls,t)=>{const n=document.createElement(tag);n.className=cls;if(t)n.textContent=t;return n};
 const icons={compare:'<rect x="2" y="5" width="8" height="14" rx="1.5"/><rect x="14" y="5" width="8" height="14" rx="1.5"/>',gallery:'<rect x="3" y="4" width="18" height="16" rx="3"/><path d="m4 16 5-5 4 4 3-3 5 5"/><circle cx="15.5" cy="8.5" r="1"/>',categories:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',settings:'<path d="M3 6h8m5 0h5M3 17h3m5 0h10"/><circle cx="13.5" cy="6" r="2.6"/><circle cx="8.5" cy="17" r="2.6"/>',copy:'<rect x="8" y="8" width="12" height="13" rx="2"/><path d="M15 5V4H5v12h1"/>'};
 const icon=k=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+icons[k]+'</svg>';
 const titles={gallery:'图库',categories:'分类',settings:'设置'},nav=el('nav','m-nav');nav.setAttribute('aria-label','主导航');
 for(const [k,v] of Object.entries(titles)){const b=el('button','');b.dataset.tab=k;b.innerHTML=icon(k)+'<span>'+v+'</span>';nav.append(b)}
 const toggle=$('#toggle-pool'),pane=el('section','m-page'),pageTitle=el('h1',''),cats=el('div','m-categories'),settings=el('div','m-settings');pane.append(pageTitle,cats,settings);
 const strip=el('div','m-cat-grid'),list=el('div','m-sub-list'),back=el('button','m-back','全部分类');
 back.setAttribute('aria-label','返回全部分类');back.prepend(el('i','m-up-chevron'));pane.insertBefore(back,pageTitle);cats.append(strip,list);
 const block=(title,cls)=>{const section=el('section','m-block '+cls),body=el('div','m-block-body');section.append(el('h2','',title),body);settings.append(section);return body};
 const layout=block('图库排列','layout-block'),layoutButtons=el('div','m-switch');layout.append(layoutButtons);
 const samples=groups.find(g=>g.hub==='art').ids.map(id=>terms.get(id)).filter(t=>t?.imageStatus==='reviewed').slice(0,2);
 for(const [k,v] of [['tiles','双列图册'],['large','单列细读']]){const b=el('button','');b.dataset.density=k;
  const sample=el('span','layout-sample');sample.setAttribute('aria-hidden','true');for(const t of samples.slice(0,k==='tiles'?2:1)){const i=el('img','');i.alt='';i.src=t.image;sample.append(i)}b.append(sample,el('span','choice-label',v));layoutButtons.append(b)}
 const appearance=block('外观','appearance-block'),drafts=block('草稿与备份','drafts-block'),help=block('帮助','help-block');
 const action=el('button','m-action primary');action.id='mobile-action';
 const pick=el('button','m-pick','挑图对比'),context=el('button','m-context'),target=el('div','m-target');
 const pool=$('#pool-pane'),manage=el('button','m-manage','整理'),opts=el('details','m-output-options'),optsTitle=el('summary','','语言与输出格式');
 opts.append(optsTitle);manage.setAttribute('aria-expanded','false');
 function setManage(on){pool.classList.toggle('m-managing',on);manage.textContent=on?'完成':'整理';manage.setAttribute('aria-expanded',String(on));if(!on)pool.querySelector('[data-clear-pool]')?.click()}
 manage.onclick=()=>setManage(!pool.classList.contains('m-managing'));
 const modes=el('div','m-compare-modes'),compareTitle=el('h2','m-compare-title');modes.setAttribute('role','group');modes.setAttribute('aria-label','已挑图片排列');
 for(const [key,title] of [['rail','横列'],['grid','双栏']]){const b=el('button','',title);b.dataset.compareLayout=key;b.setAttribute('aria-pressed',String(key==='rail'));modes.append(b)}
 modes.onclick=e=>{const k=e.target.closest('[data-compare-layout]')?.dataset.compareLayout;if(!k)return;root.classList.toggle('m-compare-grid',k==='grid');for(const b of modes.children)b.setAttribute('aria-pressed',String(k===b.dataset.compareLayout));$('#compare').scrollTo(0,0);railState()};
 const railNav=el('div','m-rail-nav'),prev=el('button','','‹'),next=el('button','','›'),range=el('span','');prev.setAttribute('aria-label','上一组图片');next.setAttribute('aria-label','下一组图片');railNav.append(prev,range,next);
 const sc=$('#compare'),shortView=matchMedia('(orientation:landscape) and (max-height:550px)');
 function placePager(){
  if(!active)return;
  if(shortView.matches)$('.compare-actions').insertBefore(railNav,modes);
  else sc.after(railNav);
 }
 shortView.addEventListener('change',placePager);
 function railState(){if(!active||page!=='gallery'||!root.classList.contains('m-comparing')||root.classList.contains('m-compare-grid')){railNav.hidden=true;return}const cards=sc.querySelectorAll('.m-plate');railNav.hidden=cards.length<=2;if(railNav.hidden)return;
  const stride=cards[1].offsetLeft-cards[0].offsetLeft,at=Math.max(0,Math.min(cards.length-2,Math.round(sc.scrollLeft/stride)||0));range.textContent=(at+1)+'–'+(at+2)+' / '+cards.length;prev.disabled=sc.scrollLeft<=1;next.disabled=sc.scrollLeft+sc.clientWidth>=sc.scrollWidth-1;}
 for(const [btn,sign] of [[prev,-1],[next,1]])btn.onclick=()=>{const c=sc.querySelectorAll('.m-plate');if(c.length>1)sc.scrollBy({left:sign*2*(c[1].offsetLeft-c[0].offsetLeft),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})};
 // Track a visible term, rather than pixel scrollTop: rows can have a different number of cards after rotation.
 let readingAnchor=null,readingWidth=0;
 function rememberTerm(){
  if(!active||page!=='gallery'||drawer()||dialogs().length||sc.clientWidth!==readingWidth)return;
  if(!sc.scrollTop&&!sc.scrollLeft){readingAnchor=null;return}
  const r=sc.getBoundingClientRect(),x=r.left+Math.min(70,r.width/4);
  for(const gap of [12,54,96]){
   const card=document.elementFromPoint(x,r.top+gap)?.closest('[data-card]');
   if(!card||!sc.contains(card))continue;
   const rect=card.getBoundingClientRect();readingAnchor={card,dy:(rect.top-r.top)/rect.height,dx:(rect.left-r.left)/rect.width};break;
  }
 }
 sc.addEventListener('scroll',()=>{railState();rememberTerm()},{passive:true});
 new ResizeObserver(()=>{
  const w=sc.clientWidth;if(!w)return;
  if(active&&page==='gallery'&&readingWidth&&w!==readingWidth&&readingAnchor&&sc.contains(readingAnchor.card)){
   const r=sc.getBoundingClientRect(),a=readingAnchor,rect=a.card.getBoundingClientRect();
   if(rect.height&&rect.width){sc.scrollTop+=rect.top-r.top-a.dy*rect.height;
    if(root.classList.contains('m-comparing')&&!root.classList.contains('m-compare-grid'))sc.scrollLeft+=rect.left-r.left-a.dx*rect.width}
  }
  readingWidth=w;railState();
 }).observe(sc);
 const bands={anime:'成片风格',movement:'流派、传统与画家',media:'媒介与技法',size:'取景与镜头',layout:'构图与空间'};
 const homes=new Map(),docBody=document.body;
 let active=false,page='gallery',cat=null,picking=false,density='tiles',pageScroll=0;
 const directoryScroll=new Map();let fromDirectory=false;
 const stamp='huaciMobileLayer';let lastDepth=0,closing=false;
 function move(n,dest){const a=document.createComment('desktop position');n.before(a);homes.set(n,a);dest.append(n)}
 function drawer(){return main.classList.contains('pool-open')}
 function dialogs(){return [...document.querySelectorAll('dialog[open]')]}
 function depth(){return (page==='gallery'?(fromDirectory?(cat?3:2):0):1)+(page==='categories'&&cat?1:0)+(drawer()?1:0)+dialogs().length}
 function syncHistory(){if(!active||closing)return;const n=depth(),old=lastDepth;lastDepth=n;
  if(n>old){for(let i=old;i<n;i++)history.pushState({...history.state,[stamp]:i+1},'','')}
  else if(n<old&&history.state?.[stamp]){closing=true;history.go(-Math.min(old-n,history.state[stamp]))}
 }
 function closeLayer(){const ds=dialogs();if(ds.length){const top=ds.findLast(d=>d.matches(':modal:focus-within'))||ds.at(-1);if(top.id==='entity-editor')return requestEntityBack();if(top.requestClose)top.requestClose();else if(top.dispatchEvent(new Event('cancel',{cancelable:true})))top.close()}
  else if(drawer())$('#close-pool').click();else if(page==='gallery'&&fromDirectory)setPage('categories');else if(page==='categories'&&cat)openCategory(null);else setPage('gallery')}
 addEventListener('popstate',()=>{if(!active)return;if(!closing){const want=history.state?.[stamp]||0;closing=true;if(depth()>want&&closeLayer()===false)history.pushState({...history.state,[stamp]:depth()},'','')}closing=false;lastDepth=depth();});
 function setDensity(k,save){density=k==='large'?'large':'tiles';root.dataset.density=density;for(const b of layoutButtons.children)b.setAttribute('aria-pressed',b.dataset.density===density);
  if(save)try{localStorage.setItem('huaci:mobile-density',density)}catch{}}
 layoutButtons.onclick=e=>{const b=e.target.closest('[data-density]');if(b)setDensity(b.dataset.density,true)};
 function categories(){
  const h=hubs.find(h=>h.id===cat);pageTitle.textContent=h?.name||'分类';back.hidden=!h;strip.hidden=!!h;list.hidden=!h;
  if(!h){strip.replaceChildren();for(const hub of hubs){const gs=groups.filter(g=>g.hub===hub.id),t=gs.flatMap(g=>g.ids).map(id=>terms.get(id)).find(t=>t?.imageStatus==='reviewed'),b=el('button','m-cat');if(hub.id==='poses'){const rule=el('div','picture-divider');rule.setAttribute('aria-hidden','true');strip.append(rule)}b.dataset.hub=hub.id;
    if(t){const img=el('img','');img.src=t.image;img.alt='';b.append(img)}
    const n=gs.reduce((sum,g)=>sum+g.ids.length,0),label=n+' 项'+(gs.length>1?' · '+gs.length+' 组':'');
    if(hub.id==='scenes')b.setAttribute('aria-label',hub.name+'，'+sceneQuantities.get('')+'，'+gs.length+' 组');
    b.append(el('strong','',hub.name),el('small','',label),el('i','m-chevron'));strip.append(b)}return;}
  const gs=groups.filter(g=>g.hub===cat);list.replaceChildren();
  for(const [id,name,n] of [['','查看全部'+h.name,gs.reduce((a,g)=>a+g.ids.length,0)],...gs.map(g=>[g.id,g.name,g.ids.length])]){
   if(bands[id])list.append(el('h2','m-sub-band',bands[id]));
   const b=el('button','m-sub',name);b.dataset.sub=id;const c=current();
   if(c.category===cat&&(c.sub||'')===id&&!c.query)b.setAttribute('aria-current','true');
   if(cat==='scenes')b.setAttribute('aria-label',name+'，'+sceneQuantities.get(id));
   b.append(el('span','',cat==='scenes'&&!id?sceneQuantities.get(id):n+' 项'),el('i','m-chevron'));list.append(b);
  }
 }
 function openCategory(id){const old=cat;directoryScroll.set(old,pane.scrollTop);cat=id;categories();pane.scrollTop=directoryScroll.get(cat)||0;(id?back:strip.querySelector('[data-hub="'+old+'"]'))?.focus({preventScroll:true});syncHistory()}
 back.onclick=()=>openCategory(null);
 strip.onclick=e=>{const b=e.target.closest('[data-hub]');if(!b)return;const id=b.dataset.hub;if(groups.filter(g=>g.hub===id).length===1){setPage('gallery',true);applyFilter(id,null);sync()}else openCategory(id)};
 list.onclick=e=>{const b=e.target.closest('[data-sub]');if(!b)return;setPage('gallery',true);applyFilter(cat,b.dataset.sub||null);sync()};
 function setPage(k,fromFilter=false){if(!active)return;
  if(page==='categories')directoryScroll.set(cat,pane.scrollTop);fromDirectory=k==='gallery'&&fromFilter;
  if(page==='gallery'&&k!=='gallery')pageScroll=$('#compare').scrollTop;
  page=k;root.dataset.mobilePage=k;pane.hidden=k==='gallery';main.hidden=k!=='gallery';cats.hidden=k!=='categories';settings.hidden=k!=='settings';pageTitle.textContent=titles[k];
  back.hidden=true;if(k==='categories'){categories();pane.scrollTop=directoryScroll.get(cat)||0}else if(k==='gallery')$('#compare').scrollTop=pageScroll;else pane.scrollTop=0;
  for(const b of nav.children){if(b.dataset.tab===k)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')}
  sync();syncHistory();
 }
 nav.onclick=e=>{const b=e.target.closest('[data-tab]');if(b&&page!==b.dataset.tab)setPage(b.dataset.tab)};
 context.onclick=()=>{const c=current();applyFilter(c.category,null);sync()};
 function syncOutputLabel(){
  optsTitle.textContent='语言与格式 · '+$('#language').selectedOptions[0].textContent+' / '+$('#format').selectedOptions[0].textContent;
 }
 opts.addEventListener('change',syncOutputLabel);
 function sync(){if(!active)return;const c=current(),isCompare=c.viewMode==='compare',num=c.comparisonCount;
  if(isCompare)picking=false;
  syncOutputLabel();
  compareTitle.textContent='已挑对比 · '+num;root.classList.toggle('m-picking',picking&&!isCompare);root.classList.toggle('m-comparing',isCompare);
  pick.innerHTML=isCompare?'‹ 返回图库':picking?'退出挑图':icon('compare')+'挑图对比'+(num?' · '+num:'');pick.setAttribute('aria-pressed',picking||isCompare);
  action.hidden=page!=='gallery'||isCompare||(!picking&&$('#copy').disabled);action.disabled=picking&&num<2;action.innerHTML=picking?(num===0?'请选择两张图':num===1?'再选一张图':icon('compare')+'开始对比 · '+num):icon('copy')+'复制提示词';
  toggle.hidden=page!=='gallery'||picking&&!isCompare;pick.hidden=page!=='gallery';
  context.textContent=c.sub?(groups.find(g=>g.id===c.sub)?.name||'全部')+' ×':'';context.hidden=!c.sub||!!c.query||isCompare;
  pane.setAttribute('aria-label',titles[page]);railState();
 }
 pick.onclick=()=>{if(current().viewMode==='compare'){switchMode('browse');picking=false}else picking=!picking;sync()};
 action.onclick=()=>{if(picking){if(current().comparisonCount<2)return;picking=false;switchMode('compare');sync()}else $('#copy').click()};
 settings.addEventListener('click',e=>{if(e.target.closest('#help,#study-again'))setPage('gallery')},true);
 function change(){if(media.matches===active)return;active=media.matches;root.classList.toggle('mobile-ui',active);
  if(active){pool.querySelector('.panel-heading').append(manage);const box=pool.querySelector('.export');box.querySelector('.output-heading').after(opts);move(box.querySelector('.export-controls'),opts);$('.compare-actions').prepend(compareTitle,modes);placePager();docBody.append(pane,nav,action);$('body>header').append(pick);move(toggle,$('body>header'));$('body>header').append(action);$('.compare-actions').prepend(context);
   move($('.appearance-pop'),appearance);for(const s of ['#new-working-draft','#pending-recovery','#restore-draft','#draft-transfer'])move($(s),drafts);move($('#study-again'),help);move($('#help'),help);
   move($('#people'),target);$('#library-pane').append(target);$('#term-search').setAttribute('enterkeyhint','search');$('#term-search').placeholder='搜词名或画面';
   try{density=localStorage.getItem('huaci:mobile-density')||'tiles'}catch{}setDensity(density);setPage('gallery');
  }else{$('#term-search').placeholder='搜词名、画面或常用说法';main.hidden=false;setManage(false);for(const [n,a] of homes)a.replaceWith(n);homes.clear();for(const n of [pane,nav,action,pick,context,target,manage,opts,modes,compareTitle,railNav])n.remove();root.classList.remove('m-picking','m-comparing','m-has-action');delete root.dataset.mobilePage;delete root.dataset.density;page='gallery';picking=false;lastDepth=0;}refreshGallery();
 }
 sc.addEventListener('click',e=>{const img=e.target.closest('[data-image],[data-magnify]');if(!active||!picking||!img||current().viewMode!=='browse')return;const choice=img.closest('[data-card]')?.querySelector('.compare-choice');if(choice){e.stopPropagation();choice.click()}},true);
 const obs=new MutationObserver(()=>{sync();syncHistory()});for(const s of ['#compare-label','#count'])obs.observe($(s),{childList:true,subtree:true,characterData:true});obs.observe($('#copy'),{attributes:true,attributeFilter:['disabled']});obs.observe(main,{attributes:true,attributeFilter:['class']});
 new MutationObserver(syncHistory).observe(docBody,{subtree:true,attributes:true,attributeFilter:['open']});
 media.addEventListener('change',change);change();return sync;
}
