import { works } from "./data.js";
import { journalReadings } from "./research-content.js";
import { studyCopy } from "./study-copy.js";
import { comparisonImages, comparisonPairs, notebookImage, pierretOriginal, resolveComparison, studySources, studyUi } from "./studies-data.js";

export function comparisonHref(ids) {
  return "#/compare/" + ids.join("/");
}

function recordLink(e, label, url) {
  return `<a href="${e(url)}" target="_blank" rel="noopener noreferrer">${e(label)} <span aria-hidden="true">↗</span></a>`;
}

function comparisonFigure({ e, text, localizedDate, design }, work, labels) {
  const title = text(work.title);
  const metadata = [localizedDate(work.date), text(work.collection), work.accession].filter(Boolean);
  return `<figure class="comparison-figure">
    <div class="comparison-frame">
      <img src="${e(comparisonImages[work.id] || work.image)}" alt="${e(title)}" decoding="async">
      <div class="comparison-fallback" hidden><button type="button" class="line-button">${e(design.retryImage)}</button></div>
    </div>
    <figcaption>
      <p class="comparison-title">${e(title)}</p>
      <p class="comparison-metadata">${metadata.map((value) => `<span>${e(value)}</span>`).join("")}</p>
      <div class="study-links">
      <a href="#/work/${work.id}">${e(labels.detail)} <span aria-hidden="true">→</span></a>
      <button type="button" class="study-image-button" data-enlarge="${work.id}" aria-label="${e(labels.enlarge)} · ${e(title)}">${e(labels.enlarge)}</button>
    </div></figcaption>
  </figure>`;
}

export function renderComparison(view, leftId, rightId, mode) {
  const { e, lang, text, museum, collection } = view;
  const labels = studyUi[lang];
  const copy = studyCopy[lang];
  const { left, right, pair } = resolveComparison(works, leftId, rightId);
  const choices = [...works].sort((first, second) => text(first.title).localeCompare(text(second.title), lang));
  const select = (side, selected, other) => `<label>${e(collection[side === "left" ? "first" : "second"])}
    <select name="${side}">
      ${choices.map((item) => `<option value="${item.id}" ${item === selected ? "selected" : ""} ${item === other ? "disabled" : ""}>${e(text(item.title))}</option>`).join("")}
    </select>
  </label>`;
  const modes = [["colour", labels.original], ["grayscale", labels.grayscale]];
  return `<article class="page theme-work comparison-page"><div class="page-shell museum-page-shell">
    <header class="study-heading">
      <a class="study-parent" href="#/lab/${left.id}"><span aria-hidden="true">←</span> ${e(museum.lab)}</a>
      <h1 class="page-title">${e(labels.compare)}</h1>
    </header>
    <div class="comparison-controls">
      <fieldset class="lab-mode"><legend>${e(labels.display)}</legend><div>
        ${modes.map(([id, label]) => `<label><input type="radio" name="compare-image-mode" value="${id}" ${mode === id ? "checked" : ""}>${e(label)}</label>`).join("")}
      </div></fieldset>
      <form class="comparison-form" data-comparison-pair>
        ${select("left", left, right)} ${select("right", right, left)}
        <button type="submit" class="line-button">${e(labels.apply)}</button>
      </form>
    </div>
    <div class="comparison-view" data-comparison-display="${mode}">
      ${comparisonFigure(view, left, labels)}
      ${comparisonFigure(view, right, labels)}
    </div>
    <p class="lede comparison-intro">${e(collection.compareIntro)}</p>
    <nav class="comparison-presets" aria-label="${e(labels.presets)}">
      <span aria-hidden="true">${e(labels.presets)}</span>
      ${comparisonPairs.map(({ key, ids }) => `<a href="${comparisonHref(ids)}" ${pair?.key === key ? 'aria-current="page"' : ""}>${e(copy[key + "Title"])}</a>`).join("")}
    </nav>
    <section class="reading-paper study-question">
      <h2>${e(pair ? copy[pair.key + "Question"] : copy.customQuestion)}</h2>
      ${pair ? `<details><summary>${e(labels.observation)}</summary><p>${e(copy[pair.key + "Observation"])}</p></details>` : ""}
    </section>
  </div></article>`;
}

function studyRecord(e, { date, title, reading, body }) {
  return `<section class="study-record">
    <div class="study-record-heading">${date ? `<p class="study-date">${e(date)}</p>` : ""}<h2>${e(title)}</h2></div>
    <div class="study-record-body"><p>${e(reading)}</p>${body}</div>
  </section>`;
}

export function renderWriting({ e, lang, text, museum }) {
  const labels = studyUi[lang];
  const copy = studyCopy[lang];
  const entry = journalReadings.find(({ id }) => id === "1822").entries[0];
  return `<article class="page theme-life study-page"><div class="page-shell museum-page-shell">
    <header class="study-heading">
      <a class="study-parent" href="#/studio"><span aria-hidden="true">←</span> ${e(museum.studio)}</a>
      <h1 class="page-title">${e(labels.writing)}</h1>
      <p class="lede">${e(copy.writingIntro)}</p>
    </header>
    <div class="reading-paper study-dossier">
      ${studyRecord(e, {
        date: labels.diaryDate, title: labels.diary, reading: copy.diaryReading,
        body: `<blockquote>${e(lang === "fr" ? entry.sourceExcerpt : text(entry.translation))}</blockquote>
          <div class="study-links">
            <a href="#/journal/1822/0">${e(labels.readDiary)} <span aria-hidden="true">→</span></a>
            ${recordLink(e, labels.diarySource, studySources.diary)}
          </div>`,
      })}
      ${studyRecord(e, {
        date: labels.pierretDate, title: labels.pierret, reading: copy.pierretReading,
        body: `<blockquote>${e(lang === "fr" ? pierretOriginal : copy.pierretTranslation)}</blockquote>
          <div class="study-links">${recordLink(e, labels.pierretSource, studySources.pierret)}
            <a href="#/notebooks">${e(labels.notebooks)} <span aria-hidden="true">→</span></a>
          </div>`,
      })}
      ${studyRecord(e, {
        date: labels.sandDate, title: labels.sand, reading: copy.sandReading,
        body: `<div class="study-links">${recordLink(e, labels.sandSource, studySources.sand)}${recordLink(e, labels.inha, studySources.inha)}</div>`,
      })}
    </div>
  </div></article>`;
}

export function renderNotebooks({ e, lang, text, museum }) {
  const labels = studyUi[lang];
  const copy = studyCopy[lang];
  const wedding = works.find(({ id }) => id === "jewish-wedding-morocco");
  return `<article class="page theme-life study-page"><div class="page-shell museum-page-shell">
    <header class="study-heading">
      <a class="study-parent" href="#/studio"><span aria-hidden="true">←</span> ${e(museum.studio)}</a>
      <h1 class="page-title">${e(labels.notebooks)}</h1>
      <p class="lede">${e(copy.notebooksIntro)}</p>
      <div class="study-links"><a href="#/timeline/1832-depart-tangier">${e(labels.missionContext)} <span aria-hidden="true">→</span></a></div>
    </header>
    <div class="reading-paper study-dossier">
      <section class="notebook-feature">
        <figure class="notebook-folio">
          <img src="${notebookImage.src}" width="${notebookImage.width}" height="${notebookImage.height}" alt="${e(copy.chantillyAlt)}" decoding="async">
          <figcaption>${e(labels.chantillySource)}</figcaption>
          <button class="study-image-button" type="button" data-manuscript-enlarge>${e(labels.enlarge)}</button>
        </figure>
        <div>
          <h2>${e(labels.chantilly)}</h2>
          <p>${e(copy.chantillyReading)}</p>
          <div class="study-links">
            ${recordLink(e, labels.catalogue, studySources.chantillyCatalogue)}
            ${recordLink(e, labels.folioGuide, studySources.chantilly)}
            ${recordLink(e, labels.illustration, studySources.image)}
          </div>
        </div>
      </section>
      ${studyRecord(e, {
        date: labels.tangerSource, title: labels.tanger, reading: copy.tangerReading,
        body: `<div class="study-links">${recordLink(e, labels.catalogue, studySources.tanger)}</div>`,
      })}
      ${studyRecord(e, {
        date: labels.architectureSource, title: labels.architecture, reading: copy.architectureReading,
        body: `<div class="study-links">${recordLink(e, labels.catalogue, studySources.architecture)}</div>`,
      })}
      ${studyRecord(e, {
        title: labels.notebookToPainting, reading: copy.notebookToPainting,
        body: `<div class="study-links">
          <a href="#/journal/1832/0">${e(labels.weddingEntry)} <span aria-hidden="true">→</span></a>
          <a href="#/timeline/1832-jewish-wedding">${e(labels.weddingEvent)} <span aria-hidden="true">→</span></a>
          <a href="#/work/${wedding.id}">${e(text(wedding.title))} <span aria-hidden="true">→</span></a>
          ${recordLink(e, labels.weddingNotes, studySources.weddingNotes)}
          ${recordLink(e, labels.interiorStudies, studySources.interiors)}
        </div>`,
      })}
    </div>
  </div></article>`;
}
