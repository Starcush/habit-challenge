"use client";

import { Eraser, FileText, Search } from "lucide-react";
import { SAMPLE_INPUT } from "@/lib/challenge-parser";

export function ChallengeInput({
  value,
  onChange,
  onAnalyze,
}: {
  value: string;
  onChange: (value: string) => void;
  onAnalyze: () => void;
}) {
  return (
    <section className="rounded-lg border border-zinc-200 bg-white p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-bold text-zinc-950">텍스트 입력</h2>
          <p className="mt-1 text-sm text-zinc-500">기수 표시 없이 카카오톡 참여 현황을 그대로 붙여넣으세요. D+1로 다시 시작하면 새 기수를 선택할 수 있어요.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button className="secondary-button" onClick={() => onChange(SAMPLE_INPUT)} type="button">
            <FileText size={16} aria-hidden />
            예시 불러오기
          </button>
          <button className="secondary-button" onClick={() => onChange("")} type="button">
            <Eraser size={16} aria-hidden />
            입력 내용 지우기
          </button>
        </div>
      </div>
      <textarea
        className="mt-4 min-h-72 w-full resize-y rounded-lg border border-zinc-300 bg-white p-4 text-sm leading-6 outline-none transition focus:border-zinc-900 focus:ring-4 focus:ring-zinc-200"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder="[습관챌린지 D+1]&#10;1. 백수정 : 🌳&#10;2. 김윤정 :"
        aria-label="참여 현황 텍스트"
      />
      <div className="mt-3 flex justify-end">
        <button className="primary-button" onClick={onAnalyze} type="button">
          <Search size={16} aria-hidden />
          분석하기
        </button>
      </div>
    </section>
  );
}
