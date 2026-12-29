"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import {
  Send,
  Copy,
  Check,
  MessageCircle,
  Search,
  Loader2,
  Sparkles,
} from "lucide-react";

type Warga = {
  id: string;
  nama: string;
  no_hp: string;
  blok_rumah: string | null;
};

const TEMPLATES = [
  {
    id: "kerja_bakti",
    label: "Kerja Bakti",
    text: `Assalamu'alaikum Wr. Wb. / Selamat Pagi Bapak/Ibu Warga.\n\nMengingatkan besok akan diadakan *Kerja Bakti Lingkungan*:\n📅 Hari/Tanggal: Minggu, ...\n⏰ Waktu: 07.00 WIB - Selesai\n📍 Lokasi: Lingkungan RT\n\nMohon partisipasi seluruh warga. Terima kasih.`,
  },
  {
    id: "ronda",
    label: "Jadwal Ronda",
    text: `Assalamu'alaikum Wr. Wb. / Selamat Malam Bapak-bapak.\n\nMengingatkan untuk *Jadwal Ronda Malam* hari ini bagi petugas yang terjadwal.\n⏰ Waktu: 22.00 - 04.00 WIB\n📍 Titik Kumpul: Pos Ronda\n\nJaga keamanan lingkungan kita bersama. Terima kasih.`,
  },
  {
    id: "iuran",
    label: "Pengingat Iuran",
    text: `Assalamu'alaikum Wr. Wb. / Selamat Pagi Bapak/Ibu Warga.\n\nMengingatkan pembayaran *Iuran Bulanan RT* bulan ini.\nPembayaran dapat dilakukan melalui Bendahara RT atau transfer ke rekening kas RT.\n\nTerima kasih atas kerja samanya.`,
  },
  {
    id: "darurat",
    label: "Info Darurat / Siaga",
    text: `⚠️ *INFO PENTING / DARURAT RT* ⚠️\n\nMohon perhatian Bapak/Ibu Warga:\n[Tulis informasi darurat / siaga di sini]\n\nHarap tetap waspada dan saling berkoordinasi. Terima kasih.`,
  },
];

function formatWaLink(phone: string, text: string) {
  const digits = phone.replace(/\D/g, "");
  const normalized = digits.startsWith("0") ? "62" + digits.slice(1) : digits;
  return `https://wa.me/${normalized}?text=${encodeURIComponent(text)}`;
}

export default function BroadcastPage() {
  const supabase = createClient();
  const [loading, setLoading] = useState(true);
  const [wargaList, setWargaList] = useState<Warga[]>([]);
  const [message, setMessage] = useState(TEMPLATES[0].text);
  const [copied, setCopied] = useState(false);
  const [search, setSearch] = useState("");

  useEffect(() => {
    async function load() {
      const { data } = await supabase
        .from("profiles")
        .select("id, nama, no_hp, blok_rumah")
        .eq("is_verified", true)
        .neq("role", "developer")
        .or("status_keaktifan.is.null,status_keaktifan.eq.aktif")
        .order("nama", { ascending: true });

      if (data) setWargaList(data as Warga[]);
      setLoading(false);
    }
    load();
  }, [supabase]);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      alert("Gagal menyalin teks.");
    }
  }

  const filteredWarga = wargaList.filter((w) => {
    const q = search.toLowerCase();
    return (
      w.nama.toLowerCase().includes(q) ||
      (w.blok_rumah || "").toLowerCase().includes(q) ||
      w.no_hp.includes(q)
    );
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Editor Pesan & Template */}
      <section className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <Sparkles className="w-4 h-4 text-emerald-600" />
            Template Pesan Broadcast WhatsApp
          </div>
          <div className="flex flex-wrap gap-1.5">
            {TEMPLATES.map((tpl) => (
              <button
                key={tpl.id}
                type="button"
                onClick={() => setMessage(tpl.text)}
                className="text-xs font-medium px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-blue-50 hover:text-blue-700 text-slate-700 transition"
              >
                {tpl.label}
              </button>
            ))}
          </div>
        </div>

        <textarea
          rows={7}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Tulis pesan pengumuman yang ingin dikirim..."
          className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
        />

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold px-4 py-2.5 rounded-xl transition"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4 text-emerald-400" />
                Teks Tersalin!
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" />
                Salin Teks (Untuk Grup WA)
              </>
            )}
          </button>

          <a
            href={`https://wa.me/?text=${encodeURIComponent(message)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold px-4 py-2.5 rounded-xl transition"
          >
            <Send className="w-4 h-4" />
            Buka WhatsApp & Pilih Grup/Kontak
          </a>
        </div>
      </section>

      {/* Kirim Personal ke Warga */}
      <section className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-semibold text-sm text-slate-900">
              Kirim Pesan Personal ke Warga ({filteredWarga.length})
            </h2>
            <p className="text-xs text-slate-500">
              Klik tombol WhatsApp di sebelah nama warga untuk langsung mengirim pesan di atas
            </p>
          </div>
          <div className="relative sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama atau blok..."
              className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-xl text-xs"
            />
          </div>
        </div>

        <div className="divide-y divide-slate-100 max-h-96 overflow-y-auto">
          {filteredWarga.map((w) => (
            <div
              key={w.id}
              className="py-2.5 flex items-center justify-between gap-3"
            >
              <div>
                <p className="text-sm font-medium text-slate-900">{w.nama}</p>
                <p className="text-xs text-slate-500">
                  {w.blok_rumah || "-"} • {w.no_hp}
                </p>
              </div>
              <a
                href={formatWaLink(w.no_hp, message)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-semibold px-3 py-1.5 rounded-lg transition shrink-0"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                Kirim WA
              </a>
            </div>
          ))}

          {filteredWarga.length === 0 && (
            <p className="text-xs text-slate-500 py-6 text-center">
              Tidak ada warga aktif yang cocok.
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
