'use client';
import { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import ChatAdminWidget from '../ChatAdminWidget';

function TrackOrderContent() {
  const searchParams = useSearchParams();
  const initialWa = searchParams.get('wa') || '';
  
  const [waSearch, setWaSearch] = useState(initialWa);
  const [results, setResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);

  useEffect(() => {
    if (initialWa) {
      handleSearch(new Event('submit') as any);
    }
  }, [initialWa]);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!waSearch.trim()) return;

    setLoading(true);
    setHasSearched(true);
    try {
      const res = await fetch(`/api/orders?whatsapp=${encodeURIComponent(waSearch)}`);
      const data = await res.json();
      setResults(data.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="space-y-6">
      <div className="bg-white p-6 sm:p-8 rounded-2xl border border-slate-200 shadow-sm space-y-5">
        <div className="border-b border-slate-100 pb-3">
          <h2 className="text-xl font-bold text-slate-900">Lacak Status Pesanan</h2>
          <p className="text-xs text-slate-500 mt-1">Masukkan Nomor WhatsApp untuk mengecek status pengerjaan pesanan Anda.</p>
        </div>

        <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-3">
          <input type="text" placeholder="Ketik Nomor WhatsApp (cth: 08123456789)..." className="flex-grow px-4 py-2.5 rounded-xl border border-slate-300 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500" value={waSearch} onChange={e => setWaSearch(e.target.value)} />
          <button type="submit" disabled={loading} className="px-6 py-2.5 bg-slate-800 hover:bg-slate-900 text-white font-bold text-xs uppercase tracking-wider rounded-xl shadow-sm transition disabled:opacity-50">
            {loading ? 'Mencari...' : 'Cari'}
          </button>
        </form>

        <div className="space-y-3">
          {!hasSearched ? (
            <div className="p-8 text-center text-slate-400 text-xs border border-dashed border-slate-200 rounded-xl">
              Ketik nomor WhatsApp di atas untuk mencari data pesanan Anda.
            </div>
          ) : results.length === 0 ? (
            <div className="p-6 text-center text-slate-500 text-xs bg-slate-50 rounded-xl border border-slate-200">
              Tidak ditemukan pesanan dengan nomor WhatsApp <strong>{waSearch}</strong>.
            </div>
          ) : (
            results.map(o => {
              const isDone = o.status === 'Selesai';
              return (
                <div key={o.id} className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2">
                  <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2">
                    <span className="font-bold text-xs text-slate-900">{o.pemesan}</span>
                    <span className={`${isDone ? 'bg-emerald-100 text-emerald-800 border-emerald-300' : 'bg-amber-100 text-amber-800 border-amber-300'} text-[10px] font-bold px-2.5 py-0.5 rounded border uppercase self-start sm:self-auto whitespace-nowrap`}>
                      {isDone ? 'SIAP DIAMBIL (SELESAI)' : 'SEDANG DIKERJAKAN (PROSES)'}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 font-mono">WA: {o.whatsapp} • Tgl: {new Date(o.created_at).toLocaleDateString('id-ID', {day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'})}</p>
                  {isDone && o.selesai_at && (
                    <p className="text-[11px] text-emerald-700 font-mono">✓ Selesai: {new Date(o.selesai_at).toLocaleDateString('id-ID', {day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'})}</p>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </section>
  );
}

export default function LacakPesanan() {
  return (
    <>
      <Suspense fallback={<div className="p-8 text-center text-slate-500">Memuat data...</div>}>
        <TrackOrderContent />
      </Suspense>
      <ChatAdminWidget />
    </>
  );
}
