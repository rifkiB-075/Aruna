import { describe, expect, it } from 'vitest';
import { buildChatPromptHref } from './prompt-link';

describe('buildChatPromptHref', () => {
  it('membawa pertanyaan kartu ke halaman chat', () => {
    expect(buildChatPromptHref('Apa saja syarat KTP-el yang hilang di Semarang?')).toBe(
      '/chat?q=Apa%20saja%20syarat%20KTP-el%20yang%20hilang%20di%20Semarang%3F',
    );
  });

  it('meng-encode karakter khusus URL', () => {
    expect(buildChatPromptHref('  KK & KTP? #1  ')).toBe('/chat?q=KK%20%26%20KTP%3F%20%231');
  });

  it('jatuh ke halaman chat saat prompt kosong', () => {
    expect(buildChatPromptHref('   ')).toBe('/chat');
  });
});
