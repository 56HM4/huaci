import {btn} from './flow-icons.js';

// Looking at a suggestion never touches the user's comparison list.
// A pinned pair (from a reading link) lasts only until they leave this view.
export function comparisons(api,topics){
  const {termMap,esc,browsingTitle:title}=api;
  let requested=null,last=null,preferred=null;
  const clean=items=>[...new Set(items)].filter(topics.valid);
  function show(a,b){
    const pair=clean([termMap.get(a),termMap.get(b)]);
    requested=pair.length===2?pair:null;
    last=null;
  }
  function resolve({picked,rows,active,query,key}){
    const marked=clean(picked);
    let source,head,sub,kind;
    if(requested){
      source=requested;
      kind='example';head='';sub='';
    }else if(marked.length>1){
      source=marked;
      kind='chosen';head='已挑对比';sub=marked.length+' 项';
    }else{
      const current=marked[0]||active;
      if(!current)return null;
      const peer=marked.length&&active!==current?active:topics.buddy(current,rows,query);
      source=clean([current,peer,...rows]);
      if(source.length<2)source=clean([...source,...topics.siblings(current)]);
      if(source.length<2)return null;
      kind=marked.length?'one':'suggest';
      head=marked.length?'已挑 1 项':'推荐对照';
      sub=marked.length?'可再挑一项':'';
    }
    const token=JSON.stringify([key,kind,source[0].id,source[1].id,marked.map(t=>t.id)]);
    if(last?.token===token&&!preferred)return last;
    const focused=preferred?source.filter(t=>preferred.includes(t.id)):null;
    preferred=null;
    last={token,kind,source,pair:(focused?.length>1?focused:source).slice(0,2),slot:1,focus:0,head,sub};
    return last;
  }
  function select(t){
    if(!last||!last.source.includes(t))return;
    const i=last.pair.indexOf(t);
    if(i===-1)last.pair[last.slot]=t;else last.slot=i;
    last.focus=last.slot;
  }
  function swap(){if(last){last.pair.reverse();last.focus=1-last.focus}}
  function prefer(ids){preferred=ids}
  function reset(){last=null;requested=null;preferred=null}
  function leave(){if(last?.kind==='example')reset()}
  function bookmark(){return {requested,last}}
  function restore(saved){last=saved?.last||null;requested=saved?.requested||null;preferred=null}

  const box=document.createElement('dialog');
  box.id='duo-zoom';
  box.setAttribute('aria-labelledby','duo-title');
  document.body.append(box);
  let factor=1,point=[0.5,0.5];
  function aim(x,y){
    point=[x,y].map(v=>Math.max(0,Math.min(1,v)));
    box.style.setProperty('--px',point[0]*100+'%');
    box.style.setProperty('--py',point[1]*100+'%');
  }
  function scale(n){
    factor=n;
    if(n===1)aim(.5,.5);
    box.style.setProperty('--scale',n);
    box.dataset.zoom=String(n);
    for(const b of box.querySelectorAll('[data-power]'))b.setAttribute('aria-pressed',String(+b.dataset.power===n));
    box.querySelector('p').textContent=n===1?'点图片，两边一起放大。':'移动鼠标、点按或用方向键，比一比画面同一位置的细节。';
  }
  // Normalized image coordinates also work when aspect ratios differ.
  function zoom(){
    if(!last||!last.pair.every(t=>t.image))return;
    box.innerHTML=`<div class="loupe-bar"><h2 id="duo-title">同步放大</h2>
      <div class="loupe-powers">${[1,2,4].map(n=>`<button type="button" data-power="${n}">${n===1?'全图':n+'×'}</button>`).join('')}</div>
      ${btn('close','关闭同步放大','close','','autofocus')}</div>
      <div class="loupe-pair">${last.pair.map(t=>`<figure>
        <button class="loupe-crop" type="button" aria-label="放大${esc(title(t))}"><img src="${esc(t.imageFull||t.image)}" alt="${esc(title(t))}"></button>
        <figcaption>${esc(title(t))}</figcaption></figure>`).join('')}</div>
      <p role="status"></p>`;
    scale(1);box.showModal();
  }
  function aimAt(e,node){
    const r=node.getBoundingClientRect();
    if(r.width&&r.height)aim((e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height);
  }
  box.onpointermove=e=>{const crop=e.target.closest('.loupe-crop');if(crop&&factor>1)aimAt(e,crop)};
  box.onclick=e=>{
    const crop=e.target.closest('.loupe-crop'),power=e.target.closest('[data-power]');
    if(e.target===box||e.target.closest('[data-fn="close"]'))box.close();
    else if(power)scale(+power.dataset.power);
    else if(crop){if(e.detail)aimAt(e,crop);if(factor===1)scale(2)}
  };
  box.onkeydown=e=>{
    if(e.altKey||e.ctrlKey||e.metaKey)return;
    const d={ArrowLeft:[-.05,0],ArrowRight:[.05,0],ArrowUp:[0,-.05],ArrowDown:[0,.05]}[e.key];
    if(d&&factor>1){e.preventDefault();aim(point[0]+d[0],point[1]+d[1])}
    else if(['0','1','2','4'].includes(e.key)){e.preventDefault();scale(+e.key||1)}
  };
  box.onclose=()=>box.replaceChildren();
  return {show,resolve,select,swap,reset,zoom,prefer,leave,bookmark,restore};
}
