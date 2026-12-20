import assert from "node:assert/strict";
import { test } from "node:test";
import {
  clearLocalEdits,
  LOCAL_EDITS_MAX_AGE_MS,
  localEditsKey,
  readLocalEdits,
  writeLocalEdits,
  type LocalEdits,
} from "../features/staff/localEdits";

function memoryStorage() {
  const items = new Map<string, string>();
  return {
    items,
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value),
    removeItem: (key: string) => void items.delete(key),
  };
}

const edits = (savedAt: number): LocalEdits<{ title: string }> => ({
  version: 1,
  savedAt,
  base: "saved",
  content: "edited",
  state: { title: "Flight basics" },
});

test("edits are kept per account and per course, with one slot for a new course", () => {
  assert.equal(localEditsKey("staff-1", "course-9"), "elite-rc:course-edits:staff-1:course-9");
  assert.equal(localEditsKey("staff-1", undefined), "elite-rc:course-edits:staff-1:new");
  assert.notEqual(localEditsKey("staff-1", "course-9"), localEditsKey("staff-2", "course-9"));
});

test("written edits read back, and clearing removes them", () => {
  const storage = memoryStorage();
  const key = localEditsKey("staff-1", "course-9");
  assert.equal(writeLocalEdits(storage, key, edits(1000)), true);
  assert.deepEqual(readLocalEdits(storage, key, 2000), edits(1000));
  clearLocalEdits(storage, key);
  assert.equal(readLocalEdits(storage, key, 2000), null);
});

test("old, damaged or foreign copies are dropped instead of offered", () => {
  const storage = memoryStorage();
  writeLocalEdits(storage, "old", edits(0));
  assert.equal(readLocalEdits(storage, "old", LOCAL_EDITS_MAX_AGE_MS + 1), null);
  assert.equal(storage.items.has("old"), false);

  storage.setItem("broken", "{not json");
  assert.equal(readLocalEdits(storage, "broken"), null);
  storage.setItem("other", JSON.stringify({ version: 2, state: {} }));
  assert.equal(readLocalEdits(storage, "other"), null);
  assert.equal(storage.items.has("other"), false);
});

test("a full or missing storage reports that nothing was kept, without throwing", () => {
  const full = { ...memoryStorage(), setItem: () => { throw new Error("QuotaExceededError"); } };
  assert.equal(writeLocalEdits(full, "key", edits(1)), false);
  assert.equal(writeLocalEdits(undefined, "key", edits(1)), false);
  assert.equal(readLocalEdits(undefined, "key"), null);
});
