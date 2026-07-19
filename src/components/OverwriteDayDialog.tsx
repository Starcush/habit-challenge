"use client";

import type { DayOverwriteDiff } from "@/types/challenge";
import { ConfirmDialog } from "./ConfirmDialog";

export function OverwriteDayDialog({
  day,
  diff,
  onPartial,
  onOverwrite,
  onCancel,
}: {
  day: number;
  diff: DayOverwriteDiff;
  onPartial: () => void;
  onOverwrite: () => void;
  onCancel: () => void;
}) {
  return (
    <ConfirmDialog
      title={`이미 저장된 Day ${day}입니다`}
      onClose={onCancel}
      actions={
        <>
          <button className="secondary-button" onClick={onCancel} type="button">취소</button>
          <button className="secondary-button" onClick={onOverwrite} type="button">전체 덮어쓰기</button>
          <button className="primary-button" onClick={onPartial} type="button">입력된 참여자만 수정</button>
        </>
      }
    >
      <p className="font-semibold text-zinc-950">권장 선택은 입력된 참여자만 수정입니다.</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <DiffList title="결과 변경" items={diff.changedParticipants.map((item) => `${item.name}: ${item.current ?? "빈칸"} → ${item.next}`)} />
        <DiffList title="새로 추가" items={diff.newParticipants} />
        <DiffList title="새 입력에 없음" items={diff.missingParticipants} />
      </div>
    </ConfirmDialog>
  );
}

function DiffList({ title, items }: { title: string; items: string[] }) {
  return (
    <div className="rounded-lg bg-zinc-50 p-3">
      <p className="font-semibold text-zinc-900">{title}</p>
      {items.length > 0 ? (
        <ul className="mt-2 space-y-1 text-zinc-600">
          {items.map((item) => <li key={item}>{item}</li>)}
        </ul>
      ) : (
        <p className="mt-2 text-zinc-500">없음</p>
      )}
    </div>
  );
}
