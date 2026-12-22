"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { CheckSquare, Square, Loader2 } from "lucide-react";

type Warga = {
  id: string;
  nama: string;
  blok_rumah: string | null;
};

type DuesPayment = {
  id: string;
  profile_id: string;
  tahun: number;
  bulan: number;
  nominal: number;
};

const BULAN_LIST = [
  "Jan", "Feb", "Mar", "Apr", "Mei", "Jun",
  "Jul", "Agu", "Sep", "Okt", "Nov", "Des",
];

export default function IuranPage() {
  const supabase = createClient();
  const [loading, setLoading] = useState(true);
  const [tahun, setTahun] = useState(new Date().getFullYear());
  const [nominalIuran, setNominalIuran] = useState(50000);
  const [wargaList, setWargaList] = useState<Warga[]>([]);
  const [payments, setPayments] = useState<DuesPayment[]>([]);
  const [togglingKey, setTogglingKey] = useState<string | null>(null);
  const [togglingMonth, setTogglingMonth] = useState<number | null>(null);
  const [userId, setUserId] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) setUserId(user.id);

      const [{ data: warga }, { data: dues }] = await Promise.all([
        supabase
          .from("profiles")
          .select("id, nama, blok_rumah")
          .eq("is_verified", true)
          .neq("role", "developer")
          .or("status_keaktifan.is.null,status_keaktifan.eq.aktif")
          .order("nama", { ascending: true }),
        supabase.from("dues_payments").select("*").eq("tahun", tahun),
      ]);

      if (warga) setWargaList(warga);
      if (dues) setPayments(dues as DuesPayment[]);
      setLoading(false);
    }

    load();
  }, [tahun, supabase]);

  async function togglePayment(warga: Warga, bulan: number) {
    const key = `${warga.id}-${bulan}`;
    setTogglingKey(key);

    const existing = payments.find(
      (p) => p.profile_id === warga.id && p.bulan === bulan
    );

    if (existing) {
      const { error } = await supabase
        .from("dues_payments")
        .delete()
        .eq("id", existing.id);

      if (!error) {
        setPayments((prev) => prev.filter((p) => p.id !== existing.id));
      }
    } else {
      const { data, error } = await supabase
        .from("dues_payments")
        .insert({
          profile_id: warga.id,
          tahun,
          bulan,
          nominal: nominalIuran,
        })
        .select()
        .single();

      if (!error && data) {
        setPayments((prev) => [...prev, data as DuesPayment]);

        // Otomatis catat ke Arus Kas
        await supabase.from("cash_transactions").insert({
          tipe: "masuk",
          nominal: nominalIuran,
          kategori: "Iuran Bulanan",
          keterangan: `Iuran ${BULAN_LIST[bulan - 1]} ${tahun} - ${warga.nama} (${warga.blok_rumah || "-"})`,
          tanggal: new Date().toISOString().split("T")[0],
          created_by: userId,
        });
      } else if (error) {
        alert("Gagal menyimpan iuran: " + error.message);
      }
    }

    setTogglingKey(null);
  }

  async function toggleAllMonth(bulan: number) {
    if (wargaList.length === 0) return;
    setTogglingMonth(bulan);

    const monthPayments = payments.filter((p) => p.bulan === bulan);
    const allPaid = wargaList.every((w) =>
      monthPayments.some((p) => p.profile_id === w.id)
    );

    if (allPaid) {
      const ids = monthPayments.map((p) => p.id);
      const { error } = await supabase
        .from("dues_payments")
        .delete()
        .in("id", ids);

      if (!error) {
        setPayments((prev) => prev.filter((p) => p.bulan !== bulan));
      } else {
        alert("Gagal membatalkan iuran: " + error.message);
      }
    } else {
      const unpaidWarga = wargaList.filter(
        (w) => !monthPayments.some((p) => p.profile_id === w.id)
      );

      if (unpaidWarga.length > 0) {
        const { data, error } = await supabase
          .from("dues_payments")
          .insert(
            unpaidWarga.map((w) => ({
              profile_id: w.id,
              tahun,
              bulan,
              nominal: nominalIuran,
            }))
          )
          .select();

        if (!error && data) {
          setPayments((prev) => [...prev, ...(data as DuesPayment[])]);

          const today = new Date().toISOString().split("T")[0];
          await supabase.from("cash_transactions").insert(
            unpaidWarga.map((w) => ({
              tipe: "masuk",
              nominal: nominalIuran,
              kategori: "Iuran Bulanan",
              keterangan: `Iuran ${BULAN_LIST[bulan - 1]} ${tahun} - ${w.nama} (${w.blok_rumah || "-"})`,
              tanggal: today,
              created_by: userId,
            }))
          );
        } else if (error) {
          alert("Gagal menyimpan iuran massal: " + error.message);
        }
      }
    }

    setTogglingMonth(null);
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-bold text-slate-900 text-sm">
            Ceklis Iuran Bulanan Warga
          </h2>
          <p className="text-xs text-slate-500">
            Mencentang bulan otomatis mencatat pemasukan ke Arus Kas
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 text-xs">
            <span className="text-slate-500">Nominal/bln:</span>
            <input
              type="number"
              value={nominalIuran}
              onChange={(e) => setNominalIuran(Number(e.target.value) || 0)}
              className="w-24 px-2 py-1 border border-slate-300 rounded-lg text-xs font-semibold"
            />
          </div>
          <select
            value={tahun}
            onChange={(e) => setTahun(Number(e.target.value))}
            className="px-3 py-1.5 border border-slate-300 rounded-lg text-xs font-semibold"
          >
            {[tahun - 1, tahun, tahun + 1].map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
        <table className="w-full text-xs text-left">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
            <tr>
              <th className="py-3 px-4 font-semibold min-w-[160px]">
                Nama Warga
              </th>
              {BULAN_LIST.map((b, idx) => {
                const bulan = idx + 1;
                const allPaid =
                  wargaList.length > 0 &&
                  wargaList.every((w) =>
                    payments.some(
                      (p) => p.profile_id === w.id && p.bulan === bulan
                    )
                  );
                const isBusy = togglingMonth === bulan;

                return (
                  <th key={b} className="py-2.5 px-2 text-center font-semibold">
                    <div className="flex flex-col items-center gap-1">
                      <span>{b}</span>
                      <button
                        type="button"
                        disabled={isBusy || wargaList.length === 0}
                        onClick={() => toggleAllMonth(bulan)}
                        title={
                          allPaid
                            ? `Batalkan semua warga bulan ${b}`
                            : `Ceklis semua warga bulan ${b}`
                        }
                        className="inline-flex items-center justify-center p-0.5 rounded hover:bg-slate-200/70 disabled:opacity-50 transition"
                      >
                        {isBusy ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-600" />
                        ) : allPaid ? (
                          <CheckSquare className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <Square className="w-3.5 h-3.5 text-slate-400" />
                        )}
                      </button>
                    </div>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {wargaList.map((w) => (
              <tr key={w.id} className="hover:bg-slate-50/60">
                <td className="py-3 px-4">
                  <p className="font-medium text-slate-900">{w.nama}</p>
                  <p className="text-[11px] text-slate-400">
                    {w.blok_rumah || "-"}
                  </p>
                </td>
                {BULAN_LIST.map((_, idx) => {
                  const bulan = idx + 1;
                  const key = `${w.id}-${bulan}`;
                  const isPaid = payments.some(
                    (p) => p.profile_id === w.id && p.bulan === bulan
                  );
                  return (
                    <td key={bulan} className="py-3 px-2 text-center">
                      <button
                        type="button"
                        disabled={togglingKey === key}
                        onClick={() => togglePayment(w, bulan)}
                        className="p-1 rounded hover:bg-slate-100 transition disabled:opacity-40"
                      >
                        {isPaid ? (
                          <CheckSquare className="w-4 h-4 text-emerald-600" />
                        ) : (
                          <Square className="w-4 h-4 text-slate-300" />
                        )}
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
