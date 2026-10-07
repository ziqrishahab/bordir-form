'use client';
import { useState, useEffect } from 'react';
import { Chart as ChartJS, ArcElement, Tooltip, Legend, CategoryScale, LinearScale, BarElement } from 'chart.js';
import { Doughnut, Bar } from 'react-chartjs-2';

ChartJS.register(ArcElement, Tooltip, Legend, CategoryScale, LinearScale, BarElement);

const catStyles: Record<string, string> = {
  PUTIH: 'bg-indigo-50 text-indigo-800 border-indigo-200',
  PRAMUKA: 'bg-amber-50 text-amber-900 border-amber-200',
  LOKASI: 'bg-emerald-50 text-emerald-900 border-emerald-200',
  GUDEP: 'bg-red-50 text-red-900 border-red-200',
  PMI: 'bg-rose-50 text-rose-900 border-rose-200'
};

const buildItemBadges = (rincian: any) => {
  const badges: any[] = [];
  Object.entries(rincian || {}).forEach(([cat, items]: [string, any]) => {
    items.forEach((it: any, idx: number) => {
      const badgeColor = catStyles[cat] || 'bg-slate-100 text-slate-800 border-slate-200';
      badges.push(
        <div key={`${cat}-${idx}`} className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs ${badgeColor}`}>
          <span className="font-extrabold font-mono text-[9px] uppercase tracking-wider opacity-80">{cat}</span>
          <span className="font-bold text-slate-900">{it.ejaan}</span>
          <span className="font-extrabold px-1.5 py-0.2 rounded bg-white/80 border border-slate-200 text-[10px] text-slate-700">{it.qty} pcs</span>
        </div>
      );
    });
  });
  return badges;
};

const computeTotalQty = (rincian: any) => {
  let total = 0;
  Object.values(rincian || {}).forEach((items: any) => {
    items.forEach((it: any) => { total += it.qty || 0; });
  });
  return total;
};

export default function AdminDashboard() {
  const [pin, setPin] = useState('');
  const [isAuth, setIsAuth] = useState(false);
  const [isChecking, setIsChecking] = useState(true);
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('Semua');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // Edit Modal State
  const [editModal, setEditModal] = useState<{ isOpen: boolean, id: string, pemesan: string, wa: string }>({
    isOpen: false, id: '', pemesan: '', wa: ''
  });

  const [exportModal, setExportModal] = useState({ isOpen: false, startDate: '', endDate: '' });

  useEffect(() => {
    if (typeof window !== 'undefined' && localStorage.getItem('adminToken')) {
      setIsAuth(true);
    }
    setIsChecking(false);
  }, []);

  const checkPin = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin })
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data.error || 'PIN Salah!');
        return;
      }
      localStorage.setItem('adminToken', data.token);
      setIsAuth(true);
    } catch {
      alert('Gagal verifikasi PIN. Coba lagi.');
    }
  };

  const lockSession = () => {
    setIsAuth(false);
    localStorage.removeItem('adminToken');
  };

  const getAuthHeaders = (includeContentType = true) => {
    const headers: Record<string, string> = {
      'Authorization': `Bearer ${localStorage.getItem('adminToken') || ''}`
    };
    if (includeContentType) headers['Content-Type'] = 'application/json';
    return headers;
  };

  const fetchOrders = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/orders');
      const data = await res.json();
      setOrders(data.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isAuth) fetchOrders();
  }, [isAuth]);

  const toggleOrderStatus = async (order: any) => {
    const newStatus = order.status === 'Proses' ? 'Selesai' : 'Proses';
    try {
      const res = await fetch('/api/orders', {
        method: 'PATCH',
        headers: getAuthHeaders(),
        body: JSON.stringify({ id: order.id, status: newStatus })
      });
      if (res.status === 401) { alert('Sesi berakhir, silakan login ulang.'); lockSession(); return; }
      fetchOrders();
    } catch (err) {
      console.error(err);
    }
  };

  const getWhatsAppUrl = (order: any) => {
    let rincianText = '';
    if (order.rincian) {
      Object.entries(order.rincian).forEach(([cat, items]: [string, any]) => {
        if (items && items.length > 0) {
          rincianText += `\n*Bordir ${cat}*\n`;
          items.forEach((it: any) => {
            rincianText += `- ${it.ejaan} (${it.qty} pcs)\n`;
          });
        }
      });
    }

    const text = `Halo Kak ${order.pemesan},\n\nPesanan bordir kamu di *Toko Seragam Harapan Abah / Toko Aneka Buana* sudah *SELESAI* dikerjakan.\n\nBerikut rincian pesanannya:${rincianText}\nUntuk pengambilan bordirnya silahkan datang ke toko di jam 7 Malam ya kak!\n\nTerima kasih sudah memesan!`;
    return `https://wa.me/${order.whatsapp}?text=${encodeURIComponent(text)}`;
  };

  const deleteOrder = async (id: string) => {
    if (!confirm('Apakah Anda yakin ingin menghapus pesanan ini?')) return;
    try {
      const res = await fetch(`/api/orders?id=${id}`, {
        method: 'DELETE',
        headers: getAuthHeaders(false)
      });
      if (res.status === 401) { alert('Sesi berakhir, silakan login ulang.'); lockSession(); return; }
      fetchOrders();
    } catch (err) {
      console.error(err);
    }
  };

  const saveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const formattedWA = editModal.wa.replace(/\D/g, '').replace(/^08/, '628');
      const res = await fetch('/api/orders', {
        method: 'PATCH',
        headers: getAuthHeaders(),
        body: JSON.stringify({ id: editModal.id, pemesan: editModal.pemesan, whatsapp: formattedWA })
      });
      if (res.status === 401) { alert('Sesi berakhir, silakan login ulang.'); lockSession(); return; }
      fetchOrders();
      setEditModal({ ...editModal, isOpen: false });
    } catch (err) {
      console.error(err);
      alert('Gagal mengupdate pesanan');
    }
  };

  const executeExport = (e: React.FormEvent) => {
    e.preventDefault();
    let dataToExport = orders;

    if (exportModal.startDate && exportModal.endDate) {
      const start = new Date(exportModal.startDate);
      start.setHours(0, 0, 0, 0);
      const end = new Date(exportModal.endDate);
      end.setHours(23, 59, 59, 999);

      dataToExport = orders.filter(o => {
        const orderDate = new Date(o.created_at);
        return orderDate >= start && orderDate <= end;
      });
    }

    if (dataToExport.length === 0) {
      alert('Tidak ada data pada rentang tanggal tersebut.');
      return;
    }

    const categories = ['PUTIH', 'PRAMUKA', 'LOKASI', 'GUDEP', 'PMI'];
    let csvContent = "data:text/csv;charset=utf-8,ID,Tanggal,Nama Pemesan,WhatsApp,Status,Total Item,";
    categories.forEach(cat => {
      csvContent += `Qty ${cat},Ejaan ${cat},`;
    });
    csvContent += "Tanggal Selesai\n";

    dataToExport.forEach(o => {
      let totalQty = 0;
      const catData: Record<string, { qty: number, ejaanArr: string[] }> = {
        PUTIH: { qty: 0, ejaanArr: [] },
        PRAMUKA: { qty: 0, ejaanArr: [] },
        LOKASI: { qty: 0, ejaanArr: [] },
        GUDEP: { qty: 0, ejaanArr: [] },
        PMI: { qty: 0, ejaanArr: [] }
      };

      Object.entries(o.rincian || {}).forEach(([cat, items]: [string, any]) => {
        if (catData[cat]) {
          items.forEach((it: any) => {
            totalQty += it.qty;
            catData[cat].qty += it.qty;
            catData[cat].ejaanArr.push(`${it.ejaan} (${it.qty})`);
          });
        }
      });

      const waStr = `="${o.whatsapp}"`;
      csvContent += `"${o.id}","${o.created_at}","${o.pemesan}",${waStr},"${o.status}","${totalQty}",`;

      categories.forEach(cat => {
        const d = catData[cat];
        csvContent += `"${d.qty}","${d.ejaanArr.join(' | ')}",`;
      });

      csvContent += `"${o.selesai_at || ''}"\n`;
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    const dateStr = exportModal.startDate ? `${exportModal.startDate}_sd_${exportModal.endDate}` : 'SemuaWaktu';
    link.setAttribute("download", `Rekap_Bordir_${dateStr}.csv`);
    document.body.appendChild(link);
    link.click();
    link.remove();
    setExportModal({ ...exportModal, isOpen: false });
  };

  const filteredOrders = orders.filter(o => {
    const matchQuery = o.pemesan.toLowerCase().includes(search.toLowerCase()) || o.whatsapp.includes(search);
    const matchStatus = filterStatus === 'Semua' || o.status === filterStatus;
    return matchQuery && matchStatus;
  });

  const totalPages = Math.ceil(filteredOrders.length / itemsPerPage);
  const paginatedOrders = filteredOrders.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  // Analytics Data
  const statusCounts = { Proses: 0, Selesai: 0 };
  const categoryTotals = { PUTIH: 0, PRAMUKA: 0, LOKASI: 0, GUDEP: 0, PMI: 0 };

  orders.forEach(o => {
    statusCounts[o.status as 'Proses' | 'Selesai'] = (statusCounts[o.status as 'Proses' | 'Selesai'] || 0) + 1;
    Object.entries(o.rincian || {}).forEach(([cat, items]: [string, any]) => {
      items.forEach((it: any) => {
        categoryTotals[cat as keyof typeof categoryTotals] = (categoryTotals[cat as keyof typeof categoryTotals] || 0) + it.qty;
      });
    });
  });

  // Rata-rata waktu pengerjaan (selesai_at - created_at) untuk pesanan yang sudah selesai
  const avgDays = (() => {
    const durations = orders
      .filter(o => o.selesai_at && o.created_at)
      .map(o => new Date(o.selesai_at).getTime() - new Date(o.created_at).getTime());
    if (durations.length === 0) return 0;
    const avgMs = durations.reduce((a, b) => a + b, 0) / durations.length;
    return Math.round((avgMs / (1000 * 60 * 60 * 24)) * 10) / 10; // dalam hari, 1 desimal
  })();

  if (isChecking) {
    return <div className="min-h-screen flex items-center justify-center text-slate-400">Loading...</div>;
  }

  if (!isAuth) {
    return (
      <div className="bg-white p-6 sm:p-8 rounded-2xl border border-slate-200 shadow-sm max-w-md mx-auto text-center space-y-4 my-8">
        <div className="w-12 h-12 bg-slate-100 text-slate-800 rounded-full flex items-center justify-center mx-auto text-xs font-bold uppercase font-mono border border-slate-300">
          PIN
        </div>
        <div>
          <h3 className="text-base font-bold text-slate-900">Pengunci Akses Admin</h3>
          <p className="text-xs text-slate-500 mt-1">Masukkan PIN 4-digit untuk mengelola Dashboard Toko.</p>
        </div>

        <form onSubmit={checkPin} className="space-y-3">
          <input type="password" required placeholder="Ketik PIN..." className="w-48 text-center text-lg font-mono font-bold tracking-widest px-3 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-indigo-500 focus:outline-none" value={pin} onChange={e => setPin(e.target.value)} />
          <div>
            <button type="submit" className="w-48 py-2.5 bg-slate-900 hover:bg-black text-white font-bold text-xs uppercase tracking-wider rounded-xl transition shadow-sm">
              Buka Akses Admin
            </button>
          </div>
        </form>
      </div>
    );
  }

  return (
    <section className="space-y-6">
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-slate-100 pb-3">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Dashboard Owner</h2>
            <p className="text-xs text-slate-500 mt-0.5">Kelola status pesanan, update ejaan nama, dan pantau rekapitulasi toko.</p>
          </div>
          <button onClick={lockSession} className="text-xs bg-slate-100 hover:bg-slate-200 text-slate-700 px-3 py-1.5 rounded-lg font-bold transition border border-slate-200">
            Kunci Sesi Admin
          </button>
        </div>

        <div className="flex flex-col md:flex-row justify-between items-stretch md:items-center gap-3">
          <div className="relative flex-grow">
            <input type="text" placeholder="Cari Nama Pemesan / Nomor WhatsApp..." className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500" value={search} onChange={e => { setSearch(e.target.value); setCurrentPage(1); }} />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select className="flex-1 sm:flex-none min-w-40 px-3 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold bg-white cursor-pointer focus:outline-none" value={filterStatus} onChange={e => { setFilterStatus(e.target.value); setCurrentPage(1); }}>
              <option value="Semua">Semua Status</option>
              <option value="Proses">Sedang Proses</option>
              <option value="Selesai">Sudah Selesai</option>
            </select>
            <button onClick={() => setExportModal({ isOpen: true, startDate: '', endDate: '' })} className="flex-1 sm:flex-none px-4 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs rounded-xl shadow-sm transition whitespace-nowrap">
              Ekspor Excel / CSV
            </button>
          </div>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="bg-slate-50 rounded-xl border border-slate-200 p-3">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Total Pesanan</p>
            <p className="text-lg font-extrabold text-slate-900 mt-1">{orders.length}</p>
          </div>
          <div className="bg-amber-50 rounded-xl border border-amber-200 p-3">
            <p className="text-[10px] font-bold uppercase tracking-wider text-amber-700">Sedang Proses</p>
            <p className="text-lg font-extrabold text-amber-900 mt-1">{statusCounts.Proses}</p>
          </div>
          <div className="bg-emerald-50 rounded-xl border border-emerald-200 p-3">
            <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">Sudah Selesai</p>
            <p className="text-lg font-extrabold text-emerald-900 mt-1">{statusCounts.Selesai}</p>
          </div>
          <div className="bg-indigo-50 rounded-xl border border-indigo-200 p-3">
            <p className="text-[10px] font-bold uppercase tracking-wider text-indigo-700">Rata-rata Waktu</p>
            <p className="text-lg font-extrabold text-indigo-900 mt-1">{avgDays > 0 ? `${avgDays} hari` : '—'}</p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-800">Daftar Antrean Bordir</h3>
          <span className="text-xs font-mono font-bold bg-indigo-50 text-indigo-700 border border-indigo-200 px-2.5 py-1 rounded-lg">{filteredOrders.length} Pesanan</span>
        </div>

        <div className="hidden md:block overflow-x-auto custom-scrollbar">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-100 border-b border-slate-200 text-slate-700 font-bold uppercase text-[10px] tracking-wider">
                <th className="p-3.5 w-44">Pelanggan</th>
                <th className="p-3.5 w-36">WhatsApp</th>
                <th className="p-3.5 min-w-[320px]">Rincian Bordir (Item & Ejaan)</th>
                <th className="p-3.5 text-center w-24">Total Qty</th>
                <th className="p-3.5 text-center w-28">Status</th>
                <th className="p-3.5 text-right w-48">Aksi Operasional</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium">
              {loading ? (
                <tr><td colSpan={6} className="p-8 text-center text-slate-400">Loading data...</td></tr>
              ) : filteredOrders.length === 0 ? (
                <tr><td colSpan={6} className="p-8 text-center text-slate-400">Tidak ada data pesanan yang cocok.</td></tr>
              ) : (
                paginatedOrders.map(o => {
                  const totalQty = computeTotalQty(o.rincian);
                  const itemBadges = buildItemBadges(o.rincian);
                  const isDone = o.status === 'Selesai';

                  return (
                    <tr key={o.id} className="hover:bg-slate-50/80 transition align-top">
                      <td className="p-3.5 font-bold text-slate-900">{o.pemesan}</td>
                      <td className="p-3.5 font-mono text-indigo-600 text-xs">{o.whatsapp}</td>
                      <td className="p-3.5">
                        <div className="flex flex-wrap gap-1.5">
                          {itemBadges.length > 0 ? itemBadges : <span className="text-slate-400 text-xs italic">Tanpa Rincian</span>}
                        </div>
                      </td>
                      <td className="p-3.5 text-center font-extrabold text-slate-900 text-xs">{totalQty} pcs</td>
                      <td className="p-3.5 text-center">
                        <span className={`${isDone ? 'bg-emerald-100 text-emerald-800 border-emerald-300' : 'bg-amber-100 text-amber-800 border-amber-300'} px-2.5 py-1 rounded-lg text-[10px] font-extrabold border uppercase inline-block`}>
                          {o.status}
                        </span>
                        {isDone && o.selesai_at && (
                          <p className="text-[9px] text-slate-400 font-mono mt-1">Selesai: {new Date(o.selesai_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</p>
                        )}
                      </td>
                      <td className="p-3.5 text-right space-x-1 whitespace-nowrap">
                        <button onClick={() => toggleOrderStatus(o)} className={`${isDone ? 'bg-slate-200 text-slate-700 hover:bg-slate-300' : 'bg-emerald-600 text-white hover:bg-emerald-700'} px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition shadow-sm`}>
                          {isDone ? 'Kembalikan' : 'Mark Selesai'}
                        </button>
                        {isDone ? (
                          <a href={getWhatsAppUrl(o)} target="_blank" rel="noopener noreferrer" className="inline-block px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition shadow-sm bg-teal-500 hover:bg-teal-600 text-white text-center">
                            WA
                          </a>
                        ) : (
                          <button disabled className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition shadow-sm bg-slate-100 text-slate-300 cursor-not-allowed">
                            WA
                          </button>
                        )}
                        <button onClick={() => setEditModal({ isOpen: true, id: o.id, pemesan: o.pemesan, wa: o.whatsapp })} className="bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200 px-2 py-1.5 rounded-lg text-[11px] font-bold transition">
                          Edit
                        </button>
                        <button onClick={() => deleteOrder(o.id)} className="bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200 px-2 py-1.5 rounded-lg text-[11px] font-bold transition">
                          Hapus
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Mobile card view (md:hidden) */}
        <div className="md:hidden divide-y divide-slate-100">
          {loading ? (
            <div className="p-8 text-center text-slate-400 text-sm">Loading data...</div>
          ) : filteredOrders.length === 0 ? (
            <div className="p-8 text-center text-slate-400 text-sm">Tidak ada data pesanan yang cocok.</div>
          ) : (
            paginatedOrders.map(o => {
              const isDone = o.status === 'Selesai';
              const totalQty = computeTotalQty(o.rincian);
              const itemBadges = buildItemBadges(o.rincian);
              return (
                <div key={o.id} className="p-4 space-y-3">
                  <div className="flex justify-between items-start gap-2">
                    <div className="min-w-0">
                      <p className="font-bold text-sm text-slate-900 truncate">{o.pemesan}</p>
                      <p className="font-mono text-xs text-indigo-600 mt-0.5 truncate">{o.whatsapp}</p>
                    </div>
                    <span className={`${isDone ? 'bg-emerald-100 text-emerald-800 border-emerald-300' : 'bg-amber-100 text-amber-800 border-amber-300'} px-2.5 py-1 rounded-lg text-[10px] font-extrabold border uppercase inline-block whitespace-nowrap shrink-0`}>
                      {o.status}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {itemBadges.length > 0 ? itemBadges : <span className="text-slate-400 text-xs italic">Tanpa Rincian</span>}
                  </div>

                  <p className="text-xs font-extrabold text-slate-900">
                    Total: <span className="font-mono text-slate-700">{totalQty} pcs</span>
                  </p>

                  {isDone && o.selesai_at && (
                    <p className="text-[10px] text-emerald-700 font-mono">✓ Selesai: {new Date(o.selesai_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</p>
                  )}

                  <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100">
                    <button onClick={() => toggleOrderStatus(o)} className={`flex-1 min-w-20 ${isDone ? 'bg-slate-200 text-slate-700 hover:bg-slate-300' : 'bg-emerald-600 text-white hover:bg-emerald-700'} px-2.5 py-2 rounded-lg text-[11px] font-bold transition shadow-sm`}>
                      {isDone ? 'Kembalikan' : 'Mark Selesai'}
                    </button>
                    {isDone ? (
                      <a href={getWhatsAppUrl(o)} target="_blank" rel="noopener noreferrer" className="flex-1 min-w-20 px-2.5 py-2 rounded-lg text-[11px] font-bold transition shadow-sm bg-teal-500 hover:bg-teal-600 text-white text-center">
                        Kirim WA
                      </a>
                    ) : (
                      <button disabled className="flex-1 min-w-20 px-2.5 py-2 rounded-lg text-[11px] font-bold transition shadow-sm bg-slate-100 text-slate-300 cursor-not-allowed">
                        Kirim WA
                      </button>
                    )}
                    <button onClick={() => setEditModal({ isOpen: true, id: o.id, pemesan: o.pemesan, wa: o.whatsapp })} className="flex-1 min-w-20 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200 px-2 py-2 rounded-lg text-[11px] font-bold transition">
                      Edit
                    </button>
                    <button onClick={() => deleteOrder(o.id)} className="flex-1 min-w-24 bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200 px-2 py-2 rounded-lg text-[11px] font-bold transition">
                      Hapus
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Pagination Controls */}
        {totalPages > 1 && (
          <div className="p-4 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 bg-white text-xs font-medium">
            <span className="text-slate-500">
              Menampilkan {((currentPage - 1) * itemsPerPage) + 1} - {Math.min(currentPage * itemsPerPage, filteredOrders.length)} dari {filteredOrders.length} pesanan
            </span>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="px-3 py-1.5 border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition text-slate-700"
              >
                Prev
              </button>
              <span className="px-3 py-1.5 text-slate-700 font-bold">Hal {currentPage} / {totalPages}</span>
              <button
                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
                className="px-3 py-1.5 border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition text-slate-700"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800">Ringkasan Status Pesanan</h4>
          <div className="chart-container">
            <Doughnut data={{
              labels: ['Sedang Proses', 'Sudah Selesai'],
              datasets: [{
                data: [statusCounts.Proses || 0, statusCounts.Selesai || 0],
                backgroundColor: ['#F59E0B', '#10B981']
              }]
            }} options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom' } } }} />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800">Volume Output Per Kategori (Pcs)</h4>
          <div className="chart-container">
            <Bar data={{
              labels: ['PUTIH', 'PRAMUKA', 'LOKASI', 'GUDEP', 'PMI'],
              datasets: [{
                label: 'Kuantitas (Pcs)',
                data: [
                  categoryTotals.PUTIH || 0,
                  categoryTotals.PRAMUKA || 0,
                  categoryTotals.LOKASI || 0,
                  categoryTotals.GUDEP || 0,
                  categoryTotals.PMI || 0
                ],
                backgroundColor: ['#6366F1', '#F59E0B', '#10B981', '#8B5CF6', '#E11D48'],
                borderRadius: 6
              }]
            }} options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true } } }} />
          </div>
        </div>
      </div>

      {editModal.isOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-xl border border-slate-200">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-slate-900">Edit Data Pesanan</h3>
              <button onClick={() => setEditModal({ ...editModal, isOpen: false })} className="text-slate-400 hover:text-slate-600 font-bold text-xs uppercase">Batal</button>
            </div>

            <form onSubmit={saveEdit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Nama Pemesan</label>
                <input type="text" required className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs font-medium" value={editModal.pemesan} onChange={e => setEditModal({ ...editModal, pemesan: e.target.value })} />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Nomor WhatsApp</label>
                <input type="text" required className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs font-medium font-mono" value={editModal.wa} onChange={e => setEditModal({ ...editModal, wa: e.target.value })} />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setEditModal({ ...editModal, isOpen: false })} className="px-4 py-2 border border-slate-300 text-slate-700 rounded-xl text-xs font-bold">Batal</button>
                <button type="submit" className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold">Simpan Perubahan</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Export */}
      {exportModal.isOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 space-y-4 shadow-xl border border-slate-200">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-slate-900">Ekspor Data Pesanan</h3>
              <button onClick={() => setExportModal({ ...exportModal, isOpen: false })} className="text-slate-400 hover:text-slate-600 font-bold text-xs uppercase">Batal</button>
            </div>

            <form onSubmit={executeExport} className="space-y-4">
              <div className="space-y-2">
                <p className="text-xs text-slate-500">Pilih rentang tanggal pesanan yang ingin diekspor. Kosongkan jika ingin mengekspor semua data.</p>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">Dari Tanggal</label>
                    <input type="date" className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs" value={exportModal.startDate} onChange={e => setExportModal({ ...exportModal, startDate: e.target.value })} />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">Sampai Tanggal</label>
                    <input type="date" className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs" value={exportModal.endDate} onChange={e => setExportModal({ ...exportModal, endDate: e.target.value })} />
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button type="button" onClick={() => setExportModal({ ...exportModal, isOpen: false })} className="px-4 py-2 border border-slate-300 text-slate-700 rounded-xl text-xs font-bold transition">Batal</button>
                <button type="submit" className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition shadow-sm">Unduh Excel</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
