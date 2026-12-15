"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import {
  ArrowLeft,
  Wallet,
  ArrowUpCircle,
  ArrowDownCircle,
  Plus,
  Trash2,
  Loader2,
} from "lucide-react";

type Transaction = {
  id: string;
  tipe: "masuk" | "keluar";
  nominal: number;
  kategori: string;
  keterangan: string | null;
  tanggal: string;
  created_at: string;
};

function formatRupiah(num: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(num);
}

export default function KasPage() {
  const router = useRouter();
  const pathname = usePathname();
  const isAdmin = pathname.startsWith("/admin");
  const supabase = createClient();

  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);
  const [myRole, setMyRole] = useState<string>("warga");
  const [transactions, setTransactions] = useState<Transaction[]>([]);

  const [tipe, setTipe] = useState<"masuk" | "keluar">("masuk");
  const [nominal, setNominal] = useState("");
  const [kategori, setKategori] = useState("Iuran Bulanan");
  const [keterangan, setKeterangan] = useState("");
  const [tanggal, setTanggal] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const canManage = myRole === "bendahara" || myRole === "ketua_rt";

  useEffect(() => {
    setTanggal(new Date().toISOString().split("T")[0]);
    async function load() {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.push("/login");
        return;
      }

      setUserId(user.id);

      const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .single();

      if (profile?.role) setMyRole(profile.role);

      const { data } = await supabase
        .from("cash_transactions")
        .select("*")
        .order("tanggal", { ascending: false })
        .order("created_at", { ascending: false });

      if (data) setTransactions(data as Transaction[]);
      setLoading(false);
    }

    load();
  }, [router, supabase]);

  const totalMasuk = transactions
    .filter((t) => t.tipe === "masuk")
    .reduce((acc, t) => acc + Number(t.nominal), 0);

  const totalKeluar = transactions
    .filter((t) => t.tipe === "keluar")
    .reduce((acc, t) => acc + Number(t.nominal), 0);

  const saldo = totalMasuk - totalKeluar;

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!userId || !nominal) return;

    setSubmitting(true);
    const { data, error } = await supabase
      .from("cash_transactions")
      .insert({
        tipe,
        nominal: Number(nominal),
        kategori,
        keterangan: keterangan.trim() || null,
        tanggal,
        created_by: userId,
      })
      .select()
      .single();

    if (error) {
      alert("Gagal mencatat transaksi: " + error.message);
    } else if (data) {
      setTransactions([data as Transaction, ...transactions]);
      setNominal("");
      setKeterangan("");
    }
    setSubmitting(false);
  }

  async function handleDelete(id: string) {
    if (!confirm("Hapus catatan transaksi ini?")) return;
    const { error } = await supabase
      .from("cash_transactions")
      .delete()
      .eq("id", id);

    if (!error) {
      setTransactions((prev) => prev.filter((t) => t.id !== id));
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-emerald-600" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 pb-12">
      {!isAdmin && (
        <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
          <div className="max-w-3xl mx-auto px-4 py-3 flex items-center gap-3">
            <Link
              href="/"
              className="p-2 -ml-2 rounded-lg hover:bg-slate-100 text-slate-600"
            >
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <div>
              <h1 className="font-bold text-slate-900">Kas & Keuangan RT</h1>
              <p className="text-xs text-slate-500">
                Laporan transparansi pemasukan dan pengeluaran kas RT
              </p>
            </div>
          </div>
        </header>
      )}

      <main className="max-w-3xl mx-auto px-4 py-6 space-y-6">
        {/* Ringkasan Saldo */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="bg-emerald-600 text-white rounded-2xl p-4">
            <div className="flex items-center gap-2 text-emerald-100 text-xs mb-1">
              <Wallet className="w-4 h-4" />
              Saldo Kas Saat Ini
            </div>
            <p className="text-xl font-bold">{formatRupiah(saldo)}</p>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-4">
            <div className="flex items-center gap-1.5 text-emerald-600 text-xs mb-1">
              <ArrowUpCircle className="w-4 h-4" />
              Total Pemasukan
            </div>
            <p className="text-lg font-bold text-slate-900">
              {formatRupiah(totalMasuk)}
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-4">
            <div className="flex items-center gap-1.5 text-red-600 text-xs mb-1">
              <ArrowDownCircle className="w-4 h-4" />
              Total Pengeluaran
            </div>
            <p className="text-lg font-bold text-slate-900">
              {formatRupiah(totalKeluar)}
            </p>
          </div>
        </div>

        {/* Form Tambah Transaksi (Khusus Bendahara / Ketua RT) */}
        {canManage && (
          <form
            onSubmit={handleAdd}
            className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3"
          >
            <p className="text-sm font-semibold text-slate-900">
              Catat Transaksi Kas
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <select
                value={tipe}
                onChange={(e) => setTipe(e.target.value as "masuk" | "keluar")}
                className="px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="masuk">Pemasukan (+)</option>
                <option value="keluar">Pengeluaran (-)</option>
              </select>

              <input
                type="number"
                required
                min={1}
                value={nominal}
                onChange={(e) => setNominal(e.target.value)}
                placeholder="Nominal (Rp)"
                className="px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />

              <input
                type="text"
                required
                value={kategori}
                onChange={(e) => setKategori(e.target.value)}
                placeholder="Kategori (contoh: Iuran Bulanan, Kebersihan)"
                className="px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />

              <input
                type="date"
                required
                value={tanggal}
                onChange={(e) => setTanggal(e.target.value)}
                className="px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <input
              type="text"
              value={keterangan}
              onChange={(e) => setKeterangan(e.target.value)}
              placeholder="Keterangan tambahan (opsional)"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-medium px-4 py-2 rounded-lg transition"
            >
              {submitting ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Plus className="w-3.5 h-3.5" />
              )}
              Simpan Transaksi
            </button>
          </form>
        )}

        {/* Riwayat Transaksi */}
        <section className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100">
          <div className="p-4 font-semibold text-sm text-slate-900">
            Riwayat Transaksi ({transactions.length})
          </div>

          {transactions.map((t) => (
            <div
              key={t.id}
              className="p-4 flex items-center justify-between gap-3"
            >
              <div className="flex items-start gap-3">
                {t.tipe === "masuk" ? (
                  <ArrowUpCircle className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                ) : (
                  <ArrowDownCircle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
                )}
                <div>
                  <p className="text-sm font-medium text-slate-900">
                    {t.kategori}
                  </p>
                  {t.keterangan && (
                    <p className="text-xs text-slate-500">{t.keterangan}</p>
                  )}
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    {new Date(t.tanggal).toLocaleDateString("id-ID", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <span
                  className={`text-sm font-semibold ${
                    t.tipe === "masuk" ? "text-emerald-600" : "text-red-600"
                  }`}
                >
                  {t.tipe === "masuk" ? "+" : "-"}
                  {formatRupiah(Number(t.nominal))}
                </span>
                {canManage && (
                  <button
                    type="button"
                    onClick={() => handleDelete(t.id)}
                    className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg hover:bg-red-50 transition"
                    title="Hapus"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ))}

          {transactions.length === 0 && (
            <div className="p-8 text-center text-sm text-slate-500">
              Belum ada catatan transaksi kas.
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
