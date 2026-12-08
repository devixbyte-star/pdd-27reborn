# Panduan PDD Arsip - Dokumentasi 27

**Link arsip:** https://devixbyte-star.github.io/pdd-27reborn/
**Link pasang aplikasi:** https://devixbyte-star.github.io/pdd-27reborn/pasang.html

## Cara memakai
1. Buka link arsip, tekan **Masuk ke Arsip**.
2. Isi nama dan kata sandi tim (minta kepada pengurus).
3. Pilih bulan, lalu tekan **＋** pada tanggal yang sesuai.
4. Untuk merekap, buka bulannya lalu tekan **Unduh Rekap Bulanan (ZIP)**.

## Cara memasang di perangkat
| Perangkat | Langkah |
|---|---|
| iPhone / iPad | Safari > Bagikan > Tambah ke Layar Utama |
| Android | Chrome > menu ⋮ > Instal aplikasi |
| Windows / Linux | Chrome atau Edge > ikon instal di bilah alamat |
| Mac | Chrome/Edge: ikon instal. Safari: File > Tambahkan ke Dock |

## Untuk pengurus

### Mengaktifkan link (sekali saja)
Settings > Pages > Deploy from a branch > **main** dan **/ (root)** > Save.

### Menyambungkan arsip bersama (sekali saja)
Selama belum disambungkan, unggahan hanya tersimpan di perangkat masing-masing.

1. Daftar di https://supabase.com dan buat proyek baru.
2. Authentication > Users > Add user > Create new user
   - Email: `tim@dokumentasi27.app`
   - Password: kata sandi tim
   - Centang **Auto Confirm User**
3. SQL Editor > tempel seluruh isi `setup.sql` > Run.
4. Isi `url` (Project URL) dan `key` (Publishable key) di `config.js`, lalu Commit.
   **Jangan pernah memakai secret key**, dan jangan menulis kata sandi di repo ini.

File yang sudah terunggah sebelum tersambung bisa dipindahkan lewat tombol
**Pindahkan ke Arsip Bersama** di perangkat masing-masing.

### Membuat APK
1. Buka https://www.pwabuilder.com dan tempel link arsip.
2. Package for stores > Android > unduh, lalu ekstrak. Simpan file signing key.
3. Ganti nama file .apk menjadi `PDD-Arsip.apk`, unggah ke repo ini
   (Add file > Upload files). Tombol unduh APK muncul di halaman pemasangan.

### Batas paket gratis Supabase
1 GB penyimpanan, 5 GB transfer per bulan, 50 MB per file. Proyek dijeda jika
seminggu tidak dipakai. Unduh rekap tiap akhir bulan, lalu hapus file lama.

## Keamanan data
- Isi foto/video, gambar kecil, nama file, dan nama pengunggah dienkripsi (AES-256-GCM)
  di perangkat sebelum disimpan. Tanggal, jenis, ukuran, dan jenis perangkat tidak dienkripsi.
- Kuncinya dibuat dari kata sandi tim. **Jika kata sandi diganti atau lupa,
  file lama tidak bisa dibuka.** Unduh semua rekap sebelum mengganti sandi.
- File ZIP hasil unduhan tidak terenkripsi. Simpan di tempat aman.
- **Ingat saya di perangkat ini:** tidak perlu mengisi sandi lagi di perangkat itu.
  Jangan dicentang di HP pinjaman atau komputer umum. Tekan **Keluar** untuk menghapusnya.
