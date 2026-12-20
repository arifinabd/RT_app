import { describe, it, expect } from "vitest";
import {
  phoneToEmail,
  formatRupiah,
  isPengurusRole,
  calculateSaldoKas,
} from "./rt-helpers";

describe("rt-helpers", () => {
  describe("phoneToEmail", () => {
    it("strips non-digits and formats into warga email", () => {
      expect(phoneToEmail("0812-3456-7890")).toBe(
        "warga.081234567890@gmail.com"
      );
      expect(phoneToEmail("082210526042")).toBe("warga.082210526042@gmail.com");
    });
  });

  describe("formatRupiah", () => {
    it("formats numbers into IDR currency", () => {
      expect(formatRupiah(0)).toContain("0");
      expect(formatRupiah(2240000)).toContain("2.240.000");
    });
  });

  describe("isPengurusRole", () => {
    it("returns true for ketua_rt, sekretaris, and bendahara", () => {
      expect(isPengurusRole("ketua_rt")).toBe(true);
      expect(isPengurusRole("sekretaris")).toBe(true);
      expect(isPengurusRole("bendahara")).toBe(true);
    });

    it("returns false for warga, null, or undefined", () => {
      expect(isPengurusRole("warga")).toBe(false);
      expect(isPengurusRole(null)).toBe(false);
      expect(isPengurusRole(undefined)).toBe(false);
    });
  });

  describe("calculateSaldoKas", () => {
    it("calculates totalMasuk, totalKeluar, and saldo accurately", () => {
      const result = calculateSaldoKas([
        { tipe: "masuk", nominal: 2000000 },
        { tipe: "masuk", nominal: 240000 },
        { tipe: "keluar", nominal: 500000 },
      ]);
      expect(result).toEqual({
        totalMasuk: 2240000,
        totalKeluar: 500000,
        saldo: 1740000,
      });
    });

    it("handles empty transactions", () => {
      expect(calculateSaldoKas([])).toEqual({
        totalMasuk: 0,
        totalKeluar: 0,
        saldo: 0,
      });
    });
  });
});
