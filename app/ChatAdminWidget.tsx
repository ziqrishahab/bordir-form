'use client';

import { useState } from 'react';
import { MessageCircle, Send, X } from 'lucide-react';

/**
 * Nomor WhatsApp Admin untuk widget "Chat Admin".
 *
 * Cara setting nomor admin:
 *  - Local: buat `.env.local` lalu tambahkan:
 *      NEXT_PUBLIC_ADMIN_WA_NUMBER=628xxxxxxxxxx
 *  - Vercel: Project → Settings → Environment Variables → tambahkan
 *      NEXT_PUBLIC_ADMIN_WA_NUMBER  (nilai = nomor, format 628...)
 *    lalu Redeploy.
 *
 * Nilai di bawah hanya fallback sementara dan WAJIB diganti sebelum deploy.
 * Format internasional tanpa '+', '-', spasi, atau angka '0' di depan.
 */
const ADMIN_WA_NUMBER = (process.env.NEXT_PUBLIC_ADMIN_WA_NUMBER || '6281234567890').replace(/\D/g, '');

export default function ChatAdminWidget() {
  const [open, setOpen] = useState(false);

  const waLink = `https://wa.me/${ADMIN_WA_NUMBER}?text=${encodeURIComponent(
    'Halo admin Toko Bordir Harapan Abah, saya mau bertanya tentang pesanan bordir saya. 😊'
  )}`;

  return (
    <>
      {/* Tombol mengambang di pojok kanan bawah */}
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        aria-label={open ? 'Tutup Chat Admin' : 'Buka Chat Admin'}
        className="fixed bottom-5 right-5 z-50 inline-flex items-center gap-2 rounded-full bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xs px-4 py-3 shadow-lg shadow-emerald-500/30 transition focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2"
      >
        {open ? <X size={18} /> : <MessageCircle size={18} />}
        {!open && 'Chat Admin'}
      </button>

      {/* Panel chat yang muncul saat tombol ditekan */}
      {open && (
        <div className="fixed bottom-20 right-5 z-50 w-[calc(100vw-2.5rem)] max-w-sm bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden">
          <div className="bg-emerald-500 px-4 py-3 flex items-center justify-between">
            <div className="text-white">
              <p className="text-sm font-bold leading-none">Chat Admin</p>
              <p className="text-[11px] text-emerald-100 mt-0.5">Biasanya dibalas beberapa menit</p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Tutup"
              className="text-white/80 hover:text-white transition"
            >
              <X size={18} />
            </button>
          </div>

          <div className="p-4 space-y-3">
            <div className="bg-slate-100 rounded-2xl rounded-tl-sm px-3 py-2 text-xs text-slate-700">
              Halo! 👋 Ada yang bisa kami bantu? Klik tombol di bawah untuk langsung chat ke WhatsApp admin ya.
            </div>
            <a
              href={waLink}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 w-full px-4 py-2.5 bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xs uppercase tracking-wider rounded-xl transition"
            >
              <Send size={14} /> Chat via WhatsApp
            </a>
            <p className="text-[10px] text-slate-400 text-center">Akan membuka WhatsApp dengan pesan otomatis</p>
          </div>
        </div>
      )}
    </>
  );
}
