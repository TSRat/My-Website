// Optional integration suite. Run after build:delacroix with Playwright and
// Chrome available. Requests use the generated mirror in isolated contexts.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { after, test } from "node:test";

const { chromium } = createRequire(import.meta.url)("playwright");
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || "chrome" });
after(() => browser.close());

const mirror = fileURLToPath(new URL("../DELACROIX-ARCHIVE/", import.meta.url));
const base = "https://museum.invalid/My-Website/DELACROIX-ARCHIVE/";
const liberty = "liberty-leading-people";

async function visit(t, route, { language = "zh", width = 390, init } = {}) {
  const page = await browser.newPage({
    viewport: { width, height: width < 380 ? 568 : 844 },
    reducedMotion: "reduce", isMobile: width < 600, hasTouch: width < 600,
  });
  page.setDefaultTimeout(6000);
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  t.after(async () => {
    await page.close();
    assert.deepEqual(errors, []);
  });
  await page.route("**/*", request => {
    const url = request.request().url().split(/[?#]/)[0];
    if (!url.startsWith(base)) return request.abort();
    const path = resolve(mirror, decodeURIComponent(url.slice(base.length) || "index.html"));
    if (!path.startsWith(resolve(mirror) + sep)) return request.abort();
    return request.fulfill({ path });
  });
  if (language !== "zh") await page.addInitScript(code => localStorage.setItem("delacroix-language", code), language);
  if (init) await page.addInitScript(init);
  await page.goto(base + "#/" + route);
  await page.locator("main h1").first().waitFor();
  return page;
}

function focused(locator) {
  return locator.evaluate(el => document.activeElement === el);
}

test("bad identifiers do not open another work or change storage", async t => {
  const page = await visit(t, "lab/unknown", {
    init: () => {
      window.writes = [];
      Storage.prototype.setItem = key => window.writes.push(key);
    },
  });
  for (const route of ["lab/unknown", "work/unknown", "timeline/open/unknown", "sources/unknown"]) {
    await page.goto(base + "#/" + route);
    await page.locator(".missing-actions").waitFor();
    assert.equal(await page.locator("[data-save],#research-note,[data-enlarge]").count(), 0);
  }
  assert.deepEqual(await page.evaluate(() => window.writes), []);
  await page.click('.missing-actions a[href="#/works"]');
  await page.locator(".work-card").last().waitFor();
  assert.equal(await page.locator(".work-card").count(), 56);
});

test("storage access denied does not prevent reading", async t => {
  const page = await visit(t, "", {
    init: () => Object.defineProperty(window, "localStorage", {
      get() { throw new DOMException("blocked", "SecurityError"); },
    }),
  });
  await page.locator(".storage-warning").waitFor();
  await page.goto(base + "#/works");
  await page.locator(".work-card").last().waitFor();
  assert.equal(await page.locator(".work-card").count(), 56);
});

test("corrupt favourites and write failure leave the original note and draft intact", async t => {
  const page = await visit(t, "work/" + liberty + "/observe", {
    init: () => {
      localStorage.setItem("delacroix-saved", "[broken");
      localStorage.setItem("delacroix-note-liberty-leading-people", "before");
      Storage.prototype.setItem = () => { throw new DOMException("full", "QuotaExceededError"); };
    },
  });
  await page.locator(".storage-warning").waitFor();
  await page.locator("[data-observe-task]").first().click();
  await page.click("[data-observe-next]");
  const note = page.locator("#research-note");
  assert.equal(await note.inputValue(), "before");
  await note.fill("draft");
  await page.click("[data-note-save]");
  assert.ok(await focused(page.locator("[data-note-cancel]")));
  await page.click("[data-note-confirm]");
  assert.match(await page.innerText("#note-status"), /无法确认笔记是否已保存/);
  assert.equal(await note.inputValue(), "draft");
  assert.deepEqual(await page.evaluate(() => [
    localStorage.getItem("delacroix-saved"),
    localStorage.getItem("delacroix-note-liberty-leading-people"),
  ]), ["[broken", "before"]);
});

for (const [language, width] of [["zh", 1440], ["en", 390], ["fr", 320]]) {
  test(language + " keeps keyboard focus and position across artwork, zoom and return", async t => {
    const page = await visit(t, "works", { language, width });
    const card = page.locator('[data-work="goetz-writing-memoirs"]');
    const y = () => card.evaluate(el => el.getBoundingClientRect().top);
    for (const back of [true, false]) {
      await card.focus();
      await card.evaluate(el => el.scrollIntoView({ block: "center" }));
      const before = await y();
      await page.keyboard.press("Enter");
      const zoom = page.locator("[data-enlarge]").first();
      await zoom.focus();
      await page.keyboard.press("Enter");
      await page.locator("#image-dialog-image").waitFor();
      await page.keyboard.press("Escape");
      assert.ok(await focused(zoom));
      if (back) await page.goBack();
      else await page.click(".work-back");
      await card.waitFor();
      await page.waitForSelector('[data-work="goetz-writing-memoirs"]:focus');
      assert.ok(Math.abs(await y() - before) < 2);
    }
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth));
    assert.equal(await page.getAttribute(".portfolio-home-link", "href"), "../THE-LIVING-ATLAS/");
  });
}

test("a chapter citation opens its source and returns to the same link", async t => {
  const page = await visit(t, "life/1848-1857");
  const link = page.locator(".evidence-link").first();
  const route = await link.getAttribute("href");
  assert.ok(route.startsWith("#/sources/"));
  await link.click();
  await page.locator("#source-" + route.split("/").at(-1) + "[open] > summary").waitFor();
  await page.goBack();
  await page.waitForSelector(".evidence-link:focus");
  assert.ok(await focused(link));
});

for (const route of ["lab", "compare"]) {
  test(route + " keeps the selected image mode when zooming and closing", async t => {
    const page = await visit(t, route, { language: "fr", width: 320 });
    // A 320px window can leave only 303px when a vertical scroll bar occupies space.
    for (const width of [303, 351, 320]) {
      await page.setViewportSize({ width, height: 568 });
      const geometry = await page.evaluate(async () => {
        await document.fonts.ready;
        const root = document.documentElement;
        const labels = [...document.querySelectorAll(".work-choice")];
        window.scrollTo({ left: 200, behavior: "instant" });
        const brand = document.querySelector(".site-header .brand").getBoundingClientRect();
        const menu = document.querySelector(".menu-toggle").getBoundingClientRect();
        return {
          visible: root.clientWidth, content: root.scrollWidth, offset: window.scrollX, fields: labels.length,
          singleRow: Math.abs(brand.top - menu.top) < 1 && menu.width >= 44 && menu.height >= 44
        };
      });
      assert.equal(geometry.fields, route === "compare" ? 2 : 1);
      assert.equal(geometry.content, geometry.visible);
      assert.equal(geometry.offset, 0);
      assert.ok(geometry.singleRow, "menu and brand should share a row at width " + width);
    }
    const zoom = page.locator("[data-enlarge]").last();
    for (const mode of ["grayscale", "colour"]) {
      const radio = page.locator('input[type="radio"][value="' + mode + '"]');
      await radio.check();
      await zoom.click();
      const enlarged = page.locator("#image-dialog-image");
      await enlarged.waitFor();
      const expected = mode === "colour" ? "none" : "grayscale(1)";
      assert.equal(await enlarged.evaluate(img => getComputedStyle(img).filter), expected);
      await page.keyboard.press("Escape");
      assert.ok(await focused(zoom));
      assert.ok(await radio.isChecked());
      assert.equal(await page.locator("[data-displayed]").last().evaluate(img => getComputedStyle(img).filter), expected);
    }
  });

  test(route + " retains the displayed work on error and allows retry", async t => {
    const page = await visit(t, route, { language: "fr", width: 320 });
    const original = page.url();
    const shown = page.locator("[data-displayed]").first();
    const current = () => shown.evaluate(img => [img.alt, img.dataset.displayed]);
    const before = await current();
    const form = page.locator("form:has(select)").last();
    const apply = form.locator("[type=submit]");
    await form.locator("select").first().selectOption("nohant-garden");
    await page.waitForSelector('form[data-phase="pending"]');
    await page.route("**/*nohant*", request => request.abort());
    await apply.click();
    await page.waitForSelector('form[data-phase="error"]');
    assert.deepEqual(await current(), before);
    assert.equal(page.url(), original);
    await page.unroute("**/*nohant*");
    await apply.click();
    await page.waitForSelector('[data-displayed="nohant-garden"]');
    assert.match((await current())[0], /Nohant/);
    assert.ok(await shown.evaluate(img => img.naturalWidth > 0));
    assert.ok(await focused(apply));
  });
}

test("protected Chinese line endings retain the typography of the journal excerpt", async t => {
  const page = await visit(t, "journal");
  const excerpt = page.locator(".journal-entry-card blockquote").first();
  const typography = await excerpt.evaluate(el => {
    const style = node => {
      const { color, fontFamily, fontSize, fontStyle, fontWeight, lineHeight } = getComputedStyle(node);
      return { color, fontFamily, fontSize, fontStyle, fontWeight, lineHeight };
    };
    return { block: style(el), endings: [...el.querySelectorAll(".no-widow")].map(style) };
  });
  assert.ok(typography.endings.length > 0);
  for (const ending of typography.endings) assert.deepEqual(ending, typography.block);
});

test("a biography chapter only introduces works when it has linked objects", async t => {
  const page = await visit(t, "life/1798-1815");
  await page.waitForSelector("#life-period-1798-1815 .chapter-evidence .evidence-link");
  assert.equal(await page.locator(".chapter-works").count(), 0);
  await page.locator('[data-period="1816-1831"]').click();
  await page.waitForSelector("#life-period-1816-1831 .chapter-works [data-work]");
  assert.equal(await page.locator(".chapter-works h3").count(), 1);
});

async function openNote(page) {
  await page.locator("[data-observe-task]").first().click();
  await page.click("[data-observe-next]");
  return page.locator("#research-note");
}

function failFirstNoteReadback() {
  const { setItem, getItem } = Storage.prototype;
  const note = "delacroix-note-liberty-leading-people";
  let interrupt = false, once = true;
  Storage.prototype.setItem = function (key, value) {
    setItem.call(this, key, value);
    if (key === note && once) { interrupt = true; once = false; }
  };
  Storage.prototype.getItem = function (key) {
    if (interrupt && key === note) {
      interrupt = false;
      throw new DOMException("read failed", "SecurityError");
    }
    return getItem.call(this, key);
  };
}

test("a successful write followed by a failed read is reported as unconfirmed", async t => {
  const page = await visit(t, "work/" + liberty + "/observe", {
    init: failFirstNoteReadback,
  });
  const note = await openNote(page);
  await note.fill("written but not yet confirmed");
  await page.click("[data-note-save]");
  assert.match(await page.innerText("#note-status"), /无法确认笔记是否已保存/);
  assert.equal(await page.evaluate(() => localStorage.getItem("delacroix-note-liberty-leading-people")), await note.inputValue());
  await page.click("[data-note-save]");
  assert.doesNotMatch(await page.innerText("#note-status"), /无法确认/);
});

for (const action of ["cancel", "failed", "confirmed"]) {
  test("a cleared note remains discoverable until deletion is confirmed: " + action, async t => {
    const page = await visit(t, "work/" + liberty + "/observe", {
      init: () => localStorage.setItem("delacroix-note-liberty-leading-people", "last confirmed"),
    });
    const note = await openNote(page);
    assert.equal(await note.inputValue(), "last confirmed");
    await note.fill("");
    assert.equal(await note.inputValue(), "");
    await page.click("[data-note-save]");
    if (action === "failed") {
      await page.evaluate(() => {
        Storage.prototype.setItem = () => { throw new DOMException("quota", "QuotaExceededError"); };
      });
    }
    await page.click(action === "cancel" ? "[data-note-cancel]" : "[data-note-confirm]");
    const saved = await page.evaluate(() => localStorage.getItem("delacroix-note-liberty-leading-people"));
    assert.equal(saved, action === "confirmed" ? "" : "last confirmed");
    await page.goto(base + "#/works");
    await page.selectOption("[data-subject-filter]", "local");
    await page.waitForSelector('[data-filter="local"][aria-pressed=true]', { state: "attached" });
    assert.equal(await page.locator(".work-card").count(), action === "confirmed" ? 0 : 1);
    if (action !== "confirmed") {
      assert.match(await page.innerText(".work-local-states"), /草稿未保存/);
      assert.equal(await page.locator('[data-work="' + liberty + '"]').count(), 1);
    }
  });
}

for (const other of ["greece-missolonghi", "barque-dante"]) {
  test("lab history restores the guide and tone of each image after visiting " + other, async t => {
    const page = await visit(t, "lab/" + liberty);
    const toggle = page.locator("[data-lab-toggle]");
    const drawing = async () => {
      await page.waitForSelector("[data-lab-guide][width='1000']");
      return page.locator("[data-lab-guide]").evaluate(el => el.toDataURL());
    };
    await page.check('input[value="grayscale"]');
    await toggle.click();
    const first = await drawing();
    await page.selectOption(".lab-work-picker select", other);
    await page.click('.lab-work-picker [type="submit"]');
    const secondImage = '[data-displayed="' + other + '"]';
    await page.waitForSelector(secondImage);
    const guided = other === "barque-dante";
    assert.equal(await toggle.count(), Number(guided));
    if (guided) await toggle.click();
    const second = guided ? await drawing() : null;
    assert.notEqual(first, second);
    await page.check('input[value="colour"]');
    await page.goBack();
    await page.waitForSelector('[data-displayed="' + liberty + '"]');
    assert.equal(await toggle.getAttribute("aria-pressed"), "true");
    assert.equal(await page.getAttribute("[data-lab-display]", "data-lab-display"), "grayscale");
    assert.ok(await drawing() === first);
    await page.goForward();
    await page.waitForSelector(secondImage);
    assert.equal(await page.getAttribute("[data-lab-display]", "data-lab-display"), "colour");
    assert.equal(await toggle.count(), Number(guided));
    if (guided) assert.ok(await drawing() === second);
  });
}

test("a searched glossary definition leads to an event and returns to its link", async t => {
  const page = await visit(t, "sources");
  await page.click("#search-trigger");
  await page.fill("#global-search", "巴黎沙龙");
  await page.click('[data-search-id="terms/salon"]');
  const term = page.locator("#source-terms[open] #term-salon[open]");
  await term.waitFor();
  assert.ok(page.url().endsWith("#/sources/terms/salon"));
  const event = term.locator("a").first();
  const path = await event.getAttribute("href");
  await event.scrollIntoViewIfNeeded();
  await event.focus();
  await page.keyboard.press("Enter");
  await page.waitForURL(base + path);
  await page.waitForSelector(".timeline-direct-header .page-title");
  await page.goBack();
  await term.waitFor();
  await page.waitForSelector("#term-salon a:focus");
  assert.ok(await focused(event));
});

test("rapid keyboard use keeps focus on a search result and can revisit the same definition", async t => {
  const selector = '#term-salon > summary';
  const page = await visit(t, "sources/terms/salon");
  for (const view of [
    page,
    await visit(t, "sources/terms/salon", { language: "fr", width: 320 }),
    await visit(t, "sources/terms/salon", { language: "en", width: 390 }),
  ]) {
    await view.waitForSelector(selector + ':focus');
    await view.evaluate(() => document.fonts.ready.then(() => {}));
    // An edge of the preceding target used to peek out below the sticky header.
    const bounds = await view.locator(selector).evaluate(active => {
      const header = document.querySelector(".site-header").getBoundingClientRect();
      const previous = active.parentElement.previousElementSibling.querySelector("summary").getBoundingClientRect();
      const box = active.getBoundingClientRect();
      return { previous: previous.bottom - header.bottom, top: box.top - header.bottom, height: box.height };
    });
    assert.ok(bounds.previous <= 0 && bounds.top >= 0 && bounds.height >= 44, JSON.stringify(bounds));
    await view.keyboard.press("Shift+Tab");
    await view.keyboard.press("Tab");
    assert.ok(await focused(view.locator(selector)));
  }
  await page.evaluate(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
    document.querySelector("#search-trigger").click();
    const input = document.querySelector("#global-search");
    input.value = "巴黎沙龙";
    input.dispatchEvent(new Event("input"));
    document.querySelector('[data-search-id="terms/salon"]').focus();
  });
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => resolve())));
  assert.ok(await focused(page.locator('[data-search-id="terms/salon"]')));
  await page.keyboard.press("Enter");
  await page.waitForSelector(selector + ':focus');
  const box = await page.locator(selector).boundingBox();
  assert.ok(box.y > 0 && box.y + box.height < page.viewportSize().height);
});

for (const change of ["clear", "revise", "conflict"]) {
  test("a new draft after an unconfirmed write is protected: " + change, async t => {
    const page = await visit(t, "work/" + liberty + "/observe", { init: failFirstNoteReadback });
    const note = await openNote(page);
    const saved = () => page.evaluate(() => localStorage.getItem("delacroix-note-liberty-leading-people"));
    const guarded = () => page.evaluate(() => !window.dispatchEvent(new Event("beforeunload", { cancelable: true })));
    const next = change === "clear" ? "" : "revised";
    await note.fill("first copy");
    await page.click("[data-note-save]");
    assert.match(await page.innerText("#note-status"), /无法确认/);
    assert.equal(await saved(), "first copy");
    await note.fill(next);
    assert.equal(await guarded(), true);
    await page.goto(base + "#/works");
    await page.selectOption("[data-subject-filter]", "local");
    await page.waitForSelector('[data-filter="local"][aria-pressed=true]', { state: "attached" });
    assert.match(await page.innerText(".work-local-states"), /草稿未保存/);
    await page.goto(base + "#/work/" + liberty + "/observe");
    assert.equal(await (await openNote(page)).inputValue(), next);
    if (change === "conflict") {
      await page.evaluate(() => localStorage.setItem("delacroix-note-liberty-leading-people", "other tab"));
      await page.click("[data-note-save]");
      assert.match(await page.innerText("#note-status"), /无法确认/);
      assert.equal(await page.isVisible(".note-confirm"), false);
      assert.equal(await guarded(), true);
      assert.equal(await saved(), "other tab");
      assert.equal(await note.inputValue(), next);
      return;
    }
    await page.click("[data-note-save]");
    assert.equal(await page.isVisible(".note-confirm"), true);
    assert.equal(await page.innerText(".note-confirm blockquote"), "first copy");
    await page.click("[data-note-cancel]");
    assert.equal(await guarded(), true);
    assert.equal(await saved(), "first copy");
    await page.click("[data-note-save]");
    await page.click("[data-note-confirm]");
    assert.equal(await guarded(), false);
    assert.equal(await saved(), next);
    await page.reload();
    assert.equal(await (await openNote(page)).inputValue(), next);
  });
}
