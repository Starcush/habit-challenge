"use client";

import { useState } from "react";
import { ConfirmDialog } from "./ConfirmDialog";

export function NewSessionDialog({
  onKeep,
  onDownloadAndStart,
  onDeleteAndStart,
  onCancel,
}: {
  onKeep: (keepParticipants: boolean) => void;
  onDownloadAndStart: () => void;
  onDeleteAndStart: () => void;
  onCancel: () => void;
}) {
  const [keepParticipants, setKeepParticipants] = useState(true);
  const [deleteConfirm, setDeleteConfirm] = useState(false);

  return (
    <ConfirmDialog
      title="새 회차 시작"
      onClose={onCancel}
      actions={
        <>
          <button className="secondary-button" onClick={onCancel} type="button">취소</button>
          <button className="secondary-button" onClick={onDownloadAndStart} type="button">엑셀 다운로드 후 새 회차 시작</button>
          <button className="primary-button" onClick={() => onKeep(keepParticipants)} type="button">기존 기록 보관 후 새 회차 시작</button>
        </>
      }
    >
      <div className="space-y-4">
        <label className="flex items-center gap-2 rounded-lg border border-zinc-200 p-3">
          <input type="checkbox" checked={keepParticipants} onChange={(event) => setKeepParticipants(event.target.checked)} />
          기존 참여자 명단 유지
        </label>
        <div className="rounded-lg border border-rose-200 bg-rose-50 p-4 text-rose-950">
          <p className="font-bold">기존 기록 삭제 후 새 회차 시작</p>
          <p className="mt-1">현재 회차를 보관하지 않고 삭제합니다. 한 번 더 확인해야 실행됩니다.</p>
          {deleteConfirm ? (
            <button className="mt-3 rounded-md bg-rose-700 px-3 py-2 text-sm font-bold text-white" onClick={onDeleteAndStart} type="button">
              정말 삭제하고 새 회차 시작
            </button>
          ) : (
            <button className="mt-3 rounded-md border border-rose-300 px-3 py-2 text-sm font-bold text-rose-800" onClick={() => setDeleteConfirm(true)} type="button">
              삭제 시작 선택
            </button>
          )}
        </div>
      </div>
    </ConfirmDialog>
  );
}
