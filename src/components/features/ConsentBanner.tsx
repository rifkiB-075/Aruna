"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

const CONSENT_KEY = "aruna-consent-acknowledged";
const CONSENT_CHANGED_EVENT = "aruna-consent-changed";

export function ConsentBanner() {
  const [show, setShow] = useState(false);
  const bannerRef = useRef<HTMLElement>(null);
  const acceptRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const consent = localStorage.getItem(CONSENT_KEY);
    if (!consent) setShow(true);
  }, []);

  useEffect(() => {
    if (!show) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    requestAnimationFrame(() => acceptRef.current?.focus());

    function trapFocus(event: KeyboardEvent) {
      if (event.key !== "Tab" || !bannerRef.current) return;
      const focusable = Array.from(
        bannerRef.current.querySelectorAll<HTMLElement>("a[href], button:not([disabled])"),
      );
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (!first || !last) return;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", trapFocus);
    return () => {
      document.removeEventListener("keydown", trapFocus);
      document.body.style.overflow = previousOverflow;
    };
  }, [show]);

  function handleAccept() {
    localStorage.setItem(CONSENT_KEY, new Date().toISOString());
    window.dispatchEvent(new Event(CONSENT_CHANGED_EVENT));
    setShow(false);
  }

  if (!show) return null;

  return (
    <>
      <div className="fixed inset-0 z-[60] bg-neutral-900/50" aria-hidden="true" />
      <section
        id="consent-banner"
        ref={bannerRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="consent-title"
        className="fixed inset-x-0 bottom-0 z-[70] max-h-[85dvh] overflow-y-auto overscroll-contain border-t border-outline-variant bg-surface p-space-md pb-[calc(env(safe-area-inset-bottom)+1rem)] shadow-modal sm:bottom-4 sm:left-1/2 sm:right-auto sm:max-w-2xl sm:-translate-x-1/2 sm:rounded-lg sm:border sm:p-space-lg"
      >
        <div className="space-y-space-md">
          <h2 id="consent-title" className="text-h3 font-semibold text-on-surface">
            Pemberitahuan Privasi
          </h2>
          <p className="text-body-md text-on-surface">
            Aruna adalah portal edukasi layanan Disdukcapil Kota Semarang. Dengan menggunakan layanan ini, Anda
            menyetujui:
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
            Untuk informasi lengkap, baca{" "}
            <Link href="/privasi" className="font-medium text-primary underline">
              Kebijakan Privasi
            </Link>
            .
          </p>
          <div className="flex flex-col gap-space-sm sm:flex-row">
            <Button ref={acceptRef} onClick={handleAccept} className="w-full">
              Saya Mengerti &amp; Setuju
            </Button>
            <Link
              href="/privasi"
              className="inline-flex min-h-touch w-full items-center justify-center rounded-md border border-primary px-space-md py-space-sm text-body-md font-semibold text-primary no-underline hover:bg-surface-container"
            >
              Baca Kebijakan Lengkap
            </Link>
          </div>
          <p className="text-body-md font-medium text-on-surface">
            Persetujuan wajib untuk melanjutkan.
          </p>
          <p className="text-body-md text-on-surface-variant">
            Dengan menekan &ldquo;Saya Mengerti &amp; Setuju&rdquo;, Anda memberikan persetujuan (consent) untuk
            pemrosesan data sesuai UU PDP Pasal 20 ayat 1 huruf a.
          </p>
        </div>
      </section>
    </>
  );
}

/**
 * Hook untuk cek consent status (untuk disable chat form)
 */
export function useConsent(): boolean {
  const [hasConsent, setHasConsent] = useState(false);

  useEffect(() => {
    const sync = () => setHasConsent(!!localStorage.getItem(CONSENT_KEY));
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
