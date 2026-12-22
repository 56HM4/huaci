import {DRAFT_KEY} from './draft-store.js';
export const RECOVERY_LIMIT=20;
export const RECOVERY_BYTES=512*1024;

export class RecentDraftStore{
 constructor(storage,baseKey=DRAFT_KEY,{now=()=>new Date(),makeId=()=>crypto.randomUUID()}={}){this.storage=storage;this.baseKey=baseKey;this.key=baseKey+':recent:v1';this.expected=undefined;this.legacyExpected=undefined;this.entries=[];this.now=now;this.makeId=makeId;this.error='';}
 snapshot(){try{const raw=this.storage.getItem(this.key);let entries=[],legacyRaw=null,activeId;
  if(raw!==null){const bank=JSON.parse(raw);if(bank.version!==1||!Array.isArray(bank.drafts)||bank.drafts.length>3)throw Error('最近草稿列表格式无效');const ids=new Set();for(const entry of bank.drafts){if(!entry||typeof entry.id!=='string'||!entry.id||ids.has(entry.id)||typeof entry.raw!=='string'||typeof entry.modifiedAt!=='string'||!Number.isFinite(Date.parse(entry.modifiedAt)))throw Error('最近草稿记录格式无效');ids.add(entry.id);}entries=bank.drafts.map(e=>({...e}));if(Object.hasOwn(bank,'activeId')){activeId=bank.activeId;if(activeId!==null&&!ids.has(activeId))throw Error('当前构思标记不属于最近列表');}}
  else{legacyRaw=this.storage.getItem(this.baseKey);if(legacyRaw!==null){let date;try{date=JSON.parse(legacyRaw).savedAt;}catch{}entries=[{id:'legacy',modifiedAt:Number.isFinite(Date.parse(date))?new Date(date).toISOString():'1970-01-01T00:00:00.000Z',raw:legacyRaw}];}}
  entries.sort((a,b)=>Date.parse(b.modifiedAt)-Date.parse(a.modifiedAt));return {raw,legacyRaw,entries,activeId:activeId===undefined?(entries[0]?.id??null):activeId};
 }catch(e){return {raw:null,entries:[],error:'无法读取最近草稿；原记录未改动。'+(e.message||'请先导出备份。')};}}
 accept(snapshot){this.expected=snapshot.raw;this.legacyExpected=snapshot.legacyRaw;this.entries=snapshot.entries;this.error='';}
 read(){const result=this.snapshot();if(result.error){this.error=result.error;return result;}this.accept(result);return result;}
 backup(raw,reason){if(raw===null)return;const key=this.baseKey+':recovery',saved=this.storage.getItem(key);let records=[];if(saved){records=JSON.parse(saved);if(!Array.isArray(records)||records.some(r=>!r||typeof r.raw!=='string'))throw Error('恢复备份无法读取，请导出归档后修复');}if(records.some(r=>r.raw===raw))return;records.push({at:this.now().toISOString(),reason,raw});const next=JSON.stringify(records);if(records.length>RECOVERY_LIMIT||next.length*2>RECOVERY_BYTES)throw Error('恢复备份已达到保留上限，请在“处理保存问题”中导出归档');this.storage.setItem(key,next);}
 captureArchive(){return {version:1,currentRaw:this.storage.getItem(this.key),legacyRaw:this.storage.getItem(this.baseKey),records:this.storage.getItem(this.baseKey+':recovery')};}
 // The UI requires a downloaded archive and explicit acknowledgement before this action.
 resumeFromArchive(draft,archive,{id=null}={}){try{
  const latest=this.captureArchive();if(!archive||['currentRaw','legacyRaw','records'].some(k=>latest[k]!==archive[k]))return {ok:false,external:true,error:'导出后记录有更新，请重新导出归档，尚未修复或覆盖。'};
  const snapshot=this.snapshot();const existing=snapshot.error?[]:snapshot.entries;
  const modifiedAt=this.now().toISOString(),entry={id:existing.some(e=>e.id===id)?id:this.makeId(),modifiedAt,raw:JSON.stringify({...draft,savedAt:modifiedAt})};
  const entries=[entry,...existing.filter(e=>e.id!==entry.id)].sort((a,b)=>Date.parse(b.modifiedAt)-Date.parse(a.modifiedAt)).slice(0,3);
  const raw=JSON.stringify({version:1,activeId:entry.id,drafts:entries});
  // Prior backups remain in the user-confirmed archive, even if the following write fails.
  this.storage.setItem(this.baseKey+':recovery','[]');
  this.storage.setItem(this.key,raw);
  this.expected=raw;this.legacyExpected=null;this.entries=entries;this.error='';return {ok:true,id:entry.id,modifiedAt};
 }catch(e){this.error='修复尚未完成：'+(e.message||'存储不可用')+'。请保留已下载的归档和当前草稿。';return {ok:false,error:this.error};}}
 markBlank(){try{
  if(this.expected===undefined||this.storage.getItem(this.key)!==this.expected||(this.expected===null&&this.storage.getItem(this.baseKey)!==this.legacyExpected))return {ok:false,external:true,error:'其他标签页更新了草稿；未切换到空稿。'};
  if(!this.entries.length)return {ok:true};
  if(this.expected===null&&this.legacyExpected!==null)this.backup(this.legacyExpected,'单草稿升级最近三份');
  const raw=JSON.stringify({version:1,activeId:null,drafts:this.entries});if(raw!==this.expected)this.storage.setItem(this.key,raw);this.expected=raw;return {ok:true};
 }catch(e){return {ok:false,error:'未能记住空白构思：'+e.message};}}
 write(draft,{id=null,backup=false,reason='更新草稿'}={}){try{
  if(this.expected===undefined||this.storage.getItem(this.key)!==this.expected||(this.expected===null&&this.storage.getItem(this.baseKey)!==this.legacyExpected))return {ok:false,external:true,error:'其他标签页更新了草稿，请处理后继续保存。'};
  const existing=id?this.entries.find(e=>e.id===id):null;if(id&&!existing)return {ok:false,external:true,error:'该草稿已不在最近列表中，请处理后另存当前内容。'};
  const modifiedAt=this.now().toISOString(),entry={id:id||this.makeId(),modifiedAt,raw:JSON.stringify({...draft,savedAt:modifiedAt})};
  const candidates=[entry,...this.entries.filter(e=>e.id!==entry.id)].sort((a,b)=>Date.parse(b.modifiedAt)-Date.parse(a.modifiedAt));
  if(this.expected===null&&this.legacyExpected!==null)this.backup(this.legacyExpected,'单草稿升级最近三份');
  if(backup&&existing)this.backup(existing.raw,reason);
  for(const dropped of candidates.slice(3))this.backup(dropped.raw,'超过最近三份，移出最早修改的草稿');
  const entries=candidates.slice(0,3),raw=JSON.stringify({version:1,activeId:entry.id,drafts:entries});this.storage.setItem(this.key,raw);this.expected=raw;this.entries=entries;this.error='';return {ok:true,id:entry.id,modifiedAt};
 }catch(e){this.error='未保存：'+(e.message||'浏览器存储不可用')+'。请导出当前草稿。';return {ok:false,error:this.error};}}
}
