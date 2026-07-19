"use client";

export type ToastMessage = {
  id: string;
  type: "success" | "error" | "info";
  message: string;
};

export function Toast({ messages, onClose }: { messages: ToastMessage[]; onClose: (id: string) => void }) {
  return (
    <div className="fixed right-4 top-4 z-50 flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2" aria-live="polite">
      {messages.map((toast) => (
        <div
          key={toast.id}
          className={`rounded-lg border px-4 py-3 text-sm shadow-lg ${
            toast.type === "error"
              ? "border-rose-200 bg-rose-50 text-rose-900"
              : toast.type === "success"
                ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                : "border-sky-200 bg-sky-50 text-sky-900"
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <span>{toast.message}</span>
            <button className="font-semibold" onClick={() => onClose(toast.id)} aria-label="알림 닫기">
              닫기
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
