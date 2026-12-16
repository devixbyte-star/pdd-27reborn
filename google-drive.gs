/**
 * DOKU27 Reborn - penyimpanan Google Drive. Tempel di script.google.com (lihat PANDUAN.md).
 * KATA SANDI: ketik di antara tanda kutip pada baris SANDI_BAWAAN di bawah ini (satu sandi untuk semua pengguna).
 * Cara lain: isi Project Settings > Script properties > SANDI. Jangan menyebarkan isi skrip ini.
 */
var SANDI_BAWAAN = '';
var FOLDER_BAWAAN = '1OOzxQ_ZijzPXgwg_CMi-IMDrP-4LJUwI';
var FOLDER = 'DOKU27 Reborn - Dokumentasi 27';
var BULAN = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
var API = 'https://www.googleapis.com/drive/v3/files';
var MAKS = 500 * 1024 * 1024;

/** Jalankan sekali dari editor untuk memberi izin dan membuat folder. */
function siapkan() {
  if (!sandi_()) throw new Error('Isi dulu kata sandi: ketik di baris SANDI_BAWAAN paling atas, atau Script property SANDI');
  var f = akar_();
  panggil_(API + '?pageSize=1');
  Logger.log('Siap. Folder: ' + f.getUrl());
}

/** Buka alamat /exec di browser untuk memeriksa skrip. */
function doGet() {
  var p = props_();
  return balas_({ ok: true, versi: 'sambung-9', sandiTerisi: !!sandi_(), folderTerisi: !!(p.getProperty('FOLDER_ID') || FOLDER_BAWAAN),
                  fiturToDo: true, fiturNota: true, sheetsTerhubung: true });
}

function doPost(e) {
  try {
    var q = JSON.parse(e.postData.contents);
    if (q.aksi === 'masuk') return balas_(masuk_(q.nama, q.sandi));
    if (!sah_(q.token)) return balas_({ ok: false, kode: 401, pesan: 'Sesi berakhir' });
    var aksi = { daftar: daftar_, mulai: mulai_, potong: potong_, kecil: simpanKecil_,
                 ambilKecil: ambilKecil_, ambilGambar: ambilGambar_, ambil: ambil_, hapus: hapus_,
                 notaDaftar: notaDaftar_, notaSimpan: notaSimpan_, notaHapus: notaHapus_,
                 todoDaftar: todoDaftar_, todoSimpan: todoSimpan_, todoHapus: todoHapus_,
                 catDaftar: catDaftar_, catSimpan: catSimpan_, catHapus: catHapus_,
                 driveSambung: driveSambung_, sheetsSambung: sheetsSambung_ }[q.aksi];
    if (!aksi) throw new Error('Perintah tidak dikenal');
    var h = aksi(q); h.ok = true;
    return balas_(h);
  } catch (x) {
    return balas_({ ok: false, pesan: String(x.message || x) });
  }
}

function balas_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function props_() { return PropertiesService.getScriptProperties(); }
function sandi_() { return SANDI_BAWAAN || props_().getProperty('SANDI') || ''; }

/* ---------- masuk ---------- */
function tanda_(teks) {
  var p = props_(), rahasia = p.getProperty('RAHASIA');
  if (!rahasia) { rahasia = Utilities.getUuid() + Utilities.getUuid(); p.setProperty('RAHASIA', rahasia); }
  return Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(teks, 'pdd|' + sandi_() + '|' + rahasia, Utilities.Charset.UTF_8));
}
function masuk_(nama, sandi) {
  var c = CacheService.getScriptCache(), gagal = Number(c.get('gagal') || 0);
  var akun = akun_(), perNama = !!akun;
  if (!perNama && !sandi_()) return { ok: false, kode: 400, pesan: 'Kata sandi belum diatur di skrip Google' };
  var kunciAkun = String(nama || '').trim().toLowerCase();
  var a = perNama && Object.prototype.hasOwnProperty.call(akun, kunciAkun) ? akun[kunciAkun] : null;
  var cocok = perNama ? !!a && tanda_(String(sandi)) === a.sidik : sandi === sandi_();
  if (!cocok) {
    if (gagal >= 30) return { ok: false, kode: 429, pesan: 'Terlalu banyak percobaan. Tunggu 10 menit.' };
    c.put('gagal', String(gagal + 1), 600);
    Utilities.sleep(1000);
    return { ok: false, kode: 400, pesan: perNama ? 'Nama atau kata sandi salah' : 'Kata sandi salah' };
  }
  var sampai = String(Date.now() + 90 * 24 * 3600 * 1000);
  if (!perNama) return { ok: true, token: sampai + '.' + tanda_(sampai) };
  var n = Utilities.base64EncodeWebSafe(kunciAkun, Utilities.Charset.UTF_8);
  return { ok: true, perNama: true, nama: a.nama, token: sampai + '.' + n + '.' + tanda_(sampai + '|' + n + '|' + a.sidik) };
}
/** Jalankan dari editor bila terkunci "Terlalu banyak percobaan". */
function bukaKunci() { CacheService.getScriptCache().remove('gagal'); Logger.log('Kunci dibuka'); }
function sah_(token) {
  var p = String(token || '').split('.'), akun = akun_();
  if (!(Number(p[0]) > Date.now())) return false;
  if (!akun) return p.length === 2 && tanda_(p[0]) === p[1];
  if (p.length !== 3) return false;
  var k = Utilities.newBlob(Utilities.base64DecodeWebSafe(p[1])).getDataAsString('UTF-8');
  return Object.prototype.hasOwnProperty.call(akun, k) && tanda_(p[0] + '|' + p[1] + '|' + akun[k].sidik) === p[2];
}

/* ---------- hak akses: spreadsheet PRIVAT "DOKU27 Hak Akses", tab "Akses" ----------
 * Kolom: A Nama, B Sandi, C Aktif. ID-nya disimpan di Script properties (AKSES_ID), tidak ditulis di GitHub.
 * Selama belum ada baris berisi Nama dan Sandi, masuk tetap memakai satu sandi bersama. */

/** Jalankan SEKALI dari editor. Membuat spreadsheet-nya dan mencatat alamatnya di log. */
function buatHakAkses() {
  var id = props_().getProperty('AKSES_ID'), ss;
  if (id) ss = SpreadsheetApp.openById(id);
  else {
    ss = SpreadsheetApp.create('DOKU27 Hak Akses');
    var s = ss.getSheets()[0].setName('Akses');
    s.getRange(1, 1, 1, 3).setValues([['Nama', 'Sandi', 'Aktif']]).setFontWeight('bold');
    s.getRange('A2:B200').setNumberFormat('@');
    s.getRange('C2:C200').insertCheckboxes();
    s.setFrozenRows(1);
    s.setColumnWidth(1, 200);
    s.setColumnWidth(2, 200);
    props_().setProperty('AKSES_ID', ss.getId());
  }
  var ada = ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'isiSandiOtomatis'; });
  if (!ada) ScriptApp.newTrigger('isiSandiOtomatis').forSpreadsheet(ss).onEdit().create();
  Logger.log('Ketik nama di sini (jangan dibagikan): ' + ss.getUrl());
}
/** Berjalan sendiri saat spreadsheet Hak Akses diedit: nama tanpa sandi diberi sandi acak dan dicentang Aktif. */
function isiSandiOtomatis(e) {
  var s = e.range.getSheet();
  if (s.getName() !== 'Akses') return;
  var awal = Math.max(2, e.range.getRow()), akhir = e.range.getLastRow();
  for (var r = awal; r <= akhir; r++) {
    var b = s.getRange(r, 1, 1, 2).getValues()[0];
    if (String(b[0]).trim() && !String(b[1])) {
      s.getRange(r, 2).setValue(Utilities.getUuid().replace(/-/g, '').slice(0, 10));
      s.getRange(r, 3).setValue(true);
    }
  }
  CacheService.getScriptCache().remove('akses');
}
/** null = belum dipakai. Selain itu: { nama_kecil: { nama, sidik } } untuk baris yang Aktif. Disimpan 60 detik. */
function akun_() {
  var id = props_().getProperty('AKSES_ID');
  if (!id) return null;
  var c = CacheService.getScriptCache(), simpanan = c.get('akses');
  if (simpanan) return JSON.parse(simpanan);
  var s = SpreadsheetApp.openById(id).getSheetByName('Akses');
  if (!s) throw new Error('Tab "Akses" tidak ditemukan');
  var n = s.getLastRow(), hasil = {}, terisi = false;
  (n < 2 ? [] : s.getRange(2, 1, n - 1, 3).getValues()).forEach(function (b) {
    var nama = String(b[0]).trim().slice(0, 30), sandi = String(b[1]);
    if (!nama || !sandi) return;
    terisi = true;
    if (b[2] === true) hasil[nama.toLowerCase()] = { nama: nama, sidik: tanda_(sandi) };
  });
  var akun = terisi ? hasil : null;
  c.put('akses', JSON.stringify(akun), 60);
  return akun;
}

/* ---------- folder ---------- */
function sub_(induk, nama) {
  var it = induk.getFoldersByName(nama);
  return it.hasNext() ? it.next() : induk.createFolder(nama);
}
function akar_() {
  var id = props_().getProperty('FOLDER_ID') || FOLDER_BAWAAN;
  if (id) { try { var f = DriveApp.getFolderById(id); if (!f.isTrashed()) return f; } catch (x) {} }
  var baru = sub_(DriveApp.getRootFolder(), FOLDER);
  props_().setProperty('FOLDER_ID', baru.getId());
  return baru;
}
function folderTersimpan_(nama) {
  var kunci = LockService.getScriptLock();
  kunci.waitLock(20000);
  try { return sub_(akar_(), nama); } finally { kunci.releaseLock(); }
}

/** Folder bulan berisi dua folder: Foto dan Video. */
function folderJenis_(bulan, jenis) {
  var kunci = LockService.getScriptLock();
  kunci.waitLock(20000);
  try { return sub_(sub_(akar_(), bulan), jenis); } finally { kunci.releaseLock(); }
}

/* ---------- Drive API ---------- */
function panggil_(url, opsi) {
  var o = opsi || {};
  o.muteHttpExceptions = true;
  o.headers = o.headers || {};
  o.headers.Authorization = 'Bearer ' + ScriptApp.getOAuthToken();
  var r = UrlFetchApp.fetch(url, o), k = r.getResponseCode();
  if (k >= 400) throw new Error('Drive menolak (' + k + ')');
  return r;
}
/** Hanya file buatan aplikasi ini yang boleh dibaca atau dihapus. */
function milik_(id) {
  if (!/^[\w-]+$/.test(String(id))) throw new Error('ID tidak sah');
  var f = JSON.parse(panggil_(API + '/' + id + '?fields=id,size,trashed,appProperties').getContentText());
  if (f.trashed || !f.appProperties || f.appProperties.pdd !== '1') throw new Error('File tidak ditemukan');
  return f;
}

function daftar_() {
  var semua = [], hal = '';
  var cari = encodeURIComponent("appProperties has { key='pdd' and value='1' } and trashed=false");
  do {
    var j = JSON.parse(panggil_(API + '?pageSize=1000&q=' + cari +
      '&fields=nextPageToken,files(id,name,mimeType,size,appProperties)' + (hal ? '&pageToken=' + hal : '')).getContentText());
    j.files.forEach(function (f) {
      var p = f.appProperties;
      semua.push({ id: f.id, name: f.name, type: f.mimeType, size: Number(f.size), date: p.tanggal,
                   added: Number(p.waktu), uploader: p.oleh, device: p.alat, thumb: p.kecil || null });
    });
    hal = j.nextPageToken || '';
  } while (hal);
  semua.sort(function (a, b) { return b.added - a.added; });
  return { items: semua };
}

/* ---------- unggah bertahap ---------- */
function mulai_(q) {
  if (!/^(image|video)\//.test(q.type)) throw new Error('Hanya foto atau video');
  if (!(q.size > 0 && q.size <= MAKS)) throw new Error('Ukuran file tidak diizinkan');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(q.date)) throw new Error('Tanggal tidak sah');
  var bulan = folderJenis_(q.date.slice(0, 7) + ' ' + BULAN[Number(q.date.slice(5, 7)) - 1], /^video\//.test(q.type) ? 'Video' : 'Foto');
  var waktu = Date.now();
  var r = panggil_('https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable', {
    method: 'post', contentType: 'application/json',
    headers: { 'X-Upload-Content-Type': q.type, 'X-Upload-Content-Length': String(q.size) },
    payload: JSON.stringify({ name: String(q.name).slice(0, 150), parents: [bulan.getId()], mimeType: q.type,
      appProperties: { pdd: '1', tanggal: q.date, waktu: String(waktu),
                       oleh: String(q.uploader).slice(0, 30), alat: String(q.device).slice(0, 20) } })
  });
  var h = r.getHeaders(), sesi = Utilities.getUuid();
  CacheService.getScriptCache().put('u' + sesi, JSON.stringify({ url: h.Location || h.location, size: q.size, type: q.type }), 21600);
  return { sesi: sesi, added: waktu };
}
function potong_(q) {
  var s = JSON.parse(CacheService.getScriptCache().get('u' + q.sesi) || 'null');
  if (!s) throw new Error('Sesi unggah berakhir');
  var isi = Utilities.base64Decode(q.data), akhir = q.offset + isi.length - 1;
  var r = panggil_(s.url, { method: 'put', contentType: s.type, payload: isi, followRedirects: false,
    headers: { 'Content-Range': 'bytes ' + q.offset + '-' + akhir + '/' + s.size } });
  if (r.getResponseCode() === 308) return { selesai: false };
  return { selesai: true, id: JSON.parse(r.getContentText()).id };
}
function simpanKecil_(q) {
  milik_(q.id);
  var blob = Utilities.newBlob(Utilities.base64Decode(q.data), 'image/jpeg', q.id + '.jpg');
  var k = folderTersimpan_('_gambar kecil').createFile(blob);
  panggil_(API + '/' + q.id, { method: 'patch', contentType: 'application/json',
    payload: JSON.stringify({ appProperties: { kecil: k.getId() } }) });
  return { thumb: k.getId() };
}

/* ---------- baca dan hapus ---------- */
function ambilKecil_(q) {
  var induk = folderTersimpan_('_gambar kecil').getId(), hasil = {};
  q.ids.slice(0, 40).forEach(function (id) {
    try {
      var f = DriveApp.getFileById(id), p = f.getParents();
      if (p.hasNext() && p.next().getId() === induk) hasil[id] = Utilities.base64Encode(f.getBlob().getBytes());
    } catch (x) {}
  });
  return { gambar: hasil };
}
/** Gambar langsung dari Drive (miniatur bawaan Drive, atau fotonya sendiri bila kecil). Untuk file tanpa gambar kecil buatan aplikasi. */
function ambilGambar_(q) {
  var hasil = {};
  (q.ids || []).slice(0, 12).forEach(function (id) {
    try {
      if (!/^[\w-]+$/.test(String(id))) return;
      var f = JSON.parse(panggil_(API + '/' + id + '?fields=id,size,mimeType,trashed,appProperties,thumbnailLink').getContentText());
      if (f.trashed || !f.appProperties || f.appProperties.pdd !== '1') return;
      var r = null;
      if (f.thumbnailLink) { try { r = panggil_(String(f.thumbnailLink).replace(/=s\d+$/, '=s320')); } catch (x) { r = null; } }
      if (!r && /^image\//.test(f.mimeType) && Number(f.size) > 0 && Number(f.size) <= 4 * 1024 * 1024)
        r = panggil_(API + '/' + id + '?alt=media', { headers: { Range: 'bytes=0-' + (Number(f.size) - 1) } });
      if (r) hasil[id] = Utilities.base64Encode(r.getContent());
    } catch (x) {}
  });
  return { gambar: hasil };
}
function ambil_(q) {
  var f = milik_(q.id), total = Number(f.size);
  var akhir = Math.min(total, q.offset + 6 * 1024 * 1024) - 1;
  var r = panggil_(API + '/' + q.id + '?alt=media', { headers: { Range: 'bytes=' + q.offset + '-' + akhir } });
  return { data: Utilities.base64Encode(r.getContent()), berikut: akhir + 1, total: total };
}
function hapus_(q) {
  var f = milik_(q.id);
  DriveApp.getFileById(q.id).setTrashed(true); // masuk Sampah, bisa dipulihkan 30 hari
  if (f.appProperties.kecil) { try { DriveApp.getFileById(f.appProperties.kecil).setTrashed(true); } catch (x) {} }
  return {};
}

/* ---------- nota penjualan: satu berkas nota.json di folder arsip ---------- */
function notaBerkas_() {
  var id = props_().getProperty('NOTA_ID');
  if (id) { try { var f = DriveApp.getFileById(id); if (!f.isTrashed()) return f; } catch (x) {} }
  var baru = akar_().createFile('nota.json', '[]', 'application/json');
  props_().setProperty('NOTA_ID', baru.getId());
  return baru;
}
function notaBaca_(f) { try { return JSON.parse(f.getBlob().getDataAsString()) || []; } catch (x) { return []; } }
function angka_(v, maks) { v = Number(v); return isFinite(v) && v >= 0 ? Math.min(v, maks) : 0; }
function notaDaftar_() {
  return { nota: notaBaca_(notaBerkas_()) };
}
function notaSimpan_(q) {
  var n = q.nota || {};
  if (!/^\d{4}-\d{2}-\d{2}$/.test(n.tanggal)) throw new Error('Tanggal tidak sah');
  var items = (Array.isArray(n.items) ? n.items : []).slice(0, 50).map(function (i) {
    return { nama: String(i.nama || '').slice(0, 100), qty: angka_(i.qty, 100000), harga: angka_(i.harga, 100000000000) };
  }).filter(function (i) { return i.nama && i.qty > 0; });
  if (!items.length) throw new Error('Isi minimal satu barang atau jasa');
  var total = 0; items.forEach(function (i) { total += i.qty * i.harga; });
  var kunci = LockService.getScriptLock();
  kunci.waitLock(20000);
  try {
    var f = notaBerkas_(), daftar = notaBaca_(f), ada = null, maks = 0;
    daftar.forEach(function (x) { if (x.no > maks) maks = x.no; if (x.id === n.id) ada = x; });
    var bersih = {
      id: ada ? ada.id : Utilities.getUuid(), no: ada ? ada.no : maks + 1,
      tanggal: n.tanggal, pelanggan: String(n.pelanggan || '').slice(0, 80),
      kategori: n.kategori === 'kemandirian' ? 'kemandirian' : 'jasa',
      items: items, total: total, bayar: n.bayar === 'belum' ? 'belum' : 'lunas',
      catatan: String(n.catatan || '').slice(0, 300),
      oleh: String(q.oleh || '').trim().slice(0, 30) || (ada ? ada.oleh : ''), dibuat: ada ? ada.dibuat : Date.now()
    };
    if (ada) daftar[daftar.indexOf(ada)] = bersih; else daftar.push(bersih);
    f.setContent(JSON.stringify(daftar));
    return { nota: bersih };
  } finally { kunci.releaseLock(); }
}
function notaHapus_(q) {
  var kunci = LockService.getScriptLock();
  kunci.waitLock(20000);
  try {
    var f = notaBerkas_(), daftar = notaBaca_(f);
    f.setContent(JSON.stringify(daftar.filter(function (x) { return x.id !== q.id; })));
    return {};
  } finally { kunci.releaseLock(); }
}

/* ---------- to-do list: tersimpan di tab "To-Do" pada spreadsheet "DK 27S" ----------
 * Kolom: A ID, B Tugas, C Tanggal, D Selesai, E Oleh, F Dibuat. Jangan ubah urutan kolom atau nama tab. */
var SHEET_TODO_BAWAAN = '1N6BhgNKYLDb_do0-l0w73eOFEjkndsC6LLDlAraciRg';
function todoSS_() {
  var id = props_().getProperty('TODO_SHEET_ID') || SHEET_TODO_BAWAAN;
  try { return SpreadsheetApp.openById(id); }
  catch (x) { throw new Error('Spreadsheet To-Do tidak bisa dibuka. Pastikan akun pemilik skrip punya akses edit ke "DK 27S".'); }
}
function todoTab_() {
  var ss = todoSS_(), s = ss.getSheetByName('To-Do');
  if (!s) {
    s = ss.insertSheet('To-Do');
    s.getRange(1, 1, 1, 6).setValues([['ID', 'Tugas', 'Tanggal', 'Selesai', 'Oleh', 'Dibuat']]);
    s.setFrozenRows(1);
  }
  return s;
}
function idBersih_(v) { return String(v).replace(/[^\w-]/g, '_').slice(0, 60); }
function tglStr_(v, tz) {
  if (v instanceof Date) return Utilities.formatDate(v, tz, 'yyyy-MM-dd');
  v = String(v || '').trim();
  return /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : '';
}
/** Baca semua tugas. Baris yang diisi manual di Sheets tanpa ID/Dibuat dilengkapi di sini. */
function todoBaca_(s) {
  var tz = s.getParent().getSpreadsheetTimeZone(), n = s.getLastRow(), hasil = [];
  if (n < 2) return hasil;
  var v = s.getRange(2, 1, n - 1, 6).getValues();
  v.forEach(function (b, i) {
    var teks = String(b[1] || '').trim();
    if (!teks) return;
    var id = String(b[0] || '').trim();
    if (!id) { id = 's' + Utilities.getUuid().replace(/-/g, '').slice(0, 12); s.getRange(i + 2, 1).setValue(id); }
    var dibuat = b[5] instanceof Date ? b[5].getTime() : Number(b[5]) || 0;
    if (!dibuat) { dibuat = Date.now(); s.getRange(i + 2, 6).setValue(new Date(dibuat)); }
    hasil.push({ r: i + 2, id: idBersih_(id), teks: teks.slice(0, 200), tanggal: tglStr_(b[2], tz),
                 selesai: b[3] === true || String(b[3]).toUpperCase() === 'TRUE',
                 oleh: String(b[4] || '').slice(0, 30), dibuat: dibuat });
  });
  return hasil;
}
function tanpaBaris_(x) { return { id: x.id, teks: x.teks, tanggal: x.tanggal, selesai: x.selesai, oleh: x.oleh, dibuat: x.dibuat }; }
function todoDaftar_() {
  var kunci = LockService.getScriptLock();
  kunci.waitLock(20000);
  try { return { todo: todoBaca_(todoTab_()).map(tanpaBaris_) }; } finally { kunci.releaseLock(); }
}
function todoSimpan_(q) {
  var t = q.todo || {};
  if (!/^[\w-]{1,60}$/.test(String(t.id))) throw new Error('ID tidak sah');
  var teks = String(t.teks || '').trim().slice(0, 200);
  if (!teks) throw new Error('Tugas kosong');
  var bersih = {
    id: String(t.id), teks: teks,
    tanggal: /^\d{4}-\d{2}-\d{2}$/.test(t.tanggal) ? t.tanggal : '',
    selesai: t.selesai === true, oleh: String(t.oleh || '').slice(0, 30),
    dibuat: angka_(t.dibuat, 9e15) || Date.now()
  };
  var kunci = LockService.getScriptLock();
  kunci.waitLock(20000);
  try {
    var s = todoTab_(), ada = null;
    todoBaca_(s).forEach(function (x) { if (x.id === bersih.id) ada = x; });
    if (ada) {
      s.getRange(ada.r, 2, 1, 4).setValues([[bersih.teks, bersih.tanggal, bersih.selesai, bersih.oleh]]);
    } else {
      var n = s.getLastRow(), kolom = n > 1 ? s.getRange(2, 2, n - 1, 1).getValues() : [], r = n + 1;
      for (var i = 0; i < kolom.length; i++) { if (!String(kolom[i][0]).trim()) { r = i + 2; break; } }
      s.getRange(r, 1, 1, 6).setValues([[bersih.id, bersih.teks, bersih.tanggal, bersih.selesai, bersih.oleh, new Date(bersih.dibuat)]]);
    }
    return { todo: bersih };
  } finally { kunci.releaseLock(); }
}
function todoHapus_(q) {
  var kunci = LockService.getScriptLock();
  kunci.waitLock(20000);
  try {
    var s = todoTab_();
    todoBaca_(s).forEach(function (x) { if (x.id === idBersih_(q.id)) s.getRange(x.r, 1, 1, 6).clearContent(); });
    return {};
  } finally { kunci.releaseLock(); }
}

/* ---------- catatan harian: tab "Catatan Harian" pada spreadsheet yang sama ----------
 * Kolom: A ID, B Tanggal, C Catatan, D Oleh, E Dibuat. Boleh diisi manual di Sheets (ID dan Dibuat dilengkapi otomatis). */
function catTab_() {
  var ss = todoSS_(), s = ss.getSheetByName('Catatan Harian');
  if (!s) {
    s = ss.insertSheet('Catatan Harian');
    s.getRange(1, 1, 1, 5).setValues([['ID', 'Tanggal', 'Catatan', 'Oleh', 'Dibuat']]);
    s.setFrozenRows(1);
    s.getRange('B2:B2000').setNumberFormat('yyyy-mm-dd');
    s.getRange('C2:C2000').setWrap(true);
    s.setColumnWidth(3, 480);
  }
  return s;
}
function catBaca_(s) {
  var tz = s.getParent().getSpreadsheetTimeZone(), n = s.getLastRow(), hasil = [];
  if (n < 2) return hasil;
  var v = s.getRange(2, 1, n - 1, 5).getValues();
  v.forEach(function (b, i) {
    var teks = String(b[2] || '').trim();
    if (!teks) return;
    var id = String(b[0] || '').trim();
    if (!id) { id = 's' + Utilities.getUuid().replace(/-/g, '').slice(0, 12); s.getRange(i + 2, 1).setValue(id); }
    var dibuat = b[4] instanceof Date ? b[4].getTime() : Number(b[4]) || 0;
    if (!dibuat) { dibuat = Date.now(); s.getRange(i + 2, 5).setValue(new Date(dibuat)); }
    hasil.push({ r: i + 2, id: idBersih_(id), tanggal: tglStr_(b[1], tz), teks: teks.slice(0, 2000),
                 oleh: String(b[3] || '').slice(0, 30), dibuat: dibuat });
  });
  return hasil;
}
function catDaftar_() {
  var kunci = LockService.getScriptLock();
  kunci.waitLock(20000);
  try { return { catatan: catBaca_(catTab_()).map(function (x) { return { id: x.id, tanggal: x.tanggal, teks: x.teks, oleh: x.oleh, dibuat: x.dibuat }; }) }; }
  finally { kunci.releaseLock(); }
}
function catSimpan_(q) {
  var t = q.catatan || {};
  if (!/^[\w-]{1,60}$/.test(String(t.id))) throw new Error('ID tidak sah');
  var teks = String(t.teks || '').trim().slice(0, 2000);
  if (!teks) throw new Error('Catatan kosong');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(t.tanggal)) throw new Error('Tanggal tidak sah');
  var b = { id: String(t.id), tanggal: t.tanggal, teks: teks, oleh: String(t.oleh || '').slice(0, 30), dibuat: angka_(t.dibuat, 9e15) || Date.now() };
  var kunci = LockService.getScriptLock();
  kunci.waitLock(20000);
  try {
    var s = catTab_(), ada = null;
    catBaca_(s).forEach(function (x) { if (x.id === b.id) ada = x; });
    if (ada) {
      s.getRange(ada.r, 2, 1, 3).setValues([[b.tanggal, b.teks, b.oleh]]);
    } else {
      var n = s.getLastRow(), kolom = n > 1 ? s.getRange(2, 3, n - 1, 1).getValues() : [], r = n + 1;
      for (var i = 0; i < kolom.length; i++) { if (!String(kolom[i][0]).trim()) { r = i + 2; break; } }
      s.getRange(r, 1, 1, 5).setValues([[b.id, b.tanggal, b.teks, b.oleh, new Date(b.dibuat)]]);
    }
    return { catatan: b };
  } finally { kunci.releaseLock(); }
}
function catHapus_(q) {
  var kunci = LockService.getScriptLock();
  kunci.waitLock(20000);
  try {
    var s = catTab_();
    catBaca_(s).forEach(function (x) { if (x.id === idBersih_(q.id)) s.getRange(x.r, 1, 1, 5).clearContent(); });
    return {};
  } finally { kunci.releaseLock(); }
}

/* ---------- Google Sheets: rekap otomatis (salinan baca-saja dari data di Drive) ----------
 * Jalankan SEKALI dari editor: sambungkanSheets. Lalu rekap diperbarui sendiri tiap 5 menit.
 * Jangan mengedit isi tabnya: akan ditimpa lagi pada rekap berikutnya. */
function sambungkanSheets() {
  var ss = spreadsheet_();
  var ada = ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'rekapOtomatis'; });
  if (!ada) ScriptApp.newTrigger('rekapOtomatis').timeBased().everyMinutes(5).create();
  rekapOtomatis();
  Logger.log('Sheets tersambung: ' + ss.getUrl());
}
function putuskanSheets() {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'rekapOtomatis') ScriptApp.deleteTrigger(t); });
  Logger.log('Rekap otomatis dimatikan. Spreadsheet tetap ada di Drive.');
}
function spreadsheet_() {
  try { return todoSS_(); } catch (x) {}
  var id = props_().getProperty('SHEET_ID');
  if (id) { try { var s = SpreadsheetApp.openById(id); if (!DriveApp.getFileById(id).isTrashed()) return s; } catch (x) {} }
  var baru = SpreadsheetApp.create('DOKU27 Reborn - Rekap');
  try { DriveApp.getFileById(baru.getId()).moveTo(akar_()); } catch (x) {}
  props_().setProperty('SHEET_ID', baru.getId());
  return baru;
}
function tab_(ss, nama, kepala, baris) {
  var s = ss.getSheetByName(nama) || ss.insertSheet(nama);
  s.clearContents();
  var data = [kepala].concat(baris);
  s.getRange(1, 1, data.length, kepala.length).setValues(data);
  s.getRange(1, 1, 1, kepala.length).setFontWeight('bold').setBackground('#d9d2ff');
  s.setFrozenRows(1);
  return s;
}
function wib_(ms) { return ms ? Utilities.formatDate(new Date(Number(ms)), 'Asia/Jakarta', 'yyyy-MM-dd HH:mm') : ''; }
function rekapOtomatis() {
  var kunci = LockService.getScriptLock();
  if (!kunci.tryLock(20000)) return;
  try {
    var ss = spreadsheet_();
    var up = daftar_().items.map(function (f) {
      return [wib_(f.added), f.date, f.name, /^video/.test(f.type) ? 'Video' : 'Foto', Math.round(f.size / 1048576 * 10) / 10,
              f.uploader, f.device, 'https://drive.google.com/file/d/' + f.id + '/view'];
    });
    tab_(ss, 'Unggahan', ['Waktu Unggah', 'Tanggal', 'Nama File', 'Jenis', 'Ukuran (MB)', 'Pengunggah', 'Perangkat', 'Tautan'], up);
    var nota = notaBaca_(notaBerkas_()).map(function (n) {
      return [n.no, n.tanggal, n.pelanggan, n.kategori === 'kemandirian' ? 'Hasil Kemandirian' : 'Penjualan Jasa',
              (n.items || []).map(function (i) { return i.nama + ' ' + i.qty + ' x ' + i.harga; }).join('; '),
              n.total, n.bayar === 'belum' ? 'Belum Lunas' : 'Lunas', n.oleh, n.catatan];
    });
    tab_(ss, 'Nota', ['No', 'Tanggal', 'Pelanggan', 'Jenis', 'Rincian', 'Total (Rp)', 'Pembayaran', 'Dicatat Oleh', 'Catatan'], nota);
  } finally { kunci.releaseLock(); }
}

/* ---------- tombol "Hubungkan" di aplikasi ---------- */
function driveSambung_() {
  var f = akar_();
  return { url: 'https://drive.google.com/drive/folders/' + f.getId() };
}
function sheetsSambung_() {
  var ss = spreadsheet_();
  var ada = ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'rekapOtomatis'; });
  if (!ada) ScriptApp.newTrigger('rekapOtomatis').timeBased().everyMinutes(5).create();
  rekapOtomatis();
  return { url: ss.getUrl() };
}
