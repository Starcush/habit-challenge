"use client";

import { Download, FileDown, RotateCcw, Upload } from "lucide-react";
import type { ChangeEvent, RefObject } from "react";
import type { ChallengeStorage } from "@/types/challenge";

export function BackupRestore({
  storage,
  inputRef,
  onExcel,
  onBackup,
  onRestoreFile,
  canUndoRestore,
  onUndoRestore,
}: {
  storage: ChallengeStorage;
  inputRef: RefObject<HTMLInputElement | null>;
  onExcel: () => void;
  onBackup: () => void;
  onRestoreFile: (event: ChangeEvent<HTMLInputElement>) => void;
  canUndoRestore: boolean;
  onUndoRestore: () => void;
}) {
  return (
    <section className="rounded-lg border border-zinc-200 bg-white p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-zinc-950">내보내기와 복원</h2>
          <p className="mt-1 text-sm text-zinc-500">
            <span className="sm:hidden">엑셀 다운로드를 사용할 수 있습니다.</span>
            <span className="hidden sm:inline">엑셀 다운로드, JSON 백업, JSON 복원을 사용할 수 있습니다.</span>
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button className="secondary-button" type="button" onClick={onExcel}>
            <FileDown size={16} aria-hidden />엑셀 다운로드
          </button>
          <button className="secondary-button hidden sm:inline-flex" type="button" onClick={onBackup}>
            <Download size={16} aria-hidden />JSON 백업
          </button>
          <button className="secondary-button hidden sm:inline-flex" type="button" onClick={() => inputRef.current?.click()}>
            <Upload size={16} aria-hidden />JSON 복원
          </button>
          {canUndoRestore && (
            <button className="secondary-button hidden sm:inline-flex" type="button" onClick={onUndoRestore}>
              <RotateCcw size={16} aria-hidden />복원 이전 상태로 되돌리기
            </button>
          )}
        </div>
      </div>
      <input ref={inputRef} type="file" accept=".json,application/json" hidden onChange={onRestoreFile} aria-label="JSON 백업 파일 선택" />
      <p className="sr-only">저장된 회차 수: {Object.keys(storage.sessions).length}</p>
    </section>
  );
}
