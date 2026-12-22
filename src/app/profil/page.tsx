"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import {
  ArrowLeft,
  Save,
  Plus,
  Trash2,
  Upload,
  CheckCircle2,
  Loader2,
  User,
  Users,
  FileImage,
  Pencil,
} from "lucide-react";

type FamilyMember = {
  id: string;
  nama: string;
  status_di_rumah: string;
  jenis_kelamin: string;
  umur: number;
  status_perkawinan: string | null;
  agama: string | null;
  status_keaktifan?: string | null;
  no_ktp: string | null;
  foto_ktp_url: string | null;
};

async function compressImage(file: File, maxDim = 1000, quality = 0.6): Promise<File> {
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
          if (!blob) return reject(new Error("Gagal mengompres gambar"));
          resolve(new File([blob], "dokumen.webp", { type: "image/webp" }));
        },
        "image/webp",
        quality
      );
    };
    img.onerror = () => reject(new Error("Gagal membaca file gambar"));
    img.src = url;
  });
}

export default function ProfilPage() {
  const router = useRouter();
  const supabase = createClient();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingKtp, setUploadingKtp] = useState(false);
  const [uploadingKk, setUploadingKk] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Data Profil Utama
  const [nama, setNama] = useState("");
  const [noHp, setNoHp] = useState("");
  const [noKk, setNoKk] = useState("");
  const [noKtp, setNoKtp] = useState("");
  const [blokRumah, setBlokRumah] = useState("");
  const [alamatRumah, setAlamatRumah] = useState("");
  const [statusHunian, setStatusHunian] = useState("tetap");
  const [statusPerkawinan, setStatusPerkawinan] = useState("Kawin");
  const [agama, setAgama] = useState("Islam");
  const [isVerified, setIsVerified] = useState(false);
  const [fotoKtpUrl, setFotoKtpUrl] = useState<string | null>(null);
  const [fotoKkUrl, setFotoKkUrl] = useState<string | null>(null);

  // Daftar Anggota Keluarga
  const [members, setMembers] = useState<FamilyMember[]>([]);
  const [newNama, setNewNama] = useState("");
  const [newStatus, setNewStatus] = useState("Istri");
  const [newGender, setNewGender] = useState("Perempuan");
  const [newUmur, setNewUmur] = useState("");
  const [newStatusPerkawinan, setNewStatusPerkawinan] = useState("Belum Kawin");
  const [newAgama, setNewAgama] = useState("Islam");
  const [newNoKtp, setNewNoKtp] = useState("");
  const [addingMember, setAddingMember] = useState(false);
  const [uploadingMemberId, setUploadingMemberId] = useState<string | null>(null);
  const [editingMemberId, setEditingMemberId] = useState<string | null>(null);
  const [editNama, setEditNama] = useState("");
  const [editStatus, setEditStatus] = useState("Istri");
  const [editGender, setEditGender] = useState("Perempuan");
  const [editUmur, setEditUmur] = useState("");
  const [editStatusPerkawinan, setEditStatusPerkawinan] = useState("Belum Kawin");
  const [editAgama, setEditAgama] = useState("Islam");
  const [editKeaktifan, setEditKeaktifan] = useState("aktif");
  const [editNoKtp, setEditNoKtp] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);

  useEffect(() => {
    async function loadData() {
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
        .select("*")
        .eq("id", user.id)
        .single();

      if (profile) {
        setNama(profile.nama || "");
        setNoHp(profile.no_hp || "");
        setNoKk(profile.no_kk || "");
        setNoKtp(profile.no_ktp || "");
        setBlokRumah(profile.blok_rumah || "");
        setAlamatRumah(profile.alamat_rumah || "");
        setStatusHunian(profile.status_hunian || "tetap");
        setStatusPerkawinan(profile.status_perkawinan || "Kawin");
        setAgama(profile.agama || "Islam");
        setIsVerified(Boolean(profile.is_verified));
        setFotoKtpUrl(profile.foto_ktp_url || null);
        setFotoKkUrl(profile.foto_kk_url || null);
      }

      const { data: familyData } = await supabase
        .from("family_members")
        .select("*")
        .eq("profile_id", user.id)
        .order("created_at", { ascending: true });

      if (familyData) {
        setMembers(familyData);
      }

      setLoading(false);
    }

    loadData();
  }, [router, supabase]);

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    if (!userId) return;

    setSaving(true);
    setStatusMsg(null);
    setErrorMsg(null);

    const { error } = await supabase
      .from("profiles")
      .update({
        nama,
        no_kk: noKk,
        no_ktp: noKtp,
        blok_rumah: blokRumah,
        alamat_rumah: alamatRumah,
        status_perkawinan: statusPerkawinan,
        agama,
        jumlah_keluarga: members.length + 1,
        ...(isVerified ? {} : { status_hunian: statusHunian }),
      })
      .eq("id", userId);

    if (error) {
      setErrorMsg("Gagal menyimpan profil: " + error.message);
    } else {
      setStatusMsg("Data profil berhasil disimpan.");
    }
    setSaving(false);
  }

  async function handleUploadFile(
    file: File,
    type: "ktp" | "kk"
  ) {
    if (!userId) return;
    if (type === "ktp") setUploadingKtp(true);
    else setUploadingKk(true);

    setErrorMsg(null);
    setStatusMsg(null);

    let fileToUpload: File;
    try {
      fileToUpload = await compressImage(file);
    } catch {
      setErrorMsg("Gagal memproses gambar. Pastikan file adalah foto yang valid.");
      if (type === "ktp") setUploadingKtp(false);
      else setUploadingKk(false);
      return;
    }

    const filePath = `${userId}/${type}-${Date.now()}.webp`;

    const { error: uploadError } = await supabase.storage
      .from("dokumen-warga")
      .upload(filePath, fileToUpload, { upsert: true });

    if (uploadError) {
      setErrorMsg(`Gagal upload foto ${type.toUpperCase()}: ` + uploadError.message);
      if (type === "ktp") setUploadingKtp(false);
      else setUploadingKk(false);
      return;
    }

    const { data: publicUrlData } = supabase.storage
      .from("dokumen-warga")
      .getPublicUrl(filePath);

    const url = publicUrlData.publicUrl;
    const updateField =
      type === "ktp" ? { foto_ktp_url: url } : { foto_kk_url: url };

    const { error: dbError } = await supabase
      .from("profiles")
      .update(updateField)
      .eq("id", userId);

    if (dbError) {
      setErrorMsg("File terupload, tapi gagal simpan link: " + dbError.message);
    } else {
      if (type === "ktp") setFotoKtpUrl(url);
      else setFotoKkUrl(url);
      const sizeKb = Math.max(1, Math.round(fileToUpload.size / 1024));
      setStatusMsg(`Foto ${type.toUpperCase()} berhasil diupload (${sizeKb} KB).`);
    }

    if (type === "ktp") setUploadingKtp(false);
    else setUploadingKk(false);
  }

  async function handleAddMember(e: React.FormEvent) {
    e.preventDefault();
    if (!userId || !newNama || !newUmur) return;

    setAddingMember(true);
    setErrorMsg(null);

    const { data, error } = await supabase
      .from("family_members")
      .insert({
        profile_id: userId,
        nama: newNama,
        status_di_rumah: newStatus,
        jenis_kelamin: newGender,
        umur: Number(newUmur),
        status_perkawinan: newStatusPerkawinan,
        agama: newAgama,
        no_ktp: newNoKtp || null,
      })
      .select()
      .single();

    if (error) {
      setErrorMsg("Gagal menambah anggota keluarga: " + error.message);
    } else if (data) {
      setMembers([...members, data]);
      setNewNama("");
      setNewUmur("");
      setNewNoKtp("");
    }
    setAddingMember(false);
  }

  async function handleDeleteMember(id: string) {
    const { error } = await supabase
      .from("family_members")
      .delete()
      .eq("id", id);

    if (!error) {
      setMembers(members.filter((m) => m.id !== id));
    }
  }

  function startEditMember(m: FamilyMember) {
    setEditingMemberId(m.id);
    setEditNama(m.nama);
    setEditStatus(m.status_di_rumah);
    setEditGender(m.jenis_kelamin);
    setEditUmur(String(m.umur));
    setEditStatusPerkawinan(m.status_perkawinan || "Belum Kawin");
    setEditAgama(m.agama || "Islam");
    setEditKeaktifan(m.status_keaktifan || "aktif");
    setEditNoKtp(m.no_ktp || "");
  }

  async function handleSaveEditMember(e: React.FormEvent) {
    e.preventDefault();
    if (!editingMemberId || !editNama || !editUmur) return;

    setSavingEdit(true);
    setErrorMsg(null);

    const payload = {
      nama: editNama,
      status_di_rumah: editStatus,
      jenis_kelamin: editGender,
      umur: Number(editUmur),
      status_perkawinan: editStatusPerkawinan,
      agama: editAgama,
      status_keaktifan: editKeaktifan,
      no_ktp: editNoKtp || null,
    };

    const { data, error } = await supabase
      .from("family_members")
      .update(payload)
      .eq("id", editingMemberId)
      .select()
      .single();

    if (error) {
      setErrorMsg("Gagal memperbarui anggota keluarga: " + error.message);
    } else if (data) {
      setMembers((prev) =>
        prev.map((m) => (m.id === editingMemberId ? (data as FamilyMember) : m))
      );
      setEditingMemberId(null);
      setStatusMsg("Data anggota keluarga berhasil diperbarui.");
    }
    setSavingEdit(false);
  }

  async function handleUploadMemberKtp(memberId: string, file: File) {
    if (!userId) return;
    setUploadingMemberId(memberId);
    setErrorMsg(null);
    setStatusMsg(null);

    let fileToUpload: File;
    try {
      fileToUpload = await compressImage(file);
    } catch {
      setErrorMsg("Gagal memproses gambar KTP anggota keluarga.");
      setUploadingMemberId(null);
      return;
    }

    const filePath = `${userId}/keluarga-${memberId}-${Date.now()}.webp`;
    const { error: uploadError } = await supabase.storage
      .from("dokumen-warga")
      .upload(filePath, fileToUpload, { upsert: true });

    if (uploadError) {
      setErrorMsg("Gagal upload KTP anggota: " + uploadError.message);
      setUploadingMemberId(null);
      return;
    }

    const { data: publicUrlData } = supabase.storage
      .from("dokumen-warga")
      .getPublicUrl(filePath);

    const url = publicUrlData.publicUrl;
    const { error: dbError } = await supabase
      .from("family_members")
      .update({ foto_ktp_url: url })
      .eq("id", memberId);

    if (dbError) {
      setErrorMsg("Gagal menyimpan link KTP anggota: " + dbError.message);
    } else {
      setMembers((prev) =>
        prev.map((m) => (m.id === memberId ? { ...m, foto_ktp_url: url } : m))
      );
      const sizeKb = Math.max(1, Math.round(fileToUpload.size / 1024));
      setStatusMsg(`Foto KTP anggota berhasil diupload (${sizeKb} KB).`);
    }
    setUploadingMemberId(null);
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
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-3xl mx-auto px-4 py-3 flex items-center gap-3">
          <Link
            href="/"
            className="p-2 -ml-2 rounded-lg hover:bg-slate-100 text-slate-600"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <h1 className="font-bold text-slate-900">Profil & Data Keluarga</h1>
            <p className="text-xs text-slate-500">
              Lengkapi data diri, anggota keluarga, serta foto KTP & KK
            </p>
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-6 space-y-6">
        {errorMsg && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
            {errorMsg}
          </div>
        )}
        {statusMsg && (
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-700 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            {statusMsg}
          </div>
        )}

        {/* Form Data Diri */}
        <section className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6">
          <div className="flex items-center gap-2 mb-4">
            <User className="w-5 h-5 text-emerald-600" />
            <h2 className="font-semibold text-slate-900">Data Kepala / Akun</h2>
          </div>

          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Nama Lengkap
                </label>
                <input
                  type="text"
                  required
                  value={nama}
                  onChange={(e) => setNama(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Nomor HP
                </label>
                <input
                  type="text"
                  disabled
                  value={noHp}
                  className="w-full px-3 py-2 border border-slate-200 bg-slate-100 rounded-lg text-sm text-slate-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Nomor Kartu Keluarga (KK)
                </label>
                <input
                  type="text"
                  value={noKk}
                  onChange={(e) => setNoKk(e.target.value)}
                  placeholder="16 digit No. KK"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Nomor KTP (NIK)
                </label>
                <input
                  type="text"
                  value={noKtp}
                  onChange={(e) => setNoKtp(e.target.value)}
                  placeholder="16 digit NIK KTP"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Blok / No. Rumah
                </label>
                <input
                  type="text"
                  value={blokRumah}
                  onChange={(e) => setBlokRumah(e.target.value)}
                  placeholder="Contoh: Blok A2 No. 14"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Status Hunian
                </label>
                <select
                  value={statusHunian}
                  disabled={isVerified}
                  onChange={(e) => setStatusHunian(e.target.value)}
                  className={`w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 ${
                    isVerified
                      ? "border-slate-200 bg-slate-100 text-slate-500"
                      : "border-slate-300 bg-white"
                  }`}
                >
                  <option value="tetap">Warga Tetap</option>
                  <option value="kontrak">Kontrak / Kos</option>
                </select>
                {isVerified && (
                  <p className="text-[11px] text-slate-400 mt-1">
                    Terkunci setelah terverifikasi (hubungi Pengurus RT untuk ubah).
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Status Perkawinan
                </label>
                <select
                  value={statusPerkawinan}
                  onChange={(e) => setStatusPerkawinan(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  <option value="Belum Kawin">Belum Kawin</option>
                  <option value="Kawin">Kawin</option>
                  <option value="Cerai Hidup">Cerai Hidup</option>
                  <option value="Cerai Mati">Cerai Mati</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Agama
                </label>
                <select
                  value={agama}
                  onChange={(e) => setAgama(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  <option value="Islam">Islam</option>
                  <option value="Kristen">Kristen</option>
                  <option value="Katolik">Katolik</option>
                  <option value="Hindu">Hindu</option>
                  <option value="Buddha">Buddha</option>
                  <option value="Konghucu">Konghucu</option>
                  <option value="Lainnya">Lainnya</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Alamat Rumah Lengkap
                </label>
                <input
                  type="text"
                  value={alamatRumah}
                  onChange={(e) => setAlamatRumah(e.target.value)}
                  placeholder="Jalan, RT/RW, Kelurahan, Kecamatan"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Jumlah Keluarga
                </label>
                <input
                  type="number"
                  value={members.length + 1}
                  disabled
                  className="w-full px-3 py-2 border border-slate-200 bg-slate-100 text-slate-500 rounded-lg text-sm"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-medium px-4 py-2 rounded-lg transition"
            >
              {saving ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              Simpan Data Profil
            </button>
          </form>
        </section>

        {/* Upload KTP & KK */}
        <section className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6">
          <div className="flex items-center gap-2 mb-4">
            <FileImage className="w-5 h-5 text-emerald-600" />
            <h2 className="font-semibold text-slate-900">Dokumen KTP & KK</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="border border-dashed border-slate-300 rounded-xl p-4 text-center flex flex-col items-center justify-between">
              <div className="w-full">
                <p className="text-sm font-medium text-slate-800 mb-1">Foto KTP</p>
                {fotoKtpUrl ? (
                  <a
                    href={fotoKtpUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block my-2"
                    title="Klik untuk memperbesar"
                  >
                    <img
                      src={fotoKtpUrl}
                      alt="Preview KTP"
                      className="w-full h-36 object-cover rounded-lg border border-slate-200 hover:opacity-90 transition"
                    />
                  </a>
                ) : (
                  <p className="text-xs text-slate-500 mb-3">Belum ada foto KTP</p>
                )}
              </div>
              <label className="mt-2 inline-flex items-center gap-2 cursor-pointer bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium px-3 py-2 rounded-lg transition">
                {uploadingKtp ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Upload className="w-4 h-4" />
                )}
                <span>{fotoKtpUrl ? "Ganti Foto KTP" : "Upload Foto KTP"}</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleUploadFile(file, "ktp");
                  }}
                />
              </label>
            </div>

            <div className="border border-dashed border-slate-300 rounded-xl p-4 text-center flex flex-col items-center justify-between">
              <div className="w-full">
                <p className="text-sm font-medium text-slate-800 mb-1">
                  Foto Kartu Keluarga (KK)
                </p>
                {fotoKkUrl ? (
                  <a
                    href={fotoKkUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block my-2"
                    title="Klik untuk memperbesar"
                  >
                    <img
                      src={fotoKkUrl}
                      alt="Preview KK"
                      className="w-full h-36 object-cover rounded-lg border border-slate-200 hover:opacity-90 transition"
                    />
                  </a>
                ) : (
                  <p className="text-xs text-slate-500 mb-3">Belum ada foto KK</p>
                )}
              </div>
              <label className="mt-2 inline-flex items-center gap-2 cursor-pointer bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium px-3 py-2 rounded-lg transition">
                {uploadingKk ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Upload className="w-4 h-4" />
                )}
                <span>{fotoKkUrl ? "Ganti Foto KK" : "Upload Foto KK"}</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleUploadFile(file, "kk");
                  }}
                />
              </label>
            </div>
          </div>
        </section>

        {/* Daftar Anggota Keluarga */}
        <section className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6">
          <div className="flex items-center gap-2 mb-4">
            <Users className="w-5 h-5 text-emerald-600" />
            <h2 className="font-semibold text-slate-900">
              Daftar Anggota Keluarga ({members.length})
            </h2>
          </div>

          {members.length > 0 ? (
            <div className="divide-y divide-slate-100 mb-6">
              {members.map((m) =>
                editingMemberId === m.id ? (
                  <form
                    key={m.id}
                    onSubmit={handleSaveEditMember}
                    className="py-4 bg-slate-50 px-3 rounded-xl my-2 space-y-3"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        type="text"
                        required
                        value={editNama}
                        onChange={(e) => setEditNama(e.target.value)}
                        placeholder="Nama Lengkap"
                        className="px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm"
                      />
                      <input
                        type="text"
                        value={editNoKtp}
                        onChange={(e) => setEditNoKtp(e.target.value)}
                        placeholder="Nomor KTP / NIK (Opsional)"
                        className="px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm"
                      />
                      <select
                        value={editStatus}
                        onChange={(e) => setEditStatus(e.target.value)}
                        className="px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm"
                      >
                        <option value="Kepala Keluarga">Kepala Keluarga</option>
                        <option value="Istri">Istri</option>
                        <option value="Anak">Anak</option>
                        <option value="Orang Tua">Orang Tua</option>
                        <option value="Saudara">Saudara</option>
                        <option value="Lainnya">Lainnya</option>
                      </select>
                      <select
                        value={editGender}
                        onChange={(e) => setEditGender(e.target.value)}
                        className="px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm"
                      >
                        <option value="Laki-laki">Laki-laki</option>
                        <option value="Perempuan">Perempuan</option>
                      </select>
                      <input
                        type="number"
                        required
                        min={0}
                        max={120}
                        value={editUmur}
                        onChange={(e) => setEditUmur(e.target.value)}
                        placeholder="Umur (tahun)"
                        className="px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm"
                      />
                      <select
                        value={editStatusPerkawinan}
                        onChange={(e) => setEditStatusPerkawinan(e.target.value)}
                        className="px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm"
                      >
                        <option value="Belum Kawin">Belum Kawin</option>
                        <option value="Kawin">Kawin</option>
                        <option value="Cerai Hidup">Cerai Hidup</option>
                        <option value="Cerai Mati">Cerai Mati</option>
                      </select>
                      <select
                        value={editAgama}
                        onChange={(e) => setEditAgama(e.target.value)}
                        className="px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm"
                      >
                        <option value="Islam">Islam</option>
                        <option value="Kristen">Kristen</option>
                        <option value="Katolik">Katolik</option>
                        <option value="Hindu">Hindu</option>
                        <option value="Buddha">Buddha</option>
                        <option value="Konghucu">Konghucu</option>
                        <option value="Lainnya">Lainnya</option>
                      </select>
                      <select
                        value={editKeaktifan}
                        onChange={(e) => setEditKeaktifan(e.target.value)}
                        className="px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm"
                      >
                        <option value="aktif">Status: Aktif</option>
                        <option value="pindah">Status: Pindah</option>
                        <option value="meninggal">Status: Meninggal</option>
                      </select>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="submit"
                        disabled={savingEdit}
                        className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium px-3.5 py-1.5 rounded-lg"
                      >
                        {savingEdit ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Save className="w-3.5 h-3.5" />
                        )}
                        Simpan
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingMemberId(null)}
                        className="text-xs font-medium px-3 py-1.5 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-700"
                      >
                        Batal
                      </button>
                    </div>
                  </form>
                ) : (
                  <div
                    key={m.id}
                    className="py-3 flex items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <p className="text-sm font-medium text-slate-900 flex items-center gap-2">
                        <span>{m.nama}</span>
                        {m.status_keaktifan && m.status_keaktifan !== "aktif" && (
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-200 text-slate-700 uppercase">
                            {m.status_keaktifan}
                          </span>
                        )}
                      </p>
                      <p className="text-xs text-slate-500">
                        {m.status_di_rumah} • {m.jenis_kelamin} • {m.umur} tahun
                        {m.status_perkawinan ? ` • ${m.status_perkawinan}` : ""}
                        {m.agama ? ` • ${m.agama}` : ""}
                        {m.no_ktp ? ` • NIK: ${m.no_ktp}` : ""}
                      </p>
                    <div className="flex items-center gap-2 pt-1">
                      {m.foto_ktp_url && (
                        <a
                          href={m.foto_ktp_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-block"
                          title="Klik untuk memperbesar KTP"
                        >
                          <img
                            src={m.foto_ktp_url}
                            alt={`KTP ${m.nama}`}
                            className="w-14 h-9 object-cover rounded border border-slate-200 hover:opacity-85"
                          />
                        </a>
                      )}
                      <label className="inline-flex items-center gap-1 cursor-pointer bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-medium px-2.5 py-1 rounded-md transition">
                        {uploadingMemberId === m.id ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : (
                          <Upload className="w-3 h-3" />
                        )}
                        <span>
                          {m.foto_ktp_url ? "Ganti KTP" : "Upload KTP (Opsional)"}
                        </span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) handleUploadMemberKtp(m.id, file);
                          }}
                        />
                      </label>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => startEditMember(m)}
                      className="p-1.5 text-slate-400 hover:text-blue-600 rounded-lg hover:bg-blue-50 transition"
                      title="Edit"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteMember(m.id)}
                      className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg hover:bg-red-50 transition"
                      title="Hapus"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                )
              )}
            </div>
          ) : (
            <p className="text-xs text-slate-500 mb-5">
              Belum ada anggota keluarga yang ditambahkan.
            </p>
          )}

          <form
            onSubmit={handleAddMember}
            className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3"
          >
            <p className="text-xs font-semibold text-slate-700">
              Tambah Anggota Keluarga
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                required
                value={newNama}
                onChange={(e) => setNewNama(e.target.value)}
                placeholder="Nama Lengkap"
                className="px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
              <input
                type="text"
                value={newNoKtp}
                onChange={(e) => setNewNoKtp(e.target.value)}
                placeholder="Nomor KTP / NIK (Opsional)"
                className="px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
              <select
                value={newStatus}
                onChange={(e) => setNewStatus(e.target.value)}
                className="px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="Kepala Keluarga">Kepala Keluarga</option>
                <option value="Istri">Istri</option>
                <option value="Anak">Anak</option>
                <option value="Orang Tua">Orang Tua</option>
                <option value="Saudara">Saudara</option>
                <option value="Lainnya">Lainnya</option>
              </select>
              <select
                value={newGender}
                onChange={(e) => setNewGender(e.target.value)}
                className="px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="Laki-laki">Laki-laki</option>
                <option value="Perempuan">Perempuan</option>
              </select>
              <input
                type="number"
                required
                min={0}
                max={120}
                value={newUmur}
                onChange={(e) => setNewUmur(e.target.value)}
                placeholder="Umur (tahun)"
                className="px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
              <select
                value={newStatusPerkawinan}
                onChange={(e) => setNewStatusPerkawinan(e.target.value)}
                className="px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="Belum Kawin">Belum Kawin</option>
                <option value="Kawin">Kawin</option>
                <option value="Cerai Hidup">Cerai Hidup</option>
                <option value="Cerai Mati">Cerai Mati</option>
              </select>
              <select
                value={newAgama}
                onChange={(e) => setNewAgama(e.target.value)}
                className="px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="Islam">Islam</option>
                <option value="Kristen">Kristen</option>
                <option value="Katolik">Katolik</option>
                <option value="Hindu">Hindu</option>
                <option value="Buddha">Buddha</option>
                <option value="Konghucu">Konghucu</option>
                <option value="Lainnya">Lainnya</option>
              </select>
            </div>
            <button
              type="submit"
              disabled={addingMember}
              className="inline-flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-xs font-medium px-3.5 py-2 rounded-lg transition"
            >
              {addingMember ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Plus className="w-3.5 h-3.5" />
              )}
              Tambah Anggota
            </button>
          </form>
        </section>
      </main>
    </div>
  );
}
