'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { AlertCircle, CheckCircle2, HelpCircle, Shield, ArrowLeft, ShieldCheck } from 'lucide-react';

type VerificationResult = 'sesuai' | 'bertentangan' | 'tidak_pasti';

interface VerificationResponse {
  result: VerificationResult;
  explanation: string;
  sources: Array<{ title: string; effectiveDate?: string; url?: string }>;
  tips: string[];
}

export default function CekHoaks() {
  const [claim, setClaim] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<VerificationResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleVerify() {
    if (claim.trim().length < 10) {
      setError('Klaim minimal 10 karakter');
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const res = await fetch('/api/verify-claim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ claim }),
      });

      if (!res.ok) {
        const data = (await res.json()) as { error: string };
        throw new Error(data.error || 'Gagal memverifikasi');
      }

      const data = (await res.json()) as VerificationResponse;
      setResult(data);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  function reset() {
    setClaim('');
    setResult(null);
    setError(null);
  }

  return (
    <div className="w-full max-w-5xl mx-auto px-space-md lg:px-space-xl pt-space-lg pb-space-3xl">
      {/* Hero Header */}
      <div className="w-full text-center max-w-3xl mx-auto mb-space-xl">
        <div className="inline-flex items-center gap-space-xs px-space-md py-1 rounded-full bg-primary-fixed text-on-primary-fixed-variant text-label-md mb-space-md shadow-sm">
          <ShieldCheck className="w-[18px] h-[18px]" />
          <span>Klarifikasi Berita</span>
        </div>
        <h1 className="text-display font-bold text-on-surface tracking-tight mb-space-xs">
          Cek Fakta & Hoaks Layanan
        </h1>
        <p className="text-body-md text-neutral-secondary max-w-2xl mx-auto">
          Paste klaim atau pesan yang Anda terima untuk dicek kesesuaiannya dengan informasi resmi.
        </p>
      </div>

      {!result && (
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-space-md">
          <div className="lg:col-span-8 bg-surface rounded-2xl shadow-sm p-space-lg">
            <div className="space-y-space-md">
              <div>
                <label htmlFor="claim" className="block text-h3 font-semibold text-on-surface mb-space-sm">
                  Klaim/Pesan yang Ingin Dicek
                </label>
                <textarea
                  id="claim"
                  value={claim}
                  onChange={(e) => setClaim(e.target.value)}
                  className="min-h-40 w-full rounded-xl border border-outline bg-surface p-space-md text-body-md text-on-surface placeholder:text-neutral-secondary focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all"
                  maxLength={2000}
                  placeholder='Contoh: "Bikin KTP harus bayar 500 ribu" atau "Layanan KIA bisa online lewat WhatsApp"'
                />
                <p className="text-label-md text-neutral-secondary mt-space-xs">
                  {claim.length}/2000 karakter • Jangan sertakan NIK atau data pribadi
                </p>
              </div>

              <Button 
                onClick={handleVerify} 
                disabled={loading || claim.trim().length < 10}
                className="min-h-touch w-full"
              >
                {loading ? 'Memverifikasi...' : 'Cek Klaim'}
              </Button>

              {error && (
                <div role="alert" className="rounded-xl bg-error-container p-space-md text-danger">
                  <div className="flex items-center gap-space-sm">
                    <AlertCircle className="w-5 h-5 flex-shrink-0" aria-hidden />
                    <p className="text-body-md">{error}</p>
                  </div>
                  <p className="mt-space-sm text-body-md text-on-surface">
                    Teks klaim Anda tetap tersimpan di kotak atas. Coba lagi, atau baca{' '}
                    <a href="/cek-hoaks" className="font-semibold text-primary underline">daftar hoaks yang sudah dibahas</a>{' '}
                    dan panduan layanan resmi.
                  </p>
                  <Button type="button" variant="secondary" onClick={handleVerify} disabled={loading} className="mt-space-sm min-h-touch">
                    {loading ? 'Memverifikasi...' : 'Coba lagi'}
                  </Button>
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-4 bg-surface-container rounded-2xl p-space-lg flex flex-col justify-between shadow-sm">
            <div>
              <div className="w-10 h-10 rounded-lg bg-surface-container-high flex items-center justify-center text-primary mb-space-sm">
                <Shield className="w-6 h-6" />
              </div>
              <h2 className="text-h3 text-on-surface mb-space-xs font-semibold">
                Kenapa Cek Hoaks Penting?
              </h2>
              <p className="text-body-md text-neutral-secondary mb-space-sm">
                Banyak beredar pesan menyesatkan tentang pungutan biaya, syarat berbelit, atau isu blangko kosong.
              </p>
              <p className="text-body-md text-neutral-secondary">
                Verifikasi klaim sebelum percaya dan sebarkan.
              </p>
            </div>
          </div>
        </div>
      )}

      {result && (
        <div className="w-full space-y-space-lg">
          <div
            className={`rounded-2xl shadow-sm p-space-lg border transition-all ${
              result.result === 'sesuai'
                ? 'border-success bg-surface-container-low'
                : result.result === 'bertentangan'
                  ? 'border-danger bg-surface-container-low'
                  : 'border-outline bg-surface-container-low'
            }`}
          >
            <div className="flex items-start gap-space-md">
              {result.result === 'sesuai' && <CheckCircle2 className="w-10 h-10 text-success flex-shrink-0" />}
              {result.result === 'bertentangan' && <AlertCircle className="w-10 h-10 text-danger flex-shrink-0" />}
              {result.result === 'tidak_pasti' && <HelpCircle className="w-10 h-10 text-neutral-secondary flex-shrink-0" />}
              
              <div className="min-w-0 flex-1 break-words">
                <h2 className="text-h2 font-bold text-on-surface mb-space-xs">
                  {result.result === 'sesuai' && 'Sesuai Sumber Resmi'}
                  {result.result === 'bertentangan' && 'Bertentangan dengan Sumber Resmi'}
                  {result.result === 'tidak_pasti' && 'Tidak Dapat Dipastikan'}
                </h2>
                <p className="text-body-md text-on-surface">{result.explanation}</p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-space-md">
            {result.sources.length > 0 && (
              <div className="lg:col-span-5 bg-surface rounded-2xl shadow-sm p-space-lg">
                <h3 className="text-h3 font-semibold text-on-surface mb-space-sm">Sumber Referensi</h3>
                <ul className="space-y-space-xs">
                  {result.sources.map((src, i) => (
                    <li key={`${src.title}-${i}`} className="flex gap-space-sm text-body-md text-neutral-secondary">
                      <span className="text-primary flex-shrink-0" aria-hidden="true">•</span>
                      <span className="min-w-0 break-words [overflow-wrap:anywhere]">
                        {src.url ? (
                          <a href={src.url} target="_blank" rel="noopener noreferrer" className="text-primary underline">
                            {src.title}
                          </a>
                        ) : (
                          src.title
                        )}
                        {src.effectiveDate && (
                          <span className="block text-label-md">Berlaku sejak {src.effectiveDate}</span>
                        )}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="lg:col-span-7 bg-primary-container rounded-2xl shadow-sm border border-primary p-space-lg">
              <div className="flex items-center gap-space-sm mb-space-sm">
                <Shield className="w-6 h-6 text-primary" />
                <h3 className="text-h3 font-semibold text-on-surface">Tips Mengenali Calo dan Penipuan</h3>
              </div>
              <ul className="space-y-space-sm">
                {result.tips.map((tip, i) => (
                  <li key={i} className="flex gap-space-sm text-body-md text-on-surface">
                    <span className="text-primary flex-shrink-0">•</span>
                    <span className="min-w-0 break-words">{tip}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="bg-surface-container rounded-2xl p-space-lg">
            <p className="text-h3 font-semibold text-on-surface mb-space-sm">Catatan Penting</p>
            <ul className="space-y-space-xs text-body-md text-neutral-secondary">
              <li className="flex gap-space-sm">
                <span>•</span>
                <span>Hasil verifikasi berdasarkan sumber resmi yang tersedia saat ini.</span>
              </li>
              <li className="flex gap-space-sm">
                <span>•</span>
                <span>Untuk kepastian, selalu konfirmasi ke Disdukcapil Kota Semarang langsung.</span>
              </li>
              <li className="flex gap-space-sm">
                <span>•</span>
                <span>Laporkan penipuan atau calo ke pihak berwenang.</span>
              </li>
            </ul>
          </div>

          <Button 
            onClick={reset}
            className="min-h-touch inline-flex items-center gap-space-sm"
          >
            <ArrowLeft className="w-4 h-4" />
            Cek Klaim Lain
          </Button>
        </div>
      )}
    </div>
  );
}
