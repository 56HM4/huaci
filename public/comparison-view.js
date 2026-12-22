import {illustratedPairs} from './lookups.js';
import {byTemplate,termToTemplate} from './comparison-reference.js';
import {browsingTitle,browseGroups,groupFor} from './browse-model.js';

export function wipeSets(list){return comparisonSets(list.filter(t=>t&&!t.hidden&&t.imageStatus==='reviewed'&&termToTemplate[t.id])).filter(s=>s.terms.length>=2);}
export function wipeMenu(sets){return sets.length<2?'':'<select data-wipe-set aria-label="选择可叠放的同场景组">'+sets.map((s,i)=>'<option value="'+i+'">'+esc(s.ref.label)+' · '+s.terms.length+' 项</option>').join('')+'</select>';}
export function nearHint(list){const ids=new Set(list.map(t=>t.id)),rules=[
 [['medium-3','medium-4','medium-11'],'看同一片花瓣：水粉的叠色偏哑光，油画留有厚笔拖痕，丙烯这张用清楚的色块切边。'],
 [['lex-n035','lex-n037'],'发尾落在肩膀哪里，说的是长度；一束头发直不直，说的是曲度。两词可以并用。'],
 [['lex-n104','lex-n120'],'直筒看膝盖到裤脚的宽度；长裤看裤脚和鞋面的距离。两词可以并用。'],
 [['style-014','style-015'],'先看脸和衣褶的暗面，再看轮廓边缘：漫画网点、错版色边与手绘切面是两种不同做法。']
 ];return rules.filter(([group])=>group.filter(id=>ids.has(id)).length>=2).map(([,note])=>note).join(' ');}
// Both images share one bounded viewport; the wipe clips without stretching either image.
export function installWipeComparison(termMap){
 const trigger=document.createElement('button');trigger.id='wipe-compare';trigger.textContent='拖线对比';trigger.hidden=true;document.querySelector('.compare-actions').prepend(trigger);
 const dialog=document.createElement('dialog');dialog.id='wipe-dialog';dialog.setAttribute('aria-labelledby','wipe-title');
 dialog.innerHTML='<div class="image-heading"><h2 id="wipe-title">拖线对比</h2><button data-wipe-close aria-label="关闭拖线对比">×</button></div><div class="wipe-workspace"><aside class="wipe-library" aria-label="选择对比图片"><h3>选择对比图片</h3><div class="wipe-thumbnails"></div></aside><section class="wipe-main"><div class="wipe-toolbar"><div class="wipe-zoom" role="group" aria-label="相对适应窗口的放大倍数"><button data-wipe-zoom="1">适应窗口</button><button data-wipe-zoom="2">2 倍</button><button data-wipe-zoom="4">4 倍</button></div><button data-wipe-swap>交换左右</button></div><div class="wipe-names" aria-live="polite"><span data-wipe-left-name></span><span data-wipe-right-name></span></div><div class="wipe-canvas"><div class="wipe-stage" tabindex="0" aria-label="对比画面，左右方向键移动分界线，放大后拖动或用方向键平移"><svg data-wipe-bottom role="img"></svg><svg data-wipe-top role="img"></svg><span class="wipe-divider" aria-hidden="true"></span></div><input class="wipe-range" type="range" min="0" max="100" step="1" value="50" aria-label="左右分界线" aria-describedby="wipe-instruction"></div><p id="wipe-instruction" class="wipe-instruction">点画面或拖动分界线 · 放大后可平移</p><p class="wipe-hint"></p></section></div>';
 const practiceNext=document.createElement('button');practiceNext.type='button';practiceNext.className='study-next';practiceNext.textContent='去图库选词 →';practiceNext.hidden=true;dialog.querySelector('.wipe-main').append(practiceNext);
 const lesson=document.createElement('select');
 lesson.className='study-topic';lesson.setAttribute('aria-label','切换读图练习');
 for(const [i,pair] of illustratedPairs.entries())lesson.add(new Option((i+1)+' / '+illustratedPairs.length+'　'+pair.key,pair.key));
 lesson.hidden=true;dialog.querySelector('[data-wipe-close]').before(lesson);
 lesson.onchange=()=>{
  const pair=illustratedPairs[lesson.selectedIndex];
  const list=pair.ids.map(id=>termMap.get(id));
  choices=wipeSets(list);openWipe(list,pair.ids);lesson.focus({preventScroll:true});
 };
 practiceNext.onclick=()=>{dialog.close();const input=document.querySelector('#term-search');input.value=lesson.value;input.dispatchEvent(new Event('input',{bubbles:true}));requestAnimationFrame(()=>{if(!matchMedia('(pointer:coarse)').matches)input.focus({preventScroll:true})});};
 document.body.append(dialog);let available=[],choices=[],items=[],origin,leftId,rightId,zoom=1,x=0,y=0;
 const work=dialog.querySelector('.wipe-workspace'),title=dialog.querySelector('h2'),picker=document.createElement('section');
 picker.innerHTML='<p data-reason></p><p><label>同场景组 <select data-wipe-set></select></label></p><p><label>左图 <select data-pick-left></select></label></p><p><label>右图 <select data-pick-right></select></label></p><div class="dialog-actions"><button class="primary" data-pick-start>开始拖线对比</button></div>';
 picker.hidden=true;work.before(picker);const groupChoice=picker.querySelector('[data-wipe-set]'),leftChoice=picker.querySelector('[data-pick-left]'),rightChoice=picker.querySelector('[data-pick-right]'),start=picker.querySelector('[data-pick-start]');
 const reselect=document.createElement('button');reselect.textContent='重选对比图';dialog.querySelector('.wipe-toolbar').append(reselect);
 function pairs(prefill){
  const set=choices.find(s=>s.key===groupChoice.value),terms=set?.terms||[];
  for(const [select,i] of [[leftChoice,0],[rightChoice,1]]){select.replaceChildren(new Option('选择图片',''),...terms.map(t=>new Option(browsingTitle(t),t.id)));select.value=prefill?.[i]||(terms.length===2?terms[i].id:'');select.disabled=!set;}
  valid();
 }
 function valid(){start.disabled=!leftChoice.value||!rightChoice.value||leftChoice.value===rightChoice.value;for(const o of rightChoice.options)o.disabled=!!o.value&&o.value===leftChoice.value;}
 groupChoice.onchange=()=>pairs();leftChoice.onchange=()=>{if(leftChoice.value===rightChoice.value)rightChoice.value='';valid();};rightChoice.onchange=valid;
 function choose(reason,set,pair){
  title.textContent='选择拖线对比图';dialog.style.width='min(460px,94vw)';work.style.display='none';picker.hidden=false;picker.querySelector('[data-reason]').textContent=reason;
  groupChoice.replaceChildren(new Option('选择同场景组',''),...choices.map(s=>new Option(s.terms.slice(0,2).map(browsingTitle).join('、')+(s.terms.length>2?' 等 '+s.terms.length+' 张':''),s.key)));
  groupChoice.value=set?.key||(choices.length===1?choices[0].key:'');groupChoice.closest('p').hidden=choices.length<2;pairs(pair);
  if(!dialog.open)dialog.showModal();(choices.length>1?groupChoice:leftChoice).focus();
 }
 reselect.onclick=()=>choose('选择同一场景的两张图。',choices.find(s=>s.terms.some(t=>t.id===(leftId==='__base'?rightId:leftId))),[leftId,rightId]);
 start.onclick=()=>{const set=choices.find(s=>s.key===groupChoice.value);if(set&&!start.disabled)openWipe(set.terms,[leftChoice.value,rightChoice.value]);};
 const stage=dialog.querySelector('.wipe-stage'),range=dialog.querySelector('.wipe-range'),rail=dialog.querySelector('.wipe-thumbnails'),divider=dialog.querySelector('.wipe-divider');
 function position(value){range.value=Math.round(Math.max(0,Math.min(value,100)));stage.style.setProperty('--split',range.value+'%');range.setAttribute('aria-valuetext','左图 '+Math.round(range.value)+'%，右图 '+Math.round(100-range.value)+'%');}
 range.oninput=()=>position(range.value);
 function viewport(){x=Math.max(0,Math.min(1000-1000/zoom,x));y=Math.max(0,Math.min(750-750/zoom,y));for(const svg of stage.querySelectorAll('svg'))svg.setAttribute('viewBox',[x,y,1000/zoom,750/zoom].join(' '));stage.dataset.zoom=zoom;for(const b of dialog.querySelectorAll('[data-wipe-zoom]'))b.setAttribute('aria-pressed',String(Number(b.dataset.wipeZoom)===zoom));}
 function setZoom(value,px=.5,py=.5){const next=Math.max(1,Math.min(4,value));x+=px*(1000/zoom-1000/next);y+=py*(750/zoom-750/next);zoom=next;viewport();}
 function draw(){
  const a=items.find(t=>t.id===leftId),b=items.find(t=>t.id===rightId);
  for(const [target,item]of [['[data-wipe-top]',a],['[data-wipe-bottom]',b]]){const svg=stage.querySelector(target);svg.setAttribute('aria-label',item.label);svg.innerHTML='<image href="'+esc(item.image)+'" width="1000" height="750" preserveAspectRatio="xMidYMid meet"/>';}
  const match=illustratedPairs.find(p=>p.ids.includes(a.id)&&p.ids.includes(b.id));
  const tip=t=>!lesson.hidden&&match?' · '+match.tips[match.ids.indexOf(t.id)]:'';dialog.querySelector('[data-wipe-left-name]').textContent='左图 · '+a.label+tip(a);dialog.querySelector('[data-wipe-right-name]').textContent='右图 · '+b.label+tip(b);
  dialog.querySelector('.wipe-hint').textContent=match?.note||(a.template&&a.template===b.template?'':'两张图的场景不同，位置变化不一定由这个词造成。');
  for(const button of rail.querySelectorAll('[data-wipe-side]')){const selected=button.dataset.wipeId===(button.dataset.wipeSide==='left'?leftId:rightId);button.setAttribute('aria-pressed',String(selected));button.textContent=selected?(button.dataset.wipeSide==='left'?'✓ 左图':'✓ 右图'):(button.dataset.wipeSide==='left'?'设为左图':'设为右图');}
  viewport();
 }
 rail.onclick=e=>{const b=e.target.closest('[data-wipe-side]');if(!b)return;const id=b.dataset.wipeId;if(b.dataset.wipeSide==='left'){if(id===rightId)rightId=leftId;leftId=id;}else{if(id===leftId)leftId=rightId;rightId=id;}draw();};
 dialog.querySelector('.wipe-zoom').onclick=e=>{const b=e.target.closest('[data-wipe-zoom]');if(b)setZoom(Number(b.dataset.wipeZoom));};
 dialog.querySelector('[data-wipe-swap]').onclick=()=>{[leftId,rightId]=[rightId,leftId];draw();};
 // Dragging the line and panning are separate hit targets. No handle obscures the subject.
 let gesture=null;
 stage.onpointerdown=e=>{if(e.button!==0)return;const split=e.target===divider||zoom===1;
 if(split&&zoom===1){const r=stage.getBoundingClientRect();position(100*(e.clientX-r.left)/r.width)}
 e.preventDefault();stage.focus({preventScroll:true});stage.setPointerCapture(e.pointerId);gesture={split,id:e.pointerId,cx:e.clientX,cy:e.clientY,x,y};stage.classList.add('dragging');};
 stage.onpointermove=e=>{if(!gesture||e.pointerId!==gesture.id)return;const r=stage.getBoundingClientRect();if(gesture.split)position(Math.max(0,Math.min(100,100*(e.clientX-r.left)/r.width)));else{x=gesture.x-(e.clientX-gesture.cx)*1000/(r.width*zoom);y=gesture.y-(e.clientY-gesture.cy)*750/(r.height*zoom);viewport();}};
 const end=()=>{gesture=null;stage.classList.remove('dragging');};stage.onpointerup=stage.onpointercancel=stage.onlostpointercapture=end;
 stage.addEventListener('wheel',e=>{e.preventDefault();const r=stage.getBoundingClientRect();setZoom(zoom*(e.deltaY<0?2:.5),(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height);},{passive:false});
 stage.onkeydown=e=>{
  if(zoom===1&&['Home','End','ArrowLeft','ArrowRight'].includes(e.key)){
   e.preventDefault();const by=e.shiftKey?10:2;
   position(e.key==='Home'?0:e.key==='End'?100:Number(range.value)+(e.key==='ArrowLeft'?-by:by));return;
  }
  const step=40/zoom;if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();x+=e.key==='ArrowLeft'?-step:e.key==='ArrowRight'?step:0;y+=e.key==='ArrowUp'?-step:e.key==='ArrowDown'?step:0;viewport();}else if(e.key==='+'||e.key==='='){e.preventDefault();setZoom(zoom*2);}else if(e.key==='-'){e.preventDefault();setZoom(zoom/2);}else if(e.key==='0'){e.preventDefault();setZoom(1);}};
 dialog.querySelector('[data-wipe-close]').onclick=()=>dialog.close();dialog.addEventListener('close',()=>{end();origin?.isConnected&&origin.focus({preventScroll:true});});
 function openWipe(list,pair){if(!canWipeCompare(list))return;picker.hidden=true;work.style.removeProperty('display');dialog.style.removeProperty('width');title.textContent=lesson.hidden?'拖线对比':'读图练习';reselect.hidden=choices.length<2;items=list.map(t=>({id:t.id,label:browsingTitle(t),image:t.imageFull,thumb:t.image,template:termToTemplate[t.id]}));const key=items[0].template,ref=byTemplate[key];if(ref?.image)items.push({id:'__base',label:'内容基准',image:ref.image,thumb:ref.image,template:key});[leftId,rightId]=pair;zoom=1;x=0;y=0;
  rail.innerHTML=items.map(t=>'<article class="wipe-choice"><img src="'+esc(t.thumb||t.image)+'" alt="" loading="lazy"><strong>'+esc(t.label)+'</strong><div>'+['left','right'].map(side=>'<button data-wipe-side="'+side+'" data-wipe-id="'+esc(t.id)+'" aria-label="'+esc(t.label)+'，设为'+(side==='left'?'左图':'右图')+'"></button>').join('')+'</div></article>').join('');draw();position(50);if(!dialog.open)dialog.showModal();rail.scrollTop=0;dialog.querySelector('[data-wipe-close]').focus();};
 function launch(sets,pair,source,setHint){
  if(!sets.length)return;origin=source;choices=sets;const practice=!!source.closest('[data-example-entry],#study-again');dialog.classList.toggle('rabbit-practice',practice);practiceNext.hidden=lesson.hidden=!practice;lesson.selectedIndex=0;
  const set=pair.length===2&&sets.find(s=>pair.every(id=>s.terms.some(t=>t.id===id)));
  if(set)openWipe(set.terms,pair);else choose(pair.length===2?'这两张图的场景不同，不能叠放。请另选同一场景的图片。':'请选择要叠放的两张同场景图片。',setHint);
 }
 trigger.onclick=()=>{const pane=document.querySelector('#compare'),v=pane.getBoundingClientRect();
  // Count images, not whole cards: text from the preceding row or a sliver of the next is not an image the reader is comparing.
  const pair=[...pane.querySelectorAll('[data-card]')].filter(c=>{const r=c.querySelector('.card-media')?.getBoundingClientRect();return r&&r.width>0&&r.height>0&&Math.min(r.right,v.right)-Math.max(r.left,v.left)>r.width/2&&Math.min(r.bottom,v.bottom)-Math.max(r.top,v.top)>Math.min(r.height,v.height)/2;}).map(c=>c.dataset.card);
  launch(available,pair,trigger);};
 document.addEventListener('click',e=>{const b=e.target.closest('[data-tray-wipe]');if(!b)return;const ids=b.dataset.trayWipe.split(','),sets=wipeSets(ids.map(id=>termMap.get(id))),legacy=b.parentElement.querySelector('[data-wipe-set]');launch(sets,ids,b,legacy?sets[Number(legacy.value)]:null);});
 return list=>{available=wipeSets(list);trigger.hidden=list.length<2;trigger.disabled=!available.length;trigger.textContent=available.length?'拖线对比':'仅可并排对比';trigger.title=available.length?'':'所选图片中没有两张可叠放的同场景示例';};
}
export function canWipeCompare(list){return list.length>=2&&!!termToTemplate[list[0]?.id]&&list.every(t=>t?.imageStatus==='reviewed'&&t.imageFull&&termToTemplate[t.id]===termToTemplate[list[0].id]);}
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// Normalized subject regions, not pixel registration or synchronized pan/zoom.
export function comparisonSets(list,references=byTemplate,bindings=termToTemplate){
 const sets=new Map();
 for(const t of list){const key=bindings[t.id],ref=references[key];if(!ref)continue;if(!sets.has(key))sets.set(key,{key,ref,terms:[]});sets.get(key).terms.push(t);}
 return [...sets.values()];
}
export function comparisonRegions(ref,list){return (ref.detailRegions||(ref.detailRegion?[ref.detailRegion]:[])).filter(r=>!r.ids||list.some(t=>r.ids.includes(t.id)));}
const observationNotes={
 angle:'平视／俯拍／仰拍看相机高度；过肩视角把观察者肩膀留在前景；主观视角则从观察者的眼睛位置看出去。',
 setup:'主光 → 主光＋补光 → 主光＋背景光 → 主光＋补光＋轮廓光。这里比较逐灯叠加后的变化，不把补光图误读成只开一盏补光。',
 space:'街区用来比较投影；园林用来比较层次；铅笔用来解释缩短。不同问题不做像素重合对照。',
 imaging:'摄影和照相写实的成品外观可以十分接近；细节用来观察画面，不凭一张图判断真实制作过程。',
 portrait:'伦勃朗光看暗侧脸颊的亮三角；Loop 看短鼻影与颊影之间的间隙；蝴蝶光看鼻子正下方的影子。',
 palette:'比较主色之间的关系，不把阴影、高光和细小过渡色当成新的主色。',
 layout:'物件位置和数量可随布局变化。先看底图是否成立，再用图解辨认关系。'
};
const purposes={anime:'同一人物与书桌，比较线条、五官、上色和材质。',digital:'同一坐姿狐狸，比较形体简化、边缘和上色。',media:'同一花枝，比较颜料、纸面和笔触。',traditional:'同一庭园与花枝，比较线条、设色和空间处理。',movement:'同一花园，比较造型、配色和绘画语言。',marks:'同一花枝，比较线条组织与颜料痕迹。',print:'同一小鸟，比较墨点、刀痕、纸面与叠层。',craft:'同一坐姿狐狸，比较立体造型和材料质感。',imaging:'同一人物与书桌，比较成像和电影观感。',size:'看主体在画面里占多少，以及留下多少环境。',angle:'看相机从什么位置观察同一座兔雕像。',lens:'看取景范围和镜头留下的视觉效果。',focus:'同一组静物，比较哪里清楚、哪里模糊。',layout:'同一套花瓶、花枝、苹果与布，比较摆放关系。',space:'分别比较景物层次、投影方式和物体缩短。',direction:'同一陶花，比较光从哪里照来。',quality:'同一陶花，比较影边、明暗面积和空气中的光。',setup:'同一雕像，比较不同灯光的作用。',portrait:'同一头像，比较鼻影和脸颊明暗。',palette:'同一静物，比较主要颜色的搭配。',tone:'同一静物，比较冷暖、浓淡、明暗与反差。',pose:'同一角色，比较动作与姿态。',facing:'同一角色，比较身体朝向。',expression:'同一张脸，比较眉眼与嘴角的变化。',body:'同一服装与门框，比较体型与身高。',clothes:'同一角色，比较服装的松量、层次与垂褶。',surface:'同一叶形，比较反射、纹理和透光。'};
export function installComparisonView(termMap){
 const syncWipe=installWipeComparison(termMap);
 const button=document.createElement('button');button.id='reference-view';button.textContent='同场景对照';button.hidden=true;
 document.querySelector('.compare-actions').prepend(button);
 const d=document.createElement('dialog');d.id='reference-dialog';d.setAttribute('aria-labelledby','reference-title');
 d.innerHTML='<div class="image-heading"><h2 id="reference-title"></h2><button data-reference-close aria-label="关闭同场景对照">×</button></div><p class="reference-purpose"></p><div class="reference-controls"><label><input type="checkbox" data-show-base checked> 显示基准</label><button data-reference-mode="whole" aria-pressed="true">完整画面</button><button data-reference-mode="detail" aria-pressed="false">看局部</button><span class="reference-paging"><button data-reference-page="-1" aria-label="向左看上一张">←</button><button data-reference-page="1" aria-label="向右看下一张">→</button></span></div><p class="reference-hint"></p><div class="reference-scroll" tabindex="0" aria-label="左右滚动比较图片"><div class="reference-grid"></div></div>';
 const branchLabel=document.createElement('label');branchLabel.className='reference-branch';branchLabel.hidden=true;branchLabel.append('对照组 ');
 const branchSelect=document.createElement('select');branchSelect.setAttribute('aria-label','选择同场景对照组');branchLabel.append(branchSelect);d.querySelector('.reference-controls').prepend(branchLabel);
 const regionLabel=document.createElement('label');regionLabel.hidden=true;regionLabel.append('观察部位 ');const regionSelect=document.createElement('select');regionSelect.setAttribute('aria-label','选择观察部位');regionLabel.append(regionSelect);d.querySelector('.reference-controls').insertBefore(regionLabel,d.querySelector('.reference-paging'));
 document.body.append(d);let visible=[],active=[],group=null,origin,mode='whole',sets=[],selectedSet=null,regionName='';
 const strip=d.querySelector('.reference-scroll'),pager=d.querySelector('.reference-paging');
 function updatePaging(){const limit=strip.scrollWidth-strip.clientWidth;pager.hidden=limit<=1;pager.firstElementChild.disabled=strip.scrollLeft<=1;pager.lastElementChild.disabled=strip.scrollLeft>=limit-1;}
 function turn(step){const card=strip.querySelector('figure');if(!card)return;strip.scrollLeft+=step*(card.getBoundingClientRect().width+parseFloat(getComputedStyle(card.parentElement).columnGap));updatePaging();}
 strip.addEventListener('wheel',e=>{
  // A trackpad's horizontal axis and modified browser gestures remain native.
  if(e.ctrlKey||e.metaKey||e.shiftKey||!e.deltaY||Math.abs(e.deltaX)>=Math.abs(e.deltaY))return;
  const limit=strip.scrollWidth-strip.clientWidth,at=strip.scrollLeft;
  if(limit<=1||(e.deltaY>0?at>=limit-1:at<=0))return;
  e.preventDefault();const unit=e.deltaMode===1?parseFloat(getComputedStyle(strip).fontSize):e.deltaMode===2?strip.clientWidth:1;strip.scrollLeft=at+unit*e.deltaY;
 },{passive:false});
 strip.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();if(e.key==='Home'||e.key==='End')strip.scrollLeft=e.key==='Home'?0:strip.scrollWidth;else turn(e.key==='ArrowLeft'?-1:1);updatePaging();});
 strip.addEventListener('scroll',updatePaging,{passive:true});new ResizeObserver(updatePaging).observe(strip);
 branchSelect.onchange=()=>{selectedSet=sets.find(s=>s.key===branchSelect.value);active=selectedSet.terms;mode='whole';regionName='';render();d.querySelector('.reference-scroll').scrollLeft=0;};
 regionSelect.onchange=()=>{regionName=regionSelect.value;render();};
 const close=()=>d.close();d.querySelector('[data-reference-close]').onclick=close;
 d.addEventListener('close',()=>origin?.isConnected&&origin.focus({preventScroll:true}));
 d.addEventListener('click',e=>{if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close();}const b=e.target.closest('[data-reference-mode]');if(b){mode=b.dataset.referenceMode;render();}const page=e.target.closest('[data-reference-page]');if(page)turn(Number(page.dataset.referencePage));});
 d.querySelector('[data-show-base]').onchange=render;
 function render(){
  const ref=selectedSet.ref,regions=comparisonRegions(ref,active),region=regions.find(r=>r.label===regionName)||regions[0];regionName=region?.label||'';
  const canDetail=!!region;
  if(!canDetail)mode='whole';
  regionLabel.hidden=mode!=='detail'||regions.length<2;regionSelect.replaceChildren(...regions.map(r=>{const o=document.createElement('option');o.value=r.label;o.textContent=r.label;o.selected=r.label===regionName;return o;}));
  d.querySelector('[data-reference-mode="detail"]').hidden=!canDetail;
  for(const b of d.querySelectorAll('[data-reference-mode]'))b.setAttribute('aria-pressed',String(b.dataset.referenceMode===mode));
  d.querySelector('.reference-purpose').textContent=sets.length>1?ref.label+'；'+ref.variable:(purposes[ref.group]||ref.label+'；'+ref.variable);
  d.querySelector('.reference-hint').textContent=(sets.length>1?'此分类含不同参考场景，分组对照，不作跨场景局部联动。 ':'')+(mode==='detail'?'局部：'+region.label+'。 '+(group.hub==='art'?'按同一部位取景，比较色块、笔触和边缘。 ':''):'' )+(observationNotes[ref.group]||'');
  const baseToggle=d.querySelector('[data-show-base]');baseToggle.closest('label').hidden=!ref.image;baseToggle.disabled=!ref.image||mode==='detail'&&!!region?.ids;
  const detailTerms=mode==='detail'&&region.ids?active.filter(t=>region.ids.includes(t.id)):active;
  if(detailTerms.length<active.length)d.querySelector('.reference-hint').textContent+=' 此局部比较 '+detailTerms.length+' 项相关内容；完整画面仍显示全部。';
  const items=[...(baseToggle.checked&&!baseToggle.disabled?[{label:'内容基准 · '+(group.hub==='art'?'写实原图':'场景参考'),image:ref.image,base:true}]:[]),...detailTerms.map(t=>({label:browsingTitle(t),image:t.imageFull,colors:t.previewPalette}))];
  const box=mode==='detail'?region.box:[0,0,1,1];
  d.querySelector('.reference-grid').innerHTML=items.map(t=>'<figure><div class="reference-picture"><svg viewBox="'+[box[0]*1000,box[1]*750,box[2]*1000,box[3]*750].join(' ')+'" role="img" aria-label="'+esc(t.label)+(mode==='detail'?'局部':'')+'"><image href="'+esc(t.image)+'" width="1000" height="750" preserveAspectRatio="xMidYMid meet"/></svg></div><figcaption>'+esc(t.label)+(t.colors?'<div class="palette-samples" aria-label="图中取色：背景、花瓣、叶片、花瓶">'+t.colors.map((color,i)=>'<span><i style="background:'+color+'"></i>'+['背景','花瓣','叶片','花瓶'][i]+'</span>').join('')+'</div>':'')+'</figcaption></figure>').join('');if(d.open)updatePaging();
 }
 function open(g,list,source){sets=wipeSets(list);if(!sets.length)return;group=g;selectedSet=sets[0];active=selectedSet.terms;origin=source;mode='whole';regionName='';branchLabel.hidden=sets.length<2;branchSelect.replaceChildren(...sets.map(s=>{const o=document.createElement('option');o.value=s.key;o.textContent=s.key+' · '+s.terms.length+'项';return o;}));d.querySelector('[data-show-base]').checked=true;d.querySelector('h2').textContent=g.name+' · 同场景对照';render();d.showModal();strip.scrollLeft=0;updatePaging();d.querySelector('[data-reference-close]').focus();}
 button.onclick=()=>{const g=groupFor(visible[0]);open(g,visible,button);};
 document.addEventListener('click',e=>{const b=e.target.closest('[data-reference-group]');if(!b)return;const g=browseGroups.find(g=>g.id===b.dataset.referenceGroup);if(g)open(g,g.ids.filter(id=>(!b.dataset.referenceIds||b.dataset.referenceIds.split(',').includes(id))&&(!b.dataset.referenceTemplate||termToTemplate[id]===b.dataset.referenceTemplate)).map(id=>termMap.get(id)),b);});
 return (list,isCompare,searching=false)=>{syncWipe(isCompare?list:[]);visible=list;const g=list.length?groupFor(list[0]):null;button.hidden=(!isCompare&&!searching)||list.length<2||!g||!list.every(t=>groupFor(t)?.id===g.id)||!wipeSets(list).length;};
}
