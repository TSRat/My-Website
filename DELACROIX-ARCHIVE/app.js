import { bindArtworkRecovery, bindSelector, mountViewing, pendingWorks, wrapSelection } from "./viewing-controls.js";
import { createReaderStorage } from "./reader-storage.js";
import { createReadingPositions } from "./reader-position.js";
import { readRoute } from "./archive-routes.js";
import { readerCopy } from "./reader-copy.js";
import { home, languages, lifeIntro, periods, ui, works } from "./data.js";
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

const storage = createReaderStorage();
const label = (key) => readerCopy[key][languages.indexOf(state.lang)];
const drafts = new Map();
const favoriteKey = "delacroix-saved";
const preference = (key, items) => items.find(({ id }) => id === storage.getItem(key))?.id || items[0].id;
const state = {
  lang: languages.find((lang) => lang === storage.getItem("delacroix-language")) || "zh",
  route: "home",
  routeKey: null,
  lifePeriod: preference("delacroix-life-period", periods),
  timelinePeriod: preference("delacroix-timeline-period", periods),
  journalPeriod: preference("delacroix-journal-period", journalReadings),
  sources: new Set(),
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
  saved: storage.favorites(),
  pendingSearchTarget: null,
};

let confirmedFavorites = new Set(state.saved);
const main = document.querySelector("#main");
const header = document.querySelector("#site-header");
const nav = document.querySelector("#primary-nav");
function updateHeaderInset() {
  document.documentElement.style.setProperty("--sticky-inset", `${header.offsetHeight}px`);
}
new ResizeObserver(() => {
  updateHeaderInset();
  fitPeriodRails();
}).observe(header);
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
  return typeof value === "object" && value !== null ? value[state.lang] ?? label("translationMissing") : value;
}

function titleLines(value) {
  return value
    .split("\n")
    .map((line) => `<span class="title-line">${e(line)}</span>`)
    .join("\n");
}

function protectTextEnd(element) {
  const node = [...element.childNodes].reverse().find((child) => child.textContent.trim());
  if (!node || node.nodeType !== Node.TEXT_NODE) return;

  const original = node.nodeValue;
  const trailingSpace = original.match(/\s*$/u)?.[0] || "";
  const body = original.slice(0, original.length - trailingSpace.length);
  let match;

  if (state.lang === "zh") {
    const characters = [...body.trimEnd()];
    const terminalPunctuation = [...(body.match(/\p{P}+$/u)?.[0] || "")].length;
    let start = characters.length - 3 - terminalPunctuation;
    // Don't split a date, personal name or leading closing punctuation at the join.
    while (start > 0 && (/[·，。！？、；：）》」”]/u.test(characters[start])
      || characters[start - 1] === "·"
      || (/\d/u.test(characters[start - 1]) && /\d/u.test(characters[start])))) start--;
    if (start <= 0) return;
    const protectedText = characters.slice(start).join("");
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
    .querySelectorAll("h1, h2, h3, p:not(.rail-hint), li, dd, figcaption, .journal-source-text blockquote, .study-dossier blockquote, .source-record summary strong, .page-aside > span, .editor-note, .site-footer span, .source-usage a, .term-definition a, .event-toggle strong, .period-button > span:last-child, .studio-nav a > span")
    .forEach((element) => {
      if (state.lang === "zh" && element.matches(".work-detail-copy h1, .work-card h2, p, .term-definition a, .event-toggle strong, .journal-source-text blockquote, .study-dossier blockquote")) protectBookTitles(element);
      protectTextEnd(element);
      if (state.lang === "zh" && element.textContent.includes("·")) protectNameDots(element);
    });
}

function protectNameDots(element) {
  // Keep the middle dot with its neighbours, preserving copy and search text.
  for (const node of [...element.childNodes]) {
    if (node.nodeType !== Node.TEXT_NODE) continue;
    const parts = node.nodeValue.split(/(\p{Script=Han}(?:·\p{Script=Han})+)/u);
    if (parts.length === 1) continue;
    node.replaceWith(...parts.map((part, i) => {
      if (i % 2 === 0) return document.createTextNode(part);
      const join = document.createElement("span");
      join.className = "no-widow";
      join.textContent = part;
      return join;
    }));
  }
}

function protectBookTitles(element) {
  for (const node of [...element.childNodes]) {
    if (node.nodeType !== Node.TEXT_NODE || !node.nodeValue.includes("《")) continue;
    const parts = node.nodeValue.split(/(《[^《》]{1,12}》(?:[\p{Script=Han}]{1,4}[。，！？”]*$|[。，、；：！？”]*))/u);
    if (parts.length === 1) continue;
    const nodes = parts.map((part, index) => {
      if (index % 2 === 0) return document.createTextNode(part);
      const title = document.createElement("span");
      title.className = "title-unit";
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
  // A pending deletion must not hide the only route back to a saved note.
  const draft = drafts.get(id);
  return draft ? Boolean(isUnsaved(draft) || draft.saved.trim() || draft.value.trim())
    : Boolean(storage.getItem(`delacroix-note-${id}`)?.trim());
}

function favoriteLabel(id, savedLabel) {
  return confirmedFavorites.has(id) ? savedLabel : label("temporaryFavorite");
}

function savedWarning() {
  const problem = storage.problem(favoriteKey);
  if (problem && storage.problem("delacroix-language")) return "";
  return problem ? `<p class="storage-warning" role="status">${e(label(problem === "damaged" ? "savedDamaged" : "favoriteTemp"))}</p>` : "";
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

const parseRoute = () => readRoute(window.location.hash);

function routeTo(page, id = "", fromSearch = false) {
  const hash = id ? `#/${page}/${id}` : `#/${page}`;
  if (window.location.hash === hash) render({ revisit: fromSearch });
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
  document.querySelector('meta[name="description"]').content = label("meta");
  document.querySelector('meta[property="og:title"]').content = m.museumName;
  document.querySelector('meta[property="og:description"]').content = label("meta");
  const portfolioLabel = label("portfolio");
  footer.innerHTML = `<a class="portfolio-home-link" href="../THE-LIVING-ATLAS/" aria-label="${e(portfolioLabel)}"><img class="portfolio-home-logo portfolio-home-logo--light" src="../THE-LIVING-ATLAS/tsrat-logo.png" alt="" loading="lazy" /></a><span>${e(exhibitionCopy[state.lang].footerLeft)}</span><span>${e(label("footer"))}</span>`;
  const banner = document.querySelector("#offline-banner");
  banner.textContent = t.offline;
  banner.hidden = navigator.onLine;
}

function renderHome() {
  const h = home[state.lang];
  const m = museumUi[state.lang];
  const [givenName, surname] = h.title.split("·");
  const title = surname
    ? `<span class="name-unit">${e(givenName)}<span class="title-point">·</span></span><span class="name-unit">${e(surname)}</span>`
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
  const archives = studioRoutes.map((route, index) => [route, t.nav[route], route === "journal" ? label("journalPurpose") : route === "sources" ? label("catalogIntro") : studioDescriptions[index]]);
  const studies = studyRoutes.map((route) => [route, studyUi[state.lang][route], route === "writing" ? label("writingPurpose") : studyCopy[state.lang][route + "Intro"]]);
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
      <section class="exhibition-side">
        <h2>${e(m.sources)}</h2>
        ${renderExhibitionSources(exhibition.sourceIds)}
        <a class="line-button" href="#/timeline/${exhibition.eventId}">${e(m.historyEvent)}</a>
        <a class="line-button" href="#/timeline/${exhibition.nextEventId}">${e(m.salonEvent)}</a>
      </section>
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
  return getWork(id || exhibition.workId);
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
        <p class="lede">${e(label("labLead"))}</p>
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
        <fieldset class="lab-mode">
          <legend>${e(m.imageMode)}</legend>
          <div>${modes.map(([mode, label]) => `<label><input type="radio" name="museum-lab-mode" value="${mode}" ${state.labMode === mode ? "checked" : ""}>${e(label)}</label>`).join("")}</div>
        </fieldset>
        <figure class="museum-artwork lab-figure">
          <div class="lab-image" data-lab-display="${state.labMode}">
            <img data-displayed="${work.id}" src="${e(asset)}" ${isLiberty ? 'width="1920" height="1541"' : artworkDimensions(work)} alt="${e(isLiberty ? exhibit.imageAlt : text(work.title))}" decoding="async">
            ${guide ? `<canvas aria-hidden="true" data-lab-guide ${state.labOverlay ? "" : "hidden"}></canvas>` : ""}
          </div>
          <figcaption><span>${artworkCaption(work)}</span>
            <button class="zoom-button" type="button" data-enlarge="${work.id}" aria-label="${e(t.enlarge)} · ${e(text(work.title))}"><span aria-hidden="true">＋</span> ${e(t.enlarge)}</button>
          </figcaption>
        </figure>
        <div class="lab-station">
          <div class="lab-secondary-actions">
            ${guide ? `<button class="lab-guide-toggle filter-button" type="button" data-lab-toggle aria-pressed="${state.labOverlay}" aria-controls="museum-lab-guide-text">${e(m.overlay)}</button>` : ""}
            <a class="line-button" href="${compareWithWork(work)}">${e(studyUi[state.lang].compare)}</a>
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
            <a href="${e(work.source)}" target="_blank" rel="noopener noreferrer">${e(isLiberty ? text(exhibitionSources["louvre-liberty"].label) : workSourceLabel(work))} <span aria-hidden="true">↗</span></a>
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

const imageFor = (id) => comparisonImages[id] || getWork(id).image;
let cancelSelection;

function bindMuseumLab(pending) {
  const picker = main.querySelector("[data-lab-work]");
  if (!picker) return;
  cancelSelection = bindSelector(picker, {
    label, imageFor, pending,
    apply: ([id], images) => submitViewingRoute(`#/lab/${id}`, '.lab-work-picker [type="submit"]', images),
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
  // Bind the overlay to the displayed image, even during history navigation.
  const paths = labExperiments[image.dataset.displayed].paths;
  if (image.complete) drawLabGuide(canvas, image, paths);
  image.addEventListener("load", () => drawLabGuide(canvas, image, paths));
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
      <div class="page-shell life-shell">
        <div class="page-intro">
          <header><h1 class="page-title">${e(exhibitionCopy[state.lang].studioBiographyTitle)}</h1><p class="lede">${e(t.biographyPurpose)}</p></header>
          <div class="page-aside"><strong>${e(intro.asideTitle)}</strong><span>${e(intro.aside)}</span></div>
        </div>
        <div class="life-layout">
          <p class="rail-hint" aria-hidden="true">${e(label("hintPeriods"))} <span data-rail-direction>→</span></p>
          <nav class="period-nav" aria-label="${e(intro.eyebrow)}">${periodButtons(selected.id)}</nav>
          <section class="period-detail" id="life-period-${e(selected.id)}" aria-live="polite">
            <p class="period-kicker"><span class="year-range">${e(selected.years)}</span> · ${e(p.label)}</p>
            <p class="section-label">${e(t.stageQuestion)}</p>
            <h2 class="chapter-question">${e(content.question).replace("孩子，", '<span class="no-widow">孩子，</span>')}</h2>
            <div class="chapter-story reading-paper">${content.story.map((paragraph) => `<p>${e(paragraph)}</p>`).join("")}</div>
            <div class="chapter-grid">
              <section class="chapter-section"><h3>${e(t.workingMethod)}</h3><p>${e(content.method)}</p></section>
              <section class="chapter-section"><h3>${e(t.peopleAndPlaces)}</h3><ul class="chapter-people">${content.people.map((person) => `<li>${e(person)}</li>`).join("")}</ul></section>
            </div>
            <div class="chapter-remember" role="note"><strong>${e(t.remember)}</strong><p>${e(content.remember)}</p></div>
            ${chapter.workIds?.length ? `<section class="chapter-works"><h3>${e(t.anchorWorks)}</h3>${renderWorkLinks(chapter.workIds)}</section>` : ""}
            <section class="chapter-evidence"><h3>${e(label("entryOrigin"))}</h3>${renderEvidence(chapter.refs)}</section>
            ${copyLink("copyLife", `life/${selected.id}`)}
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
  const subjects = ["all", ...Object.keys(categories)];
  const categoryButtons = subjects
    .map((category) => `<button class="filter-button" type="button" data-filter="${category}" aria-pressed="${category === state.workFilter}">${e(category === "all" ? t.all : categories[category])}</button>`)
    .join("");
  return `
    <article class="page theme-work gallery-page">
      <div class="page-shell">
        <header class="room-intro">
          <h1 id="gallery-title" class="page-title">${e(m.gallery)}</h1><p class="lede">${e(collection.galleryIntro)}</p>
        </header>
        ${savedWarning()}
        <div class="gallery-toolbar">
          <div class="filter-list" role="group" aria-label="${e(t.nav.works)}">
            ${categoryButtons}
            <button class="filter-button" type="button" data-filter="local" aria-pressed="${state.workFilter === "local"}">${e(local.filter)} <strong>${localWorks.length}</strong></button>
          </div>
          <label class="gallery-subject">
            <span>${e(label("subjectFilter"))}</span>
            <select data-subject-filter>
              ${[...subjects, "local"].map((id) => `<option value="${id}" ${id === state.workFilter ? "selected" : ""}>${e(id === "all" ? t.all : id === "local" ? `${local.filter} (${localWorks.length})` : categories[id])}</option>`).join("")}
            </select>
          </label>
          <div class="gallery-toolbar-meta">
            <span class="result-count" aria-live="polite">${filtered.length} ${e(t.result)}</span>
            <label class="gallery-medium"><span class="medium-label">${e(collection.medium)}</span>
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
                <span class="full-view-label">${e(label("showAll"))} <span aria-hidden="true">↗</span></span>
                ${saved || noted ? `<span class="work-local-states" aria-label="${e(local.states)}">${saved ? `<span>${e(favoriteLabel(work.id, local.saved))}</span>` : ""}${noted ? `<span>${e(isUnsaved(drafts.get(work.id)) ? label("draftBadge") : local.noted)}</span>` : ""}</span>` : ""}
              </button>
            </article>`;
          }).join("")}
        </div>` : `<div class="gallery-zero-state" role="status"><p>${e(state.workFilter === "local" && !localWorks.length ? local.empty : collection.noMatches)}</p><button class="line-button" type="button" data-reset-filters>${e(local.showAll)}</button></div>`}
      </div>
    </article>`;
}

function getDraft(id) {
  if (!drafts.has(id)) {
    const key = `delacroix-note-${id}`;
    const saved = storage.getItem(key) ?? "";
    drafts.set(id, { key, saved, value: saved, failed: false, confirmed: false });
  }
  return drafts.get(id);
}

function isUnsaved(draft) {
  return draft && (draft.failed || draft.value !== draft.saved);
}

function warnBeforeLeaving(event) {
  event.preventDefault();
  event.returnValue = true;
}

function trackDraftChanges() {
  if ([...drafts.values()].some(isUnsaved)) {
    window.addEventListener("beforeunload", warnBeforeLeaving);
  } else {
    window.removeEventListener("beforeunload", warnBeforeLeaving);
  }
}

function noteStatus(draft) {
  if (draft.failed) return label("saveFailed");
  if (storage.problem(draft.key)) return label("temporary");
  if (draft.value !== draft.saved) return label("unsaved");
  return draft.confirmed || draft.saved ? currentUI().noteSaved : "";
}

function renderNote(id, placeholder) {
  const draft = getDraft(id);
  return `<section class="note-editor" data-note="${e(id)}">
    <label for="research-note">${e(currentUI().researchNote)}</label>
    <p id="note-scope">${e(label("shareNote"))}</p>
    <textarea id="research-note" class="observation-note" aria-describedby="note-scope note-status" placeholder="${e(placeholder)}">${e(draft.value)}</textarea>
    <p id="note-status" role="status">${e(noteStatus(draft))}</p>
    <div class="note-actions">
      <button type="button" class="line-button" data-note-save>${e(label("noteSave"))}</button>
      <button type="button" class="line-button" data-note-copy>${e(label("copy"))}</button>
    </div>
    <div class="note-confirm" hidden role="group" aria-labelledby="note-question">
      <p id="note-question">${e(label("overwrite"))}</p>
      <blockquote></blockquote>
      <button type="button" class="line-button" data-note-confirm>${e(label("confirmOverwrite"))}</button>
      <button type="button" class="line-button" data-note-cancel>${e(label("keepEditing"))}</button>
    </div>
  </section>`;
}

function bindNote() {
  const editor = main.querySelector("[data-note]");
  if (!editor) return;
  const draft = getDraft(editor.dataset.note);
  const input = editor.querySelector("textarea");
  const status = editor.querySelector("#note-status");
  const confirm = editor.querySelector(".note-confirm");
  const button = editor.querySelector("[data-note-save]");
  // Assign the value as a property, retaining a leading newline from an old note.
  input.value = draft.value;
  const update = () => {
    confirm.hidden = true;
    status.textContent = noteStatus(draft);
    trackDraftChanges();
  };
  input.addEventListener("input", () => {
    draft.value = input.value;
    draft.confirmed = false;
    draft.failed = storage.pending(draft.key);
    update();
  });
  function save() {
    if (parseRoute().page !== "work" || parseRoute().id !== editor.dataset.note) return;
    draft.failed = !storage.setItem(draft.key, draft.value);
    if (!draft.failed) {
      draft.saved = draft.value;
      draft.confirmed = true;
    }
    update();
    button.focus({ preventScroll: true });
  }
  button.addEventListener("click", () => {
    if (storage.pending(draft.key)) {
      const actual = storage.reconcile(draft.key);
      if (actual === undefined) {
        draft.failed = true;
        update();
        return;
      }
      draft.saved = actual ?? "";
      draft.failed = false;
      update();
    }
    if (!draft.saved || draft.saved === draft.value) return save();
    confirm.querySelector("blockquote").textContent = draft.saved;
    confirm.hidden = false;
    confirm.querySelector("[data-note-cancel]").focus();
  });
  editor.querySelector("[data-note-confirm]").addEventListener("click", save);
  editor.querySelector("[data-note-cancel]").addEventListener("click", () => {
    update();
    input.focus();
  });
  // Copying stays a deliberate native action. Never read or replace the clipboard.
  editor.querySelector("[data-note-copy]").addEventListener("click", () => {
    input.focus();
    input.select();
  });
}

function workSourceLabel(work) {
  if (work.inSitu) return label("atSite");
  if (work.imageCredit) return text(work.collection);
  return currentUI().museumRecord;
}

function tabContent(work) {
  const t = currentUI();
  if (state.detailTab === "observe") {
    const x = viewingExperimentCopy();
    const task = state.observeTask ? x.tasks[state.observeTask] : null;

    const note = getDraft(work.id).value;
    const steps = ["choose", "operate", "observe", "conclusion"];
    const activeStep = Math.max(0, steps.indexOf(state.observeStep));
    return `<section class="analysis-panel"><div class="observe-lab">
      <div class="observe-stage" data-mode="${state.observeMode}"><img src="${work.image}" alt="${e(text(work.title))}" /></div>
      <div class="observe-controls"><p class="eyebrow">${e(t.observation)}</p><h2 class="section-title">${e(x.title)}</h2>
        <ol class="experiment-progress" aria-label="${e(x.title)}">${steps.map((step, index) => `<li aria-current="${index === activeStep ? "step" : "false"}" data-complete="${index < activeStep}">${index + 1}<span>${e(x[step])}</span></li>`).join("")}</ol>
        ${state.observeStep === "choose" ? `<div class="experiment-step"><p>${e(x.choosePrompt)}</p><div class="experiment-task-list">${Object.entries(x.tasks).map(([mode, item]) => `<button type="button" data-observe-task="${mode}"><span>${e(mode === "color" ? t.modeColor : mode === "values" ? t.modeValues : t.modeBlur)}</span><strong>${e(item.label)}</strong></button>`).join("")}</div></div>` : ""}
        ${state.observeStep === "operate" && task ? `<div class="experiment-step"><p class="experiment-question">${e(task.label)}</p><p>${e(x.operatePrompt)}</p><button class="line-button" type="button" data-observe-next="observe">${e(x.observed)}</button><p class="experiment-feedback" role="status">${e(x.selectionFeedback[state.observeTask])}</p></div>` : ""}
        ${state.observeStep === "observe" && task ? `<div class="experiment-step"><p class="section-label">${e(x.answerPrompt)}</p><p class="experiment-question">${e(task.question)}</p>${renderNote(work.id, x.answerPlaceholder)}<button class="line-button" type="button" data-observe-next="conclusion">${e(x.conclude)}</button></div>` : ""}
        ${state.observeStep === "conclusion" && task ? `<div class="experiment-step experiment-conclusion"><p class="section-label">${e(x.conclusion)}</p>${note ? `<blockquote>${e(note)}</blockquote>` : ""}<p role="status">${e(noteStatus(getDraft(work.id)))}</p><button class="line-button" type="button" data-observe-next="observe">${e(label("writeMore"))}</button><p>${e(task.conclusion)}</p><p class="experiment-feedback" role="status">${e(x.complete)}</p><button class="line-button" type="button" data-observe-reset>${e(x.reset)}</button></div>` : ""}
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
  const content = state.detailTab === "overview" ? text(work.overview) : state.detailTab === "analysis" ? text(work.analysis) : text(work.context);
  const heading = t.tabs[state.detailTab];
  const evidenceItems = [
    `<a href="${e(work.source)}" target="_blank" rel="noopener noreferrer">${e(workSourceLabel(work))}${work.accession ? " · " + e(work.accession) : ""} ↗</a>`,
    work.imageCredit ? `<a href="${e(work.imageCredit)}" target="_blank" rel="noopener noreferrer">${e(studyUi[state.lang].illustration)} ↗</a>` : "",
    `<span class="status-tag">${e(state.detailTab === "context" ? t.modern : t.original)}</span>`,
  ];
  return `<section class="analysis-panel">
    <div class="analysis-body"><h2>${e(heading)}</h2><p>${e(content)}</p></div>
    <section class="evidence-stack"><h3>${e(t.evidence)}</h3>${evidenceItems.join("")}</section>
  </section>`;
}

function renderWork(id) {
  const t = currentUI();
  const m = museumUi[state.lang];
  const work = getWork(id);
  const saved = state.saved.has(work.id);
  const copy = work.id === exhibition.workId ? exhibitionCopy[state.lang] : null;
  const pair = [...labPairs, ...comparisonPairs].find(({ ids }) => ids.includes(work.id));
  const category = t.categories[work.category] || collectionUi[state.lang].categories[work.category];
  const tabs = Object.keys(t.tabs).filter((key) => !work.provenance || key !== "overview");
  return `<article class="page theme-work">
    <div class="page-shell museum-page-shell">
      <button class="line-button work-back" type="button" data-route="works">${e(m.backGallery)}</button>
      <div class="work-detail-header">
        <figure class="work-hero-image"><img src="${work.image}" alt="${e(copy?.imageAlt || text(work.title))}" ${copy ? 'width="1920" height="1541"' : artworkDimensions(work)} /><button class="zoom-button" type="button" data-enlarge="${work.id}" aria-label="${e(t.enlarge)} · ${e(text(work.title))}"><span aria-hidden="true">＋</span> ${e(t.enlarge)}</button></figure>
        <div class="work-detail-copy"><p class="eyebrow">${e(category)}</p><h1>${e(text(work.title))}</h1>
          <dl class="object-data"><div><dt>${e(t.date)}</dt><dd>${e(localizedDate(work.date))}</dd></div><div><dt>${e(t.medium)}</dt><dd>${e(text(work.medium))}</dd></div><div><dt>${e(t.dimensions)}</dt><dd>${e(work.dimensions ? localizedDimensions(work.dimensions) : label("missingSize"))}</dd></div><div><dt>${e(work.inSitu ? label("atSite") : t.collection)}</dt><dd>${e(text(work.collection))}</dd></div>${work.accession ? `<div><dt>${e(m.accession)}</dt><dd>${e(work.accession)}</dd></div>` : ""}<div><dt>${e(t.rights)}</dt><dd>${e(work.provenance?.rights === "CC0" ? "CC0" : t.publicDomain)}</dd></div></dl>
          <button class="save-button" type="button" data-save="${work.id}" aria-pressed="${saved}">${e(saved ? favoriteLabel(work.id, t.saved) : t.save)}</button>
          ${savedWarning()}
          <a class="line-button work-to-lab" href="#/lab/${work.id}">${e(m.openLab)}</a>
          ${pair ? `<a class="line-button work-to-lab" href="${compareWithWork(work)}">${e(studyUi[state.lang].compare)}</a>` : ""}
        </div>
      </div>
      ${copyLink("copyArtwork", `work/${work.id}`)}
      ${copy ? `<div class="reading-paper work-reading">
        <div class="museum-reading-body">${exhibitionReading(copy)}</div>
        <section class="exhibition-side"><h2>${e(m.sources)}</h2>${renderExhibitionSources(exhibition.sourceIds)}
          <a class="line-button" href="#/exhibition/${exhibition.id}">${e(m.openExhibition)}</a>
          <a class="line-button" href="#/timeline/${exhibition.eventId}">${e(m.historyEvent)}</a>
        </section>
      </div>` : `<div class="reading-paper work-reading"><div class="museum-reading-body"><p class="summary">${e(text(work.summary))}</p></div><div class="exhibition-side"><a href="${e(work.source)}" target="_blank" rel="noopener noreferrer">${e(workSourceLabel(work))} <span aria-hidden="true">↗</span></a></div></div>`}
      ${copy ? `<details class="work-original-reading" ${state.workReadingOpen ? "open" : ""}><summary>${e(m.advanced)}</summary>` : ""}
      <div class="detail-tabs" role="tablist" aria-label="${e(text(work.title))}">${tabs.map((key) =>
        `<button class="tab-button" type="button" role="tab" data-tab="${key}" id="tab-${key}" aria-controls="reading-${key}" tabindex="${state.detailTab === key ? 0 : -1}" aria-selected="${state.detailTab === key}">${e(work.provenance && key === "context" ? t.evidence : t.tabs[key])}</button>`).join("")}</div>
      ${tabs.map((key) => `<div role="tabpanel" tabindex="0" id="reading-${key}" aria-labelledby="tab-${key}" ${state.detailTab === key ? "" : "hidden"}>${state.detailTab === key ? tabContent(work) : ""}</div>`).join("")}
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
    ${copyLink("copyEvent", `timeline/${event.id}`)}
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
      <nav class="timeline-breadcrumb" aria-label="${e(currentUI().nav.timeline)}"><a href="#/timeline/open/${event.id}">← ${e(t.backTimeline)}</a><span><span class="year-range">${e(selected.years)}</span> · ${e(p.label)}</span></nav>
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
    <p class="rail-hint" aria-hidden="true">${e(label("hintPeriods"))} <span data-rail-direction>→</span></p>
    <nav class="timeline-rail" aria-label="${e(title)}">${periodButtons(selected.id, "timeline")}</nav>
    <div class="timeline-intro">
      <h2 class="section-title">${e(p.label)}</h2>
      <p class="period-summary">${e(p.summary)}</p>
    </div>
    <section class="timeline-events" id="timeline-events" aria-live="polite">${events.map((event) => renderTimelineEvent(event)).join("")}</section>
  </div></article>`;
}

function renderJournal(routeId) {
  const selected = journalReadings.find(({ id }) => id === routeId) || journalReadings.find((p) => p.id === state.journalPeriod) || journalReadings[3];
  const t = currentResearchUI();
  const { studioJournalTitle: title } = exhibitionCopy[state.lang];
  return `<article class="page theme-life"><div class="page-shell">
    <header class="room-intro"><p class="eyebrow year-range">1822–1863</p><h1 class="page-title">${e(title)}</h1><p class="lede">${e(label("journalPurpose"))}</p></header>
    <div class="journal-layout">
      <p class="rail-hint" aria-hidden="true">${e(label("travelHint"))} <span data-rail-direction>→</span></p>
      <nav class="side-index" aria-label="${e(currentUI().nav.journal)}">${journalReadings.map((item) => `<button type="button" data-journal="${item.id}" aria-pressed="${item.id === selected.id}"><span>${e(item.date)}</span><strong>${e(text(item.title))}</strong></button>`).join("")}</nav>
    <section class="journal-reading" id="journal-group-${e(selected.id)}"><p class="entry-date">${e(selected.date)}</p><h2>${e(text(selected.title))}</h2><p class="journal-intro">${e(text(selected.intro))}</p>
      <div class="journal-reading-list">${selected.entries.map((entry, index) => `<article class="journal-entry-card" id="journal-entry-${e(selected.id)}-${index}">
        <p class="journal-date">${e(localizedJournalDate(entry.date))}</p><h3>${e(text(entry.heading))}</h3>
        <figure class="journal-source-text reading-paper"><figcaption>${e(state.lang === "fr" ? t.sourceText : t.translatedExcerpt)} · ${e(localizedJournalDate(entry.date))}</figcaption><blockquote lang="${state.lang === "zh" ? "zh-Hans" : state.lang}">${e(state.lang === "fr" ? entry.sourceExcerpt : text(entry.translation))}</blockquote>${state.lang === "fr" ? `<div class="journal-translation"><h4>${e(t.translation)}</h4><p>${e(text(entry.translation))}</p></div>` : ""}</figure>
        <div class="journal-entry-grid"><section><h4>${e(t.entryContext)}</h4><p>${e(text(entry.reading))}</p></section><section><h4>${e(t.editorReading)}</h4><p>${e(text(entry.meaning))}</p></section></div>
        <div class="journal-evidence"><h4>${e(t.editionAndPage)}</h4>${renderEvidence([entry.locator])}</div>
        ${copyLink("copyEntry", `journal/${selected.id}/${index}`)}
      </article>`).join("")}</div>
      <section class="journal-references"><h3>${e(label("entryRef"))}</h3>${renderEvidence(selected.refs.filter((ref) => !selected.entries.some((entry) => entry.locator === ref)))}</section>
    </section></div>
    <div class="study-links journal-study-links">${studyRoutes.map((route) => `<a href="#/${route}">${e(studyUi[state.lang][route])} <span aria-hidden="true">→</span></a>`).join("")}</div>
  </div></article>`;
}

function copyLink(key, route) {
  return `<div class="copy-link">
    <button type="button" data-copy-route="${e(route)}">${e(label(key))}</button>
    <span role="status"></span>
    <input type="text" aria-label="${e(label("linkAddress"))}" readonly hidden />
  </div>`;
}

async function copyPublicAddress({ currentTarget: button }) {
  const container = button.closest(".copy-link");
  const status = container.querySelector('[role="status"]');
  const input = container.querySelector("input");
  const url = new URL(location.href);
  url.search = "";
  url.hash = "/" + button.dataset.copyRoute;
  status.textContent = "";
  input.hidden = true;
  try {
    await navigator.clipboard.writeText(url.href);
    status.textContent = label("linkCopied");
  } catch {
    if (!container.isConnected) return;
    input.value = url.href;
    input.hidden = false;
    input.focus();
    input.select();
    status.textContent = label("manualLink");
  }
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
    return `<a href="#/journal/${id}" data-source-journal="${id}">${e(reading.date)} · ${e(text(reading.title))}</a>`;
  });
  const biographyLinks = usage.biographyIds.map((id) => {
    const period = periods.find((item) => item.id === id);
    return `<a href="#/life/${id}" data-source-life="${id}"><span class="year-range">${e(period.years)}</span> · ${e(period[state.lang].label)}</a>`;
  });
  if (![...eventLinks, ...journalLinks, ...biographyLinks].length) return `<p>${e(t.noLinkedClaims)}</p>`;
  return `<div class="source-usage">
    ${eventLinks.length ? `<section><h4>${e(t.timelineUses)}</h4>${eventLinks.join("")}</section>` : ""}
    ${journalLinks.length ? `<section><h4>${e(t.journalUses)}</h4>${journalLinks.join("")}</section>` : ""}
    ${biographyLinks.length ? `<section><h4>${e(t.biographyUses)}</h4>${biographyLinks.join("")}</section>` : ""}
  </div>`;
}

function renderGlossary() {
  const entries = Object.entries(glossary);
  return `<details class="term-index" id="source-terms" ${state.sources.has("terms") ? "open" : ""}>
    <summary>${e(label("glossary"))} <span>${entries.length}</span></summary>
    <div class="term-entries">${entries.map(([id, term]) => {
      const events = timelineEventDetails.filter((event) => event.terms.includes(id));
      return `<details id="term-${id}" data-term="${id}" ${state.sources.has(`terms/${id}`) ? "open" : ""}>
        <summary>${e(text(term.name))}</summary>
        <div class="term-definition">
          <p>${e(text(term.definition))}</p>
          <h2>${e(label("glossarySee"))}</h2>
          ${events.map((event) => {
            const record = getEventRecord(event);
            return `<a href="#/timeline/${event.id}">${e(record.date)} · ${e(record.description)}</a>`;
          }).join("")}
        </div>
      </details>`;
    }).join("")}</div>
  </details>`;
}

function renderSources() {
  const t = currentResearchUI();
  return `<article class="page theme-life"><div class="page-shell">
    <header class="room-intro"><h1 class="page-title">${e(t.sourceLibrary)}</h1><p class="lede">${e(label("catalogIntro"))}</p></header>
    ${renderGlossary()}
    <div class="source-records">${sourceLibrary.map((source, index) => {
      const shouldOpen = state.sources.has(source.id);
      const access = sourceAccess[source.id];
      return `<details class="source-record" id="source-${source.id}" ${shouldOpen ? "open" : ""}>
        <summary><span class="source-number">${String(index + 1).padStart(2, "0")}</span><span><strong>${e(text(source.name))}</strong><small>${e(text(source.type))} · ${e(source.coverage)}</small></span><span class="source-open">＋</span></summary>
        <div class="source-record-body" data-has-image="${Boolean(source.image)}">
          <h2 class="sr-only source-record-title" id="source-title-${source.id}">${e(text(source.name))}</h2>
          ${source.image ? `<figure><img src="${source.image}" alt="${e(t.sourceImage)} · ${e(text(source.name))}" loading="lazy" /><figcaption>${e(text(source.edition))}</figcaption></figure>` : ""}
          <div class="source-record-copy"><p class="source-summary">${e(text(source.summary))}</p>
            <dl class="source-metadata">
              <div><dt>${e(t.materialType)}</dt><dd>${e(text(source.type))}</dd></div>
              <div><dt>${e(t.documentLanguage)}</dt><dd>${e(text(source.language))}</dd></div>
              <div><dt>${e(t.coverage)}</dt><dd>${e(source.coverage)}</dd></div>
              <div><dt>${e(t.edition)}</dt><dd>${e(text(source.edition))}</dd></div>
              <div><dt>${e(t.bibliography)}</dt><dd>${e(text(access?.bibliography) || text(source.edition))}</dd></div>
              <div><dt>${e(t.identifiers)}</dt><dd>${access?.identifiers?.length ? access.identifiers.map((id) => e(text(id))).join(" · ") : e(label("unrecorded"))}</dd></div>
              <div><dt>${e(t.accessStatus)}</dt><dd>${e(text(access?.access) || "—")}</dd></div>
            </dl>
            ${access?.links?.length ? `<section class="source-access"><h3>${e(t.accessLinks)}</h3>${access.links.map((link) => `<a href="${e(link.url)}" target="_blank" rel="noreferrer">${e(text(link.label))} ↗</a>`).join("")}</section>` : ""}
            <section class="source-method"><h3>${e(t.howUsed)}</h3><p>${e(text(source.howUsed))}</p></section>
            <section class="source-links"><h3>${e(t.usedBy)}</h3>${usageLinks(source.id)}</section>
            ${copyLink("copyRecord", `sources/${source.id}`)}
          </div>
        </div>
      </details>`;
    }).join("")}</div>
  </div></article>`;
}

const positions = createReadingPositions(main);
let backToGallery = false;
function setRailPosition(rail) {
  rail.classList.toggle("rail-static", rail.offsetHeight + header.offsetHeight + 36 > window.innerHeight);
}

function fitPeriodRails() {
  main.querySelectorAll(".period-nav, .journal-layout .side-index").forEach(setRailPosition);
}
window.addEventListener("resize", fitPeriodRails);

let railObserver;
function bindPeriodRails() {
  railObserver?.disconnect();
  railObserver = new ResizeObserver((entries) => {
    for (const { target } of entries) updateEdges(target);
  });
  function updateEdges(rail) {
    setRailPosition(rail);
    const hint = rail.previousElementSibling;
    if (!hint?.classList.contains("rail-hint")) return;
    const extent = rail.scrollWidth - rail.clientWidth;
    const before = rail.scrollLeft > 2;
    const after = extent - rail.scrollLeft > 2;
    hint.hidden = extent <= 2;
    hint.querySelector("[data-rail-direction]").textContent = before && after ? "↔" : before ? "←" : "→";
    rail.classList.toggle("earlier", before);
    rail.classList.toggle("later", after);
  }
  for (const rail of main.querySelectorAll(".period-nav, .side-index, .timeline-rail")) {
    const buttons = [...rail.querySelectorAll("button")];
    const active = rail.querySelector('[aria-pressed="true"]');
    const panel = rail.parentElement.querySelector(".period-detail, .journal-reading, .timeline-events");
    for (const [index, button] of buttons.entries()) {
      if (panel?.id) button.setAttribute("aria-controls", panel.id);
      button.addEventListener("focus", () => {
        if (!button.matches(":focus-visible") || rail.scrollWidth <= rail.clientWidth) return;
        // Snap scrolling can leave a newly tabbed period just outside the rail.
        const edge = rail.getBoundingClientRect();
        const item = button.getBoundingClientRect();
        if (item.left < edge.left - 1 || item.right > edge.right + 1) {
          rail.scrollLeft += item.left - edge.left;
        }
      });
      button.addEventListener("keydown", (event) => {
        const next = { ArrowLeft: index - 1, ArrowUp: index - 1, ArrowRight: index + 1,
          ArrowDown: index + 1, Home: 0, End: buttons.length - 1 }[event.key];
        if (next === undefined || event.metaKey || event.ctrlKey || event.altKey) return;
        event.preventDefault();
        buttons[(next + buttons.length) % buttons.length].click();
      });
    }
    if (active && rail.scrollWidth > rail.clientWidth) {
      rail.scrollLeft += active.getBoundingClientRect().left - rail.getBoundingClientRect().left;
    }
    updateEdges(rail);
    railObserver.observe(rail);
    rail.addEventListener("scroll", () => updateEdges(rail), { passive: true });
  }
}

let renderNumber = 0;

// Change a selection in place. A copied address can reopen it, while Back
// still leads to the page the reader came from.
function selectInPlace(key) {
  history.replaceState(history.state, "", `#/${key}`);
  state.routeKey = key;
}

function renderMissing(route) {
  const t = currentUI();
  return `<article class="page"><div class="page-shell">
    <header class="room-intro">
      <h1 class="page-title">${e(label(route.object ? "noObject" : "missingRecord"))}</h1>
      ${route.object ? `<p class="lede">${e(label("noObjectHint"))}</p>` : ""}
    </header>
    <div class="missing-actions">
      <a class="line-button" href="#/works">${e(label("browse"))}</a>
      <button type="button" class="line-button" data-search-again>${e(t.search)}</button>
    </div>
  </div></article>`;
}

function selectAddress(route) {
  if (route.page === "work") {
    const work = getWork(route.id);
    state.detailTab = route.panel === "observe" ? "observe" : work.provenance ? "analysis" : "overview";
    state.workReadingOpen = route.panel === "observe";
    state.observeTask = null;
    state.observeMode = "color";
    state.observeStep = "choose";
  }
  if (route.page === "timeline") {
    const event = getTimelineEvent(route.id === "open" ? route.panel : route.id);
    state.expandedEvent = event?.id || null;
    if (event) state.timelinePeriod = event.periodId;
    if (route.id === "period") state.timelinePeriod = route.panel;
  }
  if (route.page === "life" && route.id) state.lifePeriod = route.id;
  if (route.page === "journal" && route.id) state.journalPeriod = route.id;
  if (route.page === "sources") {
    state.sources = new Set(route.id ? [route.id] : []);
    if (route.panel) state.sources.add(`terms/${route.panel}`);
  }
  if (route.page === "lab") {
    const work = labWork(route.id);
    if (state.labWorkId !== work.id) {
      state.labOverlay = false;
      state.labObservationOpen = false;
    }
    state.labWorkId = work.id;
  }
}

function addressTarget(route) {
  const { page, id, panel } = route;
  if (!id) return null;
  if (page === "life") return document.getElementById(`life-period-${id}`);
  if (page === "journal") return document.getElementById(panel ? `journal-entry-${id}-${panel}` : `journal-group-${id}`);
  if (page === "sources") {
    const target = panel ? `term-${panel}` : `source-${id}`;
    return document.getElementById(target)?.querySelector("summary");
  }
  if (page === "timeline" && id === "open") return main.querySelector(`[data-event="${CSS.escape(panel)}"]`);
  if (page === "work" && panel === "observe") return main.querySelector(".work-original-reading > summary, .observe-lab h2");
  return null;
}

function render({ control = null, focus = null, images, translation, revisit = false } = {}) {
  const number = ++renderNumber;
  const previousScrollY = window.scrollY;
  const controlY = control ? main.querySelector(control)?.getBoundingClientRect().top : null;
  const route = parseRoute();
  const routeChanged = state.routeKey !== null && state.routeKey !== route.key;
  const routeOpened = state.routeKey === null || routeChanged;
  const pending = routeOpened ? null : pendingWorks(main);
  cancelSelection?.();
  cancelSelection = null;
  const returning = routeOpened ? positions.enter(state, route, backToGallery) : null;
  backToGallery = false;
  if (routeOpened && !returning) selectAddress(route);
  if (!routeOpened && route.page === "work") state.workReadingOpen = main.querySelector(".work-original-reading")?.open ?? false;
  state.route = route.page;
  state.routeKey = route.key;
  setTheme(route.page);
  renderChrome();
  updateHeaderInset();
  if (route.page === "missing") main.innerHTML = renderMissing(route);
  else if (route.page === "home") main.innerHTML = renderHome();
  else if (route.page === "studio") main.innerHTML = renderStudio();
  else if (route.page === "exhibition") main.innerHTML = renderExhibition();
  else if (route.page === "lab") mountViewing(main, renderMuseumLab(route.id), images);
  else if (route.page === "compare") mountViewing(main, renderComparison(studyView(), route.id, route.panel, state.comparisonMode), images);
  else if (route.page === "writing") main.innerHTML = renderWriting(studyView());
  else if (route.page === "notebooks") main.innerHTML = renderNotebooks(studyView());
  else if (route.page === "life") main.innerHTML = renderLife();
  else if (route.page === "works") main.innerHTML = renderWorks();
  else if (route.page === "timeline") main.innerHTML = renderTimeline(route.panel ? null : route.id);
  else if (route.page === "journal") main.innerHTML = renderJournal(route.id);
  else if (route.page === "sources") main.innerHTML = renderSources();
  else main.innerHTML = renderWork(route.id);
  if ([...studioRoutes, ...studyRoutes].includes(route.page)) main.insertAdjacentHTML("afterbegin", renderStudioNav(route.page));
  if (storage.problem(favoriteKey) && storage.problem("delacroix-language")) {
    main.insertAdjacentHTML("afterbegin", `<p class="storage-warning storage-notice" role="status">${e(label("saveBlocked"))}</p>`);
  } else if (storage.problem(favoriteKey) === "damaged" && route.page === "home") {
    main.insertAdjacentHTML("afterbegin", savedWarning());
  }
  const pendingSearchTarget = state.pendingSearchTarget;
  state.pendingSearchTarget = null;
  bindPageEvents();
  bindMuseumLab(pending);
  bindComparison(pending);
  applyWidowProtection();
  bindPeriodRails();
  const pageHeading = main.querySelector("h1");
  if (pageHeading) {
    pageHeading.tabIndex = -1;
    const archiveName = museumUi[state.lang].museumName;
    document.title = `${pageHeading.textContent.replace(/\s+/g, " ").trim()} | ${archiveName}`;
  }
  const target = pendingSearchTarget ? document.getElementById(pendingSearchTarget)
    : focus ? main.querySelector(focus)
    : (routeOpened || revisit) && !returning && !control ? addressTarget(route) : null;
  if (routeOpened) analytics.track("archive_route_opened", { contentId: route.key, interactionSource: routeChanged ? "route_change" : "initial_load" });

  // Do this synchronously to avoid flashing the top of a long list. Repeat
  // after layout only for the current render, never after a subsequent click.
  function position() {
    if (number !== renderNumber) return;
    if (target) {
      if (!target.matches("button,summary,a,textarea,input,select")) target.tabIndex = -1;
      target.focus({ preventScroll: true });
      target.scrollIntoView({ block: focus ? "nearest" : "start", behavior: "instant" });
    } else if (control && Number.isFinite(controlY)) {
      const next = main.querySelector(control);
      if (!next) return;
      next.focus({ preventScroll: true });
      window.scrollBy({ top: next.getBoundingClientRect().top - controlY, behavior: "instant" });
      const { top, bottom } = next.getBoundingClientRect();
      if (next.matches("[data-tab], [data-period], [data-journal]") &&
          (top < header.offsetHeight || bottom > innerHeight)) {
        next.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "instant" });
      }
    } else if (returning) {
      positions.restore(returning);
    } else if (translation) {
      positions.restoreTranslation(translation);
    } else {
      if (routeChanged || revisit) pageHeading?.focus({ preventScroll: true });
      window.scrollTo({ top: routeOpened || revisit ? 0 : previousScrollY, behavior: "instant" });
    }
  }
  position();
  if (returning || control || target || translation) {
    // A new keystroke or click can move focus before the next frame. Respect it.
    const initialFocus = document.activeElement;
    requestAnimationFrame(() => {
      if (document.activeElement === initialFocus) position();
    });
  }
}

function bindPageEvents() {
  main.querySelectorAll("[data-copy-route]").forEach((button) => button.addEventListener("click", copyPublicAddress));
  main.querySelector("[data-search-again]")?.addEventListener("click", () => document.querySelector("#search-trigger").click());
  main.querySelectorAll("[data-route]").forEach((button) => button.addEventListener("click", () => {
    backToGallery = button.classList.contains("work-back");
    routeTo(button.dataset.route);
  }));
  document.querySelectorAll("[data-period]").forEach((button) => button.addEventListener("click", () => {
    const key = button.dataset.scope === "timeline" ? "timelinePeriod" : "lifePeriod";
    state[key] = button.dataset.period;
    if (key === "timelinePeriod") state.expandedEvent = null;
    selectInPlace(`${key === "timelinePeriod" ? "timeline/period" : "life"}/${state[key]}`);
    storage.setItem(`delacroix-${button.dataset.scope}-period`, state[key]);
    render({ control: `[data-period="${CSS.escape(button.dataset.period)}"]` });
  }));
  document.querySelectorAll("[data-open-timeline]").forEach((button) => button.addEventListener("click", () => {
    state.timelinePeriod = button.dataset.openTimeline;
    storage.setItem("delacroix-timeline-period", state.timelinePeriod);
    routeTo("timeline", `period/${state.timelinePeriod}`);
  }));
  document.querySelectorAll("[data-event]").forEach((button) => button.addEventListener("click", () => {
    state.expandedEvent = state.expandedEvent === button.dataset.event ? null : button.dataset.event;
    selectInPlace(state.expandedEvent ? `timeline/open/${state.expandedEvent}` : `timeline/period/${state.timelinePeriod}`);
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
  main.querySelectorAll(".gallery-toolbar select").forEach(wrapSelection);
  main.querySelector("[data-subject-filter]")?.addEventListener("change", ({ currentTarget }) => {
    state.workFilter = currentTarget.value;
    render({ control: "[data-subject-filter]" });
  });
  main.querySelector("[data-medium-filter]")?.addEventListener("change", ({ currentTarget }) => {
    state.mediumFilter = currentTarget.value;
    render({ control: "[data-medium-filter]" });
  });
  main.querySelector("[data-reset-filters]")?.addEventListener("click", () => {
    state.workFilter = "all";
    state.mediumFilter = "all";
    render({ control: matchMedia("(max-width: 620px)").matches ? "[data-subject-filter]" : '[data-filter="all"]' });
  });
  document.querySelectorAll("[data-work]").forEach((button) => button.addEventListener("click", () => routeTo("work", button.dataset.work)));
  const tabs = [...main.querySelectorAll("[data-tab]")];
  tabs.forEach((button, index) => {
    button.addEventListener("click", () => {
      state.detailTab = button.dataset.tab;
      render({ control: `[data-tab="${CSS.escape(button.dataset.tab)}"]` });
    });
    button.addEventListener("keydown", (event) => {
      const next = { ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: tabs.length - 1 }[event.key];
      if (!Number.isInteger(next) || event.metaKey || event.altKey || event.ctrlKey) return;
      event.preventDefault();
      tabs[(next + tabs.length) % tabs.length].click();
    });
  });
  document.querySelectorAll("[data-journal]").forEach((button) => button.addEventListener("click", () => {
    state.journalPeriod = button.dataset.journal;
    storage.setItem("delacroix-journal-period", state.journalPeriod);
    selectInPlace(`journal/${state.journalPeriod}`);
    render({ control: `[data-journal="${CSS.escape(button.dataset.journal)}"]` });
  }));
  main.querySelectorAll(".source-record, .term-index, [data-term]").forEach((record) => {
    record.addEventListener("toggle", () => {
      if (!record.isConnected || state.route !== "sources") return;
      const id = record.dataset.term ? `terms/${record.dataset.term}` : record.id.slice("source-".length);
      if (state.sources.has(id) === record.open) return;
      if (record.open) {
        state.sources.add(id);
      } else {
        state.sources.delete(id);
        if (id === "terms") {
          record.querySelectorAll("[data-term][open]").forEach((entry) => {
            state.sources.delete(`terms/${entry.dataset.term}`);
            entry.open = false;
          });
        }
      }
      const active = [...state.sources].at(-1);
      selectInPlace(active ? `sources/${active}` : "sources");
    });
  });
  document.querySelectorAll("[data-save]").forEach((button) => button.addEventListener("click", () => {
    const id = button.dataset.save;
    state.saved.has(id) ? state.saved.delete(id) : state.saved.add(id);
    if (storage.saveFavorites(state.saved)) confirmedFavorites = new Set(state.saved);
    render({ control: `[data-save="${CSS.escape(id)}"]` });
  }));
  document.querySelectorAll("[data-observe-task]").forEach((button) => button.addEventListener("click", () => {
    state.observeTask = button.dataset.observeTask;
    state.observeMode = state.observeTask;
    state.observeStep = "operate";
    render({ focus: ".experiment-question" });
  }));
  document.querySelectorAll("[data-observe-next]").forEach((button) => button.addEventListener("click", () => {
    state.observeStep = button.dataset.observeNext;
    if (state.observeStep === "conclusion") analytics.track("viewing_task_completed", { contentId: parseRoute().id, interactionSource: state.observeTask || "unknown" });
    render({ focus: state.observeStep === "observe" ? ".experiment-question" : ".experiment-conclusion .section-label" });
  }));
  document.querySelectorAll("[data-observe-reset]").forEach((button) => button.addEventListener("click", () => {
    state.observeTask = null;
    state.observeMode = "color";
    state.observeStep = "choose";
    render({ focus: ".experiment-task-list button" });
  }));
  bindNote();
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
  bindArtworkRecovery(main, label);
}

function studyView() {
  return { e, text, label, localizedDate, lang: state.lang, museum: museumUi[state.lang], design: designCopy[state.lang], collection: collectionUi[state.lang] };
}

function bindComparison(pending) {
  const form = main.querySelector("[data-comparison-pair]");
  if (!form) return;
  cancelSelection = bindSelector(form, {
    label, imageFor, pending,
    apply: (ids, images) => submitViewingRoute(comparisonHref(ids), '.comparison-form [type="submit"]', images),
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
    || button.closest(".lab-figure")?.querySelector("[data-lab-display]")?.dataset.labDisplay || "colour";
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
        id: period.id,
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
        id: group.id,
        type: types.journalGroup,
        journalPeriod: group.id,
        targetId: `journal-group-${group.id}`,
      },
      ...group.entries.map((entry, index) => ({
        route: "journal",
        title: `${localizedJournalDate(entry.date)} · ${text(entry.heading)}`,
        context: `${group.date} · ${text(group.title)}`,
        keywords: `${entry.sourceExcerpt} ${text(entry.translation)} ${text(entry.reading)} ${text(entry.meaning)}`,
        id: `${group.id}/${index}`,
        type: types.journalEntry,
        journalPeriod: group.id,
        targetId: `journal-entry-${group.id}-${index}`,
      })),
    ]),
    ...Object.entries(glossary).map(([id, term]) => ({
      route: "sources",
      id: `terms/${id}`,
      title: text(term.name),
      context: text(term.definition),
      aliases: Object.values(term.name),
      type: label("glossaryGroup"),
    })),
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
      keywords: `${text(work.summary)} ${text(work.overview) || ""} ${text(work.analysis)} ${text(work.context) || ""} ${text(work.collection)}`,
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
    : `<p>${e(t.searchNone)}</p><button class="line-button" type="button" data-search-route="works" data-search-target="gallery-title">${e(label("browse"))}</button>`;
  searchResults.querySelectorAll("[data-search-route]").forEach((button) => button.addEventListener("click", () => {
    state.pendingSearchTarget = button.dataset.searchTarget || null;
    if (state.pendingSearchTarget === "gallery-title") {
      state.workFilter = "all";
      state.mediumFilter = "all";
    }
    searchDialog.close();
    routeTo(button.dataset.searchRoute, button.dataset.searchId || "", true);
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
  const translation = positions.translationAnchor(addressTarget(parseRoute()));
  state.lang = button.dataset.lang;
  if (state.route !== "missing") storage.setItem("delacroix-language", state.lang);
  render({ translation });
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
  searchInput.focus();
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
  if (open) nav.querySelector(".room-link")?.focus();
});

function submitViewingRoute(target, control, images) {
  if (target === window.location.hash) return;
  state.viewSubmit = { target, control, images };
  window.location.hash = target;
}

window.addEventListener("hashchange", () => {
  const changed = state.viewSubmit?.target === window.location.hash ? state.viewSubmit : undefined;
  state.viewSubmit = null;
  render(changed);
});
window.addEventListener("online", renderChrome);
window.addEventListener("offline", renderChrome);
document.addEventListener("keydown", (event) => {
  if (event.isComposing) return;
  if (event.key === "Escape" && searchDialog.open) {
    // A search input otherwise consumes the first Escape to erase its value.
    event.preventDefault();
    searchDialog.close();
    return;
  }
  if (event.key === "/" && !searchDialog.open && !imageDialog.open && !event.metaKey && !event.ctrlKey && !event.altKey && !["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement.tagName)) {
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
