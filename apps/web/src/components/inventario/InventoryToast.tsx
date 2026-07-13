"use client";

import { CheckCircle2, X } from "lucide-react";

type InventoryToastProps = {
  message: string | null;
  onDismiss: () => void;
};

export function InventoryToast({ message, onDismiss }: InventoryToastProps) {
  if (!message) return null;

  return (
    <div
      role="status"
      className="fixed bottom-6 left-1/2 z-50 flex max-w-md -translate-x-1/2 items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm font-medium text-emerald-800 shadow-lg backdrop-blur dark:text-emerald-200"
    >
      <CheckCircle2 className="h-4 w-4 shrink-0" />
      <span className="flex-1">{message}</span>
      <button
        type="button"
        onClick={onDismiss}
        className="rounded-md p-1 text-emerald-700/70 hover:bg-emerald-500/10 dark:text-emerald-300"
        aria-label="Cerrar aviso"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
