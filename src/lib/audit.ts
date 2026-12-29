import { createClient } from "@/lib/supabase/client";

export async function logAudit(aksi: string, detail: string) {
  try {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    await supabase.from("audit_logs").insert({
      actor_id: user.id,
      aksi,
      detail,
    });
  } catch {
    // Abaikan error audit agar tidak mengganggu alur utama
  }
}
