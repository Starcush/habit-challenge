"use client";

import { useState } from "react";
import { AttendanceTable } from "@/components/AttendanceTable";
import { ChallengeInput } from "@/components/ChallengeInput";
import { OverwriteDayDialog } from "@/components/OverwriteDayDialog";
import { ParsePreview } from "@/components/ParsePreview";
import { SummaryCards } from "@/components/SummaryCards";
import { Toast, type ToastMessage } from "@/components/Toast";
import { useChallengeStorage } from "@/hooks/useChallengeStorage";
import { downloadSessionExcel } from "@/lib/challenge-export";
import { isValidDay, parseChallengeText } from "@/lib/challenge-parser";
import {
  applyDayResults,
  createSession,
  getDefaultTargetGeneration,
  getGenerationOptions,
  getGenerationSessionId,
  getNextGeneration,
  getOverwriteDiff,
  hasExistingResultsForDay,
  isSkippedGeneration,
  removeEmptySessions,
} from "@/lib/challenge-storage";
import type {
  AttendanceResult,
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
    markUserChange,
    error,
    loadFailed,
  } = useChallengeStorage();
  const [input, setInput] = useState("");
  const [parsed, setParsed] = useState<ParsedChallenge | null>(null);
  const [pendingOverwrite, setPendingOverwrite] = useState<PendingOverwrite | null>(null);
  const [generationOverride, setGenerationOverride] = useState<number | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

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
    setPendingOverwrite(null);
    setGenerationOverride(null);
    if (result.generation) {
      const sessionId = getGenerationSessionId(result.generation);
      if (storage?.sessions[sessionId]) {
        setSelectedSessionId(sessionId);
      }
    }
    if (result.day === null) addToast("error", "Day를 찾지 못했습니다.");
    if (result.day !== null && !isValidDay(result.day)) addToast("error", "Day가 1~30 범위를 벗어났습니다.");
    if (result.unparsedLines.length > 0) addToast("error", "일부 줄을 파싱하지 못했습니다.");
    if (result.duplicatedNames.length > 0) addToast("error", "동일한 이름이 두 번 입력되었습니다.");
    if (storage && result.generation !== null && isSkippedGeneration(storage, result.generation)) {
      addToast("error", `${result.generation}기는 순서를 건너뛴 기수입니다. 제목의 기수를 확인해주세요.`);
    }
  };

  const defaultTargetGeneration = storage && parsed ? getDefaultTargetGeneration(storage, parsed) : null;
  const targetGeneration = generationOverride ?? defaultTargetGeneration;
  const generationOptions = storage
    ? getGenerationOptions(storage, defaultTargetGeneration === null ? [] : [defaultTargetGeneration])
    : { existing: [], created: [] };
  const skippedGeneration = Boolean(storage && targetGeneration !== null && isSkippedGeneration(storage, targetGeneration));

  const commitParsedResults = (mode: "partial" | "overwrite") => {
    if (!parsed || !storage || !isValidDay(parsed.day) || !targetGeneration) return;
    const day = parsed.day;
    const generation = targetGeneration;
    const participants = parsed.participants;
    const targetSessionId = getGenerationSessionId(generation);
    markUserChange();
    updateStorage((current) => {
      const baseSession =
        current.sessions[targetSessionId] ??
        createSession({
          id: targetSessionId,
          title: `습관챌린지 ${generation}기`,
          generation,
        });
      const nextSession = applyDayResults(baseSession, day, participants, mode);
      const shouldAutoTitle = nextSession.title === "새 습관 챌린지";
      return {
        ...current,
        currentSessionId: targetSessionId,
        sessions: removeEmptySessions(
          {
            ...current.sessions,
            [targetSessionId]: {
              ...nextSession,
              id: targetSessionId,
              generation,
              title: shouldAutoTitle ? `습관챌린지 ${generation}기` : nextSession.title,
            },
          },
          targetSessionId,
        ),
      };
    });
    setSelectedSessionId(targetSessionId);
    setParsed(null);
    setGenerationOverride(null);
    setPendingOverwrite(null);
    addToast("success", `${generation}기 Day ${day} 기록을 저장했습니다.`);
  };

  const saveParsed = () => {
    if (!parsed || !storage || !isValidDay(parsed.day) || !targetGeneration || parsed.participants.length === 0) {
      addToast("error", "저장할 수 있는 분석 결과가 아닙니다.");
      return;
    }
    const targetSession = storage.sessions[getGenerationSessionId(targetGeneration)];
    if (targetSession && hasExistingResultsForDay(targetSession, parsed.day)) {
      setPendingOverwrite({
        day: parsed.day,
        diff: getOverwriteDiff(targetSession, parsed.day, parsed.participants),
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

  const deleteParticipant = (participantId: string) => {
    if (!window.confirm("참여자를 삭제하시겠습니까?")) return;
    updateSelectedSession((session) => ({
      ...session,
      participants: session.participants.filter((participant) => participant.id !== participantId),
    }));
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

  if (loadFailed) {
    return (
      <main className="min-h-screen p-6">
        <div className="mx-auto max-w-7xl rounded-lg border border-amber-200 bg-amber-50 p-8 text-amber-950" role="alert">
          <p className="font-semibold">{error}</p>
          <button className="primary-button mt-4" onClick={() => window.location.reload()} type="button">
            다시 불러오기
          </button>
        </div>
      </main>
    );
  }

  if (!storage || !selectedSession || !selectedSessionId) {
    return (
      <main className="min-h-screen p-6">
        <div className="mx-auto max-w-7xl rounded-lg border border-zinc-200 bg-white p-8 text-zinc-700">데이터를 불러오는 중입니다.</div>
      </main>
    );
  }

  return (
    <main className="min-h-screen p-4 sm:p-6 lg:p-8">
      <Toast messages={toasts} onClose={(id) => setToasts((current) => current.filter((toast) => toast.id !== id))} />
      <div className="mx-auto flex max-w-7xl flex-col gap-5">
        <header className="rounded-lg border border-zinc-200 bg-white p-6">
          <h1 className="text-3xl font-bold text-zinc-950">습관 챌린지 출석 관리</h1>
          <p className="mt-2 text-zinc-600">기수 표시 없이 D+1~D+30 참여 현황을 붙여넣으세요. 새 회차는 1기부터 순서대로 관리합니다.</p>
        </header>

        {error && (
          <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-950" role="alert">
            {error}
          </div>
        )}

        <ChallengeInput value={input} onChange={setInput} onAnalyze={analyze} />
        <ParsePreview
          parsed={parsed}
          targetGeneration={targetGeneration}
          generationOptions={generationOptions}
          onTargetGenerationChange={setGenerationOverride}
          skippedGeneration={skippedGeneration}
          nextGeneration={storage ? getNextGeneration(storage) : 1}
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
          storage={storage}
          session={selectedSession}
          selectedSessionId={selectedSessionId}
          onSessionSelect={(id) => {
            setSelectedSessionId(id);
          }}
          onExcel={downloadExcel}
          onCellChange={updateCell}
          onNameChange={updateName}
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

    </main>
  );
}
