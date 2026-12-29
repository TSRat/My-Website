import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { test } from "node:test";
import { createContext, runInContext } from "node:vm";

const root = new URL("../sites/george-sand/", import.meta.url);
const read = (path) => readFileSync(new URL(path, root), "utf8");
const html = read("index.html");
const scripts = Array.from(html.matchAll(/<script defer src="([^"]+)"/g), m => m[1]);
const ctx = createContext({
  window: {}, document: { querySelector: () => null, addEventListener() {} },
  URLSearchParams, matchMedia: () => ({ matches: false })
});
for (const file of scripts) {
  // Exercise the same renderers as the browser without installing browser event handlers.
  const source = read(file);
  const entry = file.endsWith("/reader.js") ? source.indexOf("let previousHash=") : source.length;
  assert.ok(entry > 0, file);
  runInContext(source.slice(0, entry), ctx, { filename: file });
}
const { SAND: data } = ctx.window;
const page = runInContext(`(name, params = {}) => {
  route = name; state = params;
  return pageCopy(views[route]());
}`, ctx);
const text = html => html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();

test("only the public reading data and portable assets are bundled", () => {
  assert.deepEqual(Object.keys(data).sort(), [
    "Q", "anchors", "books", "cl_dates", "events", "letters", "people", "places",
    "relations", "terrain", "vasserot", "year_sources", "years"
  ]);
  for (const citation of Object.values(data.Q)) {
    assert.ok(citation.source || citation.title);
    assert.ok(Object.keys(citation).every(key => ["title","source","loc","url"].includes(key)));
  }
  assert.deepEqual(readdirSync(new URL("assets/", root)).sort(),
    [...scripts.map(file => file.slice(7)), "D8964.jpg", "reader.css", "pages.css", "works.css"].sort());
  const all = [html, ...scripts.map(read)].join("\n");
  assert.doesNotMatch(all, /file:\/\/|\/Users\/|\.epub\b|\.icloud\b|OEBPS|notion\.so|notebooklm|\.local\/|我的现稿|逐句评分|本地初稿/i);
  assert.match(html, /connect-src 'none'/);
});

test("the atlas puts the shared caption beside the map, outside every place narrative", () => {
  const panel = runInContext(`p => {
    state = { id:p.id, mode:'all' }; route = 'map';
    return placePanel(p, p.events.map(k => ev[k]));
  }`, ctx);
  assert.ok(Object.keys(data.places).length >= 349);
  for (const place of Object.values(data.places)) {
    const body = panel(place);
    assert.doesNotMatch(body, /地图上的位置与来源|圆点标出|图例与来源|GeoNames|class="geodata"|undefined/, place.name);
  }
  const map = page("map", {id: "MAD", who: "A", v: "2"});
  assert.equal(map.match(/圆点标出/g)?.length, 1);
  assert.match(map, /class="mapfoot">\s*<p class="mapcaption">圆点标出/);
  assert.match(map, /<details class="mapcredit"><summary>图例与来源/);
  assert.doesNotMatch(map, />ES<|今址\s*ES/);
  const story = text(map.split('<aside id="site"')[1].replace(/<span class="datepart">([^<]+)<\/span>(至)?(?:<wbr>)?/g, "$1$2"));
  assert.equal(story.match(/1808年5月至7月/g)?.length, 1);
  assert.match(story, /母亲.*父亲.*缪拉.*白兔/);
  assert.match(map, /fr\.wikisource\.org\/wiki\/Histoire_de_ma_vie/);
  assert.match(text(page("map", {id:"ANGERS", who:"A"})), /9月18日.*9月19日/);
});

test("works, years, events, people and letters render from their direct URLs", () => {
  const records = {
    works: runInContext("workReadings", ctx), people: data.people, event: data.events, letter: data.letters
  };
  for (const [view, items] of Object.entries(records)) {
    for (const id of Object.keys(items)) {
      const doc = page(view, { id });
      assert.match(doc, /<h1\b/, view + " " + id);
      assert.doesNotMatch(doc, /undefined|\[object Object\]|NaN|href="#(quote|shelf|draft|read)\b/, id);
    }
  }
  for (let year = 1804; year <= 1876; year += 1) {
    assert.match(page("years", { year: String(year) }), new RegExp(String(year)));
  }
  assert.match(page("search", {q:"马德里"}), /href="#map\?id=MAD/);
  assert.match(page("search", {q:"Madrid"}), /马德里/);
});

test("each map role has one topic and older links still select the original role", () => {
  const counts = runInContext(`(() => {
    const area = val(ev).filter(e => e.place);
    const stages = ["演出地", "演出地点", "演出场所"];
    return {
      missing: area.filter(e => !placeTopic.has(e.role)).length,
      distinct: placeTopic.size,
      listed: placeSubjects.reduce((n, x) => n + x.roles.length, 0),
      filtered: mapFilterEvents({mode:"all", subject:"arts", role:"演出地"}).length,
      expected: area.filter(e => stages.includes(e.role)).length,
      oldLink: mapFilterEvents({mode:"all", role:"演出地点"}).length,
      exact: area.filter(e => e.role === "演出地点").length
    };
  })()`, ctx);
  assert.equal(counts.missing, 0);
  assert.equal(counts.distinct, counts.listed);
  assert.ok(counts.expected > counts.exact && counts.exact > 0);
  assert.equal(counts.filtered, counts.expected);
  assert.equal(counts.oldLink, counts.exact);
});

test("the six volumes have distinct direct links and print references are useful on their own", () => {
  const linked = Object.values(data.letters).filter(x => x.toc?.url);
  const links = new Set(linked.map(x => x.toc.url));
  assert.equal(links.size, linked.length);
  assert.ok(links.size >= 968);
  for (const url of links) assert.match(url, /^https:\/\/fr\.wikisource\.org\/wiki\/Correspondance_1812-1876,_[1-6]\//);
  const first = page("letter", {id: "T1-02-0009"});
  assert.match(first, /在维基文库读法文原信/);
  for (const letter of [first, page("letter", {id: "LB-1"})]) {
    assert.match(letter, /class="datepart">约1812年<\/span>/);
    assert.match(letter, /卢班编《通信集》时，在这个年份旁加了问号/);
  }
  assert.equal(data.events.Y3315.event, "卡西米尔带儿子莫里斯来到巴黎");
  assert.match(data.events.Y3431.limit, /7 月 15 日/);
  assert.match(first, /第 1 卷，第 1 页/);
  const printOnly = page("letter", {id:"LB-336"});
  assert.match(printOnly, /第 1 卷，第 771 页/);
  assert.doesNotMatch(printOnly, /在维基文库读法文原信/);
});

const bibliography = JSON.parse(runInContext("JSON.stringify(bookIndex)", ctx));
const rowIds = html => [...html.matchAll(/<a\b[^>]*href="#works\?id=([a-z0-9-]+)[^"]*"[^>]*>/g)].filter(m => m[0].includes('class="workline"')).map(m => m[1]);

test("the works index paginates every title exactly once and retains the original guides and lists every new reading", () => {
  assert.equal(bibliography.length, 148);
  const totals = {};
  for (const {section} of bibliography) totals[section] = (totals[section] || 0) + 1;
  assert.deepEqual(totals, {fiction:84, drama:25, tales:4, letters:6, life:11, ideas:13, uncertain:2, press:3});
  const pages = Array.from({length:8}, (_, n) => page("works", {page:String(n+1)}));
  const ids = pages.flatMap(rowIds);
  assert.equal(ids.length, bibliography.length);
  assert.deepEqual(ids.sort(), bibliography.map(b => b.id).sort());
  assert.equal(new Set(ids).size, ids.length);
  assert.match(text(pages[0]), /143 项作品与文集/);
  assert.equal((page("works", {view:"guides"}).match(/chapterpage workentry/g) || []).length, 36);
  for (const id of Object.keys(runInContext("workReadings", ctx))) {
    assert.match(page("works",{id}), /class="workarticle"/);
  }
  assert.match(page("works",{topic:"woman"}), /class="workshelf"/);
  assert.match(page("works",{id:"republique"}), /相关作品和报刊/);
  assert.match(page("works",{id:"unknown-id"}), /没有找到/);
});

test("titles, translations, collection contents and adaptations are searchable", () => {
  for (const [q,id] of [["Lelia","lelia"],["莱丽娅","lelia"],["康素爱萝","consuelo"],
    ["Le nuage rose","contes"],["La Dernière Aldini","aldini"],["Marianne","marianne"]]) {
    assert.equal(rowIds(page("works", {s:q}))[0],id,q);
    assert.ok(page("search",{q}).includes("#works?id="+id),q);
  }
  assert.match(page("search",{q:"拒绝参选"}), /#works\?id=republique/);
  const tales = [...page("works",{id:"contes"}).matchAll(/<ol class="workparts">([\s\S]*?)<\/ol>/g)];
  assert.deepEqual(tales.map(m => (m[1].match(/<li/g) || []).length),[5,8]);
  assert.match(tales[1][1].split("</li>")[0],/Le Chêne parlant/);
  assert.match(page("works",{id:"contes",s:"le nuage rose"}), /class="partmatch"/);
  assert.deepEqual(rowIds(page("works",{s:"François le Champi",section:"drama"})),["francois-play"]);
  assert.deepEqual(rowIds(page("works",{s:"François le Champi",section:"fiction"})),["francois"]);
  assert.match(page("works",{id:"francois"}), /1847–1848/);
  assert.equal(rowIds(page("works",{section:"uncertain"})).length,2);
  assert.equal(rowIds(page("works",{section:"press"})).length,3);
  const filtered = rowIds(page("works",{period:"sixties",order:"latest"}));
  const years = filtered.map(id=>bibliography.find(b=>b.id===id).year);
  assert.ok(years.length && years.every((y,i)=>y>=1860 && y<1870 && (!i || years[i-1]>=y)));
  assert.match(page("works",{s:"zzz-nonexistent"}), /查看全部书目/);
  assert.doesNotMatch(page("works",{s:'"><em>test</em>'}), /<em>test/);
});

test("every bibliography detail has public references, valid connections and no missing values", () => {
  const ids = new Set(bibliography.map(b=>b.id));
  let references=0, parts=0, collections=0;
  const hosts = new Set(["fr.wikisource.org","www.gutenberg.org","catalogue.bnf.fr","www.amisdegeorgesand.info","paul.argoud.net","lesarchivesduspectacle.net"]);
  for (const b of bibliography) {
    const detail = page("works",{id:b.id});
    assert.doesNotMatch(detail,/undefined|\[object Object\]|NaN|没有找到这条书目/);
    assert.ok(b.links.length && detail.includes("版本与出处"),b.id);
    assert.ok(b.year<=b.end && b.name && b.fr && b.note,b.id);
    assert.ok(b.related.every(id=>ids.has(id) && id!==b.id),b.id);
    for(const k of b.events){
      assert.ok(data.events[k], k);
      assert.ok(detail.includes("id="+k), b.id+" / "+k);
    }
    for(const fields of [...b.links,...b.parts]){
      const href=fields.at(-1), url=new URL(href);
      assert.equal(url.protocol,"https:");
      assert.ok(hosts.has(url.hostname));
      assert.ok(detail.includes(href.replaceAll("&","&amp;")),href);
    }
    references+=b.links.length;
    parts+=b.parts.length;
    collections+=Number(b.parts.length>0);
  }
  assert.deepEqual([references,parts,collections],[234,141,8]);
});

const guides = JSON.parse(runInContext("JSON.stringify(readingGuides)", ctx));

test("every work and every item in a collection has its own searchable introduction", () => {
  const intros = [], descriptions = [];
  for (const b of bibliography) {
    const doc = page("works", {id:b.id});
    assert.notEqual(b.intro, b.note);
    assert.ok(doc.includes(b.intro) && doc.includes(b.note), b.id);
    assert.equal(b.parts.length, b.partIntros.length);
    const rows = Array.from(doc.matchAll(/<div class="partbody">([\s\S]*?)<\/div>/g), m => m[1]);
    assert.equal(rows.length, b.parts.length, b.id);
    b.partIntros.forEach((s, i) => {
      assert.ok(rows[i].includes(b.parts[i][0]) && rows[i].includes(s), b.parts[i][0]);
    });
    intros.push(b.intro);
    descriptions.push(...b.partIntros);
  }
  assert.equal(new Set(intros).size, 148);
  assert.equal(new Set(descriptions).size, 141);
  assert.deepEqual(rowIds(page("works", {s:"鸡毛掸子"})), ["contes"]);
  assert.match(page("works", {id:"contes",s:"鸡毛掸子"}), /class="partmatch"[^]*?鸡毛掸子/);
  assert.match(page("search",{q:"鸡毛掸子"}), /#works\?id=contes/);
});

test("all six topics link readings, passages and companion works in both directions", () => {
  assert.equal(Object.keys(guides).length, 36);
  const topics = new Set();
  for (const [id,g] of Object.entries(guides)) {
    const doc = page("works", {id,via:"guides",topic:g.topic});
    assert.ok(doc.includes(g.question), id);
    assert.equal(g.sections.length, 2);
    for (const section of g.sections) {
      assert.equal(section.length, 3);
      assert.ok(section.every(p => doc.includes(p)), id);
    }
    assert.ok(doc.includes(g.stop[0]) && doc.includes(g.stop[1]), id);
    assert.ok(guides[g.pair[0]] && id !== g.pair[0]);
    assert.ok(doc.includes("id="+g.pair[0]) && doc.includes(g.pair[1]), id);
    assert.ok(page("works", {view:"guides",topic:g.topic}).includes("id="+id), id);
    topics.add(g.topic);
  }
  assert.equal(topics.size, 6);
});

test("readers can find the original title of every cited edition, chapter and chronology", () => {
  const inspect = runInContext(`key => {
    const title = originalTitle(key);
    const html = bibliography([key]);
    return !!title && norm(html).includes(norm(esc(title)));
  }`,ctx);
  const keys = [data.Q,data.year_sources,data.cl_dates].flatMap(Object.keys);
  assert.equal(keys.length,8922);
  assert.deepEqual(keys.filter(key=>!inspect(key)),[]);
  const hasTitle = runInContext(`(area,key,html) => {
    const title=sourceTitles[area][key];
    return !!title && norm(html).includes(norm(esc(title)));
  }`,ctx);
  for (const b of bibliography) {
    const doc = page("works",{id:b.id});
    const links = Array.from(doc.matchAll(/<div class="editionlink">([\s\S]*?)<\/div>/g), match=>match[1]);
    assert.equal(links.length,b.links.length);
    b.links.forEach(([,url],i)=>assert.ok(hasTitle("versions",url,links[i]),url));
    if (guides[b.id]) assert.ok(hasTitle("stops",b.id,doc.match(/<div class="readingstop">([\s\S]*?)<\/div>/)?.[1] || ""), b.id);
  }
  assert.match(page("event",{id:"G05"}), /class="origtitle" lang="fr"/);
});

test("Sophie’s family history distinguishes the baptism, her sister’s birth and uncertain dates", () => {
  for (const tie of ["T065367fc81","T593d45deac"]) {
    const doc = page("people",{id:"S",tie});
    const list = doc.split('class="net tielist"')[1].split('id="edge-note"')[0];
    const entries = Array.from(list.matchAll(/<p class="tiestory">([\s\S]*?)<\/p>/g), m=>text(m[1]).replace(/\s/g,""));
    assert.equal(entries.filter(s=>s.includes("苏菲在圣日耳曼欧塞尔教堂受洗")).length,1);
    assert.ok(entries.some(s=>/她的父亲是安托万.*母亲是玛丽/.test(s)));
    assert.ok(entries.includes("苏菲的妹妹吕西出生。"));
    assert.ok(entries.some(s=>/苏菲的父亲.+去世/.test(s)));
    assert.ok(entries.some(s=>/苏菲的母亲.+去世/.test(s)));
    assert.ok(entries.some(s=>s.includes("已有一个三岁的孩子")));
    assert.ok(entries.some(s=>s.includes("苏菲")&&s.includes("旺坦")&&s.includes("尚无定论")));
    assert.ok(entries.some(s=>s.includes("苏菲和妹妹吕西一同被捕")));
    for (const id of ["CLD","MAC","LU","VCH","VAN"]) assert.ok(list.includes("#people?id="+id));
    assert.equal((list.match(/aria-current="true"/g)||[]).length,1);
    assert.ok(list.includes("tie="+tie));
    assert.doesNotMatch(list,/→|←|>姐<|>丧父<|>丧母</);
  }
  assert.match(page("event",{id:"G05"}), /受洗的日子.*不能确定她出生/);
  assert.match(page("event",{id:"G06"}), /苏菲的妹妹吕西出生/);
  assert.match(page("people",{id:"LU"}), /苏菲.*妹妹.*吕西出生/);
});

test("each account keeps the two people in their roles, whichever person the reader opens", () => {
  const inspect = runInContext(`r => {
    const line = storyText(r,(id,label)=>label||tieName(id,r));
    const sides = [r.source,r.target].map(id=>{
      const html=tieItem(pp[id],[r],r,{},tieDate);
      const main=html.match(/<p class="tiestory">([\\s\\S]*?)<\\/p>/)?.[1]||'';
      return [main.replace(/<[^>]+>/g,''),main.includes('href="#people?id='+(id===r.source?r.target:r.source)+'"')];
    });
    return !!line && sides.every(([text,hasLink])=>text===esc(line)&&hasLink) && /[。？！]$/.test(line);
  }`,ctx);
  const items=Object.values(data.relations);
  assert.ok(items.length>=2300);
  assert.deepEqual(items.filter(r=>!inspect(r)).map(r=>r.id),[]);
});

test("dates in lists stay with their units and keep evidence of uncertainty", () => {
  const dateText = html => html.replace(/<[^>]+>/g, "");
  const stage = page("years", {era:"1831"});
  assert.match(stage, /class="datepart">1831年9月<\/span>至<wbr><span class="datepart">11月<\/span>/);
  const sophie = page("people", {id:"S"});
  assert.ok((sophie.match(/class="datepart">1773年<wbr>7月26日/g)||[]).length >= 2);
  assert.match(dateText(sophie), /1808年丈夫去世后/);
  const doubt = runInContext("dateLabel(letterWhen(ll['MD-97-II']))", ctx);
  assert.equal(dateText(doubt), "1798年，具体日期存疑");
  for (const [id, label] of [["MD-97-II", "1798年，具体日期存疑"], ["T1-02-0023", "1824年或1825年"], ["T4-09-0012", "1866年（旧版作1863年）"]]) {
    const stamp = page("letter", {id}).match(/<div class="overline">([^]*?)<\/div>/);
    assert.equal(dateText(stamp[1]), label);
  }
  assert.equal(dateText(runInContext("dateLabel('约 1812 年或 1813 年')", ctx)), "约1812年或1813年");
  assert.equal(dateText(runInContext("dateLabel('1842 年 2 月 至 1843 年 3 月 25 日')", ctx)), "1842年2月至1843年3月25日");
  assert.doesNotMatch(runInContext("dateLabel('1842 年<img>')", ctx), /<img>/);
  assert.doesNotMatch(page("event", {id:"C02"}), /href="#event\?id=C02"/);
});

test("search gives an original title, date and context separate from the link label", () => {
  const hits = page("search", {q:"Indiana"});
  assert.match(hits, /<h3><a [^>]*href="#works\?id=indiana[^"]*"[^>]*>《印第安娜》<\/a><\/h3>/);
  assert.match(hits, /<p class="origtitle" lang="fr">Indiana<\/p>/);
  assert.match(hits, /class="hitmeta"><span>1832<\/span>/);
  assert.match(hits, /<h2>作品 <span class="resultcount">/);
  assert.match(page("search",{q:"鸡毛掸子"}), /收有《灰尘仙子》/);
  assert.match(page("search",{q:"莫里斯"}), /class="datedlink"/);
  assert.doesNotMatch(page("works",{}), /class="overline">乔治·桑/);
  assert.doesNotMatch(page("search",{q:'<img onerror="1">'}), /<img onerror/);
});

test("long filter labels keep their underlying keys and a matching visible caption", () => {
  const letters = page("letters",{family:"卢班引来信"});
  assert.ok(letters.includes('<option value="卢班引来信" selected>卢班在《通信集》中引用的来信</option>'));
  assert.ok(letters.includes('<span class="selection" aria-hidden="true">卢班在《通信集》中引用的来信</span>'));
  assert.match(page("search",{q:"莫里斯"}), /乔治·桑的儿子莫里斯·迪德望/);
});
