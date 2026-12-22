const observations={"style-001":"看头发和外套的暗部：赛璐璐阴影分成几档色块，各档之间边界清楚。","style-059":"看狐狸的面颊和身体：黏土表面留下了浅浅的指印和工具痕迹。","photo-style-3":"看整幅画面的银灰色调，再看灰色区域里细微的胶片颗粒。"};
const sampleLabels={"1990s Japanese hand-painted cel animation aesthetic":"整体画风","two or three hard-edged cel shadow tones":"阴影","Handmade clay stop-motion aesthetic":"整体质感","visible gentle thumbprint and tool marks":"表面痕迹","subtle black-and-white film grain":"颗粒","Absolutely monochrome silver tones":"色调"};
// Only a verified matching art record exposes its already public full production history.
export function guideFor(t,data,readingPanel,record){
 if(!data?.segments?.length)return null;
 const rec=record&&t.imageStatus==='reviewed'&&record.image===t.imageFull?record:null;
 const content=observations[t.id]?{...data,segments:data.segments.map(v=>({...v,label:v.label||sampleLabels[v.en]}))}:data;
 return readingPanel(t,content,rec,null,observations[t.id]);
}
