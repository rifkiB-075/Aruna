'use client';

import { useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';
import { id } from '@/lib/i18n';
import {
  THEME_STORAGE_KEY,
  applyTheme,
  nextTheme,
  parseThemePreference,
  readStoredTheme,
  resolveTheme,
  type ResolvedTheme,
} from './theme';

/**
 * Tombol mode gelap/terang (target sentuh 44px, label ikon + aria).
 * Keadaan awal terbaca dari class `dark` yang dipasang script init di
 * <head> sebelum paint, sehingga ikon tidak salah selama hidrasi.
 * Tanpa pilihan tersimpan, tema mengikuti sistem dan ikut berubah
 * bila preferensi sistem berubah; setelah tombol ditekan, pilihan
 * warga tersimpan di localStorage dan menang atas sistem.
 */
export function ThemeToggle() {
  const [theme, setTheme] = useState<ResolvedTheme | null>(null);

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const syncFromSystem = () => {
      if (readStoredTheme()) return;
      const resolved = resolveTheme(null, media.matches);
      applyTheme(resolved, { persist: false });
      setTheme(resolved);
    };

    // Terapkan resolusi penuh saat mount: hidrasi React dapat menghapus
    // class yang dipasang script init pada <html>, jadi class saja tidak
    // cukup menjadi sumber kebenaran setelah mount.
    const resolved = resolveTheme(readStoredTheme(), media.matches);
    applyTheme(resolved, { persist: false });
    setTheme(resolved);

    media.addEventListener('change', syncFromSystem);
    const syncFromStorage = (event: StorageEvent) => {
      if (event.key !== THEME_STORAGE_KEY) return;
      const resolved = resolveTheme(parseThemePreference(event.newValue), media.matches);
      applyTheme(resolved, { persist: false });
      setTheme(resolved);
    };
    window.addEventListener('storage', syncFromStorage);
    return () => {
      media.removeEventListener('change', syncFromSystem);
      window.removeEventListener('storage', syncFromStorage);
    };
  }, []);

  const isDark = theme === 'dark';

  function handleToggle() {
    const next = nextTheme(theme ?? (document.documentElement.classList.contains('dark') ? 'dark' : 'light'));
    applyTheme(next, { persist: true });
    setTheme(next);
  }

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-pressed={theme === null ? undefined : isDark}
      aria-label={isDark ? id.theme.enableLight : id.theme.enableDark}
      title={isDark ? id.theme.enableLight : id.theme.enableDark}
      className="inline-flex min-h-touch min-w-touch shrink-0 items-center justify-center rounded-md text-on-surface-variant hover:bg-surface-container hover:text-on-surface focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-primary"
    >
      {isDark ? (
        <Sun className="h-6 w-6" aria-hidden="true" />
      ) : (
        <Moon className="h-6 w-6" aria-hidden="true" />
      )}
    </button>
  );
}
