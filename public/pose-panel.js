import {specs} from './pose-terms.js';
import {labelPerson,defaultSlot,savePose,bindings,sentence} from './pose-model.js';
export function installPosePanel({draft,person,commit,lang,notify}){
 const dlg=document.createElement('dialog');dlg.id='pose-editor';dlg.setAttribute('aria-labelledby','pose-title');
 dlg.innerHTML='<form method="dialog"><div class="pose-head"><h2 id="pose-title"></h2><button aria-label="关闭" value="close">×</button></div></form><label id="pose-binding-l">已选姿态<select id="pose-binding"></select></label><div class="pose-grid"><label><input id="pose-action" type="checkbox"> 动作</label><label><input id="pose-view" type="checkbox"> 画面机位</label></div><div class="pose-grid"><label><span id="pose-from-caption"></span><select id="pose-from"></select></label><label id="pose-other">对应图中 B<select id="pose-to"></select></label></div><label id="pose-slot-l"><span></span><select id="pose-slot"></select></label><div id="pose-custom"><label>自填中文<input id="pose-zh" maxlength="120"></label><label>英文（选填）<input id="pose-en" maxlength="120"></label></div><label>预览语言<select id="pose-lang"><option value="zh">中文</option><option value="en">English</option></select></label><output id="pose-preview"></output><small role="status" id="pose-msg"></small><div class="pose-buttons"><button id="pose-copy">复制所选</button><button id="pose-add" class="primary">加入已选</button></div>';const second=document.createElement('div');second.id='pose-second';second.innerHTML='<label><span></span><select id="pose-support"></select></label><div id="pose-custom2"><label>自填中文<input id="pose-zh2" maxlength="120"></label><label>英文（选填）<input id="pose-en2" maxlength="120"></label></div>';dlg.querySelector('#pose-custom').after(second);document.body.append(dlg);
 if(!document.getElementById('pose-styles')){const l=document.createElement('link');l.rel='stylesheet';l.href='./pose-panel.css';document.head.append(l);}
 const $=id=>dlg.querySelector('#pose-'+id);let s,list,records,previous;
 const who=id=>list.find(p=>String(p.id)===String(id))?.label||'';
 function readChoice(spec,selector,suffix){
  const key=$(selector).value;
  if(key==='custom')return {kind:'custom',zh:$('zh'+suffix).value.trim(),...($('en'+suffix).value.trim()?{en:$('en'+suffix).value.trim()}:{})};
  if(key==='none')return {kind:'none'};
  const o=spec.options.find(o=>o.key===key);return {kind:'preset',key:o.key,zh:o.zh,en:o.en}
 }
 function value(){
  if(!s.slot)return null;const main=readChoice(s,'slot','');if(!s.support)return main;
  const support=readChoice(s.support,'support','2');return support.kind==='preset'&&support.key==='0'?main:{...main,support}
 }
 function setChoice(spec,selector,suffix,v){
  $(selector).replaceChildren(...spec.options.map(o=>new Option(o.label,o.key)),...(spec.omitted?[new Option('不拿东西','none')]:[]),new Option('自己填写…','custom'));$(selector).value=v.kind==='preset'?v.key:v.kind;
  $('zh'+suffix).value=v.kind==='custom'?v.zh:'';$('en'+suffix).value=v.kind==='custom'?v.en||'':''
 }
 function update(){
  const lng=$('lang').value,rel=s.kind==='relation',a=$('action').checked,c=$('view').checked,from=$('from').value,to=$('to').value,v=value();
  const rm=previous&&!a&&!c, bad=!previous&&!a&&!c?'选择动作或机位。':!rm&&rel&&(from===''||to===''||from===to)?'请选择两个不同的人物。':!rm&&!rel&&a&&from===''?'请为动作选择人物。':!rm&&[v,v?.support].some(o=>o?.kind==='custom'&&!o.zh)?'请填写替换后的物品名，或改回原来的选项。':'';
  const fill=t=>rel?t.replace(/\{(from|to)\}/g,(_,k)=>(lng==='zh'?'人物 ':'Person ')+who(k==='from'?from:to)):t;
  $('preview').textContent=bad?'':[a?fill(sentence(s,v,lng)):'',c?fill(sentence(s,v,lng,true)):''].filter(Boolean).join('\n');
  const otherCamera=c&&!rel&&records.some(r=>r.view&&r!==previous&&r.from!==Number(from));
  $('msg').textContent=bad||(rm?'将移除这一条选择。':[v,v?.support].some(o=>o?.kind==='custom'&&!o.en)&&lng==='en'?'英文未填，将保留中文物品名。':otherCamera?'整幅画面只用一个机位。保存后，新机位会替换原来的机位。':'');
  $('copy').disabled=!!bad||!a&&!c;$('add').disabled=!!bad;$('add').textContent=rm?'移除这项':previous?'保存修改':'加入已选';
  $('slot-l').hidden=!s.slot;$('custom').hidden=v?.kind!=='custom';$('second').hidden=!s.support;$('custom2').hidden=v?.support?.kind!=='custom'
 }
 function choose(record,owner){
  previous=record||null;const rel=s.kind==='relation',several=list.length>2;
  for(const select of [$('from'),$('to')]){select.replaceChildren(...list.map(p=>new Option('人物 '+p.label+(p.added?'（加入时新建）':''),p.id)));if(rel&&several)select.add(new Option('请选择',''),0)}
  if(!rel&&previous?.from===null)$('from').add(new Option('全图机位（未绑定人物）',''),0);
  $('from').value=previous?.from===null?'':String(previous?.from??owner??(rel?(several?'':list[0].id):person()));
  $('to').value=String(previous?.to??(rel&&!several?list[1].id:''));
  $('action').checked=previous?.action??true;$('view').checked=previous?.view??false;
  if(s.slot){const v=previous?.slot||defaultSlot(s);setChoice(s,'slot','',v);if(s.support){$('second').firstElementChild.firstElementChild.textContent=s.support.slotLabel;setChoice(s.support,'support','2',v.support||defaultSlot(s.support))}}
  update()
 }
 function open(id,{owner,to,focus}={}){
  s=specs.find(x=>x.row===id);if(!s)return;const rel=s.kind==='relation';list=[...draft().people];
  if(rel&&list.length===1)list.push({id:draft().nextPerson,label:labelPerson(draft().nextPerson),added:true});
  records=bindings(draft(),s);$('title').textContent=s.label;$('lang').value=lang();
  $('binding-l').hidden=!records.length;$('binding').replaceChildren(...records.map((r,i)=>new Option((r.from===null?'全图':('人物 '+who(r.from)))+(rel?(s.mode==='mutual'?' ↔ ':' → ')+'人物 '+who(r.to):'')+' · '+[r.action?'动作':'',r.view?'机位':''].filter(Boolean).join('和'),i)),new Option(rel?'＋ 新增另一组人物':'＋ 加给其他人物','new'));
  const i=records.findIndex(r=>r.from===(owner===undefined?person():owner)&&(to===undefined||r.to===to));const selected=records[i<0?0:i];$('binding').value=selected?String(records.indexOf(selected)):'new';
  $('from-caption').textContent=rel?'对应图中 A':'对应人物';$('other').hidden=!rel;$('slot-l').firstElementChild.textContent=s.slotLabel||'';
  choose(selected,owner);if(!dlg.open)dlg.showModal();if(focus==='en'||focus==='en2')$(focus).focus()
 }
 window.addEventListener('atlas:pose',e=>open(e.detail?.id,e.detail));
 document.addEventListener('click',e=>{const el=e.target.closest('[data-inspect]');if(!el)return;const at=draft().items.find(i=>el.dataset.inspect===i.person+':'+i.id);if(!at)return;const m=specs.find(x=>[x.id,x.camera.id].includes(at.id));if(!m)return;e.preventDefault();e.stopImmediatePropagation();open(m.row,{owner:'poseOwner' in at?(draft().people.some(p=>p.id===at.poseOwner)?at.poseOwner:null):at.person})},true);
 $('binding').onchange=()=>choose($('binding').value==='new'?null:records[Number($('binding').value)]);
 for(const id of ['action','view','to','from','lang','slot','support','zh','en','zh2','en2'])$(id)[/^(zh|en)2?$/.test(id)?'oninput':'onchange']=update;
 $('copy').onclick=async()=>{try{await navigator.clipboard.writeText($('preview').textContent);$('msg').textContent='已复制。'}catch{const r=document.createRange();r.selectNodeContents($('preview'));getSelection().removeAllRanges();getSelection().addRange(r);$('msg').textContent='已选中文字，可手动复制。'}};
 $('add').onclick=()=>{const d=structuredClone(draft()),rel=s.kind==='relation';if(rel&&d.people.length===1){d.people.push({id:d.nextPerson,label:labelPerson(d.nextPerson)});d.nextPerson++}
  try{const changed=savePose(d,s,{person:$('from').value===''?null:Number($('from').value),to:Number($('to').value),action:$('action').checked,view:$('view').checked,slot:value()},previous);
   if(changed)commit('保存姿态',()=>Object.assign(draft(),d));dlg.close();notify(changed?'姿态选择已保存。':'已保留原选择。')
  }catch(err){$('msg').textContent=err.message}
 }
}

