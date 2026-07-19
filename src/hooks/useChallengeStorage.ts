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

type RemoteStorageResponse = {
  enabled: boolean;
  data: ChallengeStorage | null;
};

async function fetchRemoteStorage(): Promise<RemoteStorageResponse> {
  const response = await fetch("/api/storage", {
    method: "GET",
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error("remote-read-failed");
  }

  return response.json() as Promise<RemoteStorageResponse>;
}

async function saveRemoteStorage(storage: ChallengeStorage): Promise<boolean> {
  const response = await fetch("/api/storage", {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ data: storage }),
  });

  if (!response.ok) {
    throw new Error("remote-save-failed");
  }

  const result = (await response.json()) as { enabled: boolean };
  return result.enabled;
}

export function useChallengeStorage() {
  const [storage, setStorage] = useState<ChallengeStorage | null>(null);
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);
  const [status, setStatus] = useState<StorageStatus>("loading");
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [canUndoRestore, setCanUndoRestore] = useState(false);
  const [remoteEnabled, setRemoteEnabled] = useState(false);
  const loadedRef = useRef(false);
  const suppressSaveRef = useRef(false);

  useEffect(() => {
    let cancelled = false;

    async function restoreStorage() {
      try {
        const remote = await fetchRemoteStorage();
        if (cancelled) return;

        setRemoteEnabled(remote.enabled);
        const nextStorage = remote.enabled
          ? remote.data ?? createInitialStorage()
          : readStorage(window.localStorage) ?? createInitialStorage();

        setStorage(nextStorage);
        setSelectedSessionId(nextStorage.currentSessionId);
        setCanUndoRestore(Boolean(window.localStorage.getItem(BEFORE_RESTORE_KEY)));
        setStatus("ready");
        setError(remote.enabled ? null : "DB 환경변수가 없어 이 브라우저에만 저장됩니다.");
        loadedRef.current = true;
      } catch {
        if (cancelled) return;

        try {
          const restored = readStorage(window.localStorage);
          const nextStorage = restored ?? createInitialStorage();
          setStorage(nextStorage);
          setSelectedSessionId(nextStorage.currentSessionId);
          setCanUndoRestore(Boolean(window.localStorage.getItem(BEFORE_RESTORE_KEY)));
          setStatus("error");
          setError("DB 데이터 복원 실패. 이 브라우저 저장 데이터로 임시로 열었습니다.");
          loadedRef.current = true;
        } catch {
          setStorage(createInitialStorage());
          setStatus("error");
          setError("저장 데이터 복원 실패");
          loadedRef.current = true;
        }
      }
    }

    restoreStorage();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!loadedRef.current || !storage || status === "loading" || suppressSaveRef.current) {
      suppressSaveRef.current = false;
      return;
    }

    const currentStorage = storage;
    let cancelled = false;

    async function saveStorage() {
      try {
        setStatus("saving");
        writeStorage(window.localStorage, currentStorage);
        const savedRemotely = await saveRemoteStorage(currentStorage);
        if (cancelled) return;
        const now = new Date().toISOString();
        setLastSavedAt(now);
        setStatus("saved");
        setRemoteEnabled(savedRemotely);
        setError(savedRemotely ? null : "DB 환경변수가 없어 이 브라우저에만 저장됩니다.");
      } catch {
        if (cancelled) return;
        try {
          writeStorage(window.localStorage, currentStorage);
        } catch {
          // The visible error message below covers local save failure too.
        }
        setStatus("error");
        setError(remoteEnabled ? "DB 저장 실패. 이 브라우저에는 임시 저장했습니다." : "localStorage 저장 실패");
      }
    }

    saveStorage();

    return () => {
      cancelled = true;
    };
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
