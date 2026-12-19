import React from "react";
import { motion, AnimatePresence } from "motion/react";
import { AlertTriangle, X } from "lucide-react";

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: "danger" | "default";
  onConfirm: () => void;
  onCancel: () => void;
}

export default function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  tone = "default",
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#091315]/55 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-dialog-title"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: 6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 6 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="w-full max-w-md bg-white border border-[#DCE4E8] rounded-xl shadow-xl overflow-hidden"
          >
            <div className="p-6 space-y-4">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  {tone === "danger" && (
                    <div className="p-2 rounded-lg bg-[#FEF2F2] text-[#B91C1C] shrink-0">
                      <AlertTriangle className="h-4 w-4" />
                    </div>
                  )}
                  <div className="space-y-1.5">
                    <h3
                      id="confirm-dialog-title"
                      className="text-base font-semibold text-[#0F1F24]"
                    >
                      {title}
                    </h3>
                    <p className="text-sm text-[#5C7077] leading-relaxed">
                      {description}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onCancel}
                  className="p-1.5 rounded-lg text-[#5C7077] hover:text-[#0F1F24] hover:bg-[#F1F5F7] transition-colors cursor-pointer"
                  aria-label="Close dialog"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={onCancel}
                  className="px-4 py-2 text-sm font-medium text-[#33474E] bg-white border border-[#DCE4E8] rounded-lg hover:bg-[#F7F9FA] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  {cancelLabel}
                </button>
                <button
                  type="button"
                  onClick={onConfirm}
                  className={`px-4 py-2 text-sm font-medium text-white rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    tone === "danger"
                      ? "bg-[#B91C1C] hover:bg-[#991B1B]"
                      : "bg-[#0D6E64] hover:bg-[#09564E]"
                  }`}
                >
                  {confirmLabel}
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
