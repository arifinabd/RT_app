"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import {
  ArrowLeft,
  MessageSquareWarning,
  Send,
  CheckCircle2,
  Clock,
  Loader2,
} from "lucide-react";

type Complaint = {
  id: string;
  tiket: string;
  kategori: string;
  lokasi: string | null;
  isi: string;
  is_anonim: boolean;
  status: "pending" | "diproses" | "selesai";
  created_at: string;
  profiles?: { nama: string } | null;
};

export default function PengaduanPage() {
  const supabase = createClient();
  const pathname = usePathname();
  const isAdmin = pathname.startsWith("/admin");
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);
  const [myRole, setMyRole] = useState("warga");
  const [list, setList] = useState<Complaint[]>([]);

  const [kategori, setKategori] = useState("Kebersihan");
  const [lokasi, setLokasi] = useState("");
  const [isi, setIsi] = useState("");
  const [isAnonim, setIsAnonim] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [lastTiket, setLastTiket] = useState<string | null>(null);

  const canManage =
    isAdmin && (myRole === "ketua_rt" || myRole === "sekretaris");

  useEffect(() => {
    async function load() {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user) {
        setUserId(user.id);
        const { data: profile } = await supabase
          .from("profiles")
          .select("role")
          .eq("id", user.id)
          .single();
        if (profile?.role) setMyRole(profile.role);
      }

      const { data } = await supabase
        .from("complaints")
        .select("*, profiles(nama)")
        .order("created_at", { ascending: false });

      if (data) setList(data as Complaint[]);
      setLoading(false);
    }

    load();
  }, [supabase]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!isi.trim()) return;

    setSubmitting(true);
    const tiket = `ADU-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;

    const { data, error } = await supabase
      .from("complaints")
      .insert({
        user_id: isAnonim ? null : userId,
        tiket,
        kategori,
        lokasi: lokasi.trim() || null,
        isi: isi.trim(),
        is_anonim: isAnonim,
        status: "pending",
      })
      .select("*, profiles(nama)")
      .single();

    if (error) {
      alert("Gagal mengirim pengaduan: " + error.message);
    } else if (data) {
      setList([data as Complaint, ...list]);
      setLastTiket(tiket);
      setLokasi("");
      setIsi("");
    }
    setSubmitting(false);
  }

  async function updateStatus(id: string, status: "diproses" | "selesai") {
    const { error } = await supabase
      .from("complaints")
      .update({ status })
      .eq("id", id);

    if (!error) {
      setList((prev) =>
        prev.map((c) => (c.id === id ? { ...c, status } : c))
      );
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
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
              <h1 className="font-bold text-slate-900">Pengaduan & Saran</h1>
              <p className="text-xs text-slate-500">
                Sampaikan keluhan atau masukan lingkungan (bisa anonim)
              </p>
            </div>
          </div>
        </header>
      )}

      <main className="max-w-3xl mx-auto px-4 py-6 space-y-6">
        {lastTiket && (
          <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-900">
            Pengaduan terkirim! Nomor Tiket Anda:{" "}
            <span className="font-mono font-bold">{lastTiket}</span>
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3"
        >
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <MessageSquareWarning className="w-4 h-4 text-rose-500" />
            Buat Pengaduan / Saran
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <select
              value={kategori}
              onChange={(e) => setKategori(e.target.value)}
              className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
            >
              <option value="Kebersihan">Kebersihan</option>
              <option value="Keamanan">Keamanan</option>
              <option value="Fasilitas">Fasilitas Umum</option>
              <option value="Lainnya">Lainnya</option>
            </select>

            <input
              type="text"
              value={lokasi}
              onChange={(e) => setLokasi(e.target.value)}
              placeholder="Lokasi (contoh: Depan Blok B3)"
              className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
          </div>

          <textarea
            required
            rows={3}
            value={isi}
            onChange={(e) => setIsi(e.target.value)}
            placeholder="Jelaskan pengaduan atau saran Anda..."
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
          />

          <div className="flex items-center justify-between flex-wrap gap-3">
            <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={isAnonim}
                onChange={(e) => setIsAnonim(e.target.checked)}
                className="rounded border-slate-300 text-blue-600"
              />
              Kirim sebagai Anonim (sembunyikan nama saya)
            </label>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-medium px-4 py-2 rounded-lg transition"
            >
              {submitting ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Send className="w-3.5 h-3.5" />
              )}
              Kirim Aduan
            </button>
          </div>
        </form>

        <section className="space-y-3">
          <h2 className="text-sm font-semibold text-slate-800">
            Daftar Pengaduan ({list.length})
          </h2>

          {list.map((c) => (
            <div
              key={c.id}
              className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2"
            >
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                    {c.tiket}
                  </span>
                  <span className="text-xs font-semibold text-slate-900">
                    {c.kategori}
                  </span>
                  {c.lokasi && (
                    <span className="text-xs text-slate-500">• {c.lokasi}</span>
                  )}
                </div>

                {c.status === "selesai" ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700">
                    <CheckCircle2 className="w-3 h-3" /> Selesai
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full bg-amber-50 text-amber-700">
                    <Clock className="w-3 h-3" />{" "}
                    {c.status === "diproses" ? "Diproses" : "Pending"}
                  </span>
                )}
              </div>

              <p className="text-sm text-slate-700">{c.isi}</p>

              <div className="flex items-center justify-between pt-1">
                <span className="text-[11px] text-slate-400">
                  Oleh: {c.is_anonim ? "Anonim" : c.profiles?.nama || "Warga"} •{" "}
                  {new Date(c.created_at).toLocaleDateString("id-ID")}
                </span>

                {canManage && c.status !== "selesai" && (
                  <div className="flex items-center gap-2">
                    {c.status === "pending" && (
                      <button
                        type="button"
                        onClick={() => updateStatus(c.id, "diproses")}
                        className="text-xs font-medium px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100"
                      >
                        Proses
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => updateStatus(c.id, "selesai")}
                      className="text-xs font-medium px-2.5 py-1 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700"
                    >
                      Selesai
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </section>
      </main>
    </div>
  );
}
