// @vitest-environment jsdom
import type { AnchorHTMLAttributes, ReactNode } from 'react';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ChatHistorySidebar } from '@/components/features/ChatHistorySidebar';

vi.mock('next/link', () => ({
  default: ({ children, ...props }: AnchorHTMLAttributes<HTMLAnchorElement> & { children: ReactNode }) => (
    <a {...props}>{children}</a>
  ),
}));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const sessions = [
  {
    id: 'sesi-1',
    title: 'Syarat KTP-el hilang',
    created_at: '2026-12-10T02:00:00.000Z',
    updated_at: '2026-12-11T02:00:00.000Z',
  },
  {
    id: 'sesi-2',
    title: null,
    created_at: '2026-12-09T02:00:00.000Z',
    updated_at: '2026-12-09T02:00:00.000Z',
  },
];

function stubFetch(handler: (url: string, init?: RequestInit) => Promise<Response>) {
  const fetchMock = vi.fn(handler);
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('ChatHistorySidebar', () => {
  it('401 (anonim/admin): ajakan masuk, bukan daftar kosong', async () => {
    stubFetch(async () => jsonResponse({ error: 'Unauthorized' }, 401));

    render(<ChatHistorySidebar onNewChat={() => {}} />);

    expect(await screen.findByText(/hanya tersedia untuk akun warga/)).toBeTruthy();
    const login = screen.getByRole('link', { name: 'Masuk' });
    expect(login.getAttribute('href')).toBe('/login');
    expect(screen.getByText(/Percakapan tidak disimpan/)).toBeTruthy();
    expect(screen.queryByText('Belum ada riwayat chat.')).toBeNull();
  });

  it('403 admin (sudah login sebagai staf): penjelasan akun warga, bukan ajakan Masuk polos', async () => {
    stubFetch(async () => jsonResponse({ error: 'Riwayat chat hanya tersedia untuk akun warga.', reason: 'admin', role: 'editor' }, 403));

    render(<ChatHistorySidebar onNewChat={() => {}} />);

    expect(await screen.findByText(/Anda sudah masuk sebagai/)).toBeTruthy();
    expect(screen.getByText('Editor')).toBeTruthy();
    expect(screen.getByText(/akun staf tidak menampilkan maupun menyimpan riwayat/)).toBeTruthy();
    const citizenLogin = screen.getByRole('link', { name: 'Masuk dengan akun warga' });
    expect(citizenLogin.getAttribute('href')).toBe('/login');
    expect(screen.queryByText(/hanya tersedia untuk akun warga yang masuk/)).toBeNull();
  });

  it('403 tanpa baris warga: penjelasan sudah masuk tetapi belum terdaftar sebagai warga', async () => {
    stubFetch(async () => jsonResponse({ error: 'x', reason: 'no_citizen_account' }, 403));

    render(<ChatHistorySidebar onNewChat={() => {}} />);

    expect(await screen.findByText(/Anda sudah masuk, tetapi akun ini belum terdaftar sebagai akun warga/)).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Masuk dengan akun warga' })).toBeTruthy();
  });

  it('tombol tutup panel memanggil onClose bila diberikan', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    stubFetch(async () => jsonResponse({ sessions }));

    render(<ChatHistorySidebar onNewChat={() => {}} onClose={onClose} />);
    await screen.findByRole('link', { name: /Syarat KTP-el hilang/ });

    await user.click(screen.getByRole('button', { name: 'Tutup panel riwayat' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('daftar sesi tampil dengan judul, tanggal, dan penanda sesi aktif', async () => {
    stubFetch(async () => jsonResponse({ sessions }));

    render(<ChatHistorySidebar currentSessionId="sesi-1" onNewChat={() => {}} />);

    const active = await screen.findByRole('link', { name: /Syarat KTP-el hilang/ });
    expect(active.getAttribute('href')).toBe('/chat?session=sesi-1');
    expect(active.getAttribute('aria-current')).toBe('true');

    expect(screen.getByRole('link', { name: /Chat tanpa judul/ })).toBeTruthy();
  });

  it('kosong: pesan belum ada riwayat', async () => {
    stubFetch(async () => jsonResponse({ sessions: [] }));

    render(<ChatHistorySidebar onNewChat={() => {}} />);

    expect(await screen.findByText('Belum ada riwayat chat.')).toBeTruthy();
  });

  it('hapus: konfirmasi inline dulu, lalu DELETE dan item hilang dari daftar', async () => {
    const user = userEvent.setup();
    const fetchMock = stubFetch(async (url, init) => {
      if (init?.method === 'DELETE') return jsonResponse({ success: true });
      expect(url).toContain('/api/chat/history');
      return jsonResponse({ sessions });
    });

    render(<ChatHistorySidebar currentSessionId="sesi-2" onNewChat={() => {}} />);
    await screen.findByRole('link', { name: /Syarat KTP-el hilang/ });

    await user.click(screen.getByRole('button', { name: 'Hapus percakapan: Syarat KTP-el hilang' }));
    expect(screen.getByText('Hapus percakapan ini?')).toBeTruthy();

    await user.click(screen.getByRole('button', { name: 'Ya, hapus' }));

    await waitFor(() => {
      expect(screen.queryByRole('link', { name: /Syarat KTP-el hilang/ })).toBeNull();
    });
    const deleteCall = fetchMock.mock.calls.find(([, init]) => init?.method === 'DELETE');
    expect(deleteCall).toBeTruthy();
    expect(String(deleteCall![1]?.body)).toContain('sesi-1');
  });

  it('galat muat: tampilkan pesan galat dan tombol Coba lagi memuat ulang', async () => {
    const user = userEvent.setup();
    let calls = 0;
    stubFetch(async () => {
      calls += 1;
      return calls === 1 ? jsonResponse({ error: 'x' }, 500) : jsonResponse({ sessions });
    });

    render(<ChatHistorySidebar onNewChat={() => {}} />);

    expect(await screen.findByText('Riwayat gagal dimuat.')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Coba lagi' }));

    expect(await screen.findByRole('link', { name: /Syarat KTP-el hilang/ })).toBeTruthy();
  });
});
