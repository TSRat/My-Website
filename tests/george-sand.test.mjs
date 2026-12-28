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
    [...scripts.map(file => file.slice(7)), "D8964.jpg", "reader.css", "pages.css"].sort());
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
