# PDD Arsip - Dokumentasi 27

## 1. Siapkan penyimpanan bersama (sekali saja)
1. Daftar di https://supabase.com lalu buat proyek baru.
2. Menu Authentication > Users > Add user > Create new user
   - Email: tim@dokumentasi27.app
   - Password: kata sandi tim Anda
   - Centang "Auto Confirm User"
3. Menu SQL Editor > New query > tempel seluruh isi setup.sql > Run.
4. Salin Project URL dan Publishable key (Project Settings > API Keys),
   lalu isikan ke config.js. Jangan pernah memakai secret key.

## 2. Pasang
Seret folder ini ke tab Deploys situs Netlify Anda.

## Tautan untuk dibagikan
- Arsip:     https://NAMA-SITUS.netlify.app/
- Pemasangan: https://NAMA-SITUS.netlify.app/pasang.html

## Batas paket gratis Supabase
1 GB penyimpanan, 5 GB transfer per bulan, 50 MB per file.
Proyek dijeda jika seminggu tidak dipakai (bisa dipulihkan dari dasbor).

## Tautan unduh APK
1. Buat APK di PWABuilder, ekstrak ZIP hasilnya.
2. Ganti nama file .apk menjadi PDD-Arsip.apk, salin ke folder ini, unggah ulang ke Netlify.
3. Tombol "Unduh APK Android" otomatis muncul di pasang.html.
Jika APK menampilkan bilah alamat, salin assetlinks.json dari hasil PWABuilder
ke folder .well-known/ lalu unggah ulang.

## Sebelum disambungkan ke Supabase
Aplikasi berjalan dalam "mode perangkat": kata sandi tetap diminta, tetapi unggahan
hanya tersimpan di perangkat itu, dan kata sandinya bukan pengaman yang kuat.
