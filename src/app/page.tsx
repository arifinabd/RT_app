import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import {
  FileText,
  Megaphone,
  Wallet,
  Users,
  MessageCircle,
  LogOut,
  ShieldCheck,
  Clock,
  UserCog,
} from "lucide-react";

async function UserStatusSection() {
  await connection();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  if (profile && !profile.is_verified) {
    return (
      <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-3">
        <Clock className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
        <div>
          <h2 className="text-sm font-semibold text-amber-900">
            Menunggu Verifikasi Ketua RT
          </h2>
          <p className="text-xs text-amber-700 mt-0.5">
            Akun Anda sudah terdaftar, namun beberapa fitur penuh akan aktif
            setelah diverifikasi oleh pengurus RT.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center gap-3">
      <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0" />
      <p className="text-sm text-emerald-900">
        Selamat datang,{" "}
        <span className="font-semibold">{profile?.nama || "Warga"}</span>
        {profile?.blok_rumah ? ` (${profile.blok_rumah})` : ""}! Akun Anda sudah
        terverifikasi.
      </p>
    </div>
  );
}

export default function DashboardPage() {
  async function handleLogout() {
    "use server";
    const supabaseServer = await createClient();
    await supabaseServer.auth.signOut();
    redirect("/login");
  }

  const menus = [
    {
      title: "Profil & Data Keluarga",
      desc: "Lengkapi alamat, data anggota keluarga, serta foto KTP & KK.",
      href: "/profil",
      icon: UserCog,
      color: "bg-slate-100 text-slate-700",
    },
    {
      title: "Surat Menyurat",
      desc: "Ajukan surat pengantar nikah, domisili, SKTM, dll.",
      href: "/surat",
      icon: FileText,
      color: "bg-blue-50 text-blue-600",
    },
    {
      title: "Pengumuman RT",
      desc: "Info resmi dari Ketua RT, kerja bakti & jadwal ronda.",
      href: "/pengumuman",
      icon: Megaphone,
      color: "bg-amber-50 text-amber-600",
    },
    {
      title: "Kas & Keuangan",
      desc: "Transparansi pemasukan iuran & pengeluaran RT.",
      href: "/kas",
      icon: Wallet,
      color: "bg-emerald-50 text-emerald-600",
    },
    {
      title: "Daftar Warga",
      desc: "Direktori warga & pengurus RT.",
      href: "/warga",
      icon: Users,
      color: "bg-purple-50 text-purple-600",
    },
    {
      title: "Chat Warga",
      desc: "Ruang diskusi & interaksi antar warga secara real-time.",
      href: "/chat",
      icon: MessageCircle,
      color: "bg-rose-50 text-rose-600",
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-emerald-600 text-white font-bold flex items-center justify-center">
              RT
            </div>
            <div>
              <h1 className="font-bold text-slate-900 leading-tight">
                Portal Warga RT
              </h1>
              <p className="text-xs text-slate-500">Layanan Digital Warga</p>
            </div>
          </div>

          <form action={handleLogout}>
            <button
              type="submit"
              className="flex items-center gap-1.5 text-sm text-slate-600 hover:text-red-600 px-3 py-1.5 rounded-lg hover:bg-red-50 transition"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Keluar</span>
            </button>
          </form>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-6 space-y-6">
        <Suspense
          fallback={
            <div className="h-16 rounded-xl bg-slate-200/70 animate-pulse" />
          }
        >
          <UserStatusSection />
        </Suspense>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {menus.map((menu) => {
            const Icon = menu.icon;
            return (
              <Link
                key={menu.href}
                href={menu.href}
                className="bg-white p-5 rounded-2xl border border-slate-200 hover:border-emerald-400 hover:shadow-sm transition flex items-start gap-4"
              >
                <div className={`p-3 rounded-xl shrink-0 ${menu.color}`}>
                  <Icon className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="font-semibold text-slate-900">{menu.title}</h3>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                    {menu.desc}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      </main>
    </div>
  );
}
