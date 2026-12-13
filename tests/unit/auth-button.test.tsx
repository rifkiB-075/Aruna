// @vitest-environment jsdom
import type { AnchorHTMLAttributes, ReactNode } from 'react';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AuthButtonClient } from '@/components/features/AuthButtonClient';
import type { AdminRole } from '@/types';

vi.mock('next/link', () => ({
  default: ({ children, ...props }: AnchorHTMLAttributes<HTMLAnchorElement> & { children: ReactNode }) => (
    <a {...props}>{children}</a>
  ),
}));

if (!Element.prototype.hasPointerCapture) Element.prototype.hasPointerCapture = () => false;
if (!Element.prototype.setPointerCapture) Element.prototype.setPointerCapture = () => {};
if (!Element.prototype.releasePointerCapture) Element.prototype.releasePointerCapture = () => {};
if (!Element.prototype.scrollIntoView) Element.prototype.scrollIntoView = () => {};
if (!globalThis.ResizeObserver) {
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
}

afterEach(cleanup);

function renderAccount(role: AdminRole | null, email = 'staf@aruna.local') {
  render(<AuthButtonClient user={{ email }} adminRole={role} />);
}

describe('AuthButtonClient', () => {
  it('belum login: menampilkan tautan Masuk tanpa menu akun', () => {
    render(<AuthButtonClient user={null} />);

    expect(screen.getByRole('link', { name: 'Masuk' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Menu akun/ })).toBeNull();
  });

  it('editor: nama pendek di tombol, email penuh dan grup Editor di dropdown', async () => {
    const user = userEvent.setup();
    renderAccount('editor', 'editor@aruna.local');

    expect(screen.getByRole('button', { name: /Menu akun/ }).textContent).toContain('editor');
    await user.click(screen.getByRole('button', { name: /Menu akun/ }));

    expect(screen.getByText('editor@aruna.local')).toBeTruthy();
    expect(screen.getByText('Editor')).toBeTruthy();
    expect(screen.getByText('Halaman admin')).toBeTruthy();
    expect(screen.getByRole('menuitem', { name: 'Sumber' })).toBeTruthy();
    expect(screen.getByRole('menuitem', { name: 'Konten' })).toBeTruthy();
    expect(screen.queryByRole('menuitem', { name: 'Tinjau' })).toBeNull();
    expect(screen.queryByRole('menuitem', { name: 'Dashboard' })).toBeNull();
    expect(screen.getByRole('menuitem', { name: 'Keluar' })).toBeTruthy();
  });

  it('reviewer: label Penyetuju, menu Tinjau dan Sumber', async () => {
    const user = userEvent.setup();
    renderAccount('reviewer', 'reviewer@aruna.local');
    await user.click(screen.getByRole('button', { name: /Menu akun/ }));

    expect(screen.getByText('Penyetuju')).toBeTruthy();
    expect(screen.getByRole('menuitem', { name: 'Tinjau' })).toBeTruthy();
    expect(screen.getByRole('menuitem', { name: 'Sumber' })).toBeTruthy();
    expect(screen.getByRole('menuitem', { name: 'Konten' })).toBeTruthy();
    expect(screen.queryByRole('menuitem', { name: 'Dashboard' })).toBeNull();
  });

  it('super_admin: label Admin sistem dan semua menu admin', async () => {
    const user = userEvent.setup();
    renderAccount('super_admin', 'admin@aruna.local');
    await user.click(screen.getByRole('button', { name: /Menu akun/ }));

    expect(screen.getByText('Admin sistem')).toBeTruthy();
    expect(screen.getByRole('menuitem', { name: 'Dashboard' })).toBeTruthy();
    expect(screen.getByRole('menuitem', { name: 'Sumber' })).toBeTruthy();
    expect(screen.getByRole('menuitem', { name: 'Konten' })).toBeTruthy();
    expect(screen.getByRole('menuitem', { name: 'Tinjau' })).toBeTruthy();
  });

  it('tanpa peran: grup admin tidak ada di DOM sama sekali', async () => {
    const user = userEvent.setup();
    renderAccount(null, 'warga@aruna.local');
    await user.click(screen.getByRole('button', { name: /Menu akun/ }));

    expect(screen.getByText('warga@aruna.local')).toBeTruthy();
    expect(screen.queryByText('Halaman admin')).toBeNull();
    expect(screen.queryByRole('menuitem', { name: 'Dashboard' })).toBeNull();
    expect(screen.getByRole('menuitem', { name: 'Keluar' })).toBeTruthy();
  });

  it('keyboard: Enter/Spasi membuka, panah berpindah, Esc menutup dan fokus kembali', async () => {
    const user = userEvent.setup();
    renderAccount('reviewer');
    const trigger = screen.getByRole('button', { name: /Menu akun/ });

    expect(trigger.getAttribute('aria-haspopup')).toBe('menu');
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    trigger.focus();

    await user.keyboard('{Enter}');
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByRole('menu')).toBeTruthy();

    const items = screen.getAllByRole('menuitem');
    // Tinjau, Sumber, Konten, Kuis, Keluar
    expect(items.length).toBe(5);
    await user.keyboard('{ArrowDown}');
    const firstFocus = document.activeElement;
    expect(items).toContain(firstFocus);
    await user.keyboard('{ArrowDown}');
    expect(document.activeElement).not.toBe(firstFocus);

    await user.keyboard('{Escape}');
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(trigger);

    await user.keyboard(' ');
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    await user.keyboard('{Escape}');
  });
});
