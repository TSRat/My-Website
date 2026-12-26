// Each browser history entry receives an opaque token. Positions, filters and
// reader controls live only in this document, never in the URL or local storage.
export function createReadingPositions(main) {
  const visits = new Map();
  let token;
  let lastGallery;
  let clicked = null;
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  main.addEventListener("click", (event) => {
    clicked = event.target.closest("a[href], button, summary");
  }, true);

  function locator(node) {
    if (!node || !main.contains(node)) return null;
    for (const key of ["work", "event", "period", "journal", "openTimeline", "tab", "save", "enlarge"]) {
      if (node.dataset[key]) return { selector: `[data-${key.replace(/[A-Z]/g, (c) => "-" + c.toLowerCase())}="${CSS.escape(node.dataset[key])}"]` };
    }
    if (node.id) return { selector: `#${CSS.escape(node.id)}` };
    if (node.matches("summary") && node.parentElement.id) return { selector: `#${CSS.escape(node.parentElement.id)} > summary` };
    if (node.matches("a[href]")) {
      const selector = `a[href="${CSS.escape(node.getAttribute("href"))}"]`;
      return { selector, index: [...main.querySelectorAll(selector)].indexOf(node) };
    }
    return null;
  }

  function snapshot(state) {
    const focus = main.contains(document.activeElement) && document.activeElement !== main
      ? document.activeElement : clicked;
    const anchor = locator(focus);
    const { top, bottom } = anchor ? focus.getBoundingClientRect() : {};
    const visible = anchor && bottom > document.querySelector("#site-header").offsetHeight && top < window.innerHeight;
    const { workFilter, mediumFilter, lifePeriod, timelinePeriod, expandedEvent, journalPeriod, sources,
      detailTab, observeTask, observeStep, observeMode, labWorkId, labOverlay, labMode, labObservationOpen, comparisonMode } = state;
    return {
      key: state.routeKey, anchor: visible ? { ...anchor, top } : null, scroll: window.scrollY,
      controls: { workFilter, mediumFilter, lifePeriod, timelinePeriod, expandedEvent, journalPeriod, sources: new Set(sources),
        detailTab, observeTask, observeStep, observeMode, labWorkId, labOverlay, labMode, labObservationOpen, comparisonMode,
        workReadingOpen: Boolean(main.querySelector(".work-original-reading")?.open) },
    };
  }

  function enter(state, route, backToGallery) {
    if (token) {
      const previous = snapshot(state);
      visits.set(token, previous);
      if (state.route === "works") lastGallery = previous;
      if (visits.size > 100) visits.delete(visits.keys().next().value);
    }
    clicked = null;
    const recorded = visits.get(history.state?.museumToken);
    const returning = recorded?.key === route.key ? recorded : backToGallery && route.page === "works" ? lastGallery : null;
    token = recorded?.key === route.key ? history.state.museumToken : performance.now().toString(36);
    history.replaceState({ ...history.state, museumToken: token }, "");
    if (returning) Object.assign(state, returning.controls);
    return returning;
  }

  function restore(previous) {
    const { anchor } = previous;
    const node = anchor && main.querySelectorAll(anchor.selector)[anchor.index || 0];
    if (node) {
      node.focus({ preventScroll: true });
      window.scrollBy({ top: node.getBoundingClientRect().top - anchor.top, behavior: "instant" });
    } else {
      window.scrollTo({ top: previous.scroll, behavior: "instant" });
      main.focus({ preventScroll: true });
    }
  }

  // Language changes reflow headings and captions before the reader's place.
  // Keep the nearest visible item in place without stealing keyboard focus.
  function translationAnchor(preferred) {
    if (window.scrollY === 0) return null;
    const header = document.querySelector("#site-header");
    const candidates = main.querySelectorAll(
      ".source-record > summary, .term-index summary, .journal-entry-card, .journal-reading, .period-detail, [data-work], [data-event], [id^=event-evidence-], [role=tabpanel]:not([hidden])"
    );
    const origin = header.offsetHeight;
    if (preferred) {
      const { top, bottom } = preferred.getBoundingClientRect();
      const anchor = locator(preferred);
      if (anchor && top >= origin - 76 && top < innerHeight && bottom > origin) {
        return { ...anchor, offset: Math.max(12, top - origin) };
      }
    }
    for (const node of candidates) {
      const { top } = node.getBoundingClientRect();
      if (top < origin - 2 || top >= window.innerHeight) continue;
      const anchor = locator(node);
      if (anchor) return { ...anchor, offset: top - origin };
    }
    return null;
  }

  function restoreTranslation({ selector, offset }) {
    const node = main.querySelector(selector);
    if (!node) return;
    const inset = document.querySelector("#site-header").offsetHeight;
    const target = inset + Math.max(0, Math.min(offset, innerHeight - inset - 48));
    window.scrollBy({ top: node.getBoundingClientRect().top - target, behavior: "instant" });
  }

  return { enter, restore, translationAnchor, restoreTranslation };
}
