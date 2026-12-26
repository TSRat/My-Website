// Keep the visible artworks, captions and URL together until the entire new selection decodes.
const fields = (form) => [...form.querySelectorAll("select")];
const selectedIds = (form) => fields(form).map((select) => select.value);
const displayedImages = (root) => [...root.querySelectorAll("img[data-displayed]")];

export function pendingWorks(root) {
  const form = root.querySelector("[data-lab-work], [data-comparison-pair]");
  if (form?.dataset.changed === "true") return selectedIds(form);
  return null;
}

export function mountViewing(root, html, decoded = new Map()) {
  const template = document.createElement("template");
  template.innerHTML = html;
  // Use the live document for the image handoff. Adopting an image into a
  // template's inert document can start a second request after a successful load.
  const fragment = document.importNode(template.content, true);
  for (const placeholder of displayedImages(fragment)) {
    const ready = decoded.get(placeholder.dataset.displayed);
    if (!ready) continue;
    for (const { name, value } of placeholder.attributes) {
      if (name !== "src") ready.setAttribute(name, value);
    }
    placeholder.replaceWith(ready);
  }
  root.replaceChildren(fragment);
}

// Native menus and keyboard interaction, with a visible caption that can wrap.
export function wrapSelection(select) {
  const field = document.createElement("span");
  field.className = "work-choice";
  const title = document.createElement("span");
  title.setAttribute("aria-hidden", "true");
  select.before(field);
  field.append(title, select);
  title.textContent = select.selectedOptions[0].textContent;
  return title;
}

export function bindSelector(form, { label, imageFor, pending, apply }) {
  const selects = fields(form);
  const submit = form.querySelector('[type="submit"]');
  const initial = selectedIds(form);
  const applyText = submit.textContent;
  const state = document.createElement("div");
  state.className = "selection-status";
  const message = document.createElement("span");
  message.setAttribute("role", "status");
  const cancel = document.createElement("button");
  cancel.type = "button";
  cancel.className = "line-button";
  cancel.textContent = label("cancelLoad");
  state.append(message, cancel);
  form.append(state);
  const titles = selects.map((select, i) => {
    if (pending?.[i]) select.value = pending[i];
    return wrapSelection(select);
  });

  let attempt = 0;
  let loaders = [];
  function stop() {
    attempt++;
    for (const img of loaders) img.removeAttribute("src");
    loaders = [];
  }
  function status(phase) {
    const changed = phase !== "current";
    form.dataset.changed = String(changed);
    form.dataset.phase = phase;
    submit.setAttribute("aria-busy", String(phase === "loading"));
    // Keep focus on the action while the request runs.
    submit.setAttribute("aria-disabled", String(!changed || phase === "loading"));
    submit.textContent = phase === "error" ? label("retry") : applyText;
    state.hidden = !changed;
    message.textContent = changed ? label(phase === "loading" ? "loadingImage"
      : phase === "error" ? "imageFailed" : selects.length > 1 ? "pendingPair" : "toApply") : "";
  }
  function sync() {
    stop();
    const next = selectedIds(form);
    selects.forEach((select, index) => {
      if (selects.length === 2) {
        for (const option of select.options) option.disabled = option.value === next[1 - index];
      }
      titles[index].textContent = select.selectedOptions[0].textContent;
    });
    status(next.some((id, i) => id !== initial[i]) ? "pending" : "current");
  }
  form.addEventListener("change", sync);
  cancel.addEventListener("click", () => {
    selects.forEach((select, i) => { select.value = initial[i]; });
    sync();
    selects[0].focus({ preventScroll: true });
  });
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (submit.getAttribute("aria-disabled") === "true") return;
    const ids = selectedIds(form);
    if (new Set(ids).size !== ids.length) return;
    stop();
    const ticket = attempt;
    status("loading");
    const decoded = new Map();
    try {
      await Promise.all(ids.map(async (id) => {
        const img = new Image();
        loaders.push(img);
        img.src = imageFor(id);
        await img.decode();
        decoded.set(id, img);
      }));
    } catch {
      if (ticket === attempt && form.isConnected) {
        stop();
        status("error");
      }
      return;
    }
    if (ticket !== attempt || !form.isConnected) return;
    loaders = [];
    apply(ids, decoded);
  });
  sync();
  return stop;
}

export function bindArtworkRecovery(root, label) {
  for (const image of root.querySelectorAll("img")) {
    const frame = image.parentElement;
    const link = image.closest("a, button");
    const zoom = image.closest("figure")?.querySelector("[data-enlarge]");
    let fallback;
    function failed() {
      if (!fallback) {
        fallback = document.createElement("div");
        fallback.className = "comparison-fallback";
        const caption = document.createElement("p");
        caption.textContent = label("imageUnavailable");
        const retry = document.createElement("button");
        retry.type = "button";
        retry.className = "line-button";
        retry.textContent = label("imageRetry");
        fallback.append(caption, retry);
        if (link) link.after(fallback);
        else image.after(fallback);
        retry.addEventListener("click", () => {
          if (retry.getAttribute("aria-busy") === "true") return;
          retry.setAttribute("aria-busy", "true");
          const src = image.getAttribute("src");
          image.removeAttribute("src");
          image.loading = "eager";
          image.setAttribute("src", src);
        });
      }
      frame.classList.add("image-failed");
      image.hidden = true;
      if (zoom) zoom.hidden = true;
      fallback.hidden = false;
      fallback.querySelector("button").setAttribute("aria-busy", "false");
    }
    function recovered() {
      if (!fallback) return;
      frame.classList.remove("image-failed");
      image.hidden = false;
      if (zoom) zoom.hidden = false;
      if (fallback.contains(document.activeElement)) {
        if (!zoom && !link) frame.tabIndex = -1;
        (zoom || link || frame).focus({ preventScroll: true });
      }
      fallback.hidden = true;
    }
    image.addEventListener("load", recovered);
    image.addEventListener("error", failed);
    if (image.complete && !image.naturalWidth) failed();
  }
}
