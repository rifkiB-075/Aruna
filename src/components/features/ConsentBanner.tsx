"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

const CONSENT_KEY = "aruna-consent-acknowledged";
const CONSENT_POLICY_VERSION = "2026-12-11";
const CONSENT_CHANGED_EVENT = "aruna-consent-changed";
const CONSENT_REOPEN_EVENT = "aruna-consent-reopen";

type ConsentRecord =
  | { status: "accepted"; version: string; at: string }
  | { status: "declined"; version: string; at: string };

function parseConsent(raw: string | null): ConsentRecord | null {
  if (!raw) return null;
  if (raw === "accepted" || raw === "true") {
    return { status: "accepted", version: CONSENT_POLICY_VERSION, at: "" };
  }
  try {
    const parsed = JSON.parse(raw) as Partial<ConsentRecord>;
    if (parsed.status === "accepted" || parsed.status === "declined") {
      return {
        status: parsed.status,
        version: parsed.version ?? CONSENT_POLICY_VERSION,
        at: parsed.at ?? "",
      };
    }
  } catch {
    // Nilai lama berupa timestamp ISO dari versi sebelumnya.
    return { status: "accepted", version: CONSENT_POLICY_VERSION, at: raw };
  }
  return null;
}

function saveConsent(status: ConsentRecord["status"]) {
  const record: ConsentRecord = {
    status,
    version: CONSENT_POLICY_VERSION,
    at: new Date().toISOString(),
  };
  localStorage.setItem(CONSENT_KEY, JSON.stringify(record));
  window.dispatchEvent(new Event(CONSENT_CHANGED_EVENT));
}

/**
 * Pemberitahuan privasi non-modal: halaman tetap dapat dibaca (termasuk
 * Kebijakan Privasi), tidak ada kunci scroll/fokus, dan pengguna dapat
 * menolak. Persetujuan hanya dipakai untuk mengaktifkan chat.
 */
export function ConsentBanner() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (!parseConsent(localStorage.getItem(CONSENT_KEY))) setShow(true);
    const reopen = () => setShow(true);
    window.addEventListener(CONSENT_REOPEN_EVENT, reopen);
    return () => window.removeEventListener(CONSENT_REOPEN_EVENT, reopen);
  }, []);

  function handleDecision(status: ConsentRecord["status"]) {
    saveConsent(status);
    setShow(false);
  }

  if (!show) return null;

  return (
    <section
      id="consent-banner"
      aria-labelledby="consent-title"
      className="fixed inset-x-0 bottom-0 z-[70] max-h-[85dvh] overflow-y-auto overscroll-contain border-t border-outline-variant bg-surface p-space-md pb-[calc(env(safe-area-inset-bottom)+1rem)] shadow-modal sm:bottom-4 sm:left-1/2 sm:right-auto sm:max-w-2xl sm:-translate-x-1/2 sm:rounded-lg sm:border sm:p-space-lg"
    >
      <div className="space-y-space-md">
        <h2 id="consent-title" className="text-h3 font-semibold text-on-surface">
          Pemberitahuan Privasi
        </h2>
        <p className="text-body-md text-on-surface">
          Aruna adalah portal edukasi layanan Disdukcapil Kota Semarang. Sebelum memakai chat, perbarui pilihan
          privasi Anda:
        </p>
        <ul className="list-disc space-y-space-xs pl-space-lg text-body-md text-on-surface">
          <li>
            Pertanyaan Anda disimpan <strong>secara anonim</strong> untuk peningkatan layanan (90 hari, lalu
            otomatis dihapus)
          </li>
          <li>
            Kami <strong>TIDAK</strong> menyimpan NIK, alamat, nomor telepon, atau dokumen kependudukan
          </li>
          <li>
            Alamat IP Anda di-<em>hash</em> satu arah untuk pembatasan kuota harian (tidak dapat dibalik,
            kedaluwarsa 24 jam)
          </li>
          <li>Data terenkripsi dan dilindungi sesuai UU No. 27/2022 tentang Perlindungan Data Pribadi</li>
        </ul>
        <p className="text-body-md text-on-surface-variant">
          Baca dulu{" "}
          <Link href="/privasi" className="font-medium text-primary underline">
            Kebijakan Privasi lengkap
          </Link>{" "}
          — halaman ini tetap bisa dibaca tanpa menyetujui.
        </p>
        <div className="flex flex-col gap-space-sm sm:flex-row">
          <Button onClick={() => handleDecision("accepted")} className="w-full sm:w-auto">
            Saya Mengerti &amp; Setuju
          </Button>
          <Button
            variant="secondary"
            onClick={() => handleDecision("declined")}
            className="w-full sm:w-auto"
          >
            Tidak Setuju
          </Button>
        </div>
        <p className="text-body-md text-on-surface-variant">
          Jika tidak setuju, chat tidak dapat dipakai, tetapi Panduan Layanan dan halaman lain tetap dapat
          dibaca. Pilihan ini dapat diubah kapan saja lewat tautan &ldquo;Pengaturan privasi&rdquo; di kaki
          halaman.
        </p>
      </div>
    </section>
  );
}

/** Tombol kaki halaman untuk membuka lagi pengaturan persetujuan. */
export function ConsentSettingsButton() {
  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new Event(CONSENT_REOPEN_EVENT))}
      className="inline-flex min-h-touch items-center text-body-md text-on-surface-variant hover:text-primary focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-primary"
    >
      Pengaturan privasi
    </button>
  );
}

/**
 * Hook untuk cek consent status (untuk disable chat form)
 */
export function useConsent(): boolean {
  const [hasConsent, setHasConsent] = useState(false);

  useEffect(() => {
    const sync = () =>
      setHasConsent(parseConsent(localStorage.getItem(CONSENT_KEY))?.status === "accepted");
    sync();
    window.addEventListener(CONSENT_CHANGED_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(CONSENT_CHANGED_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  return hasConsent;
}
