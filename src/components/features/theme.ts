/**
 * Mode terang/gelap berbasis class `dark` pada <html>.
 *
 * Urutan resolusi: pilihan eksplisit warga (localStorage) > preferensi
 * sistem (`prefers-color-scheme`). Tanpa pilihan tersimpan, tampilan
 * mengikuti sistem dan berubah bila preferensi sistem berubah.
 */
export const THEME_STORAGE_KEY = 'aruna-theme';

export type ThemePreference = 'light' | 'dark';
export type ResolvedTheme = ThemePreference;

/** Validasi mentahan localStorage; nilai di luar light/dark dianggap tidak ada. */
export function parseThemePreference(raw: string | null): ThemePreference | null {
  return raw === 'light' || raw === 'dark' ? raw : null;
}

export function resolveTheme(preference: ThemePreference | null, systemPrefersDark: boolean): ResolvedTheme {
  if (preference) return preference;
  return systemPrefersDark ? 'dark' : 'light';
}

export function nextTheme(current: ResolvedTheme): ThemePreference {
  return current === 'dark' ? 'light' : 'dark';
}

/** Terapkan tema ke <html> dan simpan sebagai pilihan eksplisit bila diminta. */
export function applyTheme(theme: ThemePreference, { persist }: { persist: boolean }): void {
  const root = document.documentElement;
  root.classList.toggle('dark', theme === 'dark');
  root.style.colorScheme = theme;
  if (persist) {
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Penyimpanan tidak tersedia (mode privat dst.): tema tetap berlaku sesi ini.
    }
  }
}

export function readStoredTheme(): ThemePreference | null {
  try {
    return parseThemePreference(window.localStorage.getItem(THEME_STORAGE_KEY));
  } catch {
    return null;
  }
}

/**
 * Script init yang disisipkan di <head> sebelum paint pertama agar halaman
 * tidak berkedip terang saat tema efektifnya gelap. Logika di sini harus
 * tetap selaras dengan resolveTheme/parseThemePreference di atas.
 */
export const themeInitScript = `(function(){try{var p=localStorage.getItem('${THEME_STORAGE_KEY}');var dark=p==='dark'||(p!=='light'&&window.matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.classList.toggle('dark',dark);document.documentElement.style.colorScheme=dark?'dark':'light';}catch(e){}})();`;
