import {mediaSource} from './word-cards.js';
import {ico,btn} from './flow-icons.js';
import {explainQuery} from './browse-model.js';
const no=n=>String(n).padStart(2,'0');
const muted=b=>b?'disabled':'';
const pressed=v=>`aria-pressed="${!!v}"`;
const both=(s,t)=>s&&s===t;

export function makeViews(api,topics){
  const {esc,browsingTitle:title,termMap}=api;
  let keepStrip=null,quoteLanguage=null;
  const {name,trail,guide}=topics;
  const image=(t,full=false)=>api.mediaHTML(t,termMap.get('optics-1'),full);
  const path=t=>[name(t),trail(t)].map(esc).join('<i>/</i>');
  const ref=t=>api.searchPath(t).includes('ref-hit')?api.searchPath(t):'';
  const article=(t,role,inside)=>`<article class="flow-card ${role} ${t.category==='person'&&!t.album?'for-who':''} ${t.category==='material'&&api.getState().materialTarget?'for-what':''} ${api.selected(t)?'in-pool':''} ${api.getState().located===t.id?'located':''}"
      data-card="${t.id}" style="--term:${api.tint(t)}">${inside}</article>`;
  function actions(t){
    return `<div class="take">${api.toggleButton(t,true,false,true)}${api.compareChoice(t)}</div>`;
  }
  function nextTo(t,u,short=false){
    if(!u||u===t)return '';
    const label='与「'+esc(title(u))+'」比较';
    return btn('pair',label,'compare',short?'并排看':label,`data-one="${t.id}" data-two="${u.id}"`);
  }
  function tile(t,s){
    const text=esc(title(t)),cue=esc(api.observation(t));
    const topic=s.home||s.query;
    const label=t.album==='scenes'?t.original.term:topic?name(t):t.album==='poses'?'动作与机位':null;
    return article(t,'tile',`${image(t)}
      <div class="card-body">
        <div class="tile-title">${api.cardHeading(t)}</div>
        ${ref(t)}${api.clothingCue(t)}
        <p class="description">${cue}</p>
        ${s.list?(t.album==='poses'?'<div class="pose-caption">'+api.partRows(t)+'</div>':!t.album?api.readingNotes(t,api.selected(t)):''):''}
        <div class="tile-tools">
          ${btn('read','精读'+text,'read','精读',`data-id="${t.id}"`)}
          ${label?`<span class="tile-label" title="${esc(label)}">${esc(label)}</span>`:''}
          ${actions(t)}
        </div>
      </div>`);
  }
  function step(s,auto=false){
    const n=s.pos.at,total=s.rows.length,entry=s.rows[n];
    if(total===1)return '';
    return `<div class="frame-nav">
      <i class="wheel-cue" aria-hidden="true">${ico('wheel',17)}滚轮翻图</i>
      ${auto&&total>1?btn('run',s.running?'暂停连看':'每五秒换一幅图',s.running?'pause':'next',s.running?'暂停':'连看',pressed(s.running)):''}
      ${btn('prev','上一幅','left','',muted(n===0))}
      <span aria-label="${esc(title(entry))}，第 ${n+1} 幅，共 ${total} 幅"><b>${no(n+1)}</b> / ${no(total)}</span>
      ${btn('next','下一幅','right','',muted(n===total-1))}
    </div>`;
  }
  function strip(list,selected,other=null){
    if(list.length<2)return '';
    if(list===keepStrip)return '<i data-reuse></i>';
    return `<div class="flow-strip" role="group" aria-label="逐张选图">${list.map((t,i)=>{
      const label=esc(title(t)),taken=t===other;
      return `<button type="button" data-fn="frame" data-frame="${i}" data-id="${t.id}" ${pressed(t===selected)} ${taken?'data-peer':''}
        aria-label="第 ${i+1} 幅，${label}" title="${label}"><img loading="lazy" src="${esc(mediaSource(t))}" alt=""></button>`;
    }).join('')}</div>`;
  }
  function meaning(t,includeOutput){
    const main=api.observation(t),hint=guide(t),scene=t.album==='scenes',pose=t.album==='poses';
    const label=pose?'看动作':scene?'这一组怎么认':'怎么选';
    return `${api.clothingCue(t)}<p class="description">${esc(main)}</p>${t.wordCue?'<p class="share-caption">'+esc(t.imageNote)+'</p>':''}
      ${hint&&!both(hint,main)&&!(includeOutput&&pose)?`<div class="pick-note"><h4>${label}</h4><p>${esc(hint)}</p></div>`:''}
      ${includeOutput?takeText(t):''}`;
  }
  // The reference can be copied in either language without changing output settings.
  function takeText(t,language){
    if(language)quoteLanguage=language;
    const lang=quoteLanguage||document.getElementById('language').value;
    const pose=t.album==='poses',scene=t.album==='scenes',sel=api.selected(t);
    const rows=pose?t.original.parts.map(part=>[part.label,part[lang]]):[['',sel?.[lang]||t[lang]]];
    if(!rows.some(r=>r[1]))return '';
    const label=pose?'原图分段':scene?'本幅场景描述':sel?'当前表达':'词典表达';
    return `<section class="quoted" aria-label="${label}" data-quote-id="${t.id}">
      <div class="quote-head"><h4>${label}</h4>
        <div role="group" aria-label="查看两种语言的原文">${['zh','en'].map(l=>btn('lang','看'+(l==='zh'?'中文':'英文')+'原文','',l==='zh'?'中文':'EN',`data-locale="${l}" ${pressed(l===lang)}`)).join('')}</div></div>
      ${rows.filter(row=>row[1]).map(([name,value])=>`<div class="quote-row">
        ${name?`<b>${esc(name)}</b>`:''}<p lang="${lang}">${esc(value)}</p>
        ${btn('copy-line','只复制'+(name?esc(name):'这段')+'原文','copy','复制')}
        <span role="status"></span></div>`).join('')}
    </section>`;
  }
  // A single language hit deserves a usable result, not one small card
  // stranded at the upper left of a mostly empty grid.
  function neighbors(t,other){
    const peers=[other,...topics.siblings(t)].filter(n=>n&&n!==t);
    const choices=[...new Set(peers)].slice(0,3);
    return !choices.length?'':`<section class="neighbors"><h3>${t.album?'换个角度，并排看':'再选一项，看看区别'}</h3>
        <div>${choices.map(n=>`<button data-fn="pair" data-one="${t.id}" data-two="${n.id}" title="与${esc(title(t))}比较" aria-label="比较${esc(title(t))}与${esc(title(n))}">
          <img src="${esc(mediaSource(n))}" alt=""><span>${esc(title(n))}</span>${ico('compare',16)}</button>`).join('')}</div></section>`;
  }
  function result(s){
    const t=s.active,other=topics.buddy(t,s.rows);
    return `<div class="single-hit">${article(t,'hero-hit',`${image(t,true)}
        <div class="card-body">
        <div class="flow-path">${path(t)}</div>
        ${api.cardHeading(t)}${ref(t)}${meaning(t,false)}${actions(t)}
        <div class="hit-links">${btn('read','精读'+esc(title(t)),'read','精读',`data-id="${t.id}"`)}${nextTo(t,other)}</div>
        </div>`)}
      ${neighbors(t,other)}
    </div>`;
  }
  function chapters(rows){
    const {category,sub,query}=api.getState();
    if(query||!rows.length)return {rows,breaks:[]};
    const groups=api.browseGroups.filter(g=>g.hub===category&&(!sub||g.id===sub));
    const parts=groups.flatMap(g=>(sub||category==='poses')&&g.sections?.length?
      g.sections.map(p=>({name:sub?p.name:g.name+' · '+p.name,ids:p.ids})):g);
    const sorted=parts.flatMap(p=>p.ids.map(id=>termMap.get(id)));
    if(sorted.length!==rows.length||sorted.some(t=>!t||!t.image&&!t.wordCue))return {rows,breaks:[]};
    return {rows:sorted,breaks:parts.length<2?[]:parts.map(p=>({id:p.ids[0],length:p.ids.length,caption:p.name}))};
  }
  function skim(s){
    if(s.rows.length===1)return result(s);
    const breaks=new Map(s.breaks.map((g,index)=>[g.id,{...g,index}]));
    const jump=s.breaks.length>1?`<label class="jump-to">${ico('knobs',15)}跳到
      <select aria-label="跳到这一组">${s.breaks.map((g,i)=>`<option value="${g.id}">${esc(g.caption)} · ${g.length}</option>`).join('')}</select></label>`:'';
    const part=g=>g?`<div class="chapter-row" data-destination="${g.id}">
      <h3>${esc(g.caption)}</h3><small>${g.length} 项</small>
      ${!g.index?jump:''}</div>`:'';
    return `<div class="quick-grid${s.list?' quick-list':''}">${s.paged?'':s.rows.map(t=>part(breaks.get(t.id))+tile(t,s)).join('')}</div>${tail(s)}`;
  }
  function read(s){
    const t=s.active;
    const other=topics.buddy(t,s.rows,s.query);
    return `<div class="reading">
      <div class="line-heading"><div class="flow-path">${path(t)}</div>${step(s)}</div>
      ${article(t,'page',`<div class="page-plate">${image(t,true)}</div>
        <div class="card-body">
          ${api.cardHeading(t)}${ref(t)}
          ${meaning(t,true)}
          ${actions(t)}
          ${nextTo(t,other)}
        </div>`)}
      ${s.rows.length>1?strip(s.rows,t):neighbors(t,other)}
    </div>`;
  }
  function compare(s){
    const {pair:[a,b],kind,head,sub,source,slot}=s.duo;
    const two=kind==='example',canChange=!two&&source.length>2;
    const lesson=topics.contrast(a,b);
    const wipe=api.wipeSets([a,b]).length>0;
    return `<section class="bench-pair">
      <div class="pair-head">
        <div class="pair-status">${two?'':`<strong>${head}</strong><span>${esc(sub)}</span>`}
         ${two?btn('marked','返回之前的视图','back',s.marked.length?'已挑 '+s.marked.length+' 项':s.fromRead?'返回精读':'返回速览'):''}
        </div>
        <div class="pair-controls">
          ${btn('swap','左右交换','swap')}
          ${wipe?`<button data-tray-wipe="${a.id},${b.id}" title="同组图拖线比较">${ico('wipe')}拖线对比</button>`:''}
          ${a.image&&b.image?btn('zoom','同步放大两幅图','expand','同步放大','class="primary"'):''}
        </div>
      </div>
      <div class="duo-images">${[a,b].map((t,i)=>article(t,'duo-item',`
        ${image(t,true)}
        <div class="card-body">
          ${api.cardHeading(t)}
          <div class="flow-path">${path(t)}</div>
          <div class="duo-meaning">${api.clothingCue(t)}<p class="description">${esc(api.observation(t))}</p>
            ${!lesson&&guide(t)&&guide(t)!==api.observation(t)&&!t.album?`<p class="duo-help">${esc(guide(t))}</p>`:''}</div>
          ${actions(t)}
        </div>`)).join('')}</div>
      ${lesson?`<div class="which"><b>${a.album==='scenes'&&a.original.termId===b.original?.termId?'一起看':'怎么分'}</b><p>${esc(lesson)}</p></div>`:''}
      ${canChange?`<div class="switch-slot">
        ${[a,b].map((t,i)=>btn('slot','选择要换的图：'+esc(title(t)),'','换'+(i?'右':'左')+'图',`data-slot="${i}" ${pressed(slot===i)}`)).join('')}
        <span>点下方小图替换</span>
      </div>${strip(source,s.duo.pair[slot],s.duo.pair[1-slot])}`:''}
    </section>`;
  }
  function play(s){
    const t=s.active;
    return `<section class="immersive">
      <div class="show-bar">
        ${btn('return','退出沉浸','back','返回')}
        <div class="flow-path">${path(t)}</div>
        ${step(s,true)}${btn('tone','切换明暗',api.getState().theme==='dark'?'light':'night')}
      </div>
      ${article(t,'full-frame',`${image(t,true)}
        <div class="card-body">
          <div class="frame-copy">${api.cardHeading(t)}<p class="description">${esc(api.observation(t))}</p></div>
          ${actions(t)}
        </div>`)}
      ${strip(s.rows,t)}
    </section>`;
  }
  function hints(s){
    if(!s.query)return '';
    const {facet,category,searchLocal}=api.getState();
    const idea=explainQuery(s.query);
    if(s.lens!=='skim'&&!['related','parts'].includes(idea?.type))return '';
    const items=api.lookupGuidance(s.query,facet||(searchLocal&&!s.other?category:null));
    const tip=idea?.note;
    const first=s.rows[0];
    const duo=s.lens==='skim'&&s.rows.length===2&&topics.pairable(first,s.rows[1],s.query)?nextTo(first,s.rows[1],true):'';
    if(!tip&&!items.length&&!duo)return '';
    const lead=({related:'相关画面',parts:'分开看',cue:'读图线索',pair:'怎么分'})[idea?.type]||'';
    const contrast=duo?topics.contrast(first,s.rows[1]):'';
    const label=idea?.type==='pair'&&contrast?contrast:tip||(!items.length&&duo?contrast||'可以把两项放在一起，看看哪种更接近你的想法。':'');
    return `<aside class="cue-box" aria-label="查找建议">
      <div>${label?`<p>${lead?`<b>${lead}</b>`:''}${esc(label)}</p>`:''}
      ${items.map(g=>`<p>${g.related?'<b>相关画面</b>':''}${esc(g.text)}
        ${g.next?`<button data-search-instead="${esc(g.next)}">${esc(g.next)} →</button>`:''}
        ${g.ids.map(id=>termMap.get(id)).filter(t=>t&&!t.hidden&&(!searchLocal||s.other||api.hubFor(t)===category)).map(t=>`<button data-related="${t.id}">${esc(title(t))}</button>`).join('')}</p>`).join('')}
      </div>${duo}</aside>`;
  }
  function shelves(s){
    const {pages,current,index}=topics.decks[s.deck];
    const last=index===pages.length-1;
    const label=n=>n===1?'首批':'第 '+n+' 批';
    const menu=pages.length<2?`<span class="batch-start">首批 · ${current.rows.length} 幅</span>`:
      `<label class="batch-menu">${label(current.number)}${ico('down',14)}
        <select aria-label="找回看过的一批" title="找回看过的一批">
          ${pages.map(({number,rows},i)=>`<option value="${i}" ${i===index?'selected':''}>${label(number)} · ${esc(title(rows[0]))}</option>`).join('')}
        </select>
      </label>`;
    const back=index&&current.number-pages[index-1].number>1?'回首批':'上一批';
    return `<div class="shelf-head">
      <div class="shelves" role="group" aria-label="按主题找灵感">
        ${topics.decks.map(({label},i)=>btn('topic','浏览'+label,'',label,`data-topic="${i}" ${pressed(i===s.deck)}`)).join('')}
      </div>
      <div class="batch-tools" role="group" aria-label="切换本主题的图片">
        ${menu}
        ${index?btn('batch-prev',back,'left',back):''}
        ${last?btn('batch-next','换一批','shuffle','换一批'):btn('batch-next','下一批','arrow','下一批')}
      </div>
    </div>`;
  }
  function tail(s){
    if(!s.home)return '';
    const {pages,index,label}=topics.decks[s.deck],more=index===pages.length-1;
    const words=more?'换一批':'下一批';
    return `<div class="batch-tail">${btn('batch-end',label+'，'+words,more?'shuffle':'arrow',words)}</div>`;
  }
  function heading(s){
    if(s.lens==='play'||s.lens==='compare')return '';
    if(s.home)return shelves(s);
    const owner=api.hubs.find(h=>h.id===api.getState().category);
    const more=s.lens==='skim'&&s.settings.length?`<section class="setting-results" aria-label="设置查找结果">
      <h2>可用设置</h2><div>${s.settings.map(m=>`<button data-setting="${m.id}">${esc(m.label)} →</button>`).join('')}</div>
      </section>`:'';
    return (s.other?`<p class="scope-miss">「${esc(owner.name)}」没有匹配的词条，下面是其他分类的结果。</p>`:'')+more+hints(s);
  }
  function content(s,stable){
    keepStrip=stable;
    try{return heading(s)+({skim,read,compare,play})[s.lens](s)}
    finally{keepStrip=null}
  }
  return {content,tile,takeText,chapters,setLanguage:lang=>{quoteLanguage=lang}};
}
