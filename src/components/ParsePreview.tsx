"use client";

import { Save } from "lucide-react";
import type { ParsedChallenge, PreviewAttendanceResult } from "@/types/challenge";
import { isValidDay } from "@/lib/challenge-parser";
import type { GenerationOptions } from "@/lib/challenge-storage";

export function ParsePreview({
  parsed,
  targetGeneration,
  generationOptions,
  onTargetGenerationChange,
  skippedGeneration,
  nextGeneration,
  onResultChange,
  onSave,
}: {
  parsed: ParsedChallenge | null;
  targetGeneration: number | null;
  generationOptions: GenerationOptions;
  onTargetGenerationChange: (generation: number) => void;
  skippedGeneration: boolean;
  nextGeneration: number;
  onResultChange: (index: number, result: PreviewAttendanceResult) => void;
  onSave: () => void;
}) {
  if (!parsed) return null;

  const successCount = parsed.participants.filter((participant) => participant.result === "O").length;
  const failCount = parsed.participants.filter((participant) => participant.result === "X").length;
  const canSave = Boolean(targetGeneration && isValidDay(parsed.day) && parsed.participants.length > 0);
  const createsGeneration = targetGeneration !== null && generationOptions.created.includes(targetGeneration);

  return (
    <section className="rounded-lg border border-zinc-200 bg-white p-5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="text-base font-bold text-zinc-950">분석 결과 미리보기</h2>
          <p className="mt-1 text-sm text-zinc-500">저장 전 판정을 확인하고 직접 수정할 수 있습니다.</p>
        </div>
        <button className="primary-button disabled:cursor-not-allowed disabled:opacity-50" disabled={!canSave} onClick={onSave} type="button">
          <Save size={16} aria-hidden />
          {targetGeneration}기 Day {parsed.day ?? "-"} 기록 저장
        </button>
      </div>

      <div className="mt-4 flex flex-col gap-2 rounded-lg border border-teal-200 bg-teal-50 p-4 text-sm text-teal-950 sm:flex-row sm:items-center">
        <label className="font-bold" htmlFor="target-generation">
          저장할 기수
        </label>
        <select
          id="target-generation"
          className="rounded-md border border-teal-300 bg-white px-3 py-1.5 font-bold text-zinc-950"
          value={targetGeneration ?? ""}
          onChange={(event) => onTargetGenerationChange(Number(event.target.value))}
        >
          {generationOptions.existing.length > 0 && (
            <optgroup label="저장된 기수 (최근 순)">
              {generationOptions.existing.map((generation) => (
                <option key={generation} value={generation}>
                  {generation}기
                </option>
              ))}
            </optgroup>
          )}
          <optgroup label="새 기수">
            {generationOptions.created.map((generation) => (
              <option key={generation} value={generation}>
                {generation}기 새로 시작
              </option>
            ))}
          </optgroup>
        </select>
        {createsGeneration && <p>저장하면 {targetGeneration}기가 새로 만들어집니다. 이전 기수 기록은 그대로 남아요.</p>}
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {[
          ["감지한 Day", parsed.day ? `Day ${parsed.day}` : "찾지 못함"],
          ["참여자 수", `${parsed.participants.length}명`],
          ["O 인원 수", `${successCount}명`],
          ["X 인원 수", `${failCount}명`],
        ].map(([label, value]) => (
          <div key={label} className="rounded-lg bg-zinc-50 p-3">
            <p className="text-[11px] font-medium text-zinc-500">{label}</p>
            <p className="mt-1 text-base font-bold text-zinc-950">{value}</p>
          </div>
        ))}
      </div>

      {(skippedGeneration || parsed.unparsedLines.length > 0 || parsed.duplicatedNames.length > 0 || !isValidDay(parsed.day)) && (
        <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
          {skippedGeneration && (
            <p className="font-bold">
              {targetGeneration}기는 아직 없는 기수이고 다음 순서({nextGeneration}기)도 아닙니다. 제목의 기수 번호가 맞는지 확인해주세요.
            </p>
          )}
          {parsed.day === null && <p>Day를 찾지 못했습니다.</p>}
          {parsed.day !== null && !isValidDay(parsed.day) && <p>Day가 1~30 범위를 벗어났습니다.</p>}
          {parsed.unparsedLines.length > 0 && <p>파싱하지 못한 줄: {parsed.unparsedLines.join(", ")}</p>}
          {parsed.duplicatedNames.length > 0 && <p>동일한 이름이 두 번 입력됨: {parsed.duplicatedNames.join(", ")}</p>}
        </div>
      )}

      <div className="mt-4 max-h-80 overflow-auto rounded-lg border border-zinc-200">
        <table className="w-full min-w-96 text-left text-sm">
          <thead className="sticky top-0 bg-zinc-100 text-zinc-600">
            <tr>
              <th className="px-3 py-2">번호</th>
              <th className="px-3 py-2">이름</th>
              <th className="px-3 py-2">판정</th>
            </tr>
          </thead>
          <tbody>
            {parsed.participants.map((participant, index) => (
              <tr key={`${participant.name}-${index}`} className="border-t border-zinc-100">
                <td className="px-3 py-2 text-zinc-500">{participant.order ?? "-"}</td>
                <td className="px-3 py-2 font-medium text-zinc-900">{participant.name}</td>
                <td className="px-3 py-2">
                  <select
                    className={`rounded-md border px-2 py-1 font-bold ${participant.result === "O" ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-rose-200 bg-rose-50 text-rose-800"}`}
                    value={participant.result}
                    onChange={(event) => onResultChange(index, event.target.value as PreviewAttendanceResult)}
                    aria-label={`${participant.name} 판정 수정`}
                  >
                    <option value="O">O</option>
                    <option value="X">X</option>
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
