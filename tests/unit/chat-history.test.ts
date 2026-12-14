import { describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(),
}));

import { buildSessionTitle } from '@/modules/chat/history';

describe('buildSessionTitle (judul sesi dari pertanyaan pertama)', () => {
  it('pertanyaan aman menjadi judul, spasi dirapikan dan dibatasi panjangnya', () => {
    expect(buildSessionTitle('Apa syarat  membuat   KTP-el baru?')).toBe(
      'Apa syarat membuat KTP-el baru?',
    );

    const long = buildSessionTitle('syarat '.repeat(40));
    expect(long).not.toBeNull();
    expect(long!.length).toBeLessThanOrEqual(80);
  });

  it('pertanyaan berisi NIK tidak menghasilkan judul (sesi tidak disimpan)', () => {
    expect(buildSessionTitle('NIK saya 1234567890123456, bagaimana cara mengurus KTP?')).toBeNull();
  });

  it('pertanyaan berisi nomor telepon tidak menghasilkan judul', () => {
    expect(buildSessionTitle('Hubungi saya di 081234567890 tentang KK')).toBeNull();
  });

  it('pertanyaan berisi nama eksplisit tidak menghasilkan judul', () => {
    expect(buildSessionTitle('Nama saya Budi Santoso, apa syarat pindah?')).toBeNull();
  });

  it('pertanyaan kosong setelah perapian menghasilkan null', () => {
    expect(buildSessionTitle('   ')).toBeNull();
  });
});
