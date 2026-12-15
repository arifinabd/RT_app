import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import AdminShell from "@/components/AdminShell";

export const instant = false;

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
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
    ["ketua_rt", "bendahara", "sekretaris"].includes(profile.role);

  if (!isPengurus) {
    redirect("/");
  }

  return <AdminShell nama={profile?.nama || "Pengurus"}>{children}</AdminShell>;
}
