"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import {
  ArrowLeft,
  Megaphone,
  Pin,
  Plus,
  Trash2,
  Loader2,
  Calendar,
} from "lucide-react";

type Announcement = {
  id: string;
  judul: string;
  isi: string;
  is_pinned: boolean;
  created_at: string;
  profiles?: { nama: string } | null;
};

export default function PengumumanPage() {
  const router = useRouter();
  const pathname = usePathname();
  const isAdmin = pathname.startsWith("/admin");
  const supabase = createClient();

  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);
  const [myRole, setMyRole] = useState<string>("warga");
  const [list, setList] = useState<Announcement[]>([]);

  const [judul, setJudul] = useState("");
  const [isi, setIsi] = useState("");
  const [isPinned, setIsPinned] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const canManage = myRole === "ketua_rt" || myRole === "sekretaris";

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
        .from("announcements")
        .select("*, profiles(nama)")
        .order("is_pinned", { ascending: false })
        .order("created_at", { ascending: false });

      if (data) setList(data as Announcement[]);
      setLoading(false);
    }

    load();
  }, [router, supabase]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!userId || !judul.trim() || !isi.trim()) return;

    setSubmitting(true);
    const { data, error } = await supabase
      .from("announcements")
      .insert({
        judul: judul.trim(),
        isi: isi.trim(),
        is_pinned: isPinned,
        created_by: userId,
      })
      .select("*, profiles(nama)")
      .single();

    if (error) {
      alert("Gagal membuat pengumuman: " + error.message);
    } else if (data) {
      const updated = [data as Announcement, ...list].sort(
        (a, b) => Number(b.is_pinned) - Number(a.is_pinned)
      );
      setList(updated);
      setJudul("");
      setIsi("");
      setIsPinned(false);
    }
    setSubmitting(false);
  }

  async function handleDelete(id: string) {
    if (!confirm("Hapus pengumuman ini?")) return;
    const { error } = await supabase.from("announcements").delete().eq("id", id);
    if (!error) {
      setList((prev) => prev.filter((item) => item.id !== id));
    }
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
        <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
          <div className="max-w-3xl mx-auto px-4 py-3 flex items-center gap-3">
            <Link
              href="/"
              className="p-2 -ml-2 rounded-lg hover:bg-slate-100 text-slate-600"
            >
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <div>
              <h1 className="font-bold text-slate-900">Pengumuman RT</h1>
              <p className="text-xs text-slate-500">
                Informasi resmi dari Ketua RT & pengurus
              </p>
            </div>
          </div>
        </header>
      )}

      <main className="max-w-3xl mx-auto px-4 py-6 space-y-6">
        {canManage && (
          <form
            onSubmit={handleCreate}
            className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3"
          >
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <Megaphone className="w-4 h-4 text-amber-600" />
              Buat Pengumuman Baru
            </div>
            <input
              type="text"
              required
              value={judul}
              onChange={(e) => setJudul(e.target.value)}
              placeholder="Judul pengumuman (contoh: Kerja Bakti Minggu Ini)"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
            <textarea
              required
              rows={3}
              value={isi}
              onChange={(e) => setIsi(e.target.value)}
              placeholder="Tulis isi pengumuman secara lengkap..."
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
            <div className="flex items-center justify-between flex-wrap gap-3">
              <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isPinned}
                  onChange={(e) => setIsPinned(e.target.checked)}
                  className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                />
                Sematkan di paling atas (Penting)
              </label>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-medium px-4 py-2 rounded-lg transition"
              >
                {submitting ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Plus className="w-3.5 h-3.5" />
                )}
                Terbitkan
              </button>
            </div>
          </form>
        )}

        <div className="space-y-3">
          {list.map((item) => (
            <article
              key={item.id}
              className={`bg-white rounded-2xl border p-5 space-y-2 ${
                item.is_pinned ? "border-amber-300 bg-amber-50/30" : "border-slate-200"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  {item.is_pinned && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                      <Pin className="w-3 h-3" />
                      Penting
                    </span>
                  )}
                  <h2 className="font-bold text-slate-900 text-base">
                    {item.judul}
                  </h2>
                </div>
                {canManage && (
                  <button
                    type="button"
                    onClick={() => handleDelete(item.id)}
                    className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg hover:bg-red-50 transition shrink-0"
                    title="Hapus pengumuman"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>

              <p className="text-sm text-slate-700 whitespace-pre-line leading-relaxed">
                {item.isi}
              </p>

              <div className="pt-2 flex items-center gap-3 text-xs text-slate-400">
                <span className="inline-flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" />
                  {new Date(item.created_at).toLocaleDateString("id-ID", {
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                  })}
                </span>
                {item.profiles?.nama && <span>• Oleh {item.profiles.nama}</span>}
              </div>
            </article>
          ))}

          {list.length === 0 && (
            <div className="text-center py-12 bg-white rounded-2xl border border-slate-200 text-sm text-slate-500">
              Belum ada pengumuman dari RT.
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
