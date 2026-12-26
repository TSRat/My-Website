import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import test from "node:test";

const repoFile = (path) => new URL(`../${path}`, import.meta.url);
const readText = async (path) => readFile(repoFile(path), "utf8");

test("Delacroix archive keeps its trilingual beginner-first research contract", async () => {
  const [{ periods, works }, research, html, app, css, configText, manifestText] = await Promise.all([
    import("../sites/delacroix-archive/data.js"),
    import("../sites/delacroix-archive/research-content.js"),
    readText("sites/delacroix-archive/index.html"),
    readText("sites/delacroix-archive/app.js"),
    readText("sites/delacroix-archive/styles.css"),
    readText("sites/delacroix-archive/site.config.json"),
    readText("sites/delacroix-archive/site-manifest.json"),
  ]);
  const config = JSON.parse(configText);
  const manifest = JSON.parse(manifestText);

  assert.equal(periods.length, 6);
  assert.ok(works.length >= 50);
  assert.equal(Object.keys(research.biographyChapters).length, 6);
  assert.equal(research.timelineEventDetails.length, 29);
  assert.equal(research.journalReadings.length, 5);
  assert.equal(research.sourceLibrary.length, 14);
  assert.equal(Object.keys(research.sourceAccess).length, 14);
  assert.ok(research.sourceLibrary.every((source) => research.sourceAccess[source.id]));
  assert.ok(research.sourceLibrary.some((source) => source.id === "fraser-patrimony"));
  assert.equal(research.evidenceRefs.fraserPaternity?.sourceId, "fraser-patrimony");
  assert.ok(research.biographyChapters["1798-1815"].refs.includes("fraserPaternity"));
  assert.ok(research.timelineEventDetails.find((event) => event.id === "1798-birth")?.refs.includes("fraserPaternity"));
  assert.equal(research.journalReadings.flatMap((group) => group.entries).length, 11);
  assert.ok(research.journalReadings.flatMap((group) => group.entries).every((entry) => entry.sourceExcerpt && entry.translation.zh && entry.translation.en && entry.translation.fr));
  assert.ok(research.journalReadings.flatMap((group) => group.entries).every((entry) => research.evidenceRefs[entry.locator]?.sourceId === "journal-flat-piot"));
  assert.ok(research.timelineEventDetails.every((event) => event.refs.length && event.refs.every((ref) => research.evidenceRefs[ref])));

  assert.match(html, /DELACROIX-ARCHIVE/);
  assert.match(html, /pierre-petit-delacroix-1862\.png/);
  assert.match(html, /data-lang="zh"[\s\S]*data-lang="en"[\s\S]*data-lang="fr"/);
  assert.match(app, /sourceReverse|renderEvidence|source-usage|evidence-link/);
  assert.match(app, /delacroix-note-/);
  assert.match(app, /data-observe-task/);
  assert.match(app, /focus\(\{ preventScroll: true \}\)/);
  assert.match(app, /href="\.\.\/THE-LIVING-ATLAS\/"/);
  assert.doesNotMatch(research.sourceLibrary.map((source) => JSON.stringify(source)).join("\n"), /\.pdf|Z-Library|localFile|file\s*:/i);
  assert.match(css, /prefers-reduced-motion/);
  assert.match(css, /filter:\s*brightness\(0\)\s*invert\(1\)/);

  assert.equal(config.slug, "DELACROIX-ARCHIVE");
  assert.equal(config.source.mode, "direct-static");
  assert.equal(config.build.mirror, "DELACROIX-ARCHIVE");
  assert.deepEqual(manifest.languages, ["zh-Hans", "en", "fr"]);
  assert.equal(manifest.privacy.analyticsProvider, null);
  assert.equal(manifest.privacy.localStorage, true);
  assert.equal(manifest.capabilities.guidedViewingExperiment, true);
});

test("Delacroix source assets and generated Pages mirror are complete", async () => {
  for (const path of [
    "sites/delacroix-archive/assets/pierre-petit-delacroix-1862.png",
    "sites/delacroix-archive/assets/artworks/liberty-leading-people.jpg",
    "sites/delacroix-archive/assets/artworks/women-algiers.jpg",
    "sites/delacroix-archive/assets/artworks/jacob-angel.jpg",
    "sites/delacroix-archive/assets/sources/cambridge-contents.jpg",
    "sites/delacroix-archive/assets/sources/george-sand-letter-manuscript.jpg",
    "DELACROIX-ARCHIVE/index.html",
    "DELACROIX-ARCHIVE/app.js",
    "DELACROIX-ARCHIVE/analytics.js",
    "DELACROIX-ARCHIVE/site-manifest.json",
  ]) {
    await access(repoFile(path));
  }
});

test("Painting Revolution links real archive records and cites each translated chronology row", async () => {
  const [{ exhibition, exhibitionEvents, exhibitionSources }, { exhibitionCopy }, { works }, { timelineEventDetails }] = await Promise.all([
    import("../sites/delacroix-archive/museum-data.js"),
    import("../sites/delacroix-archive/exhibition-copy.js"),
    import("../sites/delacroix-archive/data.js"),
    import("../sites/delacroix-archive/research-content.js"),
  ]);

  assert.equal(works.find((work) => work.id === exhibition.workId)?.accession, "RF 129");
  for (const eventId of [exhibition.eventId, exhibition.nextEventId]) {
    assert.ok(timelineEventDetails.some((record) => record.id === eventId));
    const event = exhibitionEvents[eventId];
    for (const [language, copy] of Object.entries(exhibitionCopy)) {
      const dates = copy[`${event.copyKey}Dates`];
      assert.equal(dates.length, event.sources.length);
      dates.forEach(({ date, detail }, index) => {
        const source = exhibitionSources[event.sources[index]];
        assert.ok(date && detail && source.label[language] && source.locator[language]);
        assert.ok(exhibition.sourceIds.includes(event.sources[index]));
      });
    }
  }
  assert.deepEqual(Object.keys(exhibitionCopy), ["zh", "en", "fr"]);
  assert.match(exhibitionSources["petit-palais-july"].url, /#page=9$/);
});

test("Delacroix bounded redesign keeps exact destinations, local privacy, and the archival visual grammar", async () => {
  const [html, app, css] = await Promise.all([
    readText("sites/delacroix-archive/index.html"),
    readText("sites/delacroix-archive/app.js"),
    readText("sites/delacroix-archive/styles.css"),
  ]);
  const worksRenderer = app.slice(app.indexOf("function renderWorks()"), app.indexOf("function tabContent(work)"));

  assert.match(app, /class="hero-identity"[\s\S]*class="hero-portrait"[\s\S]*class="hero-premise"/);
  assert.doesNotMatch(app, /mobile-hero-entry/);
  assert.match(css, /grid-template-areas:\s*"identity portrait"\s*"premise portrait"/);
  assert.match(css, /grid-template-areas:\s*"identity"\s*"portrait"\s*"premise"/);
  assert.match(css, /\.work-hero-image\s*\{[^}]*margin:\s*0;/s);
  assert.match(css, /\.hero-portrait img\s*\{[^}]*border-radius:\s*0;/s);

  assert.match(app, /Biography period|生平阶段|Période biographique/);
  assert.match(app, /Timeline event|时间线事件|Événement chronologique/);
  assert.match(app, /Journal entry|日志条目|Entrée du Journal/);
  assert.match(app, /Source record|资料记录|Notice de source/);
  assert.match(app, /data-search-life-period/);
  assert.match(app, /data-search-journal-period/);
  assert.match(app, /data-search-target/);
  assert.match(app, /route:\s*"timeline",\s*id:\s*event\.id/);
  assert.match(app, /route:\s*"sources",\s*id:\s*source\.id/);

  assert.match(app, /timeline-direct-header/);
  assert.match(app, /renderEventPanel\(event, false\)/);
  assert.match(app, /timeline-breadcrumb/);
  assert.match(app, /<h3 class="timeline-event-heading"><button class="event-toggle"/);
  assert.match(app, /renderEventPanel\(event, true, "h4"\)/);
  assert.match(app, /function renderTerms\(termIds = \[\], headingTag = "h2"\)/);
  assert.match(app, /<h2 class="sr-only source-record-title" id="source-title-\$\{source\.id\}">/);
  assert.match(css, /\.timeline-event-heading\s*\{\s*margin:\s*0;/s);

  const workContentRenderer = app.slice(app.indexOf("function tabContent(work)"), app.indexOf("function renderWork(id)"));
  assert.match(workContentRenderer, /state\.detailTab === "overview" \? text\(work\.overview\)/);
  assert.match(workContentRenderer, /state\.detailTab === "analysis" \? text\(work\.analysis\)/);
  assert.doesNotMatch(workContentRenderer, /state\.detailTab === "overview" \? `<p>/);
  assert.doesNotMatch(workContentRenderer, /work\.summary/);

  assert.match(html, /id="search-dialog" aria-labelledby="search-eyebrow"/);
  assert.match(html, /id="image-dialog" aria-labelledby="image-dialog-title"/);

  assert.match(worksRenderer, /state\.saved\.has\(work\.id\) \|\| workHasNote\(work\.id\)/);
  assert.match(worksRenderer, /data-filter="local"/);
  assert.match(worksRenderer, /gallery-zero-state/);
  assert.match(worksRenderer, /work-local-states/);
  assert.doesNotMatch(worksRenderer, /localStorage\.getItem\(`delacroix-note-/);

  const accent = css.match(/--blue-text-accent:\s*(#[0-9a-f]{6})/i)?.[1];
  assert.ok(accent, "the blue-room small-text accent token must exist");
  const relativeLuminance = (hex) => {
    const channels = hex.match(/[0-9a-f]{2}/gi).map((value) => Number.parseInt(value, 16) / 255);
    const [red, green, blue] = channels.map((value) => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
    return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
  };
  const contrast = (foreground, background) => {
    const values = [relativeLuminance(foreground), relativeLuminance(background)].sort((a, b) => b - a);
    return (values[0] + 0.05) / (values[1] + 0.05);
  };
  assert.ok(contrast(accent, "#0f325b") >= 4.5, `${accent} must meet WCAG AA against the imperial-blue room`);
});

test("Delacroix comparative viewing resolves pairs and preserves distinct paintings for legacy or malformed URLs", async () => {
  const [{ works }, { comparisonPairs, resolveComparison }] = await Promise.all([
    import("../sites/delacroix-archive/data.js"),
    import("../sites/delacroix-archive/studies-data.js"),
  ]);
  const [start, interior] = comparisonPairs;
  const defaultView = resolveComparison(works);
  assert.deepEqual([defaultView.left.id, defaultView.right.id], start.ids);
  const reverse = resolveComparison(works, interior.ids[1], interior.ids[0]);
  assert.equal(reverse.pair.key, interior.key);
  assert.deepEqual([reverse.right.id, reverse.left.id], interior.ids);
  const duplicate = resolveComparison(works, start.ids[1], start.ids[1]);
  assert.notEqual(duplicate.left.id, duplicate.right.id);
  assert.equal(resolveComparison(works, "missing", "missing").pair.key, start.key);
});

test("Delacroix studies ship translated readings and the cited travel leaf in the static mirror", async () => {
  const [{ studyCopy }, { notebookImage, pierretOriginal, studySources, studyUi }, { journalReadings }] = await Promise.all([
    import("../sites/delacroix-archive/study-copy.js"),
    import("../sites/delacroix-archive/studies-data.js"),
    import("../sites/delacroix-archive/research-content.js"),
  ]);
  for (const lang of ["zh", "en", "fr"]) {
    assert.deepEqual(Object.keys(studyCopy[lang]).sort(), Object.keys(studyCopy.zh).sort());
    assert.ok(Object.values(studyCopy[lang]).every((key) => typeof key === "string" && key.trim()));
    assert.ok(studyUi[lang].chantillySource.includes("27"));
  }
  assert.equal(studyCopy.fr.pierretTranslation, pierretOriginal);
  assert.match(studySources.pierret, /page\/n162/);
  assert.match(studySources.sand, /cl010456384$/);
  assert.match(studySources.tanger, /cl020135237$/);
  assert.match(journalReadings.find(({ id }) => id === "1832").entries[0].date, /2月21日/);
  const imagePath = notebookImage.src.slice(2);
  assert.deepEqual(await readFile(repoFile("sites/delacroix-archive/" + imagePath)), await readFile(repoFile("DELACROIX-ARCHIVE/" + imagePath)));
});

test("each timeline event has two unique, localized readings, including curated revolution dossiers", async () => {
  const [{ timelineEventDetails }, { timelineCopy }, app] = await Promise.all([
    import("../sites/delacroix-archive/research-content.js"),
    import("../sites/delacroix-archive/timeline-copy.js"),
    readText("sites/delacroix-archive/app.js"),
  ]);
  assert.deepEqual(Object.keys(timelineCopy), timelineEventDetails.map(({ id }) => id));
  for (const language of ["zh", "en", "fr"]) {
    const readings = timelineEventDetails.flatMap(({ id }) => {
      const { before, why } = timelineCopy[id][language];
      assert.ok(before?.trim() && why?.trim(), id);
      return [before, why];
    });
    assert.equal(new Set(readings).size, 58);
  }
  assert.match(timelineCopy["1815-empire-ends"].zh.before, /百日/);
  assert.doesNotMatch(timelineCopy["1815-empire-ends"].zh.before, /生父|塔列朗/);
  assert.doesNotMatch(app, /periodContext\[/);
  assert.match(app, /renderCuratedChronology\(curated, sectionHeadingTag\)/);
});

test("each added object has a unique museum record, localized label and mirrored reproduction", async () => {
  const [{ works }, { expandedWorks }, { workKind }] = await Promise.all([
    import("../sites/delacroix-archive/data.js"),
    import("../sites/delacroix-archive/expanded-works.js"),
    import("../sites/delacroix-archive/collection-lab.js"),
  ]);
  assert.equal(new Set(works.map(({ id }) => id)).size, works.length);
  assert.ok(works.filter((work) => workKind(work) !== "print").length >= 50);
  assert.equal(new Set(expandedWorks.map(({ source }) => source)).size, expandedWorks.length);
  const accessionKeys = expandedWorks.map(({ provenance, accession }) => `${provenance.authority}/${accession}`);
  assert.equal(new Set(accessionKeys).size, expandedWorks.length);
  for (const work of expandedWorks) {
    assert.ok(work.accession && work.provenance.artistStatement.includes("Delacroix"), work.id);
    assert.ok(work.provenance.objectId && work.provenance.record.startsWith("https://"), work.id);
    assert.ok(work.provenance.imageSource.startsWith("https://"), work.id);
    assert.match(work.provenance.rights, /^(CC0|Public[- ]domain)$/i, work.id);
    assert.ok(work.imageSize.width > 0 && work.imageSize.height > 0, work.id);
    for (const field of ["title", "date", "collection", "medium", "summary", "analysis"]) {
      assert.ok(["zh", "en", "fr"].every((language) => work[field][language]?.trim()), `${work.id}: ${field}`);
    }
    const imagePath = work.image.slice(2);
    assert.deepEqual(
      await readFile(repoFile("sites/delacroix-archive/" + imagePath)),
      await readFile(repoFile("DELACROIX-ARCHIVE/" + imagePath)),
      work.id,
    );
  }
});

test("multi-artwork viewing guides and companion links resolve to existing images", async () => {
  const [{ works }, { labExperiments, labPairs }, { resolveComparison }] = await Promise.all([
    import("../sites/delacroix-archive/data.js"),
    import("../sites/delacroix-archive/collection-lab.js"),
    import("../sites/delacroix-archive/studies-data.js"),
  ]);
  assert.equal(Object.keys(labExperiments).length, 10);
  for (const [id, experiment] of Object.entries(labExperiments)) {
    assert.ok(works.some((work) => work.id === id), id);
    assert.ok(experiment.paths.length, id);
    assert.ok(experiment.paths.every((path) => path.length > 1 && path.flat().every((point) => point >= 0 && point <= 1)), id);
    if (id === "liberty-leading-people") continue;
    for (const field of ["question", "guide", "observation"]) {
      assert.ok(["zh", "en", "fr"].every((language) => experiment[field][language]?.trim()), `${id}: ${field}`);
    }
  }
  for (const { ids } of labPairs) {
    const { left, right } = resolveComparison(works, ...ids);
    assert.deepEqual([left.id, right.id], ids);
  }
});
