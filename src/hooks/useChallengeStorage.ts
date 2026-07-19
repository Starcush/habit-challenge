"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ChallengeStorage, StorageStatus } from "@/types/challenge";
import {
  BEFORE_RESTORE_KEY,
  createInitialStorage,
  parseStoredStorage,
  readStorage,
  serializeStorage,
  STORAGE_KEY,
  writeStorage,
} from "@/lib/challenge-storage";

export function useChallengeStorage() {
  const [storage, setStorage] = useState<ChallengeStorage | null>(null);
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);
  const [status, setStatus] = useState<StorageStatus>("loading");
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [canUndoRestore, setCanUndoRestore] = useState(false);
  const loadedRef = useRef(false);
  const suppressSaveRef = useRef(false);

  useEffect(() => {
    try {
      const restored = readStorage(window.localStorage);
      const nextStorage = restored ?? createInitialStorage();
      setStorage(nextStorage);
      setSelectedSessionId(nextStorage.currentSessionId);
      setCanUndoRestore(Boolean(window.localStorage.getItem(BEFORE_RESTORE_KEY)));
      setStatus("ready");
      loadedRef.current = true;
    } catch {
      setStorage(createInitialStorage());
      setStatus("error");
      setError("localStorage 데이터 복원 실패");
      loadedRef.current = true;
    }
  }, []);

  useEffect(() => {
    if (!loadedRef.current || !storage || status === "loading" || suppressSaveRef.current) {
      suppressSaveRef.current = false;
      return;
    }

    try {
      setStatus("saving");
      writeStorage(window.localStorage, storage);
      const now = new Date().toISOString();
      setLastSavedAt(now);
      setStatus("saved");
      setError(null);
    } catch {
      setStatus("error");
      setError("localStorage 저장 실패");
    }
  }, [storage]);

  const selectedSession = useMemo(() => {
    if (!storage || !selectedSessionId) return null;
    return storage.sessions[selectedSessionId] ?? null;
  }, [selectedSessionId, storage]);

  const updateStorage = useCallback((updater: (current: ChallengeStorage) => ChallengeStorage) => {
    setStorage((current) => (current ? updater(current) : current));
  }, []);

  const replaceStorageFromBackup = useCallback((nextStorage: ChallengeStorage) => {
    if (!storage) return;
    try {
      window.localStorage.setItem(BEFORE_RESTORE_KEY, serializeStorage(storage));
      window.localStorage.setItem(STORAGE_KEY, serializeStorage(nextStorage));
      suppressSaveRef.current = true;
      setStorage(nextStorage);
      setSelectedSessionId(nextStorage.currentSessionId);
      setCanUndoRestore(true);
      setLastSavedAt(new Date().toISOString());
      setStatus("saved");
      setError(null);
    } catch {
      try {
        window.localStorage.setItem(STORAGE_KEY, serializeStorage(storage));
      } catch {
        // The visible error message below is the useful recovery signal.
      }
      setStatus("error");
      setError("JSON 복원 실패");
    }
  }, [storage]);

  const undoRestore = useCallback(() => {
    const raw = window.localStorage.getItem(BEFORE_RESTORE_KEY);
    if (!raw) return false;
    try {
      const previous = parseStoredStorage(raw);
      window.localStorage.setItem(STORAGE_KEY, serializeStorage(previous));
      window.localStorage.removeItem(BEFORE_RESTORE_KEY);
      suppressSaveRef.current = true;
      setStorage(previous);
      setSelectedSessionId(previous.currentSessionId);
      setCanUndoRestore(false);
      setLastSavedAt(new Date().toISOString());
      setStatus("saved");
      setError(null);
      return true;
    } catch {
      setStatus("error");
      setError("복원 이전 상태로 되돌리기 실패");
      return false;
    }
  }, []);

  const markUserChange = useCallback(() => {
    if (canUndoRestore) {
      window.localStorage.removeItem(BEFORE_RESTORE_KEY);
      setCanUndoRestore(false);
    }
  }, [canUndoRestore]);

  return {
    storage,
    selectedSession,
    selectedSessionId,
    setSelectedSessionId,
    updateStorage,
    replaceStorageFromBackup,
    undoRestore,
    canUndoRestore,
    markUserChange,
    status,
    lastSavedAt,
    error,
  };
}
