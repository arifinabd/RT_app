export function phoneToEmail(phone: string): string {
  const cleaned = phone.replace(/\D/g, "");
  return `warga.${cleaned}@gmail.com`;
}

export function formatRupiah(num: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(num);
}

export function isPengurusRole(role?: string | null): boolean {
  return !!role && ["ketua_rt", "sekretaris", "bendahara"].includes(role);
}

export function calculateSaldoKas(
  transactions: Array<{ tipe: string; nominal: number }>
): { totalMasuk: number; totalKeluar: number; saldo: number } {
  const totalMasuk = transactions
    .filter((t) => t.tipe === "masuk")
    .reduce((acc, t) => acc + Number(t.nominal), 0);
  const totalKeluar = transactions
    .filter((t) => t.tipe === "keluar")
    .reduce((acc, t) => acc + Number(t.nominal), 0);

  return {
    totalMasuk,
    totalKeluar,
    saldo: totalMasuk - totalKeluar,
  };
}
