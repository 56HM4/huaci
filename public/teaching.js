import {geometry} from './teaching-geometry.js';
// Teaching annotations never become prompt expressions or draft data.
export const lessons={
 'layout-1':{hint:'主体放在画面中央',why:'看花瓶与花束的整体位置。居中不要求每片叶子左右对称。',pair:['layout-1','layout-2'],pairLabel:'比较中心与三分'},
 'layout-2':{hint:'主体靠右侧三分线',why:'和中心图使用同一主体、近似尺度。重点是主体从中间移到一侧，不要求所有物体压在交点上。',pair:['layout-1','layout-2'],pairLabel:'比较中心与三分'},
 'layout-4':{hint:'主要形体从左下延伸到右上',why:'苹果、布、花瓶与花枝形成整体斜向走势；不是把相机歪过来。'},
 'layout-6':{hint:'左侧大块空处也是构图的一部分',why:'主体缩小放在一侧，空余区域与主体共同组织画面。负空间不一定纯白。',pair:['layout-2','layout-6'],pairLabel:'比较三分与负空间'},
 'layout-9':{hint:'高而素的花瓶，对应小而鲜明的果实',why:'两侧形体不一样，仍可通过位置、大小与醒目程度取得视觉平衡。这里不是物理称重。'},
 'layout-10':{hint:'画框截住形体，让它延续到画外',why:'高亮画框与花枝、瓶身的交界。裁切是有意取舍，不是照片缺失。',pair:['layout-1','layout-10'],pairLabel:'比较完整主体与裁切'},
 'space-1':{hint:'近处叶片挡住后方建筑的一部分',why:'关注遮挡交界：叶片在前、建筑在后。遮挡不等于主体必须认不出来。',pair:['space-1','space-2'],pairLabel:'比较遮挡与层次'},
 'space-2':{hint:'从叶片到树木，再到远处凉亭',why:'前、中、后是空间关系，不要求三层一样清楚，也不是把图机械切成三条横带。',pair:['space-2','space-5'],pairLabel:'比较层次与大气透视'},
 'space-5':{hint:'近处树林清楚，远山反差与细节更弱',why:'比较标出的近处树林与远山，观察随距离减弱的反差与细节；不是给整张图加蓝色滤镜，也不是镜头失焦。',pair:['space-2','space-5'],pairLabel:'比较层次与大气透视'},
 'space-3':{hint:'正看街道：两侧路缘向前方同一处汇聚',why:'像站在路中直视前方。主楼正面横平竖直，路缘和邻屋的纵深方向向同一处汇聚；消失点表示方向，不是门上的实体。',legend:['横向：平行','竖向：平行','纵深：汇聚'],pair:['space-3','space-4','space-7'],pairLabel:'比较一、两、三点透视'},
 'space-4':{hint:'平看街角：左右两组边各自汇聚',why:'像站在街角平看这栋楼。两面墙和沿墙伸展的街道向不同方向退远，竖边仍直立；只转向，不把相机仰起来。',legend:['横向①：汇聚','竖向：平行','横向②：汇聚'],pair:['space-3','space-4','space-7'],pairLabel:'比较一、两、三点透视'},
 'space-7':{hint:'站近了仰看：楼和邻屋的竖边向上收拢',why:'三点不是三个物体，而是三组方向分别汇聚。此图仰看，第三点在上方；俯看时也可能在下方。',legend:['横向①：汇聚','竖向：汇聚','横向②：汇聚'],pair:['space-3','space-4','space-7'],pairLabel:'比较一、两、三点透视'},
 'space-6':{hint:'同长度的铅笔，朝向你时显得短',why:'上图侧着看，下图笔尖朝向你。改变的是朝向，不是实际剪短；投影长度缩短也可以发生在正交投影中。'},
 'space-8':{hint:'像俯看游戏地图：平行边不汇聚，远处不缩小',why:'对照近左与远右的同款方花箱，它们保持相近的画面尺寸。正交投影的投射线彼此平行且垂直投影面，不等于只能画正面。等距是其中一种特定的轴测形式。',legend:['横向①：平行','竖向：平行','横向②：平行'],pair:['space-4','space-8','space-9'],pairLabel:'比较透视、正交与等距'},
 'space-9':{hint:'等距游戏视图：两侧斜向对称，三轴等比例',why:'彩色短标尺代表三个方向上真实等长的线段，投影后仍彼此等长；不要用本来就不同长的整栋建筑边比较。',legend:['轴①','轴②','轴③'],pair:['space-8','space-9'],pairLabel:'比较正交与等距'}
};
// RYB artist's wheel matches this teaching set's orange/blue and orange/green/violet examples.
const paletteLessons={
 'palette-1':{points:[8],hint:'同一个色相，变化的是深浅和浓淡',why:'轮盘只标一个蓝色方向；下方色条展示同色相的明暗变化。'},
 'palette-2':{points:[5,6,7],hint:'色轮上相邻的一段颜色',why:'图中黄绿、绿色与青绿色形成相邻区域，不要求各占同样面积。'},
 'palette-3':{points:[2,8],hint:'两种主要色相位于色轮两端',why:'图中橙与蓝形成对照，明暗和面积仍可不同。'},
 'palette-4':{points:[2,7,9],hint:'一个主色，配其对面两侧的颜色',why:'橙色对应蓝绿色与蓝紫色两个方向，连线形成窄三角，区别于三个等距色相。'},
 'palette-5':{points:[2,6,10],hint:'三个主要色相在色轮上大致等距',why:'这组采用橙、绿、紫。三色指色相关系，不是画面只能出现三个色值。'},
 'palette-6':{points:[],hint:'黑、白、灰不占某个色相位置',why:'无彩色主要比较明度，不在色轮上硬选三个颜色。'}
};
for(const [id,p] of Object.entries(paletteLessons))lessons[id]={hint:p.hint,why:p.why+' 本组用传统绘画色轮（RYB）示意主要配色关系，点位不是逐像素取色。'};
function paletteGuide(id){
 const p=paletteLessons[id],colors=['#e8443b','#ed6731','#f0902f','#f6bd35','#e6d73b','#a3bf42','#3d985d','#299f9d','#367cc0','#4c51a9','#874cb0','#ba438b'];
 const xy=(angle,r)=>[820+Math.cos(angle*Math.PI/180)*r,190+Math.sin(angle*Math.PI/180)*r];
 let body='<rect x="650" y="15" width="335" height="350" rx="18" fill="white" fill-opacity=".96"/>';
 for(let i=0;i<12;i++){const a=xy(i*30-15,103),b=xy(i*30+15,103);body+='<path d="M820 190 L'+a.join(' ')+' A103 103 0 0 1 '+b.join(' ')+' Z" fill="'+colors[i]+'"/>';}
 body+='<circle cx="820" cy="190" r="64" fill="white"/>';
 if(p.points.length>1)body+='<polyline points="'+[...p.points,p.points[0]].map(i=>xy(i*30,83).join(',')).join(' ')+'" fill="none" stroke="#192b3d" stroke-width="5"/>';
 for(const [n,i] of p.points.entries()){const [x,y]=xy(i*30,83);body+='<circle cx="'+x+'" cy="'+y+'" r="15" fill="'+colors[i]+'" stroke="white" stroke-width="5"/><text x="'+x+'" y="'+(y+7)+'" text-anchor="middle" font-size="19" font-weight="bold" fill="white" stroke="#203040" stroke-width=".8">'+(n+1)+'</text>';}
 const swatches=id==='palette-6'?['#171717','#777777','#eeeeee']:id==='palette-1'?['#193554','#4289c7','#bfdcf0']:p.points.map(i=>colors[i]);
 body+='<text x="820" y="56" text-anchor="middle" font-size="24" fill="#203040">'+(id==='palette-6'?'无彩色 · 看明度':'绘画色轮 · RYB')+'</text>';
 if(id==='palette-6')body+='<circle cx="820" cy="190" r="108" fill="white"/><text x="820" y="196" text-anchor="middle" font-size="26" fill="#203040">不选色相</text>';
 swatches.forEach((color,i)=>{body+='<rect x="'+(710+i*75)+'" y="309" width="66" height="30" rx="4" fill="'+color+'" stroke="#aab0b8"/>';});
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 750" aria-hidden="true">'+body+'</svg>';
}
export const guideIDs=Object.keys(lessons);
export const guideColors=['#b24613','#6549b9','#007b90'];
const colors=guideColors;
const path=(d,c=colors[2],dash='')=>`<path d="${d}" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${c}" stroke-width="5" ${dash?`stroke-dasharray="${dash}"`:''} stroke-linecap="round" stroke-linejoin="round"/>`;
const region=(d,c=colors[2])=>`<path d="${d}" fill="${c}" fill-opacity=".13" stroke="#fff" stroke-width="9"/><path d="${d}" fill="none" stroke="${c}" stroke-width="4"/>`;
const dot=(x,y,c=colors[2])=>`<circle cx="${x}" cy="${y}" r="10" fill="${c}" stroke="white" stroke-width="4"/>`;
const text=(x,y,s,c='#20364a',size=30)=>`<text x="${x}" y="${y}" font-size="${size}" fill="${c}" stroke="#fff" stroke-width="6" paint-order="stroke" font-family="Microsoft YaHei, sans-serif" font-weight="600">${s}</text>`;
const arrow=(d,x,y)=>path(d)+path(`M${x-17} ${y+10}L${x} ${y}L${x-8} ${y+22}`);
const wrap=body=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 750" aria-hidden="true">${body}</svg>`;
const annotations={
 'layout-1':()=>path('M500 35V715',colors[2],'12 10')+path('M470 375H530 M500 345V405')+dot(500,375),
 'layout-2':()=>path('M333.333 0V750 M0 250H1000 M0 500H1000','#798287','7 12')+path('M666.667 0V750',colors[2])+dot(666.667,250)+dot(666.667,500),
 'layout-4':()=>region('M90 660L175 705L940 100L840 45Z')+arrow('M140 655L870 105',870,105),
 'layout-6':()=>region('M35 60H650V650H35Z')+text(120,375,'空余区域',colors[2],46),
 'layout-9':()=>region('M180 110H425V640H180Z',colors[0])+region('M620 460H885V640H620Z',colors[2]),
 'layout-10':()=>path('M15 140V15H360 M630 735H985V570',colors[0])+text(40,100,'画框截取',colors[0],32),
 'space-1':()=>region('M0 0H440L430 125L350 160L460 240L315 280L265 360L180 370L140 450L0 400Z')+dot(285,250,colors[0]),
 'space-2':()=>region('M0 0H1000V135L850 160L690 105L580 210L440 160L300 180L190 110L0 170Z',colors[2])+region('M200 430Q200 340 375 330Q490 330 560 465L440 585L330 610Z',colors[0])+region('M565 390L725 465V580H565Z',colors[1])+text(45,95,'近',colors[2],40)+text(350,435,'中',colors[0],40)+text(625,530,'远',colors[1],40),
 'space-5':()=>region('M310 155H535V265H310Z',colors[1])+region('M790 330H975V490H790Z',colors[0])+text(365,220,'远山',colors[1],36)+text(820,420,'近林',colors[0],36),
 'space-6':()=>path('M80 205H930',colors[0])+path('M80 187V224 M930 187V224',colors[0])+path('M435 685L588 430',colors[2])+dot(435,685)+dot(588,430)+text(280,130,'侧着看：轴向长',colors[0],34)+text(65,555,'朝向你：显得短',colors[2],34)
};
function line(a,b,c,dash=''){return path(`M${a.join(' ')}L${b.join(' ')}`,c,dash);}
function visibleEdges(g){const set=new Set();for(const face of g.faces)for(let i=0;i<face.ids.length;i++)set.add([face.ids[i],face.ids[(i+1)%face.ids.length]].sort((a,b)=>a-b).join(','));return g.edgeSets.map(es=>es.filter(e=>set.has([...e].sort((a,b)=>a-b).join(','))));}
export function geometryGuide(id,step=2){
 const g=geometry[id];if(!g||step===0)return '';
 let body='';const groups=visibleEdges(g),dashes=['','9 7','3 8'];
 for(const [a,b] of g.groundGuides||[]){body+=line(a,b,colors[2]);if(step===2)body+=line(b,g.vps[2],colors[2],'10 12');}
 if(id==='space-3'&&step===2)body+=dot(...g.vps[2],colors[2]);
 if(step===2&&!g.config.ortho){
  if(g.horizon>=0&&g.horizon<=750)body+=path(`M0 ${g.horizon}H1000`,'#53636c','16 14')+text(25,g.horizon-15,'视平线','#53636c',32);
  groups.forEach((es,k)=>{if(!g.vps[k])return;for(const [a,b] of es){const p=g.points[a],q=g.points[b],vp=g.vps[k];const start=Math.hypot(p[0]-vp[0],p[1]-vp[1])>Math.hypot(q[0]-vp[0],q[1]-vp[1])?p:q;body+=line(start,vp,colors[k],'10 12');}});
 }
 groups.forEach((es,k)=>es.forEach(([a,b])=>body+=line(g.points[a],g.points[b],colors[k],dashes[k])));
 if(id==='space-9'&&step===2){
  const o=[510,620],r=58;
  for(const [i,v] of [[0,[-Math.sqrt(3)/2,-.5]],[1,[0,1]],[2,[Math.sqrt(3)/2,-.5]]]){const end=[o[0]+v[0]*r,o[1]+v[1]*r];body+=line(o,end,colors[i])+dot(...end,colors[i]);}
  body+=text(350,708,'等长的三轴短标尺','#20364a',27);
 }
 if(step===2&&g.config.ortho&&id==='space-8')body+=text(270,708,'同方向边线保持平行','#20364a',29);
 return wrap(body);
}
export function depthComparisonSVG(){
 const house=(x,y,size,c)=>`<rect x="${x}" y="${y}" width="${size}" height="${size*1.25}" fill="${c}" stroke="#476273" stroke-width="3"/><rect x="${x+size*.4}" y="${y+size*.7}" width="${size*.2}" height="${size*.55}" fill="#718b95"/>`;
 return wrap('<rect width="1000" height="750" fill="#f5f7f9"/>'+text(65,65,'同尺寸、同朝向：只改变远近','#20364a',32)+text(65,150,'透视',colors[0],34)+house(220,180,150,'#e9d5be')+house(620,180,90,'#e9d5be')+text(225,415,'近：大','#20364a',29)+text(620,415,'远：小','#20364a',29)+text(65,505,'正交',colors[2],34)+house(220,500,120,'#c8dee1')+house(620,500,120,'#c8dee1')+text(215,705,'近：同样大','#20364a',29)+text(615,705,'远：同样大','#20364a',29));
}
export function guideSVG(id,step=2){return paletteLessons[id]?paletteGuide(id):geometry[id]?geometryGuide(id,step):annotations[id]?wrap(annotations[id]()):'';}
export function overviewSVG(id){
 const g=geometry[id];if(!g||g.config.ortho)return '';
 const ps=[...g.points,...g.vps.filter(Boolean)];const xs=ps.map(p=>p[0]),ys=ps.map(p=>p[1]);
 const minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys),scale=Math.min(780/(maxX-minX),490/(maxY-minY));
 const map=p=>[(p[0]-(minX+maxX)/2)*scale+500,(p[1]-(minY+maxY)/2)*scale+350];
 let body='<rect width="1000" height="750" fill="#f5f7f9"/>';
 const a=map([0,0]),z=map([1000,750]);body+=`<rect x="${a[0]}" y="${a[1]}" width="${z[0]-a[0]}" height="${z[1]-a[1]}" fill="#e5eaee" stroke="#718493" stroke-dasharray="8 8" stroke-width="2"/>`;
 for(const face of g.faces)body+=`<polygon points="${face.ids.map(i=>map(g.points[i]).join(',')).join(' ')}" fill="${face.fill}"/>`;
 for(const [a,b] of g.groundGuides||[]){body+=line(map(a),map(b),colors[2])+line(map(b),map(g.vps[2]),colors[2],'9 9');}
 visibleEdges(g).forEach((es,k)=>{for(const [i,j]of es){body+=line(map(g.points[i]),map(g.points[j]),colors[k]);if(g.vps[k])body+=line(map(g.points[i]),map(g.vps[k]),colors[k],'9 9');}});
 const names=['横向消失点①','竖向消失点','横向消失点②'];
 g.vps.forEach((vp,k)=>{if(!vp)return;const p=map(vp);body+=dot(...p,colors[k])+text(Math.max(15,Math.min(750,p[0]-85)),p[1]<400?p[1]-22:p[1]+45,names[k],colors[k],30);});
 body+=text(210,695,'灰框是原图范围 · 消失点可以在画外','#20364a',30);
 return wrap(body);
}
export function lessonDetailsHTML(id){const lesson=lessons[id];if(!lesson)return '';const geom=geometry[id];return `<details class="lesson-details" data-section="${id}-lesson"><summary>看懂这张图</summary><p>${lesson.why}</p>${geom?`<div class="lesson-steps" role="group" aria-label="图解步骤"><button data-teach-step="0" data-lesson="${id}">1 看物体</button><button data-teach-step="1" data-lesson="${id}">2 看边线</button><button data-teach-step="2" data-lesson="${id}">3 ${geom.config.ortho?'看关系':'看汇聚'}</button></div>${lesson.legend?'<p class="axis-legend">'+lesson.legend.map((s,i)=>`<span style="--axis:${colors[i]}">${s}</span>`).join('')+'</p>':''}${geom.config.ortho?(id==='space-8'?'<div class="lesson-overview">'+depthComparisonSVG()+'</div>':''):'<p>消失点：同一方向的平行边延长后，看起来汇聚的位置。下图缩小整套关系，灰框对应上面的原图。</p><div class="lesson-overview">'+overviewSVG(id)+'</div>'+(id==='space-7'?'<p>换成俯看，竖边会向下方汇聚：</p><div class="lesson-overview">'+overviewSVG('space-7-down')+'</div>':'')}`:''}${lesson.pair?`<button class="lesson-pair" data-compare-set="${lesson.pair.join(',')}">${lesson.pairLabel}</button>`:''}</details>`;}
