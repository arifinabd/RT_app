"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Settings, Save, CheckCircle2, Loader2 } from "lucide-react";

export default function PengaturanPage() {
  const supabase = createClient();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  const [namaRt, setNamaRt] = useState("RT 001 / RW 001");
  const [alamatSekretariat, setAlamatSekretariat] = useState("");
  const [namaKetuaRt, setNamaKetuaRt] = useState("");
  const [nominalIuran, setNominalIuran] = useState(50000);

  useEffect(() => {
    async function load() {
      const { data } = await supabase
        .from("rt_settings")
        .select("*")
        .limit(1)
        .maybeSingle();

      if (data) {
        setNamaRt(data.nama_rt || "RT 001 / RW 001");
        setAlamatSekretariat(data.alamat_sekretariat || "");
        setNamaKetuaRt(data.nama_ketua_rt || "");
        setNominalIuran(Number(data.nominal_iuran) || 50000);
      }
      setLoading(false);
    }
    load();
  }, [supabase]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSavedMsg(null);

    const { data: existing } = await supabase
      .from("rt_settings")
      .select("id")
      .limit(1)
      .maybeSingle();

    const payload = {
      nama_rt: namaRt.trim(),
      alamat_sekretariat: alamatSekretariat.trim(),
      nama_ketua_rt: namaKetuaRt.trim(),
      nominal_iuran: Number(nominalIuran) || 50000,
    };

    const { error } = existing
      ? await supabase.from("rt_settings").update(payload).eq("id", existing.id)
      : await supabase.from("rt_settings").insert(payload);

    if (error) {
      alert("Gagal menyimpan pengaturan: " + error.message);
    } else {
      setSavedMsg("Pengaturan RT berhasil disimpan.");
    }
    setSaving(false);
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
      </div>
    );
  }

  return (
    <div className="max-w-2xl space-y-4">
      {savedMsg && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-700 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          {savedMsg}
        </div>
      )}

      <form
        onSubmit={handleSave}
        className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4"
      >
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
          <Settings className="w-4 h-4 text-blue-600" />
          Pengaturan Identitas & Iuran RT
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">
            Nama RT / RW
          </label>
          <input
            type="text"
            required
            value={namaRt}
            onChange={(e) => setNamaRt(e.target.value)}
            placeholder="Contoh: RT 002 / RW 004"
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">
            Alamat Sekretariat / Lingkungan
          </label>
          <input
            type="text"
            value={alamatSekretariat}
            onChange={(e) => setAlamatSekretariat(e.target.value)}
            placeholder="Contoh: Perumahan Harmoni Blok A, Kelurahan..."
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Nama Ketua RT (Penanda Tangan Surat)
            </label>
            <input
              type="text"
              value={namaKetuaRt}
              onChange={(e) => setNamaKetuaRt(e.target.value)}
              placeholder="Nama lengkap Ketua RT"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Nominal Iuran Standar (Rp / bulan)
            </label>
            <input
              type="number"
              min={0}
              value={nominalIuran}
              onChange={(e) => setNominalIuran(Number(e.target.value) || 0)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-medium px-4 py-2.5 rounded-lg transition"
        >
          {saving ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Save className="w-4 h-4" />
          )}
          Simpan Pengaturan
        </button>
      </form>
    </div>
  );
}
