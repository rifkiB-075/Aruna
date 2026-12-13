// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ThemeToggle } from '@/components/features/ThemeToggle';
import { THEME_STORAGE_KEY } from '@/components/features/theme';

function stubMatchMedia(systemPrefersDark: boolean) {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: systemPrefersDark && query.includes('dark'),
    media: query,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    onchange: null,
    dispatchEvent: vi.fn(),
  }));
}

beforeEach(() => {
  window.localStorage.clear();
  document.documentElement.classList.remove('dark');
  stubMatchMedia(false);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  document.documentElement.classList.remove('dark');
  window.localStorage.clear();
});

describe('ThemeToggle', () => {
  it('menyalakan mode gelap saat diklik dan menyimpan pilihan', async () => {
    const user = userEvent.setup();
    render(<ThemeToggle />);

    const button = screen.getByRole('button', { name: 'Aktifkan mode gelap' });
    expect(button.getAttribute('aria-pressed')).toBe('false');
    expect(document.documentElement.classList.contains('dark')).toBe(false);

    await user.click(button);

    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark');
    expect(screen.getByRole('button', { name: 'Aktifkan mode terang' }).getAttribute('aria-pressed')).toBe('true');
  });

  it('mematikan mode gelap saat diklik lagi', async () => {
    document.documentElement.classList.add('dark');
    window.localStorage.setItem(THEME_STORAGE_KEY, 'dark');
    const user = userEvent.setup();
    render(<ThemeToggle />);

    const button = screen.getByRole('button', { name: 'Aktifkan mode terang' });
    expect(button.getAttribute('aria-pressed')).toBe('true');

    await user.click(button);

    expect(document.documentElement.classList.contains('dark')).toBe(false);
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('light');
    expect(screen.getByRole('button', { name: 'Aktifkan mode gelap' }).getAttribute('aria-pressed')).toBe('false');
  });

  it('target sentuhnya 44px', () => {
    render(<ThemeToggle />);
    const button = screen.getByRole('button', { name: 'Aktifkan mode gelap' });
    expect(button.className).toContain('min-h-touch');
    expect(button.className).toContain('min-w-touch');
  });
});
