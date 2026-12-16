# Panduan DOKU27 Reborn - Dokumentasi 27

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

### Menyambungkan Google Drive (sekali saja, lebih mudah dari komputer)
Selama belum disambungkan, unggahan hanya tersimpan di perangkat masing-masing.

1. Buka https://script.google.com dengan akun Google tempat file ingin disimpan > **New project**.
2. Hapus isi editor, tempel seluruh isi `google-drive.gs`, lalu simpan.
3. Di kiri, **Services** > **+** > pilih **Drive API** > **Add**.
4. **Project Settings** (ikon roda gigi) > **Script properties** > **Add script property**
   - Property: `SANDI`
   - Value: kata sandi tim
5. Kembali ke **Editor**, pilih fungsi **siapkan** > **Run** > izinkan akses.
   Jika muncul "Google hasn't verified this app": **Advanced** > **Go to ... (unsafe)**.
   Peringatan itu muncul karena skrip buatan sendiri.
6. **Deploy** > **New deployment** > ikon roda gigi > **Web app**
   - Execute as: **Me**
   - Who has access: **Anyone**
7. **Deploy**, salin alamat **Web app** (berakhiran `/exec`).
8. Isikan ke `drive` di `config.js`, lalu Commit.

File tersimpan di Drive pada folder **DOKU27 Reborn - Dokumentasi 27**, per bulan.
Yang dihapus lewat aplikasi masuk ke Sampah Drive (bisa dipulihkan 30 hari).
File yang ditaruh langsung ke Drive tidak muncul di aplikasi.

File yang sudah terunggah sebelum tersambung bisa dipindahkan lewat tombol
**Pindahkan ke Google Drive** di perangkat masing-masing.

### Membuat APK
1. Buka https://www.pwabuilder.com dan tempel link arsip.
2. Package for stores > Android > unduh, lalu ekstrak. Simpan file signing key.
3. Ganti nama file .apk menjadi `PDD-Arsip.apk`, unggah ke repo ini
   (Add file > Upload files). Tombol unduh APK muncul di halaman pemasangan.

### Batas
Google Drive gratis 15 GB (berbagi dengan Gmail dan Google Foto). Maksimal 500 MB per file.
Video besar butuh waktu untuk diunggah dan dibuka; biarkan aplikasi tetap terbuka.

## Nota penjualan
Tombol **Nota Penjualan** di beranda untuk mencatat penjualan jasa atau hasil kemandirian:
nama pelanggan, rincian barang/jasa (jumlah x harga), total otomatis, status lunas, dan catatan.
Nota bisa dicetak atau disimpan sebagai PDF, disalin sebagai teks, diubah, dan dihapus.
Data tersimpan di berkas `nota.json` pada folder arsip di Google Drive. Berkas ini tidak dienkripsi.

**Memperbarui skrip Google (wajib sekali setelah fitur nota ditambahkan):**
1. Salin kode terbaru dari `google-drive.gs`, tempel menggantikan semua kode lama di Apps Script, lalu simpan.
2. Deploy > Kelola deployment > ikon pensil > Versi: **Versi baru** > Deploy. Alamat tidak berubah.

## Keamanan data
- **Di Google Drive file tidak dienkripsi oleh aplikasi**, agar bisa dilihat langsung di Drive.
  Keamanannya mengikuti akun Google pemilik: aktifkan verifikasi 2 langkah dan jangan bagikan foldernya.
- Sebelum tersambung ke Drive, file yang tersimpan di perangkat dienkripsi (AES-256-GCM).
- Kata sandi tim diperiksa oleh skrip di akun Google Anda. Mengganti nilai `SANDI`
  membuat semua perangkat harus masuk lagi. File di Drive tetap bisa dibuka.
- File ZIP hasil unduhan tidak terenkripsi. Simpan di tempat aman.
- **Ingat saya di perangkat ini:** tidak perlu mengisi sandi lagi di perangkat itu.
  Jangan dicentang di HP pinjaman atau komputer umum. Tekan **Keluar** untuk menghapusnya.

## Nama samaran
Untuk masuk, pengguna mengetik nama samarannya di kolom yang tersembunyi (seperti sandi).
Yang tersimpan di `config.js` hanya sidik jarinya (`kunciNama`), bukan namanya. Untuk menambah atau
mengganti nama, minta dibuatkan sidik jari baru. Ini pembatas ringan di tampilan aplikasi, bukan pengaman penuh.

## To-Do List (catatan hari ke depan)

Tombol **✅ To-Do** ada di beranda. Tugas langsung tersimpan di perangkat dan terkirim ke Google Drive otomatis saat ada sinyal, jadi tetap bisa dipakai tanpa jaringan. Tugas bisa diberi tanggal (Hari Ini, Besok, Lusa, Minggu Depan), dicentang, dan dihapus. Agar tugas dibagikan antar perangkat, tempel kode `google-drive.gs` terbaru di Apps Script lalu Deploy versi baru.

## Rekap Google Sheets

Tempel kode terbaru, simpan, lalu jalankan fungsi `sambungkanSheets` sekali dari editor Apps Script (beri izin Spreadsheet). Skrip membuat spreadsheet "DOKU27 Reborn - Rekap" di folder arsip dengan tab Unggahan, Nota, dan To-Do, lalu memperbaruinya otomatis tiap 5 menit. Isi tab adalah salinan baca-saja dan akan ditimpa pada rekap berikutnya. Untuk mematikan, jalankan `putuskanSheets`.

## To-Do tersambung ke Google Sheets

To-Do List aplikasi kini tersimpan di tab "To-Do" pada spreadsheet "DK 27S" (ID spreadsheet ada di `SHEET_TODO_BAWAAN` dalam skrip, atau Script property `TODO_SHEET_ID`). Akun pemilik skrip harus punya akses edit ke spreadsheet itu. Tugas yang ditulis langsung di Sheets muncul di aplikasi dalam sekitar 1 menit. Jangan mengubah urutan kolom atau nama tab.

## Hak akses per orang (nama dan sandi di Google Sheets)

1. Tempel `google-drive.gs` terbaru di Apps Script, lalu simpan.
2. Pilih fungsi **buatHakAkses** > **Run** > izinkan akses. Alamat spreadsheet **DOKU27 Hak Akses** muncul di log.
3. **Deploy > Kelola deployment > ✏️ > Versi baru > Deploy.**
4. Buka spreadsheet itu dan ketik **Nama** saja. **Sandi** acak dan centang **Aktif** terisi sendiri (sandi boleh diganti).

Perubahan berlaku dalam sekitar 1 menit. Menghapus centang Aktif atau mengganti sandi membuat orang itu harus masuk lagi.
Selama belum ada baris berisi nama dan sandi, login tetap memakai kata sandi bersama.
Jangan bagikan spreadsheet ini, karena sandinya tertulis apa adanya.

## Login dengan kata sandi bersama

Halaman masuk meminta **nama samaran** dan **kata sandi**. Satu kata sandi yang sama dipakai semua anggota tim. Kata sandi diperiksa oleh skrip Google (di server), tidak ditulis di GitHub atau di berkas aplikasi.

Mengatur atau mengganti kata sandi:
1. Buka proyek Apps Script, lalu di bagian paling atas kode cari baris `var SANDI_BAWAAN = '';`.
2. Ketik kata sandi baru di antara tanda kutip, misalnya `var SANDI_BAWAAN = 'sandi-baru-anda';`, lalu simpan.
3. **Deploy → Kelola deployment → ✏️ → Versi baru → Deploy.**

Sesi yang sudah masuk menjadi tidak sah setelah sandi diganti, jadi semua anggota diminta masuk lagi. Pilih sandi yang panjang dan jangan membagikan isi skrip. Setelah 30 kali salah dalam 10 menit, skrip menolak percobaan berikutnya sampai waktunya lewat (atau jalankan fungsi `bukaKunci`).
