// Navigation to existing settings, never aliases added to output or automatic selections.
export const settingEntries=[
 {id:'scene-literal',label:'填写场景或地点',hub:'camera',target:'scene',field:'literal',exact:true,words:['地点','场景','场景描述','背景','背景补充','咖啡馆','location','setting','scene description']},
 {id:'identity',label:'人物基本描述',hub:'person',target:'person',field:'identity',words:['主体描述','女性','男性','中性外观','identity','gender']},
 {id:'age',label:'人物年龄',hub:'person',target:'person',field:'age',words:['年龄','青年','中年','老年','儿童','青少年','age']},
 {id:'skin-tone',label:'肤色深浅与底色',hub:'person',target:'person',field:'skin-depth',words:['肤色','冷底色','暖底色','橄榄底色','skin tone']},
 {id:'hair-color',label:'发色',hub:'person',target:'person',field:'hair-color',words:['金发','黑发','棕发','白发','粉发','蓝发','紫发','红发','头发颜色','blonde','hair color']},
 {id:'eye-color',label:'瞳色',hub:'person',target:'person',field:'eye-color',words:['绿眼睛','蓝眼睛','棕色眼睛','虹膜颜色','眼睛颜色','eye color','green eyes']},
 {id:'garment',label:'衣物对象与颜色',hub:'person',target:'garment',field:'color',words:['衣服','衣物','衣服颜色','服装颜色','红衣服','上装','下装','内层','外层','garment','clothing color']},
 {id:'fabric-pattern',label:'衣物图案',hub:'person',target:'garment',field:'pattern',words:['条纹','格纹','波点','印花','图案颜色','fabric pattern']},
 {id:'accessory',label:'配饰对象',hub:'person',target:'accessory',words:['耳环','项链','手链','头饰','配饰','accessory']},
 {id:'aid',label:'辅助器具',hub:'person',target:'aid',words:['轮椅','手杖','助听器','义肢','辅助器具','wheelchair','hearing aid','prosthesis']},
 {id:'object',label:'物品与道具名称',hub:'person',target:'prop',words:['物品','道具','递物','一本书','杯子','手机','花束','prop','object']},
 {id:'direction',label:'方向位置',hub:'camera',target:'scene',field:'direction',words:['画面左','画面右','人物自身左','人物自身右','方向位置','position']},
 {id:'text',label:'实际文案',hub:'art',target:'text',field:'text',words:['文字','字样','文案','标题','副标题','文字颜色','lettering','text']},

 {id:'literal',label:'人物或对象的补充描述',hub:'person',target:'person',field:'literal',words:['汉服','职业','制服','民族服饰','补充描述','原文补充','hanfu','occupation']}
];
const normalize=s=>s.toLowerCase().replace(/\s+/g,' ').trim();
export function findSettings(query,hub=null){const q=normalize(query);if(!q)return [];return settingEntries.filter(e=>(!hub||e.hub===hub)&&[e.label,...e.words].some(w=>e.exact?normalize(w)===q:(normalize(w).includes(q)||q.length>=2&&q.includes(normalize(w)))));}
