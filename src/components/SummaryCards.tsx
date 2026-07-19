"use client";

import type { ChallengeSession } from "@/types/challenge";
import { getSessionStats } from "@/lib/challenge-statistics";

export function SummaryCards({ session }: { session: ChallengeSession }) {
  const stats = getSessionStats(session);
  const cards = [
    ["참여자", `${stats.participantCount}명`],
    ["입력 Day", `${stats.filledDays}일`],
    ["O", `${stats.totalO}회`],
    ["X", `${stats.totalX}회`],
    ["평균", `${stats.averageRate}%`],
  ];

  return (
    <section
      className="rounded-lg border border-zinc-200 bg-white px-4 py-3 text-sm text-zinc-700"
      aria-label="요약 통계"
    >
      <div className="flex flex-wrap items-center gap-y-2">
        {cards.map(([label, value], index) => (
          <div
            key={label}
            className={`flex items-baseline gap-1.5 pr-3 ${index > 0 ? "border-l border-zinc-200 pl-3" : ""}`}
          >
            <span className="font-medium text-zinc-500">{label}</span>
            <span className="text-base font-extrabold text-zinc-950">{value}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
