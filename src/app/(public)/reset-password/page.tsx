"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function ResetPasswordPage() {
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/update-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Tidak dapat mengubah kata sandi.");
        return;
      }
      setMessage("Kata sandi berhasil diubah. Anda masuk sebagai warga.");
      router.push("/");
      router.refresh();
    } catch {
      setError("Tidak dapat terhubung ke server.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-md space-y-space-lg px-gutter-mobile py-space-xl sm:px-gutter">
      <div className="space-y-2 text-center">
        <h1 className="text-h1 font-bold">Buat Kata Sandi Baru</h1>
        <p className="text-body-md text-on-surface-variant">
          Masukkan kata sandi baru untuk akun Anda (minimal 8 karakter).
        </p>
      </div>

      {error && (
        <div
          role="alert"
          id="reset-error"
          className="rounded-md border border-danger bg-error-container p-3 text-body-md text-on-error-container"
        >
          {error}
        </div>
      )}
      {message && (
        <div role="status" className="rounded-md border border-success bg-surface-container p-3 text-body-md text-success">
          {message}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="password" className="block text-body-md font-medium">
            Kata sandi baru
          </label>
          <div className="mt-1 flex gap-space-sm">
            <input
              id="password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={8}
              aria-invalid={!!error}
              aria-describedby={error ? "reset-error" : undefined}
              className="min-h-touch w-full rounded-md border border-neutral-border px-space-md py-space-sm text-body-md focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-primary"
              disabled={loading}
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-pressed={showPassword}
              className="inline-flex min-h-touch shrink-0 items-center rounded-md border border-neutral-border px-space-md text-body-md font-medium focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-primary"
            >
              {showPassword ? "Sembunyikan" : "Tampilkan"}
            </button>
          </div>
        </div>
        <button
          type="submit"
          disabled={loading}
          className="h-[44px] w-full rounded-md bg-primary font-semibold text-on-primary transition-colors hover:bg-primary-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:opacity-50"
        >
          {loading ? "Memproses..." : "Simpan Kata Sandi Baru"}
        </button>
      </form>
    </div>
  );
}
