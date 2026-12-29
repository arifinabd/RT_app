"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { History, Loader2 } from "lucide-react";

type AuditLog = {
  id: string;
  aksi: string;
  detail: string;
  created_at: string;
  profiles?: { nama: string; role: string } | null;
};

export default function AuditPage() {
  const supabase = createClient();
  const [loading, setLoading] = useState(true);
  const [logs, setLogs] = useState<AuditLog[]>([]);

  useEffect(() => {
    async function load() {
      const { data } = await supabase
        .from("audit_logs")
        .select("*, profiles(nama, role)")
        .order("created_at", { ascending: false })
        .limit(100);

      if (data) setLogs(data as AuditLog[]);
      setLoading(false);
    }
    load();
  }, [supabase]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100">
      <div className="p-4 flex items-center gap-2 font-semibold text-sm text-slate-900">
        <History className="w-4 h-4 text-blue-600" />
        Log Aktivitas Petugas ({logs.length})
      </div>

      {logs.map((log) => (
        <div
          key={log.id}
          className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
        >
          <div className="space-y-0.5">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-bold text-slate-900">
                {log.profiles?.nama || "Pengurus"}
              </span>
              {log.profiles?.role && (
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 uppercase">
                  {log.profiles.role.replace("_", " ")}
                </span>
              )}
              <span className="text-xs font-semibold text-blue-700">
                • {log.aksi}
              </span>
            </div>
            <p className="text-xs text-slate-600">{log.detail}</p>
          </div>

          <span className="text-[11px] text-slate-400 shrink-0">
            {new Date(log.created_at).toLocaleString("id-ID", {
              day: "numeric",
              month: "short",
              year: "numeric",
              hour: "2-digit",
              minute: "2-digit",
            })}
          </span>
        </div>
      ))}

      {logs.length === 0 && (
        <div className="p-8 text-center text-sm text-slate-500">
          Belum ada catatan aktivitas petugas.
        </div>
      )}
    </div>
  );
}
