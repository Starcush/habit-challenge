"use client";

import type { ChallengeSession } from "@/types/challenge";
import { getSessionStats } from "@/lib/challenge-statistics";

export function SummaryCards({ session }: { session: ChallengeSession }) {
  const stats = getSessionStats(session);
  const cards = [
    ["총 참여자 수", `${stats.participantCount}명`],
    ["입력된 Day", `${stats.filledDays}일`],
    ["전체 O 횟수", `${stats.totalO}회`],
    ["전체 X 횟수", `${stats.totalX}회`],
    ["평균 참여율", `${stats.averageRate}%`],
  ];

  return (
    <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5" aria-label="요약 통계">
      {cards.map(([label, value]) => (
        <div key={label} className="rounded-lg border border-zinc-200 bg-white p-4">
          <p className="text-xs font-medium text-zinc-500">{label}</p>
          <p className="mt-2 text-2xl font-bold text-zinc-950">{value}</p>
        </div>
      ))}
    </section>
  );
}
