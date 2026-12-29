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
  const story = text(map.split('<aside id="site"')[1]);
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
    assert.match(letter, /约 1812 年/);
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

test("the works index paginates every title exactly once and preserves all 13 guide URLs", () => {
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
  assert.equal((page("works", {view:"guides"}).match(/chapterpage workentry/g) || []).length, 13);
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
