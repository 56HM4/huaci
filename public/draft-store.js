export const DRAFT_KEY='visual-prompt-lexicon:draft:v1';
export const BACKUP_KEY=DRAFT_KEY+':recovery';
// Storage is injected so failures and external changes can be tested without user data.
export class DraftStore{
 constructor(storage,key=DRAFT_KEY){this.storage=storage;this.key=key;this.expected=undefined;this.error='';}
 read(){try{this.expected=this.storage.getItem(this.key);this.error='';return {raw:this.expected};}catch{this.error='无法读取浏览器存储；当前内容只能留在内存，请导出草稿。';return {raw:null,error:this.error};}}
 backup(raw,reason){if(raw===null)return;const key=this.key+':recovery';const saved=this.storage.getItem(key);let records=[];if(saved){try{records=JSON.parse(saved);if(!Array.isArray(records))throw Error();}catch{throw Error('旧恢复备份无法读取，请先导出恢复备份，当前记录未覆盖。');}}
 if(!records.some(x=>x.raw===raw)){records.push({at:new Date().toISOString(),reason,raw});this.storage.setItem(key,JSON.stringify(records));}}
 write(draft,{backup=false,reason='恢复或替换草稿'}={}){try{const current=this.storage.getItem(this.key);if(this.expected===undefined||current!==this.expected)return {ok:false,external:true,error:'其他标签页更新了草稿；自动保存已暂停。'};if(backup)this.backup(current,reason);const raw=JSON.stringify({...draft,savedAt:new Date().toISOString()});this.storage.setItem(this.key,raw);this.expected=raw;this.error='';return {ok:true};}catch(e){this.error='未保存：'+(e.message||'浏览器存储不可用')+'。请导出当前草稿。';return {ok:false,error:this.error};}}
}
