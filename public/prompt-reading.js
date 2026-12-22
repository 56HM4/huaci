// Isolated detail panel: checking a passage never edits a dictionary draft.
const node=(tag,text,cls)=>{const n=document.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;return n};
const choose=(value,label)=>new Option(label,value);
const language=text=>(text.match(/[\u3400-\u9fff]/g)||[]).length>text.length*.15?'zh':'en';
function manualCopy(target){
 const r=document.createRange();r.selectNodeContents(target);
 const s=window.getSelection();s.removeAllRanges();s.addRange(r);
}
async function copyText(text,target,feedback,done='已复制'){
 try{await navigator.clipboard.writeText(text);feedback.textContent=done}
 catch{manualCopy(target);feedback.textContent='已选中文字，请手动复制'}
}
function rawText(title,text,btnLabel){
 const d=node('details'),s=node('summary',title),p=node('p',text,'production-text'),button=node('button',btnLabel),status=node('span');
 d.append(s,p,button,status);button.type='button';status.setAttribute('role','status');
 button.onclick=()=>copyText(text,p,status);return d
}
function mark(text,index){const m=node('mark',text);m.dataset.bit=index;return m}
function detailsWithMarks(title,text,values,copyLabel){
 const d=node('details',null,'reading-source'),summary=node('summary',title),p=node('p',null,'production-text');
 let pos=0;
 const ranges=values.map((v,i)=>({i,start:text.indexOf(v.raw),raw:v.raw})).filter(x=>x.raw&&x.start>=0).sort((a,b)=>a.start-b.start||b.raw.length-a.raw.length);
 for(const x of ranges){if(x.start<pos)continue;p.append(text.slice(pos,x.start),mark(x.raw,x.i));pos=x.start+x.raw.length}
 p.append(text.slice(pos));const copy=node('button',copyLabel),status=node('span');
 copy.type='button';status.setAttribute('role','status');copy.onclick=()=>copyText(text,p,status);d.append(summary,p,copy,status);return d
}
// Keep unrelated camera, clothing, and subject notes out of the choice itself.
function quotation(phrase,idx,lang){
 const line=node('span',null,'reading-quotation');line.lang=lang;line.append(mark(phrase,idx));return line
}
export function readingPanel(t,data,rec,combined,observation){
 if(!data||!data.segments?.length)return null;
 const section=node('section',null,'production-panel sample-reading'),original=data.kind==='original',source=data.sourceText||'';
 const sourceLang=data.sourceLang||(original?language(source):'en');
 const heading=node('div',null,'reading-heading'),title=node('h4','选取提示词片段');
 const origin=original&&data.sourceLabel&&data.sourceLabel!=='原文节选'?data.sourceLabel:(original?'示例图原文':'词典表达');
 heading.append(title,node('span',origin,'reading-origin'));
 section.append(heading);
 if(observation)section.append(node('p',observation,'reading-observation'));
 const instruction=original?'按所选语言复制勾选的片段，不改工作区。展开原文可查看出处。':'只复制勾选的词典表达，不改工作区。';
 section.append(node('p',instruction,'reading-instruction'));
 const options=node('fieldset',null,'reading-options'),legend=node('legend','可复制的片段','reading-visually-hidden');options.append(legend);
 const values=data.segments.map((segment,i)=>{
  const raw=segment.verbatim||segment.original||segment[sourceLang];
  const row=node('label',null,'sample-bit'),check=node('input'),lines=node('span',null,'reading-lines');
  check.type='checkbox';check.checked=i===0;
  if(segment.label)lines.append(node('span',segment.label,'reading-label'));
  if(original){lines.append(quotation(raw,i,sourceLang));if(sourceLang==='zh'&&segment.zh&&segment.zh!==raw)lines.append(node('span',segment.zh,'reading-gloss'));const gloss=node('span',segment[sourceLang==='zh'?'en':'zh'],'reading-gloss');gloss.lang=sourceLang==='zh'?'en':'zh';lines.append(gloss)}
  else {const en=node('span',segment.en,'reading-expression');en.lang='en';lines.append(en,node('span',segment.zh,'reading-gloss'))}
  row.append(check,lines);options.append(row);return {...segment,raw,check,row};
 });
 section.append(options);
 const controls=node('div',null,'sample-actions'),langSelect=node('select'),copy=node('button','复制所选片段','sample-copy'),status=node('span',null,'reading-status');
 langSelect.setAttribute('aria-label','片段复制语言');
 langSelect.add(choose('en',original&&sourceLang==='en'?'英文原文':original?'英文释义':'英文表达'));langSelect.add(choose('zh',original&&sourceLang==='zh'?'中文原文':original?'中文释义':'中文表达'));
 langSelect.value=original?sourceLang:'en';copy.type='button';status.setAttribute('role','status');
 const previewBlock=node('div',null,'reading-result'),caption=node('span',null,'reading-counter'),preview=node('output',null,'sample-preview');
 preview.setAttribute('aria-label','所选片段预览');preview.setAttribute('aria-live','off');
 controls.append(langSelect,copy,status);previewBlock.append(caption,preview,controls);section.append(previewBlock);
 const rounds=rec?.rounds||[];
 const numbered=Number(/第\s*(\d+)\s*轮/.exec(data.sourceLabel||'')?.[1]||0);
 const matching=rounds.filter(r=>values.every(v=>v.raw&&r.includes(v.raw)));
 const named=numbered?rounds[numbered-1]:null;
 const full=original?(named&&matching.includes(named)?named:rounds.find(r=>source&&r.includes(source))||(matching.length===1?matching[0]:'')):'';

 if(original){section.append(detailsWithMarks(full?'在完整制图原文中查看':'查看制图原文节选',full||source,values,full?'复制完整原文':'复制原文节选'))}
 if(rec?.fonts||rec?.method){
  const d=node('details',null,'production-history');d.append(node('summary','这张示例图怎么制作'),node('p',rec.fonts?'使用 '+rec.fonts.join('、')+' 实际排字，没有生图原文。':'这张图由程序制作，没有单独的生图原文。'+rec.method));section.append(d);
 }else if(rounds.length&&(combined||rounds.length>1||!full)){
  const d=node('details',null,'production-history');d.append(node('summary',rounds.length>1?'这张图的制作记录 · '+rounds.length+' 步':'这张图的制作记录'));
  if(combined)d.append(rawText('最终定稿整合提示词',combined,'复制整合提示词'));
  rounds.forEach((text,i)=>{d.append(rawText(rounds.length===1?'生成时使用的提示词':(i?'第 '+(i+1)+' 步 · 修图原文':'第 1 步 · 图生图原文'),text,'复制制图原文'))});section.append(d)
 }
 function positionMark(bit){
  if(!bit)return;const box=bit.closest('.production-text');
  if(!box||!box.closest('details')?.open)return;
  box.scrollTop+=bit.getBoundingClientRect().top-box.getBoundingClientRect().top-box.clientHeight/3;
 }
 function position(list,idx){const m=idx===undefined?list.querySelector('mark.is-selected')||list.querySelector('mark'):list.querySelector('mark[data-bit="'+idx+'"]');positionMark(m)}
 const context=section.querySelector('.reading-source');
 if(context)context.ontoggle=()=>{if(context.open)position(context)};
 function update(){
  const lang=langSelect.value,chosen=values.filter(x=>x.check.checked);
  for(const v of values)v.row.classList.toggle('is-selected',v.check.checked);
  for(const m of section.querySelectorAll('mark[data-bit]'))m.classList.toggle('is-selected',values[+m.dataset.bit].check.checked);
  preview.textContent=chosen.map(v=>original&&lang===sourceLang?v.raw:v[lang]).join(lang==='zh'?'；':', ');preview.lang=lang;preview.hidden=!chosen.length;
  copy.disabled=!chosen.length;caption.textContent=chosen.length?'待复制 · '+chosen.length+' 段':'勾选片段后即可复制';status.textContent='';
 }
 for(const [i,v] of values.entries())v.check.onchange=()=>{update();if(v.check.checked&&context?.open)position(context,i)};langSelect.onchange=update;
 copy.onclick=()=>copyText(preview.textContent,preview,status,'片段已复制 · 工作区未改变');update();return section
}
