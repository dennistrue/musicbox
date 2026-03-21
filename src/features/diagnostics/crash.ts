export type CrashBreadcrumbLevel = "debug" | "info" | "warn" | "error";

export interface CrashBreadcrumb {
  category: string;
  data?: Record<string, unknown>;
  id: string;
  level: CrashBreadcrumbLevel;
  message: string;
  timestampMs: number;
}

export interface CrashRecord {
  breadcrumbs: CrashBreadcrumb[];
  column?: number;
  id: string;
  kind: "error" | "unhandledrejection";
  line?: number;
  message: string;
  reason?: string;
  source?: string;
  stack?: string;
  timestampMs: number;
}

export interface CrashLogState {
  breadcrumbs: CrashBreadcrumb[];
  records: CrashRecord[];
  updatedAt: string;
  version: 1;
}

export interface CrashLoggerTarget {
  addEventListener(
    type: string,
    listener: EventListenerOrEventListenerObject,
    options?: boolean | AddEventListenerOptions,
  ): void;
  onerror: OnErrorEventHandler;
  removeEventListener(
    type: string,
    listener: EventListenerOrEventListenerObject,
    options?: boolean | EventListenerOptions,
  ): void;
}

export interface CrashStorageLike {
  getItem(key: string): string | null;
  removeItem?(key: string): void;
  setItem(key: string, value: string): void;
}

export interface InstallCrashLoggerOptions {
  maxBreadcrumbs?: number;
  maxRecords?: number;
  onRecord?: (record: CrashRecord) => void;
  storage: CrashStorageLike;
  storageKey: string;
  target?: CrashLoggerTarget;
}

export interface InstallCrashLoggerResult {
  dispose: () => void;
  recordBreadcrumb: (breadcrumb: Omit<CrashBreadcrumb, "id" | "timestampMs"> & { timestampMs?: number }) => void;
  recordError: (
    message: string,
    options?: {
      column?: number;
      line?: number;
      source?: string;
      stack?: string;
      timestampMs?: number;
      breadcrumbs?: CrashBreadcrumb[];
    },
  ) => void;
  recordUnhandledRejection: (
    reason: unknown,
    options?: {
      breadcrumbs?: CrashBreadcrumb[];
      timestampMs?: number;
    },
  ) => void;
  snapshot: () => CrashLogState;
}

const DEFAULT_MAX_BREADCRUMBS = 50;
const DEFAULT_MAX_RECORDS = 20;
const STORAGE_VERSION = 1;

function createId(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
}

function clampPositiveInteger(value: number | undefined, fallback: number): number {
  return Number.isFinite(value) && value !== undefined && value > 0 ? Math.floor(value) : fallback;
}

function toIsoTimestamp(timestampMs: number): string {
  return new Date(timestampMs).toISOString();
}

function stringifyReason(reason: unknown): string {
  if (reason instanceof Error) {
    return reason.message || reason.name || "Unhandled rejection";
  }

  if (typeof reason === "string") {
    return reason;
  }

  if (typeof reason === "number" || typeof reason === "boolean" || typeof reason === "bigint") {
    return String(reason);
  }

  if (reason && typeof reason === "object") {
    try {
      return JSON.stringify(reason);
    } catch {
      return "Unhandled rejection";
    }
  }

  return "Unhandled rejection";
}

function trimBreadcrumbs(breadcrumbs: CrashBreadcrumb[], maxBreadcrumbs: number): CrashBreadcrumb[] {
  return breadcrumbs.slice(Math.max(0, breadcrumbs.length - maxBreadcrumbs));
}

function trimRecords(records: CrashRecord[], maxRecords: number): CrashRecord[] {
  return records.slice(Math.max(0, records.length - maxRecords));
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function readString(value: unknown, fallback: string): string {
  return typeof value === "string" && value.trim() ? value : fallback;
}

function readNumber(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}

function normalizeBreadcrumb(
  breadcrumb: Partial<CrashBreadcrumb> & Pick<CrashBreadcrumb, "category" | "message" | "level">,
  timestampMs = Date.now(),
): CrashBreadcrumb {
  return {
    category: readString(breadcrumb.category, "misc").trim() || "misc",
    data: breadcrumb.data && Object.keys(breadcrumb.data).length > 0 ? breadcrumb.data : undefined,
    id: readString(breadcrumb.id, "").trim() || createId("crumb"),
    level: breadcrumb.level,
    message:
      readString(breadcrumb.message, "").trim() ||
      readString(breadcrumb.category, "event").trim() ||
      "event",
    timestampMs: readNumber(breadcrumb.timestampMs) ?? timestampMs,
  };
}

function normalizeRecord(record: Partial<CrashRecord> & Pick<CrashRecord, "kind" | "message">): CrashRecord {
  return {
    breadcrumbs: Array.isArray(record.breadcrumbs) ? record.breadcrumbs : [],
    column: readNumber(record.column),
    id: readString(record.id, "").trim() || createId("crash"),
    kind: record.kind,
    line: readNumber(record.line),
    message: readString(record.message, record.kind),
    reason: readString(record.reason, "").trim() || undefined,
    source: readString(record.source, "").trim() || undefined,
    stack: readString(record.stack, "").trim() || undefined,
    timestampMs: readNumber(record.timestampMs) ?? Date.now(),
  };
}

export function createCrashLogState(candidate?: Partial<CrashLogState> | null): CrashLogState {
  const breadcrumbs = Array.isArray(candidate?.breadcrumbs)
    ? candidate.breadcrumbs
        .filter(isRecord)
        .map((breadcrumb) =>
          normalizeBreadcrumb(
            {
              category: readString(breadcrumb.category, "misc"),
              data: isRecord(breadcrumb.data) ? breadcrumb.data : undefined,
              id: readString(breadcrumb.id, ""),
              level:
                breadcrumb.level === "debug" ||
                breadcrumb.level === "info" ||
                breadcrumb.level === "warn" ||
                breadcrumb.level === "error"
                  ? breadcrumb.level
                  : "info",
              message: readString(breadcrumb.message, "event"),
              timestampMs: readNumber(breadcrumb.timestampMs),
            },
            readNumber(breadcrumb.timestampMs),
          ),
        )
    : [];

  const records = Array.isArray(candidate?.records)
    ? candidate.records
        .filter(isRecord)
        .map((record) =>
          normalizeRecord({
            breadcrumbs: Array.isArray(record.breadcrumbs)
              ? record.breadcrumbs.filter(isRecord).map((breadcrumb) =>
                  normalizeBreadcrumb({
                    category: readString(breadcrumb.category, "misc"),
                    data: isRecord(breadcrumb.data) ? breadcrumb.data : undefined,
                    id: readString(breadcrumb.id, ""),
                    level:
                      breadcrumb.level === "debug" ||
                      breadcrumb.level === "info" ||
                      breadcrumb.level === "warn" ||
                      breadcrumb.level === "error"
                        ? breadcrumb.level
                        : "info",
                    message: readString(breadcrumb.message, "event"),
                    timestampMs: readNumber(breadcrumb.timestampMs),
                  }),
                )
              : [],
            column: readNumber(record.column),
            id: readString(record.id, ""),
            kind: record.kind === "unhandledrejection" ? "unhandledrejection" : "error",
            line: readNumber(record.line),
            message: readString(record.message, "Crash record"),
            reason: readString(record.reason, ""),
            source: readString(record.source, ""),
            stack: readString(record.stack, ""),
            timestampMs: readNumber(record.timestampMs),
          }),
        )
    : [];

  return {
    breadcrumbs: trimBreadcrumbs(breadcrumbs, DEFAULT_MAX_BREADCRUMBS),
    records: trimRecords(records, DEFAULT_MAX_RECORDS),
    updatedAt: candidate?.updatedAt ?? toIsoTimestamp(Date.now()),
    version: STORAGE_VERSION,
  };
}

export function appendBreadcrumb(
  state: CrashLogState,
  breadcrumb: Omit<CrashBreadcrumb, "id" | "timestampMs"> & { timestampMs?: number },
  maxBreadcrumbs = DEFAULT_MAX_BREADCRUMBS,
): CrashLogState {
  const nextBreadcrumb = normalizeBreadcrumb(breadcrumb, breadcrumb.timestampMs);
  return {
    ...state,
    breadcrumbs: trimBreadcrumbs([...state.breadcrumbs, nextBreadcrumb], clampPositiveInteger(maxBreadcrumbs, DEFAULT_MAX_BREADCRUMBS)),
    updatedAt: toIsoTimestamp(nextBreadcrumb.timestampMs),
  };
}

export function createErrorRecord(
  message: string,
  options?: {
    column?: number;
    line?: number;
    source?: string;
    stack?: string;
    timestampMs?: number;
    breadcrumbs?: CrashBreadcrumb[];
  },
): CrashRecord {
  return normalizeRecord({
    breadcrumbs: options?.breadcrumbs ?? [],
    column: options?.column,
    kind: "error",
    line: options?.line,
    message,
    source: options?.source,
    stack: options?.stack,
    timestampMs: options?.timestampMs,
  });
}

export function createUnhandledRejectionRecord(
  reason: unknown,
  options?: {
    breadcrumbs?: CrashBreadcrumb[];
    timestampMs?: number;
  },
): CrashRecord {
  return normalizeRecord({
    breadcrumbs: options?.breadcrumbs ?? [],
    kind: "unhandledrejection",
    message: stringifyReason(reason),
    reason: stringifyReason(reason),
    timestampMs: options?.timestampMs,
  });
}

export function appendCrashRecord(
  state: CrashLogState,
  record: CrashRecord,
  maxRecords = DEFAULT_MAX_RECORDS,
): CrashLogState {
  return {
    ...state,
    records: trimRecords([...state.records, normalizeRecord(record)], clampPositiveInteger(maxRecords, DEFAULT_MAX_RECORDS)),
    updatedAt: toIsoTimestamp(record.timestampMs),
  };
}

export function serializeCrashLogState(state: CrashLogState): string {
  return JSON.stringify(state);
}

export function restoreCrashLogState(candidate: unknown): CrashLogState {
  if (!isRecord(candidate)) {
    return createCrashLogState();
  }

  const value = candidate as Partial<CrashLogState>;
  if (value.version !== STORAGE_VERSION) {
    return createCrashLogState();
  }

  return createCrashLogState(value);
}

export function loadCrashLogState(storage: CrashStorageLike, storageKey: string): CrashLogState {
  const rawValue = storage.getItem(storageKey);
  if (!rawValue) {
    return createCrashLogState();
  }

  try {
    return restoreCrashLogState(JSON.parse(rawValue));
  } catch {
    return createCrashLogState();
  }
}

export function saveCrashLogState(
  storage: CrashStorageLike,
  storageKey: string,
  state: CrashLogState,
): void {
  storage.setItem(storageKey, serializeCrashLogState(state));
}

export function installCrashLogger(options: InstallCrashLoggerOptions): InstallCrashLoggerResult {
  const maxBreadcrumbs = clampPositiveInteger(options.maxBreadcrumbs, DEFAULT_MAX_BREADCRUMBS);
  const maxRecords = clampPositiveInteger(options.maxRecords, DEFAULT_MAX_RECORDS);
  const target = options.target ?? (typeof window !== "undefined" ? window : undefined);
  let state = loadCrashLogState(options.storage, options.storageKey);
  const previousOnError = target?.onerror ?? null;

  const persist = () => {
    saveCrashLogState(options.storage, options.storageKey, state);
  };

  const recordBreadcrumb = (
    breadcrumb: Omit<CrashBreadcrumb, "id" | "timestampMs"> & { timestampMs?: number },
  ) => {
    state = appendBreadcrumb(state, breadcrumb, maxBreadcrumbs);
    persist();
  };

  const recordError = (
    message: string,
    recordOptions?: {
      column?: number;
      line?: number;
      source?: string;
      stack?: string;
      timestampMs?: number;
      breadcrumbs?: CrashBreadcrumb[];
    },
  ) => {
    state = appendCrashRecord(
      state,
      createErrorRecord(message, recordOptions),
      maxRecords,
    );
    options.onRecord?.(state.records[state.records.length - 1]);
    persist();
  };

  const recordUnhandledRejection = (
    reason: unknown,
    recordOptions?: {
      breadcrumbs?: CrashBreadcrumb[];
      timestampMs?: number;
    },
  ) => {
    state = appendCrashRecord(
      state,
      createUnhandledRejectionRecord(reason, recordOptions),
      maxRecords,
    );
    options.onRecord?.(state.records[state.records.length - 1]);
    persist();
  };

  const handleError: OnErrorEventHandler = (message, source, line, column, error) => {
    const timestampMs = Date.now();
    recordError(typeof message === "string" ? message : "Unknown error", {
      column: typeof column === "number" ? column : undefined,
      line: typeof line === "number" ? line : undefined,
      source: typeof source === "string" ? source : undefined,
      stack: error instanceof Error ? error.stack ?? undefined : undefined,
      timestampMs,
      breadcrumbs: state.breadcrumbs,
    });

    if (typeof previousOnError === "function") {
      return previousOnError(message, source, line, column, error) ?? false;
    }

    return false;
  };

  const handleUnhandledRejection = (event: Event) => {
    const promiseRejectionEvent = event as PromiseRejectionEvent;
    recordUnhandledRejection(promiseRejectionEvent.reason, {
      breadcrumbs: state.breadcrumbs,
      timestampMs: Date.now(),
    });
  };

  if (target) {
    target.onerror = handleError;
    target.addEventListener("unhandledrejection", handleUnhandledRejection);
  }

  return {
    dispose: () => {
      if (target) {
        target.onerror = previousOnError;
        target.removeEventListener("unhandledrejection", handleUnhandledRejection);
      }
      persist();
    },
    recordBreadcrumb,
    recordError,
    recordUnhandledRejection,
    snapshot: () => state,
  };
}
