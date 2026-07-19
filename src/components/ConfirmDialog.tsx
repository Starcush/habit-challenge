"use client";

import type { ReactNode } from "react";

export function ConfirmDialog({
  title,
  children,
  actions,
  onClose,
}: {
  title: string;
  children: ReactNode;
  actions: ReactNode;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-zinc-950/35 p-4" role="dialog" aria-modal="true">
      <div className="w-full max-w-2xl rounded-xl bg-white p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <h2 className="text-lg font-bold text-zinc-950">{title}</h2>
          <button className="text-sm font-semibold text-zinc-500 hover:text-zinc-900" onClick={onClose} aria-label="모달 닫기">
            닫기
          </button>
        </div>
        <div className="mt-4 text-sm text-zinc-700">{children}</div>
        <div className="mt-6 flex flex-wrap justify-end gap-2">{actions}</div>
      </div>
    </div>
  );
}
