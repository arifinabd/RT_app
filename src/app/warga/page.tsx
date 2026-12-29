"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { logAudit } from "@/lib/audit";
import {
  ArrowLeft,
  Search,
  ShieldCheck,
  Clock,
  CheckCircle2,
  XCircle,
  Loader2,
  Home,
  Phone,
  Users,
  FileImage,
  Eye,
  EyeOff,
  MessageCircle,
} from "lucide-react";

function formatWaLink(phone: string) {
  const digits = phone.replace(/\D/g, "");
  const normalized = digits.startsWith("0") ? "62" + digits.slice(1) : digits;
  return `https://wa.me/${normalized}`;
}

type Profile = {
  id: string;
  nama: string;
  no_hp: string;
  no_kk: string | null;
  no_ktp: string | null;
  blok_rumah: string | null;
  alamat_rumah: string | null;
  jumlah_keluarga: number | null;
  status_hunian: string | null;
  status_keaktifan?: string | null;
  role: string;
  is_verified: boolean;
  foto_ktp_url: string | null;
  foto_kk_url: string | null;
};

type FamilyMember = {
  id: string;
  profile_id: string;
  nama: string;
  status_di_rumah: string;
  umur: number | null;
  jenis_kelamin: string | null;
  no_ktp: string | null;
};

export default function WargaPage() {
  const router = useRouter();
  const pathname = usePathname();
  const isAdmin = pathname.startsWith("/admin");
  const supabase = createClient();

  const [loading, setLoading] = useState(true);
  const [myRole, setMyRole] = useState<string>("warga");
  const [wargaList, setWargaList] = useState<Profile[]>([]);
  const [search, setSearch] = useState("");
  const [filterVerified, setFilterVerified] = useState("semua");
  const [filterHunian, setFilterHunian] = useState("semua");
  const [tabStatus, setTabStatus] = useState<"aktif" | "arsip">("aktif");
  const [showSensitive, setShowSensitive] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [selectedWarga, setSelectedWarga] = useState<Profile | null>(null);
  const [familyMap, setFamilyMap] = useState<Record<string, FamilyMember[]>>({});

  useEffect(() => {
    async function loadWarga() {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.push("/login");
        return;
      }

      const { data: myProfile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .single();

      if (myProfile?.role) {
        setMyRole(myProfile.role);
      }

      const { data: profiles } = await supabase
        .from("profiles")
        .select("*")
        .order("is_verified", { ascending: true })
        .order("nama", { ascending: true });

      if (profiles) {
        setWargaList(profiles);
      }

      const { data: members } = await supabase
        .from("family_members")
        .select("id, profile_id, nama, status_di_rumah, umur, jenis_kelamin, no_ktp")
        .order("nama", { ascending: true });

      if (members) {
        const grouped: Record<string, FamilyMember[]> = {};
        for (const m of members as FamilyMember[]) {
          if (!grouped[m.profile_id]) grouped[m.profile_id] = [];
          grouped[m.profile_id].push(m);
        }
        setFamilyMap(grouped);
      }

      setLoading(false);
    }

    loadWarga();
  }, [router, supabase]);

  const isKetuaRt = myRole === "ketua_rt" || myRole === "developer";
  const isPengurus = ["ketua_rt", "sekretaris", "bendahara", "developer"].includes(myRole);

  async function toggleVerify(warga: Profile) {
    if (!isKetuaRt) return;
    setUpdatingId(warga.id);

    const newStatus = !warga.is_verified;
    const { error } = await supabase
      .from("profiles")
      .update({ is_verified: newStatus })
      .eq("id", warga.id);

    if (!error) {
      setWargaList((prev) =>
        prev.map((w) => (w.id === warga.id ? { ...w, is_verified: newStatus } : w))
      );
      if (selectedWarga?.id === warga.id) {
        setSelectedWarga({ ...selectedWarga, is_verified: newStatus });
      }
      await logAudit(
        newStatus ? "Verifikasi Warga" : "Cabut Verifikasi Warga",
        `${warga.nama} (${warga.blok_rumah || "-"})`
      );
    } else {
      alert("Gagal mengubah status verifikasi: " + error.message);
    }

    setUpdatingId(null);
  }

  async function handleChangeRole(warga: Profile, newRole: string) {
    if (!isKetuaRt || newRole === warga.role) return;
    const roleLabels: Record<string, string> = {
      warga: "Warga",
      ketua_rt: "Ketua RT",
      sekretaris: "Sekretaris",
      bendahara: "Bendahara",
    };
    const confirmed = window.confirm(
      `Yakin ingin mengubah jabatan ${warga.nama} menjadi ${roleLabels[newRole] || newRole}?`
    );
    if (!confirmed) return;

    setUpdatingId(warga.id);

    const { error } = await supabase
      .from("profiles")
      .update({ role: newRole })
      .eq("id", warga.id);

    if (!error) {
      setWargaList((prev) =>
        prev.map((w) => (w.id === warga.id ? { ...w, role: newRole } : w))
      );
      if (selectedWarga?.id === warga.id) {
        setSelectedWarga({ ...selectedWarga, role: newRole });
      }
      await logAudit(
        "Ubah Jabatan",
        `${warga.nama} diubah menjadi ${roleLabels[newRole] || newRole}`
      );
    } else {
      alert("Gagal mengubah jabatan: " + error.message);
    }
    setUpdatingId(null);
  }

  async function handleChangeStatusHunian(warga: Profile, newStatus: string) {
    if (!isPengurus || newStatus === (warga.status_hunian || "tetap")) return;
    const label = newStatus === "kontrak" ? "Kontrak / Kos" : "Warga Tetap";
    const confirmed = window.confirm(
      `Yakin ingin mengubah status hunian ${warga.nama} menjadi ${label}?`
    );
    if (!confirmed) return;

    setUpdatingId(warga.id);
    const { error } = await supabase
      .from("profiles")
      .update({ status_hunian: newStatus })
      .eq("id", warga.id);

    if (!error) {
      setWargaList((prev) =>
        prev.map((w) =>
          w.id === warga.id ? { ...w, status_hunian: newStatus } : w
        )
      );
      if (selectedWarga?.id === warga.id) {
        setSelectedWarga({ ...selectedWarga, status_hunian: newStatus });
      }
    } else {
      alert("Gagal mengubah status hunian: " + error.message);
    }
    setUpdatingId(null);
  }

  async function handleChangeKeaktifan(warga: Profile, newStatus: string) {
    if (!isKetuaRt || newStatus === (warga.status_keaktifan || "aktif")) return;
    const labels: Record<string, string> = {
      aktif: "Aktif",
      pindah: "Pindah",
      meninggal: "Meninggal",
    };
    const confirmed = window.confirm(
      `Ubah status keaktifan ${warga.nama} menjadi ${labels[newStatus] || newStatus}?`
    );
    if (!confirmed) return;

    setUpdatingId(warga.id);
    const { error } = await supabase
      .from("profiles")
      .update({ status_keaktifan: newStatus })
      .eq("id", warga.id);

    if (!error) {
      setWargaList((prev) =>
        prev.map((w) =>
          w.id === warga.id ? { ...w, status_keaktifan: newStatus } : w
        )
      );
      if (selectedWarga?.id === warga.id) {
        setSelectedWarga({ ...selectedWarga, status_keaktifan: newStatus });
      }
    } else {
      alert("Gagal mengubah status keaktifan: " + error.message);
    }
    setUpdatingId(null);
  }

  const filtered = wargaList.filter((w) => {
    if (w.role === "developer") return false;
    const keaktifan = w.status_keaktifan || "aktif";
    if (!isKetuaRt && keaktifan !== "aktif") return false;
    if (isKetuaRt && tabStatus === "aktif" && keaktifan !== "aktif") return false;
    if (isKetuaRt && tabStatus === "arsip" && keaktifan === "aktif") return false;
    if (!isKetuaRt && !w.is_verified) return false;
    if (isKetuaRt && filterVerified === "verified" && !w.is_verified) return false;
    if (isKetuaRt && filterVerified === "pending" && w.is_verified) return false;
    if (filterHunian !== "semua" && (w.status_hunian || "tetap") !== filterHunian)
      return false;

    const q = search.toLowerCase();
    return (
      w.nama.toLowerCase().includes(q) ||
      (w.blok_rumah || "").toLowerCase().includes(q)
    );
  });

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
          <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Link
                href="/"
                className="p-2 -ml-2 rounded-lg hover:bg-slate-100 text-slate-600"
              >
                <ArrowLeft className="w-5 h-5" />
              </Link>
              <div>
                <h1 className="font-bold text-slate-900">Daftar Warga</h1>
                <p className="text-xs text-slate-500">
                  {isKetuaRt
                    ? "Kelola & verifikasi data warga RT"
                    : "Direktori warga terverifikasi"}
                </p>
              </div>
            </div>
            <span className="text-xs font-medium bg-slate-100 text-slate-700 px-2.5 py-1 rounded-full">
              {filtered.length} Warga
            </span>
          </div>
        </header>
      )}

      <main className="max-w-4xl mx-auto px-4 py-6 space-y-4">
        {isKetuaRt && (
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setTabStatus("aktif")}
              className={`px-4 py-2 rounded-xl text-xs font-semibold transition ${
                tabStatus === "aktif"
                  ? "bg-emerald-600 text-white"
                  : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
              }`}
            >
              Warga Aktif
            </button>
            <button
              type="button"
              onClick={() => setTabStatus("arsip")}
              className={`px-4 py-2 rounded-xl text-xs font-semibold transition ${
                tabStatus === "arsip"
                  ? "bg-slate-800 text-white"
                  : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
              }`}
            >
              Arsip (Pindah / Meninggal)
            </button>
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama warga atau blok rumah..."
              className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <select
            value={filterHunian}
            onChange={(e) => setFilterHunian(e.target.value)}
            className="px-3 py-2.5 bg-white border border-slate-200 rounded-xl text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            <option value="semua">Semua Hunian</option>
            <option value="tetap">Warga Tetap</option>
            <option value="kontrak">Kontrak / Kos</option>
          </select>

          {isKetuaRt && (
            <select
              value={filterVerified}
              onChange={(e) => setFilterVerified(e.target.value)}
              className="px-3 py-2.5 bg-white border border-slate-200 rounded-xl text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              <option value="semua">Semua Status</option>
              <option value="verified">Terverifikasi</option>
              <option value="pending">Menunggu Verifikasi</option>
            </select>
          )}
        </div>

        <div className="grid grid-cols-1 gap-3">
          {filtered.map((warga) => (
            <div
              key={warga.id}
              className="bg-white p-4 rounded-2xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="font-semibold text-slate-900">{warga.nama}</h2>
                  {warga.role !== "warga" && (
                    <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 uppercase">
                      {warga.role.replace("_", " ")}
                    </span>
                  )}
                  {warga.is_verified ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700">
                      <ShieldCheck className="w-3 h-3" />
                      Terverifikasi
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full bg-amber-50 text-amber-700">
                      <Clock className="w-3 h-3" />
                      Menunggu Verifikasi
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-4 text-xs text-slate-500 flex-wrap">
                  <span className="inline-flex items-center gap-1">
                    <Home className="w-3.5 h-3.5" />
                    {warga.blok_rumah || "Blok belum diisi"}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Users className="w-3.5 h-3.5" />
                    {(familyMap[warga.id]?.length || 0) + 1} org
                  </span>
                  {isKetuaRt && (
                    <a
                      href={formatWaLink(warga.no_hp)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 px-2 py-0.5 rounded-full font-medium transition"
                      title="Chat via WhatsApp"
                    >
                      <MessageCircle className="w-3 h-3" />
                      {warga.no_hp}
                    </a>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setSelectedWarga(warga)}
                  className="text-xs font-medium px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 transition"
                >
                  Detail
                </button>
                {isKetuaRt && (
                  <button
                    type="button"
                    disabled={updatingId === warga.id}
                    onClick={() => toggleVerify(warga)}
                    className={`inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg transition disabled:opacity-50 ${
                      warga.is_verified
                        ? "bg-red-50 text-red-700 hover:bg-red-100"
                        : "bg-emerald-600 text-white hover:bg-emerald-700"
                    }`}
                  >
                    {updatingId === warga.id ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : warga.is_verified ? (
                      <>
                        <XCircle className="w-3.5 h-3.5" />
                        Cabut
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Verifikasi
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>
          ))}

          {filtered.length === 0 && (
            <div className="text-center py-12 bg-white rounded-2xl border border-slate-200 text-sm text-slate-500">
              Tidak ada data warga yang cocok.
            </div>
          )}
        </div>
      </main>

      {/* Modal Detail Warga */}
      {selectedWarga && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-lg text-slate-900">
                Detail Warga
              </h3>
              <button
                type="button"
                onClick={() => setSelectedWarga(null)}
                className="text-sm text-slate-500 hover:text-slate-800"
              >
                Tutup
              </button>
            </div>

            <div className="space-y-2 text-sm">
              <p>
                <span className="text-slate-500">Nama:</span>{" "}
                <span className="font-medium">{selectedWarga.nama}</span>
              </p>
              <p>
                <span className="text-slate-500">No. HP:</span>{" "}
                <span className="font-medium">{selectedWarga.no_hp}</span>
              </p>
              {isPengurus && (
                <>
                  <p className="flex items-center gap-2">
                    <span className="text-slate-500">No. KK:</span>{" "}
                    <span className="font-medium font-mono">
                      {selectedWarga.no_kk
                        ? showSensitive
                          ? selectedWarga.no_kk
                          : "••••••••••••••••"
                        : "-"}
                    </span>
                    {selectedWarga.no_kk && (
                      <button
                        type="button"
                        onClick={() => setShowSensitive(!showSensitive)}
                        className="p-1 text-slate-400 hover:text-slate-700 rounded"
                        title={showSensitive ? "Sembunyikan" : "Tampilkan"}
                      >
                        {showSensitive ? (
                          <EyeOff className="w-3.5 h-3.5" />
                        ) : (
                          <Eye className="w-3.5 h-3.5" />
                        )}
                      </button>
                    )}
                  </p>
                  <p className="flex items-center gap-2">
                    <span className="text-slate-500">No. KTP:</span>{" "}
                    <span className="font-medium font-mono">
                      {selectedWarga.no_ktp
                        ? showSensitive
                          ? selectedWarga.no_ktp
                          : "••••••••••••••••"
                        : "-"}
                    </span>
                  </p>
                </>
              )}
              <p>
                <span className="text-slate-500">Blok / Alamat:</span>{" "}
                <span className="font-medium">
                  {selectedWarga.blok_rumah || "-"} /{" "}
                  {selectedWarga.alamat_rumah || "-"}
                </span>
              </p>

              <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-3">
                <span className="text-slate-600 font-medium">
                  Status Hunian:
                </span>
                {isPengurus ? (
                  <select
                    value={selectedWarga.status_hunian || "tetap"}
                    disabled={updatingId === selectedWarga.id}
                    onChange={(e) =>
                      handleChangeStatusHunian(selectedWarga, e.target.value)
                    }
                    className="px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="tetap">Warga Tetap</option>
                    <option value="kontrak">Kontrak / Kos</option>
                  </select>
                ) : (
                  <span className="font-medium text-slate-800">
                    {selectedWarga.status_hunian === "kontrak"
                      ? "Kontrak / Kos"
                      : "Warga Tetap"}
                  </span>
                )}
              </div>

              {isKetuaRt && (
                <>
                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-3">
                    <span className="text-slate-600 font-medium">
                      Status Keaktifan:
                    </span>
                    <select
                      value={selectedWarga.status_keaktifan || "aktif"}
                      disabled={updatingId === selectedWarga.id}
                      onChange={(e) =>
                        handleChangeKeaktifan(selectedWarga, e.target.value)
                      }
                      className="px-3 py-1.5 border border-slate-300 rounded-lg text-xs font-semibold bg-white"
                    >
                      <option value="aktif">Aktif</option>
                      <option value="pindah">Pindah</option>
                      <option value="meninggal">Meninggal</option>
                    </select>
                  </div>

                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-3">
                  <span className="text-slate-600 font-medium">
                    Jabatan / Role:
                  </span>
                  <select
                    value={selectedWarga.role}
                    disabled={updatingId === selectedWarga.id}
                    onChange={(e) =>
                      handleChangeRole(selectedWarga, e.target.value)
                    }
                    className="px-3 py-1.5 border border-slate-300 rounded-lg text-xs font-semibold bg-white"
                  >
                    <option value="warga">Warga</option>
                    <option value="sekretaris">Sekretaris</option>
                    <option value="bendahara">Bendahara</option>
                    <option value="ketua_rt">Ketua RT</option>
                  </select>
                </div>
                </>
              )}
            </div>

            {/* Anggota Keluarga */}
            <div className="pt-2 border-t border-slate-100 space-y-2">
              <p className="text-xs font-semibold text-slate-700">
                Anggota Keluarga ({(familyMap[selectedWarga.id] || []).length})
              </p>
              {(familyMap[selectedWarga.id] || []).length === 0 ? (
                <p className="text-xs text-slate-400">
                  Belum ada data anggota keluarga.
                </p>
              ) : (
                <div className="space-y-1.5">
                  {(familyMap[selectedWarga.id] || []).map((m) => (
                    <div
                      key={m.id}
                      className="flex items-center justify-between text-xs bg-slate-50 px-3 py-2 rounded-lg"
                    >
                      <div>
                        <span className="font-medium text-slate-800">
                          {m.nama}
                        </span>
                        <span className="text-slate-400 ml-1.5">
                          ({m.status_di_rumah})
                        </span>
                        {isPengurus && m.no_ktp && (
                          <span className="block text-[11px] text-slate-500 font-mono">
                            NIK: {showSensitive ? m.no_ktp : "••••••••••••••••"}
                          </span>
                        )}
                      </div>
                      <span className="text-slate-500">
                        {m.umur ? `${m.umur} th` : "-"}
                        {m.jenis_kelamin ? ` • ${m.jenis_kelamin}` : ""}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {isPengurus && (
              <div className="grid grid-cols-2 gap-3 pt-2">
              <div className="border border-slate-200 rounded-xl p-2 text-center">
                <p className="text-xs font-medium text-slate-600 mb-1.5 flex items-center justify-center gap-1">
                  <FileImage className="w-3.5 h-3.5" /> KTP
                </p>
                {selectedWarga.foto_ktp_url ? (
                  <a
                    href={selectedWarga.foto_ktp_url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <img
                      src={selectedWarga.foto_ktp_url}
                      alt="KTP"
                      className="w-full h-28 object-cover rounded-lg"
                    />
                  </a>
                ) : (
                  <p className="text-xs text-slate-400 py-8">Belum upload</p>
                )}
              </div>

              <div className="border border-slate-200 rounded-xl p-2 text-center">
                <p className="text-xs font-medium text-slate-600 mb-1.5 flex items-center justify-center gap-1">
                  <FileImage className="w-3.5 h-3.5" /> KK
                </p>
                {selectedWarga.foto_kk_url ? (
                  <a
                    href={selectedWarga.foto_kk_url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <img
                      src={selectedWarga.foto_kk_url}
                      alt="KK"
                      className="w-full h-28 object-cover rounded-lg"
                    />
                  </a>
                ) : (
                  <p className="text-xs text-slate-400 py-8">Belum upload</p>
                )}
              </div>
            </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
