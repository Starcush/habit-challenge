"use client";

import { useRef, useState, type ChangeEvent } from "react";
import { AttendanceTable } from "@/components/AttendanceTable";
import { BackupRestore } from "@/components/BackupRestore";
import { ChallengeInput } from "@/components/ChallengeInput";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { NewSessionDialog } from "@/components/NewSessionDialog";
import { OverwriteDayDialog } from "@/components/OverwriteDayDialog";
import { ParsePreview } from "@/components/ParsePreview";
import { SessionSelector } from "@/components/SessionSelector";
import { SummaryCards } from "@/components/SummaryCards";
import { Toast, type ToastMessage } from "@/components/Toast";
import { useChallengeStorage } from "@/hooks/useChallengeStorage";
import { createBackupFilename, createChallengeBackup, getBackupPreview, isValidChallengeBackup } from "@/lib/challenge-backup";
import { downloadSessionExcel } from "@/lib/challenge-export";
import { isValidDay, parseChallengeText } from "@/lib/challenge-parser";
import {
  applyDayResults,
  createParticipant,
  createSession,
  getOverwriteDiff,
  hasExistingResultsForDay,
  normalizeParticipant,
} from "@/lib/challenge-storage";
import type {
  AttendanceResult,
  ChallengeBackup,
  ChallengeSession,
  DayOverwriteDiff,
  ParsedChallenge,
  PreviewAttendanceResult,
} from "@/types/challenge";

type PendingOverwrite = {
  day: number;
  diff: DayOverwriteDiff;
};

export default function Home() {
  const {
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
  } = useChallengeStorage();
  const [input, setInput] = useState("");
  const [parsed, setParsed] = useState<ParsedChallenge | null>(null);
  const [editMode, setEditMode] = useState(false);
  const [pendingOverwrite, setPendingOverwrite] = useState<PendingOverwrite | null>(null);
  const [showNewSession, setShowNewSession] = useState(false);
  const [pendingRestore, setPendingRestore] = useState<ChallengeBackup | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const readOnly = Boolean(storage && selectedSessionId !== storage.currentSessionId && !editMode);

  const addToast = (type: ToastMessage["type"], message: string) => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((current) => [...current, { id, type, message }]);
    window.setTimeout(() => setToasts((current) => current.filter((toast) => toast.id !== id)), 4200);
  };

  const updateSelectedSession = (updater: ChallengeSession | ((session: ChallengeSession) => ChallengeSession)) => {
    if (!selectedSession || !selectedSessionId) return;
    markUserChange();
    updateStorage((current) => {
      const session = typeof updater === "function" ? updater(current.sessions[selectedSessionId]) : updater;
      return {
        ...current,
        sessions: {
          ...current.sessions,
          [selectedSessionId]: { ...session, updatedAt: new Date().toISOString() },
        },
      };
    });
  };

  const analyze = () => {
    const result = parseChallengeText(input);
    setParsed(result);
    if (!result.generation) addToast("error", "기수를 찾지 못했습니다.");
    if (result.day === null) addToast("error", "Day를 찾지 못했습니다.");
    if (result.day !== null && !isValidDay(result.day)) addToast("error", "Day가 1~30 범위를 벗어났습니다.");
    if (result.unparsedLines.length > 0) addToast("error", "일부 줄을 파싱하지 못했습니다.");
    if (result.duplicatedNames.length > 0) addToast("error", "동일한 이름이 두 번 입력되었습니다.");
  };

  const commitParsedResults = (mode: "partial" | "overwrite") => {
    if (!parsed || !selectedSession || !selectedSessionId || !isValidDay(parsed.day) || !parsed.generation) return;
    const day = parsed.day;
    const generation = parsed.generation;
    const participants = parsed.participants;
    markUserChange();
    updateStorage((current) => {
      const baseSession = current.sessions[selectedSessionId];
      const nextSession = applyDayResults(baseSession, day, participants, mode);
      const shouldAutoTitle = nextSession.title === "새 습관 챌린지";
      return {
        ...current,
        sessions: {
          ...current.sessions,
          [selectedSessionId]: {
            ...nextSession,
            generation,
            title: shouldAutoTitle ? `습관챌린지 ${generation}기` : nextSession.title,
          },
        },
      };
    });
    setPendingOverwrite(null);
    addToast("success", `Day ${day} 기록을 저장했습니다.`);
  };

  const saveParsed = () => {
    if (!parsed || !selectedSession || !isValidDay(parsed.day) || !parsed.generation || parsed.participants.length === 0) {
      addToast("error", "저장할 수 있는 분석 결과가 아닙니다.");
      return;
    }
    if (readOnly) {
      addToast("error", "이전 회차는 편집 모드를 켠 뒤 수정할 수 있습니다.");
      return;
    }
    if (hasExistingResultsForDay(selectedSession, parsed.day)) {
      setPendingOverwrite({
        day: parsed.day,
        diff: getOverwriteDiff(selectedSession, parsed.day, parsed.participants),
      });
      addToast("info", "이미 저장된 Day입니다. 저장 방식을 선택해주세요.");
      return;
    }
    commitParsedResults("partial");
  };

  const updateCell = (participantId: string, day: number, result: AttendanceResult) => {
    updateSelectedSession((session) => ({
      ...session,
      participants: session.participants.map((participant) =>
        participant.id === participantId
          ? { ...participant, results: { ...participant.results, [day]: result }, updatedAt: new Date().toISOString() }
          : participant,
      ),
    }));
  };

  const updateName = (participantId: string, name: string) => {
    updateSelectedSession((session) => ({
      ...session,
      participants: session.participants.map((participant) =>
        participant.id === participantId ? { ...participant, name, updatedAt: new Date().toISOString() } : participant,
      ),
    }));
  };

  const addParticipant = () => {
    updateSelectedSession((session) => ({
      ...session,
      participants: [...session.participants, createParticipant(`새 참여자 ${session.participants.length + 1}`)],
    }));
  };

  const deleteParticipant = (participantId: string) => {
    if (!window.confirm("참여자를 삭제하시겠습니까?")) return;
    updateSelectedSession((session) => ({
      ...session,
      participants: session.participants.filter((participant) => participant.id !== participantId),
    }));
  };

  const downloadJsonBackup = () => {
    if (!storage) return;
    try {
      const backup = createChallengeBackup(storage);
      const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = createBackupFilename();
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      addToast("success", "JSON 백업 파일을 다운로드했습니다.");
    } catch {
      addToast("error", "JSON 백업 생성 실패");
    }
  };

  const handleRestoreFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      addToast("error", "JSON 파일 크기가 너무 큽니다.");
      return;
    }
    try {
      const raw = await file.text();
      const value = JSON.parse(raw) as unknown;
      if (!isValidChallengeBackup(value)) {
        addToast("error", "올바른 습관 챌린지 백업 파일이 아닙니다. 파일이 손상되었거나 지원하지 않는 형식입니다.");
        return;
      }
      setPendingRestore(value);
    } catch {
      addToast("error", "JSON 파일 읽기 실패");
    }
  };

  const startNewSession = (keepParticipants: boolean, deleteCurrent = false) => {
    if (!storage || !selectedSession) return;
    const now = new Date().toISOString();
    const participants = keepParticipants ? selectedSession.participants.map(normalizeParticipant) : [];
    const nextSession = createSession({
      title: "새 습관 챌린지",
      participants,
    });
    markUserChange();
    updateStorage((current) => {
      const sessions = { ...current.sessions };
      if (deleteCurrent) {
        delete sessions[current.currentSessionId];
      } else {
        sessions[current.currentSessionId] = { ...sessions[current.currentSessionId], completedAt: now, updatedAt: now };
      }
      sessions[nextSession.id] = nextSession;
      return {
        ...current,
        currentSessionId: nextSession.id,
        sessions,
      };
    });
    setSelectedSessionId(nextSession.id);
    setEditMode(false);
    setShowNewSession(false);
    addToast("success", "새 회차를 시작했습니다.");
  };

  const downloadExcel = () => {
    if (!selectedSession) return;
    try {
      downloadSessionExcel(selectedSession);
      addToast("success", "엑셀 파일을 다운로드했습니다.");
    } catch {
      addToast("error", "엑셀 생성 실패");
    }
  };

  if (!storage || !selectedSession || !selectedSessionId) {
    return (
      <main className="min-h-screen p-6">
        <div className="mx-auto max-w-7xl rounded-lg border border-zinc-200 bg-white p-8 text-zinc-700">데이터를 불러오는 중입니다.</div>
      </main>
    );
  }

  const restorePreview = pendingRestore ? getBackupPreview(pendingRestore) : null;

  return (
    <main className="min-h-screen p-4 sm:p-6 lg:p-8">
      <Toast messages={toasts} onClose={(id) => setToasts((current) => current.filter((toast) => toast.id !== id))} />
      <div className="mx-auto flex max-w-7xl flex-col gap-5">
        <header className="rounded-lg border border-zinc-200 bg-white p-6">
          <p className="text-sm font-bold text-teal-700">localStorage 자동 저장</p>
          <h1 className="mt-2 text-3xl font-bold text-zinc-950">습관 챌린지 출석 관리</h1>
          <p className="mt-2 text-zinc-600">매일 전달받은 참여 현황을 붙여넣어 Day 1~30 기록을 관리하세요.</p>
        </header>

        <SessionSelector
          storage={storage}
          selectedSessionId={selectedSessionId}
          onSelect={(id) => {
            setSelectedSessionId(id);
            setEditMode(false);
          }}
          onNewSession={() => setShowNewSession(true)}
          onTitleChange={(title) => updateSelectedSession((session) => ({ ...session, title }))}
          editMode={editMode}
          onEditModeChange={setEditMode}
          status={status}
          lastSavedAt={lastSavedAt}
          error={error}
        />

        <BackupRestore
          storage={storage}
          inputRef={fileInputRef}
          onExcel={downloadExcel}
          onBackup={downloadJsonBackup}
          onRestoreFile={handleRestoreFile}
          canUndoRestore={canUndoRestore}
          onUndoRestore={() => {
            if (undoRestore()) addToast("success", "복원 이전 상태로 되돌렸습니다.");
          }}
        />

        <ChallengeInput value={input} onChange={setInput} onAnalyze={analyze} />
        <ParsePreview
          parsed={parsed}
          onResultChange={(index, result: PreviewAttendanceResult) => {
            setParsed((current) =>
              current
                ? {
                    ...current,
                    participants: current.participants.map((participant, participantIndex) =>
                      participantIndex === index ? { ...participant, result } : participant,
                    ),
                  }
                : current,
            );
          }}
          onSave={saveParsed}
        />

        <SummaryCards session={selectedSession} />
        <AttendanceTable
          session={selectedSession}
          readOnly={readOnly}
          onCellChange={updateCell}
          onNameChange={updateName}
          onAddParticipant={addParticipant}
          onDeleteParticipant={deleteParticipant}
        />
      </div>

      {pendingOverwrite && (
        <OverwriteDayDialog
          day={pendingOverwrite.day}
          diff={pendingOverwrite.diff}
          onPartial={() => commitParsedResults("partial")}
          onOverwrite={() => commitParsedResults("overwrite")}
          onCancel={() => setPendingOverwrite(null)}
        />
      )}

      {showNewSession && (
        <NewSessionDialog
          onKeep={(keepParticipants) => startNewSession(keepParticipants)}
          onDownloadAndStart={() => {
            downloadExcel();
            startNewSession(true);
          }}
          onDeleteAndStart={() => startNewSession(false, true)}
          onCancel={() => setShowNewSession(false)}
        />
      )}

      {pendingRestore && restorePreview && (
        <ConfirmDialog
          title="JSON 백업 복원 확인"
          onClose={() => setPendingRestore(null)}
          actions={
            <>
              <button className="secondary-button" onClick={() => setPendingRestore(null)} type="button">취소</button>
              <button
                className="primary-button"
                onClick={() => {
                  replaceStorageFromBackup(pendingRestore.data);
                  setPendingRestore(null);
                  addToast("success", "JSON 백업을 복원했습니다.");
                }}
                type="button"
              >
                백업 파일로 복원
              </button>
            </>
          }
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <p>백업 생성일: {new Intl.DateTimeFormat("ko-KR", { dateStyle: "medium", timeStyle: "short" }).format(new Date(restorePreview.exportedAt))}</p>
            <p>회차 수: {restorePreview.sessionCount}개</p>
            <p>현재 회차 이름: {restorePreview.currentTitle}</p>
            <p>전체 참여자 수: {restorePreview.participantCount}명</p>
            <p>전체 O 개수: {restorePreview.totalO}개</p>
            <p>전체 X 개수: {restorePreview.totalX}개</p>
          </div>
          <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-4 text-amber-950">
            복원하면 현재 브라우저에 저장된 데이터가 백업 파일의 내용으로 교체됩니다. 현재 기록을 보관하려면 먼저 JSON 백업을 다운로드해주세요.
          </div>
        </ConfirmDialog>
      )}
    </main>
  );
}
