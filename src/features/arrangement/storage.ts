import { restoreWorkstationState, type WorkstationState } from "./model";

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export interface SavedArrangement {
  id: string;
  name: string;
  savedAt: string;
  snapshot: WorkstationState;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function normalizeNameValue(value: string): string {
  return value.trim().slice(0, 40);
}

export function normalizeSavedArrangementName(
  draftName: string,
  fallbackIndex: number,
): string {
  const normalized = normalizeNameValue(draftName);
  return normalized || `Arrangement ${fallbackIndex}`;
}

export function restoreSavedArrangement(candidate: unknown): SavedArrangement | null {
  if (!isRecord(candidate)) {
    return null;
  }

  if (
    typeof candidate.id !== "string" ||
    typeof candidate.name !== "string" ||
    typeof candidate.savedAt !== "string"
  ) {
    return null;
  }

  return {
    id: candidate.id,
    name: normalizeSavedArrangementName(candidate.name, 1),
    savedAt: candidate.savedAt,
    snapshot: restoreWorkstationState(candidate.snapshot),
  };
}

export function restoreSavedArrangements(candidate: unknown): SavedArrangement[] {
  if (!Array.isArray(candidate)) {
    return [];
  }

  return candidate
    .map((entry) => restoreSavedArrangement(entry))
    .filter((entry): entry is SavedArrangement => entry !== null);
}

export function loadAutosavedWorkstationState(
  storage: StorageLike,
  storageKey: string,
  fallbackState: WorkstationState,
): WorkstationState {
  try {
    const rawValue = storage.getItem(storageKey);
    if (!rawValue) {
      return fallbackState;
    }

    return restoreWorkstationState(JSON.parse(rawValue));
  } catch {
    return fallbackState;
  }
}

export function saveAutosavedWorkstationState(
  storage: StorageLike,
  storageKey: string,
  state: WorkstationState,
): void {
  storage.setItem(storageKey, JSON.stringify(state));
}

export function loadSavedArrangementsFromStorage(
  storage: StorageLike,
  storageKey: string,
): SavedArrangement[] {
  try {
    const raw = storage.getItem(storageKey);
    if (!raw) {
      return [];
    }

    return restoreSavedArrangements(JSON.parse(raw));
  } catch {
    return [];
  }
}

export function saveSavedArrangementsToStorage(
  storage: StorageLike,
  storageKey: string,
  entries: SavedArrangement[],
): void {
  storage.setItem(storageKey, JSON.stringify(entries));
}

export function createSavedArrangementEntry(
  snapshot: WorkstationState,
  draftName: string,
  fallbackIndex: number,
  options?: {
    id?: string;
    idFactory?: () => string;
    savedAt?: string;
  },
): SavedArrangement {
  const savedAt = options?.savedAt ?? new Date().toISOString();
  const id =
    options?.id ??
    (typeof options?.idFactory === "function"
      ? options.idFactory()
      : typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : `${Date.now()}`);

  return {
    id,
    name: normalizeSavedArrangementName(draftName, fallbackIndex),
    savedAt,
    snapshot: restoreWorkstationState(snapshot),
  };
}

export function upsertSavedArrangement(
  entries: SavedArrangement[],
  snapshot: WorkstationState,
  draftName: string,
  options?: {
    idFactory?: () => string;
    savedAt?: string;
  },
): {
  didOverwrite: boolean;
  draftName: string;
  entry: SavedArrangement;
  entries: SavedArrangement[];
} {
  const normalizedName = normalizeSavedArrangementName(draftName, entries.length + 1);
  const existing = entries.find((entry) => entry.name === normalizedName);
  const entry = createSavedArrangementEntry(snapshot, normalizedName, entries.length + 1, {
    id: existing?.id,
    idFactory: options?.idFactory,
    savedAt: options?.savedAt,
  });

  if (existing) {
    return {
      didOverwrite: true,
      draftName: normalizedName,
      entry,
      entries: [entry, ...entries.filter((candidate) => candidate.id !== existing.id)],
    };
  }

  return {
    didOverwrite: false,
    draftName: normalizedName,
    entry,
    entries: [entry, ...entries],
  };
}

export function deleteSavedArrangement(
  entries: SavedArrangement[],
  id: string,
): SavedArrangement[] {
  return entries.filter((entry) => entry.id !== id);
}
