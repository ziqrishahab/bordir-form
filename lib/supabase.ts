import { createClient, SupabaseClient } from '@supabase/supabase-js';

let client: SupabaseClient | null = null;

/**
 * Membuat (dan meng-cache) client Supabase secara lazy.
 * Tidak throw saat modul di-load, sehingga build Next.js tidak crash
 * saat "collect route data" walau env var belum tersedia.
 * Error baru muncul (dengan pesan jelas) saat API benar-benar dipanggil
 * dan env var belum diisi.
 */
export function getSupabase(): SupabaseClient {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error(
      'supabaseUrl & supabaseAnonKey wajib diisi. Set NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_ANON_KEY.'
    );
  }

  if (!client) {
    client = createClient(supabaseUrl, supabaseAnonKey);
  }
  return client;
}
