'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, Trash2, X } from 'lucide-react';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'تأیید و حذف',
  cancelLabel = 'انصراف',
  danger = true,
  loading = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={() => !loading && onCancel()}
          className="fixed inset-0 z-[120] flex items-center justify-center bg-stone-950/55 p-4 backdrop-blur-[2px]"
          dir="rtl"
          role="dialog"
          aria-modal="true"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 8 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[90dvh] w-full max-w-md flex-col overflow-hidden rounded-3xl border border-stone-200/80 bg-white shadow-[0_30px_80px_-20px_rgba(28,25,23,0.4)]"
          >
            <div className="flex flex-1 items-start gap-3 overflow-y-auto p-4 pb-3 sm:gap-3.5 sm:p-6 sm:pb-4">
              <div
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl sm:h-12 sm:w-12 ${
                  danger
                    ? 'bg-rose-50 text-rose-600 ring-1 ring-rose-200/80'
                    : 'bg-amber-50 text-amber-600 ring-1 ring-amber-200/80'
                }`}
              >
                {danger ? <Trash2 className="h-5 w-5" /> : <AlertTriangle className="h-5 w-5" />}
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="break-words text-base font-black text-stone-900">{title}</h3>
                <p className="mt-1.5 break-words text-xs leading-6 text-stone-600">{description}</p>
              </div>
              <button
                type="button"
                disabled={loading}
                onClick={onCancel}
                aria-label="بستن"
                className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl text-stone-400 transition hover:bg-stone-100 hover:text-stone-700 disabled:opacity-40"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-stone-100 bg-stone-50/70 px-4 py-3 sm:px-6 sm:py-3.5">
              <button
                type="button"
                disabled={loading}
                onClick={onCancel}
                className="h-10 cursor-pointer rounded-xl border border-stone-200 bg-white px-4 text-xs font-bold text-stone-700 transition hover:bg-stone-100 disabled:opacity-50"
              >
                {cancelLabel}
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={onConfirm}
                className={`inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-xl px-5 text-xs font-bold text-white shadow-sm transition disabled:opacity-60 ${
                  danger
                    ? 'bg-rose-600 shadow-rose-600/20 hover:bg-rose-700'
                    : 'bg-[var(--brand-primary)] shadow-pink-500/20 hover:bg-[var(--brand-primary-hover)]'
                }`}
              >
                {loading ? 'در حال انجام…' : confirmLabel}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
