import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  ArrowUpCircle,
  ArrowDownCircle,
  Wallet,
  Users,
  FileText,
  Clock,
  Package,
  MessageSquareWarning,
  BarChart3,
  PieChart,
} from "lucide-react";
import DownloadDemografiButton from "@/components/DownloadDemografiButton";

function formatRupiah(num: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(num);
}

async function AdminDashboardContent() {
  await connection();
  const supabase = await createClient();

  const [
    { data: transactions },
    { data: profiles },
    { data: letters },
    { data: familyMembers },
    { data: assetLoans },
    { data: complaints },
  ] = await Promise.all([
    supabase.from("cash_transactions").select("tipe, nominal"),
    supabase
      .from("profiles")
      .select("is_verified, status_hunian, agama, status_perkawinan")
      .neq("role", "developer")
      .or("status_keaktifan.is.null,status_keaktifan.eq.aktif"),
    supabase.from("letters").select("status"),
    supabase
      .from("family_members")
      .select("umur, jenis_kelamin, agama, status_perkawinan")
      .or("status_keaktifan.is.null,status_keaktifan.eq.aktif"),
    supabase.from("asset_loans").select("status"),
    supabase.from("complaints").select("status"),
  ]);

  const totalMasuk = (transactions || [])
    .filter((t) => t.tipe === "masuk")
    .reduce((acc, t) => acc + Number(t.nominal), 0);
  const totalKeluar = (transactions || [])
    .filter((t) => t.tipe === "keluar")
    .reduce((acc, t) => acc + Number(t.nominal), 0);
  const saldo = totalMasuk - totalKeluar;

  const totalWarga = (profiles || []).length;
  const pendingWarga = (profiles || []).filter((p) => !p.is_verified).length;
  const verifiedWarga = totalWarga - pendingWarga;

  const totalSurat = (letters || []).length;
  const suratSelesai = (letters || []).filter(
    (l) => l.status === "disetujui"
  ).length;
  const suratPending = (letters || []).filter(
    (l) => l.status === "pending"
  ).length;

  const totalPinjam = (assetLoans || []).length;
  const pinjamAktif = (assetLoans || []).filter(
    (l) => l.status === "dipinjam"
  ).length;

  const totalPengaduan = (complaints || []).length;
  const pengaduanAktif = (complaints || []).filter(
    (c) => c.status !== "selesai"
  ).length;

  // Klasifikasi Usia dari family_members
  const ageGroups = [
    { label: "Bayi (<1)", count: 0, color: "bg-sky-400" },
    { label: "Balita (1-5)", count: 0, color: "bg-teal-400" },
    { label: "Anak (6-11)", count: 0, color: "bg-emerald-500" },
    { label: "Remaja (12-18)", count: 0, color: "bg-amber-400" },
    { label: "Dewasa (19-59)", count: 0, color: "bg-blue-600" },
    { label: "Lansia (60+)", count: 0, color: "bg-purple-500" },
  ];

  let lakiCount = 0;
  let perempuanCount = 0;

  (familyMembers || []).forEach((m) => {
    const u = Number(m.umur);
    if (u < 1) ageGroups[0].count++;
    else if (u <= 5) ageGroups[1].count++;
    else if (u <= 11) ageGroups[2].count++;
    else if (u <= 18) ageGroups[3].count++;
    else if (u <= 59) ageGroups[4].count++;
    else ageGroups[5].count++;

    if (m.jenis_kelamin === "Laki-laki") lakiCount++;
    else if (m.jenis_kelamin === "Perempuan") perempuanCount++;
  });

  const maxAgeCount = Math.max(1, ...ageGroups.map((g) => g.count));
  const totalGender = lakiCount + perempuanCount;
  const lakiPct = totalGender > 0 ? Math.round((lakiCount / totalGender) * 100) : 0;
  const perempuanPct = totalGender > 0 ? 100 - lakiPct : 0;

  // Sebaran Agama & Status Perkawinan (gabungan Kepala Keluarga + Anggota Keluarga aktif)
  const allCitizens = [...(profiles || []), ...(familyMembers || [])];
  const totalCitizens = Math.max(1, allCitizens.length);

  const agamaMap: Record<string, number> = {};
  const kawinMap: Record<string, number> = {};

  allCitizens.forEach((c) => {
    const ag = c.agama || "Islam";
    agamaMap[ag] = (agamaMap[ag] || 0) + 1;
    const kw = c.status_perkawinan || "Belum Kawin";
    kawinMap[kw] = (kawinMap[kw] || 0) + 1;
  });

  const agamaStats = Object.entries(agamaMap)
    .sort((a, b) => b[1] - a[1])
    .map(([label, count]) => ({
      label,
      count,
      pct: Math.round((count / totalCitizens) * 100),
    }));

  const kawinStats = Object.entries(kawinMap)
    .sort((a, b) => b[1] - a[1])
    .map(([label, count]) => ({
      label,
      count,
      pct: Math.round((count / totalCitizens) * 100),
    }));

  const demografiCsvRows = [
    ...ageGroups.map((g) => ({
      kategori: "Rentang Usia",
      label: g.label,
      jumlah: g.count,
      persentase:
        (familyMembers || []).length > 0
          ? Math.round((g.count / (familyMembers || []).length) * 100)
          : 0,
    })),
    { kategori: "Jenis Kelamin", label: "Laki-laki", jumlah: lakiCount, persentase: lakiPct },
    { kategori: "Jenis Kelamin", label: "Perempuan", jumlah: perempuanCount, persentase: perempuanPct },
    ...agamaStats.map((a) => ({
      kategori: "Agama",
      label: a.label,
      jumlah: a.count,
      persentase: a.pct,
    })),
    ...kawinStats.map((k) => ({
      kategori: "Status Perkawinan",
      label: k.label,
      jumlah: k.count,
      persentase: k.pct,
    })),
  ];

  return (
    <div className="space-y-6">
      {/* Row 1: 4 Kartu KPI */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center gap-3.5">
          <div className="p-3 rounded-xl bg-emerald-50 text-emerald-600">
            <ArrowUpCircle className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs text-slate-500">Pemasukan Kas</p>
            <p className="text-lg font-bold text-slate-900">
              {formatRupiah(totalMasuk)}
            </p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center gap-3.5">
          <div className="p-3 rounded-xl bg-rose-50 text-rose-600">
            <ArrowDownCircle className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs text-slate-500">Kas Keluar</p>
            <p className="text-lg font-bold text-slate-900">
              {formatRupiah(totalKeluar)}
            </p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center gap-3.5">
          <div className="p-3 rounded-xl bg-blue-50 text-blue-600">
            <Wallet className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs text-slate-500">Sisa Saldo Kas</p>
            <p className="text-lg font-bold text-slate-900">
              {formatRupiah(saldo)}
            </p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center gap-3.5">
          <div className="p-3 rounded-xl bg-cyan-50 text-cyan-600">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs text-slate-500">Warga Terdaftar</p>
            <p className="text-lg font-bold text-slate-900">
              {totalWarga} Akun
            </p>
          </div>
        </div>
      </div>

      {/* Row 2: 3 Kartu Status Layanan */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Link
          href="/admin/surat"
          className="bg-white rounded-2xl border border-slate-200 p-4 hover:border-blue-400 transition space-y-2"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-600">
              Permohonan Surat
            </span>
            <FileText className="w-4 h-4 text-blue-600" />
          </div>
          <p className="text-2xl font-bold text-slate-900">{totalSurat}</p>
          <div className="flex items-center gap-3 text-[11px]">
            <span className="text-emerald-600 font-medium">
              {suratSelesai} Selesai
            </span>
            <span className="text-amber-600 font-medium">
              {suratPending} Pending
            </span>
          </div>
        </Link>

        <Link
          href="/admin/aset"
          className="bg-white rounded-2xl border border-slate-200 p-4 hover:border-amber-400 transition space-y-2"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-600">
              Peminjaman Aset
            </span>
            <Package className="w-4 h-4 text-amber-500" />
          </div>
          <p className="text-2xl font-bold text-slate-900">{totalPinjam}</p>
          <p className="text-[11px] text-amber-600 font-medium">
            {pinjamAktif} sedang dipinjam
          </p>
        </Link>

        <Link
          href="/admin/pengaduan"
          className="bg-white rounded-2xl border border-slate-200 p-4 hover:border-rose-400 transition space-y-2"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-600">
              Pengaduan & Saran
            </span>
            <MessageSquareWarning className="w-4 h-4 text-rose-500" />
          </div>
          <p className="text-2xl font-bold text-slate-900">{totalPengaduan}</p>
          <p className="text-[11px] text-rose-600 font-medium">
            {pengaduanAktif} perlu ditindaklanjuti
          </p>
        </Link>
      </div>

      {/* Row 3: Grafik Statistik */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Grafik Rentang Usia */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-blue-600" />
              <h2 className="font-semibold text-sm text-slate-900">
                Rentang Usia Anggota Keluarga
              </h2>
            </div>
            <span className="text-xs text-slate-400">
              Total {(familyMembers || []).length} jiwa
            </span>
          </div>

          <div className="grid grid-cols-6 gap-2 items-end h-36 pt-4">
            {ageGroups.map((g) => {
              const heightPct = Math.round((g.count / maxAgeCount) * 100);
              return (
                <div
                  key={g.label}
                  className="flex flex-col items-center gap-1.5 h-full justify-end"
                >
                  <span className="text-[11px] font-bold text-slate-700">
                    {g.count}
                  </span>
                  <div className="w-full max-w-[36px] bg-slate-100 rounded-t-lg h-24 flex items-end overflow-hidden">
                    <div
                      className={`w-full rounded-t-lg transition-all ${g.color}`}
                      style={{ height: `${Math.max(heightPct, g.count > 0 ? 12 : 0)}%` }}
                    />
                  </div>
                  <span className="text-[10px] text-slate-500 text-center leading-tight">
                    {g.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Proporsi Jenis Kelamin & Verifikasi */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-5">
          <div className="flex items-center gap-2">
            <PieChart className="w-4 h-4 text-rose-500" />
            <h2 className="font-semibold text-sm text-slate-900">
              Proporsi Jenis Kelamin
            </h2>
          </div>

          <div className="space-y-3">
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-slate-600">Laki-laki</span>
                <span className="font-semibold text-slate-900">
                  {lakiCount} ({lakiPct}%)
                </span>
              </div>
              <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-blue-600 rounded-full"
                  style={{ width: `${lakiPct}%` }}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-slate-600">Perempuan</span>
                <span className="font-semibold text-slate-900">
                  {perempuanCount} ({perempuanPct}%)
                </span>
              </div>
              <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-rose-500 rounded-full"
                  style={{ width: `${perempuanPct}%` }}
                />
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 space-y-2">
            <p className="text-xs font-semibold text-slate-700">
              Status Verifikasi Akun
            </p>
            <div className="flex items-center justify-between text-xs">
              <span className="text-emerald-600 font-medium">
                {verifiedWarga} Terverifikasi
              </span>
              <span className="text-amber-600 font-medium">
                {pendingWarga} Menunggu
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Row 3.5: Demografi Agama & Status Perkawinan + Unduh CSV */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h2 className="font-semibold text-sm text-slate-900">
            Demografi Agama & Status Perkawinan ({allCitizens.length} Jiwa)
          </h2>
          <DownloadDemografiButton rows={demografiCsvRows} />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2.5">
            <p className="text-xs font-semibold text-slate-600">Sebaran Agama</p>
            {agamaStats.map((a) => (
              <div key={a.label}>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-600">{a.label}</span>
                  <span className="font-semibold text-slate-900">
                    {a.count} ({a.pct}%)
                  </span>
                </div>
                <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-indigo-500 rounded-full"
                    style={{ width: `${a.pct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="space-y-2.5">
            <p className="text-xs font-semibold text-slate-600">
              Status Perkawinan
            </p>
            {kawinStats.map((k) => (
              <div key={k.label}>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-600">{k.label}</span>
                  <span className="font-semibold text-slate-900">
                    {k.count} ({k.pct}%)
                  </span>
                </div>
                <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-teal-500 rounded-full"
                    style={{ width: `${k.pct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Row 4: Ringkasan Tugas Pending */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Link
          href="/admin/warga"
          className="bg-white rounded-2xl border border-slate-200 p-5 hover:border-blue-400 transition flex items-center justify-between"
        >
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-amber-50 text-amber-600">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <p className="font-semibold text-slate-900 text-sm">
                Verifikasi Warga Baru
              </p>
              <p className="text-xs text-slate-500">
                {pendingWarga} warga menunggu verifikasi
              </p>
            </div>
          </div>
          <span className="text-xs font-semibold text-blue-600">Kelola →</span>
        </Link>

        <Link
          href="/admin/surat"
          className="bg-white rounded-2xl border border-slate-200 p-5 hover:border-blue-400 transition flex items-center justify-between"
        >
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-blue-50 text-blue-600">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <p className="font-semibold text-slate-900 text-sm">
                Permohonan Surat Pending
              </p>
              <p className="text-xs text-slate-500">
                {suratPending} surat menunggu persetujuan
              </p>
            </div>
          </div>
          <span className="text-xs font-semibold text-blue-600">Proses →</span>
        </Link>
      </div>
    </div>
  );
}

export default function AdminDashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <div className="h-24 rounded-2xl bg-slate-200/70 animate-pulse" />
          <div className="h-24 rounded-2xl bg-slate-200/70 animate-pulse" />
        </div>
      }
    >
      <AdminDashboardContent />
    </Suspense>
  );
}
