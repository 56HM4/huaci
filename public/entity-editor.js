import {attributeFields,objectTypes,targetKey,targetLabel,valueIn,fieldAllowed,deletionImpact,deleteEntity,relationKey} from './draft-entities.js';
import {blockers,relationBlockers} from './conflicts.js';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const presets={
 identity:[['女性','woman'],['男性','man'],['中性外观','androgynous appearance']],
 age:[['婴儿','baby'],['幼儿','toddler'],['儿童','child'],['青少年','teenager'],['青年成年人','young adult'],['中年人','middle-aged adult'],['老年人','older adult']],
 'skin-depth':[['浅','light skin'],['较浅','light-medium skin'],['中等','medium skin'],['较深','medium-dark skin'],['深','dark skin']],
 'skin-undertone':[['冷底色','cool undertone'],['暖底色','warm undertone'],['中性底色','neutral undertone'],['橄榄底色','olive undertone']],
 'hair-color':[['黑色','black'],['深棕色','dark brown'],['浅棕色','light brown'],['金色','blonde'],['红棕色','auburn'],['灰色','gray'],['白色','white'],['粉色','pink'],['蓝色','blue'],['紫色','purple']],
 'eye-color':[['深棕色','dark brown'],['浅棕色','light brown'],['琥珀色','amber'],['蓝色','blue'],['绿色','green'],['灰色','gray']],
 color:[['红色','red'],['橙色','orange'],['黄色','yellow'],['绿色','green'],['蓝色','blue'],['紫色','purple'],['粉色','pink'],['棕色','brown'],['黑色','black'],['白色','white'],['灰色','gray']],
 pattern:[['纯色','solid color'],['条纹','stripes'],['格纹','checks'],['波点','polka dots'],['花卉印花','floral print']],
 sleeve:[['无袖','sleeveless'],['短袖','short sleeves'],['长袖','long sleeves']],length:[['短','short'],['中等长度','medium length'],['长','long']],
 direction:[['画面左侧','left of the frame'],['画面右侧','right of the frame'],['画面上方','top of the frame'],['画面下方','bottom of the frame'],['画面中央','center of the frame'],['人物自身左侧',"the person's own left"],['人物自身右侧',"the person's own right"]]
};
const objectPresets={garment:[['针织衫','sweater'],['衬衫','shirt'],['长裤','trousers'],['连衣裙','dress'],['皮鞋','leather shoes']],accessory:[['耳环','earrings'],['项链','necklace'],['手链','bracelet'],['帽子','hat']],aid:[['轮椅','wheelchair'],['手杖','cane'],['助听器','hearing aid'],['义肢','prosthesis']],prop:[['一本书','a book'],['杯子','cup'],['笔','pen'],['手机','phone'],['花束','bouquet']],text:[['标题','heading'],['副标题','subheading'],['说明文字','caption']]};
const colorSamples={'skin-depth':['#f3d8c5','#dfb899','#bd8e6b','#946548','#603e2d'],'skin-undertone':['#d8b2ac','#d6ab80','#cbb095','#b9aa7c'],'hair-color':['#242124','#452c24','#98714b','#dfc074','#823f2f','#8a8581','#eeeae4','#de9eaf','#527dab','#876394'],'eye-color':['#493125','#9a754b','#bd8832','#5a88ad','#62836b','#8c9399'],color:['#be3643','#df8832','#e5c246','#44825a','#4b77ac','#825ca5','#da8da6','#8a6047','#292929','#f7f5ef','#909396']};
const partsFor=type=>type==='garment'?['上装','下装','连体','外套','鞋']:type==='accessory'?['眼部','耳部','颈部','头部','手部','手腕','背部','肩部']:[];
const uniqueId=prefix=>prefix+'_'+crypto.randomUUID();
export function installEntityEditor({getDraft,commit,map,inspect,getPerson}){
 const dialog=document.createElement('dialog');dialog.id='entity-editor';dialog.setAttribute('aria-labelledby','entity-editor-title');document.body.append(dialog);
 let materialSaved=null,createdMaterial=null;
 let work,target,tab='details',origin,initial,existingIssues,requestedTerm=null,objectTerm=null,returnToSelection=false,relationResume=null;
 let initialFields,exitFocus;
 const $=s=>dialog.querySelector(s),label=t=>targetLabel(t,work,map),options=(pairs,value)=>pairs.map(([id,text])=>`<option value="${esc(id)}" ${id===value?'selected':''}>${esc(text)}</option>`).join('');
 const currentPerson=()=>target?.kind==='person'?target.id:target?.kind==='object'?(work.objects.find(o=>o.id===target.id)?.person??getPerson()):getPerson();
 const personOptions=value=>options(work.people.map(p=>[String(p.id),'人物 '+p.label]),String(value));
 const targets=()=>[{kind:'scene'},...work.people.map(p=>({kind:'person',id:p.id})),...work.objects.map(o=>({kind:'object',id:o.id}))];
 const error=message=>{$('#entity-error').textContent=message;$('#entity-error').focus();};
 function impactText(hit){return `${hit.items.length} 项词条、${hit.objects.length} 个物品、${hit.attributes.length} 项设置、${hit.relations.length} 条关系和 ${hit.panels.length} 格内容`;}
 // Form edits can still be in the controls, before flush() copies them into the working draft.
 const fieldValues=()=>JSON.stringify([...dialog.querySelectorAll('.entity-body input,.entity-body select:not(#entity-target):not([data-preset])')].map(el=>el.value));
 const markFields=()=>{initialFields=fieldValues();};
 function resumeEditing(){
  const prompt=$('[data-exit-prompt]');if(!prompt)return;
  prompt.remove();for(const node of dialog.children)node.hidden=false;
  dialog.setAttribute('aria-labelledby','entity-editor-title');
  (exitFocus?.isConnected?exitFocus:$('[data-cancel]')).focus();
 }
 function requestExit(){
  if($('[data-exit-prompt]')){resumeEditing();return false;}
  if(JSON.stringify(work)===initial&&fieldValues()===initialFields){dialog.close();return true;}
  exitFocus=document.activeElement;for(const node of dialog.children)node.hidden=true;
  const prompt=document.createElement('section');prompt.dataset.exitPrompt='';prompt.className='entity-body';
  prompt.innerHTML='<h2 id="entity-exit-title">放弃未保存的更改？</h2><p>选「继续编辑」可保留刚才的输入。</p><div class="entity-actions"><button data-discard>放弃更改</button><button class="primary" data-resume>继续编辑</button></div>';
  dialog.setAttribute('aria-labelledby','entity-exit-title');
  dialog.append(prompt);$('[data-resume]').focus();return false;
 }
 function render(){
  dialog.setAttribute('aria-labelledby','entity-editor-title');
  const relationTerms=[...map.values()].filter(t=>t.relation&&!t.hidden);
  dialog.innerHTML=`<header class="entity-heading"><h2 id="entity-editor-title">人物与物品</h2><button data-cancel aria-label="取消编辑">×</button></header><div class="entity-tabs"><button data-tab="details" aria-pressed="${tab==='details'}">对象属性</button>${relationTerms.length?`<button data-tab="relations" aria-pressed="${tab==='relations'}">人物关系</button>`:''}<button data-tab="panels" aria-pressed="${tab==='panels'}">多格画面</button></div><div class="entity-body"></div><p id="entity-error" role="alert" tabindex="-1"></p><footer class="entity-actions"><small>编辑中 · 保存设置后生效</small><button data-cancel>取消</button><button data-save class="primary">保存设置</button></footer>`;
  if(tab==='details')renderDetails();else if(tab==='relations')renderRelations(relationTerms);else if(tab==='selection')renderSelection();else renderPanels();
  markFields();
 }
 function renderDetails(){
  const o=target.kind==='object'?work.objects.find(o=>o.id===target.id):null,p=target.kind==='person'?work.people.find(p=>p.id===target.id):null;
  $('.entity-body').innerHTML=`<div class="entity-target"><label>当前对象<select id="entity-target">${options(targets().map(t=>[targetKey(t),label(t)]),targetKey(target))}</select></label><button data-new-person>＋ 人物</button><button data-new-object>＋ 衣物或物品</button></div>${p?`<div class="entity-row"><label>人物名称<input id="person-label" maxlength="30" value="${esc(p.label)}"></label><label>参与画面<select id="person-scene">${options([['','不指定'],['yes','明确参与画面'],['no','仅保留人物记录']],p.inScene===undefined?'':p.inScene?'yes':'no')}</select></label><button data-delete-entity ${work.people.length===1?'disabled':''}>移除人物</button></div>`:o?`<div class="entity-row"><label>名称${o.termId?`<span>${esc(map.get(o.termId)?.zh)}</span>`:`<input id="object-name" maxlength="200" value="${esc(o.name?.zh||o.name?.en)}">`}</label>${!o.termId?`<details><summary>英文名称（可空）</summary><input id="object-en" aria-label="英文名称" maxlength="200" value="${esc(o.name?.en)}"></details>`:''}<button data-delete-entity>移除对象</button></div><div class="entity-row"><label>所属人物<select id="object-owner">${['garment','accessory','aid'].includes(o.type)?'':'<option value="">不属于某个人 / 共享物品</option>'}${personOptions(o.person)}</select></label>${partsFor(o.type).length?`<label>部位<select id="object-part">${options([...new Set(['',...partsFor(o.type),o.part||''])].map(v=>[v,v||'不指定']),o.part||'')}</select></label>`:''}${o.type==='garment'?`<label>层次<select id="object-layer">${options([...new Set(['','内层','外层',o.layer||''])].map(v=>[v,v||'不指定']),o.layer||'')}</select></label>`:''}</div>`:''}<div class="entity-fields">${attributeFields.filter(f=>fieldAllowed(f[0],target,work)).map(([key,name])=>{const a=work.attributes.find(a=>a.key===key&&targetKey(a.target)===targetKey(target));return `<section class="entity-field"><label for="attr-${key}">${esc(name)}</label>${presets[key]&&!colorSamples[key]?`<select data-preset="${key}" aria-label="${esc(name)}常用值"><option value="">选择常用值</option>${presets[key].map(([zh],i)=>`<option value="${i}">${esc(zh)}</option>`).join('')}</select>`:''}${colorSamples[key]?`<div class="entity-swatches" role="group" aria-label="${esc(name)}色样">${presets[key].map(([zh],i)=>`<button type="button" data-swatch="${key}" data-value="${i}" aria-label="${esc(zh)}" title="${esc(zh)}" aria-pressed="${a?.value.zh===zh}" style="--swatch:${colorSamples[key][i]}"><i aria-hidden="true"></i><span>${esc(zh)}</span></button>`).join('')}</div>`:''}<input id="attr-${key}" data-attr="${key}" data-lang="zh" value="${esc(a?.value.zh||'')}" maxlength="2000" placeholder="选填或自行输入"><details><summary>英文原文（自填不自动翻译）</summary><input data-attr="${key}" data-lang="en" aria-label="${esc(name)}英文原文" value="${esc(a?.value.en||'')}" maxlength="2000"></details></section>`;}).join('')}</div>`;
  for(const field of dialog.querySelectorAll('.entity-field')){
   const zh=field.querySelector('[data-lang=zh]'),en=field.querySelector('[data-lang=en]'),key=zh.dataset.attr;
   if(!presets[key])continue;
   const custom=document.createElement('details'),summary=document.createElement('summary');summary.textContent='自定义…';
   const match=presets[key].findIndex(([z,e])=>z===zh.value&&e===en.value);
   custom.open=!!(zh.value||en.value)&&match<0;custom.append(summary,zh,en.closest('details'));field.append(custom);
   const select=field.querySelector('select');if(select){select.options[0].text='不指定';select.value=match<0?'':String(match);select.add(new Option('自定义…','custom'));if(custom.open)select.value='custom';}
  }
  const common=target.kind==='person'?['identity','age','hair-color','eye-color']:target.kind==='object'?['color','pattern','text','literal']:['direction','literal'];
  const main=$('.entity-fields'),extra=[...main.querySelectorAll('.entity-field')].filter(el=>!common.includes(el.querySelector('[data-attr]').dataset.attr));
  if(extra.length){const more=document.createElement('details'),sum=document.createElement('summary'),fields=document.createElement('div');sum.textContent='更多属性';fields.className='entity-fields';more.open=extra.some(el=>[...el.querySelectorAll('[data-attr]')].some(v=>v.value.trim()));fields.append(...extra);more.append(sum,fields);main.after(more);}
 }
 function flush(){
  if(fieldValues()===initialFields)return true;
  if(tab==='details'){
   const p=target.kind==='person'?work.people.find(p=>p.id===target.id):null,o=target.kind==='object'?work.objects.find(o=>o.id===target.id):null;
   if(p&&$('#person-label')){if(!$('#person-label').value.trim()){error('人物名称不能为空。');return false;}p.label=$('#person-label').value.trim();const scene=$('#person-scene').value;if(scene==='')delete p.inScene;else p.inScene=scene==='yes';}
   if(o&&!o.termId&&$('#object-name')){if(!$('#object-name').value.trim()){error('对象名称不能为空。');return false;}o.name={zh:$('#object-name').value,...($('#object-en').value.trim()?{en:$('#object-en').value}:{})};}
   if(o&&$('#object-owner')){const owner=$('#object-owner').value;if(owner==='')delete o.person;else o.person=Number(owner);for(const key of ['part','layer'])if($('#object-'+key)){const value=$('#object-'+key).value;if(value)o[key]=value;else delete o[key];}if(o.person!==undefined)for(const item of work.items)if(item.target?.kind==='object'&&item.target.id===o.id&&map.get(item.id)?.category==='person')item.person=o.person;}
   for(const [key] of attributeFields.filter(f=>fieldAllowed(f[0],target,work))){const zh=$(`[data-attr="${key}"][data-lang="zh"]`).value,en=$(`[data-attr="${key}"][data-lang="en"]`).value;work.attributes=work.attributes.filter(a=>!(a.key===key&&targetKey(a.target)===targetKey(target)));if(zh.trim()||en.trim())work.attributes.push({key,target:{...target},value:{...(zh.trim()?{zh}:{}),...(en.trim()?{en}:{})}});}
  }else if(tab==='panels')for(const p of work.panels){const row=$(`[data-panel="${p.id}"]`);if(!row)continue;const person=row.querySelector('select').value;if(person==='')delete p.person;else p.person=Number(person);const zh=row.querySelector('[data-panel-lang="zh"]').value,en=row.querySelector('[data-panel-lang="en"]').value;p.content={...(zh.trim()?{zh}:{}),...(en.trim()?{en}:{})};if(!Object.keys(p.content).length)delete p.content;}
  return true;
 }
 function newObject(type='garment'){
  $('.entity-body').innerHTML=`<h3>添加衣物或物品</h3><div class="entity-fields"><label>类型<select id="new-object-type">${options(Object.entries(objectTypes),type)}</select></label><label>所属人物<select id="new-object-person"><option value="">不属于某个人 / 共享物品</option>${personOptions(['garment','accessory','aid'].includes(type)?currentPerson():undefined)}</select></label><label>常用名称<select id="new-object-preset"><option value="">选择或自行填写</option>${objectPresets[type].map(([zh],i)=>'<option value="'+i+'">'+esc(zh)+'</option>').join('')}</select></label><label>名称<input id="new-object-name" maxlength="200" placeholder="例如：针织衫、一本书"></label><details><summary>英文名称（可空）</summary><input id="new-object-en" aria-label="英文名称" maxlength="200"></details><label>部位<select id="new-object-part">${options(['','上装','下装','连体','外套','鞋','耳部','颈部','头部','手腕','背部'].map(v=>[v,v||'不指定']),'')}</select></label><label>层次<select id="new-object-layer">${options(['','内层','外层'].map(v=>[v,v||'不指定']),'')}</select></label></div><div class="entity-actions"><button data-abort-object>取消添加</button><button data-create-object>添加对象</button></div>`;
  updateObjectFields();
  if(returnToSelection||relationResume)$('#new-object-type').disabled=true;
  if(objectTerm){$('#new-object-type').disabled=true;$('#new-object-preset').parentElement.hidden=true;$('#new-object-name').value=objectTerm.zh;$('#new-object-en').value=objectTerm.en;$('#new-object-name').readOnly=true;$('#new-object-en').readOnly=true;$('#new-object-part').value=objectTerm.objectDefinition.part||'';$('#new-object-layer').value=objectTerm.objectDefinition.layer||'';$('#new-object-person').focus();}else $('#new-object-name').focus();markFields();
 }
 function updateObjectFields(){const type=$('#new-object-type').value,owned=['garment','accessory','aid'].includes(type);const parts=partsFor(type);$('#new-object-part').innerHTML=options(['',...parts].map(v=>[v,v||'不指定']),'');$('#new-object-part').parentElement.hidden=!parts.length;$('#new-object-layer').parentElement.hidden=type!=='garment';if(type!=='garment')$('#new-object-layer').value='';if(owned&&$('#new-object-person').value==='')$('#new-object-person').value=String(currentPerson());if(!owned)$('#new-object-person').value='';}
 function renderSelection(preferred){
  const t=requestedTerm,action=!!t.action,objects=work.objects.filter(o=>action?o.type==='prop':t.targetTypes?.includes(o.type)&&(!t.targetParts||!o.part||t.targetParts.includes(o.part)));
  $('.entity-body').innerHTML=`<h3>${esc(t.zh)}</h3><p>${action?'选出做动作的人和用到的物品。':'只改下方选中的对象，不影响整个人物或画面。'}</p><div class="entity-fields">${action?`<label>人物<select id="selection-person">${personOptions(currentPerson())}</select></label>`:''}<label>作用对象<select id="selection-object"><option value="">请选择</option>${options(objects.map(o=>[o.id,label({kind:'object',id:o.id})]),preferred||objects[0]?.id)}</select></label></div><div class="entity-actions"><button data-selection-new-object>＋ 新建${action?'物品':t.targetTypes?.includes('garment')?'衣物':'文字块'}</button><button data-select-term>加入这项表达</button></div>`;
 }
 function renderRelations(terms){
  $('.entity-body').innerHTML=`<div class="entity-list">${work.relations.map(r=>`<div><span>${esc(label({kind:'person',id:r.from}))} ${r.mode==='mutual'?'↔':'→'} ${esc(label({kind:'person',id:r.to}))} · ${esc(map.get(r.termId)?.zh)}${r.object?' · '+esc(label({kind:'object',id:r.object})):''}</span><button data-delete-relation="${r.id}">移除</button></div>`).join('')}</div><h3>添加关系</h3><div class="entity-fields"><label>关系<select id="relation-term">${options(terms.map(t=>[t.id,t.zh]),terms[0]?.id)}</select></label><label>发起人物<select id="relation-from">${personOptions(currentPerson())}</select></label><label>接收人物<select id="relation-to">${personOptions(work.people.find(p=>p.id!==currentPerson())?.id)}</select></label><label>方式<select id="relation-mode"></select></label><label id="relation-object-label">共享物品<select id="relation-object"><option value="">不使用物品</option>${options(work.objects.filter(o=>o.type==='prop').map(o=>[o.id,label({kind:'object',id:o.id})]),'')}</select></label></div><div class="entity-actions"><button data-relation-person>＋ 人物</button><button data-relation-object>＋ 共享物品</button><button data-create-relation>添加关系</button></div>`;
  updateRelationModes();
 }
 function updateRelationModes(){const t=map.get($('#relation-term').value);$('#relation-mode').innerHTML=options((t?.relation?.modes||[]).map(m=>[m,m==='mutual'?'相互':'发起 → 接收']),t?.relation?.modes[0]);const uses=!!t?.relation?.requiresObject||Object.values(t?.relation?.output||{}).some(pair=>Object.values(pair).some(v=>v.includes('{object}')));$('#relation-object-label').hidden=!uses;$('[data-relation-object]').hidden=!uses;if(!uses)$('#relation-object').value='';}
 function relationForm(){return Object.fromEntries(['term','from','to','mode','object'].map(k=>[k,$('#relation-'+k).value]));}
 function restoreRelation(values){tab='relations';render();$('#relation-term').value=values.term;updateRelationModes();for(const k of ['from','to','mode','object'])$('#relation-'+k).value=values[k];markFields();}
 function addPerson(){if(work.people.length>=26){error('最多26个人物记录。');return null;}const id=work.nextPerson++;work.people.push({id,label:id<26?String.fromCharCode(65+id):String(id+1)});return id;}
 function renderPanels(){
  $('.entity-body').innerHTML=`${requestedTerm?.panelPreset?`<section class="panel-preset"><h3>${esc(requestedTerm.zh)}</h3><label>引用人物<select id="panel-person">${personOptions(currentPerson())}</select></label>${requestedTerm.panelPreset==='three-views'?'':`<label>格数<input id="panel-count" type="number" min="1" max="24" value="${requestedTerm.panelPreset==='expressions'?4:3}"></label>`}<button data-apply-panel-preset>建立${requestedTerm.panelPreset==='three-views'?'正侧背三格':'空白画格'}</button></section>`:''}<p>每格分别填写。同一个人可以出现在多格里，不用重复创建。</p><div class="entity-list">${work.panels.map((p,i)=>`<section data-panel="${p.id}"><h3>第 ${i+1} 格${p.view?' · '+({front:'正面',side:'侧面',back:'背面'}[p.view]):''}</h3><label>人物<select><option value="">不指定人物</option>${personOptions(p.person)}</select></label><label>内容<input data-panel-lang="zh" value="${esc(p.content?.zh)}" maxlength="2000"></label><details><summary>英文原文</summary><input data-panel-lang="en" value="${esc(p.content?.en)}" maxlength="2000" aria-label="第${i+1}格英文内容"></details><button data-delete-panel="${p.id}">移除此格</button></section>`).join('')}</div><div class="entity-actions"><button data-new-panel>＋ 一格</button><button data-three-views>添加当前人物的正侧背三视图</button></div>`;
 }
 dialog.addEventListener('input',e=>{const key=e.target.dataset.attr;if(key){const select=e.target.closest('.entity-field')?.querySelector('select[data-preset]');if(select)select.value='custom';}if(key&&e.target.dataset.lang==='zh')for(const b of dialog.querySelectorAll(`[data-swatch="${key}"]`))b.setAttribute('aria-pressed',presets[key][Number(b.dataset.value)][0]===e.target.value);});
 dialog.addEventListener('change',e=>{
  if(e.target.id==='entity-target'){const key=e.target.value;if(!flush())return;target=targets().find(t=>targetKey(t)===key);render();}
  if(e.target.dataset.preset){const key=e.target.dataset.preset,input=$(`[data-attr="${key}"][data-lang="zh"]`),custom=input.closest('details');
   if(e.target.value==='custom'){custom.open=true;input.focus();return;}
   const pair=presets[key][e.target.value]||['',''];input.value=pair[0];$(`[data-attr="${key}"][data-lang="en"]`).value=pair[1];custom.open=false;}
  if(e.target.id==='relation-term')updateRelationModes();
  if(e.target.id==='new-object-type'){const type=e.target.value;$('#new-object-preset').innerHTML='<option value="">选择或自行填写</option>'+objectPresets[type].map(([zh],i)=>'<option value="'+i+'">'+esc(zh)+'</option>').join('');updateObjectFields();}
  if(e.target.id==='new-object-preset'&&e.target.value!==''){const type=$('#new-object-type').value,index=Number(e.target.value),[zh,en]=objectPresets[type][index];$('#new-object-name').value=zh;$('#new-object-en').value=en;if(type==='garment')$('#new-object-part').value=['上装','上装','下装','连体','鞋'][index];}
 });
 dialog.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled)return;
  if(b.hasAttribute('data-resume')){resumeEditing();return;}
  if(b.hasAttribute('data-discard')){dialog.close();return;}
  if(b.dataset.swatch){const key=b.dataset.swatch,clear=b.getAttribute('aria-pressed')==='true',[zh,en]=clear?['','']:presets[key][Number(b.dataset.value)];for(const [lang,value] of [['zh',zh],['en',en]])$(`[data-attr="${key}"][data-lang="${lang}"]`).value=value;for(const button of dialog.querySelectorAll(`[data-swatch="${key}"]`))button.setAttribute('aria-pressed',!clear&&button===b);b.closest('.entity-field').querySelector('details').open=false;return;}
  if(b.hasAttribute('data-cancel')){dialog.close();return;}
  if(b.hasAttribute('data-save')){if(tab==='selection'){error('请先加入这项表达，或取消编辑。');return;}if($('[data-confirm-delete]')){error('请先确认移除或保留对象。');return;}if($('#new-object-name')){error('请先添加对象，或取消添加。');return;}if(!flush())return;if(JSON.stringify(work)===initial){dialog.close();return;}const report=inspect(work),newIssues=report.issues.filter(x=>!existingIssues.has(x));if(newIssues.length){error(newIssues.join('；'));return;}commit('修改人物与物品',()=>Object.assign(getDraft(),report.draft));if(createdMaterial&&report.draft.objects.some(o=>o.id===createdMaterial))materialSaved?.(createdMaterial);dialog.close();return;}
  if(b.dataset.tab){if($('[data-confirm-delete]')){error('请先确认移除或保留对象。');return;}if($('#new-object-name')){error('请先添加对象，或取消添加。');return;}if(!flush())return;tab=b.dataset.tab;render();return;}
  if(b.hasAttribute('data-new-object')){if(flush())newObject();return;}
  if(b.hasAttribute('data-abort-object')){objectTerm=null;if(relationResume){const values=relationResume;relationResume=null;restoreRelation(values);return;}if(returnToSelection){tab='selection';returnToSelection=false;}render();return;}
  if(b.hasAttribute('data-create-object')){const type=$('#new-object-type').value,owner=$('#new-object-person').value,name=$('#new-object-name').value;if(!name.trim()){error('请填写对象名称。');return;}if(['garment','accessory','aid'].includes(type)&&owner===''){error('请指定这个衣物或器具属于谁。');return;}const id=uniqueId('object');if(materialSaved&&type!=='text')createdMaterial=id;work.objects.push({id,type,...(owner!==''?{person:Number(owner)}:{}),...(objectTerm?{termId:objectTerm.id}:{name:{zh:name,...($('#new-object-en').value.trim()?{en:$('#new-object-en').value}:{})}}),...Object.fromEntries(['part','layer'].filter(k=>$('#new-object-'+k).value).map(k=>[k,$('#new-object-'+k).value]))});target={kind:'object',id};objectTerm=null;if(relationResume){const values={...relationResume,object:id};relationResume=null;restoreRelation(values);return;}if(returnToSelection){returnToSelection=false;tab='selection';render();renderSelection(id);markFields();}else{tab='details';render();}return;}
  if(b.hasAttribute('data-selection-new-object')){returnToSelection=true;objectTerm=null;newObject(requestedTerm.action?'prop':requestedTerm.targetTypes.includes('garment')?'garment':'text');return;}
  if(b.hasAttribute('data-select-term')){const object=work.objects.find(o=>o.id===$('#selection-object').value);if(!object){error('请选择或新建实际对象。');return;}const t=requestedTerm,p=t.action?Number($('#selection-person').value):object.person??getPerson(),item={id:t.id,person:p,zh:t.zh,en:t.en,...(t.action?{object:object.id}:{target:{kind:'object',id:object.id}})};if(work.items.some(x=>x.id===item.id&&x.person===item.person&&(t.action?x.object===object.id:x.target?.id===object.id))){error('这个对象已经有这项表达。');return;}if(blockers(work.items,item).length){error('与这个对象的已有选择冲突，请先修改已有选择。');return;}work.items.push(item);target=t.action?{kind:'person',id:p}:{kind:'object',id:object.id};tab='details';render();return;}
  if(b.hasAttribute('data-new-person')){if(!flush())return;const id=addPerson();if(id===null)return;target={kind:'person',id};render();return;}
  if(b.hasAttribute('data-relation-person')){const values=relationForm(),id=addPerson();if(id===null)return;values.to=String(id);restoreRelation(values);return;}
  if(b.hasAttribute('data-relation-object')){relationResume=relationForm();objectTerm=null;newObject('prop');return;}
  if(b.hasAttribute('data-apply-panel-preset')){if(!flush())return;const t=requestedTerm,person=Number($('#panel-person').value),count=t.panelPreset==='three-views'?3:Number($('#panel-count').value);if(!Number.isInteger(count)||count<1||count>24){error('格数请填1到24的整数。');return;}if(!work.items.some(x=>x.id===t.id))work.items.push({id:t.id,person,zh:t.zh,en:t.en});for(let i=0;i<count;i++)work.panels.push({id:uniqueId('panel'),person,...(t.panelPreset==='three-views'?{view:['front','side','back'][i]}:{})});requestedTerm=null;render();return;}
  if(b.hasAttribute('data-delete-entity')){if(!flush())return;const hit=deletionImpact(work,target,map);$('.entity-body').innerHTML=`<h3>移除${esc(label(target))}？</h3><p>同时移除 ${impactText(hit)}。保存后仍可一次撤销恢复。</p><button data-abort-object>保留</button><button data-confirm-delete>确认移除</button>`;markFields();return;}
  if(b.hasAttribute('data-confirm-delete')){deleteEntity(work,target,map);target={kind:'person',id:work.people[0].id};render();return;}
  if(b.hasAttribute('data-create-relation')){const r={id:uniqueId('relation'),termId:$('#relation-term').value,from:Number($('#relation-from').value),to:Number($('#relation-to').value),mode:$('#relation-mode').value,...($('#relation-object').value?{object:$('#relation-object').value}:{})};if(r.from===r.to){error('发起与接收请选择不同人物。');return;}if(map.get(r.termId).relation.requiresObject&&!r.object){error('请选择实际传递的共享物品。');return;}if(work.relations.some(x=>relationKey(x)===relationKey(r))){error('这条关系已经存在。');return;}if(relationBlockers(work.relations,r).length){error('这对人物已有相反站位，请先移除原关系。');return;}work.relations.push(r);render();return;}
  if(b.dataset.deleteRelation){work.relations=work.relations.filter(r=>r.id!==b.dataset.deleteRelation);render();return;}
  if(b.hasAttribute('data-new-panel')){if(!flush())return;work.panels.push({id:uniqueId('panel')});render();return;}
  if(b.hasAttribute('data-three-views')){if(!flush())return;for(const view of ['front','side','back'])work.panels.push({id:uniqueId('panel'),person:currentPerson(),view});render();return;}
  if(b.dataset.deletePanel){if(!flush())return;work.panels=work.panels.filter(p=>p.id!==b.dataset.deletePanel);render();}
 });
 dialog.addEventListener('cancel',e=>{e.preventDefault();requestExit();});
 dialog.addEventListener('close',()=>{(origin?.isConnected?origin:document.querySelector('#edit-entities'))?.focus();});
 return {requestExit,open(initialTarget={kind:'person',id:getPerson()}){materialSaved=null;createdMaterial=null;requestedTerm=null;objectTerm=null;returnToSelection=false;relationResume=null;origin=document.activeElement;work=structuredClone(getDraft());existingIssues=new Set(inspect(work).issues);initial=JSON.stringify(work);target=initialTarget;tab='details';render();dialog.showModal();},openOutputField(note){
  this.open(note.target);
  if(note.field==='panel'){tab='panels';render();}
  const selector=note.field==='panel'?'[data-panel="'+CSS.escape(note.key)+'"] [data-panel-lang="en"]':note.field==='attr'?'[data-attr="'+CSS.escape(note.key)+'"][data-lang="en"]':note.field==='object-name'?'#object-en':'#person-label';
  const input=$(selector);
  for(let d=input?.closest('details');d;d=d.parentElement?.closest('details'))d.open=true;
  input?.focus();
 },openNewObject(saved){this.open();materialSaved=saved;newObject('garment');},openTerm(term){this.open();requestedTerm=term;if(term.panelPreset){tab='panels';render();}else if(term.relation){tab='relations';render();$('#relation-term').value=term.id;updateRelationModes();markFields();}else if(term.objectDefinition){objectTerm=term;newObject(term.objectDefinition.type);}else if(term.action||term.targetTypes){tab='selection';render();}},openRelations(){this.open();tab='relations';render();},openSetting(setting){const existing=getDraft().objects.find(o=>o.type===setting.target);const initialTarget=existing?{kind:'object',id:existing.id}:setting.target==='scene'?{kind:'scene'}:{kind:'person',id:getPerson()};this.open(initialTarget);if(setting.target==='panels'){tab='panels';render();}else if(Object.hasOwn(objectTypes,setting.target)&&!existing)newObject(setting.target);else if(setting.field)requestAnimationFrame(()=>{const input=$('[data-attr="'+setting.field+'"][data-lang="zh"]');for(let d=input?.closest('details');d;d=d.parentElement?.closest('details'))d.open=true;input?.focus();});}};
}
