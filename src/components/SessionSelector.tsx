"use client";

import { Plus } from "lucide-react";
import type { ChallengeStorage, StorageStatus } from "@/types/challenge";

const formatDateTime = (value: string | null) =>
  value
    ? new Intl.DateTimeFormat("ko-KR", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value))
    : "-";

export function SessionSelector({
  storage,
  selectedSessionId,
  onSelect,
  onNewSession,
  onTitleChange,
  editMode,
  onEditModeChange,
  status,
  lastSavedAt,
  error,
}: {
  storage: ChallengeStorage;
  selectedSessionId: string;
  onSelect: (id: string) => void;
  onNewSession: () => void;
  onTitleChange: (title: string) => void;
  editMode: boolean;
  onEditModeChange: (value: boolean) => void;
  status: StorageStatus;
  lastSavedAt: string | null;
  error: string | null;
}) {
  const selected = storage.sessions[selectedSessionId];
  const isCurrent = selectedSessionId === storage.currentSessionId;
  const statusText =
    status === "loading"
      ? "불러오는 중..."
      : status === "saving"
        ? "저장 중..."
        : status === "saved" || status === "ready"
          ? "자동 저장 완료"
          : "저장에 실패했습니다";

  return (
    <section className="rounded-lg border border-zinc-200 bg-white p-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="grid flex-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label className="sm:col-span-2">
            <span className="field-label">현재 회차 이름</span>
            <input
              className="text-input"
              value={selected.title}
              onChange={(event) => onTitleChange(event.target.value)}
              disabled={!isCurrent && !editMode}
              aria-label="회차 이름"
            />
          </label>
          <label>
            <span className="field-label">이전 회차 선택</span>
            <select className="text-input" value={selectedSessionId} onChange={(event) => onSelect(event.target.value)} aria-label="회차 선택">
              {Object.values(storage.sessions)
                .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
                .map((session) => (
                  <option key={session.id} value={session.id}>
                    {session.title} {session.id === storage.currentSessionId ? "(현재)" : ""}
                  </option>
                ))}
            </select>
          </label>
          <div className="hidden sm:block">
            <span className="field-label">편집 모드</span>
            <label className="flex h-11 items-center gap-2 rounded-lg border border-zinc-300 px-3 text-sm">
              <input
                type="checkbox"
                checked={isCurrent || editMode}
                disabled={isCurrent}
                onChange={(event) => onEditModeChange(event.target.checked)}
              />
              이전 회차 수정 허용
            </label>
          </div>
        </div>
        <button className="primary-button" type="button" onClick={onNewSession}>
          <Plus size={16} aria-hidden />새 회차 시작
        </button>
      </div>
      <div className="mt-4 grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-5">
        <Info label="기수" value={selected.generation ? `${selected.generation}기` : "미지정"} />
        <Info className="hidden sm:block" label="생성일" value={formatDateTime(selected.createdAt)} />
        <Info className="hidden sm:block" label="마지막 저장 시간" value={formatDateTime(lastSavedAt ?? selected.updatedAt)} />
        <Info className="hidden sm:block" label="자동 저장 상태" value={statusText} />
        <Info className="hidden sm:block" label="안내" value={error ?? (isCurrent ? "현재 회차" : "이전 회차 읽기 전용")} />
      </div>
    </section>
  );
}

function Info({ label, value, className = "" }: { label: string; value: string; className?: string }) {
  return (
    <div className={`rounded-lg bg-zinc-50 p-3 ${className}`}>
      <p className="text-xs font-medium text-zinc-500">{label}</p>
      <p className="mt-1 font-semibold text-zinc-950">{value}</p>
    </div>
  );
}
