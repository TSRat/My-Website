'use strict';
const byYear=(a,b)=>String(a.lo||'9999').localeCompare(b.lo||'9999')||String(a.hi||'9999').localeCompare(b.hi||'9999');
const byNames=(p,q)=>p.name.localeCompare(q.name,'zh-Hans');
const personKey=p=>[p.id,p.name,p.fr,...p.aliases,p.role].join(' ');
const inYears=(e,s=state)=>{
 let from=s.year||s.from,until=s.year||s.until;
 if(s.period==='school')return e.lo&&e.hi&&e.lo>='1818-01-12'&&e.hi<='1820-04-12';
 if(from&&until&&from>until)return false;
 return (!from||(e.hi||e.lo||'')>=from+'-01-01')&&(!until||(e.lo||e.hi||'9999')<=until+'-12-31')
};
const rangeNotice=s=>s.from&&s.until&&s.from>s.until?note('起年晚于止年，请交换两端。'):'';
const dynLabel=(s=state)=>s.period==='school'?'1818.01.12 – 1820.04.12':s.year||[s.from||'最早',s.until||'最晚'].join(' – ');
const taglist=kind=>Object.fromEntries(uniq(kind).sort((a,b)=>a.localeCompare(b,'zh-Hans')).map(t=>[t,t]));
const matchesPerson=(k,s)=>!s||(pp[s]?s===k:pp[k]&&includes(s,personKey(pp[k])));
const personMenu=(v,k='who')=>textin(k,'人物','如 肖邦、阿利普',(v==='A'?'乔治·桑':pp[v]?.name)||v||'','list="namebank"')+'<datalist id="namebank">'+join(val(pp).sort(byNames),p=>`<option value="${p.id==='A'?'乔治·桑':esc(p.name)}">${esc(p.fr)}</option>`)+'</datalist>';
const isP=(a,who)=>!who||a.some(k=>pp[who]?k===who:matchesPerson(k,who));
const peopleForYear=(x,from,until)=>x.events.map(k=>ev[k]).filter(e=>inYears(e,{from,until}));
function yearlyChart(src=val(ev),s=state,r='years',keep={}){
 let data={};src.forEach(e=>{if(e.yr>=1804&&e.yr<=1876)data[e.yr]=(data[e.yr]||0)+1});
 let mx=Math.max(1,...val(data));
 if(!keys(data).length)return '';
 return `<div class="hist" aria-label="1804 至 1876 各年起始记录数">${join(keys(D.years),y=>{
 let n=data[y]||0,active=s.year===y||(+s.from<=+y&&+s.until>=+y);
 return A(r,{...keep,year:y},`<span style="height:${n?Math.max(5,Math.ceil(n/mx*100)):1}%"></span>${y==='1804'||y==='1876'||+y%10===0&&+y!==1810?'<i>'+y+'</i>':''}`,active?'hot':'',`aria-label="${y} 年，${n} 条起始记录" title="${y}　${n} 条"`)
 })}</div><p class="small">柱高按起始年计条数。点击查看该年及跨年记录。早年、身后和年界不明的材料另见全表。</p>`
}
function eventRow(x){return headlineEvent(x,'entryonly')}
function eventView(){
 let e=ev[state.id];if(!e)return missing('没有找到这件事。','years');
 let ties=val(rr).filter(a=>a.event===e.id),lc=uniq(e.refs.flatMap(t=>lq.get(t)||[])),age=ageAt(e);
 const plus=extraReading(e.id),who=e.people.filter(k=>k!=='A'),where=e.place&&pl[e.place];
 let list=yearHighlights(e.yr).filter(id=>id!==e.id);
 const time=mapDate(e)+(age?'　'+age.replace(/(\d)\s+岁/g,'$1岁'):'');
 const lead=eventBody(e),ordered=e.refs;
 return heading(time,eventTitle(e),lead,A('years',{year:e.yr},'← 回到'+e.yr+'年')+ (where?A('map',{id:e.place,mode:e.here.includes('A')?'there':'all',who:e.here.includes('A')?'A':'',from:e.yr,until:e.end},'在地图上看'+esc(placeName(where))+' →'):'')) +
 `<div class="storygrid"><article>
 ${plus?'<p>'+plus+'</p>':''}
 ${who.length?item('有关人物',names(who),true):''}
 ${e.here.length&&!e.here.includes('A')&&where?desc('材料明确写到来到这里的是'+e.here.map(k=>pp[k]?.name).filter(Boolean).join('、')+'。'):''}
 ${e.refs.length?'<h2>这件事见于哪些记载</h2>'+bibliography(ordered):''}
 </article><aside>
 ${ties.length?'<h2>人物之间的往来</h2>'+join(ties,relationRow):''}
 ${lc.length?'<h2>相关书信</h2>'+letters(lc):''}
 ${list.length?'<h2>同一年</h2>'+join(list,k=>eventRow(ev[k])):''}
 ${eraFor(e.yr)?A('years',{era:eraFor(e.yr).from},esc(eraFor(e.yr).title)+' →','backlink'):''}
 </aside></div>`
}
function yearView(){
 let {year='',from='',until='',who='',tag='',s='',period=''}=state;
 let chosen=eras.find(a=>String(a.from)===state.era);
 if(!state.all&&!from&&!until&&!who&&!tag&&!s&&!period){
   if(!year)return yearsOverview(chosen);
   if(eraFor(year))return annualView(+year)
 }
 let controls={year,from,until,period};
 let all=val(ev).filter(e=>isP(e.people,who)&&(!tag||tag===e.tag)&&includes(s,e.id,e.event,eventTitle(e),eventBody(e),e.limit,e.place,pl[e.place]?.name,e.tag,e.display,e.refs));
 let shown=all.filter(e=>inYears(e,controls)).sort(byYear);
 let tags=taglist(val(ev).map(e=>e.tag));
 let label=period==='school'?'在巴黎寄宿的两年':year?year+' 年的事件':until==='1803'?'奥罗尔出生前的家事':'查找生平事件';
 let intro=period==='school'?'从 1818 年 1 月 12 日到 1820 年 4 月 12 日。两端日期都是根据材料推算的。这期间也发生了与学校无关的事。':'';
 return heading('生平年表',label,intro,A('years',{},'← 回到她的一生')+(year?A('years',{year},'读这一年的主要经历'):'')+A('map',{...controls,who,mode:'all',tag,s},'查看相关地点 →'))+
 filter('years',(period==='school'?'<input type="hidden" name="period" value="school">':textin('from','从哪年起','不限',year||from,'inputmode="numeric" maxlength="4" pattern="[0-9]{4}"')+textin('until','到哪年为止','不限',year||until,'inputmode="numeric" maxlength="4" pattern="[0-9]{4}"'))+personMenu(who)+select('tag','事件类型',{'':'全部',...tags})+textin('s','事件或地点','如 结婚、意大利'),{all:1},'查找')+
 rangeNotice(state)+paged(shown,eventRow,14,'page',missing('暂时没有符合这些条件的事件。可以扩大年代范围或改用人名搜索。','years',{all:1}))
}
const circles=[
 ['family','家人和老师','G S MD DE CD MS SO CLG LCAL AUS AL EL'],
 ['close','伴侣和挚友','JS MU CH AMAN GFL FR MAG PVIA MAR'],
 ['writing','写作与出版','BZ PLX SB VHUG DUFI ITUR MLEV'],
 ['art','音乐、绘画和戏剧','ED LZ CH PVIA MS CLG'],
 ['public','政治与社会活动','PLX LR48 LAMN PROL VHUG']
].map(([id,title,ids])=>({id,title,ids:arr(ids)}));
const personWorks={A:'memoir',CH:'majorque',MS:'francois',GFL:'flaubert',CD:'mauprat',JS:'indiana',LR48:'republique',MU:'lelia'};
function personRole(p) {
 const role=p.role||'';
 if(/伊波利特·韦尔涅|欧仁·朗贝尔|玛丽·达古|夏尔·蓬西|夏尔·迪韦尔内/.test(role))return role;
 return role.replace(/·通信$/,'，与乔治·桑有书信往来').replace(/·/g,'，')
}
const cardName=k=>k==='A'?'奥罗尔·杜邦（乔治·桑）':pp[k]?.name||'';
function personRow(p){
 const title=whoIntro[p.id]||personRole(p);
 return A('people',{id:p.id},`<div><h3>${esc(cardName(p.id))}</h3><span lang="fr">${esc(p.fr)}</span><p>${esc(title)}</p></div><span class="forward" aria-hidden="true">→</span>`,'friendrow')
}
function peopleView(){
 let {id,s='',year='',role='',circle=''}=state;
 if(id)return personPage();
 let chosen=circles.find(x=>x.id===circle),all=s||role||year||circle==='all';
 const preferred=uniq(['A',...circles.flatMap(x=>x.ids)]);
 const priority=p=>!s?0:p.name===s||p.fr===s?-3:p.aliases.some(x=>norm(x)===norm(s))?-2:norm(p.name).includes(norm(s))?-1:0;
 const list=val(pp).filter(p=>includes(s,personKey(p))&&includes(role,p.role)&&(!year||p.events.some(k=>inYears(ev[k]))||p.relations.some(k=>inYears(rr[k])))).sort((a,b)=>priority(a)-priority(b)||Number(preferred.includes(b.id))-Number(preferred.includes(a.id))||byNames(a,b));
 const header=heading('乔治·桑','她身边的人','从诺昂家里的亲人到巴黎文坛的朋友，点开姓名就能看两个人在何时相识、共同经历过什么，或读他们之间的信。');
 const form=filter('people',textin('s','姓名、别名或法文名','莫里斯、肖邦、Flaubert…')+textin('role','身份','作家、教师、画家…')+yrInput(),{},'找人');
 const menu=tabbar(Object.fromEntries([...circles.map(c=>[c.id,c.title]),['all','全部人物']]),all?'all':(chosen||circles[0]).id,'circle');
 const guide=all||chosen&&chosen.id!=='family'?'':`<p class="checkintro">${pers('A','乔治·桑')}小时候名叫奥罗尔。她的父亲和儿子都叫莫里斯。${A('letters',{},'查他们的家书 →','inline')}</p>`;
 return header+form+menu+guide+`<div class="friendlist">${all?paged(list,personRow,18,'page',missing('没有找到符合这些条件的人。可以只填姓氏，或试试法文拼法。','people')):join((chosen||circles[0]).ids.filter(k=>pp[k]),k=>personRow(pp[k]))}</div>`
}
const displayRelation=r=>r.kind==='通信著录'&&ll[r.letter]?letterWho(ll[r.letter]):({任教母:'担任教母',任教父:'担任教父',母:'是对方的母亲',父:'是对方的父亲','说明忍泪':'解释为什么忍住眼泪','安慰并劝去玩':'安慰她，劝她去玩','听到死讯':'得知对方去世','教理问答':'上教理课','姐妹及病中护理':'照料生病的姐妹','获知死讯倒下':'听见死讯后倒下'})[r.kind]||r.kind;
const tieDate=r=>r.letter&&ll[r.letter]?letterWhen(ll[r.letter]):ev[r.event]&&ev[r.event].display===r.date?dateOf(ev[r.event]):(r.date?dateOf({display:r.date,accuracy:r.accuracy}):'日期不详');
function relationRow(r){
 const e=ev[r.event],l=ll[r.letter];
 const info=e?eventBody(e):l?letterSummary(l):'';
 return `<div class="entry">${l?'':`<p class="tiepair">${pers(r.source)}　→　${pers(r.target)}</p>`}
 <h3>${esc(l?letterWho(l):diagramTie(r))}</h3>${small(tieDate(r))}${desc(info)}
 ${e?'<p>'+event(e.id,true)+'</p>':''}${l?'<p>'+A('letter',{id:l.id},l.toc?.url?'查看这封信和法文原文 →':'查看这封信的日期和出处 →','ref')+'</p>':''}
 ${refList(r.refs,{},'查看这段来往的出处')}${r.detail?group('关于这段来往的补充说明',desc(micro(r.detail))):''}</div>`
}
// Short labels are local to the diagram. Person records and link names retain the full identity.
const diagramNames={MD:'父亲莫里斯',MS:'儿子莫里斯',G:'玛丽-奥罗尔',S:'苏菲',DF:'弗朗格伊',CH:'肖邦',GFL:'福楼拜',SO:'索朗日',CD:'卡西米尔',JS:'朱尔·桑多',MU:'缪塞',CA:'卡罗琳',HY:'伊波利特',DV:'玛丽·多瓦尔',LU:'吕西',MAR:'马利亚尼',FR:'罗利纳',AS:'德·塞兹',PAU:'波利娜',MAG:'玛丽·达古',ABR:'奥古斯蒂娜',GAS:'加布里埃尔',HA:'亨利·哈里斯',EW:'埃米莉',DVER:'杜韦尔内',JBC:'布夸朗',FDUR:'迪里-迪弗雷纳',JLAMB:'朗贝尔',EREG:'雷尼奥'};
const diagramName=(id,r)=>id==='A'?((r?.lo||'').slice(0,4)>='1832'?'乔治·桑':'奥罗尔'):diagramNames[id]||pp[id].name;
const mailStory={
 'MD-90-I':'从巴黎寄给母亲的信','MD-97-II':'他等不及母亲回信了','MD-99-X':'感谢母亲的好意','MD-99-XI':'说起前一晚的晚餐','MD-100-XII':'告诉母亲他当天动身','MD-105-XVIII':'在科隆写给母亲','MD-109-XXIX':'说起有母亲在的幸福','MD-110-XXXI':'从科隆寄回的家书',
 'LB-4':'清晨给孙女道别','LB-104':'写下对家庭生活的盼望','LB-336':'到巴黎后向儿子报平安','LB-540':'告诉儿子她受冻病了','LB-3702':'盼肖邦偶尔告诉她近况','LB-3876':'告诉儿子她为政府写了什么',
 'LB-S1136':'邀朗贝尔夫妇听歌剧','LB-16642':'谈到歌剧和探病','LB-16643':'从剧院回来后写的信'
};
const cautiousTies={
 Tc508112163:'登记为父亲，血缘不明',T9e5d4f66ad:'是否成婚尚无定论',Tc452bce97e:'可能是苏菲此前的伴侣',T902e16a09d:'托人带纸条，人选存疑',
 T1ff48e8ed4:'卢班推测两人约在此时分手',T06b364988f:'约在这时见过面',T19901796b9:'卢班推测两人约在此时相恋',
 Te2a6f31e2d:'卢班认为两人月底成为情人',Td47890ff63:'佩罗认为两人在这时相恋',Td207fdfa85:'据杰克记载，搬进山中修道院',
 T6b115c6bcb:'卢班在此时看出恋情的迹象',Td57b430fa5:'父女抵达的日期有分歧',T23ceb2337c:'辞退园丁，可能只是暂时的',Tc3720bbd1f:'可能是一起演戏的玩伴'
};
const diagramTie=(r,subject)=>{
 if(cautiousTies[r.id])return cautiousTies[r.id];
 if(r.letter&&ll[r.letter]){
  if(mailStory[r.letter])return mailStory[r.letter];
  const to=r.target;
  if(r.source==='MD'&&to==='G')return '莫里斯写给母亲的信';
  if(r.source==='G'&&to==='MD')return '母亲给莫里斯的信';
  return subject===r.source?'写给'+diagramName(to,r)+'的信':diagramName(r.source,r)+'的来信';
 }
 if(!['母','父'].includes(r.kind))return displayRelation(r);
 const name=id=>id==='MD'||id==='MS'?'莫里斯':diagramName(id,r);
 return name(r.source)+'是'+name(r.target)+'的'+r.kind+'亲'
};
function relationGraph(p,ties,from,until){
 if(!ties.length)return desc('这段时间没有找到两人往来的具体记载。还可以看看下方的生平事件与书信。');
 let {tie='',direction='',partner=''}=state,chosen=ties.find(t=>t.id===tie)||ties[0];
 // Keep adjacent accounts of a single event together where possible, even at a page boundary.
 let pages=[],here=0;
 for(let start=0;start<ties.length;){
  let end=Math.min(start+8,ties.length);
  while(end<ties.length&&end-start<12&&ties[end-1].event&&ties[end].event===ties[end-1].event)end++;
  if(ties.length-end<=2&&ties.length-start<=12)end=ties.length;
  if(ties.indexOf(chosen)>=start&&ties.indexOf(chosen)<end)here=pages.length;
  pages.push({start,items:ties.slice(start,end)});start=end;
 }
 let {start,items:visible}=pages[here],prev=pages[here-1]?.items[0],next=pages[here+1]?.items[0];
 const peek=(r,s)=>r?.lo?s+'　'+r.lo.slice(0,4):s;
 const pageLink=(r,x)=>r?opt({tie:r.id},x):'';
 const day=r=>esc(tieDate(r).replace(/ *([年月日]) */g,'$1')).replace(/(\d{4}年)?(\d{1,2}月\d{1,2}日)/g,'$1<wbr><time class="tieday">$2</time>');
 return `<div class="spread"><h2>人物关系图</h2><div class="row">${pageLink(prev,peek(prev,'← 上组'))} ${small((start+1)+'–'+(start+visible.length)+' / '+ties.length)} ${pageLink(next,peek(next,'下组')+' →')}</div></div>
 <p class="small">点日期或事件读这次往来的记载，点右侧姓名看对方的经历。${from||until?'有些事只知道大致时间，可能落在所选年份前后。':''}</p>
 <div class="net"><div class="hub" title="${esc(p.name)}">${esc(diagramName(p.id,visible[0]))}</div><div class="branches">${join(visible,r=>{
 let out=r.source===p.id,other=out?r.target:r.source;
 return `<div class="branch">${A('people',{id:p.id,from,until,direction,partner,tie:r.id},`<span>${day(r)}</span><b>${esc(diagramTie(r,p.id))}</b>`,'edge '+(out?'away':'back')+(r===chosen?' current':''),`aria-label="${esc(pp[r.source].name+' → '+pp[r.target].name+'　'+(r.letter||cautiousTies[r.id]?diagramTie(r,p.id):r.kind)+'　'+tieDate(r))}" ${r===chosen?'aria-current="true"':''}`)}
 ${A('people',{id:other,from,until},esc(diagramName(other,r)),'node',`aria-label="${esc(pp[other].name)}" title="${esc(pp[other].name)}"`)}</div>`
 })}</div></div>
 <div id="edge-note">${relationRow(chosen)}</div>
 ${group('按文字顺序读这组往来',join(visible,relationRow))}`
}
const datesRange=(from='',until='')=>textin('from','从哪年起','不限',from,'inputmode="numeric" maxlength="4" pattern="[0-9]{4}"')+textin('until','到哪年为止','不限',until,'inputmode="numeric" maxlength="4" pattern="[0-9]{4}"');
function personPage(){
 let {id,year,from=year||'',until=year||'',direction='',partner=''}=state,p=pp[id];
 if(!p)return missing('没有找到这个人。','people');
 const range={from,until},w=works.find(a=>a.id===personWorks[id]);
 let ties=p.relations.map(k=>rr[k]).filter(r=>inYears(r,range)&&(!direction||(direction==='out'?r.source===id:r.target===id))&&matchesPerson(r.source===id?r.target:r.source,partner)).sort(byYear);
 let es=peopleForYear(p,from,until).sort(byYear),ls=p.letters.filter(k=>mailFalls(ll[k],from,until));
 let facts=whoIntro[id]||'',refs=uniq(arr(p.refs)),alias=uniq(p.aliases.filter(x=>x!==p.fr&&x!==p.name));

 const label=({MD:'莫里斯·杜邦',MS:'莫里斯·迪德望',AL:'阿利普修女',PL:'普莱特修女',AC:'阿莉西亚修女',A:'乔治·桑'})[id]||cardName(id);
 const noteText=({AL:'乔治·桑在自传里写作 Alippe。修女院的历史记下了阿利普和普莱特的本名，也说明了两人的姐妹关系。名录将阿利普的去世时间记为1819年。',PL:'桑在自传里称她为普莱特。院史提到了这个绰号，来历却没有说清楚。',AC:'修女院承认这种精神上的母女关系。奥罗尔仍由自己的家人监护。',SX:'这位莫里斯是玛丽的父亲。后来，玛丽的儿子、乔治·桑的儿子也都叫莫里斯。',CA:'与女演员玛丽·多瓦尔的女儿卡罗琳同名。',DF:'杜邦一家有好几位男性使用这个姓氏，可以用他的全名和亲属关系来辨认。',A:'她的早年生活多用奥罗尔这个名字。书上署名 J. Sand 时，她还在和儒勒·桑多合写。'})[id]||'';
 const reading=w?workLink(w,'inline'):'';
 const surname=p.fr&&p.fr!==label&&p.fr!==p.name?'<span lang="fr">'+esc(p.fr)+'</span>':'';
 const family=id==='MD'?'乔治·桑的儿子也叫莫里斯，全名是'+pers('MS','莫里斯·迪德望')+'。':id==='MS'?'和他同名的外祖父'+pers('MD','莫里斯·杜邦')+'是乔治·桑的父亲。':'';
 const others=p.same.filter(k=>!family||!['MD','MS'].includes(k));
 const identity=(alias.length?'<p>其他写法有'+esc(alias.join('、'))+'。</p>':'')+
 (noteText?'<p>'+esc(noteText)+'</p>':'')+(others.length?'<p>'+(id==='AL'||id==='PL'?'她的姐妹　':'容易混淆的名字　')+names(others)+'</p>':'')+
 (p.lex.length?'<p>'+join(p.lex,(x,i)=>ext(x.url,'查阅法文人名索引'+(p.lex.length>1?' '+(i+1):'')),' ')+'</p>':'');
 const actions=[A('people',{},'← 人物目录'),p.events.length?A('years',{...range,who:id},'在年表中看'):'',p.letters.length?A('letters',{who:id,...range},'读往来书信'):'',p.events.some(k=>ev[k]?.place)?A('map',{...range,who:id,mode:'all'},'看相关地点'):''].join('');
 lastTitle=label;
 const header=`<div class="biohead"><div class="nameline"><h1 id="title">${esc(label)}</h1>${surname}</div>
 <p class="biointro">${esc(facts||personRole(p))}${family}</p>
 <nav class="bioactions" aria-label="相关内容">${actions}</nav></div>`;
 const more=identity+(refs.length?'<div class="readrefs">'+bibliography(refs)+'</div>':'');
 const about=more?group(identity&&refs.length?'其他名字和人物出处':identity?'其他名字与身份':'查阅人物出处',more,false,'aboutfriend identity'):'';
 const filterForm=filter('people',datesRange(from,until)+textin('partner','和谁来往','姓名或法文名',pp[partner]?.name||partner)+select('direction','在图中查看',{'':'双方的来往',out:'此人做过的事',in:'对方做过的事'}),{id},'查找');
 const left=`<div class="portraitgraph">${relationGraph(p,ties,from,until)}${!ties.length&&p.relations.length?A('people',{id},'查看全部来往 →','backlink'):''}</div>`;
 const right=`<aside class="personaside">${es.length||p.events.length?'<h2>与'+esc(p.name)+'有关的事</h2>'+group('按年份查找',yearlyChart(p.events.map(k=>ev[k]),range,'people',{id}))+paged(es,x=>'<p>'+event(x.id,true)+'</p>',6,'page',desc('这段时间没有找到相关事件。')):''}
 ${ls.length?'<h2>往来书信</h2>'+join(ls.slice(0,5),k=>`<p>${letter(k,true)}</p>`)+(ls.length>5?A('letters',{who:p.id,...range},'查看全部书信 →'):''):''}${!es.length&&!ls.length&&facts?'':!p.events.length&&!ls.length?cite(refs):''}</aside>`;
 return header+(reading?'<div class="biolinks">'+reading+'</div>':'')+'<div class="biofilters">'+about+group('按年代或往来对象查找',filterForm,!!(from||until||partner||direction),'searchmore')+'</div>'+rangeNotice(range)+`<div class="split person">${left}${right}</div>`
}
// 一封信可以有多个著录，保留每一版的题年、目录年和改订日期。
const mailTopic={
 'MD-97-II':'奥罗尔还没出生。她的父亲莫里斯写信告诉自己的母亲，他等不及回信，已经作了决定。','LB-4':'清晨五点，祖母写信给在巴黎寄宿的奥罗尔，跟她道别。','LB-104':'奥罗尔写下她设想的家庭生活，留给丈夫回来时看。',
 'LB-336':'抵达巴黎后，桑给儿子报了平安。她说一路顺利，自己身体很好。','LB-540':'又一次到巴黎时，桑告诉儿子，自己一路受冻，抵达时又累又病。',
 'LB-3702':'在这封已知的最后一封去信里，桑希望肖邦偶尔让她知道近况，其他事不必再提。',
 'LB-3876':'桑告诉儿子，她当天为政府起草了两份通函，一份给公共教育部，一份给内政部。',
 'LB-3899':'一出戏终于演了，桑盼着自己每天能有一两个钟头喘口气。',
 'SGF-66':'写小说时，真的能把自己的心留在作品之外吗？桑在信里追问福楼拜。',
 'T4-09-0012':'旧选本把桑同福楼拜谈写作的信排在 1863 年。两人的往返信件指向 1866 年，具体是哪一天还有分歧。',
 'LB-9922':'桑解释自己怎样评论《萨朗波》。她觉得提一点保留意见，才能让人相信自己的钦佩是真心的。',
 'T1-02-0023':'奥罗尔告诉母亲，自己不知道当天的日期，只记得是四旬期的第二个星期日。旧版目录把信列入 1825 年，后来的编者把它定在 1824 年 3 月 14 日。'
};
const letterShelves=['LB-336','LB-3702','LB-3876','SGF-66','LB-9922','LB-3899','LB-4','MD-97-II'];
const letterTitles={A:'乔治·桑',MS:'儿子莫里斯',MD:'父亲莫里斯',G:'祖母玛丽-奥罗尔',SO:'女儿索朗日',S:'母亲苏菲',CD:'丈夫卡西米尔',GFL:'福楼拜',CH:'肖邦'};
const mailSources={'自传嵌信':'收入《我的一生》的信','校本补索':'见《通信集》及其注释','旧选本来信':'旧版书信选集所收来信','亲属信刊本':'已出版的家书','卢班引来信':'卢班在《通信集》中引用的来信','卢班第一卷':'卢班编《通信集》第一卷','六卷选本':'《乔治·桑书信选》六卷本','岛上通信选本':'马略卡岛时期的书信选集','通信集补遗':'《通信集》补遗'};
const mailSource=x=>mailSources[x.family]||x.family;
function mailName(k,l){
 if(l.sender!=='A'&&l.recipient!=='A'){
   const names={SO:'索朗日·迪德望',S:'苏菲·德拉博德',MS:'莫里斯·迪德望',G:'玛丽-奥罗尔·德·萨克森',MD:'莫里斯·杜邦',CD:'卡西米尔·迪德望'};
   if(names[k])return names[k]
 }
 if(k==='A')return l.id==='T1-02-0023'||+l.year&&+l.year<1832?'奥罗尔':'乔治·桑';
 return letterTitles[k]||pp[k]?.name||'姓名未确定的收信人'
}
function letterWho(l){
 if(l.id==='LB-S1136')return '乔治·桑写给欧仁和埃斯泰尔夫妇';
 if(l.id==='LB-16642'||l.id==='LB-16643')return '乔治·桑写给儿子莫里斯和儿媳莉娜';
 if(l.sender==='CH'&&l.recipient==='SO')return '肖邦写给乔治·桑的女儿索朗日';
 if(l.sender==='SO'&&l.recipient==='MS')return '索朗日写给哥哥莫里斯·迪德望';
 if(l.sender==='MD'&&l.recipient==='G')return '莫里斯·杜邦写给母亲玛丽-奥罗尔';
 if(l.sender==='G'&&l.recipient==='MD')return '玛丽-奥罗尔写给儿子莫里斯·杜邦';
 return mailName(l.sender,l)+'写给'+mailName(l.recipient,l)
}
const fMonths='janvier fevrier mars avril mai juin juillet aout septembre octobre novembre decembre'.split(' ');
function letterWhen(l){
 if(l.id==='T1-02-0009'||l.id==='LB-1')return '约 1812 年';
 if(l.id==='T1-02-0023')return '1824 年或 1825 年';
 if(l.id==='T4-09-0012')return '1866 年（旧版作 1863 年）';
 if(l.id==='MD-97-II')return '1798 年，具体日期存疑';
 const y=l.year,txt=norm(l.dat),m=fMonths.findIndex(a=>txt.includes(a));
 if(!y)return '写信年份不详';
 if(m>=0&&/^\d{4}$/.test(y)&&!/[\[\]?（）]|\d\s*[-–至]\s*\d/.test(l.dat)){
 const day=l.dat.match(/(?:^|[^\d])(\d{1,2})(?:er)?\s+[a-zéûôà]+(?:[,\s.]|$)/i);
 if(day&&+day[1]<=31&&+day[1]&&norm(day[0]).includes(fMonths[m]))return y+' 年 '+(m+1)+' 月 '+(+day[1])+' 日'
 }
 return /\?/.test(l.dat)?'约 '+y+' 年':y+' 年'
}
function letterSummary(l){return mailTopic[l.id]||(!/(?:参[A-Z]|[A-Z]+\d|文件\d|第?\d+号|\d+ 号|校本|对照表)/.test(l.topic)?l.topic:'')||''}
function mailFalls(l,from,until,basis=''){
 let years=uniq([l.year,...(l.corrected?.match(/\b1[78]\d\d\b/g)||[]),l.toc?.year].map(y=>String(y||'').match(/1[78]\d{2}/)?.[0]));
 if(basis==='header')years=[l.year];if(basis==='revision')years=l.corrected?.match(/\b1[78]\d\d\b/g)||[];
 if(from&&until&&from>until)return false;
 return !(from||until)||years.some(y=>y&&(!from||y>=from)&&(!until||y<=until))
}
function letterItem(l){
 const body=letterSummary(l);
 return A('letter',{id:l.id},`<div class="postmark">${esc(letterWhen(l))}${l.corrected?small('另有日期考订'):''}</div><div><h3>${esc(letterWho(l))}</h3>
 ${body?'<p>'+esc(body)+'</p>':l.dat||l.to?'<p lang="fr">'+esc(cut([!pp[l.recipient]?l.to:'',l.dat].filter(Boolean).join('　'),105))+'</p>':''}
 <small>${esc(mailSource(l))}${l.toc?.url?'　可读法文原信':''}</small></div><span class="forward" aria-hidden="true">→</span>`,'mailrow')
}
function lettersView(){
 const {who='',direction='',family='',status:st='',s='',basis='',year='',from=year,until=year}=state;
 const all=!!(who||direction||family||st||s||basis||from||until||state.all);
 const list=all?val(ll).filter(l=>{
 if(!mailFalls(l,from,until,basis))return false;
 if(!isP(direction==='out'?[l.sender]:direction==='in'?[l.recipient]:[l.sender,l.recipient],who))return false;
 return (!family||l.family===family)&&(!st||(st==='version'?l.corrected:l.toc?.url))&&includes(s,letterWho(l),l.no,l.to,l.person,l.dat,l.corrected,l.topic,letterSummary(l));
 }).sort((a,b)=>(Number(a.year)||9999)-(Number(b.year)||9999)||Number(!!b.refs.length)-Number(!!a.refs.length)):letterShelves.map(k=>ll[k]);
 const title=who?(pp[who]?.name||who)+(direction==='out'?'写的信':direction==='in'?'收到的信':'的往来书信'):'书信往来';
 const head=heading('乔治·桑',title,'乔治·桑在信里谈孩子、朋友和写作。可以从写信人或收信人找起，也可以按年份查阅。遇到同一封信有两种日期，点开就能对照。',all?A('letters',{},'← 书信选读'):'');
 const byWho=(k,t,d='')=>A('letters',{who:k,direction:d},t,who===k&&direction===d?'chosen':'');
 const jumps=`<nav class="plainmenu" aria-label="按写信人与收信人查找">${A('letters',{},'书信选读',!all?'chosen':'')}${byWho('MS','写给儿子莫里斯','in')}${byWho('MD','父亲莫里斯的信','out')}${byWho('CH','肖邦')}${byWho('GFL','福楼拜')}${A('letters',{all:1},'全部书信',state.all&&!who&&!direction&&!st?'chosen':'')}</nav>`;
 const more=select('family','来源',{'':'所有版本',...Object.fromEntries(keys(taglist(val(ll).map(x=>x.family))).map(k=>[k,mailSources[k]||k]))})+select('status','可读内容',{'':'全部',version:'有日期考订',read:'有公开原文'})+select('basis','按哪一年查找',{'':'各版均查',header:'原选本年份',revision:'校订年份'});
 const form=filter('letters',personMenu(who)+select('direction','此人是',{'':'写信人或收信人',out:'写信人',in:'收信人'})+datesRange(from,until)+textin('s','姓名、地名或主题','巴黎、Nohant…')+group('版本和日期',`<div class="row">${more}</div>`,!!(st||family||basis),'subfilter'),{all:1},'查信',false);
 return head+jumps+form+(all?A('letters',{},'清除条件','backlink'):'')+rangeNotice({from,until})+`<div class="storygrid mailgrid"><div>${paged(list,letterItem,12,'page',missing('这些条件下没有找到书信。可以去掉年份，尝试按另一种拼法查姓名。','letters'))}</div>
 <aside class="asideread"><h2>同名的父亲与儿子</h2><p>写信给母亲玛丽-奥罗尔的${pers('MD','莫里斯·杜邦')}是乔治·桑的父亲。后来，乔治·桑给儿子也取名莫里斯。她从巴黎寄回诺昂的许多家书，就写给${pers('MS','莫里斯·迪德望')}。</p></aside></div>`
}
function letterEdition(x){
 const ids=uniq(x.refs||[]),primary=ids.filter(k=>Q[k]?.source===x.vol);
 const isVolume=/^[TL]\d+$/.test(x.vol);
 const title=isVolume?sourceName(x.vol):mailSource(x);
 const pages=uniq(primary.map(k=>Q[k].loc)).join('、')||(x.toc?.page?'第 '+x.toc.page+' 页':'');
 const other=isVolume?ids.filter(k=>!primary.includes(k)||Q[k]?.url):ids;
 return '<p class="edition">'+esc(title+(pages?'，'+pages:''))+'</p>'+bibliography(other)
}
function letterView(){
 const x=ll[state.id];if(!x)return missing('没有找到这封信。','letters');
 const head=heading(letterWhen(x),letterWho(x),letterSummary(x),A('letters',{},'← 书信选读'));
 const correspond=uniq(x.correspond||[]);
 const other=x.other.filter(k=>ll[k]&&k!==x.id);
 const firstLetter=x.id==='T1-02-0009'||x.id==='LB-1';
 const compare=firstLetter?'<h2>这封信是哪一年写的？</h2><p>《乔治·桑书信选》把这封信列在 1812 年。卢班编《通信集》时，在这个年份旁加了问号。</p>'+
   join(other,id=>A('letter',{id},'查看'+esc(sourceName(ll[id].vol))+'的记载 →','backlink')):
   other.length?'<h2>对照阅读</h2>'+letters(other):'';
 const nav=uniq([x.sender,x.recipient]).filter(k=>pp[k]);
 const text=x.toc?.url?'<div class="row readletter">'+ext(x.toc.url,'在维基文库读法文原信')+'</div>':'';
 const address=x.to&&x.to!==x.person&&!/^[A-Z]{1,3}[-\d]/.test(x.to)&&!/[\d]+号|原件|未定|^\?/.test(x.to)?x.to.replace(/\[\d+\]/g,''):'';
 const originalDate=x.dat&&!address.includes(x.dat)&&!/^\d{4}\.?$/.test(x.dat.trim())?x.dat:'';
 const notes=item('原书中的抬头',address)+item('原书记载的日期',originalDate)+item('编者考订的时间和地点',x.corrected)+bibliography(correspond);
 const contact=k=>`<div class="correspondent"><p>${pers(k,k==='A'?'乔治·桑':cardName(k))}</p>
  ${A('letters',{who:k},k==='A'?'查乔治·桑的全部书信 →':'查与'+esc(cardName(k))+'有关的书信 →','backlink')}</div>`;
 return head+`<div class="storygrid"><article>
  <h2>这封信收在哪里？</h2>
  ${letterEdition(x)}${text}
  ${notes?group(x.corrected?'核对原书与编者考订的日期':'查看原书中的抬头或日期',notes,false,'sourcefold'):''}
  ${compare}
 </article><aside>${nav.length?'<h2>通信双方</h2>'+join(nav,contact):''}
 ${eraFor(x.year)?A('years',{year:x.year},'读 '+esc(x.year)+' 年的生平 →','backlink'):''}
 </aside></div>`
}
const whoIntro={
 SX:'萨克森元帅名叫莫里斯，是乔治·桑的祖母玛丽的父亲。',
 LU:'吕西是乔治·桑的姨母，母亲苏菲的妹妹。',
 DF:'奥罗尔的祖父。他和玛丽的儿子莫里斯，就是奥罗尔的父亲。',
 CA:'卡罗琳是奥罗尔同母异父的姐姐。两人的母亲都是苏菲。',
 HY:'伊波利特是奥罗尔同父异母的哥哥。桑回忆，父亲去世时，哥哥还不知道他们有同一个父亲。',
 MURAT:'乔治·桑的父亲莫里斯曾经担任缪拉的副官。',
 PIER:'皮耶雷特是奥罗尔父母的朋友，曾帮忙照看孩子。',
 AGU:'奥古斯特是奥罗尔的弟弟。他在婴儿时期就去世了。',
 JU:'朱莉在诺昂照料奥罗尔的祖母玛丽。桑记得，自己见过朱莉读卢梭的书。',
 RO:'罗斯早年为奥罗尔的母亲苏菲做事。后来，苏菲又推荐她来照料奥罗尔。',
 PL:'普莱特修女掌管药房，也照看病人。教奥罗尔教理课的阿利普修女是她的姐妹。',
 AC:'在巴黎寄宿时，奥罗尔认阿莉西亚修女做了精神上的母亲。多年以后，桑写自传时，手边还放着她送的《效法基督》。',
 DD:'奥罗尔在巴黎寄宿时，D 小姐教小班的学生。她和一起任教的修女不同，是一位世俗教师。',
 JB:'珍是奥罗尔在巴黎寄宿时的同学，也是她的朋友。',
 A:'乔治·桑原名奥罗尔·杜邦。1832 年，她独自发表《印第安娜》，扉页上的署名是 G. Sand。',
 G:'奥罗尔的祖母，诺昂庄园的主人。儿子莫里斯去世后，她把孙女留在诺昂抚养，后来又安排她去巴黎寄宿。',
 S:'奥罗尔的母亲。1808 年丈夫去世后，女儿在诺昂跟着祖母长大，苏菲多半住在巴黎。',
 MD:'奥罗尔的父亲，是一名军人。他在1808年去世时，女儿才四岁。乔治·桑后来把父亲写给祖母的信收进了自传。',
 CD:'1822 年，卡西米尔与奥罗尔结婚。他们生下莫里斯和索朗日。后来两人为分居和财产的处置打过官司。',
 MS:'乔治·桑的儿子，也叫莫里斯·桑。他画画、写作，还在诺昂庄园办起了木偶剧场。',
 SO:'乔治·桑的女儿。1847 年，她嫁给雕塑家奥古斯特·克莱桑热。她和母亲在那年夏天激烈争吵过，后来母女仍有来往。',
 JS:'与奥罗尔合写小说的作家。他们曾共用一个笔名。后来奥罗尔自己写书，仍保留了笔名里的 Sand。',
 MU:'与乔治·桑相恋的诗人。1833 年底，两人同赴意大利。在威尼斯，他们先后病倒了。',
 CH:'波兰作曲家，乔治·桑的伴侣。1838 年，他和桑及她的一双儿女到马略卡岛过冬。此后他多次到诺昂度夏。',
 AMAN:'版画家，桑晚年的伴侣。两个人都在同一本记事簿上写过字。要知道一段话出自谁的笔下，还得看当日的笔迹。',
 GFL:'1857 年，小说家福楼拜和乔治·桑在剧场相遇。后来两人互访、通信，争论小说该不该让读者看出作者的感情。',
 PLX:'思想家，桑和他一起办过《独立评论》。她还为他翻译的《维特》写过序言。',
 DE:'奥罗尔在诺昂的家庭教师，也帮家里管理庄园。祖母去世后，带她深夜去看父亲遗骨的人就是他。',
 AL:'奥罗尔在巴黎寄宿时的教理课老师。刚到校那天，阿利普修女在回廊里安慰过她。女孩们听到修女去世的消息，已经是 1819 年了。',
 EL:'奥罗尔在寄宿学校的朋友。听说阿利普修女去世时，埃莉莎当场倒了下去。',
 LCAL:'莫里斯·迪德望的妻子，乔治·桑的儿媳。她和莫里斯的长女也叫奥罗尔。',
 AUS:'乔治·桑的孙女，莫里斯和莉娜的长女。她和祖母有同一个名字。',
 CLG:'为桑和女儿索朗日做过胸像的雕塑家。1847 年，他与索朗日结婚，成了桑的女婿。',
 PVIA:'歌唱家，乔治·桑的朋友。桑曾为她写过乐评，文章里用的是她的本姓加西亚。',
 FR:'乔治·桑的朋友。桑在给他的信里讲过自己带着病人离开马略卡岛的经过。',
 PROL:'乔治·桑曾为她向当局求情。可以从桑的信和当时的案卷中对照两人的经历。',
 LR48:'二月革命后临时政府的成员。他给乔治·桑签发过一张通行证，让她可以面见政府成员。'
};
