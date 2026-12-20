"use client";

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutDashboard, UserCircle, FileSpreadsheet, LogOut, Menu, X, ChevronLeft } from 'lucide-react';

// PERUBAHAN: Tambahkan tipe data pengguna siswa agar nama dan NIS dapat disimpan dengan benar.
interface SiswaUser {
    nama?: string;
    nis?: string;
}

export default function SiswaDashboardLayout({ children }: { children: React.ReactNode }) {
    const [isSidebarOpen, setIsSidebarOpen] = useState(true);
    // PERUBAHAN: Simpan profil siswa dari API agar sidebar bisa menampilkan nama dan NIS yang sesuai.
    const [user, setUser] = useState<SiswaUser | null>(null);
    const pathname = usePathname(); // Untuk mengecek halaman mana yang sedang aktif

    // PERUBAHAN: Ambil data profil siswa secara dinamis saat layout di-render.
    useEffect(() => {
        const token = localStorage.getItem("cbt_token");
        if (!token) return;

        const fetchUserProfile = async () => {
            try {
                const response = await fetch("/api/siswa/profil", {
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                });

                if (!response.ok) return;

                const data = await response.json();
                setUser({ nama: data.nama, nis: data.nis });
            } catch (error) {
                console.error("Gagal mengambil profil siswa:", error);
            }
        };

        fetchUserProfile();
    }, []);

    const menuItems = [
        { name: 'Dashboard Ujian', icon: LayoutDashboard, href: '/dashboard/siswa' },
        { name: 'Rangkuman Nilai', icon: FileSpreadsheet, href: '/dashboard/siswa/nilai' },
    ];

    return (
        <div className="min-h-screen bg-slate-50 flex overflow-hidden">

            {/* SIDEBAR */}
            <aside
                className={`${isSidebarOpen ? 'w-72' : 'w-20'} bg-white border-r border-slate-200 transition-all duration-300 ease-in-out flex flex-col relative z-20 shrink-0`}
            >
                {/* Tombol Buka/Tutup Sidebar (Hanya di Desktop) */}
                <button
                    onClick={() => setIsSidebarOpen(!isSidebarOpen)}
                    className="hidden md:flex absolute -right-3 top-8 bg-white border border-slate-200 text-slate-500 rounded-full p-1 hover:bg-slate-50 transition-colors shadow-sm"
                >
                    <ChevronLeft size={16} className={`transition-transform duration-300 ${!isSidebarOpen && 'rotate-180'}`} />
                </button>

                {/* Header Sidebar (Info Singkat) */}
                <div className={`h-20 flex items-center border-b border-slate-100 px-4 ${!isSidebarOpen && 'justify-center px-0'}`}>
                    <Link
                        href="/dashboard/siswa/profil"
                        className={`flex items-center w-full p-2 hover:bg-slate-100 transition-colors rounded-lg cursor-pointer ${!isSidebarOpen && 'justify-center'}`}
                    >
                        <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center text-white font-bold shrink-0">
                            {/* PERUBAHAN: Avatar menampilkan inisial nama siswa yang sedang login. */}
                            {user?.nama
                                ? user.nama
                                    .split(' ')
                                    .slice(0, 2)
                                    .map((word) => word[0])
                                    .join('')
                                    .toUpperCase()
                                : 'MA'}
                        </div>
                        {isSidebarOpen && (
                            <div className="ml-3 overflow-hidden">
                                {/* PERUBAHAN: Menggunakan data nama dan NIS dari API jika tersedia. */}
                                <h2 className="text-sm font-bold text-slate-800 truncate">{user?.nama || 'Nama Siswa'}</h2>
                                <p className="text-xs text-slate-500 truncate">{user?.nis || 'NIS'}</p>
                            </div>
                        )}
                    </Link>
                </div>

                {/* Menu Navigasi */}
                <nav className="flex-1 py-6 px-4 space-y-2">
                    {menuItems.map((item) => {
                        const isActive = pathname === item.href;
                        return (
                            <Link key={item.name} href={item.href}>
                                <div className={`flex items-center gap-3 px-3 py-3 rounded-xl transition-colors ${isActive ? 'bg-blue-50 text-blue-600 font-semibold' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'} ${!isSidebarOpen && 'justify-center'}`}>
                                    <item.icon size={22} className={isActive ? 'text-blue-600' : 'text-slate-400'} />
                                    {isSidebarOpen && <span>{item.name}</span>}
                                </div>
                            </Link>
                        );
                    })}
                </nav>

                {/* Tombol Logout di Bawah */}
                <div className="p-4 border-t border-slate-100">
                    <Link href="/">
                        <button className={`flex items-center gap-3 w-full px-3 py-3 rounded-xl text-red-600 hover:bg-red-50 transition-colors font-medium ${!isSidebarOpen && 'justify-center'}`}>
                            <LogOut size={22} />
                            {isSidebarOpen && <span>Keluar Sistem</span>}
                        </button>
                    </Link>
                </div>
            </aside>

            {/* KONTEN UTAMA */}
            <div className="flex-1 flex flex-col min-w-0 overflow-hidden">

                {/* Header Mobile (Hanya muncul di HP) */}
                <header className="md:hidden h-16 bg-white border-b border-slate-200 flex items-center justify-between px-4 shrink-0">
                    <h1 className="font-bold text-slate-800">CBT System</h1>
                    <button onClick={() => setIsSidebarOpen(!isSidebarOpen)} className="p-2 bg-slate-100 rounded-lg text-slate-600">
                        {isSidebarOpen ? <X size={24} /> : <Menu size={24} />}
                    </button>
                </header>

                {/* Area Render Halaman */}
                <main className="flex-1 overflow-y-auto p-6 md:p-10">
                    {children}
                </main>
            </div>

        </div>
    );
}