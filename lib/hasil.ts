import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';

export type Hasil<T = null> = { ok: true; data: T } | { ok: false; pesan: string; kode?: string };

export const GAGAL = 'Belum tersimpan, coba lagi.';

/** Memanggil fungsi database. Pesan dari aturan toko diteruskan, kesalahan teknis disembunyikan. */
export async function panggil<T = null>(s: SupabaseClient, fungsi: string, isi: object): Promise<Hasil<T>> {
  try {
    const { data, error } = await s.rpc(fungsi, isi);
    if (!error) return { ok: true, data: data as T };
    if (error.code === 'P0001' || error.code === 'PH001') return { ok: false, pesan: error.message, kode: error.code };
    if (['42501', 'PGRST301', 'PGRST303'].includes(error.code)) return { ok: false, pesan: 'Sesi habis. Silakan masuk lagi.' };
    console.error(fungsi, error.code, error.message);
  } catch (e) {
    console.error(fungsi, e);
  }
  return { ok: false, pesan: GAGAL };
}
