const savedKey = "delacroix-saved";
const isString = (value) => typeof value === "string";

function savedIds(value) {
  if (value === null) return [];
  try {
    const ids = JSON.parse(value);
    return Array.isArray(ids) ? ids : null;
  } catch {
    return null;
  }
}

function damaged(key, value) {
  if (value === null) return false;
  return !isString(value) || (key === savedKey && !savedIds(value)?.every(isString));
}

export function createReaderStorage(getStorage = () => window.localStorage) {
  const records = new Map();

  function getItem(key) {
    const record = records.get(key);
    if (record?.value !== undefined) return record.value;
    try {
      const raw = getStorage().getItem(key);
      const value = isString(raw) ? raw : null;
      records.set(key, { base: raw, value, problem: damaged(key, raw) ? "damaged" : "" });
      return value;
    } catch {
      // A later retry must never replace a value we couldn't read.
      records.set(key, { base: null, problem: "temporary" });
      return null;
    }
  }

  function pending(key) {
    return records.get(key)?.pending !== undefined;
  }

  // After a failed readback the browser may hold either snapshot. Never
  // accept an unrelated change (for instance from a different tab).
  function reconcile(key) {
    if (!pending(key)) return undefined;
    const record = records.get(key);
    try {
      const current = getStorage().getItem(key);
      if (current !== record.pending && current !== record.base) return undefined;
      record.base = record.value = current;
      record.problem = "";
      delete record.pending;
      return current;
    } catch {
      return undefined;
    }
  }

  function setItem(key, value) {
    if (!isString(value) || damaged(key, value)) return false;
    // A caller that never loaded the original may only create an absent key.
    const record = records.get(key) ?? { base: null };
    record.value = value;
    records.set(key, record);
    if (record.problem === "damaged") return false;

    // Keep the draft separate from the last confirmed storage snapshot.
    record.problem = "temporary";
    try {
      const storage = getStorage();
      const current = storage.getItem(key);
      if (damaged(key, current)) {
        record.problem = "damaged";
        return false;
      }
      if (current !== value) {
        if (current !== record.base) return false;
        storage.setItem(key, value);
        record.pending = value;
        if (storage.getItem(key) !== value) return false;
      }
      delete record.pending;
      record.base = value;
      record.problem = "";
      return true;
    } catch {
      return false;
    }
  }

  function favorites() {
    return new Set(savedIds(getItem(savedKey))?.filter(isString));
  }

  function saveFavorites(ids) {
    if (!(ids instanceof Set)) return false;
    if (pending(savedKey)) reconcile(savedKey);
    const values = [...ids];
    return values.every(isString) && setItem(savedKey, JSON.stringify(values));
  }

  return { getItem, setItem, pending, reconcile, favorites, saveFavorites, problem: (key) => records.get(key)?.problem ?? "" };
}
