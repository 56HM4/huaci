// Keep the gallery independent of the reading library. Retry only the file that failed.
const modules=new Map(),attempts=new Map();
function load(file){
 if(!modules.has(file)){
  const attempt=attempts.get(file)||0;
  const job=import(attempt?file+'?reading-retry='+attempt:file).catch(error=>{
   modules.delete(file);attempts.set(file,attempt+1);throw error
  });
  modules.set(file,job);
 }
 return modules.get(file)
}
export function mountPromptReading(card,t,art){
 if(!card||t.album||t.hidden||t.withdrawn||t.basicOnly)return;
 const slot=document.createElement('div');slot.className='reading-load';slot.setAttribute('role','status');
 card.querySelector('.card-details').before(slot);
 const active=()=>slot.isConnected&&card.closest('dialog')?.open===true;
 async function mount(){
  slot.textContent='正在载入提示词片段…';
  try{
   const [ui,data,renderer,history]=await Promise.all([load('./art-prompts.js'),load('./prompt-passages.js'),load('./prompt-reading.js'),art?load('./art-prompt-records.js'):null]);
   if(!active())return;
   const guide=ui.guideFor(t,data.getPassages(t),renderer.readingPanel,history?.artPromptRecords?.[t.id]);
   if(guide)slot.replaceWith(guide);else slot.remove();
  }catch{
   if(!active())return;
   const retry=document.createElement('button');retry.type='button';retry.textContent='重试';retry.onclick=mount;
   slot.replaceChildren('提示词片段未载入。',retry);
  }
 }
 mount();
}
