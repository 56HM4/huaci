import {rows} from './pose-data.js';
import {slotFor} from './pose-slots.js';
// D10's “A step behind” starts with an article, not the first person's label.
const roles=t=>t.replace(/\b[AB]\b(?! step behind\b)/g,a=>a==='A'?'{from}':'{to}');
export const specs=rows.map(r=>{
 const [move,cam]=r.parts,duo=r.group==='双人',id='atlas.pose.'+r.id, mode=r.id==='D06'?'mutual':'directed';
 const camera={id:id+'.camera',kind:duo?'relation':'view',scope:'scene',mode,label:r.title+' · 机位',zh:cam.zh,en:cam.en,text:{zh:duo?roles(cam.zh):cam.zh,en:duo?roles(cam.en):cam.en}};
 const slot=slotFor(r.id);
 if(duo&&slot){slot.variant=Object.fromEntries(Object.entries(slot.variant).map(([l,t])=>[l,roles(t)]));if(slot.viewVariant)slot.viewVariant=Object.fromEntries(Object.entries(slot.viewVariant).map(([l,t])=>[l,roles(t)]))}
 return {id,row:r.id,label:r.title,kind:duo?'relation':'single',mode,text:{zh:duo?roles(move.zh):move.zh,en:duo?roles(move.en):move.en},camera,...slot};
});
export const views=specs.map(s=>s.camera);
export const additions=[...specs,...views].map((s,i)=>{const zh=s.kind==='view'?s.zh:s.label,en=s.kind==='view'?s.en:s.id;return {id:s.id,zh,en,category:s.scope==='scene'?'camera':'person',sub:s.scope==='scene'?'angle':'pose',order:10000+i,hidden:true,aliases:[],relatedTermIds:[],sourceRefs:[],relations:{},expressions:{zh:[zh],en:[en]},...(s.kind==='relation'?{relation:{modes:[s.mode],output:{[s.mode]:s.text}}}:{})}});

