'use client';

import { id } from '@/lib/i18n';

/**
 * Kontrol bahasa ringkas. Bahasa Jawa sengaja dinonaktifkan sampai
 * infrastruktur i18n dan tinjauan penutur asli tersedia.
 */
export function LanguageToggle({ className = '' }: { className?: string }) {
  return (
    <select
      aria-label={id.language.label}
      title={id.language.javaneseSoon}
      defaultValue="id"
      className={`min-h-touch w-[4.5rem] shrink-0 rounded-md border border-outline-variant bg-surface px-space-sm text-body-md text-on-surface focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-primary ${className}`}
    >
      <option value="id">ID</option>
      <option value="jv" disabled>
        Jawa (segera hadir)
      </option>
    </select>
  );
}
