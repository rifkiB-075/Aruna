/**
 * Sanitize error messages untuk API response.
 * SECURITY: Never expose internal database schema/query errors ke user.
 */
export function sanitizeError(error: unknown): string {
  const msg = error instanceof Error ? error.message : String(error);
  const lower = msg.toLowerCase();

  // Auth errors (Supabase Auth API)
  if (msg.includes('Invalid login credentials')) return 'Email atau password salah';
  if (msg.includes('Email not confirmed')) return 'Email belum diverifikasi. Cek inbox Anda.';
  if (msg.includes('User already registered')) return 'Email sudah terdaftar';
  if (msg.includes('Password should be at least')) return 'Password minimal 8 karakter';
  if (msg.includes('Signup requires a valid password')) return 'Password tidak valid';
  if (lower.includes('rate limit')) return 'Terlalu banyak percobaan. Tunggu sebentar.';

  // Database errors - NEVER EXPOSE
  if (
    lower.includes('database') ||
    lower.includes('schema') ||
    lower.includes('relation') ||
    lower.includes('query') ||
    lower.includes('postgres') ||
    lower.includes('syntax error') ||
    lower.includes('column') ||
    lower.includes('table')
  ) {
    console.error('[SANITIZED DB ERROR]:', msg); // Log server-side only
    return 'Terjadi kesalahan sistem. Silakan coba lagi.';
  }

  // Generic fallback
  return 'Terjadi kesalahan. Silakan coba lagi.';
}
