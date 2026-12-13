"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSignup, setIsSignup] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const router = useRouter();

  // Kembali dari /auth/callback setelah login Google gagal
  // (/login?auth_error=failed dari route callback).
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("auth_error") === "failed") {
      setError("Login gagal. Silakan coba lagi.");
      params.delete("auth_error");
      const query = params.toString();
      window.history.replaceState(
        null,
        "",
        query ? `${window.location.pathname}?${query}` : window.location.pathname
      );
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setMessage("");
    setLoading(true);

    const endpoint = isSignup ? "/api/auth/signup" : "/api/auth/login";

    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Terjadi kesalahan");
        return;
      }

      if (isSignup) {
        setMessage(data.message || "Akun dibuat. Cek email untuk verifikasi.");
      } else {
        // Petugas admin langsung diarahkan ke panel sesuai perannya;
        // warga ke beranda.
        let target = "/";
        try {
          const roleRes = await fetch("/api/auth/role");
          const roleData = await roleRes.json();
          if (roleData.role === "editor") target = "/admin/sources";
          else if (roleData.role === "reviewer" || roleData.role === "super_admin") target = "/admin";
        } catch {
          target = "/";
        }
        router.push(target);
        router.refresh();
      }
    } catch {
      setError("Tidak dapat terhubung ke server");
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    setError("");
    setMessage("");
    if (!email.trim()) {
      setError("Isi alamat email Anda terlebih dahulu, lalu tekan Lupa kata sandi.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/auth/forgot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Alamat email tidak valid.");
        return;
      }
      setMessage(data.message || "Jika email terdaftar, tautan reset telah dikirim.");
    } catch {
      setError("Tidak dapat terhubung ke server");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/auth/google", { method: "POST" });
      const data = await res.json();

      if (data.url) {
        window.location.href = data.url;
      } else {
        setError(data.error || "Tidak dapat memulai login Google");
      }
    } catch {
      setError("Tidak dapat terhubung ke server");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md space-y-space-lg px-gutter-mobile py-space-xl sm:px-gutter">
      <div className="space-y-2 text-center">
        <h1 className="text-h1 font-bold">
          {isSignup ? "Buat Akun" : "Masuk"}
        </h1>
        <p className="text-body-md text-on-surface-variant">
          {isSignup
            ? "Daftar untuk kuota chat lebih banyak"
            : "Masuk ke akun Anda"}
        </p>
      </div>

      {error && (
        <div
          role="alert"
          id="login-error"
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
          <label htmlFor="email" className="block text-body-md font-medium">
            Email
          </label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            aria-invalid={!!error}
            aria-describedby={error ? "login-error" : undefined}
            className="mt-1 min-h-touch w-full rounded-md border border-neutral-border px-space-md py-space-sm text-body-md focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-primary"
            disabled={loading}
          />
        </div>

        <div>
          <label htmlFor="password" className="block text-body-md font-medium">
            Password {isSignup && "(minimal 8 karakter)"}
          </label>
          <div className="mt-1 flex gap-space-sm">
            <input
              id="password"
              type={showPassword ? "text" : "password"}
              autoComplete={isSignup ? "new-password" : "current-password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={8}
              aria-invalid={!!error}
              aria-describedby={error ? "login-error" : undefined}
              className="min-h-touch w-full rounded-md border border-neutral-border px-space-md py-space-sm text-body-md focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-primary"
              disabled={loading}
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-pressed={showPassword}
              aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
              className="inline-flex min-h-touch shrink-0 items-center rounded-md border border-neutral-border px-space-md text-body-md font-medium focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-primary"
            >
              {showPassword ? "Sembunyikan" : "Tampilkan"}
            </button>
          </div>
          {!isSignup && (
            <p className="mt-space-xs text-right">
              <button
                type="button"
                onClick={handleForgotPassword}
                disabled={loading}
                className="inline-flex min-h-touch items-center font-semibold text-primary hover:underline disabled:opacity-50"
              >
                Lupa kata sandi?
              </button>
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={loading}
          className="h-[44px] w-full rounded-md bg-primary font-semibold text-on-primary transition-colors hover:bg-primary-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:opacity-50"
        >
          {loading ? "Memproses..." : isSignup ? "Daftar" : "Masuk"}
        </button>
      </form>

      <div className="relative">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-outline-variant"></div>
        </div>
        <div className="relative flex justify-center text-body-md">
          <span className="bg-surface px-2 text-on-surface-variant">Atau</span>
        </div>
      </div>

      <button
        onClick={handleGoogleLogin}
        disabled={loading}
        className="flex h-[44px] w-full items-center justify-center gap-2 rounded-md border border-outline-variant bg-surface font-semibold text-on-surface hover:bg-surface-container disabled:opacity-50"
      >
        <svg className="h-5 w-5" viewBox="0 0 24 24">
          <path
            fill="currentColor"
            d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
          />
          <path
            fill="currentColor"
            d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
          />
          <path
            fill="currentColor"
            d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
          />
          <path
            fill="currentColor"
            d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
          />
        </svg>
        Lanjutkan dengan Google
      </button>

      <p className="text-center text-body-md text-on-surface-variant">
        {isSignup ? "Sudah punya akun?" : "Belum punya akun?"}{" "}
        <button
          onClick={() => setIsSignup(!isSignup)}
          className="inline-flex min-h-touch items-center font-semibold text-primary hover:underline"
          disabled={loading}
        >
          {isSignup ? "Masuk" : "Daftar"}
        </button>
      </p>

      <p className="text-center text-body-md text-on-surface-variant">
        Dengan masuk, Anda menyetujui{" "}
        <a href="/privasi" className="text-primary hover:underline">
          Kebijakan Privasi
        </a>
        .
      </p>
    </div>
  );
}
