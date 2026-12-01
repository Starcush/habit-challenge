"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ChallengeStorage, StorageStatus } from "@/types/challenge";
import {
  BEFORE_RESTORE_KEY,
  createInitialStorage,
  parseStoredStorage,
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
  const [loadFailed, setLoadFailed] = useState(false);
  const loadedRef = useRef(false);
  const suppressSaveRef = useRef(false);

  useEffect(() => {
    let cancelled = false;

    async function restoreStorage() {
      try {
        const remote = await fetchRemoteStorage();
        if (cancelled) return;

        setRemoteEnabled(remote.enabled);
        const nextStorage = remote.data ?? createInitialStorage();

        setStorage(nextStorage);
        setSelectedSessionId(nextStorage.currentSessionId);
        setCanUndoRestore(Boolean(window.localStorage.getItem(BEFORE_RESTORE_KEY)));
        setStatus("ready");
        setError(remote.enabled ? null : "Firebase 환경변수가 없어 데이터베이스에 저장되지 않습니다.");
        loadedRef.current = true;
      } catch {
        if (cancelled) return;

        // Never fall back to an empty storage here: the save effect would PUT it
        // and the API would delete every stored generation document.
        setStorage(null);
        setSelectedSessionId(null);
        setCanUndoRestore(false);
        setStatus("error");
        setLoadFailed(true);
        setError("DB에서 기록을 불러오지 못했습니다. 기존 기록 보호를 위해 저장을 중단했습니다. 잠시 후 다시 시도해주세요.");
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
        setError(savedRemotely ? null : "Firebase 환경변수가 없어 데이터베이스에 저장되지 않습니다.");
      } catch {
        if (cancelled) return;
        try {
          writeStorage(window.localStorage, currentStorage);
        } catch {
          // The visible error message below covers local save failure too.
        }
        setStatus("error");
        setError(remoteEnabled ? "DB 저장 실패. Firebase 연결을 확인해주세요." : "DB 저장이 비활성화되어 있습니다.");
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
    loadFailed,
  };
}
