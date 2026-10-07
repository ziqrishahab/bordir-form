'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';


const categoriesConfig = {
  PUTIH: { label: 'Bordir Putih Hitam (Nama Siswa)', placeholder: '(Contoh: HAFSYAH)', color: 'indigo' },
  PRAMUKA: { label: 'Bordir Cokelat Hitam Pramuka (Nama Siswa / Nama Pahlawan)', placeholder: '(Contoh: FAHRU)', color: 'amber' },
  LOKASI: { label: 'Bordir Lokasi / Bet Sekolah Hitam Putih', placeholder: '(Contoh: SDN KEDOYA 05)', color: 'green' },
  GUDEP: { label: 'Bordir Gudep Merah Putih (Nomor Ambalan)', placeholder: '(Contoh: 05 - 142)', color: 'red' },
  PMI: { label: 'Bordir PMI Merah Putih (Nama Siswa)', placeholder: '(Contoh: ANDI)', color: 'rose' }
};

export default function FormPesanan() {
  const router = useRouter();
  const [pemesan, setPemesan] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [loading, setLoading] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [pendingPayload, setPendingPayload] = useState<any>(null);

  const [active, setActive] = useState({ PUTIH: false, PRAMUKA: false, LOKASI: false, GUDEP: false, PMI: false });
  const [items, setItems] = useState<Record<string, { ejaan: string, qty: number }[]>>({
    PUTIH: [{ ejaan: '', qty: 1 }],
    PRAMUKA: [{ ejaan: '', qty: 1 }],
    LOKASI: [{ ejaan: '', qty: 1 }],
    GUDEP: [{ ejaan: '', qty: 1 }],
    PMI: [{ ejaan: '', qty: 1 }]
  });

  const toggleCategory = (cat: string) => {
    setActive(prev => ({ ...prev, [cat]: !prev[cat as keyof typeof active] }));
  };

  const addRow = (cat: string) => {
    setItems(prev => ({
      ...prev,
      [cat]: [...prev[cat], { ejaan: '', qty: 1 }]
    }));
  };

  const updateRow = (cat: string, index: number, field: string, value: any) => {
    setItems(prev => {
      const newItems = [...prev[cat]];
      newItems[index] = { ...newItems[index], [field]: value };
      return { ...prev, [cat]: newItems };
    });
  };

  const removeRow = (cat: string, index: number) => {
    setItems(prev => {
      const newItems = prev[cat].filter((_, i) => i !== index);
      if (newItems.length === 0) {
        setActive(a => ({ ...a, [cat]: false }));
      }
      return { ...prev, [cat]: newItems.length ? newItems : [{ ejaan: '', qty: 1 }] };
    });
  };

  const formatWA = (input: string) => {
    let cleaned = input.replace(/\D/g, '');
    if (cleaned.startsWith('08')) {
      cleaned = '628' + cleaned.substring(2);
    }
    return cleaned;
  };

  const handleReview = (e: React.FormEvent) => {
    e.preventDefault();

    const rincian: any = { PUTIH: [], PRAMUKA: [], LOKASI: [], GUDEP: [], PMI: [] };
    let totalItemsAdded = 0;

    Object.keys(active).forEach(catKey => {
      if (active[catKey as keyof typeof active]) {
        // Filter out empty rows (for GUDEP, " - " is considered empty if no numbers)
        const validItems = items[catKey].filter(it => it.ejaan.replace(/[^a-zA-Z0-9]/g, '').trim() !== '');
        validItems.forEach(it => {
          rincian[catKey].push({
            ejaan: it.ejaan.trim(),
            qty: parseInt(it.qty as any) || 1
          });
          totalItemsAdded++;
        });
      }
    });

    if (totalItemsAdded === 0) {
      alert('Silakan pilih minimal 1 jenis bordir dan isi ejaan nama.');
      return;
    }

    const formattedWA = formatWA(whatsapp);
    setPendingPayload({ pemesan, whatsapp: formattedWA, rincian });
    setShowConfirm(true);
  };

  const confirmSubmit = async () => {
    if (!pendingPayload) return;
    setLoading(true);

    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(pendingPayload)
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Gagal menyimpan pesanan');
      }

      alert('Pesanan berhasil disimpan!');
      router.push('/orders?wa=' + pendingPayload.whatsapp);
    } catch (err: any) {
      alert(err.message);
      setLoading(false);
      setShowConfirm(false);
    }
  };

  const getColorClasses = (cat: string) => {
    switch (cat) {
      case 'PUTIH': return { border: 'border-slate-200', bgOuter: 'bg-slate-50/50', textChecked: 'text-indigo-600', ring: 'focus:ring-indigo-500', badgeBg: 'bg-indigo-100', badgeText: 'text-indigo-700', expandBg: 'bg-indigo-50/30', btnAdd: 'text-indigo-700 hover:text-indigo-900' };
      case 'PRAMUKA': return { border: 'border-amber-200/80', bgOuter: 'bg-amber-50/30', textChecked: 'text-amber-600', ring: 'focus:ring-amber-500', badgeBg: 'bg-amber-100', badgeText: 'text-amber-800', expandBg: 'bg-amber-50/40', btnAdd: 'text-amber-800 hover:text-amber-950' };
      case 'LOKASI': return { border: 'border-emerald-200/80', bgOuter: 'bg-emerald-50/30', textChecked: 'text-emerald-600', ring: 'focus:ring-emerald-500', badgeBg: 'bg-emerald-100', badgeText: 'text-emerald-800', expandBg: 'bg-emerald-50/40', btnAdd: 'text-emerald-800 hover:text-emerald-950' };
      case 'GUDEP': return { border: 'border-red-200/80', bgOuter: 'bg-red-50/30', textChecked: 'text-red-600', ring: 'focus:ring-red-500', badgeBg: 'bg-red-100', badgeText: 'text-red-800', expandBg: 'bg-red-50/40', btnAdd: 'text-red-800 hover:text-red-950' };
      case 'PMI': return { border: 'border-rose-200/80', bgOuter: 'bg-rose-50/30', textChecked: 'text-rose-600', ring: 'focus:ring-rose-500', badgeBg: 'bg-rose-100', badgeText: 'text-rose-800', expandBg: 'bg-rose-50/40', btnAdd: 'text-rose-800 hover:text-rose-950' };
      default: return { border: 'border-slate-200', bgOuter: 'bg-slate-50', textChecked: 'text-slate-600', ring: 'focus:ring-slate-500', badgeBg: 'bg-slate-100', badgeText: 'text-slate-700', expandBg: 'bg-slate-50', btnAdd: 'text-slate-700 hover:text-slate-900' };
    }
  };

  return (
    <section className="space-y-6">
      <div className="bg-white p-6 sm:p-8 rounded-2xl border border-slate-200 shadow-sm space-y-6">
        <div className="border-b border-slate-100 pb-4">
          <h2 className="text-xl font-bold text-slate-900">Form Pemesanan Bordir Baru</h2>
          <p className="text-xs text-slate-500 mt-1">Pilih kategori bordir yang dibutuhkan, centang untuk membuka form input, dan tambahkan baris nama sesuai kebutuhan.</p>
        </div>

        {/* Panduan Singkat */}
        <div className="bg-indigo-50/50 border border-indigo-100 rounded-xl p-4 sm:p-5 shadow-sm">
          <h3 className="text-sm font-bold text-indigo-900 uppercase tracking-wider mb-4 flex items-center gap-2">
            Panduan Cepat Pemesanan
          </h3>
          <ul className="text-sm text-indigo-800/90 space-y-3 font-medium">
            <li className="flex items-start gap-3">
              <span className="font-extrabold bg-indigo-200/80 text-indigo-900 rounded-full w-5 h-5 flex items-center justify-center shrink-0 mt-0.5 text-xs">1</span>
              <span><strong className="text-indigo-900">Isi Data Pemesan:</strong> Masukkan <strong className="text-indigo-900">NAMA PEMESAN</strong>(Bukan Nama yang ingin di bordir) dan nomor WhatsApp yang aktif.</span>
            </li>
            <li className="flex items-start gap-3">
              <span className="font-extrabold bg-indigo-200/80 text-indigo-900 rounded-full w-5 h-5 flex items-center justify-center shrink-0 mt-0.5 text-xs">2</span>
              <span><strong className="text-indigo-900">Pilih Jenis Bordir:</strong> Centang kotak kategori bordir (misal: Bordir Putih). Kamu bisa memilih lebih dari satu kategori.</span>
            </li>
            <li className="flex items-start gap-3">
              <span className="font-extrabold bg-indigo-200/80 text-indigo-900 rounded-full w-5 h-5 flex items-center justify-center shrink-0 mt-0.5 text-xs">3</span>
              <span><strong className="text-indigo-900">Ketik Ejaan:</strong> Masukkan ejaan bordirnya. Jika memesan banyak nama yang berbeda di kategori yang sama, klik tulisan biru <strong className="text-indigo-700">"+ Tambah Baris"</strong> di bagian bawah, Jangan lupa set jumlah pesanan untuk setiap jenis bordir jika pesanan per bordirnya lebih dari satu.</span>
            </li>
            <li className="flex items-start gap-3">
              <span className="font-extrabold bg-indigo-200/80 text-indigo-900 rounded-full w-5 h-5 flex items-center justify-center shrink-0 mt-0.5 text-xs">4</span>
              <span><strong className="text-indigo-900">Konfirmasi Pesanan</strong> Jika sudah selesai mengisi ejaan,silahkan klik tombol <strong className="text-indigo-700">"Kirim Pesanan Baru"</strong> di bagian bawah.</span>
            </li>
          </ul>
        </div>

        <form onSubmit={handleReview} className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1.5">Nama Pemesan<span className="text-rose-500">*</span></label>
              <input type="text" required placeholder="Contoh: Ibu Rina" className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-indigo-500 text-xs font-medium focus:outline-none" value={pemesan} onChange={e => setPemesan(e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1.5">Nomor WhatsApp <span className="text-rose-500">*</span></label>
              <input type="text" required placeholder="Contoh: 08123456789" className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-indigo-500 text-xs font-medium focus:outline-none" value={whatsapp} onChange={e => setWhatsapp(e.target.value)} />
            </div>
          </div>

          <div className="space-y-4 pt-2">
            <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider">Pilih & Isi Jenis Bordir Dipesan</label>

            <div className="space-y-3">
              {Object.keys(categoriesConfig).map((catKey, idx) => {
                const config = categoriesConfig[catKey as keyof typeof categoriesConfig];
                const styles = getColorClasses(catKey);
                const isActive = active[catKey as keyof typeof active];

                return (
                  <div key={catKey} className={`border ${styles.border} rounded-xl overflow-hidden transition ${styles.bgOuter}`}>
                    <label className="flex items-center justify-between p-4 cursor-pointer select-none bg-white hover:bg-slate-50 transition border-b border-slate-100">
                      <div className="flex items-center gap-3">
                        <input type="checkbox" checked={isActive} onChange={() => toggleCategory(catKey)} className={`w-4 h-4 rounded border-slate-300 cursor-pointer ${styles.textChecked} ${styles.ring}`} />
                        <span className="text-xs font-bold text-slate-900">{idx + 1}. {config.label}</span>
                      </div>
                      <span className={`text-[10px] px-2 py-0.5 rounded font-mono font-bold ${styles.badgeBg} ${styles.badgeText}`}>{catKey}</span>
                    </label>

                    {isActive && (
                      <div className={`p-4 border-t border-slate-100 space-y-3 ${styles.expandBg}`}>
                        <div className="space-y-2">
                          {items[catKey].map((item, rowIdx) => (
                            <div key={rowIdx} className="bg-white p-2 rounded-lg border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center gap-2">
                              {catKey === 'GUDEP' ? (
                                <div className="flex w-full sm:flex-1 gap-2 items-center">
                                  <input type="text" maxLength={2} className="w-16 px-3 py-1.5 border border-slate-300 rounded-md text-xs focus:outline-none focus:ring-1 focus:ring-red-500 text-center font-mono" placeholder="05" value={item.ejaan.includes('-') ? item.ejaan.split('-')[0].trim() : item.ejaan.trim()} onChange={e => {
                                    const val1 = e.target.value.replace(/\D/g, '');
                                    const val2 = item.ejaan.includes('-') ? item.ejaan.split('-')[1].trim() : '';
                                    updateRow(catKey, rowIdx, 'ejaan', `${val1} - ${val2}`);
                                    if (val1.length === 2) {
                                      document.getElementById(`gudep-part2-${rowIdx}`)?.focus();
                                    }
                                  }} />
                                  <span className="text-slate-400 font-bold">-</span>
                                  <input id={`gudep-part2-${rowIdx}`} type="text" maxLength={3} className="w-20 px-3 py-1.5 border border-slate-300 rounded-md text-xs focus:outline-none focus:ring-1 focus:ring-red-500 text-center font-mono" placeholder="142" value={item.ejaan.includes('-') ? item.ejaan.split('-')[1].trim() : ''} onChange={e => {
                                    const val1 = item.ejaan.includes('-') ? item.ejaan.split('-')[0].trim() : item.ejaan.trim();
                                    const val2 = e.target.value.replace(/\D/g, '');
                                    updateRow(catKey, rowIdx, 'ejaan', `${val1} - ${val2}`);
                                  }} />
                                </div>
                              ) : (
                                <input type="text" className="w-full sm:flex-1 px-3 py-1.5 border border-slate-300 rounded-md text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500 uppercase" placeholder={config.placeholder} value={item.ejaan} onChange={e => {
                                  let val = e.target.value.toUpperCase();
                                  if (['PUTIH', 'PRAMUKA', 'PMI'].includes(catKey)) {
                                    if (/\d/.test(val)) {
                                      alert(`Kategori ${config.label} tidak boleh menggunakan angka!`);
                                      val = val.replace(/\d/g, '');
                                    }
                                    const words = val.trimStart().split(/\s+/);
                                    if (words.length > 2) {
                                      alert(`Nama untuk bordir ${catKey} terlalu panjang (maksimal 2 kata).\n\nSilakan disingkat. Contoh: "M.BAMBANG ISKANDAR" atau "AJI PRAMUDYA.S"`);
                                      val = words.slice(0, 2).join(' ') + ' ';
                                    }
                                  }
                                  updateRow(catKey, rowIdx, 'ejaan', val);
                                }} />
                              )}
                              <div className="flex items-center justify-between sm:justify-start gap-2">
                                <div className="flex items-center gap-1">
                                  <span className="text-[11px] text-slate-500">Jumlah:</span>
                                  <input type="number" min="1" className="w-16 px-2 py-1 border border-slate-300 rounded-md text-center text-xs font-bold" value={item.qty} onChange={e => updateRow(catKey, rowIdx, 'qty', parseInt(e.target.value) || 1)} />
                                </div>
                                <button type="button" onClick={() => removeRow(catKey, rowIdx)} className="px-2 py-1 text-xs text-rose-600 hover:text-rose-800 font-bold hover:bg-rose-50 rounded transition">
                                  Hapus
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                        <button type="button" onClick={() => addRow(catKey)} className={`text-xs font-bold transition flex items-center gap-1 ${styles.btnAdd}`}>
                          + Tambah Baris {catKey === 'LOKASI' ? 'Lokasi' : catKey === 'GUDEP' ? 'Gudep' : 'Nama'}
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <button type="submit" className="w-full sm:w-auto px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs uppercase tracking-wider rounded-xl shadow-sm transition">
            Kirim Pesanan Baru
          </button>
        </form>
      </div>

      {showConfirm && pendingPayload && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200 flex flex-col max-h-[90vh]">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3 mb-4 shrink-0">
              <h3 className="text-base font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                Konfirmasi Pesanan
              </h3>
            </div>

            <div className="overflow-y-auto custom-scrollbar pr-2 mb-4 space-y-4">
              <p className="text-sm text-slate-600 bg-amber-50 border border-amber-100 p-3 rounded-lg">
                Harap periksa kembali ejaan nama dengan teliti agar tidak terjadi kesalahan bordir.
              </p>

              <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 space-y-2">
                <div className="flex gap-2 text-sm">
                  <span className="w-20 text-slate-500 font-semibold shrink-0">Pemesan</span>
                  <span className="font-bold text-slate-900">: {pendingPayload.pemesan}</span>
                </div>
                <div className="flex gap-2 text-sm">
                  <span className="w-20 text-slate-500 font-semibold shrink-0">WhatsApp</span>
                  <span className="font-mono font-bold text-indigo-600">: {pendingPayload.whatsapp}</span>
                </div>
              </div>

              <div>
                <h4 className="text-xs font-bold uppercase text-slate-500 mb-2 tracking-wider">Rincian Bordir:</h4>
                <div className="space-y-3">
                  {Object.entries(pendingPayload.rincian).map(([cat, items]: [string, any]) => {
                    if (items.length === 0) return null;
                    return (
                      <div key={cat} className="border border-slate-200 rounded-lg overflow-hidden">
                        <div className="bg-slate-100 px-3 py-1.5 border-b border-slate-200 text-xs font-bold text-slate-700">
                          {cat}
                        </div>
                        <ul className="divide-y divide-slate-100">
                          {items.map((it: any, idx: number) => (
                            <li key={idx} className="px-3 py-2 flex justify-between items-center bg-white">
                              <span className="text-sm font-bold text-slate-900">{it.ejaan}</span>
                              <span className="text-xs font-extrabold px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 border border-slate-200">Jumlah: {it.qty}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row justify-end gap-2 shrink-0">
              <button
                type="button"
                disabled={loading}
                onClick={() => setShowConfirm(false)}
                className="px-4 py-2.5 border border-slate-300 text-slate-700 hover:bg-slate-50 rounded-xl text-xs font-bold transition disabled:opacity-50"
              >
                Cek Lagi / Edit
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={confirmSubmit}
                className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold uppercase tracking-wider transition shadow-sm disabled:opacity-50"
              >
                {loading ? 'Menyimpan...' : 'Ya, Kirim Sekarang'}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
