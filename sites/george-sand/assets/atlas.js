'use strict';
const historic={'3':'旧巴黎','2':'法国及邻国','1':'欧洲','0':'大西洋两岸'};
const isParis=p=>p&&p[0]>2.275&&p[0]<2.426&&p[1]>48.81&&p[1]<48.902;
const extent=[...D.terrain.bounds,[2.28,48.817,2.411,48.892]];
function chooseView(p){
 if(!p)return '2';if(isParis(p))return '3';
 for(let v=2;v>=0;v--){let b=extent[v];if(p[0]>=b[0]&&p[0]<=b[2]&&p[1]>=b[1]&&p[1]<=b[3])return ''+v}
 return '0'
}
const mapMode=s=>s.mode==='all'?'all':s.mode==='post'?'post':'there';
const mapPerson=s=>s.who||((!s.id||s.period==='school')&&!s.mode&&!s.from&&!s.until&&!s.year&&!s.s&&!s.role&&!s.subject&&!s.tag?'A':'');
// The archive keeps the precise role in stable links. Readers choose a topic first.
const placeSubjects=[
 ['home','住处和搬家','居所 居住 租赁 迁居 退租 旅居 租住 租约 书房 卧室墙题记 退租通知 看房候选 定下住所'],
 ['travel','出发、抵达和停留','在场 抵达 离开 停留 出发 水路起点 行程末站 离期异说 通车 回家异日 途经方向 来处 未达 否定停店 气球起点'],
 ['visit','到访和会面','到访 遇见 晚餐 会见 相识待定 访问 分开 接待 面谈 会议 开会地 会址 请求探视'],
 ['mail','写信和收信','写信 收件 收信地 邮戳 通信地址 送达 拟写信地 公函 署地 拟署 拟发地 拟信地 信头 电报来处 编定寄地 推定信地 收物'],
 ['arts','看戏和演出','演出 看戏 剧院 观演 首演 推定观演 家演 剧目 所属剧院 涉事剧院 剧场 首演地 演出场所 演出地点 剧院归属 演出项目 相关演出 演出异日 演出报道 复演 演出地'],
 ['stage','剧本和排演','签约剧院 所谈舞台 所论剧院 排演地 读剧地 审读 读剧 预告 撤回 拟演 排演'],
 ['books','创作和出版','传稿 小说场景 背景 题材 印刷地 刊地 出版市场 出版地 图像主题 刊物所在地 发行范围 作品所写 稿件去向 收稿方 文章场景 献辞所题 题署存疑 题署 题记'],
 ['family','家庭、求学和疾病','就读 入院 离院 教堂 仪礼地 婚礼地 病地 结婚地 所涉雇佣'],
 ['loss','离世和安葬','逝世 安葬 葬礼 丧礼 丧事 去世地 逝世地 墓址 家墓 讣事'],
 ['plans','邀约和计划','目的地 计划 拟往 邀约 预订 嘱托 计划抵达 信中所想 目的地区域 考虑前往 邀请去处 约定'],
 ['land','房产和土地','产权 土地 施工 房产 拍卖 购约 产业所在 所售房产 所记房产 标的'],
 ['law','诉讼和司法','羁押 法院 出庭 证言指向 法院辖区 复审地 审判地 处置地 审理 审理地 交涉地'],
 ['public','工作和公共事务','机关 任职 政局 任职地 警戒地点 阅兵地 发言地 战事地点 局势 补选 时局 选区 讲座'],
 ['press','新闻和地方事件','报道地点 事发地 天象 灾情 报道主题 报道对象 误报 新闻 事故 发生 失火 通知地点'],
 ['memory','回忆和转述','回忆 转述 提及 传闻 校本叙事 信言女儿在此 追忆 传闻地 论及 信报所在'],
 ['other','地名和其他记载','旧址 关联 区域 编者补地 签证地待核 所属省 建筑 异说 待核 编年所指 首都 年表另记 记载有异']
].map(([key,title,roles])=>({key,title,roles:roles.split(' ')}));
const placeTopic=new Map(placeSubjects.flatMap(({key,roles})=>roles.map(role=>[role,key])));
const mailPlaces=new Set(['收件','收信地','通信地址','邮戳','送达']);
const usedMapRoles={there:new Set(),all:new Set(),post:mailPlaces};
for(const e of val(ev))if(e.place&&e.role){
 usedMapRoles.all.add(e.role);if(e.here.length)usedMapRoles.there.add(e.role);
}
const placeRoleText={
 '在场':'记载提到本人在这里','居所':'住宅地址','居住':'曾在这里生活','到访':'前来拜访','访问':'参访','就读':'在这里读书','入院':'进入修女院','离院':'离开修女院',
 '传稿':'寄出手稿','观演':'观看演出','水路起点':'从这里乘船出发','行程末站':'旅程终点','相识待定':'可能在这里相识','离期异说':'离开日期有不同说法','回家异日':'返家日期有不同说法',
 '否定停店':'记载明确说没有入住','拟往':'打算前往','预订':'事先预订','署地':'信中落款的地点','拟署':'推测的落款地点','拟发地':'可能的寄信处','拟信地':'据内容推测的写信处','信头':'信件开头标的地点','编定寄地':'编者注明的寄信处','推定信地':'据考订推测的发信处','拟写信地':'可能的写信处',
 '校本叙事':'书信编者提到的地方','信言女儿在此':'信中提到女儿在这里','信报所在':'来信提到有人在这里','题署存疑':'落款地点有争议','编者补地':'编者补注的地名','编年所指':'年表所指的地方','年表另记':'另一份年表提到的地方','签证地待核':'领取通行证的地点待确认','待核':'地点仍需查证',
 '家演':'家里演的戏','推定观演':'可能看过演出','演出异日':'演出日期有不同说法','拟演':'计划上演','题材':'作品的题材','拟发':'计划寄出','标的':'合同提到的财产'
};
const sharedRoles={'演出地点':'演出地','演出场所':'演出地','剧场':'剧院','去世地':'逝世地','丧礼':'葬礼','审理地':'审判地','任职地':'任职','传闻地':'传闻','结婚地':'婚礼地'};
const roleLabel=k=>sharedRoles[k]||k;
function atlasTopics(mode,subject,role){
 const visible=usedMapRoles[mode],chosen=placeTopic.get(role)||subject||'';
 const menu={'':'所有主题'},detail={'':'不限'};
 for(const {key,title,roles} of placeSubjects){
  const available=roles.filter(k=>visible.has(k)||k===role);
  if(!available.length)continue;
  menu[key]=title;
  if(chosen===key)for(const item of available){
   const k=roleLabel(item);detail[k]=placeRoleText[k]||k;
  }
 }
 const fields=select('subject','想了解什么',menu,chosen)+(keys(detail).length>1?select('role','具体情形（可选）',detail,roleLabel(role)||''):'');
 return '<div class="row topic-fields">'+fields+'</div>';
}
document.addEventListener('change',e=>{
 const f=e.target.form;
 if(!f||f.dataset.go!=='map'||!['mode','subject'].includes(e.target.name))return;
 const box=f.querySelector('.topic-fields');if(!box)return;
 const mode=f.elements.mode.value,changed=e.target.name==='subject';
 const tmp=document.createElement('div');
 tmp.innerHTML=atlasTopics(mode,changed?e.target.value:'','');
 if(changed){
  box.querySelector('select[name=role]')?.closest('label').remove();
  const more=tmp.querySelector('select[name=role]');
  if(more)box.append(more.closest('label'));
 }else box.replaceWith(tmp.firstElementChild);
});
const mapFilterEvents=s=>val(ev).filter(e=>e.place&&
 (inYears(e,s))&&
 (mapMode(s)==='post'?mailPlaces.has(e.role)&&isP(e.people,s.who):mapMode(s)==='all'?isP(e.people,s.who):e.here.length&&isP(e.here,mapPerson(s)))&&
 (!s.tag||s.tag===e.tag)&&(!s.subject||placeTopic.get(e.role)===s.subject)&&(!s.role||e.role===s.role||(s.subject&&roleLabel(e.role)===s.role))&&includes(s.s,e.id,e.event,eventTitle(e),e.limit,e.place,pl[e.place]?.name,pl[e.place]?.fr,pl[e.place]?.address,pl[e.place]?.modern,e.tag,e.role,e.display,e.refs));
const atlasCache=new Map();
function plane(v){
 if(atlasCache.has(v))return atlasCache.get(v);
 let [w,s,e,n]=extent[v],cx=(w+e)/2,cy=(s+n)/2,lat=Math.cos(cy*Math.PI/180),W=900,H=570;
 let scale=Math.min((W-45)/((e-w)*lat),(H-42)/(n-s));
 const proj=([x,y])=>[W/2+(x-cx)*lat*scale,H/2-(y-cy)*scale];
 const fmt=pt=>proj(pt).map(v=>v.toFixed(2)).join(',');
 function path(g){if(!g)return '';let z=g.coordinates;
  switch(g.type){
  case 'Polygon':return join(z.filter(a=>a.length>=4),a=>'M'+a.map(fmt).join('L')+'Z');
  case 'MultiPolygon':return join(z,a=>path({coordinates:a,type:'Polygon'}));
  case 'LineString':return z.length>1?'M'+z.map(fmt).join('L'):'';
  case 'MultiLineString':return join(z.filter(a=>a.length>1),a=>'M'+a.map(fmt).join('L'));
  case 'GeometryCollection':return join(g.geometries,path);
  default:return ''}
 }
 let svg='';
 if(v==='3'){
  svg=join(D.vasserot.district,a=>`<path class="district" d="${path(a.g)}" />`)+
  join(D.vasserot.water,g=>`<path class="water" d="${path(g)}"/>`)+
  join(D.vasserot.district,a=>`<text class="districtno" transform="translate(${fmt(a.center)})">${a.n}</text>`);
 }else{
  let base=D.terrain.layers[+v];
  svg=join(base.land,a=>`<path class="land" d="${path(a.g)}"/>`)+
  join(base.lake,a=>`<path class="lake" d="${path(a.g)}"/>`)+
  join(base.river,a=>`<path class="river" d="${path(a.g)}"><title>${esc(a.name)}</title></path>`);
 }
 let inc=[30,10,5,0.025][v];
 for(let i=Math.ceil(w/inc);i<=e/inc;i++){let [x]=proj([i*inc,cy]);svg+=`<path class="gridline" d="M${x} 0V570"/><text class="graticule" x="${x+5}" y="558">${+(i*inc).toFixed(3)}°</text>`}
 for(let i=Math.ceil(s/inc);i<=n/inc;i++){let [,y]=proj([cx,i*inc]);svg+=`<path class="gridline" d="M0 ${y}H900"/><text class="graticule" x="6" y="${y-4}">${+(i*inc).toFixed(3)}°</text>`}
 let result={svg,proj,cx,cy,scale,lat};atlasCache.set(v,result);return result
}
function locationList(ps,totals,selected){
 return join(ps.sort((a,b)=>byNames(a,b)),p=>
 A('map',{...state,who:mapPerson(state),id:p.id,v:chooseView(p.pt),page:'',full:'',near:'',zoom:'',x:'',y:''},
 `<span>${esc(placeName(p))}</span>${small(totals[p.id].length+' 件事')}`,p.id===selected?'place chosen':'place',p.id===selected?'aria-current="true"':''))
}
const atlasPrefs={counts:false,grid:false};
doc.addEventListener('change',e=>{
 const key=e.target.dataset?.atlas;
 if(Object.hasOwn(atlasPrefs,key))atlasPrefs[key]=e.target.checked
});
function renderAtlas(v,sites,totals,sel){
 let {svg,proj,scale}=plane(v),z=Math.max(1,Math.min(+state.zoom||1,12)),mx=450/z,my=285/z;
 let clip=(val,lo,hi)=>Math.min(hi,Math.max(lo,val));
 let cx=clip(+state.x||450,mx,900-mx),cy=clip(+state.y||285,my,570-my);
 let pts=sites.filter(p=>p.pt&&(v!=='3'||isParis(p.pt))).map(p=>[p,...proj(p.pt)]).filter(([,x,y])=>x>cx-mx&&x<cx+mx&&y>cy-my&&y<cy+my);
 const clustered=[],narrow=matchMedia('(max-width:570px), (min-width:881px) and (max-width:1060px)').matches;
 const priority=p=>({NO:10,PAR:9,ANG:8,VEN:7,VAL:6,GARG:5,MAD:4})[p.id]||0;
 pts.sort(([a],[b])=>a===sel?-1:b===sel?1:priority(b)-priority(a)||byNames(a,b)).forEach(([p,x,y])=>{
  let node=clustered.find(a=>Math.hypot(a.x-x,a.y-y)*z<(narrow?52:30));
  if(node)node.ps.push(p);else clustered.push({x,y,ps:[p]});
 });
 let boxes=[[816,2,895,81],[4,458,178,565]],mention=[];
 let markers=join(clustered,({x,y,ps})=>{
  let p=ps[0],active=p===sel,cluster=ps.length>1,label=placeName(p);
  const near=cluster?ps.map(k=>k.id).join(','):'';
  const target={...state,who:mapPerson(state),id:p.id,v,page:'',full:'',near,zoom:z,x:cx,y:cy};
  const labelList=ps.length>3?placeName(p)+'及另外'+(ps.length-1)+'处地点':ps.map(k=>placeName(k)).join('、');
  let X=450+(x-cx)*z,Y=285+(y-cy)*z,wide=Math.min(13,[...label].length)*(narrow?33:21)+12,nx=X+17,ny=Y+6;
  let hit=(a,b)=>a[0]<b[2]&&b[0]<a[2]&&a[1]<b[3]&&b[1]<a[3];
  const offset=narrow?33:20,ht=narrow?38:24;
  const options=[];
  for(const yy of [Y+ht*.28,Y-ht*.68,Y+ht*1.34])for(const xx of [X+offset,X-offset-wide])options.push([xx,yy]);
  options.push([X-wide/2,Y-offset-4],[X-wide/2,Y+offset+ht]);
  let can=false;
  if(active||(boxes.length<(narrow?7:12)&&label.length<13)){
   for(const [xx,yy] of options){
    let box=[xx-3,yy-ht,xx+wide,yy+7];
    if(box[0]<4||box[1]<3||box[2]>894||box[3]>555||boxes.some(b=>hit(box,b)))continue;
    if(clustered.some(pt=>{const a=450+(pt.x-cx)*z,b=285+(pt.y-cy)*z,d=narrow?23:13;return hit(box,[a-d,b-d,a+d,b+d])}))continue;
    nx=xx;ny=yy;boxes.push(box);can=true;break;
   }
  }
  if(active&&cluster)mention=ps.filter(item=>item!==sel);
  return `<a href="${esc(url('map',target))}" aria-label="${esc(labelList)}${ps.length>1&&ps.length<=3?'，共'+ps.length+'处地点':''}" tabindex="0" class="pin ${active?'selectedpin':''} ${p.guess?'guess':''} ${cluster?'cluster':''}"><title>${esc(labelList)}</title><g transform="translate(${X} ${Y})">
   <circle r="${narrow?30:17}" class="touchzone"/>${active?'<circle r="'+(narrow?24:16)+'" class="halo"/>':''}
   ${can&&Math.abs(ny-Y)>ht*.6?'<path class="leader" d="M0 0L'+(nx-X+Math.min(wide-10,Math.max(0,X-nx)))+' '+(ny-Y-ht*.25)+'"/>':''}
   <circle r="${narrow?cluster?16:12:cluster?9:6}" class="dot"/>
   ${cluster?'<circle class="dot counter" r="'+(narrow?24:14)+'"/>':''}
   ${cluster?'<text class="num" y="5">'+ps.length+'</text>':''}
   ${can?' <text class="markerlabel" x="'+(nx-X)+'" y="'+(ny-Y)+'">'+esc(cut(label,12))+'</text>':''}</g></a>`
 });
 let km=[2000,500,200,1][v]/(z>4?10:z>1?2:1),sw=km/111.2*scale*z;
 const pan=(a,b,t)=>opt({x:Math.round(cx+a*mx),y:Math.round(cy+b*my),v,zoom:z,near:''},t);
 const focal=pts.find(([p])=>p===sel);
 const zoom=(n,t)=>opt({v,zoom:n,x:n===1?'':n>z&&focal?Math.round(focal[1]):cx,y:n===1?'':n>z&&focal?Math.round(focal[2]):cy,near:''},t);
 const countable=clustered.some(c=>c.ps.length>1);
 const setting=(key,label)=>'<label><input type="checkbox" data-atlas="'+key+'" '+(atlasPrefs[key]?'checked':'')+'>'+label+'</label>';
 const tools=join(['3','2','1','0'],i=>opt({v:i,near:'',zoom:'',x:'',y:''},historic[i],v===i));
 return `<div class="cartomap${narrow?' compactmap':''}">
 <div class="maptools"><nav aria-label="选择地图范围">${tools}</nav>
 <div class="mapzoom">${z<12?zoom(Math.min(z*2,12),'＋ 放大'):''}${z>1?zoom(Math.max(1,z/2),'− 缩小')+zoom(1,'复位'):''}</div></div>
 ${z>1?'<div class="mapmove">'+pan(-.6,0,'向西')+pan(0,-.6,'向北')+pan(0,.6,'向南')+pan(.6,0,'向东')+'</div>':''}
 <svg class="atlasview ${v==='3'?'vass':''}" viewBox="0 0 900 570" role="group" aria-label="${historic[v]}地图，标出${pts.length}处地点。地图下方可按地名查找。">
 <g transform="translate(450 285) scale(${z}) translate(${-cx} ${-cy})">${svg}</g>
 <g class="north" transform="translate(853 45)"><text y="-9">N</text><path d="M0 0L-7 28 0 21 7 28Z"/></g>
 <g class="scale" transform="translate(24 517)"><path d="M0 -8V0H${sw}V-8"/><text x="0" y="-13">≈ ${km} km</text></g>
 ${markers}</svg>
 ${sel?.pt&&!pts.some(([p])=>p===sel)?note('这幅图里看不到'+esc(placeName(sel))+'。'+opt({v:chooseView(sel.pt),x:'',y:'',zoom:'',near:''},'在图上找到它 →')):''}
 <div class="mapfoot">
 <p class="mapcaption">圆点标出大致位置，具体住址以当时的记载为准。</p>
 <details class="mapcredit"><summary>图例与来源</summary>
 <div class="legend"><span><i class="keydot currentplace"></i>选中的地点</span><span><i class="keydot"></i>其他地点</span>${clustered.some(c=>c.ps[0].guess)?'<span><i class="keydot unsureplace"></i>位置存疑</span>':''}${v==='3'?'<span>浅色数字是巴黎旧区号</span>':''}</div>
 <div class="mapsettings">${countable?setting('counts','标出每个圆点所含的地点数'):''}${setting('grid','显示经纬网')}</div>
 ${sel?mapPosition(sel):''}
 <div class="basecredit">${v==='3'?'底色区分当时巴黎的十二个区。巴黎旧图取自斯坦福图书馆收藏的 ALPAGE 瓦瑟罗地图集（1810—1836）。':'海岸线和河流取自 Natural Earth 的现代地图，供辨认方位。'}比例尺按图中心估算。
 <div class="maplinks">${v==='3'?ext(D.vasserot.source.old.url,'巴黎旧区')+ext(D.vasserot.source.water.url,'河道')+ext(D.vasserot.licence,'ODbL 1.0 许可'):ext(D.terrain.url,'Natural Earth 公有领域底图')}</div></div></details>
 ${mention.length?group('与'+esc(placeName(sel))+'共用一个圆点的地点（'+mention.length+'）',locationList(mention,totals,sel.id),false,'nearby clusterlist'):''}
 </div>
 </div>`
}
const placeName=p=>p.id==='ANG'?'英国修女院':p.name;
const placeStories={
 NO:['诺昂是桑童年生活的地方。成名后，她又把作家、画家和音乐家请到这里。肖邦第一次来过夏天时，桑已经三十多岁。','LRD25 Y3921 Y4208 Y7667'],
 PAR:['在巴黎，桑去剧院看戏，拜访演员，也在这里开始了自己的写作生涯。知道具体街道的地方，可以在旧巴黎地图上单独查找。','Y3302 Y3303 Y3332 Y4811'],
 VEN:['桑和缪塞到了威尼斯，两人先后生病。她请医生帕杰洛来看缪塞，自己还在赶写小说，把稿子寄回巴黎。','Y3336 Y3404 Y3407 Y3419'],
 VAL:['1838 年冬，桑带着两个孩子和肖邦到马略卡岛过冬。住进山上的修道院以后，她白天教孩子读书，夜里写作。','Y3818 Y3820 Y3821 Y3904'],
 ANG:['奥罗尔十三岁时，祖母送她来巴黎寄宿。她在回廊里送走了祖母，阿利普修女就在附近。她后来和同学们四处探险，也曾认真想过留下来做修女。','C01 C02 C05 C22'],
 GARG:['从 1857 年起，桑几次来到加尔吉莱斯。她有时只住上几天，随后又回到诺昂。','Y5756 Y6069 Y64103']
};
// Let dates, not database fields, separate successive visits.
function mapDate(e){
 const d=dateOf(e).replace(/(\d)\s+(年|月|日)/g,'$1$2').replace(/([年月日])\s+(?=\d)/g,'$1').replace(/\s*至\s*/g,'至');
 return d.replace(/^(\d{4}年)(\d{1,2}月)(\d{1,2}日)至\1\2/,'$1$2$3至').replace(/^(\d{4}年)([^至]+)至\1/,'$1$2至')
}
function mapPosition(p){
 const sources={F:'法国市镇名录',B:'法国国家地址库',W:'GeoNames 地名库',I:'法国国家地理研究所',H:'瓦瑟罗巴黎旧地图',K:'英国历史建筑名录'};
 const coord=([x,y])=>'<span>'+(x<0?'西经':'东经')+Math.abs(x)+'°</span><span>'+(y<0?'南纬':'北纬')+Math.abs(y)+'°</span>';
 const split=s=>String(s||'').split(/\s+·\s+/).map(s=>s.trim()).filter(s=>s&&!/^[A-Z]{2}$/.test(s));
 const [short,...other]=split(p.fr),used=new Set([p.name,short]);
 const row=(label,html)=>html?'<div><dt>'+esc(label)+'</dt><dd>'+html+'</dd></div>':'';
 const lines=(label,parts)=>row(label,join(parts.filter(s=>!used.has(s)&&used.add(s)),s=>'<span>'+esc(s)+'</span>'));
 const address=lines('旧址',split(p.address))+lines('今址',split(p.modern))+lines('别名',other);
 const points=p.points.map(k=>D.anchors.list[k]).filter(Boolean);
 const terms=new Map();
 const coords=join(points,(a,i)=>{
  const b=D.anchors.sources[a.source],kind=sources[a.source]||b.name;
  const licence=a.source==='K'?'历史建筑名录第 1049037 号':b.rights.split(' · ')[0];
  const target=a.source==='W'?'https://creativecommons.org/licenses/by/4.0/':b.notice;
  terms.set(kind,target?ext(target,licence):esc(licence));
  const name=points.length>1?split(a.name).join('，'):'';
  return row(points.length>1?'参照点 '+(i+1):'坐标',(name?'<span>'+esc(name)+'</span>':'')+'<div class="coordinates">'+coord(a.pt)+'</div><div class="maplinks">'+ext(a.url||b.url,kind)+'</div>')
 });
 const note=p.id==='ANGERS'?'乔治·桑在这两天的日程簿里没有写明自己在昂热的住址。':p.note;
 const termsRow=terms.size?row('使用许可','<div class="maplinks">'+[...terms.values()].join('')+'</div>'):'';
 return `<section class="geodata"><h3>${esc(placeName(p))}</h3>${!p.pt?'<p>只留下了文字记载，尚不能在图上定位。</p>':''}${note?'<p>'+esc(note)+'</p>':''}<dl>${address}${coords}${termsRow}</dl>${cite(p.refs)}${ext(p.url,'查阅地名出处')}</section>`
}
function madridVisit(e){

 const source='https://fr.wikisource.org/wiki/Histoire_de_ma_vie_%28Sand%2C_%C3%A9dition_Gerhard%29/2/02';
 const originals=`<p>${ext(source,'在维基文库读《我的一生》的马德里一章')}</p>
 <div class="readinglinks">${A('event',{id:'LRD34'},'穿上制服拜访缪拉')+A('event',{id:'LRD35'},'镜子里的两个小姑娘')}</div>`;
 return `<article class="mapstory madrid">
 <time>${esc(mapDate(e))}</time>
 <p>乔治·桑小时候叫奥罗尔。她快满四岁时，母亲带她来马德里看望父亲。父亲是缪拉的副官。每次去见缪拉，她都得穿上跟父亲一样的制服。毛皮捂得她发热，饰带压得她透不过气。</p>
 <p>桑在《我的一生》里说，许多往事是母亲帮她记起的。有一场戏，只有她自己记得。她抱着白兔对镜演戏，算上镜里的影子，正好是两个小姑娘、两只兔子。</p>
 ${group('在《我的一生》里读这段回忆',originals,false,'sourcefold madridnotes')}
 </article>`
}
function angersVisit(e){
 const day=(iso,txt,body)=>`<section><time datetime="${iso}">${txt}</time><div>${body}</div></section>`;
 const read='<p>乔治·桑《日程簿》第三卷，第 392 页，1866 年 9 月 18 日和 19 日。</p>'+originalMarkup(sourceTitles.editions.AG3)+bibliography(['F20p5']);
 return `<article class="mapstory journey">
  ${day('1866-09-18','1866年9月18日',`<p>乔治·桑从普卢阿内勒出发，在欧赖吃过饭，晚上九点乘火车到了昂热。</p><p>她在《日程簿》里抱怨，晚饭又贵又难吃。好在床铺舒服，她这一夜睡得很香。</p>`)}
  ${day('1866-09-19','9月19日','<p>清晨散步时，她看到大教堂上的石雕人像。窄街两旁的老房子，在她眼里像要一齐扑倒下来。上午九点，她乘火车离开了昂热。</p>')}
  ${group('查阅这两天的记载',read+A('event',{id:e.id},'在年表中看这次停留'),false,'sourcefold journalnotes')}
  <div class="journeylinks">${A('event',{id:'Y66126'},'后来她在奥尔良停了四个钟头 →')}</div>
 </article>`
}
function visitRefs(keys){
 return refList(keys,{},'查阅这段经历的出处')
}
function placePanel(p,es){
 const here=uniq(es.flatMap(e=>e.here)),intro=placeStories[p.id];
 const show=mapPerson(state)==='A'&&intro&&arr(intro[1]).filter(k=>es.some(e=>e.id===k));
 const picks=({NO:'A11 D06 D32 Y3921 Y4208 Y4731 Y5252 Y75169 Y7667',PAR:'D13 Y3302 Y3332 Y4811 Y4822 Y5211'})[p.id]||intro?.[1]||'';
 const selected=es.filter(e=>arr(picks).includes(e.id));
 const context=show&&show.length>=2&&!(state.from||state.until||state.year||state.role||state.tag||state.s||state.mode==='all'||state.mode==='post');
 const hand=context&&selected.length>1&&selected.length<es.length;
 const detail=!!(state.full||+state.page>1),brief=hand&&!detail;
 const madrid=p.id==='MAD'&&mapMode(state)==='there'&&mapPerson(state)==='A'&&es.length===2&&['LRD34','LRD35'].every(k=>es.some(e=>e.id===k));
 const story=context&&!detail?'<p class="localstory">'+esc(intro[0])+'</p>'+group('查阅这段经历的出处',join(show,k=>'<div class="entry">'+event(k)+cite(ev[k].refs)+'</div>'),false,'sourcefold'):'';
 const item=e=>{
  if(e.id==='Y66125')return angersVisit(e);
  const caveat=mapMode(state)!=='there'&&!e.here.length&&state.role!=='小说场景'&&mapMode(state)!=='post'?
   desc(e.role==='小说场景'?'这个地点出现在小说里。':'这条记载没有说明谁亲自来过这里。'):'';
  return `<article class="mapstory"><time>${esc(mapDate(e))}</time>${A('event',{id:e.id},esc(eventTitle(e)),'mapheadline')}${caveat}${visitRefs(e.refs)}</article>`
 };
 const french=p.fr.split(/\s+·\s+/)[0],others=here.filter(k=>k!==mapPerson(state));
 return `<div class="site">
 <div class="sitehead"><h2 id="placename">${esc(placeName(p))}</h2>${french&&french!==placeName(p)?'<span class="altname" lang="fr">'+esc(french)+'</span>':''}</div>
 ${p.guess?desc('图上只标出了推测的位置。'):''}${story}
 ${hand?'<nav class="localtabs" aria-label="选择在这里的经历">'+A('map',{...state,id:p.id,who:'A',page:'',full:''},'重要经历',brief?'chosen':'')+A('map',{...state,id:p.id,who:'A',page:'',full:'1'},'全部记载',brief?'':'chosen')+'</nav>':''}
 ${madrid?madridVisit(ev.LRD34):brief?join(selected,item):paged(es,item,6)}
 ${brief?A('map',{...state,who:'A',id:p.id,page:'',full:'1'},'读完'+esc(placeName(p))+'的全部记载 →','backlink'):''}
 ${others.length?'<div class="sitend">'+group(mapPerson(state)?'还有谁到过这里？':'谁到过这里？',names(others),false,'addressfold')+'</div>':''}</div>`
}
function mapView(){
 const s=state,{period='',id='',role='',tag='',year='',from=year,until=year}=s;
 const who=mapPerson(s),mode=mapMode(s),isSchool=period==='school',novel=role==='小说场景';
 let matches=mapFilterEvents(s).sort(byYear),totals={};
 matches.forEach(x=>(totals[x.place]??=[]).push(x));
 const pts=keys(totals).map(k=>pl[k]).sort(byNames),mapped=pts.filter(x=>x.pt),textual=pts.filter(x=>!x.pt);
 let sel=id&&totals[id]?pl[id]:isSchool&&totals.ANG?pl.ANG:totals.NO?pl.NO:totals.PAR?pl.PAR:mapped[0]||pts[0],v=historic[s.v]?s.v:isSchool?'3':chooseView(sel?.id==='NO'?null:sel?.pt);
 const self=who==='A',person=self?'乔治·桑':pp[who]?.name||who;
 const title=novel?'她把故事写在了哪里？':isSchool&&self?'她在巴黎寄宿的两年':mode==='post'?'信封上的地点':mode==='all'?(person?'与'+person+'有关的地点':'生活和作品里的地点'):person?person+'去过的地方':'他们去过的地方';
 const hint=novel?'这里标出的是小说里的场景。':isSchool?'奥罗尔十三岁时到巴黎的英国修女院寄宿。按卢班编的年表，她在1818年1月12日入学，1820年4月12日离校。':mode==='post'?'地址和邮戳记录了信的行程。寄信人未必到过那里。':mode==='all'?'这里也包括她想去的地方、信上的地址和小说的场景。':'';
 const chosen=(target,t,ok)=>A('map',target,t,ok?'chosen':'',ok?'aria-current="page"':'');
 const nav=`<nav class="tabs" aria-label="按地点与人的关系查找">${chosen({},'她的足迹',mode==='there'&&self&&!isSchool)+chosen({mode:'post'},'书信地址',mode==='post')+chosen({mode:'all',role:'小说场景'},'小说场景',novel)+chosen({mode:'all'},'全部地点',mode==='all'&&!novel&&!isSchool)}</nav>`;
 const whereMenu={'there':'只看本人去过的地方',post:'看收件地址和邮戳',all:'包括提及、计划和虚构'};
 const form=filter('map',(isSchool?'<input type="hidden" name="period" value="school">':datesRange(from,until))+personMenu(who)+textin('s','地名或事情','诺昂、威尼斯、Nohant…')+select('mode','查找范围',whereMenu,mode)+group('更多条件',atlasTopics(mode,s.subject,role)+(tag?textin('tag','事件主题'):''),!!(role||s.subject||tag),'subfilter'),{},'查地图',false);
 const options=group('查地名、人物或年份',form,!!(from||until||s.s||tag||who&&!self),'searchmore mapsearch');
 const picks=['NO','PAR','VEN','VAL','GARG','MAD'].filter(k=>totals[k]);
 const presets=`<div class="mapchoices">${join(picks,k=>A('map',{...s,who,id:k,page:'',v:chooseView(pl[k].pt),x:'',y:'',near:'',zoom:''},esc(placeName(pl[k])),sel?.id===k?'chosen':''))}${isSchool?A('map',{},'回到她一生的足迹 →'):self&&mode==='there'&&!from&&!until&&!s.s?A('map',{period:'school',who:'A',id:'ANG',v:'3'},'在巴黎寄宿时'):''}</div>`;
 lastTitle=title;
 return `<div class="atlasintro"><h1 id="title">${esc(title)}</h1>${desc(hint)}</div><div class="atlasbar">${nav}${options}</div>`+rangeNotice(s)+
 (!matches.length?missing('没有找到相关的记载。可以放宽年份，或把查找范围改成“包括提及、计划和虚构”。'):
 (id&&!totals[id]?note('所选地点不在这个范围内，以下显示其他符合条件的地点。'):'')+
 `<div class="split maplayout"><div id="atlas">${mapped.length?renderAtlas(v,mapped,totals,sel):'<div class="cartomap">'+note('这些地点还不能在图上定位。可以按地名查阅。')+(sel?group('查阅地名出处',mapPosition(sel),false,'mapcredit'):'')+'</div>'}
 <div class="atlasindex">${presets}
 ${mapped.length?group('按地名查找全部'+mapped.length+'处地点',locationList(mapped,totals,sel?.id),mapped.length<=6,'nearby'):''}
 ${textual.length?group('还有'+textual.length+'处只留下了文字记载',locationList(textual,totals,sel?.id),!mapped.length,'nearby'):''}
 </div></div><aside id="site" tabindex="-1" aria-labelledby="placename">${sel?'<button type="button" class="backtomap" data-act="backtomap">↑ 回到地图</button>'+placePanel(sel,totals[sel.id]):''}</aside></div>`)
}
