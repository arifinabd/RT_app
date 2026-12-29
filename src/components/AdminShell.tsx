"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import {
  LayoutDashboard,
  Users,
  Wallet,
  FileText,
  Megaphone,
  MessageCircle,
  ArrowLeft,
  CheckSquare,
  Package,
  MessageSquareWarning,
  Calendar,
  Settings,
  Bell,
  Store,
  Send,
  History,
  Menu,
  X,
} from "lucide-react";

const NAV_ITEMS = [
  { label: "Dashboard", title: "Dashboard Pengurus", href: "/admin", icon: LayoutDashboard },
  { label: "Profil Warga", title: "Profil & Daftar Warga", href: "/admin/warga", icon: Users },
  { label: "Arus Kas", title: "Arus Kas & Keuangan", href: "/admin/kas", icon: Wallet },
  { label: "Ceklis Iuran", title: "Ceklis Iuran Bulanan", href: "/admin/iuran", icon: CheckSquare },
  { label: "Surat Menyurat", title: "Surat Menyurat", href: "/admin/surat", icon: FileText },
  { label: "Aset & Inventaris", title: "Aset & Inventaris RT", href: "/admin/aset", icon: Package },
  { label: "UMKM Warga", title: "UMKM & Usaha Warga", href: "/admin/umkm", icon: Store },
  { label: "Pengaduan", title: "Pengaduan & Saran", href: "/admin/pengaduan", icon: MessageSquareWarning },
  { label: "Agenda & Absensi", title: "Agenda & Absensi Rapat", href: "/admin/agenda", icon: Calendar },
  { label: "Pengumuman", title: "Pengumuman RT", href: "/admin/pengumuman", icon: Megaphone },
  { label: "Broadcast WA", title: "Pusat Broadcast WhatsApp", href: "/admin/broadcast", icon: Send },
  { label: "Chat Warga", title: "Chat Warga", href: "/admin/chat", icon: MessageCircle },
  { label: "Audit Log", title: "Log Aktivitas Petugas", href: "/admin/audit", icon: History },
  { label: "Pengaturan RT", title: "Pengaturan RT", href: "/admin/pengaturan", icon: Settings },
];

const ROLE_BADGE: Record<string, { label: string; className: string }> = {
  ketua_rt: { label: "Ketua RT", className: "bg-purple-100 text-purple-700" },
  bendahara: { label: "Bendahara", className: "bg-emerald-100 text-emerald-700" },
  sekretaris: { label: "Sekretaris", className: "bg-amber-100 text-amber-700" },
  developer: { label: "Developer", className: "bg-slate-800 text-white" },
  warga: { label: "Warga", className: "bg-slate-100 text-slate-600" },
};

export default function AdminShell({
  nama,
  role = "warga",
  children,
}: {
  nama: string;
  role?: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [pendingCounts, setPendingCounts] = useState({
    warga: 0,
    surat: 0,
    aduan: 0,
    pinjam: 0,
  });

  useEffect(() => {
    const supabase = createClient();
    async function loadNotifs() {
      const [
        { count: warga },
        { count: surat },
        { count: aduan },
        { count: pinjam },
      ] = await Promise.all([
        supabase
          .from("profiles")
          .select("*", { count: "exact", head: true })
          .eq("is_verified", false),
        supabase
          .from("letters")
          .select("*", { count: "exact", head: true })
          .eq("status", "pending"),
        supabase
          .from("complaints")
          .select("*", { count: "exact", head: true })
          .eq("status", "pending"),
        supabase
          .from("asset_loans")
          .select("*", { count: "exact", head: true })
          .eq("status", "pending"),
      ]);
      setPendingCounts({
        warga: warga || 0,
        surat: surat || 0,
        aduan: aduan || 0,
        pinjam: pinjam || 0,
      });
    }
    loadNotifs();
  }, [pathname]);

  const totalNotif =
    pendingCounts.warga +
    pendingCounts.surat +
    pendingCounts.aduan +
    pendingCounts.pinjam;

  const activeItem =
    NAV_ITEMS.find((item) => item.href === pathname) || NAV_ITEMS[0];

  return (
    <div className="min-h-screen bg-slate-50 flex print:bg-white">
      {/* Mobile Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 md:hidden print:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Dark Navy Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-slate-900 text-slate-200 flex flex-col shrink-0 transition-transform duration-200 md:static md:translate-x-0 print:hidden ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="p-5 border-b border-slate-800 flex items-center justify-between">
          <div>
            <h2 className="font-bold text-white tracking-wide text-sm">
              ADMIN RT/RW
            </h2>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Panel Pengurus Lingkungan
            </p>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="md:hidden p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
            aria-label="Tutup menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition ${
                  isActive
                    ? "bg-blue-600 text-white"
                    : "text-slate-300 hover:bg-slate-800 hover:text-white"
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-white border-b border-slate-200 px-3 sm:px-6 py-2.5 sm:py-3 flex items-center justify-between gap-2 sm:gap-4 sticky top-0 z-10 print:hidden">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="md:hidden p-1.5 -ml-1 rounded-lg text-slate-600 hover:bg-slate-100 shrink-0"
              aria-label="Buka menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <Link
              href="/"
              className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-blue-600 bg-slate-100 hover:bg-blue-50 px-2 sm:px-2.5 py-1.5 rounded-lg transition whitespace-nowrap shrink-0"
              title="Kembali ke Portal RT"
            >
              <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">Portal RT</span>
            </Link>
            <h1 className="font-bold text-slate-900 text-sm sm:text-base truncate">
              {activeItem.title}
            </h1>
          </div>

          <div className="flex items-center gap-2.5">
            {/* Notifikasi Lonceng */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen(!notifOpen)}
                className="relative p-2 rounded-full hover:bg-slate-100 text-slate-600 transition"
                aria-label="Notifikasi"
              >
                <Bell className="w-4 h-4" />
                {totalNotif > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center">
                    {totalNotif}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-64 bg-white rounded-2xl border border-slate-200 shadow-lg p-3 z-30 space-y-2">
                  <p className="text-xs font-bold text-slate-900 px-1">
                    Perlu Tindakan ({totalNotif})
                  </p>
                  <div className="space-y-1 text-xs">
                    <Link
                      href="/admin/warga"
                      onClick={() => setNotifOpen(false)}
                      className="flex justify-between px-2 py-1.5 rounded-lg hover:bg-slate-50"
                    >
                      <span>Verifikasi Warga</span>
                      <span className="font-bold text-amber-600">
                        {pendingCounts.warga}
                      </span>
                    </Link>
                    <Link
                      href="/admin/surat"
                      onClick={() => setNotifOpen(false)}
                      className="flex justify-between px-2 py-1.5 rounded-lg hover:bg-slate-50"
                    >
                      <span>Permohonan Surat</span>
                      <span className="font-bold text-blue-600">
                        {pendingCounts.surat}
                      </span>
                    </Link>
                    <Link
                      href="/admin/pengaduan"
                      onClick={() => setNotifOpen(false)}
                      className="flex justify-between px-2 py-1.5 rounded-lg hover:bg-slate-50"
                    >
                      <span>Pengaduan Baru</span>
                      <span className="font-bold text-rose-600">
                        {pendingCounts.aduan}
                      </span>
                    </Link>
                    <Link
                      href="/admin/aset"
                      onClick={() => setNotifOpen(false)}
                      className="flex justify-between px-2 py-1.5 rounded-lg hover:bg-slate-50"
                    >
                      <span>Peminjaman Aset</span>
                      <span className="font-bold text-emerald-600">
                        {pendingCounts.pinjam}
                      </span>
                    </Link>
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 bg-slate-100 px-2 sm:px-3 py-1 sm:py-1.5 rounded-full shrink-0">
              <div className="w-6 h-6 rounded-full bg-blue-600 text-white text-xs font-bold flex items-center justify-center shrink-0">
                {(nama?.[0] || "A").toUpperCase()}
              </div>
              <span className="text-xs font-semibold text-slate-700 hidden sm:inline whitespace-nowrap">
                {nama || "Pengurus"}
              </span>
              <span
                className={`text-[10px] font-semibold px-2 py-0.5 rounded-full whitespace-nowrap ${
                  (ROLE_BADGE[role] || ROLE_BADGE.warga).className
                }`}
              >
                {(ROLE_BADGE[role] || ROLE_BADGE.warga).label}
              </span>
            </div>
          </div>
        </header>

        <main className="flex-1 p-6 print:p-0">{children}</main>
      </div>
    </div>
  );
}
