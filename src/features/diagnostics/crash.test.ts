import { describe, expect, test } from "vitest";
import {
  appendBreadcrumb,
  appendCrashRecord,
  createCrashLogState,
  createErrorRecord,
  createUnhandledRejectionRecord,
  installCrashLogger,
  loadCrashLogState,
  restoreCrashLogState,
  saveCrashLogState,
} from "./crash";

function createMemoryStorage(initialValue?: string) {
  let value = initialValue ?? null;

  return {
    getItem: (_key: string) => value,
    removeItem: () => {
      value = null;
    },
    setItem: (_key: string, nextValue: string) => {
      value = nextValue;
    },
  };
}

function createFakeTarget() {
  const listeners = new Map<string, Set<EventListener>>();
  let errorHandler: NonNullable<OnErrorEventHandler> | null = null;

  return {
    get onerror() {
      return errorHandler;
    },
    set onerror(handler: OnErrorEventHandler | null) {
      errorHandler = handler;
    },
    addEventListener: (type: string, listener: EventListener) => {
      const bucket = listeners.get(type) ?? new Set<EventListener>();
      bucket.add(listener);
      listeners.set(type, bucket);
    },
    dispatch: (type: string, event: Event) => {
      for (const listener of listeners.get(type) ?? []) {
        listener(event);
      }
    },
    removeEventListener: (type: string, listener: EventListener) => {
      listeners.get(type)?.delete(listener);
    },
    triggerError: (...args: Parameters<NonNullable<OnErrorEventHandler>>) => errorHandler?.(...args),
  };
}

describe("crash diagnostics", () => {
  test("normalizes breadcrumb and record state with bounded persistence", () => {
    let state = createCrashLogState();

    state = appendBreadcrumb(state, {
      category: "ui",
      level: "info",
      message: "opened mixer pane",
    });
    state = appendCrashRecord(state, createErrorRecord("boom", { line: 12, source: "app.tsx" }));
    state = appendCrashRecord(state, createUnhandledRejectionRecord(new Error("rejected")));

    expect(state.breadcrumbs).toHaveLength(1);
    expect(state.records).toHaveLength(2);
    expect(state.records[0].kind).toBe("error");
    expect(state.records[1].kind).toBe("unhandledrejection");
  });

  test("serializes, restores, loads, and saves crash log state", () => {
    const storage = createMemoryStorage();
    const state = createCrashLogState({
      breadcrumbs: [
        {
          category: "shell",
          id: "crumb-1",
          level: "debug",
          message: "rail opened",
          timestampMs: 10,
        },
      ],
      records: [],
      updatedAt: "2026-03-20T00:00:00.000Z",
      version: 1,
    });

    saveCrashLogState(storage, "crash-log", state);
    const loaded = loadCrashLogState(storage, "crash-log");
    const restored = restoreCrashLogState(JSON.parse(JSON.stringify(state)));

    expect(loaded.breadcrumbs[0].message).toBe("rail opened");
    expect(restored.updatedAt).toBe("2026-03-20T00:00:00.000Z");
  });

  test("installs browser error handlers and records incoming crashes", () => {
    const storage = createMemoryStorage();
    const target = createFakeTarget();
    const logger = installCrashLogger({
      storage,
      storageKey: "crash-log",
      target,
    });

    logger.recordBreadcrumb({
      category: "interaction",
      level: "info",
      message: "opened arrangement",
    });

    target.triggerError("boom", "app.tsx", 27, 8, new Error("boom"));
    const rejectionEvent = new Event("unhandledrejection");
    Object.defineProperty(rejectionEvent, "reason", {
      configurable: true,
      value: "nope",
    });
    target.dispatch("unhandledrejection", rejectionEvent);

    const snapshot = logger.snapshot();
    expect(snapshot.breadcrumbs).toHaveLength(1);
    expect(snapshot.records).toHaveLength(2);
    expect(snapshot.records[0].source).toBe("app.tsx");
    expect(snapshot.records[1].reason).toBe("nope");

    logger.dispose();
    expect(storage.getItem("crash-log")).not.toBeNull();
  });
});
