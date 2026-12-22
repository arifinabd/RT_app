"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import {
  ArrowLeft,
  Store,
  Plus,
  Trash2,
  Upload,
  MessageCircle,
  Search,
  Loader2,
} from "lucide-react";

type Umkm = {
  id: string;
  user_id: string;
  nama_usaha: string;
  kategori: string;
  deskripsi: string;
  harga_mulai: string | null;
  no_wa: string;
  foto_url: string | null;
  created_at: string;
  profiles?: { nama: string; blok_rumah: string | null } | null;
};

const KATEGORI_LIST = ["Kuliner", "Jasa", "Sembako & Retail", "Fashion", "Lainnya"];

function formatWaLink(phone: string, namaUsaha: string) {
  const digits = phone.replace(/\D/g, "");
  const normalized = digits.startsWith("0") ? "62" + digits.slice(1) : digits;
  const text = encodeURIComponent(`Halo, saya tertarik dengan ${namaUsaha} dari Portal RT.`);
  return `https://wa.me/${normalized}?text=${text}`;
}

async function compressImage(file: File, maxDim = 900, quality = 0.6): Promise<File> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        if (width > height) {
          height = Math.round((height * maxDim) / width);
          width = maxDim;
        } else {
          width = Math.round((width * maxDim) / height);
          height = maxDim;
        }
      }
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) return reject(new Error("Canvas tidak didukung"));
      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => {
          if (!blob) return reject(new Error("Gagal kompres"));
          resolve(new File([blob], "umkm.webp", { type: "image/webp" }));
        },
        "image/webp",
        quality
      );
    };
    img.onerror = () => reject(new Error("Gagal membaca gambar"));
    img.src = url;
  });
}

export default function UmkmPage() {
  const supabase = createClient();
  const pathname = usePathname();
  const isAdmin = pathname.startsWith("/admin");
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);
  const [myRole, setMyRole] = useState("warga");
  const [list, setList] = useState<Umkm[]>([]);
  const [search, setSearch] = useState("");
  const [filterKategori, setFilterKategori] = useState("Semua");

  // Form tambah UMKM
  const [showForm, setShowForm] = useState(false);
  const [namaUsaha, setNamaUsaha] = useState("");
  const [kategori, setKategori] = useState("Kuliner");
  const [deskripsi, setDeskripsi] = useState("");
  const [hargaMulai, setHargaMulai] = useState("");
  const [noWa, setNoWa] = useState("");
  const [fotoFile, setFotoFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const isPengurus = ["ketua_rt", "sekretaris", "developer"].includes(myRole);

  useEffect(() => {
    async function load() {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user) {
        setUserId(user.id);
        const { data: profile } = await supabase
          .from("profiles")
          .select("role, no_hp")
          .eq("id", user.id)
          .single();
        if (profile?.role) setMyRole(profile.role);
        if (profile?.no_hp) setNoWa(profile.no_hp);
      }

      const { data } = await supabase
        .from("umkm")
        .select("*, profiles(nama, blok_rumah)")
        .order("created_at", { ascending: false });

      if (data) setList(data as Umkm[]);
      setLoading(false);
    }

    load();
  }, [supabase]);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!userId || !namaUsaha.trim() || !noWa.trim()) return;

    setSubmitting(true);
    let fotoUrl: string | null = null;

    if (fotoFile) {
      try {
        const compressed = await compressImage(fotoFile);
        const filePath = `umkm/${userId}-${Date.now()}.webp`;
        const { error: upErr } = await supabase.storage
          .from("dokumen-warga")
          .upload(filePath, compressed, { upsert: true });
        if (!upErr) {
          const { data: pub } = supabase.storage
            .from("dokumen-warga")
            .getPublicUrl(filePath);
          fotoUrl = pub.publicUrl;
        }
      } catch {
        // lanjut tanpa foto jika kompres gagal
      }
    }

    const { data, error } = await supabase
      .from("umkm")
      .insert({
        user_id: userId,
        nama_usaha: namaUsaha.trim(),
        kategori,
        deskripsi: deskripsi.trim(),
        harga_mulai: hargaMulai.trim() || null,
        no_wa: noWa.replace(/\D/g, ""),
        foto_url: fotoUrl,
      })
      .select("*, profiles(nama, blok_rumah)")
      .single();

    if (error) {
      alert("Gagal menambahkan UMKM: " + error.message);
    } else if (data) {
      setList([data as Umkm, ...list]);
      setNamaUsaha("");
      setDeskripsi("");
      setHargaMulai("");
      setFotoFile(null);
      setShowForm(false);
    }
    setSubmitting(false);
  }

  async function handleDelete(id: string) {
    if (!confirm("Hapus data UMKM ini?")) return;
    const { error } = await supabase.from("umkm").delete().eq("id", id);
    if (!error) setList((prev) => prev.filter((item) => item.id !== id));
  }

  const filtered = list.filter((u) => {
    if (filterKategori !== "Semua" && u.kategori !== filterKategori) return false;
    const q = search.toLowerCase();
    return (
      u.nama_usaha.toLowerCase().includes(q) ||
      u.deskripsi.toLowerCase().includes(q)
    );
  });

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 pb-12">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            {!isAdmin && (
              <Link
                href="/"
                className="p-2 -ml-2 rounded-lg hover:bg-slate-100 text-slate-600"
              >
                <ArrowLeft className="w-5 h-5" />
              </Link>
            )}
            <div>
              <h1 className="font-bold text-slate-900">UMKM & Usaha Warga</h1>
              <p className="text-xs text-slate-500">
                Etalase produk & jasa milik warga RT
              </p>
            </div>
          </div>

          {userId && (
            <button
              type="button"
              onClick={() => setShowForm(!showForm)}
              className="inline-flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold px-3.5 py-2 rounded-lg transition"
            >
              <Plus className="w-4 h-4" />
              {showForm ? "Tutup Form" : "Daftarkan Usaha"}
            </button>
          )}
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-6 space-y-6">
        {showForm && userId && (
          <form
            onSubmit={handleAdd}
            className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3"
          >
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <Store className="w-4 h-4 text-blue-600" />
              Promosikan Usaha Anda
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                required
                value={namaUsaha}
                onChange={(e) => setNamaUsaha(e.target.value)}
                placeholder="Nama Usaha / Produk (misal: Warung Berkah)"
                className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
              <select
                value={kategori}
                onChange={(e) => setKategori(e.target.value)}
                className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
              >
                {KATEGORI_LIST.map((k) => (
                  <option key={k} value={k}>
                    {k}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={hargaMulai}
                onChange={(e) => setHargaMulai(e.target.value)}
                placeholder="Harga Mulai (opsional, misal: Rp 15.000)"
                className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
              <input
                type="tel"
                required
                value={noWa}
                onChange={(e) => setNoWa(e.target.value)}
                placeholder="Nomor WhatsApp (0812xxx)"
                className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>

            <textarea
              required
              rows={2}
              value={deskripsi}
              onChange={(e) => setDeskripsi(e.target.value)}
              placeholder="Deskripsi singkat produk atau jasa..."
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />

            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <label className="inline-flex items-center gap-2 cursor-pointer bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium px-3 py-2 rounded-lg">
                <Upload className="w-3.5 h-3.5" />
                <span>{fotoFile ? fotoFile.name : "Upload Foto Produk (Opsional)"}</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => setFotoFile(e.target.files?.[0] || null)}
                />
              </label>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-semibold px-4 py-2 rounded-lg"
              >
                {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Terbitkan Usaha
              </button>
            </div>
          </form>
        )}

        {/* Filter & Pencarian */}
        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari makanan, jasa, atau produk warga..."
              className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm"
            />
          </div>
          <select
            value={filterKategori}
            onChange={(e) => setFilterKategori(e.target.value)}
            className="px-3 py-2.5 bg-white border border-slate-200 rounded-xl text-sm text-slate-700"
          >
            <option value="Semua">Semua Kategori</option>
            {KATEGORI_LIST.map((k) => (
              <option key={k} value={k}>
                {k}
              </option>
            ))}
          </select>
        </div>

        {/* Grid UMKM */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((u) => (
            <div
              key={u.id}
              className="bg-white rounded-2xl border border-slate-200 overflow-hidden flex flex-col justify-between"
            >
              <div>
                {u.foto_url ? (
                  <img
                    src={u.foto_url}
                    alt={u.nama_usaha}
                    className="w-full h-40 object-cover border-b border-slate-100"
                  />
                ) : (
                  <div className="w-full h-32 bg-slate-100 flex items-center justify-center text-slate-400">
                    <Store className="w-8 h-8" />
                  </div>
                )}

                <div className="p-4 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700">
                      {u.kategori}
                    </span>
                    {u.harga_mulai && (
                      <span className="text-xs font-bold text-emerald-700">
                        {u.harga_mulai}
                      </span>
                    )}
                  </div>
                  <h2 className="font-bold text-slate-900 text-sm">
                    {u.nama_usaha}
                  </h2>
                  <p className="text-xs text-slate-600 line-clamp-2">
                    {u.deskripsi}
                  </p>
                  {u.profiles && (
                    <p className="text-[11px] text-slate-400 pt-1">
                      Oleh {u.profiles.nama} ({u.profiles.blok_rumah || "-"})
                    </p>
                  )}
                </div>
              </div>

              <div className="px-4 pb-4 flex items-center gap-2">
                <a
                  href={formatWaLink(u.no_wa, u.nama_usaha)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 inline-flex items-center justify-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold py-2 rounded-xl transition"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  Pesan via WhatsApp
                </a>
                {(userId === u.user_id || isPengurus) && (
                  <button
                    type="button"
                    onClick={() => handleDelete(u.id)}
                    className="p-2 text-slate-400 hover:text-red-600 rounded-xl hover:bg-red-50 transition"
                    title="Hapus"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        {filtered.length === 0 && (
          <div className="text-center py-12 bg-white rounded-2xl border border-slate-200 text-sm text-slate-500">
            Belum ada UMKM warga yang terdaftar.
          </div>
        )}
      </main>
    </div>
  );
}
