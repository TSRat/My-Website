import assert from "node:assert/strict";
import test from "node:test";
import { readRoute } from "../sites/delacroix-archive/archive-routes.js";
import { periods, works } from "../sites/delacroix-archive/data.js";
import { exhibition } from "../sites/delacroix-archive/museum-data.js";
import {
  biographyChapters,
  evidenceRefs,
  glossary,
  journalReadings,
  sourceLibrary,
  timelineEventDetails,
} from "../sites/delacroix-archive/research-content.js";

function resolves(path) {
  const [page, id, panel] = path.split("/");
  assert.deepEqual(readRoute("#/" + path), { page, id, panel, key: path }, path);
}

test("Existing addresses and precise selection links open the specified item", () => {
  assert.equal(readRoute("").page, "home");
  for (const route of ["home", "life", "timeline", "works", "journal", "studio", "sources",
    "notebooks", "writing", "lab", "compare", "exhibition", "exhibition/" + exhibition.id]) resolves(route);
  for (const [index, { id }] of works.entries()) {
    for (const page of ["work", "lab", "compare"]) resolves(page + "/" + id);
    resolves("work/" + id + "/observe");
    resolves("compare/" + id + "/" + works[(index + 1) % works.length].id);
  }
  for (const { id } of periods) {
    resolves("life/" + id);
    resolves("timeline/period/" + id);
  }
  for (const { id } of timelineEventDetails) {
    resolves("timeline/" + id);
    resolves("timeline/open/" + id);
  }
  for (const { id, entries } of journalReadings) {
    resolves("journal/" + id);
    entries.forEach((entry, index) => resolves("journal/" + id + "/" + index));
  }
  for (const { id } of sourceLibrary) resolves("sources/" + id);
});

test("Each glossary entry links to its own definition and documented events", () => {
  resolves("sources/terms");
  assert.equal(Object.keys(glossary).length, 15);
  for (const [id, term] of Object.entries(glossary)) {
    resolves("sources/terms/" + id);
    assert.ok(timelineEventDetails.some(event => event.terms.includes(id)), id);
    for (const lang of ["zh", "en", "fr"]) {
      assert.ok(term.name[lang].trim() && term.definition[lang].trim(), id + " " + lang);
    }
  }
});

test("Unknown and malformed requests never substitute an unrelated item", () => {
  const id = works[0].id;
  for (const path of [
    "work", "work/unknown", "work/" + id + "/bad", "work/" + id + "/observe/extra",
    "lab/unknown", "lab//" + id, "compare/unknown", "compare/" + id + "/bad",
    "compare/" + id + "/" + id, "work/%2F", "work/__proto__", "work/constructor",
    "journal/1855/-1", "journal/1855/2", "journal/1855/00", "journal/0000",
    "timeline/no-event", "timeline/open/bad", "timeline/period/1855", "sources/missing",
    "sources/terms/__proto__", "sources/terms/bad", "sources/terms/constructor", "sources/terms/salon/no",
    "life/1855", "exhibition/unknown", "notebooks/unavailable", "unknown",
  ]) {
    const result = readRoute("#/" + path);
    assert.equal(result.page, "missing", path);
    assert.equal(result.id, undefined, path);
    assert.equal(result.key, "missing", path);
    assert.equal(result.object, /^(work|lab|compare)(\/|$)/.test(path), path);
  }
});

test("Overview, close reading and institutional record serve distinct purposes in all languages", () => {
  assert.ok(works.length >= 56);
  assert.ok(works.filter((work) => work.overview).length >= 20);
  const unmeasured = new Set(["royal-tiger-cleveland", "blacksmith-cleveland"]);
  for (const work of works) {
    assert.equal(new URL(work.source).protocol, "https:", work.id);
    if (work.id === "jacob-angel") assert.ok(work.inSitu);
    else assert.ok(work.accession?.trim(), work.id);
    if (!unmeasured.has(work.id)) assert.ok(work.dimensions, work.id);
    for (const locale of ["zh", "en", "fr"]) {
      const intro = (work.overview || work.summary)[locale]?.trim();
      const analysis = work.analysis[locale]?.trim();
      assert.ok(intro && analysis, work.id + "/" + locale);
      assert.notEqual(intro, analysis, work.id + "/" + locale);
    }
  }
});

test("Chapters, events and journal entries retain locators and valid reverse destinations", () => {
  const reverse = new Set();
  let references = 0;
  const check = (path, ids) => {
    resolves(path);
    assert.ok(ids.length, path);
    for (const ref of ids) {
      const { sourceId, locator, support } = evidenceRefs[ref];
      resolves("sources/" + sourceId);
      for (const locale of ["zh", "en", "fr"]) {
        assert.ok(locator[locale]?.trim() && support[locale]?.trim(), ref);
      }
      reverse.add(sourceId + "#" + path);
      references++;
    }
  };
  for (const { id } of periods) check("life/" + id, biographyChapters[id].refs);
  for (const { id, refs } of timelineEventDetails) check("timeline/" + id, refs);
  for (const { id, refs, entries } of journalReadings) {
    check("journal/" + id, refs);
    check("journal/" + id, entries.map(({ locator }) => locator));
  }
  assert.ok(references >= 105);
  assert.ok(reverse.size >= 84);
});
