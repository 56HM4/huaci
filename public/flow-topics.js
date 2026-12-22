import {canDisplay} from './custom.js';
import {sceneCue} from './scene-reading.js';
import {explainQuery} from './browse-model.js';
import {termToTemplate} from './comparison-reference.js';

// A shelf mixes subjects to invite discovery. Its name is never passed to
// the dictionary, and only original card IDs reach selection or output.
const shelves=[
  ['夏日来信',
   '054A style-007 artist-m022 lex-u021 059B 047A tone-3 060C style-109 118A lex-u041 059A 054C medium-2 062A',
   `005B 005C 043A 047B 089A 054B 067C 059C 060A 060B 061A 061C
    062B 062C 063A 063C 081A 100B 107C 114A 118B 118C 121A 121B
    121C 123A 123C A03A A04B style-005 style-195 style-2d-live-action-composite style-091 style-217 style-081 artist-m007
    artist-m021 artist-m023 artist-m024 artist-m025 artist-m026 artist-m043 artist-m045 artist-m047 artist-m050 medium-3 style-030 lex-u023
    tone-1 tone-7 P01 P02 P04 P07 P10 P13 P14 P15 P16 P21
    P22 P23 P25 P26 P30 P36 P37 D10 D14 D16 D20 134A
    134B 135C 137A 137B 142A 143B 144C`],
  ['光影之间',
   'direction-6 124B quality-8 focus-1 119B artist-m005 direction-3 065A lex-u039 lex-u022 009A lex-u023 focus-5 001A setup-5',
   `001D 001E 005C 010A 016B 023C 033A 034B 085B 045C 047A 047B
    047C 055A 055C 059C 062B 064A 064B 064C 073A 074A 076A 076B
    076C 080A 094B 094C 100A 100B 100C 101A 101B 101C 102A 103A
    103B 106A 113A 124A 124C 115B 117A 117C 119A 119C 122C A03B
    A03C X01A X01B style-217 photo-style-3 lex-u043 historical-2 artist-m003 artist-m004 artist-m021 artist-m022 artist-m027
    artist-m031 artist-m033 artist-m034 artist-m035 artist-m053 artist-m036 artist-m037 artist-m039 artist-m046 optics-5 optics-9 focus-4
    direction-1 direction-2 direction-4 direction-5 quality-1 lex-u041 lex-vf-10 setup-1 setup-2 setup-3 setup-4 lex-u021
    lex-u024 lex-vf-08 lex-vf-09 lex-u025 lex-u040 setup-10 lex-n154 lex-n155 lex-n156 tone-8 P06 P15
    132B 132C 133A 133B 134C 136B 136C 137C 138C 139A 139B 139C
    140B 143A 143C 144A 144B 145A 145B look-clay-render look-nacre look-cloisonne`],
  ['纸上漫游',
   'style-038 style-195 style-109 artist-m044 070A medium-4 style-198 lex-u031 style-052 look-cyanotype chinese-1 medium-8 artist-m022 109A style-110',
   `070B 070C 075A 075B 075C 109B 109C 112A 113A 113B 113C style-002
    lex-vf-01 style-073 style-074 style-012 style-016 style-009 style-194 style-197 style-108 style-101 style-064 medium-10
    chinese-2 chinese-tech-1 chinese-tech-2 chinese-3 style-045 japanese-1 artist-m002 artist-m008 artist-m015 artist-m018 artist-m019 artist-m028
    artist-m038 artist-m040 artist-m042 artist-m043 artist-m045 artist-m046 artist-m047 artist-m048 artist-m049 artist-m050 medium-2 medium-3
    medium-12 style-030 medium-5 medium-6 medium-7 lex-u032 line-4 line-5 line-1 line-2 line-3 paint-3
    visual-4 paint-5 lex-u044 style-051 style-102 style-046 D18 136A 142A 142B 142C`],
  ['未来街景',
   '110A 012A 015A 005A 052A 009A 001A 013A 020A 041A 024A 110B 001C 009B 005B',
   `001B 001D 001E 002A 002C 003A 004B 004C 005C 006C 007B 008B
    008C 009C 010A 010B 010C 110C 012B 012C 014A 015B 015C 016A
    016B 017A 017C 018A 018C 019A 019B 019C 027A 051C 021A 021B
    021C 024B 024C 025A 025B 025C 029A 029B 029C 031A 031B 031C
    032A 032B 032C 033A 033B 033C 035A 035B 035C 036A 036B 036C
    038A 038B 038C 039C 041B 041C 084A 084B 084C 089B 052B 052C
    053A 058A 058B 058C 090B 091A 091B 092A 092B 092C 093A 093B
    093C 094A 094B 095A 095B 096A 096B 096C 097A 097B 097C 098A
    098B 098C 099A 099B 099C 108A 108B 108C 109A 132A 133A 133B
    133C 135A 135B 138A 138B 140A 140B 140C 141A 141B 141C 145C`],
  ['动作速写',
   'P02 P06 D20 P35 P12 D03 P05 P15 P23 P07 D06 D01 P09 P17 P30',
   `P01 P03 P04 P08 P10 P11 P13 P14 P16 P18 P19 P20
    P21 P22 P24 P25 P26 P27 P28 P29 P31 P32 P33 P34
    P36 P37 D02 D04 D05 D07 D08 D09 D10 D11 D12 D13
    D14 D15 D16 D17 D18 D19 D21`]
];

// Pick from actual reviewed plates. The first edition is authored. Later
// ones draw without replacement, spreading variations of the same picture
// across the stack rather than producing a page of the same still life.
const batchSize=15,historyLimit=12;
const family=t=>t.album==='scenes'?t.original.termId:t.album==='poses'?t.original.group:
  (termToTemplate[t.id]||t.id).replace(/^陶花.*$/,'陶花').replace(/^山茶.*$/,'山茶');
function shuffle(list){
  for(let i=list.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [list[i],list[j]]=[list[j],list[i]];
  }
  return list;
}
function sample(available,n){
  const groups=new Map();
  for(const t of available){
    const key=family(t);
    if(!groups.has(key))groups.set(key,[]);
    groups.get(key).push(t);
  }
  const ordered=shuffle([...groups.values()]).flatMap(shuffle);
  const offset=Math.random(),picks=[];
  for(let i=0;i<n;i++)picks.push(ordered[Math.floor((i+offset)*ordered.length/n)]);
  // Mix the visual subjects again, avoiding adjacent near-duplicates.
  const output=[];
  shuffle(picks);
  while(picks.length){
    const i=output.length?picks.findIndex(t=>family(t)!==family(output.at(-1))):0;
    output.push(...picks.splice(i,1));
  }
  return output;
}
function nextBatch({pool,pages}){
  const all=pages.flatMap(p=>p.rows);
  const used=pages.at(-1).number*batchSize%pool.length;
  const recent=new Set(all.slice(-batchSize*2));
  const seen=new Set(used?all.slice(-used):[]);
  const fresh=pool.filter(t=>!seen.has(t)&&!recent.has(t));
  const rows=sample(fresh,Math.min(batchSize,fresh.length));
  // A theme such as poses (58) runs out part way through a batch.
  // Show every last new image before the next cycle, with no overlap
  // with this batch or either of its two predecessors.
  if(rows.length<batchSize){
    const rest=pool.filter(t=>!recent.has(t)&&!rows.includes(t));
    rows.push(...sample(rest,batchSize-rows.length));
  }
  return rows;
}
const edition=(number,rows,at=0,scroll=0)=>({number,rows,pos:{at,scroll}});
function discovery({termMap,notify}){
  function fromKeys(keys){
    return keys.trim().split(/\s+/).map(key=>{
      const id=/^(?:\d{3}|[AX]\d{2})[A-Z]$/.test(key)?'scene-atlas.'+key:/^[PD]\d{2}$/.test(key)?'pose-card.'+key:key;
      const t=termMap.get(id);
      if(!t||t.hidden||!t.image||!canDisplay(t))throw Error('选集缺少原图：'+id);
      return t;
    });
  }
  const decks=shelves.map(([label,first,more])=>{
    const rows=fromKeys(first),pool=rows.concat(fromKeys(more));
    if(rows.length!==batchSize||new Set(pool).size!==pool.length||pool.length<3*batchSize||
       pool.length>batchSize*historyLimit)throw Error('选集数量或重复：'+label);
    return {label,pool,pages:[edition(1,rows)],index:0,
      get current(){return this.pages[this.index]},get rows(){return this.current.rows}};
  });
  // Isolated from drafts, selected words and searches. Save only on an
  // explicit edition/theme change. Never replay arbitrary stored markup.
  const key='huaci-share.discovery.1';
  let raw,blocked='',initial=0;
  try{
    raw=localStorage.getItem(key);
    if(raw){
      const saved=JSON.parse(raw);
      const restored=decks.map(({pool,rows},i)=>{
        const {index,pages}=saved.decks[i];
        if(!Number.isInteger(index)||!pages[index]||pages.length>historyLimit+1)throw Error();
        const allowed=new Set(pool);
        return {index,pages:pages.map(([number,ids,at,scroll],j)=>{
          const list=ids.map(id=>termMap.get(id));
          if(!Number.isSafeInteger(number)||number<1||!Number.isInteger(at)||!list[at]||
             !Number.isFinite(scroll)||scroll<0||list.length!==batchSize||new Set(list).size!==batchSize||
             list.some((t,k)=>!allowed.has(t)||!j&&t!==rows[k])||
             (j===0?number!==1:j===1?number<2:number!==pages[j-1][0]+1))throw Error();
          return edition(number,list,at,scroll);
        })};
      });
      if(!Number.isInteger(saved.topic)||!decks[saved.topic])throw Error();
      initial=saved.topic;
      decks.forEach((d,i)=>Object.assign(d,restored[i]));
    }
  }catch{blocked='无法读取上次的换图记录'}
  function store(topic){
    if(!decks.some(d=>d.pages.length>1))return;
    try{
      if(!blocked&&localStorage.getItem(key)!==raw)blocked='其他页面已换图';
      if(!blocked){
        const next=JSON.stringify({topic,decks:decks.map(({pages,index})=>({index,
          pages:pages.map(({number,rows,pos})=>[number,rows.map(t=>t.id),pos.at,pos.scroll])}))});
        localStorage.setItem(key,next);raw=next;return;
      }
    }catch{blocked='无法保存换图记录'}
    notify(blocked+'，这次换图只在当前页面保留。');
  }
  function visit(topic,index){
    const d=decks[topic];
    if(index===d.pages.length){
      d.pages.push(edition(d.pages.at(-1).number+1,nextBatch(d)));
      // Keep the curated opening and the last twelve editions independently.
      if(d.pages.length>historyLimit+1){d.pages.splice(1,1);index--}
    }
    if(d.pages[index])d.index=index;
    store(topic);
  }
  return {decks,initial,visit,store};
}

export const examples=['人物边缘发亮','背景虚化','海边的电车','逆光和轮廓光有什么区别'];
export function makeTopics(api){
  const {termMap,illustratedPairs,groupFor,browsingTitle:title}=api;
  const gallery=discovery(api);
  const pairings=[
    ['direction-6','direction-3','轮廓光看的是边缘有没有亮起来。逆光说的是光从背后照来，正面可以暗，也可以补亮。'],
    ['direction-3','quality-5','逆光是光的方向，剪影是主体暗到只剩外形。想保留脸上的细节，别急着选剪影。'],
    ['direction-6','setup-3','轮廓光亮在主体边缘，背景光亮在身后的背景上。先决定要照亮哪一处。'],
    ['layout-1','layout-3','居中看主体在不在中间，对称看中轴两边有没有呼应。'],
    ['style-007','style-001','留意头发和窗光交界的地方，再比较线条、阴影和背景的细节。'],
    ['lex-u021','lex-u022','日落前的低角度暖光会拖出长影；日落后的天光更偏蓝，光线也更均匀。'],
    ['angle-2','angle-3','俯拍从高处向下看；仰拍从低处向上看。区别在镜头方向，不在人物是否抬头。'],
    ['tone-3','tone-4','看哪一组颜色占了画面的大部分。暖调里可以有冷色，冷调里也可以留一点暖色。'],
    ['medium-2','medium-3','想让浅处透着纸色，先看透明水彩；需要用浅色盖住底色，就看不透明水彩。'],
    ['movement-1','style-081','印象主义重视光色的瞬间变化。要让小色点仍然清楚可见，试试点彩主义。'],
    ['surface-7','surface-4','透明能透过物体看清后面的形状。半透明也透光，细节却可能散掉。'],
    ['focus-2','focus-1','近处和远处都要看清，选深焦。只想让一小段距离清楚，选浅景深。'],
    ['focus-4','focus-1','柔焦让清晰处也带一点柔和光晕；浅景深主要改变前后清楚的范围。'],
    ['scene-atlas.054A','scene-atlas.054B','都能看见海和电车。想交代道口周围的环境，选临海道口；想隔着一格格车窗看海，选月台候潮。'],
    ['scene-atlas.059A','scene-atlas.059B','一幅从田埂旁俯看小镇，另一幅从骑车孩子身后望向长坡。需要无人主导的风景，先看云下梯田镇。']
  ].map(([a,b,note])=>({ids:[a,b],note}));
  const lessons=[...pairings,...illustratedPairs];
  const same=(a,b)=>a?.album==='scenes'&&b?.album==='scenes'&&a.original.termId===b.original.termId;
  const valid=t=>canDisplay(t)&&!t.hidden;
  function sectionOf(t){
    const g=groupFor(t);
    if(!g)return [];
    const section=g.sections?.find(s=>s.ids.includes(t.id))||g;
    return section.ids.map(id=>termMap.get(id));
  }
  function siblings(t){
    return sectionOf(t).filter(n=>valid(n)&&n!==t&&(t.album!=='scenes'||same(t,n)));
  }
  // The large viewer in a detail sheet uses the original comparison
  // template, which may be narrower than the dictionary section.
  function neighbor(id,dir){
    const t=termMap.get(id);
    if(!t)return;
    const row=sectionOf(t).filter(n=>canDisplay(n)&&termToTemplate[n.id]===termToTemplate[id]);
    const i=row.indexOf(t);
    if(i>=0)return row[i+dir];
  }
  function pairable(a,b,query){
    if(!a||!b||a===b)return false;
    const type=explainQuery(query)?.type;
    if(type==='pair')return true;
    if(type==='parts')return false;
    if(contrast(a,b))return true;
    const id=groupFor(a)?.id;
    return !!id&&id===groupFor(b)?.id&&!a.album;
  }
  function buddy(t,pool=[],query=''){
    const good=pool.filter(n=>valid(n)&&n!==t);
    if(!valid(t))return good[0];
    // A scene that happens to mention a lighting term isn't a second light.
    if(query&&good.length===1&&pairable(t,good[0],query))return good[0];
    const pair=lessons.find(p=>p.ids.includes(t.id));
    const other=pair&&termMap.get(pair.ids.find(id=>id!==t.id));
    if(valid(other))return other;
    const peers=siblings(t);
    return good.find(x=>peers.includes(x))||peers[0]||
      t.relatedTermIds?.map(id=>termMap.get(id)).find(x=>valid(x)&&x!==t)||good[0];
  }
  function guide(t){
    if(t.album==='scenes')return sceneCue(t.original);
    if(t.album==='poses')return t.original.parts.find(part=>part.label==='动作')?.zh||t.zh;
    return api.choiceNote(t)||t.description;
  }
  function contrast(a,b){
    if(!a||!b||a===b)return '';
    const lesson=lessons.find(x=>x.ids.includes(a.id)&&x.ids.includes(b.id));
    if(lesson)return lesson.note;
    if(same(a,b))return sceneCue(a.original);
    const near=api.nearHint([a,b]);
    return near||'';
  }
  function trail(t){
    return t.album==='scenes'?t.original.term:groupFor(t)?.name||'基础表达';
  }
  function name(t){
    return api.hubs.find(h=>h.id===api.hubFor(t))?.name||title(t);
  }
  return {...gallery,lessons,siblings,neighbor,buddy,pairable,contrast,guide,valid,trail,name};
}
