// Page the presentation, never the lookup. The whole ranked list belongs to one render.
export function searchPages(panel){
 const pageSize=24;
 let active=null,lastKey='',shown=0;
 function stop(){active?.observer?.disconnect();active=null;}
 // A viewer or a position slider can jump past the mounted prefix.
 function through(index){
  if(active&&index>=shown)active.append(Math.ceil((index+1-shown)/pageSize)*pageSize);
 }
 function start(key,rows,card,headers,host=panel){
  // Editing a choice on an existing page must not remount its images or reset focus/scroll.
  if(active?.host===host&&key===lastKey){
   host.querySelectorAll(':scope > :is(.scope-miss,.lookup-guidance,.setting-results)').forEach(n=>n.remove());
   for(const [i,node] of [...host.querySelectorAll('[data-card]')].entries()){
    const html=card(rows[i]);if(active.html.get(node.dataset.card)===html)continue;
    const t=document.createElement('template');t.innerHTML=html;const next=t.content.firstElementChild;
    node.className=next.className;node.style.cssText=next.style.cssText;node.querySelector('.card-body').replaceWith(next.querySelector('.card-body'));active.html.set(node.dataset.card,html);
   }
   return;
  }
  stop();host.replaceChildren();
  const target=key===lastKey?Math.max(pageSize,shown):pageSize;
  lastKey=key;shown=0;
  const button=document.createElement('button');button.className='search-more';host.append(button);
  const state=active={button,host,total:rows.length,html:new Map()};let group;
  function append(limit=pageSize){
   if(active!==state)return;
   const end=Math.min(rows.length,shown+limit),html=[];
   for(;shown<end;shown++){
    const t=rows[shown];if(headers){const h=headers(t);if(group!==h){group=h;html.push('<h2 class="other-scope-title">'+h+'</h2>')}}
    const markup=card(t);state.html.set(t.id,markup);html.push(markup);
   }
   button.insertAdjacentHTML('beforebegin',html.join(''));
   if(shown===rows.length){state.observer?.disconnect();button.remove();}
   else button.textContent='继续显示 · '+shown+' / '+rows.length;
  }
  state.append=append;button.onclick=()=>{const i=shown;append();host.querySelectorAll('[data-detail]')[i]?.focus({preventScroll:true})};
  if('IntersectionObserver' in window){state.observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting))append()},{root:panel,rootMargin:'300px 0px'});state.observer.observe(button)}
  append(target);
 }
 return {stop,start,through,reuse:key=>active&&key===lastKey?active.host:null,
  share:()=>active?shown/active.total:1,reset(){stop();lastKey='';shown=0},position:()=>[lastKey,shown],restore(pos){stop();[lastKey,shown]=pos},more:()=>active?.button.isConnected&&active.append()};
}
