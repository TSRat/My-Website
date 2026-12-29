'use strict';
const pathsHome=[
 ['people',{},'家人和朋友','她的父亲和儿子都叫莫里斯。看看这两个人各自怎样走进她的生活。'],
 ['works',{},'小说和戏剧','从《印第安娜》到《小法岱特》，看她怎样写婚姻与乡村生活。'],
 ['letters',{who:'GFL'},'写给福楼拜的信','两位小说家谈写作，也在信中互相问候、约定见面。'],
 ['map',{id:'NO',who:'A'},'诺昂的家','她在这里长大，后来又把朋友们请回家，排戏、谈天、一起过夏天。']
];
function topMenu(active) {
 return join(ent(docs),([id,title])=>A(id,{},title,id===active?'active':'',id===active?'aria-current="page"':''))
}
function keyword(){
 const q=(state.q||'').trim();
 if(!norm(q))return missing('请试着输入人名、地名、书名或年份。','home');
 const books=bookSearchHits(q);
 const places=val(pl).filter(p=>includes(q,p.name,p.fr,p.address));
 const people=val(pp).filter(p=>includes(q,personKey(p))).sort((a,b)=>Number(b.name===q)-Number(a.name===q));
 const moments=val(ev).filter(e=>includes(q,eventTitle(e),dateOf(e),majorTexts[e.id]?.[1],pl[e.place]?.name)).sort(byYear);
 const mail=val(ll).filter(l=>includes(q,letterWho(l),l.person,l.to,letterSummary(l),letterWhen(l)));
 const results=[
  ['人物','people',people,p=>pers(p.id,cardName(p.id))+desc(whoIntro[p.id]||personRole(p)),{s:q}],
  ['地点','map',places,p=>A('map',{id:p.id,who:p.events.some(k=>ev[k].here.includes('A'))?'A':'',mode:p.events.some(k=>ev[k].here.includes('A'))?'there':'all'},esc(placeName(p)),'inline')+ (p.fr?'<p class="origtitle" lang="fr">'+esc(p.fr)+'</p>':''),{mode:'all',s:q}],
  ['作品','works',books,bookHit,{s:q}],
  ['生平','years',moments,e=>event(e.id,true),{all:1,s:q}],
  ['书信','letters',mail,m=>A('letter',{id:m.id},datedLabel(letterWhen(m),letterWho(m)),'inline')+desc(letterSummary(m)),{all:1,s:q}]
 ].filter(a=>a[2].length);
 if(/^18[0-9]{2}$/.test(q)&&eraFor(q))results.unshift(['年表','years',[q],year=>A('years',{year},year+' 年的生平 →','inline'),{}]);
 const head=heading('搜索','“'+q+'”');
 if(!results.length)return head+missing('没有找到相关的记录。可以试试姓氏、法文名或更短的书名。','home');
 const peopleFirst=people.some(p=>norm(p.name)===norm(q)||norm(p.fr)===norm(q));
 if(!peopleFirst&&books.some(b=>[b.name,b.fr].some(t=>norm(t)===norm(q))))results.sort((a,b)=>Number(b[1]==='works')-Number(a[1]==='works'));
 return head+'<div class="findresults">'+join(results,([title,kind,rows,item,args])=>{
  const max=kind==='works'?15:5;
  return `<section><h2>${title} <span class="resultcount">${num(rows.length)} 条</span></h2>${join(rows.slice(0,max),i=>'<div class="entry">'+item(i)+'</div>')}${rows.length>max?A(kind,args,'在'+title+'中继续查找 →','backlink'):''}</section>`
 })+'</div>'
}
function home(){
 lastTitle='乔治·桑的生平与作品';
 const pic='https://www.parismuseescollections.paris.fr/fr/musee-de-la-vie-romantique/oeuvres/portrait-de-george-sand-5';
 return `<section class="portraitintro">
 <figure><img src="assets/D8964.jpg" width="454" height="585" alt="夏庞蒂耶笔下的乔治·桑，深色卷发垂在肩上"><figcaption>${ext(pic,'夏庞蒂耶绘，1838年初')}<br>巴黎浪漫生活博物馆藏</figcaption></figure>
 <div class="personname"><div class="lived" lang="fr">George Sand <span>1804–1876</span></div><h1 id="title">乔治·桑</h1></div>
 <div class="lifewelcome"><p><span class="datepart">1832年</span>，巴黎的读者在${A("works",{id:"indiana"},"《印第安娜》","inline")}的扉页上读到一个新名字，G. Sand。写这部小说的奥罗尔·杜邦已经是两个孩子的母亲。她从此以乔治·桑为笔名，靠写作养活自己。</p>
 <p>此后四十多年，她把故乡贝里的田野写进小说，为巴黎的剧院写戏，在革命中为共和国撰稿。到了晚年，她仍在信里同${pers("GFL","福楼拜")}争论，作家该不该让读者看出自己的爱憎。</p>
 <div class="row actions">${A('years',{},'读她的一生　→','primary')}${A('map',{},'沿地图看她的足迹','outline')}</div>
 </div></section>
 <section class="homebody"><div class="subline"><h2>从童年到晚年</h2>${A('works',{},'按作品阅读 →')}</div>
 <div class="doorlist">${join(eras,t=>A('years',{era:t.from},`<div class="spanlabel">${t.from}–${t.to}</div><div><h3>${esc(t.title)}</h3><p>${esc(t.intro)}</p></div><span aria-hidden="true">→</span>`,'lifedoor'))}</div></section>
 <section class="browsehome"><h2>从她身边的人和事读起</h2>
 <div class="pathgrid">${join(pathsHome,([r,o,t,s])=>A(r,o,`<h3>${t} <span aria-hidden="true">→</span></h3><p>${s}</p>`,'routecard'))}</div></section>`
}
const views={home,works:worksView,years:yearView,event:eventView,people:peopleView,map:mapView,letters:lettersView,letter:letterView,search:keyword};
const parents={event:'years',letter:'letters'};
let previousHash='',previousState={},previousRoute='',positions=new Map();
history.scrollRestoration='manual';
function render(){
 const u=location.hash.slice(1),i=u.indexOf('?'),r=i<0?u:u.slice(0,i);
 if(r==='main'&&previousRoute){main.focus();return}
 route=Object.hasOwn(views,r)?r:'home';
 state=Object.fromEntries(new URLSearchParams(i<0?'':u.slice(i+1)));
 for(const k of ['id','v','who','era','tie','tab','partner'])if(Object.hasOwn(Object.prototype,state[k]))delete state[k];
 const parent=parents[route]||route;
 $('#nav').innerHTML=topMenu(parent);
 $('#find input').value=route==='search'?state.q||'':'';
 lastTitle='';main.className='wrap '+route;
 main.innerHTML=pageCopy(views[route]());
 keepPunctuation(main);
 doc.title=displayText(lastTitle||docs[route]||'乔治·桑')+(route==='home'?'':'　乔治·桑');
 const current=location.hash;
 const keepScroll=route===previousRoute&&(
   (route==='people'&&state.id&&state.id===previousState.id&&state.tie)||
   (route==='map'&&state.period===previousState.period&&state.mode===previousState.mode&&state.who===previousState.who&&!state.page));
 const restore=positions.get(current);
 let target=null;
 const narrow=matchMedia('(max-width:880px)').matches;
 if(route==='map'&&state.id&&$('#site')){
   const picking=previousRoute==='map'&&(state.id!==previousState.id||state.full!==previousState.full||state.near&&previousState.near!==state.near);
   if(narrow&&(picking||!previousRoute&&state.near))target=$('#site');
   else if(!narrow&&picking&&window.scrollY>$('#site').getBoundingClientRect().top+window.scrollY)target=$('#site');
 }
 if(route==='people'&&state.tie&&previousState.tie!==state.tie)target=$('#edge-note');
 (target?.id==='edge-note'||(route==='map'&&target?.id==='site')?target:main).focus({preventScroll:true});
 if(target)target.scrollIntoView({block:'start'});
 else window.scrollTo(0,keepScroll?(positions.get(previousHash)||0):restore||0);
 if(route==='map'&&state.page&&$('#site'))$('#site').scrollIntoView({block:'start'});
 if($('#nav .active')){
  const a=$('#nav .active'),n=$('#nav');
  if(a.offsetLeft+a.offsetWidth>n.clientWidth-12)n.scrollLeft=Math.max(0,a.offsetLeft-n.clientWidth*.5)
 }
 for(let t of $$('.tabs .chosen')){
  let b=t.parentElement;
  if(t.offsetLeft+t.offsetWidth-b.offsetLeft>b.clientWidth)b.scrollLeft=t.offsetLeft-b.offsetLeft-12
 }
 previousState=state;previousHash=current;previousRoute=route;
}
window.addEventListener('hashchange',render);
window.addEventListener('scroll',()=>positions.set(previousHash,window.scrollY),{passive:true});
doc.addEventListener('submit',e=>{
 e.preventDefault();let obj=Object.fromEntries([...new FormData(e.target)].map(([k,v])=>[k,String(v).trim()]));
 for(const field of ['who','partner'])if(obj[field]){let person=obj[field]==='乔治·桑'?[pp.A]:val(pp).filter(p=>p.name===obj[field]);if(person.length===1)obj[field]=person[0].id}
 if(obj.from&&obj.from===obj.until&&e.target.dataset.go==='years'){obj.year=obj.from;delete obj.from;delete obj.until}
 go(e.target.dataset.go||'search',obj)
});
doc.addEventListener('click',e=>{
 let a=e.target.closest('a'),b=e.target.closest('[data-act]');
 if(b?.dataset.act==='backtomap'){ ($('.cartomap')||$('.atlasindex')).scrollIntoView({block:'start'});$('#atlas a')?.focus({preventScroll:true});return }
 if((a?.classList.contains('skip')||a?.classList.contains('skiptop'))){e.preventDefault();main.focus();main.scrollIntoView();return}
 if(a&&a.getAttribute('href')===location.hash&&!e.metaKey&&!e.ctrlKey){
   e.preventDefault();
   if(a.matches('.tielist .edge')){$('#edge-note')?.focus({preventScroll:true});$('#edge-note')?.scrollIntoView({block:'start'});return}
   render();return
 }
});
render()
