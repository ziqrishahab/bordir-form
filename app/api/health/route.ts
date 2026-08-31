import { NextResponse } from 'next/server';
import { getSupabase } from '@/lib/supabase';

// Selalu berjalan on-demand (bukan diprerender saat build) supaya cron
// selalu memicu request segar dan tidak memicu build crash saat env belum diisi.
export const dynamic = 'force-dynamic';

/**
 * Endpoint "keepsalive" sederhana.
 * Dipanggil oleh Vercel Cron (lihat vercel.json) minimal sekali sehari.
 * Menjalankan query sangat ringan ke Supabase sehingga dihitung sebagai
 * aktivitas API, dan mencegah project free-tier ter-pause setelah 7 hari idle.
 */
export async function GET() {
  try {
    const supabase = getSupabase();
    const { error } = await supabase.from('orders').select('id').limit(1);
    if (error) throw error;
    return NextResponse.json({ ok: true, free: true });
  } catch (err: any) {
    return NextResponse.json({ ok: false, error: err.message }, { status: 500 });
  }
}
