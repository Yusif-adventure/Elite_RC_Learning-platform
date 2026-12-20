// Unsaved course builder edits, kept in this browser so a closed tab or a
// crash does not lose them. Live courses are not autosaved to the server
// (learners would see half-finished changes), so this is their safety net;
// drafts get it too, between their 30-second autosaves.

export type LocalEdits<State> = {
  version: 1;
  // When the edits were last written, in milliseconds since 1970.
  savedAt: number;
  // The saved course the edits started from, to tell whether it has been
  // saved again since (from another tab or device).
  base: string;
  // The edited course, to tell whether it differs from what is saved.
  content: string;
  state: State;
};

type Storage = Pick<globalThis.Storage, "getItem" | "setItem" | "removeItem">;

// Older copies are dropped rather than offered.
export const LOCAL_EDITS_MAX_AGE_MS = 14 * 24 * 60 * 60 * 1000;

export function localEditsKey(accountId: string | undefined, courseId: string | undefined) {
  return `elite-rc:course-edits:${accountId ?? "signed-out"}:${courseId ?? "new"}`;
}

export function readLocalEdits<State>(storage: Storage | undefined, key: string, now = Date.now()) {
  try {
    const raw = storage?.getItem(key);
    if (!raw) return null;
    const edits = JSON.parse(raw) as LocalEdits<State>;
    const valid =
      edits?.version === 1 &&
      typeof edits.savedAt === "number" &&
      typeof edits.base === "string" &&
      typeof edits.content === "string" &&
      edits.state !== null &&
      typeof edits.state === "object";
    if (!valid || now - edits.savedAt > LOCAL_EDITS_MAX_AGE_MS) {
      storage?.removeItem(key);
      return null;
    }
    return edits;
  } catch {
    // Unreadable or blocked storage: there is simply nothing to offer.
    return null;
  }
}

// Returns false when the browser would not store them (full, or blocked).
export function writeLocalEdits<State>(storage: Storage | undefined, key: string, edits: LocalEdits<State>) {
  try {
    if (!storage) return false;
    storage.setItem(key, JSON.stringify(edits));
    return true;
  } catch {
    return false;
  }
}

export function clearLocalEdits(storage: Storage | undefined, key: string) {
  try {
    storage?.removeItem(key);
  } catch {
    // Nothing to do: storage is blocked, so nothing was kept either.
  }
}

// The browser's storage, or undefined where there is none (tests, some
// private modes).
export function browserStorage(): Storage | undefined {
  try {
    return typeof window === "undefined" ? undefined : window.localStorage;
  } catch {
    return undefined;
  }
}
