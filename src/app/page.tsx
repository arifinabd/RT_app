import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import LogoutButton from "@/components/LogoutButton";
import {
  FileText,
  Megaphone,
  Wallet,
  Users,
  MessageCircle,
  UserCog,
  LayoutDashboard,
  ArrowRight,
  ShieldCheck,
  LogOut,
  Package,
  MessageSquareWarning,
  Calendar,
  ArrowDownCircle,
  Store,
} from "lucide-react";

function formatRupiah(num: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(num);
}

const ROLE_BADGE: Record<string, { label: string; className: string }> = {
  ketua_rt: { label: "Ketua RT", className: "bg-purple-100 text-purple-700" },
  bendahara: { label: "Bendahara", className: "bg-emerald-100 text-emerald-700" },
  sekretaris: { label: "Sekretaris", className: "bg-amber-100 text-amber-700" },
  warga: { label: "Warga", className: "bg-slate-100 text-slate-600" },
};

async function LandingContent() {
  await connection();
  const supabase = await createClient();

  async function handleLogout() {
    "use server";
    const supabaseServer = await createClient();
    await supabaseServer.auth.signOut();
    redirect("/login");
  }
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let profile: { nama: string; role: string } | null = null;
  if (user) {
    const { data } = await supabase
      .from("profiles")
      .select("nama, role")
      .eq("id", user.id)
      .single();
    profile = data;
  }

  const [
    { data: verifiedProfiles },
    { data: announcements },
    { data: transactions },
    { data: agendas },
    { data: assets },
  ] = await Promise.all([
    supabase
      .from("profiles")
      .select("jumlah_keluarga")
      .eq("is_verified", true)
      .neq("role", "developer")
      .or("status_keaktifan.is.null,status_keaktifan.eq.aktif"),
    supabase
      .from("announcements")
      .select("id, judul, isi, is_pinned, created_at")
      .order("is_pinned", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(3),
    supabase
      .from("cash_transactions")
      .select("id, tipe, nominal, kategori, keterangan, tanggal")
      .order("tanggal", { ascending: false })
      .order("created_at", { ascending: false }),
    supabase
      .from("agendas")
      .select("id, judul, tanggal, waktu, lokasi, status")
      .order("tanggal", { ascending: false })
      .limit(3),
    supabase
      .from("assets")
      .select("id, nama, kategori, tersedia, total_unit")
      .order("nama", { ascending: true })
      .limit(6),
  ]);

  const recentExpenses = (transactions || [])
    .filter((t) => t.tipe === "keluar")
    .slice(0, 5);

  const totalKK = (verifiedProfiles || []).length;
  const totalWarga = (verifiedProfiles || []).reduce(
    (acc, p) => acc + (Number(p.jumlah_keluarga) || 1),
    0
  );

  const totalMasuk = (transactions || [])
    .filter((t) => t.tipe === "masuk")
    .reduce((acc, t) => acc + Number(t.nominal), 0);
  const totalKeluar = (transactions || [])
    .filter((t) => t.tipe === "keluar")
    .reduce((acc, t) => acc + Number(t.nominal), 0);
  const saldoKas = totalMasuk - totalKeluar;

  const isPengurus =
    profile?.role && ["ketua_rt", "bendahara", "sekretaris", "developer"].includes(profile.role);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Navbar */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-20">
        <div className="max-w-6xl mx-auto px-3 sm:px-4 py-2.5 sm:py-3 flex items-center justify-between gap-2 sm:gap-4">
          <Link href="/" className="flex items-center gap-2 sm:gap-2.5 min-w-0">
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-blue-600 text-white font-bold flex items-center justify-center text-sm shrink-0">
              RT
            </div>
            <div className="min-w-0">
              <span className="font-bold text-slate-900 block leading-tight text-sm sm:text-base truncate">
                Portal RT Digital
              </span>
              <span className="text-[11px] text-slate-500 hidden sm:block">
                Layanan & Transparansi Warga
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <Link href="/" className="text-blue-600">
              Beranda
            </Link>
            <Link href="/pengumuman" className="hover:text-blue-600 transition">
              Pengumuman
            </Link>
            <Link href="/kas" className="hover:text-blue-600 transition">
              Keuangan
            </Link>
            <Link href="/surat" className="hover:text-blue-600 transition">
              Surat
            </Link>
            <Link href="/umkm" className="hover:text-blue-600 transition">
              UMKM
            </Link>
            <Link href="/chat" className="hover:text-blue-600 transition">
              Chat Warga
            </Link>
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {user ? (
              <>
                {isPengurus && (
                  <Link
                    href="/admin"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-white px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-lg transition whitespace-nowrap"
                  >
                    <LayoutDashboard className="w-3.5 h-3.5 shrink-0" />
                    <span>Admin</span>
                    <span className="hidden sm:inline">Panel</span>
                  </Link>
                )}
                <Link
                  href="/profil"
                  className="inline-flex items-center gap-1.5 text-xs font-medium bg-blue-50 text-blue-700 hover:bg-blue-100 px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-lg transition whitespace-nowrap"
                >
                  <UserCog className="w-3.5 h-3.5 shrink-0" />
                  <span className="hidden sm:inline">{profile?.nama?.split(" ")[0] || "Profil"}</span>
                  <span
                    className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full whitespace-nowrap ${
                      (ROLE_BADGE[profile?.role || "warga"] || ROLE_BADGE.warga)
                        .className
                    }`}
                  >
                    {(ROLE_BADGE[profile?.role || "warga"] || ROLE_BADGE.warga).label}
                  </span>
                </Link>
                <form action={handleLogout}>
                  <LogoutButton />
                </form>
              </>
            ) : (
              <Link
                href="/login"
                className="inline-flex items-center gap-1.5 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition"
              >
                Masuk / Daftar
              </Link>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-8 space-y-10">
        {/* Hero Section */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-4">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full bg-blue-50 text-blue-700">
              <ShieldCheck className="w-3.5 h-3.5" />
              Sistem Informasi Lingkungan RT
            </span>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 leading-tight">
              Bersama Warga, Membangun Lingkungan yang{" "}
              <span className="text-blue-600">Nyaman dan Harmonis</span>
            </h1>
            <p className="text-slate-600 text-sm sm:text-base leading-relaxed max-w-xl">
              Akses layanan surat menyurat, pantau transparansi kas RT, baca
              pengumuman resmi, dan berinteraksi dengan tetangga dalam satu
              portal.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href="/pengumuman"
                className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold px-5 py-2.5 rounded-xl transition"
              >
                Lihat Pengumuman
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/surat"
                className="inline-flex items-center gap-2 bg-white border border-slate-300 hover:border-blue-400 text-slate-700 text-sm font-semibold px-5 py-2.5 rounded-xl transition"
              >
                Ajukan Surat
              </Link>
            </div>
          </div>

          {/* Floating Card: Statistik & Layanan Cepat */}
          <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-5">
            <div>
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">
                Statistik Lingkungan
              </p>
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-blue-50 rounded-xl p-3.5">
                  <p className="text-xs text-blue-700">Total Warga</p>
                  <p className="text-2xl font-bold text-blue-900 mt-0.5">
                    {totalWarga} Jiwa
                  </p>
                  <p className="text-[11px] text-blue-600 mt-0.5">
                    dari {totalKK} Kepala Keluarga
                  </p>
                </div>
                <div className="bg-emerald-50 rounded-xl p-3.5">
                  <p className="text-xs text-emerald-700">Saldo Kas RT</p>
                  <p className="text-lg font-bold text-emerald-900 mt-1">
                    {formatRupiah(saldoKas)}
                  </p>
                </div>
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">
                Layanan Cepat
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                <Link
                  href="/surat"
                  className="flex items-center gap-2.5 p-3 rounded-xl border border-slate-200 hover:border-blue-400 hover:bg-blue-50/40 transition"
                >
                  <FileText className="w-4 h-4 text-blue-600 shrink-0" />
                  <span className="text-xs font-semibold text-slate-700">
                    Surat Menyurat
                  </span>
                </Link>
                <Link
                  href="/kas"
                  className="flex items-center gap-2.5 p-3 rounded-xl border border-slate-200 hover:border-emerald-400 hover:bg-emerald-50/40 transition"
                >
                  <Wallet className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span className="text-xs font-semibold text-slate-700">
                    Kas & Iuran
                  </span>
                </Link>
                <Link
                  href="/warga"
                  className="flex items-center gap-2.5 p-3 rounded-xl border border-slate-200 hover:border-purple-400 hover:bg-purple-50/40 transition"
                >
                  <Users className="w-4 h-4 text-purple-600 shrink-0" />
                  <span className="text-xs font-semibold text-slate-700">
                    Daftar Warga
                  </span>
                </Link>
                <Link
                  href="/chat"
                  className="flex items-center gap-2.5 p-3 rounded-xl border border-slate-200 hover:border-rose-400 hover:bg-rose-50/40 transition"
                >
                  <MessageCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span className="text-xs font-semibold text-slate-700">
                    Chat Warga
                  </span>
                </Link>
                <Link
                  href="/aset"
                  className="flex items-center gap-2.5 p-3 rounded-xl border border-slate-200 hover:border-amber-400 hover:bg-amber-50/40 transition"
                >
                  <Package className="w-4 h-4 text-amber-600 shrink-0" />
                  <span className="text-xs font-semibold text-slate-700">
                    Peminjaman Aset
                  </span>
                </Link>
                <Link
                  href="/pengaduan"
                  className="flex items-center gap-2.5 p-3 rounded-xl border border-slate-200 hover:border-rose-400 hover:bg-rose-50/40 transition"
                >
                  <MessageSquareWarning className="w-4 h-4 text-rose-600 shrink-0" />
                  <span className="text-xs font-semibold text-slate-700">
                    Pengaduan & Saran
                  </span>
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Middle Row: Pengumuman & CTA */}
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Megaphone className="w-5 h-5 text-amber-500" />
                <h2 className="font-bold text-slate-900">Pengumuman Terbaru</h2>
              </div>
              <Link
                href="/pengumuman"
                className="text-xs font-semibold text-blue-600 hover:underline"
              >
                Lihat Semua
              </Link>
            </div>

            {announcements && announcements.length > 0 ? (
              <div className="divide-y divide-slate-100">
                {announcements.map((a) => (
                  <div key={a.id} className="py-3 first:pt-0 last:pb-0">
                    <h3 className="text-sm font-semibold text-slate-900">
                      {a.judul}
                    </h3>
                    <p className="text-xs text-slate-600 mt-1 line-clamp-2">
                      {a.isi}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500 py-4">
                Belum ada pengumuman terbaru.
              </p>
            )}
          </div>

          <div className="bg-slate-900 text-white rounded-2xl p-6 flex flex-col justify-between space-y-4">
            <div className="space-y-2">
              <h2 className="text-lg font-bold">Ayo Berpartisipasi!</h2>
              <p className="text-xs text-slate-300 leading-relaxed">
                Sampaikan aspirasi, diskusi, atau informasi penting langsung
                melalui ruang obrolan warga secara real-time.
              </p>
            </div>
            <Link
              href="/chat"
              className="inline-flex items-center justify-center gap-2 bg-white text-slate-900 hover:bg-slate-100 text-xs font-bold px-4 py-2.5 rounded-xl transition"
            >
              <MessageCircle className="w-4 h-4" />
              Buka Chat Warga
            </Link>
          </div>
        </section>

        {/* Bottom Row: Jadwal Kegiatan, Transparansi Pengeluaran, & Inventaris Aset */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-slate-900 text-lg">
              Transparansi Kegiatan, Keuangan & Aset RT
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Jadwal Kegiatan */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
              <div className="flex items-center gap-2">
                <Calendar className="w-5 h-5 text-blue-600" />
                <h3 className="font-bold text-slate-900 text-sm">
                  Jadwal Kegiatan RT
                </h3>
              </div>

              {agendas && agendas.length > 0 ? (
                <div className="divide-y divide-slate-100">
                  {agendas.map((ag) => (
                    <div key={ag.id} className="py-2.5 first:pt-0 last:pb-0">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-semibold text-slate-900">
                          {ag.judul}
                        </p>
                        <span
                          className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                            ag.status === "selesai"
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-amber-50 text-amber-700"
                          }`}
                        >
                          {ag.status === "selesai" ? "Selesai" : "Terjadwal"}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {new Date(ag.tanggal).toLocaleDateString("id-ID", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}{" "}
                        • {ag.waktu} • {ag.lokasi}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-500 py-3">
                  Belum ada jadwal kegiatan.
                </p>
              )}
            </div>

            {/* Transparansi Pengeluaran Terakhir */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <ArrowDownCircle className="w-5 h-5 text-rose-500" />
                  <h3 className="font-bold text-slate-900 text-sm">
                    Pengeluaran Terakhir
                  </h3>
                </div>
                <Link
                  href="/kas"
                  className="text-xs font-semibold text-blue-600 hover:underline"
                >
                  Detail Kas
                </Link>
              </div>

              {recentExpenses.length > 0 ? (
                <div className="divide-y divide-slate-100">
                  {recentExpenses.map((t) => (
                    <div
                      key={t.id}
                      className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-900 truncate">
                          {t.kategori}
                        </p>
                        <p className="text-[11px] text-slate-500 truncate">
                          {t.keterangan || t.tanggal}
                        </p>
                      </div>
                      <span className="text-xs font-bold text-rose-600 shrink-0">
                        -{formatRupiah(Number(t.nominal))}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-500 py-3">
                  Belum ada catatan pengeluaran.
                </p>
              )}
            </div>

            {/* Inventaris Aset RT */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Package className="w-5 h-5 text-emerald-600" />
                  <h3 className="font-bold text-slate-900 text-sm">
                    Inventaris Aset RT
                  </h3>
                </div>
                <Link
                  href="/aset"
                  className="text-xs font-semibold text-blue-600 hover:underline"
                >
                  Pinjam Aset
                </Link>
              </div>

              {assets && assets.length > 0 ? (
                <div className="divide-y divide-slate-100">
                  {assets.map((as) => (
                    <div
                      key={as.id}
                      className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-900 truncate">
                          {as.nama}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {as.kategori}
                        </p>
                      </div>
                      <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full shrink-0">
                        {as.tersedia}/{as.total_unit} unit
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-500 py-3">
                  Belum ada data aset RT.
                </p>
              )}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

export default function LandingPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 flex items-center justify-center text-sm text-slate-500">
          Memuat Portal RT Digital...
        </div>
      }
    >
      <LandingContent />
    </Suspense>
  );
}
