"use client";

import * as React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, CheckCircle2, AlertCircle } from "lucide-react";
import { Dialog } from "@astryxdesign/core/Dialog";
import { DialogHeader } from "@astryxdesign/core/Dialog";
import { AlertDialog } from "@astryxdesign/core/AlertDialog";

const WIDTH_BY_MAX_WIDTH: Record<string, number> = {
  "max-w-md": 448,
  "max-w-lg": 512,
  "max-w-xl": 576,
  "max-w-2xl": 672,
  "max-w-3xl": 768,
  "max-w-4xl": 896,
  "max-w-5xl": 1024,
};

export function AdminModal({
  open,
  onClose,
  title,
  subtitle,
  maxWidth = "max-w-2xl",
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  maxWidth?: string;
  children: React.ReactNode;
}) {
  return (
    <Dialog
      isOpen={open}
      onOpenChange={(isOpen) => {
        if (!isOpen) onClose();
      }}
      width={WIDTH_BY_MAX_WIDTH[maxWidth] ?? 672}
      maxHeight="90dvh"
      purpose="form"
      padding={0}
    >
      {/*
        Astryx Dialog keeps its children mounted and only hides them with CSS,
        so an unconditional form would keep its input values after the user
        cancels — reopening and saving would submit the cancelled data. Gating
        on `open` unmounts the form on close (as the old framer-motion modal
        did) so every open starts from a clean defaultValue.
      */}
      {open && (
        <div className="flex max-h-[90dvh] flex-col">
          <DialogHeader
            title={title}
            subtitle={subtitle}
            onOpenChange={(isOpen) => {
              if (!isOpen) onClose();
            }}
            hasDivider
          />
          <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5">{children}</div>
        </div>
      )}
    </Dialog>
  );
}

export function ConfirmDeleteModal({
  open,
  onClose,
  onConfirm,
  loading,
  title = "Konfirmasi Hapus",
  description = "Data yang dihapus tidak dapat dikembalikan. Yakin ingin melanjutkan?",
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  loading: boolean;
  title?: string;
  description?: string;
}) {
  return (
    <AlertDialog
      isOpen={open}
      onOpenChange={(isOpen) => {
        if (!isOpen && !loading) onClose();
      }}
      title={title}
      description={description}
      cancelLabel="Batal"
      actionLabel="Ya, Hapus"
      actionVariant="destructive"
      isActionLoading={loading}
      onAction={onConfirm}
    />
  );
}

export type ToastState = {
  type: "success" | "error";
  message: string;
} | null;

export function useAdminToast() {
  const [toast, setToast] = React.useState<ToastState>(null);

  const showToast = React.useCallback((type: "success" | "error", message: string) => {
    setToast({ type, message });
  }, []);

  React.useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  return { toast, showToast, clearToast: () => setToast(null) };
}

export function AdminToast({ toast, onClose }: { toast: ToastState; onClose: () => void }) {
  return (
    <AnimatePresence>
      {toast && (
        <motion.div
          initial={{ opacity: 0, y: 18, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 12, scale: 0.96 }}
          className="fixed right-5 bottom-5 z-50"
        >
          <div
            role="status"
            className={`flex items-center gap-2.5 rounded-2xl border px-4 py-3 text-xs font-bold shadow-xl backdrop-blur-md ${
              toast.type === "success"
                ? "border-emerald-500/30 bg-emerald-600 text-white"
                : "border-rose-500/30 bg-rose-600 text-white"
            }`}
          >
            {toast.type === "success" ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            )}
            <span>{toast.message}</span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup notifikasi"
              className="ml-1 rounded-lg p-0.5 opacity-80 hover:bg-white/15 hover:opacity-100"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
