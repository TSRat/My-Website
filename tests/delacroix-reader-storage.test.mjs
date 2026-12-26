import assert from "node:assert/strict";
import test from "node:test";
import { createReaderStorage } from "../sites/delacroix-archive/reader-storage.js";

const saved = "delacroix-saved";
const note = "delacroix-note-example";

function fixture(initial = {}) {
  const data = new Map(Object.entries(initial));
  const writes = [];
  const storage = {
    getItem(key) {
      return data.has(key) ? data.get(key) : null;
    },
    setItem(key, value) {
      writes.push([key, value]);
      data.set(key, value);
    },
  };
  return { reader: createReaderStorage(() => storage), storage, data, writes };
}

test("initialization is lazy, missing data stays absent, and empty text survives", () => {
  let reads = 0;
  const { storage, data, writes } = fixture();
  const reader = createReaderStorage(() => { reads++; return storage; });
  assert.equal(reader.problem(saved), "");
  assert.equal(reads, 0);
  assert.deepEqual(reader.favorites(), new Set());
  assert.equal(reader.getItem(note), null);
  assert.deepEqual(writes, []);
  assert.equal(reader.setItem(note, ""), true);
  assert.equal(data.get(note), "");
  assert.equal(reader.getItem(note), "");
  assert.equal(reader.problem(note), "");
});

test("legacy arrays round-trip unknown string IDs without mutating the stored or returned set", () => {
  const raw = '["legacy-id","known"]';
  const { reader, data, writes, storage } = fixture({ [saved]: raw });
  const ids = reader.favorites();
  ids.delete("known");
  ids.add("new");
  assert.deepEqual(reader.favorites(), new Set(["legacy-id", "known"]));
  assert.deepEqual(writes, []);
  assert.equal(reader.saveFavorites(ids), true);
  ids.clear();
  assert.equal(data.get(saved), '["legacy-id","new"]');
  assert.deepEqual(createReaderStorage(() => storage).favorites(), new Set(["legacy-id", "new"]));
  assert.equal(reader.problem(saved), "");
});

test("malformed or mistyped favorites stay untouched, even on repeated edits and raw writes", () => {
  for (const raw of ["", "{", "null", "true", "42", '"id"', "{}", "[{}]", '["legacy",1]', 7]) {
    const { reader, data, writes } = fixture({ [saved]: raw, [note]: "old" });
    const ids = reader.favorites();
    assert.deepEqual([...ids], raw === '["legacy",1]' ? ["legacy"] : []);
    assert.equal(reader.problem(saved), "damaged");
    assert.equal(reader.saveFavorites(ids.add("new")), false);
    assert.deepEqual(reader.favorites(), ids);
    assert.equal(reader.setItem(saved, "[]"), false);
    assert.equal(reader.problem(saved), "damaged");
    assert.equal(data.get(saved), raw);
    assert.deepEqual(writes, []);
    assert.equal(reader.getItem(note), "old");
    assert.equal(reader.setItem(note, "revised"), true);
    assert.equal(reader.problem(note), "");
    assert.equal(reader.problem(saved), "damaged");
  }
});

test("invalid outgoing values cannot damage valid data", () => {
  const { reader, writes } = fixture({ [saved]: '["old"]', [note]: "old" });
  assert.equal(reader.saveFavorites(["new"]), false);
  assert.equal(reader.saveFavorites(new Set([1n])), false);
  assert.equal(reader.setItem(saved, "false"), false);
  assert.equal(reader.setItem(note, null), false);
  assert.deepEqual(reader.favorites(), new Set(["old"]));
  assert.equal(reader.getItem(note), "old");
  assert.deepEqual(writes, []);
});

test("a write without a prior read can create a key but never erase unseen records", () => {
  const { reader, writes, data } = fixture({ [saved]: '["legacy"]', [note]: "old" });
  assert.equal(reader.saveFavorites(new Set(["new"])), false);
  assert.equal(reader.setItem(note, "new"), false);
  assert.equal(data.get(note), "old");
  assert.equal(data.get(saved), '["legacy"]');
  assert.equal(reader.problem(note), "temporary");
  assert.equal(reader.problem(saved), "temporary");
  assert.equal(reader.setItem("absent", "new"), true);
  assert.deepEqual(writes, [["absent", "new"]]);
});

test("a transient read failure recovers before editing without changing stored text", () => {
  const { reader, storage, writes } = fixture({ [note]: "old" });
  const read = storage.getItem;
  storage.getItem = () => { throw new Error("denied"); };
  assert.equal(reader.getItem(note), null);
  assert.equal(reader.problem(note), "temporary");
  storage.getItem = read;
  assert.equal(reader.getItem(note), "old");
  assert.equal(reader.problem(note), "");
  assert.deepEqual(writes, []);
});

for (const denial of ["getter", "getItem"]) {
  test(`denied ${denial} retains drafts and never replaces unread originals after recovery`, () => {
    const { storage, data, writes } = fixture({ [note]: "original", [saved]: '["legacy"]' });
    let blocked = true;
    const deny = () => { throw new DOMException("Denied", "SecurityError"); };
    const read = storage.getItem;
    storage.getItem = (key) => blocked && denial === "getItem" ? deny() : read(key);
    const reader = createReaderStorage(() => blocked && denial === "getter" ? deny() : storage);
    assert.equal(reader.getItem(note), null);
    assert.equal(reader.problem(note), "temporary");
    assert.deepEqual(reader.favorites(), new Set());
    assert.equal(reader.saveFavorites(new Set(["new"])), false);
    assert.equal(reader.setItem(note, "draft"), false);
    assert.equal(reader.getItem(note), "draft");
    assert.equal(reader.setItem("absent", "draft"), false);
    blocked = false;
    assert.equal(reader.saveFavorites(reader.favorites()), false);
    assert.equal(reader.setItem(note, "revised draft"), false);
    assert.deepEqual(writes, []);
    assert.equal(data.get(note), "original");
    assert.equal(data.get(saved), '["legacy"]');
    assert.equal(reader.problem(note), "temporary");
    assert.equal(reader.setItem("absent", "draft"), true);
    assert.equal(reader.problem("absent"), "");
  });
}

for (const failure of ["SecurityError", "QuotaExceededError"]) {
  test(`${failure} on write preserves the latest draft until explicit retry`, () => {
    const { reader, storage, data, writes } = fixture({ [note]: "old", [saved]: '["legacy"]' });
    const write = storage.setItem;
    storage.setItem = () => { throw new DOMException("Failed", failure); };
    assert.equal(reader.getItem(note), "old");
    const ids = reader.favorites().add("new");
    assert.equal(reader.saveFavorites(ids), false);
    assert.equal(reader.setItem(note, "draft"), false);
    assert.equal(reader.setItem(note, "改稿\nÉtude"), false);
    storage.setItem = write;
    assert.deepEqual(reader.favorites(), ids);
    assert.equal(reader.getItem(note), "改稿\nÉtude");
    assert.equal(reader.problem(note), "temporary");
    assert.deepEqual(writes, []);
    assert.equal(data.get(note), "old");
    assert.equal(data.get(saved), '["legacy"]');
    assert.equal(reader.setItem(note, reader.getItem(note)), true);
    assert.equal(data.get(note), "改稿\nÉtude");
    assert.equal(reader.problem(note), "");
    assert.equal(reader.problem(saved), "temporary");
    assert.equal(reader.saveFavorites(reader.favorites()), true);
    assert.equal(reader.problem(saved), "");
    assert.equal(data.get(saved), '["legacy","new"]');
  });
}

test("a stale tab cannot overwrite later edits or deletion, even after repeated reads", () => {
  const { reader, storage, data, writes } = fixture({ [note]: "old", [saved]: "[]" });
  const other = createReaderStorage(() => storage);
  assert.equal(reader.getItem(note), "old");
  const ids = reader.favorites();
  assert.equal(other.getItem(note), "old");
  assert.equal(other.setItem(note, "newer"), true);
  assert.equal(other.saveFavorites(other.favorites().add("theirs")), true);
  assert.equal(reader.getItem(note), "old");
  assert.equal(reader.setItem(note, "mine"), false);
  assert.equal(reader.saveFavorites(ids.add("mine")), false);
  assert.equal(reader.problem(saved), "temporary");
  assert.equal(reader.getItem(note), "mine");
  assert.equal(data.get(note), "newer");
  assert.equal(data.get(saved), '["theirs"]');
  data.delete(note);
  assert.equal(reader.setItem(note, "retry"), false);
  assert.equal(data.has(note), false);
  assert.equal(writes.length, 2);
});

test("newly damaged storage and silently ignored writes never report success", () => {
  const { reader, data, storage, writes } = fixture();
  assert.deepEqual(reader.favorites(), new Set());
  data.set(saved, "{");
  assert.equal(reader.saveFavorites(new Set(["id"])), false);
  assert.equal(reader.problem(saved), "damaged");
  assert.equal(data.get(saved), "{");
  storage.setItem = () => {};
  assert.equal(reader.setItem(note, "draft"), false);
  assert.equal(reader.problem(note), "temporary");
  assert.equal(reader.getItem(note), "draft");
  assert.deepEqual(writes, []);
});

test("a failed read after writing needs confirmation, and retry avoids a duplicate write", () => {
  const { reader, storage, writes } = fixture();
  const write = storage.setItem;
  const read = storage.getItem;
  storage.setItem = (key, value) => {
    write(key, value);
    storage.getItem = () => { throw new Error("read denied"); };
  };
  assert.equal(reader.setItem(note, "draft"), false);
  assert.equal(reader.problem(note), "temporary");
  assert.equal(reader.getItem(note), "draft");
  storage.getItem = read;
  assert.equal(reader.setItem(note, "draft"), true);
  assert.equal(reader.problem(note), "");
  assert.deepEqual(writes, [[note, "draft"]]);
});

for (const result of ["stored", "ignored", "elsewhere"]) {
  test("reconcile a failed readback without rewriting the underlying note: " + result, () => {
    const { reader, storage, writes, data } = fixture({ [note]: "old" });
    assert.equal(reader.getItem(note), "old");
    assert.equal(reader.pending(note), false);
    const read = storage.getItem;
    const write = storage.setItem;
    storage.setItem = (key, value) => {
      if (result !== "ignored") write(key, value);
      storage.getItem = () => { throw new Error("blocked"); };
    };
    assert.equal(reader.setItem(note, "candidate"), false);
    assert.equal(reader.pending(note), true);
    assert.equal(reader.reconcile(note), undefined);
    assert.equal(reader.problem(note), "temporary");
    storage.getItem = read;
    if (result === "elsewhere") data.set(note, "third value");
    assert.equal(reader.reconcile(note), result === "elsewhere" ? undefined : data.get(note));
    assert.equal(reader.pending(note), result === "elsewhere");
    assert.equal(reader.problem(note), result === "elsewhere" ? "temporary" : "");
    assert.deepEqual(writes, result === "ignored" ? [] : [[note, "candidate"]]);
    if (result === "elsewhere") {
      assert.equal(reader.setItem(note, "edited"), false);
      assert.equal(data.get(note), "third value");
      assert.deepEqual(writes, [[note, "candidate"]]);
    }
  });
}

test("a second favorite change recovers after failed verification of the first", () => {
  const { reader, storage, data } = fixture();
  const write = storage.setItem;
  const read = storage.getItem;
  storage.setItem = (key, value) => {
    write(key, value);
    storage.getItem = () => { throw new Error("read denied"); };
  };
  assert.equal(reader.saveFavorites(new Set(["A"])), false);
  storage.getItem = read;
  storage.setItem = write;
  assert.equal(reader.saveFavorites(new Set(["A", "B"])), true);
  assert.equal(reader.pending(saved), false);
  assert.deepEqual(JSON.parse(data.get(saved)), ["A", "B"]);
});
