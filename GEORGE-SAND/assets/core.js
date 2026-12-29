'use strict';
const D=window.SAND;
const displayText=s=>s.replace(/[ \u3000]*[·・‧∙⋅･•][ \u3000]+|[ \u3000]+[·・‧∙⋅･•]/gu,'　');
function pageCopy(html){
 return html.replace(/<[^>]*>|[^<]+/g,t=>t[0]==='<' ? t.replace(/(?:title|aria-label|alt|placeholder)="[^"]*"/g,displayText) : displayText(t))
}
const {Q,events:ev,people:pp,letters:ll,places:pl,relations:rr,books:bb}=D;
const val=Object.values, ent=Object.entries, keys=Object.keys;
const doc=document,$=s=>doc.querySelector(s),$$=s=>[...doc.querySelectorAll(s)],main=$('#main');
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]));
const arr=x=>Array.isArray(x)?x:String(x||'').split(/\s+/).filter(Boolean);
const uniq=x=>[...new Set(x.filter(Boolean))],join=(xs,fn,sep='')=>xs.map(fn).join(sep);
function cut(s,n=62){
 const chars=Array.from(String(s||''));if(chars.length<=n)return chars.join('');
 // 遇到译名的中点时，让姓名读完。
 if(chars[n]==='·'||chars[n-1]==='·'){let i=n;while(i<chars.length&&i<n+16&&!/[，。！？、…；”“\s《》]/.test(chars[i]))i++;n=i}
 return chars.slice(0,n).join('').replace(/·$/u,'')+(chars.length>n?'…':'')
}
const norm=s=>String(s??'').normalize('NFD').toLowerCase().replace(/\p{M}/gu,'').replaceAll('œ','oe').replaceAll('æ','ae').replace(/[\p{P}\p{Z}\s·]/gu,'');
function includes(term,...items){return !term||norm(items.join(' ')).includes(norm(term))}
const count=x=>Array.isArray(x)?x.length:keys(x).length,num=n=>Number(n).toLocaleString('zh-CN');
const docs={home:'首页',years:'年表',works:'作品',people:'人物',map:'地图',letters:'书信'};
let route='home',state={},lastTitle='';
const url=(r,o={})=>{let sp=new URLSearchParams(ent(o).filter(([,v])=>v!==''&&v!==null&&v!==undefined));return '#'+r+(sp.size?'?'+sp:'')};
const A=(r,o,txt,cl='',attr='')=>`<a class="${cl}" href="${esc(url(r,o))}" ${attr}>${txt}</a>`;
const go=(r,o)=>{let u=url(r,o);if(u===location.hash)render();else location.hash=u};
const opt=(o,txt,on=false)=>A(route,{...state,page:'',...o},esc(txt),on?'chosen':'',on?'aria-current="true"':'');
const btn=(action,label,cls='',extra='')=>`<button type="button" data-act="${action}" class="${cls}" ${extra}>${esc(label)}</button>`;
const ext=(href,title='在线原件')=>/^https?:\/\//.test(href)?`<a href="${esc(href)}" target="_blank" rel="noreferrer noopener">${esc(title)} ↗</a>`:'';
const small=x=>`<span class="small">${esc(x)}</span>`;
const note=x=>`<p class="note">${x}</p>`, desc=x=>x?`<p class="muted">${esc(x)}</p>`:'';
const item=(label,s,html=false)=>s?`<div class="field"><b>${esc(label)}</b><div>${html?s:esc(s)}</div></div>`:'';
const fields=(obj)=>ent(obj).map(([k,v])=>item(k,v)).join('');
const group=(t,s,o=false,c='')=>`<details class="${c}" ${o?'open':''}><summary>${t}</summary>${s}</details>`;
const missing=(x='没有符合条件的记录。可减少筛选条件，或换一个异名。',r=route,o={})=>`<div class="empty"><p>${esc(x)}</p>${A(r,o,'返回'+esc(docs[r]||'目录')+' →')}</div>`;
function heading(eyebrow,title,sub='',actions=''){
 lastTitle=title;
 return `<div class="heading">${eyebrow&&eyebrow!=='乔治·桑'?'<div class="overline">'+dateLabel(eyebrow)+'</div>':''}<h1 id="title">${esc(title)}</h1>${desc(sub)}${actions?'<div class="row">'+actions+'</div>':''}</div>`
}
function tabbar(items,s,key='tab',r=route,keep={}){return `<nav class="tabs" aria-label="本页分类">${join(ent(items),([id,label])=>A(r,{...keep,[key]:id},esc(label),s===id?'chosen':'',s===id?'aria-current="page"':''))}</nav>`}
const textin=(k,label,ph='',v=state[k]||'',attrs='')=>`<label>${esc(label)}<input name="${k}" type="search" value="${esc(v)}" placeholder="${esc(ph)}" ${attrs}></label>`;
// 窄屏下的原生下拉框只能显示一行。给长选项留出换行空间，仍由 select 接收键盘和触控。
const select=(k,label,menu,v=state[k]||'',attrs='')=>{
 const choices=ent(menu),current=choices.find(([value])=>value===String(v))||choices[0];
 const caption=current&&choices.some(([,name])=>String(name).length>4)?`<span class="selection" aria-hidden="true">${esc(current[1])}</span>`:'';
 return `<label>${esc(label)}<select name="${k}" ${attrs}>${join(choices,([a,t])=>`<option value="${esc(a)}" ${String(v)===a?'selected':''}>${esc(t)}</option>`)}</select>${caption}</label>`
};
function showChoice({target}){
 const caption=target.nextElementSibling;
 if(target.tagName==='SELECT'&&caption?.classList.contains('selection'))caption.textContent=target.selectedOptions[0]?.text||''
}
document.addEventListener('input',showChoice);
document.addEventListener('change',showChoice);
const filter=(r,controls,preset={},text='筛选',reset=true)=>`<form class="filters" data-go="${r}" autocomplete="off">${join(ent(preset),([k,v])=>`<input name="${esc(k)}" value="${esc(v)}" type="hidden">`)}${controls}<button class="primary">${text}</button>${reset?A(r,preset,'清除','clear'):''}</form>`;
const yrInput=(k='year',lab='年份')=>textin(k,lab,'1818',state[k]||'','inputmode="numeric" pattern="[0-9]{4}" maxlength="4"');
const pers=(k,t='')=>pp[k]?A('people',{id:k},dateParts(t||pp[k].name.replace(/(\d{4}) +年/g,'$1年')),'inline'):esc(t||k);
const names=ks=>join(uniq(arr(ks)),k=>pers(k),'、');
// 中文姓名的中点不独占行首或行末，法文题名的标点随前一词换行。保持可复制的原文。
function keepPunctuation(root){
 const walker=doc.createTreeWalker(root,NodeFilter.SHOW_TEXT),names=[];
 while(walker.nextNode()){
  const node=walker.currentNode;
  if(!node.data.includes('·')&&!(/ [;:!?]/.test(node.data)&&node.parentElement.closest('h1,h2,h3,[lang=fr]')))continue;
  if(!node.parentElement.closest('select,textarea,svg,script,style,code,pre,.namedot,.punctpair'))names.push(node)
 }
 for(const node of names){
  const text=node.data,parts=[];
  let start=0;
  for(const match of text.matchAll(/\p{Script=Han}(?:·\p{Script=Han})+|[\p{Script=Latin}\p{M}’'-]+ +[;:!?]/gu)){
   const part=doc.createElement('span');
   part.className=match[0].includes('·')?'namedot':'punctpair';part.textContent=match[0];
   parts.push(text.slice(start,match.index),part);start=match.index+match[0].length
  }
  if(parts.length)node.replaceWith(...parts,text.slice(start))
 }
}
// 只排印界面中的日期。检索、引文、原书记年都保留原字符串。
function compactDate(value){
 const date=String(value||'').replace(/(\d)\s+([年月日岁])/g,'$1$2').replace(/([年月日])\s+(?=\d)/g,'$1').replace(/\s*至\s*/g,'至').replace(/([约或])\s+(?=\d)/g,'$1');
 return date.replace(/^(\d{4}年)(\d{1,2}月)(\d{1,2}日)至\1\2/,'$1$2$3至').replace(/^(\d{4}年)([^至]+)至\1/,'$1$2至')
}
function dateParts(value){
 return esc(value).replace(/(?:约 *)?(?:(?:\d{4}–)?\d{4} *年(?: *\d{1,2} *月)?|\d{1,2} *月)(?: *\d{1,2} *日)?|\d{1,2} *日|\d{1,3} *岁|\d{4}–\d{4}/g,date=>'<span class="datepart">'+date.replace(/年(?= *\d{1,2} *月 *\d{1,2} *日)/,'年<wbr>')+'</span>').replace(/至(?=<span)/g,'至<wbr>')
}
const dateLabel=value=>dateParts(compactDate(value));
const datedLabel=(date,title)=>`<span class="datedlink">${dateLabel(date)}</span> ${dateParts(title)}`;
const event=(k,full=false)=>ev[k]?A('event',{id:k},datedLabel(dateOf(ev[k]),eventTitle(ev[k])),full?'inline':'ref'):esc(k);
const elinks=ks=>join(uniq(arr(ks)),k=>event(k),' ');
const loc=(k)=>pl[k]?A('map',{id:k,mode:'all'},esc(pl[k].name),'inline'):esc(k);
const letter=(k,full=false)=>ll[k]?A('letter',{id:k},datedLabel(letterWhen(ll[k]),letterWho(ll[k])),'ref'):esc(k);
const letters=ks=>join(uniq(arr(ks)),k=>letter(k),' ');
const lq=new Map();
function push(m,k,v){if(!m.has(k))m.set(k,[]);m.get(k).push(v)}
val(ll).forEach(l=>{[...l.refs,...l.correspond||[]].forEach(k=>push(lq,k,l.id))});
const paged=(rows,fn,per=12,k='page',none='')=>{
 if(!rows.length)return none||missing();
 let pages=Math.ceil(rows.length/per),page=Math.max(1,Math.min(pages,parseInt(state[k],10)||1)),i=(page-1)*per;
 const at=(n,str)=>A(route,{...state,[k]:n},str,'navlink');
 let nav=pages===1?'':`<div class="pager">${small(`第 ${i+1}–${Math.min(i+per,rows.length)} 条，共 ${num(rows.length)} 条`)}${pages===1?'':`${page>2?at(1,'首页'):''}${page>1?at(page-1,'← 上页'):''}<span>${page} / ${pages}</span>${page<pages?at(page+1,'下页 →'):''}${page<pages-1?at(pages,'末页'):''}`}</div>`;
 return nav+`<div class="result">${rows.slice(i,i+per).map(fn).join('')}</div>`+(pages>1?nav:'');
};
const sourceNames={AG1:'《日程簿》第一卷',AG2:'《日程簿》第二卷',AG3:'《日程簿》第三卷',AG4:'《日程簿》第四卷',B2:'《我的一生》瑞士法语数字图书馆第 2 册',B3:'《我的一生》瑞士法语数字图书馆第 3 册',P1:'《我的一生》古登堡计划第 1 至 4 卷',P2:'《我的一生》古登堡计划第 5 至 9 卷',NOH:'米歇尔·佩罗《诺昂的艺术家之家》',M:'《我的一生》',EC1821:'诺昂死亡登记',AM:'莫洛亚《莱莉亚，或乔治·桑的一生》',BJ:'贝琳达·杰克的传记',EH:'伊丽莎白·哈兰的传记',BH:'巴黎市历史图书馆目录',LUB:'卢班编《通信集》第一卷'};
const cleanBook=s=>String(s||'');
function sourceName(k){
 if(/^T[1-6]$/.test(k))return '《乔治·桑书信选》第 '+k.slice(1)+' 卷';
 const b=bb[k],title=sourceNames[k]||cleanBook(b?.short)||'';return /^L\d+$/.test(k)?title.replace(/《通信集》[Ⅰ-ⅫⅬⅭ]+/u,'《通信集》第 '+k.slice(1)+' 卷'):title
}
function yearSourceTitle(y){
 const book=y.source==='RDM'?'《两世界评论》当期目录':y.source==='GC'?'卢班编《通信集》第 '+y.vol+' 卷':sourceName(y.source)||'编年资料';
 let yr=y.lo&&y.hi&&+y.lo!==+y.hi?y.lo+' 至 '+y.hi:String(y.year).slice(0,4);
 return book+'　'+yr+' 年';
}

const micro=s=>String(s||'').replaceAll('待核','还有待查证');
function printedVolume(s){
 return String(s||'').replace(/Corr\.\s*([IVXL]+)\s*pp?\.\s*(\d+)(?:[-–](\d+))?/g,(_,roman,lo,hi)=>{
  const n={I:1,V:5,X:10,L:50},v=[...roman].reduce((sum,r,i)=>sum+(n[r]<n[roman[i+1]]?-n[r]:n[r]),0);
  return '《通信集》第 '+v+' 卷，第 '+lo+(hi?' 至 '+hi:'')+' 页'
 })
}
function catalogueEntry(k) {
 const q=Q[k],year=D.year_sources[k],letterDate=D.cl_dates[k];
 if(q)return [q.title||sourceName(q.source),q.loc,q.url];
 if(year)return [yearSourceTitle(year),'',year.url];
 if(letterDate)return ['查看新旧版本对照表',printedVolume(letterDate.book),letterDate.url];
 return [];
}
function bibliography(ids){
 const groups=new Map();
 for(const key of uniq(arr(ids))){
  const [title,location,link]=catalogueEntry(key);
  if(!title)continue;
  const original=originalTitle(key);
  const groupKey=title+'|'+(link||'')+'|'+original;
  if(!groups.has(groupKey))groups.set(groupKey,{title,original,link,where:new Set()});
  if(location)groups.get(groupKey).where.add(location)
 }
 if(!groups.size)return '';
 return '<ul class="bibliography">'+join([...groups.values()],({title,original,where,link})=>
  `<li>${link?ext(link,title):esc(title)}${originalMarkup(original,title)}${where.size?'<span>'+esc([...where].join('、'))+'</span>':''}</li>`)+'</ul>'
}
function refList(ids,options={},title='查看出处'){
 const content=bibliography(ids);
 return content?group(esc(title),content,false,'sourcefold'):''
}
const cite=ids=>refList(ids);

function originalTitle(key){
 const q=Q[key],y=D.year_sources[key];
 if(q)return sourceTitles.web[key]||sourceTitles.editions[q.source]||'';
 if(y?.source==='GC'){
  const numeral=['','I','II','III','IV','V','VI','VII','VIII','IX'];
  const n=Number(y.vol);
  const vol=Number.isInteger(n)&&n>0&&n<40?'X'.repeat(Math.floor(n/10))+numeral[n%10]:y.vol;
  return `Correspondance, tome ${vol}, éd. Georges Lubin. Chronologie, ${y.year}`
 }
 if(y?.source==='RDM')return 'Revue des Deux Mondes, '+y.year;
 if(y)return sourceTitles.editions[y.source]||'';
 return D.cl_dates[key]?'Correspondance de George Sand. Table de concordance':''
}
function originalMarkup(text,shown=''){
 if(!text||norm(shown).includes(norm(text)))return '';
 let lang='fr';
 if(/^(?:The |She and he|François the waif|Winter in Majorca|George Sand(?:\. A Woman| and )|Frederic Chopin\. His|Literary production|Catalog of Solar Eclipses|Englishmen in|Voyage, Voyage\. Long)/.test(text))lang='en';
 if(text.includes('Zanim został'))lang='pl';
 if(text.includes('en España'))lang='es';
 return `<cite class="origtitle" lang="${lang}">${esc(text)}</cite>`
}
