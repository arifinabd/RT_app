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
} from "lucide-react";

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
    { count: totalWarga },
    { count: pendingWarga },
    { count: pendingSurat },
  ] = await Promise.all([
    supabase.from("cash_transactions").select("tipe, nominal"),
    supabase.from("profiles").select("*", { count: "exact", head: true }),
    supabase
      .from("profiles")
      .select("*", { count: "exact", head: true })
      .eq("is_verified", false),
    supabase
      .from("letters")
      .select("*", { count: "exact", head: true })
      .eq("status", "pending"),
  ]);

  const totalMasuk = (transactions || [])
    .filter((t) => t.tipe === "masuk")
    .reduce((acc, t) => acc + Number(t.nominal), 0);
  const totalKeluar = (transactions || [])
    .filter((t) => t.tipe === "keluar")
    .reduce((acc, t) => acc + Number(t.nominal), 0);
  const saldo = totalMasuk - totalKeluar;

  return (
    <div className="space-y-6">
      {/* 4 Kartu KPI */}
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
              {totalWarga ?? 0} Akun
            </p>
          </div>
        </div>
      </div>

      {/* Ringkasan Tugas Pending */}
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
                {pendingWarga ?? 0} warga menunggu verifikasi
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
                {pendingSurat ?? 0} surat menunggu persetujuan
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
