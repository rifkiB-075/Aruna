"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { PiiWarning } from "./PiiWarning";
import { FallbackNotice } from "./FallbackNotice";
import { useConsent } from "./ConsentBanner";

interface ChatResponse {
  status: "answered" | "fallback" | "out_of_scope" | "clarify";
  message: string;
  channel: string;
  piiWarning: boolean;
}

export function ChatForm() {
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ChatResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [simpleLanguage, setSimpleLanguage] = useState(false);
  const [javaneseMode, setJavaneseMode] = useState(false);
  const hasConsent = useConsent();

  async function submit() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question, simpleLanguage, javaneseMode }),
      });
      if (!res.ok) throw new Error("gagal");
      setResult((await res.json()) as ChatResponse);
    } catch {
      setError("Layanan tanya jawab sedang terganggu. Silakan coba lagi nanti atau baca Panduan Layanan.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      <p className="text-body-md text-on-surface-variant">
        Jawaban dari asisten AI berdasarkan sumber resmi. Jangan tulis NIK atau data pribadi.
      </p>
      {!hasConsent && (
        <div className="rounded-md border border-secondary-fixed-dim bg-secondary-fixed p-space-md text-body-md text-on-secondary-fixed-variant">
          ⚠️ Setujui pemberitahuan privasi di bawah untuk menggunakan chatbot.
        </div>
      )}
      <div>
        <label htmlFor="question" className="mb-space-xs block text-label-md font-semibold text-on-surface">
          Pertanyaan Anda
        </label>
        <textarea
          id="question"
          aria-describedby="pii-warning"
          className="min-h-[8rem] w-full resize-y rounded-md border border-neutral-border bg-surface p-space-md text-body-lg text-on-surface focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-primary"
          maxLength={1000}
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
        />
        <PiiWarning />
      </div>
      <div className="flex min-h-touch items-center gap-space-sm">
        <input
          type="checkbox"
          id="simple-mode"
          checked={simpleLanguage}
          onChange={(e) => setSimpleLanguage(e.target.checked)}
          className="h-5 w-5 shrink-0 rounded border-neutral-border accent-primary"
        />
        <label htmlFor="simple-mode" className="cursor-pointer text-body-md text-on-surface">
          Mode Bahasa Sederhana (untuk warga awam)
        </label>
      </div>
      <div className="flex min-h-touch items-center gap-space-sm">
        <input
          type="checkbox"
          id="javanese-mode"
          checked={javaneseMode}
          onChange={(e) => setJavaneseMode(e.target.checked)}
          className="h-5 w-5 shrink-0 rounded border-neutral-border accent-primary"
        />
        <label htmlFor="javanese-mode" className="cursor-pointer text-body-md text-on-surface">
          Mode Bahasa Jawa (terjemahan bantuan AI)
        </label>
      </div>
      <Button
        onClick={submit}
        disabled={loading || question.trim().length === 0 || !hasConsent}
        className="w-full sm:w-auto"
      >
        {loading ? "Memproses..." : "Tanya asisten"}
      </Button>
      <div aria-live="polite">
        {error && <p className="text-body-md text-error">{error}</p>}
        {result?.piiWarning && (
          <p className="text-body-md text-warning">
            Pesan Anda tampak berisi data pribadi. Kami tidak memprosesnya dan tidak menyimpannya.
          </p>
        )}
        {result?.status === "fallback" && <FallbackNotice channel={result.channel} />}
      </div>
    </div>
  );
}
