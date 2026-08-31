import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import Header from "./Header";

const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Sistem Bordir Harapan Abah",
  description: "Sistem Operasional Toko",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body className={`${jakarta.className} bg-slate-50 text-slate-800 min-h-screen flex flex-col justify-between selection:bg-indigo-100 selection:text-indigo-900`}>
        <Header />
        <main className="max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 flex-grow space-y-6">
          {children}
        </main>
        <footer className="bg-white border-t border-slate-200 py-4 text-center text-xs text-slate-400">
          <div className="max-w-6xl mx-auto px-4 flex justify-between items-center">
            <p>2026 Toko Seragam Harapan Abah</p>
            <a href="/admin" className="hover:text-slate-600 transition">Portal Staf</a>
          </div>
        </footer>
      </body>
    </html>
  );
}
