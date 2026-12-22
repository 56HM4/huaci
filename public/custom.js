// Optional additions. Use plain text and local images; never treat entries as HTML.
export const canDisplay=t=>t?.imageStatus==='reviewed'||t?.imageStatus==='personal'||(t?.imageStatus==='word-card'&&!!t.wordCue);
export function appendWords(terms, words) {
 if(!Array.isArray(words))throw Error('请检查 my-words.js 的数组');
 const ids=new Set(terms.map(t=>t.id)), out=[];
 const text=(s,n)=>typeof s==='string'&&s.trim()&&s.length<=n&&!/[<>&"'\x00-\x1f]/.test(s);
 for(const w of words){
  if(!w || typeof w.id!=='string'||!/^my-[a-z0-9-]{1,48}$/.test(w.id)||ids.has(w.id)
     ||!text(w.zh,40)||!text(w.en,120)||!text(w.description,200)
     ||typeof w.image!=='string'||!/^mine\/[a-zA-Z0-9_-]+\.(?:webp|png|jpg)$/.test(w.image)){
   throw Error('请检查 my-words.js 第 '+(out.length+1)+' 项的编号、中英文、说明和图片路径');
  }
  ids.add(w.id);out.push(w.id);
  const {id,zh,en,description,image}=w;
  terms.push({id,zh,en,description,image,imageFull:image,imageStatus:'personal',displayName:zh,sub:'direction',category:'light',
   aliases:[],order:20000+out.length,expressions:{zh:[zh],en:[en]},relatedTermIds:[],sourceRefs:[],
   imageNote:'个人添加的示例',contentUse:'个人词条',effectSummary:description,distinction:'描述光线方向。'});
 }
 return out;
}
