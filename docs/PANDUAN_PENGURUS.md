# Panduan Penggunaan — Pengurus RT (Sekretaris & Bendahara)

Dokumen ini menjelaskan menu dan fitur yang dapat diakses oleh **Pengurus RT** selain Ketua RT, yaitu **Sekretaris** dan **Bendahara**, baik di Portal Warga maupun di **Admin Panel (`/admin`)**.

---

## 1. Akses Umum Pengurus di Admin Panel (`/admin`)
- **Dashboard Pengurus (`/admin`)**: Melihat ringkasan kas, jumlah warga, status surat, peminjaman aset, pengaduan, serta grafik demografi warga.
- **Notifikasi Lonceng**: Melihat ringkasan item yang perlu ditindaklanjuti (warga baru, surat pending, aduan aktif, pinjaman aset).

---

## 2. Profil & Daftar Warga (`/admin/warga`)
- Melihat direktori warga terverifikasi.
- Klik **Detail** pada warga untuk melihat:
  - Daftar anggota keluarga.
  - Dokumen sensitif (**No. KK, No. KTP/NIK, Foto KTP, Foto KK**) dengan tombol ikon mata (*lihat/sembunyikan*).
  - **Ubah Status Hunian** (`Warga Tetap` / `Kontrak / Kos`) — dilengkapi dialog konfirmasi.
- *(Catatan: Hak akses **Verifikasi Akun** dan **Ubah Jabatan/Role** hanya dimiliki oleh Ketua RT).*

---

## 3. Arus Kas (`/admin/kas`) & Ceklis Iuran (`/admin/iuran`)
*(Fitur utama **Bendahara**)*
- **Arus Kas**: Mencatat pemasukan dan pengeluaran kas RT, upload foto bukti/nota, menghapus transaksi, serta **Ekspor CSV** dan **Cetak PDF**.
- **Ceklis Iuran**: Mengatur nominal iuran per bulan, mencentang pembayaran iuran warga per individu maupun **Ceklis Massal per Bulan** (otomatis masuk ke Arus Kas).

---

## 4. Surat Menyurat (`/admin/surat`)
*(Fitur utama **Sekretaris**)*
- Mengelola pengajuan surat warga, menyetujui/menolak permohonan, serta mencetak surat resmi dalam format **A4 Portrait (Cetak / PDF)**.

---

## 5. Aset, Pengaduan, Agenda, Pengumuman & Chat
- **Aset & Inventaris (`/admin/aset`)**: Menambah/menghapus inventaris RT serta menyetujui/menyelesaikan peminjaman aset warga.
- **Pengaduan (`/admin/pengaduan`)**: Memantau laporan warga dan memperbarui status tindak lanjut (**Proses** / **Selesai**).
- **Agenda & Absensi (`/admin/agenda`)**: Membuat jadwal kegiatan RT dan mencetak lembar daftar hadir.
- **Pengumuman (`/admin/pengumuman`)**: Menerbitkan, menyematkan (*Pin*), atau menghapus pengumuman RT.
- **Chat Warga (`/admin/chat`)**: Berkomunikasi dengan warga secara real-time di semua channel.
