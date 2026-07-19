"use client";

import { FileDown, Trash2 } from "lucide-react";
import type { AttendanceResult, ChallengeSession, ChallengeStorage } from "@/types/challenge";
import { DAYS } from "@/lib/challenge-storage";
import { getParticipantStats } from "@/lib/challenge-statistics";

function nextResult(value: AttendanceResult): AttendanceResult {
  if (value === null) return "O";
  if (value === "O") return "X";
  return null;
}

export function AttendanceTable({
  storage,
  session,
  selectedSessionId,
  onSessionSelect,
  onExcel,
  onCellChange,
  onNameChange,
  onDeleteParticipant,
}: {
  storage: ChallengeStorage;
  session: ChallengeSession;
  selectedSessionId: string;
  onSessionSelect: (id: string) => void;
  onExcel: () => void;
  onCellChange: (participantId: string, day: number, result: AttendanceResult) => void;
  onNameChange: (participantId: string, name: string) => void;
  onDeleteParticipant: (participantId: string) => void;
}) {
  const sessions = Object.values(storage.sessions).sort((a, b) => {
    const left = a.generation ?? Number.MAX_SAFE_INTEGER;
    const right = b.generation ?? Number.MAX_SAFE_INTEGER;
    if (left !== right) return left - right;
    return b.createdAt.localeCompare(a.createdAt);
  });
  const sortedParticipants = session.participants
    .map((participant, index) => ({
      participant,
      index,
      stats: getParticipantStats(participant),
    }))
    .sort((a, b) => {
      if (b.stats.rate !== a.stats.rate) return b.stats.rate - a.stats.rate;
      if (b.stats.success !== a.stats.success) return b.stats.success - a.stats.success;
      if (a.stats.fail !== b.stats.fail) return a.stats.fail - b.stats.fail;
      return a.index - b.index;
    });

  return (
    <section className="rounded-lg border border-zinc-200 bg-white p-5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h2 className="text-base font-bold text-zinc-950">Day 1~Day 30 누적표</h2>
          <p className="mt-1 text-sm text-zinc-500">참여율 높은 순으로 표시됩니다. 셀 변경 순서: 빈칸 → O → X → 빈칸</p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
          <label className="min-w-56">
            <span className="field-label">기수 선택</span>
            <select
              className="text-input"
              value={selectedSessionId}
              onChange={(event) => onSessionSelect(event.target.value)}
              aria-label="누적표 기수 선택"
            >
              {sessions.map((candidate) => (
                <option key={candidate.id} value={candidate.id}>
                  {candidate.generation ? `${candidate.generation}기` : candidate.title}
                </option>
              ))}
            </select>
          </label>
          <button className="secondary-button" onClick={onExcel} type="button">
            <FileDown size={16} aria-hidden />
            엑셀표로 내보내기
          </button>
        </div>
      </div>
      <div className="mt-4 max-h-[620px] overflow-auto rounded-lg border border-zinc-200">
        <table className="min-w-[1240px] border-collapse text-sm">
          <thead className="sticky top-0 z-20 bg-zinc-100 text-zinc-600">
            <tr>
              <th className="sticky left-0 z-30 w-32 min-w-32 border-b border-r-2 border-zinc-300 bg-zinc-200 px-3 py-3 text-left text-sm font-extrabold text-zinc-950 shadow-[6px_0_12px_-10px_rgba(24,24,27,0.55)]">
                이름
              </th>
              {DAYS.map((day) => (
                <th key={day} className="w-10 border-b border-r border-zinc-200 px-1 py-2 text-center">
                  Day {day}
                </th>
              ))}
              <th className="w-20 border-b border-r border-zinc-200 px-2 py-2 text-center">O</th>
              <th className="w-20 border-b border-r border-zinc-200 px-2 py-2 text-center">X</th>
              <th className="w-24 border-b border-r border-zinc-200 px-2 py-2 text-center">참여율</th>
              <th className="w-20 border-b border-zinc-200 px-2 py-2 text-center">삭제</th>
            </tr>
          </thead>
          <tbody>
            {sortedParticipants.map(({ participant, stats }) => {
              return (
                <tr key={participant.id} className="border-b border-zinc-100">
                  <td className="sticky left-0 z-10 border-r-2 border-zinc-300 bg-zinc-50 p-1.5 shadow-[6px_0_12px_-10px_rgba(24,24,27,0.55)]">
                    <input
                      className="w-full truncate rounded-md border border-transparent bg-white px-2 py-2 text-sm font-extrabold text-zinc-950 outline-none focus:border-teal-500 focus:bg-white focus:ring-2 focus:ring-teal-100 read-only:bg-zinc-50"
                      value={participant.name}
                      onChange={(event) => onNameChange(participant.id, event.target.value)}
                      aria-label={`${participant.name} 이름 수정`}
                      title={participant.name}
                    />
                  </td>
                  {DAYS.map((day) => {
                    const value = participant.results[day] ?? null;
                    return (
                      <td key={day} className="border-r border-zinc-100 p-1 text-center">
                        <button
                          type="button"
                          className={`h-8 w-9 rounded-md border text-sm font-bold disabled:cursor-not-allowed ${
                            value === "O"
                              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                              : value === "X"
                                ? "border-rose-200 bg-rose-50 text-rose-800"
                                : "border-zinc-200 bg-white text-zinc-400"
                          }`}
                          onClick={() => onCellChange(participant.id, day, nextResult(value))}
                          aria-label={`${participant.name} Day ${day} ${value ?? "빈칸"} 변경`}
                        >
                          {value ?? ""}
                        </button>
                      </td>
                    );
                  })}
                  <td className="border-r border-zinc-100 px-2 text-center font-semibold text-emerald-700">{stats.success}</td>
                  <td className="border-r border-zinc-100 px-2 text-center font-semibold text-rose-700">{stats.fail}</td>
                  <td className="border-r border-zinc-100 px-2 text-center font-semibold">{stats.rate}%</td>
                  <td className="px-2 text-center">
                    <button
                      className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-zinc-200 text-rose-700 disabled:cursor-not-allowed disabled:opacity-40"
                      onClick={() => onDeleteParticipant(participant.id)}
                      type="button"
                      aria-label={`${participant.name} 삭제`}
                    >
                      <Trash2 size={16} aria-hidden />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
