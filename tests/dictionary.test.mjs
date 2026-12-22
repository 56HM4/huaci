import assert from 'node:assert/strict';
import {findTerms,lookupGuidance,browseGroups} from '../public/browse-model.js';
import {termMap,emptyDraft,draftOutput,inspectDraft} from '../public/core.js';
import {artPromptRecords} from '../public/art-prompt-records.js';

for(const [q,id] of Object.entries({'爵士舞会':'look-c02','1920s':'look-c02','芭蕾':'look-c06','成人式':'look-c23','红毯':'clothing.fishtail-skirt','未来科技简约':'clothing-style.future-minimal','闻声侧目':'look-e09','蓬松自然卷':'hair.tight-curly-crop','黑白灰':'palette-6'}))assert(findTerms(q).some(t=>t.id===id),q);
for(const [q,ids] of [['柔一点',['quality-2','focus-4','style-217']],['镜中取景',['layout-5','lex-u047']]]){assert.deepEqual(lookupGuidance(q)[0].ids,ids);for(const id of ids)assert(findTerms(q).some(t=>t.id===id))}
assert.deepEqual(browseGroups.find(g=>g.id==='imaging').sections.map(s=>s.name),['摄影基准与胶片','人物与环境','电影光影与曝光','录像与屏摄']);
assert.equal(browseGroups.filter(g=>!['poses','scenes'].includes(g.hub)).flatMap(g=>g.ids).length,362);
const make=(...ids)=>{let d=emptyDraft();for(const id of ids){const t=termMap.get(id);d.items.push({id,zh:t.zh,en:t.en,person:0})}return d};
const tutu=make('look-c06');assert.match(draftOutput(tutu,'en','plain'),/pancake tutu/);assert.match(draftOutput(tutu,'en','B'),/tutu/);
const old=structuredClone(tutu);old.catalogVersion='2026.12.05-local-integrated';delete old.items[0].en;assert.match(draftOutput(inspectDraft(old).draft,'en','plain'),/pannier dance costume/);
const publicV2=structuredClone(old);publicV2.catalogVersion='2026.12.06-public-v2';
assert.match(draftOutput(inspectDraft(publicV2).draft,'en','plain'),/pancake tutu/);
for(const [q,id] of Object.entries({'蓝晒':'look-cyanotype','灰模':'look-clay-render','Clay Render':'look-clay-render','黏土玩偶':'style-059','螺钿':'look-nacre','掐丝珐琅':'look-cloisonne'})){
 assert(findTerms(q).some(t=>t.id===id),q);assert.equal(artPromptRecords[id].image,termMap.get(id).imageFull);
}
for(const id of ['style-environmental-portrait','style-2d-live-action-composite','layout-s-curve'])for(const lang of ['en','zh']){const t=termMap.get(id);assert.equal(draftOutput(make(id),lang,'B'),t.detailOutput[lang]);assert.doesNotMatch(draftOutput(make(id),lang,'A'),/媒介|Medium/)}
for(const f of ['plain','A','B']){assert.doesNotMatch(draftOutput(make('look-c02'),'zh',f),/爵士|1920/);assert.doesNotMatch(draftOutput(make('clothing.cocoon-coat','clothing-style.future-minimal'),'en',f),/jumpsuit/i)}
assert.equal(termMap.get('look-c02').browseCue,'1920年代 · 爵士舞会');
for(const id of ['style-001','style-059','photo-style-3'])assert.equal(artPromptRecords[id].image,termMap.get(id).imageFull);
console.log('六类词典：查找线索、跨类引导、顺序、输出和旧稿恢复通过。');
