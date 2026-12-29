'use strict';
// Each entry represents a work, a collection, or an explicitly labelled press selection.
const bookById=new Map(bookIndex.map(b=>[b.id,b]));
const bookSections={
 '':'全部书目',fiction:'小说',drama:'戏剧',tales:'童话与传说',life:'自传、游记与日记',
 letters:'书信',ideas:'随笔、评论与政论',uncertain:'署名待考',press:'报刊选读'
};
const bookEras={'':'全部年代',early:'1839年及以前',forties:'1840–1849年',fifties:'1850–1859年',sixties:'1860–1869年',late:'1870–1876年',later:'身后出版'};
const bookOrder={latest:'由晚到早',fr:'法文 A–Z',zh:'中文拼音'};
const bookEra=y=>y<1840?'early':y<1850?'forties':y<1860?'fifties':y<1870?'sixties':y<=1876?'late':'later';
const bookDate=b=>String(b.year)+(b.year!==b.end?'–'+b.end:'');
const bookType=b=>[b.genre,b.credit].filter(Boolean).join('　');
const bookDisplay=b=>/^《/.test(b.name)?b.name:'《'+b.name.replaceAll('《','〈').replaceAll('》','〉')+'》';
const bookGuide=b=>Object.hasOwn(workReadings,b.id);
const bookEditions=typeof editionDesk==='undefined'?null:editionDesk;
const bookKeys=['s','section','period','order','page',...(bookEditions?['access']:[])];
const bookParams=()=>Object.fromEntries(ent(state).filter(([k,v])=>bookKeys.includes(k)&&v));
const bookTitle=b=>[b.name,b.fr,b.aliases,b.genre,b.credit].map(norm);
function guideTitle(w){
 const b=bookById.get(w.id);
 return b&&b.id.startsWith('francois')?w.name+'（'+(b.section==='drama'?'剧本':'小说')+'）':w.name
}
for(const [id,g] of Object.entries(readingGuides)){
 const b=bookById.get(id),original=works.find(w=>w.id===id);
 if(original)continue
 works.push({id,name:b.name,fr:b.fr,date:bookDate(b),topic:g.topic,ids:b.events,links:g.links,people:['A']});
 workReadings[id]=[g.question,b.intro,'','',[]]
}

const bookOpening=b=>b.intro.match(/^.*?[。！？](?:[”’])?/)?.[0]||b.intro;
const guideWords=id=>{
 const g=readingGuides[id];
 return g?[g.question,...g.sections.flat(),g.pair[1],g.stop[0],sourceTitles.stops[id]]:[]
};
const partHit=(b,i,s)=>s&&bookSearch.get(b.id).contents[i].some(t=>t.includes(s));
function bookLead(b){
 const n=b.parts.length,found=n?b.parts.filter((p,i)=>partHit(b,i,norm(state.s))).length:0;
 const actions=[];
 if(found)actions.push(`<button type="button" data-reading="match">跳到匹配篇目（${found}） ↓</button>`);
 else if(n&&bookGuide(b))actions.push(`<button type="button" data-reading="contents">卷内目录（${n}） ↓</button>`);
 if(bookGuide(b))actions.push(`<button type="button" data-reading="sources">版本与出处 ↓</button>`);
 return `<p class="storylead bookintro">${esc(b.intro)}</p>${actions.length?`<div class="readjumps">${actions.join('')}</div>`:''}`
}
function guideBody(w,b,plot,background){
 const g=readingGuides[w.id],other=works.find(x=>x.id===g.pair[0]);
 const sections=join(g.sections,([title,...paras])=>`<section><h3>${esc(title)}</h3>${join(paras,p=>`<p>${esc(p)}</p>`)}</section>`);
 return (b?bookLead(b):`<p class="storylead">${esc(plot)}</p>`)+
  `<section class="closeguide"><h2>${esc(g.question)}</h2>
   <div class="readingstop">${ext(g.stop[1],g.stop[0])}${originalMarkup(sourceTitles.stops[w.id],g.stop[0])}</div>
   ${sections}${background?`<p>${esc(background)}</p>`:''}
   <div class="comparework"><h3>对读　${A('works',{id:other.id,via:'guides',topic:state.via==='guides'?state.topic:''},esc(guideTitle(other))+' →','inline')}</h3><p>${esc(g.pair[1])}</p></div>
  </section>`
}
function bookEvidence(w,b,isLetters){
 const ids=[...new Set([...w.ids,...(b?.events||[])])].filter(k=>ev[k]).sort((a,c)=>(ev[a].time||'').localeCompare(ev[c].time||''));
 return ids.length?`<h2>${isLetters?'桑怎样在信里谈写作':'从当时的记载看这部作品'}</h2>${featured(ids)}`:''
}
document.addEventListener('click',e=>{
 const jump=e.target.closest('[data-reading]');
 if(!jump)return;
 const selector={match:'.partmatch a',contents:'.bookcontents h2',sources:'.bookresources h2'}[jump.dataset.reading];
 const target=selector&&document.querySelector(selector);
 if(target){
  target.focus({preventScroll:true});
  target.scrollIntoView({block:'start'})
 }
});

const bookSearch=new Map(bookIndex.map(b=>[b.id,{
 titles:bookTitle(b),contents:b.parts.map(([zh,fr],i)=>[norm(zh),norm(fr),norm(b.partIntros[i])]),
 more:[b.year,b.end,b.dateKind,b.note,b.intro,...guideWords(b.id),...b.links.map(([,u])=>sourceTitles.versions[u]),bookSections[b.section],...(workReadings[b.id]||[]).slice(0,3)].map(norm)
}]));
function bookRank(b,s){
 const row=bookSearch.get(b.id),test=key=>key.includes(s);
 if(!s||row.titles.slice(0,2).includes(s))return 0;
 if(row.titles.some(test))return 1;
 if(row.contents.some(([zh,fr])=>test(zh)||test(fr)))return 2;
 if(row.contents.some(row=>test(row[2])))return 3;
 if(row.more.some(test))return 4;
 return -1
}
function bookResults(q){
 const s=norm(q);
 return bookIndex.map(b=>[b,bookRank(b,s)]).filter(([,r])=>r>=0).sort((a,b)=>a[1]-b[1]).map(([b])=>b)
}
function bookPartMatch(b,s){
 if(!s)return '';
 const matches=b.parts.filter((p,i)=>partHit(b,i,s));
 return matches.length?'收有'+matches.slice(0,2).map(p=>bookDisplay({name:p[0]})).join('、')+(matches.length>2?'等 '+matches.length+' 篇':''):''
}
function bookSearchHits(q){
 const hits=bookResults(q);
 return hits.concat(works.filter(w=>!bookById.has(w.id)&&includes(q,w.name,w.fr,w.date,...guideWords(w.id),...workReadings[w.id].slice(0,3))))
}
function bookHit(b){
 const item=bookById.has(b.id),label=item?bookDisplay(b):b.name;
 const title=A('works',{id:b.id,s:state.q,via:'search',kind:state.kind,page:state.page},esc(label),'inline');
 const meta=item?[bookDate(b),b.genre,b.credit]:[b.date,'专题导读'];
 const intro=item?bookPartMatch(b,norm(state.q))||bookOpening(b):readingGuides[b.id].question;
 return `<div class="bookhit"><h3>${title}</h3>${b.fr?`<p class="origtitle" lang="fr">${esc(b.fr)}</p>`:''}
 <div class="hitmeta">${join(meta.filter(Boolean),v=>`<span>${esc(v)}</span>`)}</div>${desc(intro)}</div>`
}
function bookBack(){
 if(state.via==='search'&&state.s)return A('search',{q:state.s,kind:state.kind,page:state.page},'← 返回搜索结果');
 if(state.via==='guides')return A('works',{view:'guides',topic:state.topic},'← 返回导读');
 return A('works',bookParams(),'← 作品目录')
}
function bookHeading(guides){
 const press=bookIndex.filter(b=>b.section==='press').length,uncertain=bookIndex.filter(b=>b.section==='uncertain').length;
 const lead=guides?'从一个问题读起。每篇导读都选出一段法文原文，再找一篇作品对照着读。':
  '共 '+bookIndex.length+' 项，包括 '+(bookIndex.length-uncertain-press)+' 项作品与文集、'+uncertain+' 篇署名待考的作品和 '+press+' 组报刊选读。';
 const tabs=[['','作品目录',bookIndex.length],['guides','专题导读',works.length]];
 return heading('乔治·桑','作品',lead)+`<nav class="tabs booktabs" aria-label="阅读方式">${join(tabs,([view,label,n])=>{
  const chosen=guides===!!view;
  return A('works',{view},label+' <span>'+n+'</span>',chosen?'chosen':'',chosen?'aria-current="page"':'')
 })}</nav>`
}
function bookRowLink(b){
 const matched=bookPartMatch(b,norm(state.s));
 const info=[b.credit,bookGuide(b)?'有导读':''].filter(Boolean);
 return A('works',{id:b.id,...bookParams()},`<span class="workyear">${bookDate(b)}</span>
 <span class="workname">${esc(b.name)}${matched?`<small>${esc(matched)}</small>`:''}</span>
 <span class="workfr" lang="fr">${esc(b.fr)}</span>
 <span class="workkind">${esc(b.genre)}${info.length?'<small>'+esc(info.join('　'))+'</small>':''}</span>
 <span class="workarrow" aria-hidden="true">→</span>
 <span class="workpreview">${esc(bookOpening(b))}</span>`,'workline')
}
function worksIndexView(){
 if(state.id){
  if(works.some(w=>w.id===state.id))return worksArticle();
  const b=bookById.get(state.id);
  if(!b)return bookHeading(false)+missing('没有找到这条书目。请按中文名或法文名查找。','works');
  return bookPageHead(b)+`<div class="workarticle"><article>${bookLead(b)}
  ${bookResources(b)}${bookEvents(b)}</article><aside>${bookAside(b)}</aside></div>`
 }
 if(state.view==='guides'||state.topic)return worksArticle();
 const section=Object.hasOwn(bookSections,state.section)?state.section:'';
 const period=Object.hasOwn(bookEras,state.period)?state.period:'';
 const all=bookResults(state.s).filter(b=>(!period||bookEra(b.year)===period)&&(!bookEditions||bookEditions.match(b)));
 const rows=all.filter(b=>!section||b.section===section);
 if(state.order==='fr')rows.sort((a,b)=>a.fr.localeCompare(b.fr,'fr'));
 else if(state.order==='zh')rows.sort((a,b)=>a.name.localeCompare(b.name,'zh-CN'));
 else if(state.order==='latest')rows.sort((a,b)=>b.year-a.year);
 else if(state.order==='oldest'||!state.s)rows.sort((a,b)=>a.year-b.year);
 const nav=join(ent(bookSections),([id,t])=>{
  const n=id?all.filter(b=>b.section===id).length:all.length;
  return A('works',{...bookParams(),section:id,page:''},`<span>${t}</span><span>${n}</span>`,id===section?'chosen':'',id===section?'aria-current="page"':'')
 });
 const sidebar=sectionChooser(section?bookSections[section]+'　'+rows.length+' 项':'按类别浏览',`<nav class="booktypes" aria-label="作品类别">${nav}</nav>`);
 const how=group('书目怎样计数？','<p>分卷、译本和重印本合并列出。同名小说和改编剧分列。有独立发表记录的单篇可以单查，文集下的目录不另计数。</p><p>按起始年份筛选。通信与日程用记录的年代，其他条目的日期含义见详情。中文题名作为检索译名，版本以法文原题为准。</p>'+(bookEditions?bookEditions.explain():''),false,'bookhelp');
 const form=`<form class="booktools" data-go="works" role="search" aria-label="查找作品">
 ${section?`<input type="hidden" name="section" value="${section}">`:''}
 ${textin('s','书名、篇名或内容','如印第安娜',state.s||'','maxlength="160"')}
 ${select('period','起始年代',bookEras)}
 ${bookEditions?bookEditions.filter():''}
 ${select('order','排序',state.s?{'':'相关度',oldest:'由早到晚',...bookOrder}:{'':'由早到晚',...bookOrder})}
 <button class="primary">查找</button></form>`;
 const context=Object.keys(bookParams()).some(k=>k!=='page');
 const summary=(rows.length<=20||context)?`<div class="booksummary"><span>${esc(bookSections[section])}${rows.length<=20?'，共 '+rows.length+' 项':''}</span>${context?A('works',{},'清除筛选','inline'):''}</div>`:'';
 const empty='<div class="empty"><p>没有找到符合条件的作品。可以改搜人名、题名中的几个字，或去掉年代限制。</p>'+A('works',{},'查看全部书目 →','inline')+'</div>';
 return bookHeading(false)+`<div class="lifegrid bookbrowser"><aside>${sidebar}${how}</aside>
 <section aria-label="书目">${form}${summary}${paged(rows,bookRowLink,20,'page',empty)}</section></div>`
}
function bookPageHead(b){
 const year=b.year<=1876?A('years',{year:b.year},'看'+b.year+'年的生平 →'):'';
 const tag=bookDate(b)+'年'+b.dateKind+'　'+bookType(b);
 return heading(tag,b.name,b.fr,bookBack()+year+(bookGuide(b)&&state.via!=='guides'?A('works',{view:'guides'},'全部导读 →'):'')).replace('<p class="muted">','<p class="muted" lang="fr">')
}
function bookAside(b){
 const refs=b.related.map(id=>bookById.get(id)).filter(Boolean);
 const related=join(refs,w=>`<p>${A('works',{id:w.id,...bookParams()},esc(bookDisplay(w)),'inline')}<br>${small(bookDate(w)+'　'+w.genre)}</p>`);
 const republic=['lettres-au-peuple','cause','bulletins','bonnin','politique'].includes(b.id)?`<p>${A('works',{id:'republique'},'导读　为共和国写的文章 →','inline')}</p>`:'';
 return (refs.length?'<h2>相关作品</h2>'+related:'')+republic+'<p>'+A('works',{section:b.section},'浏览'+esc(bookSections[b.section])+' →','backlink')+'</p>'
}
function bookContents(b){
 if(!b.parts.length)return '';
 const s=norm(state.s),split=b.id==='contes';
 function list(from,to){
  return '<ol class="workparts">'+join(b.parts.slice(from,to),([zh,fr,href],idx)=>{
   const i=from+idx,hit=partHit(b,i,s);
   return `<li${hit?' class="partmatch"':''}><div class="partbody">
   <a href="${esc(href)}" target="_blank" rel="noopener noreferrer"><span>${esc(zh)}</span> <span lang="fr">${esc(fr)}</span> <span aria-hidden="true">↗</span></a>
   <p>${esc(b.partIntros[i])}</p></div></li>`
  })+'</ol>'
 }
 return `<section class="bookcontents"><div class="partstitle"><h2 tabindex="-1">卷内目录</h2><label><input type="checkbox">只看篇名</label></div>
 ${split?'<h3>第一辑</h3>'+list(0,5)+'<h3>第二辑</h3>'+list(5):list(0)}</section>`
}
function bookResources(b){
 const links=join(b.links,([label,href])=>`<div class="editionlink">${ext(href,label)}${originalMarkup(sourceTitles.versions[href],label)}</div>`);
 return `<section class="bookresources"><h2 tabindex="-1">版本与出处</h2><p>${esc(b.note)}</p><div class="booklinks row">${links}</div>
 ${bookEditions?bookEditions.show(b):''}</section>${bookContents(b)}`
}
function bookEvents(b){
 const ids=b.events.filter(k=>ev[k]);
 return ids.length?'<h2>年表中的记录</h2>'+join(ids,k=>`<p>${event(k,true)}</p>`):''
}
function republicWorks(){
 return '<h2>相关作品和报刊</h2>'+join(bookIndex.filter(b=>b.section==='press'||b.id==='politique'||b.fr==='Lettres au peuple'||b.id==='bonnin'),b=>`<p>${A('works',{id:b.id},esc(b.name),'inline')}</p>`)
}
