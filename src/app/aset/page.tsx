"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { ArrowLeft, Package, Plus, Trash2, Loader2 } from "lucide-react";

type Asset = {
  id: string;
  nama: string;
  kategori: string;
  total_unit: number;
  tersedia: number;
  kondisi: string;
};

type AssetLoan = {
  id: string;
  asset_id: string;
  peminjam_nama: string;
  jumlah: number;
  tanggal_pinjam: string;
  tanggal_kembali: string;
  status: "pending" | "disetujui" | "selesai" | "ditolak";
  assets?: { nama: string; tersedia: number } | null;
};

export default function AsetPage() {
  const supabase = createClient();
  const pathname = usePathname();
  const isAdmin = pathname.startsWith("/admin");
  const [loading, setLoading] = useState(true);
  const [myRole, setMyRole] = useState("warga");
  const [assets, setAssets] = useState<Asset[]>([]);
  const [loans, setLoans] = useState<AssetLoan[]>([]);

  // Form tambah aset (pengurus)
  const [namaAset, setNamaAset] = useState("");
  const [kategoriAset, setKategoriAset] = useState("Perlengkapan");
  const [totalUnit, setTotalUnit] = useState(1);

  // Form pinjam aset (warga)
  const [selectedAssetId, setSelectedAssetId] = useState("");
  const [peminjamNama, setPeminjamNama] = useState("");
  const [jumlahPinjam, setJumlahPinjam] = useState(1);
  const [tglPinjam, setTglPinjam] = useState("");
  const [tglKembali, setTglKembali] = useState("");

  const canManage =
    isAdmin && ["ketua_rt", "sekretaris", "bendahara"].includes(myRole);

  useEffect(() => {
    const today = new Date().toISOString().split("T")[0];
    setTglPinjam(today);
    setTglKembali(today);
    async function load() {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user) {
        const { data: profile } = await supabase
          .from("profiles")
          .select("nama, role")
          .eq("id", user.id)
          .single();
        if (profile?.role) setMyRole(profile.role);
        if (profile?.nama) setPeminjamNama(profile.nama);
      }

      const [{ data: asetData }, { data: loanData }] = await Promise.all([
        supabase.from("assets").select("*").order("nama", { ascending: true }),
        supabase
          .from("asset_loans")
          .select("*, assets(nama, tersedia)")
          .order("created_at", { ascending: false }),
      ]);

      if (asetData) {
        setAssets(asetData as Asset[]);
        if (asetData.length > 0) setSelectedAssetId(asetData[0].id);
      }
      if (loanData) setLoans(loanData as AssetLoan[]);
      setLoading(false);
    }

    load();
  }, [supabase]);

  async function handleAddAsset(e: React.FormEvent) {
    e.preventDefault();
    if (!namaAset.trim()) return;

    const { data, error } = await supabase
      .from("assets")
      .insert({
        nama: namaAset.trim(),
        kategori: kategoriAset,
        total_unit: totalUnit,
        tersedia: totalUnit,
        kondisi: "Baik",
      })
      .select()
      .single();

    if (!error && data) {
      setAssets([...assets, data as Asset]);
      setNamaAset("");
      setTotalUnit(1);
    }
  }

  async function handleDeleteAsset(id: string) {
    if (!confirm("Hapus aset ini?")) return;
    const { error } = await supabase.from("assets").delete().eq("id", id);
    if (!error) setAssets((prev) => prev.filter((a) => a.id !== id));
  }

  async function handleBorrow(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedAssetId || !peminjamNama.trim()) return;

    const { data, error } = await supabase
      .from("asset_loans")
      .insert({
        asset_id: selectedAssetId,
        peminjam_nama: peminjamNama.trim(),
        jumlah: jumlahPinjam,
        tanggal_pinjam: tglPinjam,
        tanggal_kembali: tglKembali,
        status: "pending",
      })
      .select("*, assets(nama, tersedia)")
      .single();

    if (error) {
      alert("Gagal mengajukan peminjaman: " + error.message);
    } else if (data) {
      setLoans([data as AssetLoan, ...loans]);
      alert("Pengajuan peminjaman aset terkirim!");
    }
  }

  async function handleLoanStatus(
    loan: AssetLoan,
    newStatus: "disetujui" | "selesai" | "ditolak"
  ) {
    const asset = assets.find((a) => a.id === loan.asset_id);
    if (!asset) return;

    let newTersedia = asset.tersedia;
    if (newStatus === "disetujui" && loan.status === "pending") {
      newTersedia = Math.max(0, asset.tersedia - loan.jumlah);
    } else if (newStatus === "selesai" && loan.status === "disetujui") {
      newTersedia = Math.min(asset.total_unit, asset.tersedia + loan.jumlah);
    }

    const { error } = await supabase
      .from("asset_loans")
      .update({ status: newStatus })
      .eq("id", loan.id);

    if (!error) {
      if (newTersedia !== asset.tersedia) {
        await supabase
          .from("assets")
          .update({ tersedia: newTersedia })
          .eq("id", asset.id);
        setAssets((prev) =>
          prev.map((a) =>
            a.id === asset.id ? { ...a, tersedia: newTersedia } : a
          )
        );
      }
      setLoans((prev) =>
        prev.map((l) => (l.id === loan.id ? { ...l, status: newStatus } : l))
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
          <div className="max-w-4xl mx-auto px-4 py-3 flex items-center gap-3">
            <Link
              href="/"
              className="p-2 -ml-2 rounded-lg hover:bg-slate-100 text-slate-600"
            >
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <div>
              <h1 className="font-bold text-slate-900">Aset & Inventaris RT</h1>
              <p className="text-xs text-slate-500">
                Daftar barang inventaris & peminjaman aset warga
              </p>
            </div>
          </div>
        </header>
      )}

      <main className="max-w-4xl mx-auto px-4 py-6 space-y-6">
        {canManage && (
          <form
            onSubmit={handleAddAsset}
            className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3"
          >
            <p className="text-sm font-semibold text-slate-900 flex items-center gap-2">
              <Package className="w-4 h-4 text-blue-600" />
              Tambah Aset Inventaris RT
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                required
                value={namaAset}
                onChange={(e) => setNamaAset(e.target.value)}
                placeholder="Nama Barang (misal: Tenda Lipat)"
                className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
              <input
                type="text"
                value={kategoriAset}
                onChange={(e) => setKategoriAset(e.target.value)}
                placeholder="Kategori"
                className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
              <input
                type="number"
                min={1}
                value={totalUnit}
                onChange={(e) => setTotalUnit(Number(e.target.value) || 1)}
                placeholder="Jumlah Unit"
                className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium px-4 py-2 rounded-lg"
            >
              <Plus className="w-3.5 h-3.5" /> Tambah Aset
            </button>
          </form>
        )}

        {/* Daftar Aset */}
        <section className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {assets.map((a) => (
            <div
              key={a.id}
              className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center justify-between"
            >
              <div>
                <h3 className="font-semibold text-slate-900 text-sm">
                  {a.nama}
                </h3>
                <p className="text-xs text-slate-500">
                  {a.kategori} • Tersedia:{" "}
                  <span className="font-bold text-emerald-600">
                    {a.tersedia}
                  </span>{" "}
                  / {a.total_unit} unit
                </p>
              </div>
              {canManage && (
                <button
                  type="button"
                  onClick={() => handleDeleteAsset(a.id)}
                  className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          ))}
        </section>

        {/* Form Pinjam Aset */}
        {assets.length > 0 && (
          <form
            onSubmit={handleBorrow}
            className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3"
          >
            <p className="text-sm font-semibold text-slate-900">
              Ajukan Peminjaman Aset
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <select
                value={selectedAssetId}
                onChange={(e) => setSelectedAssetId(e.target.value)}
                className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
              >
                {assets.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.nama} (Tersedia: {a.tersedia})
                  </option>
                ))}
              </select>
              <input
                type="text"
                required
                value={peminjamNama}
                onChange={(e) => setPeminjamNama(e.target.value)}
                placeholder="Nama Peminjam"
                className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
              <input
                type="number"
                min={1}
                value={jumlahPinjam}
                onChange={(e) => setJumlahPinjam(Number(e.target.value) || 1)}
                placeholder="Jumlah Unit"
                className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="date"
                  value={tglPinjam}
                  onChange={(e) => setTglPinjam(e.target.value)}
                  className="px-2 py-2 border border-slate-300 rounded-lg text-xs"
                />
                <input
                  type="date"
                  value={tglKembali}
                  onChange={(e) => setTglKembali(e.target.value)}
                  className="px-2 py-2 border border-slate-300 rounded-lg text-xs"
                />
              </div>
            </div>
            <button
              type="submit"
              className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium px-4 py-2 rounded-lg"
            >
              Ajukan Peminjaman
            </button>
          </form>
        )}

        {/* Daftar Peminjaman */}
        <section className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100">
          <div className="p-4 font-semibold text-sm text-slate-900">
            Riwayat Peminjaman ({loans.length})
          </div>
          {loans.map((l) => (
            <div
              key={l.id}
              className="p-4 flex items-center justify-between gap-3 flex-wrap"
            >
              <div>
                <p className="text-sm font-medium text-slate-900">
                  {l.assets?.nama || "Aset"} ({l.jumlah} unit) —{" "}
                  {l.peminjam_nama}
                </p>
                <p className="text-xs text-slate-500">
                  {l.tanggal_pinjam} s/d {l.tanggal_kembali} • Status:{" "}
                  <span className="font-semibold uppercase">{l.status}</span>
                </p>
              </div>
              {canManage && (
                <div className="flex items-center gap-2">
                  {l.status === "pending" && (
                    <button
                      type="button"
                      onClick={() => handleLoanStatus(l, "disetujui")}
                      className="text-xs font-medium px-3 py-1.5 rounded-lg bg-emerald-600 text-white"
                    >
                      Setujui
                    </button>
                  )}
                  {l.status === "disetujui" && (
                    <button
                      type="button"
                      onClick={() => handleLoanStatus(l, "selesai")}
                      className="text-xs font-medium px-3 py-1.5 rounded-lg bg-blue-600 text-white"
                    >
                      Selesai (Kembali)
                    </button>
                  )}
                </div>
              )}
            </div>
          ))}
        </section>
      </main>
    </div>
  );
}
