"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { logAudit } from "@/lib/audit";
import {
  ArrowLeft,
  FileText,
  Plus,
  CheckCircle2,
  XCircle,
  Clock,
  Printer,
  Loader2,
} from "lucide-react";

type Letter = {
  id: string;
  user_id: string;
  jenis_surat: string;
  keperluan: string;
  status: "pending" | "disetujui" | "ditolak";
  nomor_surat: string | null;
  created_at: string;
  profiles?: {
    nama: string;
    blok_rumah: string | null;
    alamat_rumah: string | null;
    no_kk: string | null;
  } | null;
};

const JENIS_SURAT_OPTIONS = [
  "Surat Pengantar Nikah (N1-N4)",
  "Surat Keterangan Domisili",
  "Surat Keterangan Tidak Mampu (SKTM)",
  "Surat Izin Keramaian",
  "Surat Pengantar SKCK",
  "Lainnya",
];

export default function SuratPage() {
  const router = useRouter();
  const pathname = usePathname();
  const isAdmin = pathname.startsWith("/admin");
  const supabase = createClient();

  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);
  const [myRole, setMyRole] = useState<string>("warga");
  const [letters, setLetters] = useState<Letter[]>([]);

  const [jenisSurat, setJenisSurat] = useState(JENIS_SURAT_OPTIONS[0]);
  const [keperluan, setKeperluan] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [printLetter, setPrintLetter] = useState<Letter | null>(null);

  const isKetuaRt = myRole === "ketua_rt";

  useEffect(() => {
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
        .from("letters")
        .select("*, profiles(nama, blok_rumah, alamat_rumah, no_kk)")
        .order("created_at", { ascending: false });

      if (data) setLetters(data as Letter[]);
      setLoading(false);
    }

    load();
  }, [router, supabase]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!userId || !keperluan.trim()) return;

    setSubmitting(true);
    const { data, error } = await supabase
      .from("letters")
      .insert({
        user_id: userId,
        jenis_surat: jenisSurat,
        keperluan: keperluan.trim(),
        status: "pending",
      })
      .select("*, profiles(nama, blok_rumah, alamat_rumah, no_kk)")
      .single();

    if (error) {
      alert("Gagal mengajukan surat: " + error.message);
    } else if (data) {
      setLetters([data as Letter, ...letters]);
      setKeperluan("");
    }
    setSubmitting(false);
  }

  async function handleUpdateStatus(
    letter: Letter,
    status: "disetujui" | "ditolak"
  ) {
    if (!isKetuaRt) return;
    setUpdatingId(letter.id);

    const nomorSurat =
      status === "disetujui"
        ? `${String(letters.filter((l) => l.status === "disetujui").length + 1).padStart(3, "0")}/RT/${new Date().getFullYear()}`
        : null;

    const { error } = await supabase
      .from("letters")
      .update({ status, nomor_surat: nomorSurat })
      .eq("id", letter.id);

    if (!error) {
      setLetters((prev) =>
        prev.map((l) =>
          l.id === letter.id ? { ...l, status, nomor_surat: nomorSurat } : l
        )
      );
    } else {
      alert("Gagal memproses surat: " + error.message);
    }
    setUpdatingId(null);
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
        <header className="bg-white border-b border-slate-200 sticky top-0 z-10 print:hidden">
          <div className="max-w-3xl mx-auto px-4 py-3 flex items-center gap-3">
            <Link
              href="/"
              className="p-2 -ml-2 rounded-lg hover:bg-slate-100 text-slate-600"
            >
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <div>
              <h1 className="font-bold text-slate-900">Surat Menyurat</h1>
              <p className="text-xs text-slate-500">
                {isKetuaRt
                  ? "Kelola pengajuan surat warga & persetujuan"
                  : "Ajukan surat pengantar RT secara online"}
              </p>
            </div>
          </div>
        </header>
      )}

      <main className="max-w-3xl mx-auto px-4 py-6 space-y-6 print:hidden">
        {/* Form Pengajuan */}
        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3"
        >
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <FileText className="w-4 h-4 text-blue-600" />
            Ajukan Surat Baru
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Jenis Surat
            </label>
            <select
              value={jenisSurat}
              onChange={(e) => setJenisSurat(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              {JENIS_SURAT_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Keperluan / Keterangan
            </label>
            <textarea
              required
              rows={2}
              value={keperluan}
              onChange={(e) => setKeperluan(e.target.value)}
              placeholder="Contoh: Pengantar nikah a.n. Budi Santoso dengan Siti Aminah"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-medium px-4 py-2 rounded-lg transition"
          >
            {submitting ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Plus className="w-3.5 h-3.5" />
            )}
            Kirim Pengajuan
          </button>
        </form>

        {/* Daftar Surat */}
        <section className="space-y-3">
          <h2 className="text-sm font-semibold text-slate-800">
            Daftar Pengajuan ({letters.length})
          </h2>

          {letters.map((l) => (
            <div
              key={l.id}
              className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-semibold text-slate-900 text-sm">
                    {l.jenis_surat}
                  </h3>
                  {isKetuaRt && l.profiles && (
                    <p className="text-xs text-slate-600 mt-0.5">
                      Pemohon: <span className="font-medium">{l.profiles.nama}</span>{" "}
                      ({l.profiles.blok_rumah || "-"})
                    </p>
                  )}
                </div>

                {l.status === "disetujui" && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 shrink-0">
                    <CheckCircle2 className="w-3 h-3" />
                    Disetujui
                  </span>
                )}
                {l.status === "pending" && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 shrink-0">
                    <Clock className="w-3 h-3" />
                    Menunggu
                  </span>
                )}
                {l.status === "ditolak" && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full bg-red-50 text-red-700 shrink-0">
                    <XCircle className="w-3 h-3" />
                    Ditolak
                  </span>
                )}
              </div>

              <p className="text-xs text-slate-600">{l.keperluan}</p>

              <div className="pt-1 flex items-center justify-between flex-wrap gap-2">
                <span className="text-[11px] text-slate-400">
                  {new Date(l.created_at).toLocaleDateString("id-ID", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })}
                  {l.nomor_surat && ` • No: ${l.nomor_surat}`}
                </span>

                <div className="flex items-center gap-2">
                  {l.status === "disetujui" && (
                    <button
                      type="button"
                      onClick={() => {
                        setPrintLetter(l);
                        setTimeout(() => window.print(), 150);
                      }}
                      className="inline-flex items-center gap-1 text-xs font-medium px-3 py-1.5 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 transition"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      Cetak / PDF
                    </button>
                  )}

                  {isKetuaRt && l.status === "pending" && (
                    <>
                      <button
                        type="button"
                        disabled={updatingId === l.id}
                        onClick={() => handleUpdateStatus(l, "disetujui")}
                        className="text-xs font-medium px-3 py-1.5 rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50 transition"
                      >
                        Setujui
                      </button>
                      <button
                        type="button"
                        disabled={updatingId === l.id}
                        onClick={() => handleUpdateStatus(l, "ditolak")}
                        className="text-xs font-medium px-3 py-1.5 rounded-lg bg-red-50 text-red-700 hover:bg-red-100 disabled:opacity-50 transition"
                      >
                        Tolak
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          ))}

          {letters.length === 0 && (
            <div className="text-center py-12 bg-white rounded-2xl border border-slate-200 text-sm text-slate-500">
              Belum ada pengajuan surat.
            </div>
          )}
        </section>
      </main>

      {/* Template Cetak Surat (Hanya muncul saat Print / Save as PDF) */}
      {printLetter && (
        <div className="hidden print:block text-black bg-white w-full p-12">
          <style>{`@page { size: A4 portrait; margin: 20mm; }`}</style>
          <div className="text-center border-b-2 border-black pb-3 mb-6">
            <h2 className="text-lg font-bold uppercase">
              RUKUN TETANGGA (RT) SETEMPAT
            </h2>
            <p className="text-xs">
              Surat Pengantar Resmi Warga • Portal Layanan RT
            </p>
          </div>

          <div className="text-center mb-6">
            <h3 className="text-lg font-bold underline uppercase">
              {printLetter.jenis_surat}
            </h3>
            <p className="text-base">Nomor: {printLetter.nomor_surat || "-"}</p>
          </div>

          <p className="text-base mb-5 leading-relaxed">
            Yang bertanda tangan di bawah ini Ketua RT menerangkan bahwa:
          </p>

          <table className="text-base mb-6 w-full">
            <tbody>
              <tr>
                <td className="py-1 w-36">Nama</td>
                <td>: {printLetter.profiles?.nama || "-"}</td>
              </tr>
              <tr>
                <td className="py-1">No. KK</td>
                <td>: {printLetter.profiles?.no_kk || "-"}</td>
              </tr>
              <tr>
                <td className="py-1">Blok / Alamat</td>
                <td>
                  : {printLetter.profiles?.blok_rumah || "-"}{" "}
                  {printLetter.profiles?.alamat_rumah || ""}
                </td>
              </tr>
              <tr>
                <td className="py-1">Keperluan</td>
                <td>: {printLetter.keperluan}</td>
              </tr>
            </tbody>
          </table>

          <p className="text-base mb-12 leading-relaxed">
            Demikian surat pengantar ini dibuat dengan sebenarnya untuk dapat
            dipergunakan sebagaimana mestinya.
          </p>

          <div className="flex justify-end">
            <div className="text-center text-base">
              <p>
                {new Date().toLocaleDateString("id-ID", {
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                })}
              </p>
              <p className="mb-16">Ketua RT,</p>
              <p className="font-bold underline">( ______________________ )</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
