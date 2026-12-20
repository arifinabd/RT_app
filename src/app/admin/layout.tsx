import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import AdminShell from "@/components/AdminShell";

async function AdminGuard({ children }: { children: React.ReactNode }) {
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
    .select("nama, role")
    .eq("id", user.id)
    .single();

  const isPengurus =
    profile?.role &&
    ["ketua_rt", "bendahara", "sekretaris", "developer"].includes(profile.role);

  if (!isPengurus) {
    redirect("/");
  }

  return (
    <AdminShell nama={profile?.nama || "Pengurus"} role={profile?.role || "warga"}>
      {children}
    </AdminShell>
  );
}

export const instant = false;

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 flex items-center justify-center text-sm text-slate-500">
          Memuat panel admin...
        </div>
      }
    >
      <AdminGuard>{children}</AdminGuard>
    </Suspense>
  );
}
