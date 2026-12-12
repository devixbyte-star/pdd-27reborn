/**
 * DOKU27 Reborn - penyimpanan Google Drive. Tempel di script.google.com (lihat PANDUAN.md).
 * Kata sandi TIDAK ditulis di sini: isi di Project Settings > Script properties > SANDI.
 */
var FOLDER = 'DOKU27 Reborn - Dokumentasi 27';
var BULAN = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
var API = 'https://www.googleapis.com/drive/v3/files';
var MAKS = 500 * 1024 * 1024;

/** Jalankan sekali dari editor untuk memberi izin dan membuat folder. */
function siapkan() {
  if (!props_().getProperty('SANDI')) throw new Error('Isi dulu Script property bernama SANDI');
  var f = akar_();
  panggil_(API + '?pageSize=1');
  Logger.log('Siap. Folder: ' + f.getUrl());
}

/** Buka alamat /exec di browser untuk memeriksa skrip. */
function doGet() {
  var p = props_();
  return balas_({ ok: true, versi: 'sambung-1', sandiTerisi: !!p.getProperty('SANDI'), folderTerisi: !!p.getProperty('FOLDER_ID'),
                  fiturToDo: true, fiturNota: true, sheetsTerhubung: !!p.getProperty('SHEET_ID') });
}

function doPost(e) {
  try {
    var q = JSON.parse(e.postData.contents);
    if (q.aksi === 'masuk') return balas_(masuk_(q.sandi));
    if (!sah_(q.token)) return balas_({ ok: false, kode: 401, pesan: 'Sesi berakhir' });
    var aksi = { daftar: daftar_, mulai: mulai_, potong: potong_, kecil: simpanKecil_,
                 ambilKecil: ambilKecil_, ambil: ambil_, hapus: hapus_,
                 notaDaftar: notaDaftar_, notaSimpan: notaSimpan_, notaHapus: notaHapus_,
                 todoDaftar: todoDaftar_, todoSimpan: todoSimpan_, todoHapus: todoHapus_,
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

/* ---------- masuk ---------- */
function tanda_(teks) {
  return Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(teks, 'pdd|' + props_().getProperty('SANDI')));
}
function masuk_(sandi) {
  var c = CacheService.getScriptCache(), gagal = Number(c.get('gagal') || 0);
  var benar = props_().getProperty('SANDI');
  if (!benar) return { ok: false, kode: 400, pesan: 'SANDI belum diisi di Script properties' };
  if (sandi !== benar) {
    if (gagal >= 30) return { ok: false, kode: 429, pesan: 'Terlalu banyak percobaan. Tunggu 10 menit.' };
    c.put('gagal', String(gagal + 1), 600);
    Utilities.sleep(1000);
    return { ok: false, kode: 400, pesan: 'Kata sandi salah' };
  }
  var sampai = String(Date.now() + 90 * 24 * 3600 * 1000);
  return { ok: true, token: sampai + '.' + tanda_(sampai) };
}
/** Jalankan dari editor bila terkunci "Terlalu banyak percobaan". */
function bukaKunci() { CacheService.getScriptCache().remove('gagal'); Logger.log('Kunci dibuka'); }
function sah_(token) {
  var p = String(token || '').split('.');
  return p.length === 2 && Number(p[0]) > Date.now() && tanda_(p[0]) === p[1];
}

/* ---------- folder ---------- */
function sub_(induk, nama) {
  var it = induk.getFoldersByName(nama);
  return it.hasNext() ? it.next() : induk.createFolder(nama);
}
function akar_() {
  var id = props_().getProperty('FOLDER_ID');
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
  var bulan = folderTersimpan_(q.date.slice(0, 7) + ' ' + BULAN[Number(q.date.slice(5, 7)) - 1]);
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
      oleh: ada ? ada.oleh : String(q.oleh || '').slice(0, 30), dibuat: ada ? ada.dibuat : Date.now()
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

/* ---------- to-do list: satu berkas todo.json di folder arsip ---------- */
function todoBerkas_() {
  var id = props_().getProperty('TODO_ID');
  if (id) { try { var f = DriveApp.getFileById(id); if (!f.isTrashed()) return f; } catch (x) {} }
  var baru = akar_().createFile('todo.json', '[]', 'application/json');
  props_().setProperty('TODO_ID', baru.getId());
  return baru;
}
function todoDaftar_() {
  return { todo: notaBaca_(todoBerkas_()) };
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
    var f = todoBerkas_(), daftar = notaBaca_(f), i = -1;
    daftar.forEach(function (x, n) { if (x.id === bersih.id) i = n; });
    if (i >= 0) daftar[i] = bersih; else { daftar.push(bersih); if (daftar.length > 2000) daftar.shift(); }
    f.setContent(JSON.stringify(daftar));
    return { todo: bersih };
  } finally { kunci.releaseLock(); }
}
function todoHapus_(q) {
  var kunci = LockService.getScriptLock();
  kunci.waitLock(20000);
  try {
    var f = todoBerkas_(), daftar = notaBaca_(f);
    f.setContent(JSON.stringify(daftar.filter(function (x) { return x.id !== q.id; })));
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
    var todo = notaBaca_(todoBerkas_()).map(function (t) {
      return [t.teks, t.tanggal, t.selesai ? 'Selesai' : 'Belum', t.oleh, wib_(t.dibuat)];
    });
    tab_(ss, 'To-Do', ['Tugas', 'Tanggal', 'Status', 'Dibuat Oleh', 'Dibuat Pada'], todo);
    var awal = ss.getSheetByName('Sheet1') || ss.getSheetByName('Sheet1'.replace('S', 's')) || ss.getSheetByName('Lembar1');
    if (awal && ss.getSheets().length > 1) ss.deleteSheet(awal);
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
