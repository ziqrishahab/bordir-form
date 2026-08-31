'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

export default function Header() {
  const pathname = usePathname();

  const getLinkClass = (path: string) => {
    if (pathname === path) {
      return "flex-1 sm:flex-none px-4 py-2 font-bold rounded-lg bg-white text-indigo-700 shadow-sm transition text-center";
    }
    return "flex-1 sm:flex-none px-4 py-2 font-bold rounded-lg text-slate-600 hover:text-slate-900 transition text-center";
  };

  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-40 shadow-sm">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row justify-between items-center gap-4">
        <div>
          <h1 className="text-lg font-bold text-slate-900 tracking-tight leading-none">Bordir Harapan Abah</h1>
          <p className="text-xs text-slate-500 mt-1 font-medium">Sistem Operasional Toko</p>
        </div>
        
        <nav className="flex bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs w-full sm:w-auto">
          <Link href="/" className={getLinkClass('/')}>Form Input</Link>
          <Link href="/orders" className={getLinkClass('/orders')}>Lacak Pesanan</Link>
        </nav>
      </div>
    </header>
  );
}
