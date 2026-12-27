// Standard distribution only. Local my-words.js / my-pictures.js are browser preferences.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import './tests/dictionary.test.mjs';
import './tests/pose.test.mjs';
import {findTerms,hubs} from './public/browse-model.js';
import {termMap,emptyDraft,draftOutput,inspectDraft} from './public/core.js';
import {terms} from './public/catalog.js';
import {appendWords,canDisplay} from './public/custom.js';
import {byTemplate,comparisonReferences} from './public/comparison-reference.js';
import {getPassages} from './public/prompt-passages.js';
import {artPromptRecords} from './public/art-prompt-records.js';
import {attachPictures,isWordCard,mediaSource} from './public/word-cards.js';
import {illustratedPairs} from './public/lookups.js';
import {canWipeCompare,wipeSets} from './public/comparison-view.js';
import {lessons} from './public/teaching.js';

const main=findTerms(), assets=new Set();
assert.deepEqual(hubs.map(h=>findTerms('',h.id).length),[160,63,59,34,17,29,58,437]);
assert.deepEqual(hubs.map(h=>findTerms('',h.id).filter(t=>t.image).length),[141,30,35,29,17,4,58,437]);
assert.equal(new Set(main.map(t=>t.id)).size,857);
assert.equal(main.filter(isWordCard).length,106);
assert.equal(terms.filter(isWordCard).length,199);
assert.equal(main.filter(getPassages).length,362);
assert.equal(terms.filter(t=>isWordCard(t)&&t.basicOnly).length,90);
for(const t of terms){
 if(isWordCard(t)){
  assert(canDisplay(t)&&t.wordCue.length<=8&&t.zh&&t.en,t.id);
  assert(!t.image&&!t.imageFull&&!t.imageFit&&!t.imageFitWidth,t.id);
  assert(!artPromptRecords[t.id]&&!lessons[t.id],t.id);
  assert.match(mediaSource(t),/^data:image\/svg\+xml;/);
  if(!t.basicOnly&&!t.hidden){
   const row=getPassages(t);
   assert(row?.kind==='dictionary'&&!row.image&&!row.sourceText,t.id);
   assert(row.segments.length&&row.segments.every(s=>s.en&&s.zh),t.id);
  }
 }else if(t.imageStatus==='reviewed'){
  assets.add(t.image);assets.add(t.imageFull);
  if(t.imageFit)assets.add(t.imageFit);
 }else assert.equal(t.imageStatus,'text-only',t.id);
}
for(const {image} of [...Object.values(byTemplate),...Object.values(comparisonReferences)])if(image)assets.add(image);
const dir=new URL('./public/',import.meta.url);
for(const name of assets){
 assert.match(name,/^(images|atlas-assets)\/(?:[\w-]+\/)*[\w.-]+\.webp$/);
 assert(fs.statSync(new URL(name,dir)).size>0,name);
}
assert.equal(assets.size,1657);
for(const id of ['size-1','size-2','size-3','size-4','optics-9','optics-2']){
 const t=termMap.get(id);
 assert.equal(t.image,'images/'+id+'-thumb.webp');
 assert.equal(t.imageFull,'images/'+id+'-full.webp');
 assert.equal(getPassages(t)?.kind,'original',id);
}
for(const area of ['images','atlas-assets']){
 for(const f of fs.readdirSync(new URL(area+'/',dir),{recursive:true})){
  const name=area+'/'+f.replaceAll('\\','/');
  if(fs.statSync(new URL(name,dir)).isFile())assert(assets.has(name),'未登记的素材：'+name);
 }
}
for(const [k,r] of Object.entries(artPromptRecords))assert.equal(r.image,termMap.get(k).imageFull,k);
assert.equal(illustratedPairs.length,10);
for(const {key,ids} of illustratedPairs){
 const pair=ids.map(i=>termMap.get(i)),found=findTerms(key);
 assert(pair.every(t=>found.includes(t))&&canWipeCompare(pair)&&wipeSets(pair).length===1,key);
}
for(const [k,l] of Object.entries(lessons)){
 assert(termMap.get(k)?.imageFull,k);
 if(l.pair)assert(canWipeCompare(l.pair.map(i=>termMap.get(i))),k);
}
for(const [q,id] of [['哑光和高光泽','surface-1'],['顶视','angle-4'],['光线软硬','quality-2'],['鹅蛋脸','lex-n005'],['木刻','print-1']]){
 assert(findTerms(q).some(t=>t.id===id),q);
}
const wood=termMap.get('print-1'),d=emptyDraft();
d.items.push({id:wood.id,zh:wood.zh,en:wood.en,person:0});
assert.equal(draftOutput(d,'en','plain'),'woodcut');
assert.equal(draftOutput(inspectDraft(d).draft,'zh','plain'),'木刻');
assert(!canWipeCompare([wood,termMap.get('print-2')]));
const copy={...wood};
for(const file of ['../cut.jpg','https://example.com/test.jpg','abc.svg','A.png/x.jpg','x".jpg']){
 assert.throws(()=>attachPictures([copy],{'print-1':file}));
}
assert.throws(()=>attachPictures([copy],{'unknown':'cut.png'}));
attachPictures([copy],{'print-1':'cut.jpg'});
assert.equal(mediaSource(copy,true),'mine/cut.jpg');
assert.equal(copy.imageStatus,'personal');
assert.equal(getPassages(copy).kind,'dictionary');
assert.throws(()=>attachPictures([copy],{'print-1':'cut.jpg'}));
const sample={id:'my-side',zh:'左窗来光',en:'light from the left window',image:'mine/left.jpg',description:'窗户在左侧。'};
const items=[];
assert.deepEqual(appendWords(items,[sample]),['my-side']);
assert.equal(items[0].imageStatus,'personal');
assert(canDisplay(items[0]));
assert(!canDisplay({imageStatus:'pending'}));
assert.throws(()=>appendWords(items,[sample]));
assert.throws(()=>appendWords([],[{...sample,image:'../bad.jpg'}]));
console.log('分享版：857 项，751 幅图、106 张词卡；10 个读图练习，1,657 个图片文件。可自配图。');
