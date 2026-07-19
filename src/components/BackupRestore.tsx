"use client";

import { FileDown } from "lucide-react";

export function BackupRestore({
  onExcel,
}: {
  onExcel: () => void;
}) {
  return (
    <section className="rounded-lg border border-zinc-200 bg-white p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-zinc-950">내보내기</h2>
          <p className="mt-1 text-sm text-zinc-500">현재 회차 누적표를 엑셀로 다운로드합니다.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button className="secondary-button" type="button" onClick={onExcel}>
            <FileDown size={16} aria-hidden />엑셀 다운로드
          </button>
        </div>
      </div>
    </section>
  );
}
