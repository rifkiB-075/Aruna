import { describe, expect, it } from 'vitest';
import {
  THEME_STORAGE_KEY,
  nextTheme,
  parseThemePreference,
  resolveTheme,
  themeInitScript,
} from './theme';

describe('parseThemePreference', () => {
  it.each(['light', 'dark'] as const)('menerima %s', (value) => {
    expect(parseThemePreference(value)).toBe(value);
  });

  it.each([null, '', 'system', 'Dark', ' dark', 'blue'])('menolak %j sebagai tidak ada pilihan', (value) => {
    expect(parseThemePreference(value)).toBeNull();
  });
});

describe('resolveTheme', () => {
  it('pilihan tersimpan mengalahkan preferensi sistem', () => {
    expect(resolveTheme('light', true)).toBe('light');
    expect(resolveTheme('dark', false)).toBe('dark');
  });

  it('tanpa pilihan tersimpan mengikuti sistem', () => {
    expect(resolveTheme(null, true)).toBe('dark');
    expect(resolveTheme(null, false)).toBe('light');
  });
});

describe('nextTheme', () => {
  it('beralih ke lawan tema efektif saat ini', () => {
    expect(nextTheme('dark')).toBe('light');
    expect(nextTheme('light')).toBe('dark');
  });
});

describe('themeInitScript', () => {
  it('memakai kunci storage dan aturan resolusi yang sama dengan modul', () => {
    expect(themeInitScript).toContain(THEME_STORAGE_KEY);
    expect(themeInitScript).toContain("p==='dark'");
    expect(themeInitScript).toContain("p!=='light'");
    expect(themeInitScript).toContain('prefers-color-scheme: dark');
    expect(themeInitScript).toContain("classList.toggle('dark'");
  });
});
