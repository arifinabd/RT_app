"use client";

import { Download } from "lucide-react";

type DemografiRow = {
  kategori: string;
  label: string;
  jumlah: number;
  persentase: number;
};

export default function DownloadDemografiButton({
  rows,
}: {
  rows: DemografiRow[];
}) {
  function handleDownload() {
    const header = "Kategori,Label,Jumlah,Persentase (%)\n";
    const csv = rows
      .map((r) => `"${r.kategori}","${r.label}",${r.jumlah},${r.persentase}%`)
      .join("\n");

    const blob = new Blob([header + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `demografi-warga-rt-${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <button
      type="button"
      onClick={handleDownload}
      className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition"
    >
      <Download className="w-3.5 h-3.5" />
      Unduh Demografi (CSV)
    </button>
  );
}
