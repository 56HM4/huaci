// The catalogue never stores a placeholder path for a missing illustration.
// Present the cue as scalable type in the same frame used by all four views.
const tones={
 art:['画风','#443153','#231f39','#e9c9fc'], technique:['画法','#513552','#2d1f37','#f5c7e5'],
 composition:['构图','#203e53','#182638','#a0dfdd'], camera:['镜头','#234576','#18283f','#bcdcff'],
 person:['人物','#644338','#372730','#ffd1af'], light:['光线','#6b4625','#352a26','#ffdc91'],
 material:['材质','#284947','#192e39','#ace3d7']
};
const cache=new WeakMap();
const xml=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
export const isWordCard=t=>t?.imageStatus==='word-card';
export function mediaSource(t,full=false){
 if(!isWordCard(t))return full&&t.imageFull||t.image;
 if(cache.has(t))return cache.get(t);
 const [group,start,end,ink]=tones[t.category];
 const lines=[];
 for(const word of t.en.split(' ')){
  if(lines.length&&lines.at(-1).length+1+word.length<=28)lines[lines.length-1]+=' '+word;
  else lines.push(word);
 }
 const size=Math.min(78,Math.floor(535/t.wordCue.length));
 const first=lines.length>2?195:224;
 const text=lines.map((s,i)=>'<text x="50" y="'+(first+72+44*i)+'" font-size="'+Math.min(39,Math.floor(920/s.length))+'">'+xml(s)+'</text>').join('');
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="640" height="480" viewBox="0 0 640 480">
 <defs><linearGradient id="paper" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${start}"/><stop offset="1" stop-color="${end}"/></linearGradient></defs>
 <rect width="640" height="480" fill="url(#paper)"/>
 <g fill="${ink}" font-family="Microsoft YaHei, PingFang SC, sans-serif">
 <path d="M51 0h26v71L64 62 51 71z"/>
 <text x="96" y="65" font-size="31" letter-spacing="3">${group} · 词卡</text>
 <text x="47" y="${first}" font-size="${size}" font-weight="bold" fill="#fffaf2" font-family="STSong, SimSun, Noto Serif CJK SC, serif">${xml(t.wordCue)}</text>
 <g font-family="Georgia, Times New Roman, serif" fill="#fffaf2" font-style="italic">${text}</g>
 <path stroke="${ink}" stroke-width="2" opacity=".48" d="M50 422H590"/>
 <path stroke="${ink}" stroke-width="6" d="M50 422H112"/></g></svg>`;
 const src='data:image/svg+xml;charset=UTF-8,'+encodeURIComponent(svg);
 cache.set(t,src);
 return src;
}

// Local-only. No URLs, folders, paths outside mine/, or changes to IDs/output.
export function attachPictures(terms,files){
 if(!files||typeof files!=='object'||Array.isArray(files))throw Error('请检查 my-pictures.js 的格式');
 const cards=new Map(terms.filter(t=>isWordCard(t)&&!t.hidden&&!t.withdrawn).map(t=>[t.id,t]));
 const updates=Object.entries(files);
 for(const [id,file] of updates){
  if(!cards.has(id)||typeof file!=='string'||!/^[a-zA-Z0-9_-]{1,90}\.(jpg|png|webp)$/.test(file))
   throw Error('请检查 my-pictures.js 中的词卡编号和图片文件名：'+id);
 }
 for(const [id,file] of updates){
  const image='mine/'+file;
  Object.assign(cards.get(id),{image,imageFull:image,imageStatus:'personal',imageNote:'个人配图，词典说明只解释词义。'});
 }
}
