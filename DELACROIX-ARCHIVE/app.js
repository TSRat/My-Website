import { home, lifeIntro, periods, sourceIntro, ui, works } from "./data.js";
import {
  biographyChapters,
  evidenceRefs,
  glossary,
  journalReadings,
  researchUi,
  sourceAccess,
  sourceLibrary,
  timelineEventDetails,
} from "./research-content.js";
import { analytics } from "./analytics.js";
import { timelineCopy } from "./timeline-copy.js";
import { exhibition, exhibitionEvents, exhibitionSources, museumUi } from "./museum-data.js";
import { exhibitionCopy } from "./exhibition-copy.js";
import { comparisonHref, renderComparison, renderNotebooks, renderWriting } from "./studies.js";
import { comparisonImages, comparisonPairs, studyUi } from "./studies-data.js";
import { studyCopy } from "./study-copy.js";
import { signaturePath, signatureViewBox } from "./signature.js";
import { designCopy } from "./design-copy.js";
import { collectionUi, labExperiments, labPairs, workKind } from "./collection-lab.js";

const studioRoutes = ["life", "timeline", "journal", "sources"];
const galleryRoutes = ["works", "work", "exhibition"];
const studyRoutes = ["writing", "notebooks"];
const labRoutes = ["lab", "compare"];

const state = {
  lang: ["zh", "en", "fr"].includes(localStorage.getItem("delacroix-language")) ? localStorage.getItem("delacroix-language") : "zh",
  route: "home",
  routeKey: null,
  lifePeriod: localStorage.getItem("delacroix-life-period") || "1798-1815",
  timelinePeriod: localStorage.getItem("delacroix-timeline-period") || "1798-1815",
  journalPeriod: localStorage.getItem("delacroix-journal-period") || "1822",
  expandedEvent: null,
  workFilter: "all",
  mediumFilter: "all",
  detailTab: "overview",
  workReadingOpen: false,
  observeMode: "color",
  observeTask: null,
  observeStep: "choose",
  labMode: "colour",
  labWorkId: null,
  labOverlay: false,
  labObservationOpen: false,
  comparisonMode: "colour",
  viewSubmit: null,
  saved: new Set(JSON.parse(localStorage.getItem("delacroix-saved") || "[]")),
  pendingSearchTarget: null,
};

const main = document.querySelector("#main");
const header = document.querySelector("#site-header");
const nav = document.querySelector("#primary-nav");
const footer = document.querySelector("#site-footer");
const menuToggle = document.querySelector("#menu-toggle");
const searchDialog = document.querySelector("#search-dialog");
const searchInput = document.querySelector("#global-search");
const searchResults = document.querySelector("#search-results");
const imageDialog = document.querySelector("#image-dialog");
let imageDialogOpener = null;
const dialogImage = document.querySelector("#image-dialog-image");
const imageDialogStatus = document.querySelector("#image-dialog-status");
const imageDialogRetry = document.querySelector("#image-dialog-retry");
let imageDialogRequest = 0;
let imageDialogSource = "";

function e(value = "") {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function text(value) {
  return typeof value === "object" && value !== null ? value[state.lang] : value;
}

function titleLines(value) {
  return value
    .split("\n")
    .map((line) => `<span class="title-line">${e(line)}</span>`)
    .join("\n");
}

function protectTextEnd(element) {
  if (element.querySelector(":scope > .no-widow")) return;
  const node = [...element.childNodes]
    .reverse()
    .find((child) => child.nodeType === Node.TEXT_NODE && child.nodeValue.trim());
  if (!node) return;

  const original = node.nodeValue;
  const trailingSpace = original.match(/\s*$/u)?.[0] || "";
  const body = original.slice(0, original.length - trailingSpace.length);
  let match;

  if (state.lang === "zh") {
    const characters = [...body.trimEnd()];
    const terminalPunctuation = [...(body.match(/\p{P}+$/u)?.[0] || "")].length;
    const endLength = 3 + terminalPunctuation;
    if (characters.length <= endLength) return;
    const protectedText = characters.slice(-endLength).join("");
    match = { index: body.lastIndexOf(protectedText), text: protectedText };
  } else {
    const latinMatch = body.match(/\S+\s+\S+$/u);
    if (!latinMatch || latinMatch.index === undefined) return;
    if ([...latinMatch[0]].length > 22) return;
    match = { index: latinMatch.index, text: latinMatch[0] };
  }

  const prefix = body.slice(0, match.index);
  const protectedSpan = document.createElement("span");
  protectedSpan.className = "no-widow";
  protectedSpan.textContent = match.text;
  node.replaceWith(document.createTextNode(prefix), protectedSpan, document.createTextNode(trailingSpace));
}

function applyWidowProtection() {
  document
    .querySelectorAll("h1, h2, h3, p, li, dd, figcaption, .study-dossier blockquote, .page-aside, .editor-note, .site-footer span, .source-usage a, .event-toggle strong, .period-button > span:last-child, .studio-nav a > span")
    .forEach((element) => {
      if (state.lang === "zh" && element.matches(".work-detail-copy h1, .work-card h2, p, .event-toggle strong, .study-dossier blockquote")) protectBookTitles(element);
      protectTextEnd(element);
    });
}

function protectBookTitles(element) {
  for (const node of [...element.childNodes]) {
    if (node.nodeType !== Node.TEXT_NODE || !node.nodeValue.includes("《")) continue;
    const parts = node.nodeValue.split(/(《[^《》]{1,12}》)/u);
    if (parts.length === 1) continue;
    const nodes = parts.map((part, index) => {
      if (index % 2 === 0) return document.createTextNode(part);
      const title = document.createElement("span");
      title.className = element.matches("h1, h2, .comparison-title") ? "title-unit" : "no-widow";
      title.textContent = part;
      return title;
    });
    node.replaceWith(...nodes);
  }
}

function localizedDate(value) {
  if (typeof value === "object") return text(value);
  if (state.lang === "zh") return value;
  const comma = state.lang === "fr" ? " et " : " and ";
  return value.replace("约", state.lang === "fr" ? "vers " : "ca. ").replace("、", comma);
}

function localizedDimensions(value) {
  if (state.lang === "zh") return value.replace(/\s*cm\b/g, " 厘米");
  return value.replace("约", state.lang === "fr" ? "env. " : "approx. ");
}

function currentUI() {
  return ui[state.lang];
}

function currentResearchUI() {
  return researchUi[state.lang];
}

function localizedJournalDate(value) {
  if (state.lang === "zh" || !value.includes("年")) return value;
  const places = {
    "丹吉尔": state.lang === "fr" ? "Tanger" : "Tangier",
    "梅克内斯": state.lang === "fr" ? "Meknès" : "Meknes",
  };
  const months = state.lang === "fr"
    ? ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"]
    : ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const year = value.match(/^(\d{4})年/)?.[1];
  if (!year) return value;
  const season = value.includes("春夏") ? (state.lang === "fr" ? `printemps–été ${year}` : `spring–summer ${year}`) : null;
  if (season) return season;
  const month = Number(value.match(/年(\d{1,2})月/)?.[1] || 0);
  const day = Number(value.match(/月(\d{1,2})日/)?.[1] || 0);
  const placeZh = Object.keys(places).find((place) => value.includes(place));
  const place = placeZh ? places[placeZh] : "";
  if (!month) return year;
  const date = state.lang === "fr"
    ? `${day ? `${day} ` : ""}${months[month - 1]} ${year}`
    : `${months[month - 1]}${day ? ` ${day},` : ""} ${year}`;
  return place ? `${date}, ${place}` : date;
}

function getWork(id) {
  return works.find((work) => work.id === id);
}

function getTimelineEvent(id) {
  return timelineEventDetails.find((event) => event.id === id);
}

function workHasNote(id) {
  return Boolean((localStorage.getItem(`delacroix-note-${id}`) || "").trim());
}

function returningReaderCopy() {
  return {
    zh: {
      group: "本地回访",
      filter: "已收藏或有笔记",
      saved: "已收藏",
      noted: "有私密笔记",
      states: "本地阅读状态",
      empty: "此浏览器中还没有收藏或笔记。你的笔记内容只会留在具体作品的观看页中。",
      showAll: "查看全部作品",
    },
    en: {
      group: "Return locally",
      filter: "Saved or noted",
      saved: "Saved",
      noted: "Private note present",
      states: "Local reading state",
      empty: "This browser has no saved or noted works yet. Note contents remain only in each work’s viewing page.",
      showAll: "Show all works",
    },
    fr: {
      group: "Revenir localement",
      filter: "Enregistrées ou annotées",
      saved: "Enregistrée",
      noted: "Note privée présente",
      states: "État de lecture local",
      empty: "Ce navigateur ne contient encore aucune œuvre enregistrée ou annotée. Le contenu des notes reste uniquement dans la page de regard de chaque œuvre.",
      showAll: "Voir toutes les œuvres",
    },
  }[state.lang];
}

function getEventRecord(detail) {
  const period = periods.find((item) => item.id === detail.periodId);
  const [date, description] = period?.[state.lang]?.events?.[detail.eventIndex] || ["", ""];
  return { ...detail, date, description, period, reading: timelineCopy[detail.id][state.lang] };
}

function eventRecordsForPeriod(periodId) {
  return timelineEventDetails.filter((event) => event.periodId === periodId).map(getEventRecord);
}

function renderWorkLinks(workIds = []) {
  const t = currentResearchUI();
  const linkedWorks = workIds.map(getWork).filter(Boolean);
  if (!linkedWorks.length) return "";
  return `<div class="anchor-work-grid">${linkedWorks.map((work) => `
    <button class="anchor-work" type="button" data-work="${work.id}">
      <img src="${work.image}" alt="${e(text(work.title))}" loading="lazy" />
      <span><strong>${e(text(work.title))}</strong><small>${e(localizedDate(work.date))}</small></span>
    </button>`).join("")}</div>
    <p class="link-note">${e(t.openWork)}</p>`;
}

function renderEvidence(refIds = []) {
  const t = currentResearchUI();
  const separator = state.lang === "zh" ? "：" : ": ";
  return `<div class="evidence-list">${refIds.map((refId) => {
    const ref = evidenceRefs[refId];
    if (!ref) return "";
    const source = sourceLibrary.find((item) => item.id === ref.sourceId);
    return `<a class="evidence-link" href="#/sources/${e(ref.sourceId)}">
      <span class="evidence-source">${e(text(source?.name) || ref.sourceId)}</span>
      <span><strong>${e(t.sourceLocator)}${e(separator)}</strong>${e(text(ref.locator))}</span>
      <span><strong>${e(t.sourceSupport)}${e(separator)}</strong>${e(text(ref.support))}</span>
    </a>`;
  }).join("")}</div>`;
}

function renderTerms(termIds = [], headingTag = "h2") {
  const t = currentResearchUI();
  if (!termIds.length) return "";
  return `<section class="event-section"><${headingTag}>${e(t.terms)}</${headingTag}><dl class="term-list">${termIds.map((termId) => {
    const term = glossary[termId];
    return term ? `<div class="term-note"><dt>${e(text(term.name))}</dt><dd>${e(text(term.definition))}</dd></div>` : "";
  }).join("")}</dl></section>`;
}

function parseRoute() {
  const raw = window.location.hash.replace(/^#\/?/, "") || "home";
  const [page, id, panel] = raw.split("/");
  const known = ["home", "studio", ...studioRoutes, ...studyRoutes, ...galleryRoutes, ...labRoutes];
  return { page: known.includes(page) ? page : "home", id, panel };
}

function routeTo(page, id = "") {
  const hash = id ? `#/${page}/${id}` : `#/${page}`;
  if (window.location.hash === hash) render();
  else window.location.hash = hash;
}

function setTheme(route) {
  const theme = route === "home" ? "home" : galleryRoutes.includes(route) || labRoutes.includes(route) ? "work" : "life";
  document.body.className = `theme-${theme}`;
  main.className = `theme-${theme}`;
  document.documentElement.style.setProperty("--page-bg", theme === "home" ? "#4a010a" : theme === "work" ? "#0f325b" : "#1c312c");
  document.documentElement.style.setProperty("--page-accent", theme === "home" ? "#c18f4e" : "#a99563");
  document.querySelector('meta[name="theme-color"]').setAttribute("content", theme === "home" ? "#4a010a" : theme === "work" ? "#0f325b" : "#1c312c");
}

function renderChrome() {
  const t = currentUI();
  const m = museumUi[state.lang];
  let active = state.route;
  if (galleryRoutes.includes(state.route)) active = "works";
  if ([...studioRoutes, ...studyRoutes].includes(state.route)) active = "studio";
  if (labRoutes.includes(state.route)) active = "lab";
  document.documentElement.lang = state.lang === "zh" ? "zh-Hans" : state.lang;
  document.querySelector(".brand").textContent = t.brand;
  document.querySelector(".brand").setAttribute("aria-label", state.lang === "zh" ? "返回首页" : state.lang === "en" ? "Return home" : "Retour à l’accueil");
  nav.setAttribute("aria-label", state.lang === "zh" ? "主要导航" : state.lang === "en" ? "Primary navigation" : "Navigation principale");
  nav.innerHTML = [["home", m.home], ["works", m.gallery], ["studio", m.studio], ["lab", m.lab]]
    .map(([key, label]) => `<a class="room-link" href="#/${key}" ${active === key ? `aria-current="${state.route === key ? "page" : "location"}"` : ""}>${e(label)}</a>`)
    .join("");
  document.querySelector(".search-label").textContent = t.search;
  document.querySelector("#search-trigger").setAttribute("aria-label", t.search);
  document.querySelector("#search-eyebrow").textContent = t.searchTitle;
  document.querySelector("#search-field-label").textContent = t.search;
  searchInput.placeholder = t.searchPlaceholder;
  searchDialog.querySelector(".icon-button").setAttribute("aria-label", t.close);
  imageDialog.querySelector(".icon-button").setAttribute("aria-label", t.close);
  document.querySelectorAll("[data-lang]").forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.lang === state.lang)));
  document.querySelector(".language-switcher").setAttribute("aria-label", state.lang === "zh" ? "语言" : state.lang === "en" ? "Language" : "Langue");
  updateMenuState(menuToggle.getAttribute("aria-expanded") === "true");
  document.querySelector(".skip-link").textContent = state.lang === "zh" ? "跳到主要内容" : state.lang === "en" ? "Skip to main content" : "Aller au contenu principal";
  const portfolioLabel = state.lang === "zh"
    ? "前往 The Living Atlas 主页"
    : state.lang === "en"
      ? "Go to The Living Atlas home"
      : "Aller à l’accueil de The Living Atlas";
  footer.innerHTML = `<a class="portfolio-home-link" href="../THE-LIVING-ATLAS/" aria-label="${e(portfolioLabel)}"><img class="portfolio-home-logo portfolio-home-logo--light" src="../THE-LIVING-ATLAS/tsrat-logo.png" alt="" loading="lazy" /></a><span>${e(exhibitionCopy[state.lang].footerLeft)}</span><span>${e(t.footerRight)}</span>`;
  const banner = document.querySelector("#offline-banner");
  banner.textContent = t.offline;
  banner.hidden = navigator.onLine;
}

function renderHome() {
  const h = home[state.lang];
  const m = museumUi[state.lang];
  const [givenName, surname] = h.title.split("·");
  const title = surname
    ? `${e(givenName)}<span class="title-point">·</span>${e(surname)}`
    : titleLines(h.title);
  return `
    <article class="page theme-home">
      <div class="page-shell hero">
        <div class="hero-identity">
          <p class="eyebrow">${e(h.place)}</p>
          <h1 class="display-title">${title}</h1>
          <svg class="hero-signature" viewBox="${signatureViewBox}" role="img" aria-label="Eug. Delacroix"><path d="${signaturePath}" fill="currentColor"/></svg>
        </div>
        <figure class="hero-portrait">
          <img src="./assets/pierre-petit-delacroix-1862.png" width="670" height="840" alt="${e(h.caption)}" />
          <figcaption>${e(m.portraitCredit)}</figcaption>
        </figure>
        <div class="hero-premise">
          <p class="lede">${e(h.subtitle)}</p>
          <div class="hero-actions"><a class="solid-button" href="#/life">${e(h.enter)}</a><a class="line-button hero-works" href="#/works">${e(m.viewWorks)}</a></div>
        </div>
      </div>
      ${renderExhibitionInvitation()}
    </article>`;
}

function artworkCaption(work) {
  return [text(work.title), localizedDate(work.date), text(work.collection), work.accession]
    .filter(Boolean).map(e).join(" · ");
}

function renderExhibitionInvitation() {
  const m = museumUi[state.lang];
  const copy = exhibitionCopy[state.lang];
  const work = getWork(exhibition.workId);
  return `<section class="exhibition-invitation" aria-labelledby="exhibition-invitation-title"><div class="page-shell exhibition-invitation-layout">
    <figure class="museum-artwork"><img src="${work.image}" width="1920" height="1541" alt="${e(copy.imageAlt)}" loading="lazy" decoding="async"><figcaption>${artworkCaption(work)}</figcaption></figure>
    <div class="exhibition-invitation-copy">
      <p class="eyebrow">${e(m.exhibition)}</p>
      <h2 class="section-title" id="exhibition-invitation-title">${e(copy.title)}</h2>
      <p class="lede">${e(copy.deck)}</p>
      <a class="line-button" href="#/exhibition/${exhibition.id}">${e(m.openExhibition)}</a>
    </div>
  </div></section>`;
}

function renderStudioNav(route) {
  const m = museumUi[state.lang];
  const t = currentUI();
  return `<nav class="studio-nav" aria-label="${e(m.studioNav)}"><div>
    ${[...studioRoutes, ...studyRoutes].map((key) => `<a href="#/${key}" ${route === key ? 'aria-current="location"' : ""}><span>${e(t.nav[key] || studyUi[state.lang][key])}</span></a>`).join("")}
  </div></nav>`;
}

function renderStudio() {
  const m = museumUi[state.lang];
  const t = currentUI();
  const { studioDescriptions } = exhibitionCopy[state.lang];
  const copy = designCopy[state.lang];
  const archives = studioRoutes.map((route, index) => [route, t.nav[route], studioDescriptions[index]]);
  const studies = studyRoutes.map((route) => [route, studyUi[state.lang][route], studyCopy[state.lang][route + "Intro"]]);
  const groups = [[copy.studioArchive, archives], [copy.studioStudies, studies]];
  return `<article class="page theme-life studio-index"><div class="page-shell">
    <header class="room-intro"><h1 class="page-title">${e(m.studio)}</h1><p class="lede">${e(copy.studioIntro)}</p></header>
    <div class="studio-index-links reading-paper">
      ${groups.map(([heading, entries]) => `<section class="studio-group">
        <h2>${e(heading)}</h2>
        <div class="studio-entries">${entries.map(([route, label, description]) => `<div>
          <h3><a href="#/${route}">${e(label)} <span aria-hidden="true">→</span></a></h3>
          <p>${e(description)}</p>
        </div>`).join("")}</div>
      </section>`).join("")}
    </div>
  </div></article>`;
}

function renderExhibitionSources(ids) {
  return `<ul class="exhibition-source-list">${ids.map((id) => {
    const source = exhibitionSources[id];
    return `<li><a href="${e(source.url)}" target="_blank" rel="noopener noreferrer">${e(text(source.label))} <span aria-hidden="true">↗</span></a><span>${e(text(source.locator))}</span></li>`;
  }).join("")}</ul>`;
}

function exhibitionReading(copy) {
  const headings = ["see", "history", "form"];
  return headings.map((key) => `<section><h2>${e(copy[`${key}Heading`])}</h2><p>${e(copy[key])}</p></section>`).join("");
}

function renderExhibition() {
  const m = museumUi[state.lang];
  const copy = exhibitionCopy[state.lang];
  const work = getWork(exhibition.workId);
  return `<article class="page theme-work exhibition-page">
    <div class="page-shell museum-page-shell">
      <header class="exhibition-heading">
        <p class="eyebrow">${e(m.exhibition)}</p><h1 class="page-title exhibition-title">${e(copy.title)}</h1><p class="lede">${e(copy.deck)}</p>
      </header>
      <figure class="museum-artwork exhibition-main-image"><img src="${work.image}" width="1920" height="1541" alt="${e(copy.imageAlt)}" decoding="async"><figcaption>${artworkCaption(work)}</figcaption></figure>
      <nav class="museum-reading-actions exhibition-visit-actions" aria-label="${e(m.exhibition)}">
        <a class="solid-button" href="#/work/${work.id}">${e(m.viewWork)}</a>
        <a class="line-button" href="#/lab/${work.id}">${e(m.openLab)}</a>
      </nav>
    </div>
    <div class="reading-paper exhibition-reading"><div class="museum-reading-layout">
      <div class="museum-reading-body">
        ${["exhibition", "sequence"].map((key) => `<section><h2>${e(copy[`${key}Heading`])}</h2><p>${e(copy[key])}</p></section>`).join("")}
      </div>
      <aside class="exhibition-side">
        <h2>${e(m.sources)}</h2>
        ${renderExhibitionSources(exhibition.sourceIds)}
        <a class="line-button" href="#/timeline/${exhibition.eventId}">${e(m.historyEvent)}</a>
        <a class="line-button" href="#/timeline/${exhibition.nextEventId}">${e(m.salonEvent)}</a>
      </aside>
      <div class="museum-reading-actions">
        <a class="solid-button" href="#/work/${work.id}">${e(m.viewWork)}</a>
        <a class="line-button" href="#/lab/${work.id}">${e(m.openLab)}</a>
      </div>
    </div></div>
  </article>`;
}

function artworkDimensions(work) {
  if (!work.imageSize) return "";
  const { width, height } = work.imageSize;
  return `width="${width}" height="${height}"`;
}

function labWork(id) {
  return getWork(id) || getWork(exhibition.workId);
}

function compareWithWork(work) {
  const pair = [...labPairs, ...comparisonPairs].find(({ ids }) => ids.includes(work.id));
  const companion = pair?.ids.find((id) => id !== work.id);
  return comparisonHref(companion ? [work.id, companion] : [work.id]);
}

function renderMuseumLab(id) {
  const m = museumUi[state.lang];
  const t = currentUI();
  const labels = collectionUi[state.lang];
  const exhibit = exhibitionCopy[state.lang];
  const work = labWork(id);
  const isLiberty = work.id === exhibition.workId;
  const experiment = labExperiments[work.id];
  const guide = experiment?.paths;
  const prompt = experiment?.question || (work.provenance ? work.analysis : null);
  const question = isLiberty ? exhibit.question : (text(prompt) || labels.openQuestion);
  const observation = isLiberty ? exhibit.labObservation : text(experiment?.observation);
  const guideText = isLiberty ? exhibit.overlayDescription : text(experiment?.guide);
  const modes = [["colour", m.original], ["grayscale", m.grayscale]];
  const workOption = (item) => `<option value="${item.id}" ${work.id === item.id ? "selected" : ""}>${e(text(item.title))}</option>`;
  const choices = [...works].sort((a, b) => text(a.title).localeCompare(text(b.title), state.lang));
  const guided = Object.keys(labExperiments).map(getWork);
  const guidedIds = new Set(guided.map((item) => item.id));
  const asset = comparisonImages[work.id] || work.image;
  return `<article class="page theme-work museum-lab">
    <div class="page-shell museum-page-shell">
      <header class="exhibition-heading"><p class="eyebrow">${e(m.lab)}</p>
        <h1 class="page-title">${e(exhibit.labHeading)}</h1>
      </header>
      <form class="lab-work-picker" data-lab-work>
        <label>${e(labels.chooseWork)}
          <select name="work">
            <optgroup label="${e(labels.guided)}">${guided.map(workOption).join("")}</optgroup>
            <optgroup label="${e(labels.otherWorks)}">${choices.filter((item) => !guidedIds.has(item.id)).map(workOption).join("")}</optgroup>
          </select>
        </label>
        <button class="line-button" type="submit">${e(labels.showWork)}</button>
      </form>
      <div class="museum-lab-layout">
        <figure class="museum-artwork lab-figure">
          <div class="lab-image" data-lab-display="${state.labMode}">
            <img src="${e(asset)}" ${isLiberty ? 'width="1920" height="1541"' : artworkDimensions(work)} alt="${e(isLiberty ? exhibit.imageAlt : text(work.title))}" decoding="async">
            ${guide ? `<canvas aria-hidden="true" data-lab-guide ${state.labOverlay ? "" : "hidden"}></canvas>` : ""}
            <button class="zoom-button" type="button" data-enlarge="${work.id}" aria-label="${e(t.enlarge)}">＋</button>
          </div>
          <figcaption>${artworkCaption(work)}</figcaption>
        </figure>
        <div class="lab-station">
          <div class="lab-controls">
            <fieldset class="lab-mode">
              <legend>${e(m.imageMode)}</legend>
              <div>${modes.map(([mode, label]) => `<label><input type="radio" name="museum-lab-mode" value="${mode}" ${state.labMode === mode ? "checked" : ""}>${e(label)}</label>`).join("")}</div>
            </fieldset>
            <div class="lab-secondary-actions">
              ${guide ? `<button class="lab-guide-toggle filter-button" type="button" data-lab-toggle aria-pressed="${state.labOverlay}" aria-controls="museum-lab-guide-text">${e(m.overlay)}</button>` : ""}
              <a class="line-button" href="${compareWithWork(work)}">${e(studyUi[state.lang].compare)}</a>
            </div>
          </div>
          ${guide ? `<p id="museum-lab-guide-text" class="lab-guide-text" ${state.labOverlay ? "" : "hidden"}>${e(guideText)}</p>` : ""}
          <p class="lab-method">${e(guide ? m.digitalImage : labels.digitalOnly)}</p>
          <section class="reading-paper lab-question">
            <h2>${e(question)}</h2>
            ${observation ? `<details data-lab-observation ${state.labObservationOpen ? "open" : ""}>
              <summary>${e(m.showObservation)}</summary>
              <p>${e(observation)}</p>
            </details>` : ""}
          </section>
          <div class="lab-next">
            ${isLiberty ? `<a href="#/timeline/${exhibition.eventId}">${e(m.historyEvent)} <span aria-hidden="true">→</span></a>` : `<a href="#/work/${work.id}">${e(m.viewWork)} <span aria-hidden="true">→</span></a>`}
            <a href="${e(work.source)}" target="_blank" rel="noopener noreferrer">${e(isLiberty ? text(exhibitionSources["louvre-liberty"].label) : t.museumRecord)} <span aria-hidden="true">↗</span></a>
            <a href="#/work/${work.id}/observe">${e(m.advanced)} <span aria-hidden="true">→</span></a>
          </div>
        </div>
      </div>
    </div>
  </article>`;
}

function drawLabGuide(canvas, image, paths) {
  if (!image.naturalWidth) return;
  canvas.width = 1000;
  canvas.height = Math.round(1000 * image.naturalHeight / image.naturalWidth);
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.beginPath();
  for (const path of paths) {
    const [[startX, startY], ...points] = path;
    ctx.moveTo(startX * canvas.width, startY * canvas.height);
    for (const [x, y] of points) ctx.lineTo(x * canvas.width, y * canvas.height);
  }
  ctx.lineWidth = 10;
  ctx.strokeStyle = "#241506";
  ctx.stroke();
  ctx.lineWidth = 5;
  ctx.strokeStyle = "#ffe09a";
  ctx.stroke();
}

function bindMuseumLab() {
  const picker = main.querySelector("[data-lab-work]");
  if (!picker) return;
  picker.addEventListener("submit", (event) => {
    event.preventDefault();
    submitViewingRoute(`#/lab/${picker.elements.work.value}`, ".lab-work-picker button");
  });
  const frame = main.querySelector(".lab-image");
  main.querySelectorAll('input[name="museum-lab-mode"]').forEach((control) => control.addEventListener("change", () => {
    state.labMode = control.value;
    frame.dataset.labDisplay = control.value;
  }));
  const observation = main.querySelector("[data-lab-observation]");
  observation?.addEventListener("toggle", () => { state.labObservationOpen = observation.open; });
  const canvas = main.querySelector("[data-lab-guide]");
  if (!canvas) return;
  const image = frame.querySelector("img");
  const paths = labExperiments[state.labWorkId].paths;
  if (image.complete) drawLabGuide(canvas, image, paths);
  else image.addEventListener("load", () => drawLabGuide(canvas, image, paths), { once: true });
  const guideText = main.querySelector("#museum-lab-guide-text");
  const toggle = main.querySelector("[data-lab-toggle]");
  toggle.addEventListener("click", () => {
    state.labOverlay = !state.labOverlay;
    toggle.setAttribute("aria-pressed", String(state.labOverlay));
    canvas.hidden = !state.labOverlay;
    guideText.hidden = !state.labOverlay;
  });
}

function viewingExperimentCopy() {
  const copy = {
    zh: {
      title: "一次只验证一个观看问题", choose: "选择任务", operate: "操作画面", observe: "记录观察", conclusion: "对照结论",
      choosePrompt: "先选一个问题。滤镜只是工具，不是答案。", operatePrompt: "先看画面十秒：不要急着解释题材，只跟随任务寻找证据。",
      observed: "我已观察，继续", answerPrompt: "只回答这一问", answerPlaceholder: "写下画面中可指认的位置、颜色或方向……",
      conclude: "查看结论", reset: "重新选择任务", complete: "本轮观看完成。你的记录只保存在此浏览器。",
      selectionFeedback: { color: "已选择颜色任务；保留原始彩色画面。", values: "已选择明暗任务；画面已切换为灰度。", blur: "已选择轮廓任务；画面已切换为模糊视图。" },
      tasks: {
        color: { label: "颜色怎样组织注意力？", question: "你的视线最先被哪一组颜色吸引？它把你带向哪里？", conclusion: "德拉克洛瓦常用相邻与互补色建立路径；颜色不仅填充物体，也安排观看顺序。" },
        values: { label: "明暗还能否撑住构图？", question: "去掉色彩后，最亮与最暗的区域怎样连接主要人物？", conclusion: "去色让明暗骨架更清楚，也会暴露哪些关系主要依赖色相而非亮度。" },
        blur: { label: "轮廓消失后还剩什么？", question: "模糊细节后，你仍能辨认哪一条动作或方向？", conclusion: "当细节退后，姿态、对角线和色块仍能维持运动；这正是远观大型作品时首先起作用的层次。" },
      },
    },
    en: {
      title: "Test one viewing question at a time", choose: "Choose a task", operate: "Operate the image", observe: "Record an observation", conclusion: "Compare a conclusion",
      choosePrompt: "Choose one question first. The filter is a tool, not an answer.", operatePrompt: "Look for ten seconds. Do not interpret the subject yet; follow the task and locate evidence.",
      observed: "I have looked — continue", answerPrompt: "Answer only this question", answerPlaceholder: "Name a specific area, colour, or direction in the image…",
      conclude: "See the conclusion", reset: "Choose another task", complete: "This viewing round is complete. Your note remains only in this browser.",
      selectionFeedback: { color: "Colour task selected; the original colour view is retained.", values: "Value task selected; the image is now grayscale.", blur: "Contour task selected; the image is now blurred." },
      tasks: {
        color: { label: "How does colour direct attention?", question: "Which colour group catches your eye first, and where does it lead you?", conclusion: "Delacroix often uses neighbouring and complementary colours to build a path. Colour does not merely fill objects; it orders the act of looking." },
        values: { label: "Can value alone hold the composition?", question: "Without colour, how do the lightest and darkest areas connect the main figures?", conclusion: "Grayscale exposes the light-dark armature and also reveals which relations depend on hue rather than brightness." },
        blur: { label: "What remains when contours dissolve?", question: "With details blurred, which action or direction can you still recognise?", conclusion: "As detail recedes, poses, diagonals, and colour masses still carry movement—the layer that acts first when a large work is viewed from afar." },
      },
    },
    fr: {
      title: "Tester une seule question de regard à la fois", choose: "Choisir une tâche", operate: "Agir sur l’image", observe: "Noter une observation", conclusion: "Comparer une conclusion",
      choosePrompt: "Choisissez d’abord une question. Le filtre est un outil, non une réponse.", operatePrompt: "Regardez dix secondes. N’interprétez pas encore le sujet : suivez la tâche et repérez des indices.",
      observed: "J’ai observé — continuer", answerPrompt: "Répondez seulement à cette question", answerPlaceholder: "Nommez une zone, une couleur ou une direction précise…",
      conclude: "Voir la conclusion", reset: "Choisir une autre tâche", complete: "Cette séquence est terminée. Votre note reste uniquement dans ce navigateur.",
      selectionFeedback: { color: "Tâche de couleur choisie ; la vue originale en couleur est conservée.", values: "Tâche de valeurs choisie ; l’image est maintenant en niveaux de gris.", blur: "Tâche de contours choisie ; l’image est maintenant floutée." },
      tasks: {
        color: { label: "Comment la couleur dirige-t-elle l’attention ?", question: "Quel groupe de couleurs attire d’abord votre regard, et où vous conduit-il ?", conclusion: "Delacroix construit souvent un parcours par couleurs voisines et complémentaires. La couleur ne remplit pas seulement les objets : elle ordonne le regard." },
        values: { label: "Les valeurs suffisent-elles à tenir la composition ?", question: "Sans couleur, comment les zones les plus claires et les plus sombres relient-elles les figures principales ?", conclusion: "Le noir et blanc révèle l’armature des valeurs et montre aussi quelles relations dépendent de la teinte plutôt que de la luminosité." },
        blur: { label: "Que reste-t-il lorsque les contours se dissolvent ?", question: "Une fois les détails estompés, quelle action ou direction reconnaissez-vous encore ?", conclusion: "Quand le détail recule, poses, diagonales et masses colorées portent encore le mouvement : c’est le premier niveau actif devant une grande œuvre vue de loin." },
      },
    },
  };
  return copy[state.lang];
}

function periodButtons(selected, scope = "life") {
  return periods
    .map((period) => {
      const p = period[state.lang];
      return `<button class="period-button" type="button" data-period="${period.id}" data-scope="${scope}" aria-pressed="${period.id === selected}">
        <span>${e(period.years)}</span><span>${e(p.label)}</span>
      </button>`;
    })
    .join("");
}

function eventList(period) {
  return `<ol class="event-list">${period[state.lang].events
    .map(([date, description]) => `<li><time>${e(date)}</time><p>${e(description)}</p></li>`)
    .join("")}</ol>`;
}

function renderLife() {
  const intro = lifeIntro[state.lang];
  const selected = periods.find((p) => p.id === state.lifePeriod) || periods[4];
  const p = selected[state.lang];
  const chapter = biographyChapters[selected.id];
  const content = chapter[state.lang];
  const t = currentResearchUI();
  return `
    <article class="page theme-life">
      <div class="page-shell">
        <header class="page-intro">
          <div><p class="eyebrow">${e(t.beginnerGuide)}</p><h1 class="page-title">${e(exhibitionCopy[state.lang].studioBiographyTitle)}</h1><p class="lede">${e(t.biographyPurpose)}</p></div>
          <aside class="page-aside"><strong>${e(intro.asideTitle)}</strong>${e(intro.aside)}</aside>
        </header>
        <div class="life-layout">
          <nav class="period-nav" aria-label="${e(intro.eyebrow)}">${periodButtons(selected.id)}</nav>
          <section class="period-detail" id="life-period-${e(selected.id)}" aria-live="polite">
            <p class="period-kicker">${e(selected.years)} · ${e(p.label)}</p>
            <p class="section-label">${e(t.stageQuestion)}</p>
            <h2 class="chapter-question">${e(content.question)}</h2>
            <div class="chapter-story reading-paper">${content.story.map((paragraph) => `<p>${e(paragraph)}</p>`).join("")}</div>
            <div class="chapter-grid">
              <section class="chapter-section"><h3>${e(t.workingMethod)}</h3><p>${e(content.method)}</p></section>
              <section class="chapter-section"><h3>${e(t.peopleAndPlaces)}</h3><ul class="chapter-people">${content.people.map((person) => `<li>${e(person)}</li>`).join("")}</ul></section>
            </div>
            <aside class="chapter-remember"><strong>${e(t.remember)}</strong><p>${e(content.remember)}</p></aside>
            <section class="chapter-works"><h3>${e(t.anchorWorks)}</h3>${renderWorkLinks(chapter.workIds)}</section>
            <div class="chapter-next"><button class="line-button" type="button" data-open-timeline="${selected.id}">${e(t.openTimeline)}</button></div>
          </section>
        </div>
      </div>
    </article>`;
}

function renderWorks() {
  const m = museumUi[state.lang];
  const t = currentUI();
  const local = returningReaderCopy();
  const collection = collectionUi[state.lang];
  const categories = { ...t.categories, ...collection.categories };
  const localWorks = works.filter((work) => state.saved.has(work.id) || workHasNote(work.id));
  const bySubject = state.workFilter === "all"
    ? works
    : state.workFilter === "local"
      ? localWorks
      : works.filter((work) => work.category === state.workFilter);
  const filtered = state.mediumFilter === "all" ? bySubject : bySubject.filter((work) => workKind(work) === state.mediumFilter);
  const categoryButtons = ["all", ...Object.keys(categories)]
    .map((category) => `<button class="filter-button" type="button" data-filter="${category}" aria-pressed="${category === state.workFilter}">${e(category === "all" ? t.all : categories[category])}</button>`)
    .join("");
  return `
    <article class="page theme-work gallery-page">
      <div class="page-shell">
        <header class="room-intro">
          <h1 class="page-title">${e(m.gallery)}</h1><p class="lede">${e(collection.galleryIntro)}</p>
        </header>
        <div class="gallery-toolbar">
          <div class="filter-list" role="group" aria-label="${e(t.nav.works)}">
            ${categoryButtons}
            <button class="filter-button" type="button" data-filter="local" aria-pressed="${state.workFilter === "local"}">${e(local.filter)} <strong>${localWorks.length}</strong></button>
          </div>
          <div class="gallery-toolbar-meta">
            <span class="result-count" aria-live="polite">${filtered.length} ${e(t.result)}</span>
            <label class="gallery-medium"><span class="sr-only">${e(collection.medium)}</span>
              <select data-medium-filter>
                <option value="all">${e(collection.allMedia)}</option>
                ${Object.entries(collection.media).map(([id, label]) => `<option value="${id}" ${state.mediumFilter === id ? "selected" : ""}>${e(label)}</option>`).join("")}
              </select>
            </label>
            <a class="gallery-exhibition-link" href="#/exhibition/${exhibition.id}">
              <span>${e(exhibitionCopy[state.lang].title)}</span><span aria-hidden="true">→</span>
            </a>
          </div>
        </div>
        ${filtered.length ? `<div class="gallery-grid">
          ${filtered.map((work, index) => {
            const saved = state.saved.has(work.id);
            const noted = workHasNote(work.id);
            return `<article class="work-card">
              <button type="button" data-work="${work.id}">
                <h2>${e(text(work.title))}</h2>
                <div class="work-image-wrap"><img src="${work.image}" alt="" ${index < 2 ? "" : 'loading="lazy"'} /></div>
                <p>${e(localizedDate(work.date))} · ${e(text(work.medium))}</p>
                ${saved || noted ? `<span class="work-local-states" aria-label="${e(local.states)}">${saved ? `<span>${e(local.saved)}</span>` : ""}${noted ? `<span>${e(local.noted)}</span>` : ""}</span>` : ""}
              </button>
            </article>`;
          }).join("")}
        </div>` : `<div class="gallery-zero-state" role="status"><p>${e(state.workFilter === "local" && !localWorks.length ? local.empty : collection.noMatches)}</p><button class="line-button" type="button" data-reset-filters>${e(local.showAll)}</button></div>`}
      </div>
    </article>`;
}

function tabContent(work) {
  const t = currentUI();
  if (state.detailTab === "observe") {
    const x = viewingExperimentCopy();
    const task = state.observeTask ? x.tasks[state.observeTask] : null;
    const note = localStorage.getItem(`delacroix-note-${work.id}`) || "";
    const steps = ["choose", "operate", "observe", "conclusion"];
    const activeStep = Math.max(0, steps.indexOf(state.observeStep));
    return `<section class="analysis-panel"><div class="observe-lab">
      <div class="observe-stage" data-mode="${state.observeMode}"><img src="${work.image}" alt="${e(text(work.title))}" /></div>
      <div class="observe-controls"><p class="eyebrow">${e(t.observation)}</p><h2 class="section-title">${e(x.title)}</h2>
        <ol class="experiment-progress" aria-label="${e(x.title)}">${steps.map((step, index) => `<li aria-current="${index === activeStep ? "step" : "false"}" data-complete="${index < activeStep}">${index + 1}<span>${e(x[step])}</span></li>`).join("")}</ol>
        ${state.observeStep === "choose" ? `<div class="experiment-step"><p>${e(x.choosePrompt)}</p><div class="experiment-task-list">${Object.entries(x.tasks).map(([mode, item]) => `<button type="button" data-observe-task="${mode}"><span>${e(mode === "color" ? t.modeColor : mode === "values" ? t.modeValues : t.modeBlur)}</span><strong>${e(item.label)}</strong></button>`).join("")}</div></div>` : ""}
        ${state.observeStep === "operate" && task ? `<div class="experiment-step"><p class="experiment-question">${e(task.label)}</p><p>${e(x.operatePrompt)}</p><button class="line-button" type="button" data-observe-next="observe">${e(x.observed)}</button><p class="experiment-feedback" role="status">${e(x.selectionFeedback[state.observeTask])}</p></div>` : ""}
        ${state.observeStep === "observe" && task ? `<div class="experiment-step"><p class="section-label">${e(x.answerPrompt)}</p><p class="experiment-question">${e(task.question)}</p><label class="sr-only" for="research-note">${e(t.researchNote)}</label><textarea id="research-note" class="observation-note" placeholder="${e(x.answerPlaceholder)}">${e(note)}</textarea><button class="line-button" type="button" data-observe-next="conclusion">${e(x.conclude)}</button><p class="meta-line" id="note-status">${e(t.noteSaved)}</p></div>` : ""}
        ${state.observeStep === "conclusion" && task ? `<div class="experiment-step experiment-conclusion"><p class="section-label">${e(x.conclusion)}</p>${note ? `<blockquote>${e(note)}</blockquote>` : ""}<p>${e(task.conclusion)}</p><p class="experiment-feedback" role="status">${e(x.complete)}</p><button class="line-button" type="button" data-observe-reset>${e(x.reset)}</button></div>` : ""}
      </div>
    </div></section>`;
  }
  if (work.provenance) {
    if (state.detailTab === "analysis") {
      return `<section class="analysis-panel"><div class="analysis-body">
        <h2>${e(collectionUi[state.lang].lookingPrompt)}</h2><p>${e(text(work.analysis))}</p>
      </div></section>`;
    }
    return `<section class="analysis-panel"><div class="analysis-body">
      <h2>${e(t.evidence)}</h2>
      <ul class="work-source-links">
        <li><a href="${e(work.source)}" target="_blank" rel="noopener noreferrer">${e(t.museumRecord)} · ${e(work.accession)} <span aria-hidden="true">↗</span></a></li>
        <li><a href="${e(work.provenance.imageRecord || work.provenance.imageSource)}" target="_blank" rel="noopener noreferrer">${e(studyUi[state.lang].illustration)} <span aria-hidden="true">↗</span></a></li>
      </ul>
    </div></section>`;
  }
  const content = state.detailTab === "overview" ? text(work.analysis) : state.detailTab === "analysis" ? text(work.analysis) : text(work.context);
  const heading = t.tabs[state.detailTab];
  const evidenceItems = [
    `<a href="${work.source}" target="_blank" rel="noreferrer">${e(t.museumRecord)} ↗</a>`,
    `<a href="#/sources">${e(t.nav.sources)} →</a>`,
    `<span class="status-tag">${e(state.detailTab === "context" ? t.modern : t.original)}</span>`,
  ];
  return `<section class="analysis-panel">
    <div class="analysis-body"><h2>${e(heading)}</h2><p>${e(content)}</p></div>
    <aside class="evidence-stack"><h3>${e(t.evidence)}</h3>${evidenceItems.join("")}</aside>
  </section>`;
}

function renderWork(id) {
  const t = currentUI();
  const m = museumUi[state.lang];
  const work = works.find((item) => item.id === id) || works[0];
  const saved = state.saved.has(work.id);
  const copy = work.id === exhibition.workId ? exhibitionCopy[state.lang] : null;
  const pair = [...labPairs, ...comparisonPairs].find(({ ids }) => ids.includes(work.id));
  const category = t.categories[work.category] || collectionUi[state.lang].categories[work.category];
  return `<article class="page theme-work">
    <div class="page-shell museum-page-shell">
      <button class="line-button work-back" type="button" data-route="works">${e(m.backGallery)}</button>
      <div class="work-detail-header">
        <figure class="work-hero-image"><img src="${work.image}" alt="${e(copy?.imageAlt || text(work.title))}" ${copy ? 'width="1920" height="1541"' : artworkDimensions(work)} /><button class="zoom-button" type="button" data-enlarge="${work.id}" aria-label="${e(t.enlarge)}">＋</button></figure>
        <div class="work-detail-copy"><p class="eyebrow">${e(category)}</p><h1>${e(text(work.title))}</h1>
          <dl class="object-data"><div><dt>${e(t.date)}</dt><dd>${e(localizedDate(work.date))}</dd></div><div><dt>${e(t.medium)}</dt><dd>${e(text(work.medium))}</dd></div>${work.dimensions ? `<div><dt>${e(t.dimensions)}</dt><dd>${e(localizedDimensions(work.dimensions))}</dd></div>` : ""}<div><dt>${e(t.collection)}</dt><dd>${e(text(work.collection))}</dd></div>${work.accession ? `<div><dt>${e(m.accession)}</dt><dd>${e(work.accession)}</dd></div>` : ""}<div><dt>${e(t.rights)}</dt><dd>${e(work.provenance?.rights === "CC0" ? "CC0" : t.publicDomain)}</dd></div></dl>
          <button class="save-button" type="button" data-save="${work.id}" aria-pressed="${saved}">${e(saved ? t.saved : t.save)}</button>
          <a class="line-button work-to-lab" href="#/lab/${work.id}">${e(m.openLab)}</a>
          ${pair ? `<a class="line-button work-to-lab" href="${compareWithWork(work)}">${e(studyUi[state.lang].compare)}</a>` : ""}
        </div>
      </div>
      ${copy ? `<div class="reading-paper work-reading">
        <div class="museum-reading-body">${exhibitionReading(copy)}</div>
        <aside class="exhibition-side"><h2>${e(m.sources)}</h2>${renderExhibitionSources(exhibition.sourceIds)}
          <a class="line-button" href="#/exhibition/${exhibition.id}">${e(m.openExhibition)}</a>
          <a class="line-button" href="#/timeline/${exhibition.eventId}">${e(m.historyEvent)}</a>
        </aside>
      </div>` : `<div class="reading-paper work-reading"><div class="museum-reading-body"><p class="summary">${e(text(work.summary))}</p></div><aside class="exhibition-side"><a href="${e(work.source)}" target="_blank" rel="noopener noreferrer">${e(t.museumRecord)} <span aria-hidden="true">↗</span></a></aside></div>`}
      ${copy ? `<details class="work-original-reading" ${state.workReadingOpen ? "open" : ""}><summary>${e(m.advanced)}</summary>` : ""}
      <div class="detail-tabs" role="tablist">${Object.entries(t.tabs).filter(([key]) => !work.provenance || key !== "overview").map(([key, label]) => `<button class="tab-button" type="button" role="tab" data-tab="${key}" aria-selected="${state.detailTab === key}">${e(work.provenance && key === "context" ? t.evidence : label)}</button>`).join("")}</div>
      ${tabContent(work)}
      ${copy ? "</details>" : ""}
    </div>
  </article>`;
}

function curatedEvent(id) {
  const record = exhibitionEvents[id];
  if (!record) return null;
  const copy = exhibitionCopy[state.lang];
  const title = copy[`${record.copyKey}Title`];
  if (!title) return null;
  return {
    title,
    dates: copy[`${record.copyKey}Dates`],
    sources: record.sources,
  };
}

function renderCuratedChronology(record, headingTag) {
  const m = museumUi[state.lang];
  return `<section class="event-section curated-event-chronology">
    <${headingTag}>${e(m.chronology)}</${headingTag}>
    <ol role="list">${record.dates.map(({ date, detail }, index) => `<li>
      <strong>${e(date)}</strong><p>${e(detail)}</p>
      ${renderExhibitionSources([record.sources[index]])}
    </li>`).join("")}</ol>
  </section>`;
}

function renderEventPanel(event, includePermalink = true, sectionHeadingTag = "h2") {
  const t = currentResearchUI();
  const curated = curatedEvent(event.id);
  const chronology = curated ? renderCuratedChronology(curated, sectionHeadingTag) : "";
  const { before, why } = event.reading;
  return `<div class="event-panel" id="panel-${event.id}">
    ${includePermalink ? "" : chronology}
    <div class="event-context-grid event-section">
      <section class="event-section" data-event-reading="before"><${sectionHeadingTag}>${e(t.beforeYouRead)}</${sectionHeadingTag}><p>${e(before)}</p></section>
      <section class="event-section event-importance" data-event-reading="why"><${sectionHeadingTag}>${e(t.whyItMatters)}</${sectionHeadingTag}><p>${e(why)}</p></section>
    </div>
    ${includePermalink ? chronology : ""}
    ${renderTerms(event.terms, sectionHeadingTag)}
    ${event.workIds?.length ? `<section class="event-section"><${sectionHeadingTag}>${e(t.relatedWork)}</${sectionHeadingTag}>${renderWorkLinks(event.workIds)}</section>` : ""}
    <section class="event-section" id="event-evidence-${event.id}"><${sectionHeadingTag}>${e(t.evidence)}</${sectionHeadingTag}>${renderEvidence(event.refs)}</section>
    ${includePermalink ? `<a class="event-permalink" href="#/timeline/${event.id}">${e(t.openEntry)} →</a>` : ""}
  </div>`;
}

function renderTimelineEvent(event) {
  const t = currentResearchUI();
  const expanded = state.expandedEvent === event.id;
  return `<article class="timeline-event" data-expanded="${expanded}">
    <h3 class="timeline-event-heading"><button class="event-toggle" type="button" data-event="${event.id}" aria-expanded="${expanded}" aria-controls="panel-${event.id}">
        <time>${e(event.date)}</time>
        <span class="event-summary"><strong>${e(event.description)}</strong></span>
        <span class="event-expand">${e(expanded ? t.collapse : t.expand)} ${expanded ? "−" : "+"}</span>
      </button></h3>
    ${expanded ? renderEventPanel(event, true, "h4") : `<div id="panel-${event.id}" hidden></div>`}
  </article>`;
}

function renderTimeline(routeId) {
  const directDetail = routeId ? getTimelineEvent(routeId) : null;
  const selectedId = directDetail?.periodId || state.timelinePeriod;
  const selected = periods.find((p) => p.id === selectedId) || periods[4];
  const p = selected[state.lang];
  const t = currentResearchUI();
  if (directDetail) {
    const event = getEventRecord(directDetail);
    const curated = curatedEvent(event.id);
    return `<article class="page theme-life"><div class="page-shell timeline-direct-shell">
      <nav class="timeline-breadcrumb" aria-label="${e(currentUI().nav.timeline)}"><a href="#/timeline">← ${e(t.backTimeline)}</a><span>${e(selected.years)} · ${e(p.label)}</span></nav>
      <header class="timeline-direct-header">
        <p class="eyebrow">${e(t.eventDossier)}</p>
        <p class="timeline-direct-date">${e(event.date)}</p>
        <h1 class="page-title">${e(curated?.title || event.description)}</h1>
        ${curated ? `<p class="lede">${e(event.description)}</p>` : ""}
        <button type="button" class="event-evidence-jump" data-event-evidence="${event.id}">${e(t.evidence)} <span aria-hidden="true">↓</span></button>
      </header>
      <section class="timeline-events timeline-events--direct" aria-label="${e(t.eventDossier)}">
        <article class="timeline-event" data-expanded="true">${renderEventPanel(event, false)}</article>
      </section>
    </div></article>`;
  }
  const title = currentUI().nav.timeline;
  const events = eventRecordsForPeriod(selected.id);
  return `<article class="page theme-life timeline-page"><div class="page-shell">
    <header class="room-intro"><h1 class="page-title">${e(title)}</h1><p class="lede">${e(t.timelinePurpose)}</p></header>
    <nav class="timeline-rail" aria-label="${e(title)}">${periodButtons(selected.id, "timeline")}</nav>
    <div class="timeline-intro">
      <h2 class="section-title">${e(p.label)}</h2>
      <p class="period-summary">${e(p.summary)}</p>
    </div>
    <section class="timeline-events" aria-live="polite">${events.map((event) => renderTimelineEvent(event)).join("")}</section>
  </div></article>`;
}

function renderJournal(routeId) {
  const selected = journalReadings.find(({ id }) => id === routeId) || journalReadings.find((p) => p.id === state.journalPeriod) || journalReadings[3];
  const t = currentResearchUI();
  const { studioJournalTitle: title, studioDescriptions } = exhibitionCopy[state.lang];
  return `<article class="page theme-life"><div class="page-shell">
    <header class="page-intro"><div><p class="eyebrow">${e(t.beginnerGuide)}</p><h1 class="page-title">${e(title)}</h1><p class="lede">${e(studioDescriptions[2])}</p></div><aside class="page-aside"><strong>1822—1863</strong></aside></header>
    <div class="study-links journal-study-links">${studyRoutes.map((route) => `<a href="#/${route}">${e(studyUi[state.lang][route])} <span aria-hidden="true">→</span></a>`).join("")}</div>
    <div class="journal-layout"><nav class="side-index" aria-label="${e(currentUI().nav.journal)}">${journalReadings.map((item) => `<button type="button" data-journal="${item.id}" aria-pressed="${item.id === selected.id}"><span>${e(item.date)}</span><strong>${e(text(item.title))}</strong></button>`).join("")}</nav>
    <section class="journal-reading" id="journal-group-${e(selected.id)}"><p class="entry-date">${e(selected.date)}</p><h2>${e(text(selected.title))}</h2><p class="journal-intro">${e(text(selected.intro))}</p>
      <div class="journal-reading-list">${selected.entries.map((entry, index) => `<article class="journal-entry-card" id="journal-entry-${e(selected.id)}-${index}">
        <p class="journal-date">${e(localizedJournalDate(entry.date))}</p><h3>${e(text(entry.heading))}</h3>
        <figure class="journal-source-text reading-paper"><figcaption>${e(state.lang === "fr" ? t.sourceText : t.translatedExcerpt)} · ${e(localizedJournalDate(entry.date))}</figcaption><blockquote lang="${state.lang === "zh" ? "zh-Hans" : state.lang}">${e(state.lang === "fr" ? entry.sourceExcerpt : text(entry.translation))}</blockquote>${state.lang === "fr" ? `<div class="journal-translation"><h4>${e(t.translation)}</h4><p>${e(text(entry.translation))}</p></div>` : ""}</figure>
        <div class="journal-entry-grid"><section><h4>${e(t.entryContext)}</h4><p>${e(text(entry.reading))}</p></section><section><h4>${e(t.editorReading)}</h4><p>${e(text(entry.meaning))}</p></section></div>
        <div class="journal-evidence"><h4>${e(t.editionAndPage)}</h4>${renderEvidence([entry.locator])}</div>
      </article>`).join("")}</div>
    </section></div>
  </div></article>`;
}

function sourceUsage(sourceId) {
  const refIds = Object.entries(evidenceRefs).filter(([, ref]) => ref.sourceId === sourceId).map(([id]) => id);
  const eventIds = timelineEventDetails.filter((event) => event.refs.some((ref) => refIds.includes(ref))).map((event) => event.id);
  const journalIds = journalReadings.filter((group) => group.refs.some((ref) => refIds.includes(ref)) || group.entries.some((entry) => refIds.includes(entry.locator))).map((group) => group.id);
  const biographyIds = Object.entries(biographyChapters).filter(([, chapter]) => chapter.refs.some((ref) => refIds.includes(ref))).map(([id]) => id);
  return { eventIds, journalIds, biographyIds };
}

function usageLinks(sourceId) {
  const t = currentResearchUI();
  const usage = sourceUsage(sourceId);
  const eventLinks = usage.eventIds.map((id) => {
    const event = getEventRecord(getTimelineEvent(id));
    return `<a href="#/timeline/${id}">${e(event.date)} · ${e(event.description)}</a>`;
  });
  const journalLinks = usage.journalIds.map((id) => {
    const reading = journalReadings.find((item) => item.id === id);
    return `<a href="#/journal" data-source-journal="${id}">${e(reading.date)} · ${e(text(reading.title))}</a>`;
  });
  const biographyLinks = usage.biographyIds.map((id) => {
    const period = periods.find((item) => item.id === id);
    return `<a href="#/life" data-source-life="${id}">${e(period.years)} · ${e(period[state.lang].label)}</a>`;
  });
  if (![...eventLinks, ...journalLinks, ...biographyLinks].length) return `<p>${e(t.noLinkedClaims)}</p>`;
  return `<div class="source-usage">
    ${eventLinks.length ? `<section><h4>${e(t.timelineUses)}</h4>${eventLinks.join("")}</section>` : ""}
    ${journalLinks.length ? `<section><h4>${e(t.journalUses)}</h4>${journalLinks.join("")}</section>` : ""}
    ${biographyLinks.length ? `<section><h4>${e(t.biographyUses)}</h4>${biographyLinks.join("")}</section>` : ""}
  </div>`;
}

function renderSources(routeId) {
  const intro = sourceIntro[state.lang];
  const t = currentResearchUI();
  const openId = sourceLibrary.some((source) => source.id === routeId) ? routeId : null;
  return `<article class="page theme-life"><div class="page-shell">
    <header class="page-intro"><div><p class="eyebrow">${e(intro.eyebrow)}</p><h1 class="page-title">${e(t.sourceLibrary)}</h1><p class="lede">${e(t.sourceLibraryIntro)}</p></div><aside class="page-aside"><strong>${sourceLibrary.length}</strong>${e(currentUI().contentUpdated)}</aside></header>
    <div class="source-records">${sourceLibrary.map((source, index) => {
      const shouldOpen = openId === source.id;
      const access = sourceAccess[source.id];
      return `<details class="source-record" id="source-${source.id}" ${shouldOpen ? "open" : ""}>
        <summary><span class="source-number">${String(index + 1).padStart(2, "0")}</span><span><strong>${e(text(source.name))}</strong><small>${e(text(source.type))} · ${e(source.coverage)}</small></span><span class="source-open">＋</span></summary>
        <div class="source-record-body" data-has-image="${Boolean(source.image)}">
          ${shouldOpen ? `<h2 class="sr-only source-record-title" id="source-title-${source.id}">${e(text(source.name))}</h2>` : ""}
          ${source.image ? `<figure><img src="${source.image}" alt="${e(t.sourceImage)}：${e(text(source.name))}" loading="lazy" /><figcaption>${e(text(source.edition))}</figcaption></figure>` : ""}
          <div class="source-record-copy"><p class="source-summary">${e(text(source.summary))}</p>
            <dl class="source-metadata">
              <div><dt>${e(t.materialType)}</dt><dd>${e(text(source.type))}</dd></div>
              <div><dt>${e(t.documentLanguage)}</dt><dd>${e(text(source.language))}</dd></div>
              <div><dt>${e(t.coverage)}</dt><dd>${e(source.coverage)}</dd></div>
              <div><dt>${e(t.edition)}</dt><dd>${e(text(source.edition))}</dd></div>
              <div><dt>${e(t.bibliography)}</dt><dd>${e(text(access?.bibliography) || text(source.edition))}</dd></div>
              <div><dt>${e(t.identifiers)}</dt><dd>${access?.identifiers?.length ? access.identifiers.map(e).join(" · ") : "—"}</dd></div>
              <div><dt>${e(t.accessStatus)}</dt><dd>${e(text(access?.access) || "—")}</dd></div>
            </dl>
            ${access?.links?.length ? `<section class="source-access"><h3>${e(t.accessLinks)}</h3>${access.links.map((link) => `<a href="${e(link.url)}" target="_blank" rel="noreferrer">${e(text(link.label))} ↗</a>`).join("")}</section>` : ""}
            <section class="source-method"><h3>${e(t.howUsed)}</h3><p>${e(text(source.howUsed))}</p></section>
            <section class="source-links"><h3>${e(t.usedBy)}</h3>${usageLinks(source.id)}</section>
          </div>
        </div>
      </details>`;
    }).join("")}</div>
  </div></article>`;
}

function render({ control = null } = {}) {
  const previousScrollY = window.scrollY;
  const controlY = control ? main.querySelector(control)?.getBoundingClientRect().top : null;
  const route = parseRoute();
  const nextRouteKey = route.panel ? `${route.page}/${route.id || ""}/${route.panel}` : `${route.page}/${route.id || ""}`;
  const previousRouteKey = state.routeKey;
  const routeChanged = previousRouteKey !== null && previousRouteKey !== nextRouteKey;
  const routeOpened = previousRouteKey === null || routeChanged;
  if (route.page === "work" && routeOpened) {
    const work = getWork(route.id);
    state.detailTab = route.panel === "observe" ? "observe" : work?.provenance ? "analysis" : "overview";
    state.workReadingOpen = route.panel === "observe";
    state.observeTask = null;
    state.observeMode = "color";
    state.observeStep = "choose";
  } else if (route.page === "work") state.workReadingOpen = main.querySelector(".work-original-reading")?.open ?? false;
  if (route.page === "timeline" && route.id && routeOpened) {
    const event = getTimelineEvent(route.id);
    if (event) {
      state.timelinePeriod = event.periodId;
      state.expandedEvent = event.id;
      localStorage.setItem("delacroix-timeline-period", state.timelinePeriod);
    }
  }
  if (route.page === "lab") {
    const work = labWork(route.id);
    if (state.labWorkId !== work.id) {
      state.labOverlay = false;
      state.labObservationOpen = false;
    }
    state.labWorkId = work.id;
  }
  state.route = route.page;
  state.routeKey = nextRouteKey;
  setTheme(route.page);
  renderChrome();
  if (route.page === "home") main.innerHTML = renderHome();
  else if (route.page === "studio") main.innerHTML = renderStudio();
  else if (route.page === "exhibition") main.innerHTML = renderExhibition();
  else if (route.page === "lab") main.innerHTML = renderMuseumLab(route.id);
  else if (route.page === "compare") main.innerHTML = renderComparison(studyView(), route.id, route.panel, state.comparisonMode);
  else if (route.page === "writing") main.innerHTML = renderWriting(studyView());
  else if (route.page === "notebooks") main.innerHTML = renderNotebooks(studyView());
  else if (route.page === "life") main.innerHTML = renderLife();
  else if (route.page === "works") main.innerHTML = renderWorks();
  else if (route.page === "timeline") main.innerHTML = renderTimeline(route.id);
  else if (route.page === "journal") main.innerHTML = renderJournal(route.id);
  else if (route.page === "sources") main.innerHTML = renderSources(route.id);
  else main.innerHTML = renderWork(route.id);
  if ([...studioRoutes, ...studyRoutes].includes(route.page)) main.insertAdjacentHTML("afterbegin", renderStudioNav(route.page));
  const pendingSearchTarget = state.pendingSearchTarget;
  state.pendingSearchTarget = null;
  bindPageEvents();
  bindMuseumLab();
  bindComparison();
  applyWidowProtection();
  const pageHeading = main.querySelector("h1");
  if (pageHeading) {
    pageHeading.tabIndex = -1;
    const archiveName = museumUi[state.lang].museumName;
    document.title = `${pageHeading.textContent.replace(/\s+/g, " ").trim()} | ${archiveName}`;
  }
  const targetScrollY = routeChanged && !control ? 0 : previousScrollY;
  window.scrollTo({ top: targetScrollY, behavior: "instant" });
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      if (routeChanged && !control) pageHeading?.focus({ preventScroll: true });
      if (routeOpened) analytics.track("archive_route_opened", { contentId: nextRouteKey, interactionSource: routeChanged ? "route_change" : "initial_load" });
      if (pendingSearchTarget) {
        const target = document.querySelector(`#${CSS.escape(pendingSearchTarget)}`);
        if (target) {
          target.tabIndex = -1;
          target.focus({ preventScroll: true });
          target.scrollIntoView({ block: "start", behavior: "auto" });
        }
      } else if (routeOpened && route.page === "journal" && route.id && /^\d+$/.test(route.panel || "")) {
        const entry = main.querySelector(`#journal-entry-${CSS.escape(route.id)}-${CSS.escape(route.panel)}`);
        if (entry) {
          entry.tabIndex = -1;
          entry.focus({ preventScroll: true });
          entry.scrollIntoView({ block: "start", behavior: "instant" });
        }
      } else if (routeOpened && route.page === "sources" && route.id) {
        const record = main.querySelector(`#source-${CSS.escape(route.id)}`);
        record?.querySelector("summary")?.focus({ preventScroll: true });
        record?.scrollIntoView({ block: "start", behavior: "instant" });
      } else if (routeOpened && route.page === "work" && route.panel === "observe") {
        const summary = main.querySelector(".work-original-reading > summary, .observe-lab h2");
        if (summary?.tagName === "H2") summary.tabIndex = -1;
        summary?.focus({ preventScroll: true });
        summary?.scrollIntoView({ block: "center", behavior: "instant" });
      } else if (control && Number.isFinite(controlY)) {
        const nextControl = main.querySelector(control);
        if (nextControl) {
          nextControl.focus({ preventScroll: true });
          window.scrollBy({ top: nextControl.getBoundingClientRect().top - controlY, behavior: "instant" });
        }
      } else {
        window.scrollTo({ top: targetScrollY, behavior: "instant" });
      }
    });
  });
}

function bindPageEvents() {
  main.querySelectorAll("[data-route]").forEach((button) => button.addEventListener("click", () => routeTo(button.dataset.route)));
  document.querySelectorAll("[data-period]").forEach((button) => button.addEventListener("click", () => {
    const key = button.dataset.scope === "timeline" ? "timelinePeriod" : "lifePeriod";
    state[key] = button.dataset.period;
    localStorage.setItem(button.dataset.scope === "timeline" ? "delacroix-timeline-period" : "delacroix-life-period", button.dataset.period);
    render({ control: `[data-period="${CSS.escape(button.dataset.period)}"]` });
  }));
  document.querySelectorAll("[data-open-timeline]").forEach((button) => button.addEventListener("click", () => {
    state.timelinePeriod = button.dataset.openTimeline;
    localStorage.setItem("delacroix-timeline-period", state.timelinePeriod);
    routeTo("timeline");
  }));
  document.querySelectorAll("[data-event]").forEach((button) => button.addEventListener("click", () => {
    state.expandedEvent = state.expandedEvent === button.dataset.event ? null : button.dataset.event;
    analytics.track("timeline_event_toggled", { contentId: button.dataset.event, interactionSource: "timeline" });
    render({ control: `[data-event="${CSS.escape(button.dataset.event)}"]` });
  }));
  main.querySelector("[data-event-evidence]")?.addEventListener("click", ({ currentTarget }) => {
    const evidence = document.getElementById(`event-evidence-${currentTarget.dataset.eventEvidence}`);
    evidence.tabIndex = -1;
    evidence.focus({ preventScroll: true });
    evidence.scrollIntoView({ block: "start", behavior: "auto" });
  });
  document.querySelectorAll("[data-filter]").forEach((button) => button.addEventListener("click", () => {
    state.workFilter = button.dataset.filter;
    render({ control: `[data-filter="${CSS.escape(button.dataset.filter)}"]` });
  }));
  main.querySelector("[data-medium-filter]")?.addEventListener("change", ({ currentTarget }) => {
    state.mediumFilter = currentTarget.value;
    render({ control: "[data-medium-filter]" });
  });
  main.querySelector("[data-reset-filters]")?.addEventListener("click", () => {
    state.workFilter = "all";
    state.mediumFilter = "all";
    render({ control: '[data-filter="all"]' });
  });
  document.querySelectorAll("[data-work]").forEach((button) => button.addEventListener("click", () => routeTo("work", button.dataset.work)));
  document.querySelectorAll("[data-tab]").forEach((button) => button.addEventListener("click", () => {
    state.detailTab = button.dataset.tab;
    render({ control: `[data-tab="${CSS.escape(button.dataset.tab)}"]` });
  }));
  document.querySelectorAll("[data-journal]").forEach((button) => button.addEventListener("click", () => {
    state.journalPeriod = button.dataset.journal;
    localStorage.setItem("delacroix-journal-period", state.journalPeriod);
    if (parseRoute().id) history.pushState(null, "", "#/journal");
    render({ control: `[data-journal="${CSS.escape(button.dataset.journal)}"]` });
  }));
  document.querySelectorAll("[data-source-journal]").forEach((link) => link.addEventListener("click", () => {
    state.journalPeriod = link.dataset.sourceJournal;
    localStorage.setItem("delacroix-journal-period", state.journalPeriod);
  }));
  document.querySelectorAll("[data-source-life]").forEach((link) => link.addEventListener("click", () => {
    state.lifePeriod = link.dataset.sourceLife;
    localStorage.setItem("delacroix-life-period", state.lifePeriod);
  }));
  document.querySelectorAll("[data-save]").forEach((button) => button.addEventListener("click", () => {
    const id = button.dataset.save;
    state.saved.has(id) ? state.saved.delete(id) : state.saved.add(id);
    localStorage.setItem("delacroix-saved", JSON.stringify([...state.saved]));
    render({ control: `[data-save="${CSS.escape(id)}"]` });
  }));
  document.querySelectorAll("[data-observe-task]").forEach((button) => button.addEventListener("click", () => {
    state.observeTask = button.dataset.observeTask;
    state.observeMode = state.observeTask;
    state.observeStep = "operate";
    render();
  }));
  document.querySelectorAll("[data-observe-next]").forEach((button) => button.addEventListener("click", () => {
    state.observeStep = button.dataset.observeNext;
    if (state.observeStep === "conclusion") analytics.track("viewing_task_completed", { contentId: parseRoute().id, interactionSource: state.observeTask || "unknown" });
    render();
  }));
  document.querySelectorAll("[data-observe-reset]").forEach((button) => button.addEventListener("click", () => {
    state.observeTask = null;
    state.observeMode = "color";
    state.observeStep = "choose";
    render();
  }));
  const note = document.querySelector("#research-note");
  if (note) {
    const id = (getWork(parseRoute().id) || works[0]).id;
    note.addEventListener("input", () => localStorage.setItem(`delacroix-note-${id}`, note.value));
  }
  document.querySelectorAll("[data-enlarge]").forEach((button) => button.addEventListener("click", () => {
    const work = works.find((item) => item.id === button.dataset.enlarge);
    const title = text(work.title);
    showImageDialog(button, {
      title,
      src: (button.closest(".comparison-figure, .lab-figure") && comparisonImages[work.id]) || work.image,
      alt: work.id === exhibition.workId ? exhibitionCopy[state.lang].imageAlt : title,
      caption: `${title} · ${localizedDate(work.date)} · ${text(work.collection)}`,
    });
  }));
  main.querySelector("[data-manuscript-enlarge]")?.addEventListener("click", (event) => {
    const button = event.currentTarget;
    const img = button.closest("figure").querySelector("img");
    const labels = studyUi[state.lang];
    showImageDialog(button, { title: labels.chantilly, src: img.src, alt: img.alt, caption: labels.chantillySource });
  });
  main.querySelectorAll("img").forEach((img) => img.addEventListener("error", () => {
    img.alt = currentUI().imageLoadError;
    img.closest("figure, .work-image-wrap")?.classList.add("image-failed");
  }, { once: true }));
}

function studyView() {
  return { e, text, localizedDate, lang: state.lang, museum: museumUi[state.lang], design: designCopy[state.lang], collection: collectionUi[state.lang] };
}

function bindComparison() {
  const form = main.querySelector("[data-comparison-pair]");
  if (!form) return;
  const left = form.elements.left;
  const right = form.elements.right;
  const updateChoices = () => {
    for (const option of left.options) option.disabled = option.value === right.value;
    for (const option of right.options) option.disabled = option.value === left.value;
  };
  form.addEventListener("change", updateChoices);
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (left.value !== right.value) submitViewingRoute(comparisonHref([left.value, right.value]), ".comparison-form button");
  });
  main.querySelectorAll(".comparison-frame").forEach((frame) => {
    const image = frame.querySelector("img");
    const fallback = frame.querySelector(".comparison-fallback");
    const retry = fallback.querySelector("button");
    const reveal = (loaded) => {
      image.hidden = !loaded;
      if (loaded && document.activeElement === retry) {
        frame.closest("figure").querySelector(".study-image-button").focus({ preventScroll: true });
      }
      fallback.hidden = loaded;
    };
    image.addEventListener("load", () => reveal(true));
    image.addEventListener("error", () => reveal(false));
    retry.addEventListener("click", () => {
      const src = image.getAttribute("src");
      image.removeAttribute("src");
      image.setAttribute("src", src);
    });
    if (image.complete && !image.naturalWidth) reveal(false);
  });
  const pair = main.querySelector("[data-comparison-display]");
  main.querySelectorAll('input[name="compare-image-mode"]').forEach((input) => input.addEventListener("change", () => {
    state.comparisonMode = input.value;
    pair.dataset.comparisonDisplay = state.comparisonMode;
  }));
}

async function loadDialogImage() {
  const request = ++imageDialogRequest;
  const copy = designCopy[state.lang];
  imageDialogStatus.hidden = false;
  imageDialogStatus.textContent = copy.imageLoading;
  imageDialogRetry.hidden = true;
  dialogImage.hidden = true;
  dialogImage.src = imageDialogSource;
  try {
    await dialogImage.decode();
    if (request !== imageDialogRequest || !imageDialog.open) return;
    dialogImage.hidden = false;
    imageDialogStatus.hidden = true;
  } catch {
    if (request !== imageDialogRequest || !imageDialog.open) return;
    imageDialogStatus.textContent = currentUI().imageLoadError;
    imageDialogRetry.textContent = copy.retryImage;
    imageDialogRetry.hidden = false;
  }
}

function showImageDialog(button, { title, src, alt, caption }) {
  document.querySelector("#image-dialog-title").textContent = title;
  dialogImage.alt = alt;
  imageDialogSource = src;
  imageDialog.dataset.imageMode = button.closest("[data-comparison-display]")?.dataset.comparisonDisplay
    || button.closest("[data-lab-display]")?.dataset.labDisplay || "colour";
  document.querySelector("#image-dialog-caption").textContent = caption;
  imageDialogOpener = button;
  imageDialog.showModal();
  loadDialogImage();
}

imageDialogRetry.addEventListener("click", () => {
  imageDialog.querySelector(".icon-button").focus();
  dialogImage.removeAttribute("src");
  loadDialogImage();
});

imageDialog.addEventListener("close", () => {
  imageDialogRequest++;
  dialogImage.removeAttribute("src");
  if (imageDialogOpener?.isConnected) imageDialogOpener.focus({ preventScroll: true });
  imageDialogOpener = null;
});

function searchTypeCopy() {
  return {
    zh: { biography: "生平阶段", timeline: "时间线事件", journalGroup: "日志时期", journalEntry: "日志条目", source: "资料记录", work: "作品" },
    en: { biography: "Biography period", timeline: "Timeline event", journalGroup: "Journal period", journalEntry: "Journal entry", source: "Source record", work: "Work" },
    fr: { biography: "Période biographique", timeline: "Événement chronologique", journalGroup: "Période du Journal", journalEntry: "Entrée du Journal", source: "Notice de source", work: "Œuvre" },
  }[state.lang];
}

function searchIndex() {
  const t = currentUI();
  const types = searchTypeCopy();
  const labels = studyUi[state.lang];
  const copy = studyCopy[state.lang];
  const rooms = museumUi[state.lang];
  return [
    { route: "compare", title: labels.compare, context: collectionUi[state.lang].compareIntro, type: rooms.lab },
    { route: "writing", title: labels.writing, context: labels.pierret + " · " + labels.sand, keywords: copy.writingIntro, type: rooms.studio },
    { route: "notebooks", title: labels.notebooks, context: labels.chantilly + " · " + labels.tanger, keywords: copy.notebooksIntro, type: rooms.studio },
    ...periods.map((period) => {
      const chapter = biographyChapters[period.id][state.lang];
      const periodText = period[state.lang];
      return {
        route: "life",
        title: `${period.years} · ${periodText.label}`,
        context: chapter.question,
        keywords: `${periodText.title} ${periodText.summary} ${chapter.story.join(" ")} ${chapter.method} ${chapter.people.join(" ")} ${chapter.remember}`,
        type: types.biography,
        lifePeriod: period.id,
        targetId: `life-period-${period.id}`,
      };
    }),
    ...timelineEventDetails.map((detail) => {
      const event = getEventRecord(detail);
      return {
        route: "timeline",
        id: event.id,
        title: `${event.date} · ${event.description}`,
        context: `${event.period.years} · ${event.period[state.lang].label}`,
        keywords: `${event.reading.before} ${event.reading.why}`,
        type: types.timeline,
      };
    }),
    ...journalReadings.flatMap((group) => [
      {
        route: "journal",
        title: `${group.date} · ${text(group.title)}`,
        context: text(group.intro),
        keywords: group.entries.map((entry) => `${localizedJournalDate(entry.date)} ${text(entry.heading)} ${text(entry.translation)} ${text(entry.reading)} ${text(entry.meaning)}`).join(" "),
        type: types.journalGroup,
        journalPeriod: group.id,
        targetId: `journal-group-${group.id}`,
      },
      ...group.entries.map((entry, index) => ({
        route: "journal",
        title: `${localizedJournalDate(entry.date)} · ${text(entry.heading)}`,
        context: `${group.date} · ${text(group.title)}`,
        keywords: `${entry.sourceExcerpt} ${text(entry.translation)} ${text(entry.reading)} ${text(entry.meaning)}`,
        type: types.journalEntry,
        journalPeriod: group.id,
        targetId: `journal-entry-${group.id}-${index}`,
      })),
    ]),
    ...sourceLibrary.map((source) => ({
      route: "sources",
      id: source.id,
      title: text(source.name),
      context: `${text(source.type)} · ${source.coverage}`,
      keywords: `${text(source.summary)} ${text(source.howUsed)} ${text(source.edition)}`,
      type: types.source,
    })),
    ...works.map((work) => ({
      route: "work",
      id: work.id,
      title: text(work.title),
      context: `${localizedDate(work.date)} · ${text(work.medium)} · ${t.categories[work.category] || collectionUi[state.lang].categories[work.category]}`,
      keywords: `${text(work.summary)} ${text(work.analysis)} ${text(work.context) || ""} ${text(work.collection)}`,
      aliases: [...Object.values(work.title), ...(work.aliases || []), work.accession].filter(Boolean),
      type: types.work,
    })),
  ];
}

function searchText(value) {
  return value.normalize("NFKD").replace(/\p{M}/gu, "").toLocaleLowerCase(state.lang);
}

function updateSearch() {
  const t = currentUI();
  const query = searchText(searchInput.value.trim());
  if (!query) {
    searchResults.innerHTML = `<p>${e(t.searchEmpty)}</p>`;
    return;
  }
  const tokens = query.split(/\s+/).filter(Boolean);
  const results = searchIndex().map((record) => {
    const names = [record.title, ...(record.aliases || [])].map(searchText);
    return { ...record, exact: names.includes(query), haystack: searchText([record.context, record.keywords].join(" ")) + " " + names.join(" ") };
  }).filter((record) => tokens.every((token) => record.haystack.includes(token)))
    .sort((first, second) => Number(second.exact) - Number(first.exact));
  searchResults.innerHTML = results.length
    ? results.map((record) => `<button class="search-result" type="button" data-search-route="${record.route}" ${record.id ? `data-search-id="${e(record.id)}"` : ""} ${record.lifePeriod ? `data-search-life-period="${e(record.lifePeriod)}"` : ""} ${record.journalPeriod ? `data-search-journal-period="${e(record.journalPeriod)}"` : ""} ${record.targetId ? `data-search-target="${e(record.targetId)}"` : ""}><span class="match">${e(record.type)}</span><span class="search-result-copy"><strong>${e(record.title)}</strong><small>${e(record.context)}</small></span><span class="search-open">${e(t.open)} →</span></button>`).join("")
    : `<p>${e(t.searchNone)}</p><button class="line-button" type="button" data-search-route="timeline">${e(t.nav.timeline)}</button>`;
  searchResults.querySelectorAll("[data-search-route]").forEach((button) => button.addEventListener("click", () => {
    if (button.dataset.searchLifePeriod) {
      state.lifePeriod = button.dataset.searchLifePeriod;
      localStorage.setItem("delacroix-life-period", state.lifePeriod);
    }
    if (button.dataset.searchJournalPeriod) {
      state.journalPeriod = button.dataset.searchJournalPeriod;
      localStorage.setItem("delacroix-journal-period", state.journalPeriod);
    }
    state.pendingSearchTarget = button.dataset.searchTarget || null;
    searchDialog.close();
    routeTo(button.dataset.searchRoute, button.dataset.searchId || "");
  }));
}

document.addEventListener("click", (event) => {
  if (event.target.closest("#primary-nav .room-link")) updateMenuState(false);
  const routeButton = event.target.closest("header [data-route]");
  if (routeButton) {
    updateMenuState(false);
    routeTo(routeButton.dataset.route);
  }
});

document.querySelectorAll("[data-lang]").forEach((button) => button.addEventListener("click", () => {
  state.lang = button.dataset.lang;
  localStorage.setItem("delacroix-language", state.lang);
  render();
}));

document.querySelector(".skip-link").addEventListener("click", (event) => {
  event.preventDefault();
  main.focus({ preventScroll: true });
  main.scrollIntoView({ block: "start", behavior: "instant" });
});

document.querySelector("#search-trigger").addEventListener("click", () => {
  searchDialog.showModal();
  searchInput.value = "";
  updateSearch();
  requestAnimationFrame(() => searchInput.focus());
});

searchInput.addEventListener("input", updateSearch);

function updateMenuState(open) {
  const labels = state.lang === "zh"
    ? ["打开导航菜单", "关闭导航菜单"]
    : state.lang === "en"
      ? ["Open navigation menu", "Close navigation menu"]
      : ["Ouvrir le menu de navigation", "Fermer le menu de navigation"];
  menuToggle.setAttribute("aria-expanded", String(open));
  menuToggle.setAttribute("aria-label", labels[open ? 1 : 0]);
  nav.dataset.open = String(open);
}

menuToggle.addEventListener("click", () => {
  const open = menuToggle.getAttribute("aria-expanded") !== "true";
  updateMenuState(open);
  if (open) requestAnimationFrame(() => nav.querySelector(".room-link")?.focus());
});

function submitViewingRoute(target, control) {
  if (target === window.location.hash) return;
  state.viewSubmit = { target, control };
  window.location.hash = target;
}

window.addEventListener("hashchange", () => {
  const control = state.viewSubmit?.target === window.location.hash ? state.viewSubmit.control : null;
  state.viewSubmit = null;
  render({ control });
});
window.addEventListener("online", renderChrome);
window.addEventListener("offline", renderChrome);
document.addEventListener("keydown", (event) => {
  if (event.key === "/" && !event.metaKey && !event.ctrlKey && !event.altKey && !["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement.tagName)) {
    event.preventDefault();
    searchDialog.showModal();
    searchInput.value = "";
    updateSearch();
    searchInput.focus();
  }
  if (event.key === "Escape" && !imageDialog.open && !searchDialog.open && nav.dataset.open === "true") {
    updateMenuState(false);
    menuToggle.focus({ preventScroll: true });
  }
});

render();
