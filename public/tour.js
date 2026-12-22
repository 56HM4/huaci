// The tour points at the user's actual controls. It never changes a filter,
// inserts demonstration items, or switches the current gallery to a preset.
function tourSteps(){
 const root=document.documentElement,touch=root.classList.contains('mobile-ui');
 const comparing=root.classList.contains('m-comparing'),picking=root.classList.contains('m-picking');
 const first=comparing?
  ['.m-pick','先回图库找图','点「返回图库」后，搜“背景虚化”，或在「图鉴」里按图找词。挑过的图会保留。']:
  ['#term-search','从一个画面开始','可以说“人物边缘发亮”。结果多时，可以在结果上方只看一类。不知道名字？打开「图鉴」，按图找词。'];
 const under=touch?'点图片看大图，点词名读详情。点图卡上的 ＋ 加入，点 ✓ 取消。':'点图片放大，点词名看解释。想用这个词就点「加入」，只想取一段原文就进详情复制。';
 const pick=touch?(comparing?'点下方小图换一幅，也可以两图同步放大。清空对比不会改提示词。':picking?'点两张图，再点「开始对比」。要恢复点图放大，先点「退出挑图」。':'点「挑图对比」，点两张图，再点「开始对比」。挑图不会把词写进提示词。'):'点「比较」先看一对，也可以在图卡上勾选要对比的图。如果用的是同一幅底图，还能拖动分界线看差别。';
 const drawer=document.querySelector('main').classList.contains('narrow-panes');
 const last=touch?(picking?'退出挑图后，在「已选」里换语言、改格式或整理词条。回到图库也能直接复制提示词。':'点「已选」看提示词、换语言。要删词或回到原图，点「整理」。只想复制时，在图库就能完成。'):
  drawer?'点「已选」看输出、换语言。点词名回看，点 ↗ 定位原图，再点「返回原处」。':'选中文或英文，复制就能用。点已选的词名回看，点 ↗ 定位原图。备忘录不会被复制。';
 return [first,
  ['#compare [data-detail],#compare [data-card]','看图和用词是两件事',picking?'当前在挑图。平时点图看大图，点词名读解释，点 ＋ 才会加入提示词。':under],
  [comparing?'[data-lens=compare],.m-pick':'.m-pick,#compare [data-view],[data-mode="compare"]','把两张图放在一起看',pick],
  [picking?'.m-pick':'#output,#toggle-pool','拿走你选的表达',last]
 ];
}
function visibleRect(selector){
 const grid=document.querySelector('#compare'),clip=grid.getBoundingClientRect();
 for(const part of selector.split(',')){
  for(const element of document.querySelectorAll(part)){
   const r=element.getBoundingClientRect(),card=grid.contains(element);
   const x=Math.max(4,card?clip.left:0,r.left-4),y=Math.max(4,card?clip.top:0,r.top-4);
   const w=Math.min(innerWidth-4,card?clip.right:innerWidth,r.right+4)-x;
   const h=Math.min(innerHeight-4,card?clip.bottom:innerHeight,r.bottom+4)-y;
   if(w>24&&h>18&&h>=r.height*.6&&w>=r.width*.6)return {x,y,w,h};
  }
 }
}
export function installTour(){
 const d=document.querySelector('#help-dialog'),trigger=document.querySelector('#help');
 const el=s=>d.querySelector(s),ring=el('.tour-ring'),box=el('.tour-note');
 let i=0;
 function paint(){
  if(!d.open)return;
  const steps=tourSteps(),[selectors,title,text]=steps[i];
  el('.tour-count').textContent=(i+1)+' / '+steps.length;
  el('h2').textContent=title;el('.tour-desc').textContent=text;
  el('[data-back]').disabled=!i;el('[data-next]').textContent=i===steps.length-1?'完成':'下一步 →';
  const area=visibleRect(selectors),bw=box.offsetWidth,bh=box.offsetHeight;
  let left=(innerWidth-bw)/2,top=(innerHeight-bh)/2;
  ring.hidden=true;
  if(area){
   const {x,y,w,h}=area,at=x+(w-bw)/2,mid=y+(h-bh)/2;
   const place=[[at,y+h+14],[at,y-bh-14],[x+w+14,mid],[x-bw-14,mid]]
    .map(([a,b])=>[Math.max(12,Math.min(innerWidth-bw-12,a)),Math.max(12,Math.min(innerHeight-bh-12,b))])
    .find(([a,b])=>a+bw<=x-8||a>=x+w+8||b+bh<=y-8||b>=y+h+8);
   if(place){
    [left,top]=place;ring.hidden=false;
    Object.assign(ring.style,{left:x+'px',top:y+'px',width:w+'px',height:h+'px'});
   }
  }
  Object.assign(box.style,{left:left+'px',top:top+'px'});box.scrollTop=0;
 }
 trigger.onclick=()=>{i=0;d.showModal();paint();el('[data-next]').focus()};
 el('[data-back]').onclick=()=>{i--;paint()};
 el('[data-next]').onclick=()=>{if(i===tourSteps().length-1)d.close();else{i++;paint()}};
 el('[data-end]').onclick=()=>d.close();
 d.onclick=e=>{if(e.target===d)d.close()};
 window.addEventListener('resize',paint);
 d.addEventListener('close',()=>{
  const destination=trigger.getClientRects().length?trigger:document.querySelector('[data-tab="settings"]');
  destination?.focus({preventScroll:true});
 });
}