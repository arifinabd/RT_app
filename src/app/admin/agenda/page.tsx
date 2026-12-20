"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Calendar, Plus, Printer, Trash2, Loader2, MapPin } from "lucide-react";

type Agenda = {
  id: string;
  judul: string;
  tanggal: string;
  waktu: string;
  lokasi: string;
  keterangan: string | null;
  status: "terjadwal" | "selesai";
};

export default function AgendaPage() {
  const supabase = createClient();
  const [loading, setLoading] = useState(true);
  const [list, setList] = useState<Agenda[]>([]);

  const [judul, setJudul] = useState("");
  const [tanggal, setTanggal] = useState(new Date().toISOString().split("T")[0]);
  const [waktu, setWaktu] = useState("19:30 WIB");
  const [lokasi, setLokasi] = useState("Balai Warga / Pos Ronda");
  const [keterangan, setKeterangan] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // State untuk Cetak Absensi Rapat
  const [printAgenda, setPrintAgenda] = useState<Agenda | null>(null);
  const [jumlahBaris, setJumlahBaris] = useState(15);

  useEffect(() => {
    async function load() {
      const { data } = await supabase
        .from("agendas")
        .select("*")
        .order("tanggal", { ascending: false });

      if (data) setList(data as Agenda[]);
      setLoading(false);
    }
    load();
  }, [supabase]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!judul.trim()) return;

    setSubmitting(true);
    const { data, error } = await supabase
      .from("agendas")
      .insert({
        judul: judul.trim(),
        tanggal,
        waktu: waktu.trim(),
        lokasi: lokasi.trim(),
        keterangan: keterangan.trim() || null,
        status: "terjadwal",
      })
      .select()
      .single();

    if (error) {
      alert("Gagal membuat agenda: " + error.message);
    } else if (data) {
      setList([data as Agenda, ...list]);
      setJudul("");
      setKeterangan("");
    }
    setSubmitting(false);
  }

  async function handleDelete(id: string) {
    if (!confirm("Hapus agenda ini?")) return;
    const { error } = await supabase.from("agendas").delete().eq("id", id);
    if (!error) setList((prev) => prev.filter((a) => a.id !== id));
  }

  async function toggleStatus(agenda: Agenda) {
    const next = agenda.status === "terjadwal" ? "selesai" : "terjadwal";
    const { error } = await supabase
      .from("agendas")
      .update({ status: next })
      .eq("id", agenda.id);
    if (!error) {
      setList((prev) =>
        prev.map((a) => (a.id === agenda.id ? { ...a, status: next } : a))
      );
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Form Tambah Agenda */}
      <form
        onSubmit={handleCreate}
        className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3 print:hidden"
      >
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
          <Calendar className="w-4 h-4 text-blue-600" />
          Tambah Jadwal Kegiatan / Rapat RT
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input
            type="text"
            required
            value={judul}
            onChange={(e) => setJudul(e.target.value)}
            placeholder="Nama Kegiatan (misal: Rapat Bulanan RT)"
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
          />
          <input
            type="text"
            required
            value={lokasi}
            onChange={(e) => setLokasi(e.target.value)}
            placeholder="Lokasi"
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
          />
          <input
            type="date"
            required
            value={tanggal}
            onChange={(e) => setTanggal(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
          />
          <input
            type="text"
            required
            value={waktu}
            onChange={(e) => setWaktu(e.target.value)}
            placeholder="Waktu (misal: 19:30 WIB)"
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
          />
        </div>

        <input
          type="text"
          value={keterangan}
          onChange={(e) => setKeterangan(e.target.value)}
          placeholder="Catatan / agenda pembahasan (opsional)"
          className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
        />

        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-2 text-xs text-slate-600">
            <span>Jumlah baris absensi saat cetak:</span>
            <input
              type="number"
              min={5}
              max={50}
              value={jumlahBaris}
              onChange={(e) => setJumlahBaris(Number(e.target.value) || 15)}
              className="w-16 px-2 py-1 border border-slate-300 rounded-lg text-xs font-semibold"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-medium px-4 py-2 rounded-lg"
          >
            {submitting ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Plus className="w-3.5 h-3.5" />
            )}
            Simpan Agenda
          </button>
        </div>
      </form>

      {/* Daftar Agenda */}
      <div className="space-y-3 print:hidden">
        {list.map((a) => (
          <div
            key={a.id}
            className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="font-semibold text-slate-900 text-sm">
                  {a.judul}
                </h3>
                <button
                  type="button"
                  onClick={() => toggleStatus(a)}
                  className={`text-[11px] font-medium px-2 py-0.5 rounded-full ${
                    a.status === "selesai"
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-amber-50 text-amber-700"
                  }`}
                >
                  {a.status === "selesai" ? "Selesai" : "Terjadwal"}
                </button>
              </div>
              <p className="text-xs text-slate-500 flex items-center gap-3 flex-wrap">
                <span>
                  {new Date(a.tanggal).toLocaleDateString("id-ID", {
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                  })}{" "}
                  • {a.waktu}
                </span>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3 h-3" /> {a.lokasi}
                </span>
              </p>
              {a.keterangan && (
                <p className="text-xs text-slate-600">{a.keterangan}</p>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setPrintAgenda(a);
                  setTimeout(() => window.print(), 150);
                }}
                className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100"
              >
                <Printer className="w-3.5 h-3.5" />
                Cetak Absensi
              </button>
              <button
                type="button"
                onClick={() => handleDelete(a.id)}
                className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg hover:bg-red-50"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}

        {list.length === 0 && (
          <div className="text-center py-12 bg-white rounded-2xl border border-slate-200 text-sm text-slate-500">
            Belum ada agenda kegiatan RT.
          </div>
        )}
      </div>

      {/* Template Cetak Absensi Rapat */}
      {printAgenda && (
        <div className="hidden print:block p-6 text-black bg-white">
          <div className="text-center border-b-2 border-black pb-3 mb-5">
            <h2 className="text-base font-bold uppercase">
              DAFTAR HADIR / ABSENSI KEGIATAN RT
            </h2>
            <p className="text-xs mt-1">
              {printAgenda.judul} •{" "}
              {new Date(printAgenda.tanggal).toLocaleDateString("id-ID", {
                day: "numeric",
                month: "long",
                year: "numeric",
              })}{" "}
              ({printAgenda.waktu}) • Lokasi: {printAgenda.lokasi}
            </p>
          </div>

          <table className="w-full border-collapse border border-black text-xs">
            <thead>
              <tr className="bg-slate-100">
                <th className="border border-black py-2 px-2 w-10 text-center">
                  No
                </th>
                <th className="border border-black py-2 px-3 text-left">
                  Nama Warga
                </th>
                <th className="border border-black py-2 px-3 text-left w-32">
                  Blok / No. Rumah
                </th>
                <th className="border border-black py-2 px-3 text-center w-36">
                  Tanda Tangan
                </th>
              </tr>
            </thead>
            <tbody>
              {Array.from({ length: jumlahBaris }).map((_, idx) => (
                <tr key={idx}>
                  <td className="border border-black py-2.5 px-2 text-center">
                    {idx + 1}
                  </td>
                  <td className="border border-black py-2.5 px-3"></td>
                  <td className="border border-black py-2.5 px-3"></td>
                  <td className="border border-black py-2.5 px-3"></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
