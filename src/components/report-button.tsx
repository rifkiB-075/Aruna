"use client";

import { useId, useState } from "react";
import { AlertCircle } from "lucide-react";
import { toast } from "sonner";

interface ReportButtonProps {
  onSubmit?: (reason: string) => Promise<void>;
}

/**
 * Tombol laporan jawaban keliru dengan form sederhana.
 * Form hanya ditutup setelah endpoint laporan benar-benar berhasil.
 */
export function ReportButton({ onSubmit }: ReportButtonProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const reasonId = useId();
  const errorId = `${reasonId}-error`;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reason.trim() || isSubmitting) return;

    setError(null);
    setIsSubmitting(true);
    try {
      if (!onSubmit) {
        throw new Error("Penanganan laporan belum tersedia");
      }
      await onSubmit(reason.trim());
      setReason("");
      setIsOpen(false);
      toast.success("Terima kasih, laporan terkirim.");
    } catch (submitError) {
      console.error("Failed to submit report:", submitError);
      setError("Gagal mengirim, coba lagi.");
      toast.error("Gagal mengirim laporan. Silakan coba lagi.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) {
    return (
      <button
        type="button"
        onClick={() => {
          setError(null);
          setIsOpen(true);
        }}
        className="inline-flex min-h-touch items-center gap-space-xs rounded-md px-space-sm py-space-xs text-body-md text-on-surface-variant hover:bg-surface-container hover:text-primary focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-primary"
      >
        <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
        Laporkan jika keliru
      </button>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="mt-space-sm space-y-space-sm rounded-md border border-outline-variant bg-surface-container-low p-space-md"
    >
      <label htmlFor={reasonId} className="block text-label-md font-medium text-on-surface">
        Apa yang keliru?
      </label>
      <textarea
        id={reasonId}
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        className="min-h-[80px] w-full resize-y rounded-md border border-outline-variant bg-surface px-space-md py-space-sm text-body-md text-on-surface focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-primary"
        rows={3}
        placeholder="Jelaskan apa yang keliru dari jawaban ini..."
        disabled={isSubmitting}
        aria-describedby={error ? errorId : undefined}
        aria-invalid={error ? true : undefined}
      />
      {error && (
        <p id={errorId} role="alert" className="text-body-md font-medium text-error">
          {error}
        </p>
      )}
      <div className="flex flex-wrap gap-space-sm">
        <button
          type="submit"
          disabled={isSubmitting || !reason.trim()}
          className="inline-flex min-h-touch flex-1 items-center justify-center rounded-md bg-primary px-space-md py-space-sm text-body-md font-semibold text-on-primary hover:opacity-90 disabled:opacity-60"
        >
          {isSubmitting ? "Mengirim..." : "Kirim Laporan"}
        </button>
        <button
          type="button"
          onClick={() => setIsOpen(false)}
          disabled={isSubmitting}
          className="inline-flex min-h-touch flex-1 items-center justify-center rounded-md border border-outline-variant px-space-md py-space-sm text-body-md text-on-surface hover:bg-surface-container disabled:opacity-60"
        >
          Batal
        </button>
      </div>
    </form>
  );
}
