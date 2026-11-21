import { createClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';

/**
 * POST /api/auth/logout
 * Mengakhiri sesi di perangkat ini. Cookie dihapus oleh adapter cookie Supabase.
 */
export async function POST() {
  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.signOut({ scope: 'local' });

    if (error) {
      console.error('Logout error:', error.message);
      return NextResponse.json({ error: 'Gagal keluar' }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('Logout error:', err instanceof Error ? err.message : 'unknown');
    return NextResponse.json({ error: 'Gagal keluar' }, { status: 500 });
  }
}