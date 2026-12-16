const $=s=>document.querySelector(s);
const C=window.PDD||{},SIAP=!!C.drive;
const BLN=["Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"];
const HARI=["Minggu","Senin","Selasa","Rabu","Kamis","Jumat","Sabtu"];
const WARNA=['#ff8f9c','#8aa0f5','#8257e6','#9ff3f1'];
const MAKS=500*1024*1024,POTONG=5*1024*1024; // potongan harus kelipatan 256 KB
const p2=n=>String(n).padStart(2,'0');
const ymd=d=>d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate());
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const GARAM='doku27',HASH_NAMA=C.kunciNama||[];
const hex=buf=>[...new Uint8Array(buf)].map(b=>b.toString(16).padStart(2,'0')).join('');
// nama samaran diperlakukan seperti sandi: hanya sidik jarinya yang disimpan di config.js
const cekNama=async t=>HASH_NAMA.includes(hex(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(GARAM+'|'+String(t||'').trim().toLowerCase()))));
const rapi=t=>{t=t.trim();return t.charAt(0).toUpperCase()+t.slice(1).toLowerCase()};
const simpan={get(k){try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}},set(k,v){try{v===null?localStorage.removeItem(k):localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};

/* ===== efek suara (dibuat langsung oleh browser, tanpa file) ===== */
const Suara=(()=>{
  let ctx=null,hidup=simpan.get('pdd-suara')!==false,sambut=false;
  const pasang=()=>{try{ctx=ctx||new (window.AudioContext||window.webkitAudioContext)();if(ctx.state==='suspended')ctx.resume()}catch(e){ctx=null}return ctx};
  const nada=(f,t0,d,tipe,v)=>{const c=ctx,o=c.createOscillator(),g=c.createGain();o.type=tipe||'sine';o.frequency.setValueAtTime(f,c.currentTime+t0);
    g.gain.setValueAtTime(0.0001,c.currentTime+t0);g.gain.exponentialRampToValueAtTime(v||.09,c.currentTime+t0+.012);g.gain.exponentialRampToValueAtTime(.0001,c.currentTime+t0+d);
    o.connect(g);g.connect(c.destination);o.start(c.currentTime+t0);o.stop(c.currentTime+t0+d+.02)};
  const api={
    klik(){if(!hidup||!pasang())return;nada(880,0,.07,'triangle',.07);nada(1320,.03,.08,'sine',.05)},
    masuk(){if(!hidup||!pasang())return;[523,659,784,1047].forEach((f,i)=>nada(f,i*.09,.28,'triangle',.08))},
    ok(){if(!hidup||!pasang())return;nada(784,0,.1,'triangle',.07);nada(1175,.08,.16,'sine',.06)},
    nyala(){return hidup},
    sapa(nama){
      if(!hidup)return;
      if(C.suaraMasuk){const au=new Audio(C.suaraMasuk);au.volume=.9;au.onerror=()=>{api.masuk();api.ucap(nama)};au.play().catch(()=>{api.masuk();api.ucap(nama)});return}
      api.masuk();api.ucap(nama)},
    ucap(nama){
      try{const ss=window.speechSynthesis;if(!ss||!window.SpeechSynthesisUtterance)return;
        setTimeout(()=>{try{ss.cancel();const u=new SpeechSynthesisUtterance('Selamat datang, '+nama+', di Doku dua tujuh Reborn.');u.lang='id-ID';u.rate=.95;u.pitch=1.05;
          const v=ss.getVoices().find(x=>/^id/i.test(x.lang));if(v)u.voice=v;ss.speak(u)}catch(e){}},650)}catch(e){}
    },
    ganti(){hidup=!hidup;simpan.set('pdd-suara',hidup);if(hidup){pasang();api.klik()}return hidup},
    gerak(e){
      if(!sambut){sambut=true;api.masuk();return}
      const t=e.target&&e.target.closest&&e.target.closest('button,a,[data-go],select,summary,label.cbx,input[type=checkbox],input[type=radio],.nrow,.fold');
      if(t&&!t.disabled&&t.id!=='suara')api.klik()
    }
  };
  return api;
})();
document.addEventListener('pointerdown',Suara.gerak,true);
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target&&e.target.closest&&e.target.closest('button,a'))Suara.klik()},true);
{const b=document.createElement('button');b.id='suara';b.type='button';b.setAttribute('aria-label','Suara');
 const p=()=>{b.textContent=Suara.nyala()?'🔊':'🔇';b.title=Suara.nyala()?'Matikan suara':'Nyalakan suara'};p();
 b.onclick=()=>{Suara.ganti();p()};document.body.appendChild(b)}
let items=[],lama=[],S=null,year=new Date().getFullYear(),month=null,sibuk=false,poll=null,links={};

function toast(t,ms=3200){if(!/gagal|tidak|belum|salah|error/i.test(t))Suara.ok();const m=$('#msg');m.textContent=t;m.style.display='block';clearTimeout(toast.t);toast.t=setTimeout(()=>m.style.display='none',ms)}
const tgl=n=>HARI[n.getDay()]+', '+n.getDate()+' '+BLN[n.getMonth()]+' '+n.getFullYear();
function tick(){const n=new Date(),j=p2(n.getHours())+':'+p2(n.getMinutes());$('#clk').textContent=j+':'+p2(n.getSeconds());$('#dt').textContent=tgl(n);const h=$('#hdr');if(h)h.textContent=tgl(n)+' • '+j}
function perangkat(){const u=navigator.userAgent;if(/iPhone/.test(u))return 'iPhone';if(/iPad/.test(u)||(/Macintosh/.test(u)&&navigator.maxTouchPoints>1))return 'iPad';if(/Android/.test(u))return 'Android';if(/Windows/.test(u))return 'Windows';if(/Macintosh/.test(u))return 'Mac';if(/Linux/.test(u))return 'Linux';return 'Perangkat lain'}
function jenis(f){if(/^(image|video)\//.test(f.type))return f.type;const x=(f.name.split('.').pop()||'').toLowerCase();return {mp4:'video/mp4',m4v:'video/mp4',mov:'video/quicktime',webm:'video/webm',mkv:'video/x-matroska','3gp':'video/3gpp',avi:'video/x-msvideo',png:'image/png',gif:'image/gif',webp:'image/webp',heic:'image/heic',jpg:'image/jpeg',jpeg:'image/jpeg'}[x]||''}
const isVid=it=>it.type.startsWith('video');

/* ===== enkripsi AES-256-GCM; kunci dibuat dari kata sandi dan hanya ada di memori ===== */
let KUNCI=null;
const TANDA=new TextEncoder().encode('PDD1');
async function buatKunci(sandi){
  const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(sandi),'PBKDF2',false,['deriveKey']);
  return crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt:new TextEncoder().encode('dokumentasi27-data-v1'),iterations:600000},k,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
}
async function sandikan(buf){const iv=crypto.getRandomValues(new Uint8Array(12));return [TANDA,iv,new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},KUNCI,buf))]}
const kunciBlob=async b=>new Blob(await sandikan(await b.arrayBuffer()),{type:'application/octet-stream'});
async function bukaBlob(b,type){
  const kepala=new Uint8Array(await b.slice(0,16).arrayBuffer());
  if(!TANDA.every((x,i)=>kepala[i]===x))return new Blob([b],{type}); // file lama yang belum dienkripsi
  return new Blob([await crypto.subtle.decrypt({name:'AES-GCM',iv:kepala.slice(4,16)},KUNCI,await b.slice(16).arrayBuffer())],{type});
}
async function kunciTeks(t){const b=new Uint8Array(await new Blob(await sandikan(new TextEncoder().encode(t))).arrayBuffer());return 'enc:'+btoa(String.fromCharCode(...b))}
async function bukaTeks(t){
  if(!String(t).startsWith('enc:'))return t;
  try{return await (await bukaBlob(new Blob([Uint8Array.from(atob(t.slice(4)),c=>c.charCodeAt(0))]),'text/plain')).text()}catch(e){return '(terkunci)'}
}

/* ===== ingat login: yang disimpan kunci non-ekspor dan token sesi, bukan kata sandi ===== */
function brankas(mode,aksi){return new Promise(res=>{try{const r=indexedDB.open('pdd-ingat',1);r.onupgradeneeded=()=>r.result.createObjectStore('s');r.onerror=()=>res(null);r.onsuccess=()=>{const d=r.result,t=d.transaction('s',mode),q=aksi(t.objectStore('s'));t.oncomplete=()=>{d.close();res(q.result)};t.onerror=t.onabort=()=>{d.close();res(null)}}}catch(e){res(null)}})}
const ingat=()=>(simpan.set('pdd-keluar',null),brankas('readwrite',s=>s.put({S,KUNCI,online:SIAP},'sesi')));
// tanda ditulis seketika, agar Keluar tetap berlaku walau aplikasi langsung ditutup
const lupakan=()=>(simpan.set('pdd-keluar',1),brankas('readwrite',s=>s.delete('sesi')));
async function pulihkan(){if(simpan.get('pdd-keluar'))return false;const x=await brankas('readonly',s=>s.get('sesi'));if(!x||x.online!==SIAP||(!SIAP&&!x.KUNCI))return false;if(!(x.S&&x.S.perNama)&&!await cekNama(x.S&&x.S.nama))return false;
  S=x.S;KUNCI=x.KUNCI;return true}

/* ===== sambungan ke Google Drive (Apps Script) ===== */
let tokenP=null,tokenDini=null;
function pastikanToken(){
  if(!tokenP&&tokenDini)tokenP=tokenDini.then(t=>{tokenDini=null;if(t)S.token=t;else return drive('masuk',{sandi:C.sandiOtomatis}).then(j=>{S.token=j.token})}).then(()=>{if(S.ingat)ingat()}).finally(()=>{tokenP=null});
  if(!tokenP)tokenP=drive('masuk',{sandi:C.sandiOtomatis}).then(j=>{S.token=j.token;if(S.ingat)ingat()}).finally(()=>{tokenP=null});
  return tokenP;
}
async function infoSkrip(){
  const ujung='…'+C.drive.slice(-12);
  try{const ac=new AbortController(),tm=setTimeout(()=>ac.abort(),15000);const j=await(await fetch(C.drive,{signal:ac.signal})).json();clearTimeout(tm);
    return `skrip berversi "${j.versi||'lama'}", sandiTerisi=${j.sandiTerisi}. Alamat skrip yang dipakai aplikasi: ${ujung}.`+(String(j.versi||'').indexOf('sambung-3')!==0?' Versi ini BUKAN yang terbaru: tempel kode siap pakai versi 3 lalu Deploy versi baru.':' Versi sudah terbaru tetapi sandi tetap ditolak: kirim pesan ini ke pembuat aplikasi.');
  }catch(x){return `halaman pemeriksaan skrip tidak bisa dibuka (kode lama atau akses bukan "Siapa saja"). Alamat skrip yang dipakai aplikasi: ${ujung}.`}
}
async function drive(aksi,data={}){
  if(aksi!=='masuk'&&C.sandiOtomatis&&S&&!S.token)await pastikanToken();
  let j,err;
  const ulang=['masuk','daftar','notaDaftar','todoDaftar','todoSimpan','todoHapus','catDaftar','catSimpan','catHapus','ambilKecil','ambilGambar','ambil'].includes(aksi)?4:1; // hanya perintah baca yang aman diulang
  for(let n=1;n<=ulang;n++){
    const ac=new AbortController(),tm=setTimeout(()=>ac.abort(),aksi==='masuk'||aksi==='daftar'?40000:90000);
    try{
      // text/plain agar tidak memicu preflight CORS, yang tidak didukung Apps Script
      j=await(await fetch(C.drive,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({aksi,token:S&&S.token,...data}),signal:ac.signal})).json();
      clearTimeout(tm);err=null;break;
    }catch(e){
      clearTimeout(tm);err=e;
      if(n<ulang){const l=$('#lerr');if(aksi==='masuk'&&l)l.textContent=`Koneksi lambat, mencoba lagi (${n+1}/${ulang})…`;await new Promise(r=>setTimeout(r,2000*n))}
    }
  }
  if(err)throw new Error('koneksi ke Drive gagal');
  if(!j.ok){if(j.kode===401)keluar();const e=new Error(aksi==='masuk'&&C.sandiOtomatis&&j.kode===400?'Kata sandi di skrip Google ditolak.\n\nPemeriksaan: '+await infoSkrip():j.pesan||'Drive menolak');e.status=j.kode;throw e}
  return j;
}
const keB64=blob=>new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result.slice(r.result.indexOf(',')+1));r.onerror=no;r.readAsDataURL(blob)});
const dariB64=t=>Uint8Array.from(atob(t),c=>c.charCodeAt(0));
async function kirimDrive(blob,info,progres){
  const {sesi,added}=await drive('mulai',{...info,size:blob.size});
  for(let off=0;;off+=POTONG){
    const r=await drive('potong',{sesi,offset:off,data:await keB64(blob.slice(off,off+POTONG))});
    progres(Math.min(1,(off+POTONG)/blob.size));
    if(r.selesai)return {id:r.id,added};
    if(off+POTONG>=blob.size)throw new Error('unggahan tidak selesai');
  }
}
async function ambilDrive(it,progres){
  const bagian=[];
  for(let off=0;;){
    const r=await drive('ambil',{id:it.id,offset:off});bagian.push(dariB64(r.data));off=r.berikut;
    if(progres)progres(off/r.total);
    if(off>=r.total)return new Blob(bagian,{type:it.type});
  }
}

async function ambilDaftar(){
  let semua=[];
  if(!SIAP){
    semua=(await bacaLama()).map(f=>({id:f.id,name:f.name,type:f.type,date:f.date,added:f.added,size:f.blob.size,path:'L:'+f.id,thumb:f.tblob?'T:'+f.id:(f.type.startsWith('image')?'L:'+f.id:null),uploader:f.uploader||'Saya',device:f.device||perangkat(),_f:f})).sort((a,b)=>b.added-a.added);
  }else{
    return (await drive('daftar')).items.map(i=>({...i,path:i.id}));
  }
  return Promise.all(semua.map(async i=>({...i,name:await bukaTeks(i.name),uploader:await bukaTeks(i.uploader)})));
}
let tanpaAmbilGambar=false;const tanpaGambar=new Set(),sedangBuat=new Set();
async function buatKecilUlang(it){
  if(sedangBuat.has(it.id))return null;sedangBuat.add(it.id);
  try{
    const t=await kecil(await ambilDrive(it),it.type);if(!t)return null;
    try{it.thumb=(await drive('kecil',{id:it.id,data:await keB64(t)})).thumb}catch(e){}
    return t;
  }catch(e){return null}finally{sedangBuat.delete(it.id)}
}
async function tautan(paths,progres){
  const perlu=[...new Set(paths)].filter(p=>p&&!links[p]);
  if(!SIAP){
    await Promise.all(perlu.map(async p=>{
      try{const it=items.find(i=>i.path===p||i.thumb===p);if(!it)return;
        links[p]=URL.createObjectURL(await bukaBlob(p[0]==='T'?it._f.tblob:it._f.blob,p[0]==='T'?'image/jpeg':it.type))}catch(e){}
    }));
  }else{
    let simpanan=null;if(S.ingat){try{simpanan=await caches.open('pdd-kecil')}catch(e){}}
    const simpanLink=(p,b)=>{links[p]=URL.createObjectURL(b);if(simpanan)simpanan.put('_kecil/'+p,new Response(b)).catch(()=>{})};
    const kecilIds=[],langsung=[];
    for(const p of perlu.filter(p=>p.startsWith('g:')||items.some(i=>i.thumb===p))){
      const ada=simpanan&&await simpanan.match('_kecil/'+p);
      if(ada)links[p]=URL.createObjectURL(await ada.blob());else if(p.startsWith('g:'))langsung.push(p);else kecilIds.push(p);
    }
    // 1. gambar kecil yang tersimpan di Drive
    for(let n=0;n<kecilIds.length;n+=40){
      let g={};try{g=(await drive('ambilKecil',{ids:kecilIds.slice(n,n+40)})).gambar}catch(e){}
      for(const id in g)simpanLink(id,new Blob([dariB64(g[id])],{type:'image/jpeg'}));
    }
    for(const p of kecilIds)if(!links[p])langsung.push(p);
    const itemDari=p=>p.startsWith('g:')?items.find(i=>i.id===p.slice(2)):items.find(i=>i.thumb===p);
    // 2. gambar langsung dari Drive (perlu skrip terbaru)
    if(!tanpaAmbilGambar)for(let n=0;n<langsung.length;n+=12){
      const peta={};langsung.slice(n,n+12).forEach(p=>{const it=itemDari(p);if(it)peta[it.id]=p});
      let g={};try{g=(await drive('ambilGambar',{ids:Object.keys(peta)})).gambar}catch(e){if(/tidak dikenal/i.test(e.message)){tanpaAmbilGambar=true;break}}
      for(const id in g)simpanLink(peta[id],new Blob([dariB64(g[id])],{type:'image/jpeg'}));
    }
    // 3. foto yang masih kosong: buat gambar kecil dari fotonya, simpan ke Drive supaya semua perangkat ikut
    let dibuat=0;
    for(const p of langsung){
      if(links[p])continue;const it=itemDari(p);
      if(!it||isVid(it)||it.size>12*1048576){tanpaGambar.add(p);continue}
      if(dibuat>=4)break;dibuat++;
      const t=await buatKecilUlang(it);if(t)simpanLink(p,t);else tanpaGambar.add(p);
    }
    for(const p of perlu){const it=items.find(i=>i.path===p);if(it)links[p]=URL.createObjectURL(await ambilDrive(it,progres))}
  }
  return p=>links[p];
}
/* gambar kecil agar hemat kuota */
function kecil(file,type){
  return new Promise(done=>{
    const u=URL.createObjectURL(file),v=type.startsWith('video'),el=document.createElement(v?'video':'img');
    let selesai=false;const end=b=>{if(selesai)return;selesai=true;URL.revokeObjectURL(u);done(b)};
    const gambar=()=>{try{const w=v?el.videoWidth:el.naturalWidth,h=v?el.videoHeight:el.naturalHeight;if(!w)return end(null);const k=Math.min(1,360/Math.max(w,h)),c=document.createElement('canvas');c.width=w*k;c.height=h*k;c.getContext('2d').drawImage(el,0,0,c.width,c.height);c.toBlob(end,'image/jpeg',.72)}catch(e){end(null)}};
    el.onerror=()=>end(null);setTimeout(()=>end(null),8000);
    if(v){el.muted=true;el.playsInline=true;el.preload='auto';el.onloadeddata=()=>{el.currentTime=Math.min(.5,(el.duration||1)/2)};el.onseeked=gambar}else el.onload=gambar;
    el.src=u;
  });
}

async function unggah(files,dateFor){
  if(sibuk)return toast('Tunggu unggahan sebelumnya selesai');
  const daftar=[...files];if(!daftar.length)return;
  sibuk=true;let ok=0,last='';const gagal=[],berhasil=[];
  const bar=$('#prog');bar.style.display='block';
  for(const [n,f] of daftar.entries()){
    const lapor=p=>bar.innerHTML=`Mengunggah ${n+1}/${daftar.length}: ${esc(f.name)} (${Math.round(p*100)}%)<i style="width:${p*100}%"></i>`;
    lapor(0);
    try{
      const type=jenis({type:(f.blob||f).type||f.type||'',name:f.name});
      if(!type)throw new Error('bukan foto atau video');
      const blob=f.blob||f;
      if(SIAP&&blob.size>MAKS)throw new Error('lebih dari 500 MB');
      const id=Date.now()+'-'+Math.random().toString(36).slice(2,8);
      if(!SIAP){
        const t0=await kecil(blob,type),rec={enc:1,id,name:await kunciTeks(f.name),type,blob:await kunciBlob(blob),tblob:t0&&await kunciBlob(t0),date:dateFor(f),added:Date.now(),uploader:await kunciTeks(S.nama),device:perangkat()};
        await simpanLokal(rec);items=await ambilDaftar();ok++;last=rec.date;berhasil.push(f);continue;
      }
      const info={name:f.name,type,date:dateFor(f),uploader:S.nama,device:perangkat()};
      const h=await kirimDrive(blob,info,lapor);
      let thumb=null;const t=await kecil(blob,type);
      if(t){try{thumb=(await drive('kecil',{id:h.id,data:await keB64(t)})).thumb}catch(e){}}
      items.unshift({...info,id:h.id,path:h.id,thumb,added:h.added,size:blob.size});ok++;last=info.date;berhasil.push(f);
    }catch(e){gagal.push(f.name+' ('+(e.message==='koneksi ke Drive gagal'?'koneksi terputus, coba lagi':e.message)+')')}
  }
  sibuk=false;bar.style.display='none';
  if(ok){year=+last.slice(0,4);month=+last.slice(5,7)-1;kat=isVid(items[0])?'video':'foto';simpan.set('pdd-kat',kat)}
  render();
  const baris=ok&&document.getElementById('d-'+last);
  if(baris){baris.scrollIntoView({block:'center'});baris.classList.add('kilat')}
  if(gagal.length)alert(`${ok} file berhasil diunggah.\nGagal:\n- ${gagal.join('\n- ')}`);else toast(ok+' file berhasil diunggah');
  return berhasil;
}
function addFor(d){const i=document.createElement('input');i.type='file';i.accept='image/*,video/*';i.multiple=true;i.onchange=()=>unggah(i.files,()=>d);addFor.el=i;i.click()}

/* ===== tampilan ===== */
let kat=simpan.get('pdd-kat')==='video'?'video':'foto';
const urut=(a,b)=>b.date.localeCompare(a.date)||b.added-a.added;
const inMonth=m=>{const k=year+'-'+p2(m+1);return items.filter(i=>i.date.startsWith(k)).sort(urut)};
const gbr=i=>SIAP?`<img data-p="${esc(i.thumb||'g:'+i.id)}" alt="" loading="lazy" decoding="async">`:(i.thumb?`<img data-p="${esc(i.thumb)}" alt="" loading="lazy" decoding="async">`:`<span class="ikon">${isVid(i)?'🎬':'🖼️'}</span>`);
const thumb=i=>`<button class="tb${isVid(i)?' vid':''}" data-v="${esc(i.id)}" aria-label="${esc(i.name)}" title="${esc(i.uploader+' • '+i.device)}">${gbr(i)}</button>`;
const waktu=ms=>{const d=new Date(ms);return d.getDate()+' '+BLN[d.getMonth()].slice(0,3)+', '+p2(d.getHours())+':'+p2(d.getMinutes())};
function aktivitas(){
  if(!items.length)return '';
  const baru=[...items].sort((a,b)=>b.added-a.added).slice(0,6);
  return `<div class="panel"><b>🔔 Unggahan terbaru</b>${baru.map(i=>`<button class="akt" data-v="${esc(i.id)}"><b>${esc(i.uploader)}</b> (${esc(i.device)}) mengunggah ${isVid(i)?'video':'foto'}<small>${waktu(i.added)}</small></button>`).join('')}</div>`;
}
function render(){
  const app=$('#app');if(!S){app.innerHTML='';return}
  if(tampil!=='arsip'){tick();return}
  const now=new Date(),today=ymd(now),td=(simpan.get('pdd-todo')||[]).filter(x=>!x.selesai&&x.tanggal&&x.tanggal<=today).length;
  if(month===null){
    const Y=items.filter(i=>i.date.startsWith(year+'-')),vy=Y.filter(isVid).length;
    let h=`<div class="top"><span class="blk b1" style="font-size:1.3rem;transform:rotate(-2deg)">DOKU27 Reborn</span><span class="mini" id="hdr"></span></div>
    <div class="aku">Masuk sebagai <b>${esc(S.nama)}</b> • ${perangkat()}</div>
    <div class="yr"><button data-y="-1" aria-label="Tahun sebelumnya">‹</button><b class="blk b3">${year}</b><button data-y="1" aria-label="Tahun berikutnya">›</button></div>
    <div class="stats"><div><b>${Y.length-vy}</b>Foto</div><div><b>${vy}</b>Video</div><div><b>${new Set(Y.map(i=>i.date)).size}</b>Hari Terisi</div></div>
    <div class="bar"><button class="btn" data-up="1">＋ Unggah Foto/Video</button>${SIAP?'<button class="btn or" data-nota="1">🧾 Nota Penjualan</button><button class="btn te" data-todo="1">📝 To-Do List'+(td?' ('+td+')':'')+'</button><button class="btn pu" data-cat="1">📓 Catatan Harian</button>':''}${'Notification' in window&&Notification.permission==='default'?'<button class="btn te" data-notif="1">🔔 Aktifkan Notifikasi</button>':''}</div><div id="upz"></div>
    ${lama.length?`<div class="panel">Ada <b>${lama.length} file lama</b> yang hanya tersimpan di perangkat ini.<br><button class="btn or" data-pindah="1">Pindahkan ke Google Drive</button></div>`:''}<div class="grid">`;
    for(let m=0;m<12;m++){
      const L=inMonth(m),v=L.filter(isVid).length,cur=year===now.getFullYear()&&m===now.getMonth(),sampul=L.find(i=>i.thumb)||L.find(i=>!isVid(i));
      h+=`<button class="fold" data-m="${m}">${cur?'<span class="now" style="z-index:1">Bulan Ini</span>':''}<div class="cov" style="--c:${WARNA[m%4]}">${sampul?gbr(sampul):`<span class="num">${p2(m+1)}</span>`}</div><div class="nm">${BLN[m]}<small>${L.length-v} foto • ${v} video</small></div></button>`;
    }
    app.innerHTML=h+'</div>'+aktivitas()+`<div class="bar">${SIAP?tombolHubung():''}<a class="btn pu" href="pasang.html">📲 Pasang Aplikasi / Unduh APK</a><button class="btn" data-keluar="1">Keluar</button></div>`;
  }else{
    const semua=inMonth(month),nV=semua.filter(isVid).length,nF=semua.length-nV,L=semua.filter(i=>(kat==='video')===isVid(i)),by={};L.forEach(i=>(by[i.date]=by[i.date]||[]).push(i));
    const first=new Date(year,month,1).getDay(),total=new Date(year,month+1,0).getDate();
    let cal='<div class="cal">'+HARI.map((n,i)=>`<span class="${i?'':'sun'}">${n.slice(0,3)}</span>`).join('')+'<span></span>'.repeat(first),list='';
    for(let n=1;n<=total;n++){
      const d=year+'-'+p2(month+1)+'-'+p2(n),w=(first+n-1)%7,F=by[d]||[],cls=(F.length?' has':'')+(d===today?' today':'')+(w?'':' sun');
      cal+=`<button class="${cls}" data-go="${d}" aria-label="${HARI[w]}, ${n} ${BLN[month]}">${n}${F.length?`<em>${F.length}</em>`:''}</button>`;
      list+=`<div class="row${d===today?' today':''}" id="d-${d}"><div class="dno ${w?'':'sun'}">${n}</div><div><b class="${w?'':'sun'}">${HARI[w]}</b>${d===today?' • Hari Ini':''}<br><small>${n} ${BLN[month]} ${year}${F.length?' • '+F.length+(kat==='video'?' video':' foto'):''}</small>${F.length?'<div class="th">'+F.map(thumb).join('')+'</div>':''}</div><button class="add" data-add="${d}" aria-label="Unggah untuk ${n} ${BLN[month]}">＋</button></div>`;
    }
    app.innerHTML=`<div class="top"><button class="btn" data-back="1">← Kembali</button><span class="mini" id="hdr"></span></div>
    <h2 style="margin:14px 0 0"><span class="blk b2">${BLN[month]} ${year}</span></h2>
    <div class="dua"><aside><div class="bar"><button class="btn" data-up="1">＋ Unggah</button><button class="btn pu" data-zip="1">⬇ Unduh Rekap Bulanan (ZIP)</button></div><div id="upz"></div><div class="kat" role="group" aria-label="Kategori"><button data-kat="foto" class="${kat==='foto'?'on':''}" aria-pressed="${kat==='foto'}">Foto <b>${nF}</b></button><button data-kat="video" class="${kat==='video'?'on':''}" aria-pressed="${kat==='video'}">Video <b>${nV}</b></button></div>${cal}</div></aside><section>${list}</section></div>`;
  }
  tick();isiGambar();
}
let gbTimer=0;
async function isiGambar(coba=0){
  clearTimeout(gbTimer);
  const sisa=()=>[...document.querySelectorAll('#app img[data-p]:not([src])')].filter(e=>{if(tanpaGambar.has(e.dataset.p)){e.remove();return false}return true});
  const els=sisa();if(!els.length)return;
  try{const u=await tautan(els.map(e=>e.dataset.p));els.forEach(e=>{const g=u(e.dataset.p);if(g)e.src=g})}catch(e){}
  if(coba<12&&sisa().length)gbTimer=setTimeout(()=>isiGambar(coba+1),coba<2?4000:1500);
}
function upPanel(){
  const z=$('#upz');if(z.innerHTML){z.innerHTML='';return}
  z.innerHTML=`<div class="panel"><b>Jenis yang diunggah:</b><br>
  <label><input type="radio" name="jn" value="foto" ${kat==='foto'?'checked':''}> 📷 Foto</label><label><input type="radio" name="jn" value="video" ${kat==='video'?'checked':''}> 🎬 Video</label><br><br>
  <b>Tanggal dokumentasi:</b><br>
  <label><input type="radio" name="dm" value="today" checked> Hari ini</label><label><input type="radio" name="dm" value="file"> Tanggal file</label><label><input type="radio" name="dm" value="pick"> Pilih sendiri</label>
  <input type="date" id="pd" value="${ymd(new Date())}"><br><br><input type="file" id="fi" multiple><br><small id="fk">Ukuran maksimal 500 MB per file.</small></div>`;
  const jn=()=>document.querySelector('input[name=jn]:checked').value,acc=()=>{$('#fi').accept=jn()==='video'?'video/*':'image/*';$('#fk').textContent='Folder tujuan: '+(jn()==='video'?'Video':'Foto')+'. Maksimal 500 MB per file.'};
  acc();document.querySelectorAll('input[name=jn]').forEach(r=>r.onchange=acc);
  $('#fi').onchange=e=>{const mode=document.querySelector('input[name=dm]:checked').value,pd=$('#pd').value,v=jn()==='video',ok=[...e.target.files].filter(f=>v?/^video\//.test(f.type):/^image\//.test(f.type));
    if(ok.length<e.target.files.length)alert('Hanya file '+(v?'video':'foto')+' yang diunggah ke folder ini. '+(e.target.files.length-ok.length)+' file dilewati.');
    if(ok.length)unggah(ok,f=>mode==='file'?ymd(new Date(f.lastModified)):mode==='pick'&&pd?pd:ymd(new Date()))};
}
const muatZip=()=>window.JSZip?Promise.resolve():new Promise((ok,no)=>{const e=document.createElement('script');e.src='lib/jszip.min.js';e.onload=ok;e.onerror=no;document.head.appendChild(e)});
async function zip(){
  const L=inMonth(month);
  if(!L.length)return toast('Belum ada file di bulan ini');
  try{
    await muatZip();
    const z=new JSZip(),used={};
    for(const [n,i] of L.entries()){
      toast(`Mengambil file ${n+1}/${L.length}…`,60000);
      const u=(await tautan([i.path]))(i.path);if(!u)throw 0;
      const r=await fetch(u);
      const key=i.date+'/'+i.name;used[key]=(used[key]||0)+1;
      z.folder(i.date).file(used[key]>1?i.name.replace(/(\.[^.]*)?$/,'_'+used[key]+'$1'):i.name,await r.blob());
    }
    const a=document.createElement('a');a.href=URL.createObjectURL(await z.generateAsync({type:'blob'}));
    a.download=`DOKU27_${year}-${p2(month+1)}_${BLN[month]}.zip`;document.body.appendChild(a);a.click();a.remove();toast('ZIP siap diunduh');
  }catch(e){toast('Gagal membuat ZIP. Periksa koneksi internet.')}
}
async function openView(id){
  const it=items.find(i=>i.id===id);if(!it)return;
  toast('Membuka file…',60000);let url;try{url=(await tautan([it.path],p=>toast(`Membuka file… ${Math.round(p*100)}%`,60000)))(it.path)}catch(e){}
  if(!url)return toast('File tidak dapat dibuka. Periksa koneksi internet.');
  $('#msg').style.display='none';
  const v=$('#view'),unduh=url;
  v.innerHTML=(isVid(it)?`<video src="${esc(url)}" controls playsinline preload="auto"></video>`:`<img src="${esc(url)}" alt="">`)+
  `<div id="rusak" hidden>Format file ini tidak dapat diputar di perangkat ini. Silakan unduh, lalu buka dengan pemutar video.</div>
  <div class="ket">${esc(it.name)} • ${esc(it.date)}<br>Diunggah oleh ${esc(it.uploader)} (${esc(it.device)}), ${waktu(it.added)}</div>
  <div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center"><a class="btn te" href="${esc(unduh)}" download="${esc(it.name)}">⬇ Unduh</a><button class="btn or" data-del="${esc(id)}">Hapus</button><button class="btn" data-close="1">Tutup</button></div>`;
  v.querySelector('video,img').onerror=()=>$('#rusak').hidden=false;
  v.classList.add('on');
}
const tutup=()=>{$('#view').classList.remove('on');$('#view').innerHTML=''};

/* ===== pemberitahuan unggahan baru ===== */
async function cek(){
  if(!S||sibuk)return;
  terakhir=Date.now();
  let d;try{d=await ambilDaftar()}catch(e){return}
  const kenal=new Set(items.map(i=>i.id)),baru=d.filter(i=>!kenal.has(i.id));
  if(!baru.length&&d.length===items.length)return;
  items=d;catat();
  if(baru.length){
    const t=baru.length===1?`${baru[0].uploader} (${baru[0].device}) mengunggah ${isVid(baru[0])?'video':'foto'} baru`:`${baru.length} file baru diunggah`;
    toast('🔔 '+t,6000);
    if(window.Notification&&Notification.permission==='granted')navigator.serviceWorker?.ready.then(r=>r.showNotification('DOKU27 Reborn',{body:t,icon:'icons/v2-192.png'})).catch(()=>{});
  }
  if(tampil==='arsip'&&!$('#upz')?.innerHTML)render();
}

/* ===== masuk dan keluar ===== */
function bukaLogin(){$('#login').classList.add('on');$('#nama').value='';if(C.sandiOtomatis){['#sandi','label[for=sandi]'].forEach(q=>$(q).style.display='none');$('#sandi').required=false}}
document.addEventListener('change',e=>{if(e.target.id==='lihat'){const t=e.target.checked?'text':'password';$('#sandi').type=t;$('#nama').type=t}});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&SIAP&&Date.now()-terakhir>60000)cek()});
async function bukaArsip(){
  $('#login').classList.remove('on');render();scrollTo(0,0);
  if(S&&S.nama){Suara.sapa(S.nama);toast('Selamat datang, '+S.nama+' 👋',3500)}
  if(!SIAP)await amankan();
  if(SIAP&&S.ingat){const c=simpan.get('pdd-daftar');if(c&&c.length){items=c;render()}}
  else toast('Memuat arsip…',60000);
  try{items=await ambilDaftar();$('#msg').style.display='none';catat()}catch(e){toast('Tidak dapat memuat arsip. Periksa koneksi internet.')}
  terakhir=Date.now();
  lama=SIAP?await bacaLama():[];render();
  clearInterval(poll);poll=setInterval(()=>{if(!document.hidden)cek()},120000);
}
const catat=()=>{if(SIAP&&S&&S.ingat)simpan.set('pdd-daftar',items)};
let terakhir=0;
function tombolHubung(){
  const t=simpan.get('pdd-tautan')||{};
  const b=(k,nama,cls)=>t[k]?`<a class="btn ${cls}" target="_blank" rel="noopener" href="${esc(t[k])}">✅ ${nama} Terhubung • Buka</a>`:`<button class="btn ${cls}" data-sambung="${k}">🔗 Hubungkan ${nama}</button>`;
  return b('drive','Google Drive','te')+b('sheets','Google Sheets','or');
}
function keluar(){simpan.set('pdd-tautan',null);simpan.set('pdd-nota',null);simpan.set('pdd-todo',null);simpan.set('pdd-cat',null);simpan.set('pdd-cat-antri',null);cats=null;catAntri=[];todos=null;tampil='arsip';notas=null;nf=null;nd=null;simpan.set('pdd-daftar',null);window.caches&&caches.delete('pdd-kecil');lupakan();Object.values(links).forEach(u=>URL.revokeObjectURL(u));KUNCI=null;S=null;items=[];links={};clearInterval(poll);tutup();month=null;render();bukaLogin()}
$('#lform').onsubmit=async e=>{
  e.preventDefault();
  const ketik=$('#nama').value.trim(),dikenal=await cekNama(ketik);
  // tanpa sambungan Drive hanya daftar di config.js yang berlaku; selain itu skrip Google yang memutuskan
  if(!dikenal&&(!SIAP||C.sandiOtomatis))return $('#lerr').textContent='Nama samaran salah.';
  let nama=rapi(ketik);
  $('#lbtn').disabled=true;$('#lbtn').textContent='Membuka…';$('#lerr').textContent='';
  try{
    if(SIAP&&C.sandiOtomatis){S={nama,token:null};if(tokenDini)tokenDini.then(t=>{if(t&&S&&!S.token){S.token=t;if(S.ingat)ingat()}})} // sandi dinonaktifkan: langsung buka, token diambil di belakang layar
    else if(SIAP){S=null;const j=await drive('masuk',{nama:ketik,sandi:$('#sandi').value});
      if(!j.perNama&&!dikenal){$('#lerr').textContent='Nama samaran salah.';$('#lbtn').disabled=false;$('#lbtn').textContent='Buka Arsip';return}
      if(j.perNama)nama=j.nama;S={token:j.token,nama,perNama:!!j.perNama}}
    else throw{status:0}
    KUNCI=(!SIAP||(await bacaLama()).length)?await buatKunci($('#sandi').value||C.sandiOtomatis||''):null;
    S.ingat=$('#ingat').checked;if(S.ingat)await ingat();else await lupakan();
    $('#nama').value='';$('#sandi').value='';bukaArsip();
  }
  catch(x){$('#lerr').textContent=x.status===400?'Nama atau kata sandi salah.':x.status===429?x.message:'Koneksi terlalu lambat atau terputus. Coba lagi, atau pindah ke jaringan yang lebih lancar (misalnya data seluler).'}
  $('#lbtn').disabled=false;$('#lbtn').textContent='Buka Arsip';
};

/* file lama dari versi sebelumnya (tersimpan di perangkat) */
function db(){return new Promise(res=>{try{const r=indexedDB.open('pdd-arsip',1);r.onupgradeneeded=()=>r.result.createObjectStore('f',{keyPath:'id'});r.onsuccess=()=>res(r.result);r.onerror=()=>res(null)}catch(e){res(null)}})}
async function bacaLama(){const d=await db();if(!d)return[];return new Promise(res=>{try{const q=d.transaction('f').objectStore('f').getAll();q.onsuccess=()=>res(q.result);q.onerror=()=>res([])}catch(e){res([])}})}
async function simpanLokal(o){const d=await db();if(!d)throw new Error('penyimpanan perangkat tidak tersedia');return new Promise((ok,no)=>{const t=d.transaction('f','readwrite');t.objectStore('f').put(o);t.oncomplete=ok;t.onerror=t.onabort=()=>no(new Error('penyimpanan perangkat penuh'))})}
async function hapusLokal(id){const d=await db();return new Promise((ok,no)=>{const t=d.transaction('f','readwrite');t.objectStore('f').delete(id);t.oncomplete=ok;t.onerror=no})}
async function amankan(){
  for(const f of await bacaLama()){
    if(f.enc)continue;
    try{
      const blob=await kunciBlob(f.blob);
      if((await bukaBlob(blob,f.type)).size!==f.blob.size)continue;
      await simpanLokal({...f,enc:1,blob,tblob:f.tblob&&await kunciBlob(f.tblob),name:String(f.name).startsWith('enc:')?f.name:await kunciTeks(f.name),uploader:await kunciTeks(await bukaTeks(f.uploader||'Saya'))});
    }catch(e){}
  }
}
async function pindah(){
  const asal=new Map();
  for(const f of lama){try{asal.set({name:await bukaTeks(f.name),type:f.type,date:f.date,blob:await bukaBlob(f.blob,f.type)},f)}catch(e){}}
  const ok=(await unggah([...asal.keys()],f=>f.date)||[]).map(x=>asal.get(x)),d=await db();
  if(d)ok.forEach(f=>d.transaction('f','readwrite').objectStore('f').delete(f.id));
  lama=lama.filter(f=>!ok.includes(f));render();
}

/* ===== nota penjualan ===== */
let tampil='arsip',notas=null,nf=null,nd=null,notaBulan=ymd(new Date()).slice(0,7),notaErr='';
const angka=v=>+String(v==null?'':v).replace(/\D/g,'')||0;
const ribu=v=>v>0&&v<1000?v*1000:v;
const fmtH=v=>angka(v)?angka(v).toLocaleString('id-ID'):'';
const rp=n=>'Rp '+Math.round(n).toLocaleString('id-ID');
const KAT={jasa:'Penjualan Jasa',kemandirian:'Hasil Kemandirian'};
const geserBulan=(k,d)=>{const t=new Date(+k.slice(0,4),+k.slice(5,7)-1+d,1);return t.getFullYear()+'-'+p2(t.getMonth()+1)};
const hitung=it=>it.reduce((a,i)=>a+(+i.qty||0)*(+i.harga||0),0);
const noNota=n=>'No. '+String(n.no).padStart(4,'0');
const tglPanjang=d=>{const t=new Date(d+'T00:00:00');return HARI[t.getDay()]+', '+t.getDate()+' '+BLN[t.getMonth()]+' '+t.getFullYear()};
async function bukaNota(){
  tampil='nota';nd=null;nf=null;notaErr='';scrollTo(0,0);
  const c=S.ingat&&simpan.get('pdd-nota');
  if(notas===null&&c){notas=c;renderNota()} // tampil seketika dari salinan terakhir, lalu diperbarui di belakang
  else if(notas===null)$('#app').innerHTML='<div class="panel">Memuat nota…</div>';
  try{notas=(await drive('notaDaftar')).nota;if(S.ingat)simpan.set('pdd-nota',notas)}
  catch(e){if(notas===null||!c)notas=null;if(!c||notas===null)notaErr=/tidak dikenal/i.test(e.message)?'upd':'Tidak dapat memuat nota. Periksa koneksi internet.'}
  if(tampil==='nota'&&!nf)renderNota();
}
function renderNota(){
  const app=$('#app'),atas=`<div class="top"><button class="btn" data-nback="1">← Kembali</button><span class="mini" id="hdr"></span></div><i class="notaw"></i>`;
  if(notaErr==='upd'){app.innerHTML=atas+`<div class="panel"><b>Skrip Google perlu diperbarui</b><ol><li>Salin kode terbaru dari <a href="https://github.com/devixbyte-star/pdd-27reborn/blob/main/google-drive.gs" target="_blank" rel="noopener">google-drive.gs</a>, tempel menggantikan kode lama di Apps Script, lalu simpan.</li><li>Deploy → Kelola deployment → ✏️ → Versi: Versi baru → Deploy.</li><li>Buka aplikasi lagi.</li></ol></div>`;notaErr='';notas=null;tick();return}
  if(notaErr){app.innerHTML=atas+`<div class="panel">${esc(notaErr)}</div>`;notaErr='';notas=null;tick();return}
  if(nf){
    app.innerHTML=atas+`<h2 style="margin:14px 0"><span class="blk b2">${nf.id?'Ubah Nota':'Nota Baru'}</span></h2>
    <div class="panel nform">
      <label>Ditulis oleh<input id="n-o" type="text" maxlength="30" value="${esc(nf.oleh||simpan.get('pdd-penulis')||S.nama)}" placeholder="Nama penulis nota" autocomplete="off"></label>
      <label>Nama Pelanggan<input id="n-p" type="text" maxlength="80" value="${esc(nf.pelanggan)}" placeholder="Contoh: Bu Sari"></label>
      <label>Tanggal<input id="n-t" type="date" value="${esc(nf.tanggal)}"></label>
      <label>Jenis<select id="n-k"><option value="jasa"${nf.kategori==='jasa'?' selected':''}>Penjualan Jasa</option><option value="kemandirian"${nf.kategori==='kemandirian'?' selected':''}>Hasil Kemandirian</option></select></label>
      <b>Rincian</b><small>Satu nota boleh berisi banyak barang atau jasa. Tekan <b>Enter</b> untuk pindah kolom; Enter di kolom harga membuka baris berikutnya.</small>
      ${nf.items.map((i,x)=>`<div class="irow"><input class="in-n" type="text" maxlength="100" placeholder="Nama barang atau jasa" value="${esc(i.nama)}"><input class="in-q" type="number" min="1" inputmode="numeric" value="${esc(i.qty)}" aria-label="Jumlah"><input class="in-h" type="text" inputmode="numeric" autocomplete="off" placeholder="Harga (ketik 5 = 5.000)" value="${esc(fmtH(i.harga))}" aria-label="Harga satuan"><button type="button" class="add" data-ndelrow="${x}" aria-label="Hapus baris">✕</button><span class="sub" data-sub="${x}"></span></div>`).join('')}
      <button type="button" class="btn" data-nrow="1">＋ Tambah Barang / Jasa Lain</button>
      <div class="totalbar">TOTAL <b id="n-total">Rp 0</b></div>
      <label>Pembayaran<select id="n-b"><option value="lunas"${nf.bayar==='lunas'?' selected':''}>Lunas</option><option value="belum"${nf.bayar==='belum'?' selected':''}>Belum Lunas</option></select></label>
      <label>Catatan<textarea id="n-c" rows="2" maxlength="300">${esc(nf.catatan)}</textarea></label>
      <div id="n-err" role="alert" style="color:#b42b05;font-weight:700"></div>
      <button class="btn pu" data-nsimpan="1">Simpan Nota</button>
    </div>`;hitungForm();tick();return}
  const n=nd!==null&&notas.find(x=>x.id===nd);
  if(n){
    app.innerHTML=atas+`<div class="struk" id="struk"><h3>DOKU27 REBORN</h3><div class="ctr">${esc(KAT[n.kategori])}</div><hr>
      <div class="kv"><span>${noNota(n)}</span><span>${esc(tglPanjang(n.tanggal))}</span></div>
      <div class="kv"><span>Pelanggan</span><b>${esc(n.pelanggan||'Umum')}</b></div><hr>
      ${n.items.map(i=>`<div class="it"><div>${esc(i.nama)}</div><div class="kv"><span>${i.qty} × ${rp(i.harga)}</span><span>${rp(i.qty*i.harga)}</span></div></div>`).join('')}<hr>
      <div class="kv big"><span>TOTAL</span><b>${rp(n.total)}</b></div>
      <div class="kv"><span>Status</span><b class="${n.bayar==='lunas'?'lns':'bl'}">${n.bayar==='lunas'?'LUNAS':'BELUM LUNAS'}</b></div>
      ${n.catatan?`<hr><div class="cat">${esc(n.catatan)}</div>`:''}<hr><div class="ctr kecil">Dicatat oleh ${esc(n.oleh||'-')}<br>Terima kasih</div></div>
    <div class="bar noprint"><button class="btn pu" data-ncetak="1">🖨️ Cetak / Simpan PDF</button><button class="btn te" data-nsalin="${esc(n.id)}">📋 Salin Teks</button><button class="btn" data-nubah="${esc(n.id)}">✏️ Ubah</button><button class="btn or" data-nhapus="${esc(n.id)}">Hapus</button></div>`;tick();return}
  const L=notas.filter(x=>x.tanggal.startsWith(notaBulan)).sort((a,b)=>b.tanggal.localeCompare(a.tanggal)||b.no-a.no);
  const lunas=L.filter(x=>x.bayar==='lunas').reduce((a,x)=>a+x.total,0),belum=L.filter(x=>x.bayar!=='lunas').reduce((a,x)=>a+x.total,0);
  const jasa=L.filter(x=>x.kategori==='jasa').reduce((a,x)=>a+x.total,0),mandiri=L.filter(x=>x.kategori==='kemandirian').reduce((a,x)=>a+x.total,0);
  app.innerHTML=atas+`<h2 style="margin:14px 0 0"><span class="blk b2">Nota Penjualan</span></h2>
    <div class="yr"><button data-nbln="-1" aria-label="Bulan sebelumnya">‹</button><b class="blk b3" style="font-size:1.1rem">${BLN[+notaBulan.slice(5)-1]} ${notaBulan.slice(0,4)}</b><button data-nbln="1" aria-label="Bulan berikutnya">›</button></div>
    <div class="stats big2"><div><b>${rp(lunas)}</b>Sudah Diterima</div><div><b>${rp(belum)}</b>Belum Lunas</div></div>
    <div class="stats"><div><b>${L.length}</b>Nota</div><div><b>${rp(jasa)}</b>Dari Jasa</div><div><b>${rp(mandiri+jasa)}</b>Kemandirian<small style="display:block;font-weight:600">(jasa + hasil kemandirian)</small></div></div>
    <div class="bar"><button class="btn" data-nbaru="1">＋ Buat Nota Baru</button></div>
    ${L.length?L.map(x=>`<div class="nwrap"><button class="nrow" data-nbuka="${esc(x.id)}"><span class="dno">${x.tanggal.slice(8)}</span><span class="isi"><b>${esc(x.pelanggan||'Umum')}</b><small>${noNota(x)} • ${esc(KAT[x.kategori])}</small></span><span class="hrg">${rp(x.total)}<small class="${x.bayar==='lunas'?'lns':'bl'}">${x.bayar==='lunas'?'Lunas':'Belum Lunas'}</small></span></button><div class="naks"><button class="add" data-nubah="${esc(x.id)}" aria-label="Ubah nota" title="Ubah nota">✏️</button><button class="add" data-nlunas="${esc(x.id)}" aria-label="Ganti status bayar" title="${x.bayar==='lunas'?'Tandai belum lunas':'Tandai lunas'}">${x.bayar==='lunas'?'↩️':'✅'}</button></div></div>`).join(''):'<div class="empty">Belum ada nota di bulan ini.</div>'}`;
  tick();
}
function bacaForm(){
  nf.pelanggan=$('#n-p').value;nf.oleh=$('#n-o').value;nf.tanggal=$('#n-t').value;nf.kategori=$('#n-k').value;nf.bayar=$('#n-b').value;nf.catatan=$('#n-c').value;
  nf.items=[...document.querySelectorAll('.irow')].map(r=>({nama:r.querySelector('.in-n').value,qty:r.querySelector('.in-q').value,harga:ribu(angka(r.querySelector('.in-h').value))}));
}
function hitungForm(){
  let tot=0;
  document.querySelectorAll('.irow').forEach((r,x)=>{const v=(+r.querySelector('.in-q').value||0)*angka(r.querySelector('.in-h').value);tot+=v;r.querySelector('.sub').textContent=v?'= '+rp(v):''});
  const el=$('#n-total');if(el)el.textContent=rp(tot);
}
document.addEventListener('keydown',e=>{
  const t=e.target;if(e.key!=='Enter'||!t.closest||!t.closest('.irow')||e.isComposing)return;
  e.preventDefault();const row=t.closest('.irow');
  if(t.classList.contains('in-n')){const q=row.querySelector('.in-q');q.focus();q.select()}
  else if(t.classList.contains('in-q')){const h=row.querySelector('.in-h');h.focus();h.select()}
  else{
    const rows=[...document.querySelectorAll('.irow')],i=rows.indexOf(row);
    if(i<rows.length-1)return rows[i+1].querySelector('.in-n').focus();
    if(!row.querySelector('.in-n').value.trim())return row.querySelector('.in-n').focus();
    bacaForm();nf.items.push({nama:'',qty:1,harga:''});renderNota();
    const b=[...document.querySelectorAll('.irow')].pop().querySelector('.in-n');b.focus();b.scrollIntoView({block:'center'});
  }
});
document.addEventListener('input',e=>{const t=e.target;if(t.classList&&t.classList.contains('in-h')){t.value=fmtH(t.value)}if(t.closest('.irow'))hitungForm()});
document.addEventListener('focusout',e=>{const t=e.target;if(t.classList&&t.classList.contains('in-h')){const v=angka(t.value);t.value=fmtH(ribu(v));hitungForm()}});
async function simpanNota(btn){
  bacaForm();const err=$('#n-err');
  const items=nf.items.map(i=>({nama:i.nama.trim(),qty:+i.qty||0,harga:+i.harga||0})).filter(i=>i.nama);
  if(!nf.tanggal)return err.textContent='Tanggal wajib diisi.';
  if(!items.length)return err.textContent='Isi minimal satu barang atau jasa.';
  if(items.some(i=>i.qty<=0))return err.textContent='Jumlah harus lebih dari 0.';
  btn.disabled=true;btn.textContent='Menyimpan…';
  try{
    const pn=(nf.oleh||'').trim()||S.nama;simpan.set('pdd-penulis',pn);
    const r=(await drive('notaSimpan',{oleh:pn,nota:{id:nf.id,tanggal:nf.tanggal,pelanggan:nf.pelanggan.trim(),kategori:nf.kategori,items,bayar:nf.bayar,catatan:nf.catatan.trim()}})).nota;
    const x=notas.findIndex(n=>n.id===r.id);if(x>=0)notas[x]=r;else notas.push(r);
    if(S.ingat)simpan.set('pdd-nota',notas);notaBulan=r.tanggal.slice(0,7);nf=null;nd=r.id;renderNota();scrollTo(0,0);toast('Nota tersimpan');
  }catch(e){btn.disabled=false;btn.textContent='Simpan Nota';err.textContent=/tidak dikenal/i.test(e.message)?'Skrip Google perlu diperbarui (lihat panduan).':'Gagal menyimpan: '+e.message}
}
async function gantiLunas(id){
  const n=notas.find(x=>x.id===id);if(!n)return;
  const baru=n.bayar==='lunas'?'belum':'lunas';
  try{const r=(await drive('notaSimpan',{oleh:n.oleh,nota:{id:n.id,tanggal:n.tanggal,pelanggan:n.pelanggan,kategori:n.kategori,items:n.items,bayar:baru,catatan:n.catatan||''}})).nota;
    notas[notas.findIndex(x=>x.id===id)]=r;if(S.ingat)simpan.set('pdd-nota',notas);renderNota();toast(baru==='lunas'?'Ditandai lunas':'Ditandai belum lunas')}
  catch(e){toast('Gagal mengubah status')}
}
async function hapusNota(id){
  try{await drive('notaHapus',{id});notas=notas.filter(n=>n.id!==id);if(S.ingat)simpan.set('pdd-nota',notas);nd=null;renderNota();toast('Nota dihapus')}catch(e){toast('Gagal menghapus nota')}
}
function salinNota(id){
  const n=notas.find(x=>x.id===id);if(!n)return;
  const t=['DOKU27 REBORN',KAT[n.kategori],noNota(n)+' | '+tglPanjang(n.tanggal),'Pelanggan: '+(n.pelanggan||'Umum'),'',...n.items.map(i=>`${i.nama}\n  ${i.qty} x ${rp(i.harga)} = ${rp(i.qty*i.harga)}`),'','TOTAL: '+rp(n.total),'Status: '+(n.bayar==='lunas'?'LUNAS':'BELUM LUNAS')].concat(n.catatan?['','Catatan: '+n.catatan]:[]).join('\n');
  (navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(()=>toast('Teks nota disalin'),()=>toast('Tidak dapat menyalin'));
}

/* ===== to-do list: tersimpan dulu di perangkat, dikirim ke Drive saat ada sinyal ===== */
let todos=null,antri=simpan.get('pdd-todo-antri')||[],sinkronJalan=false,skripLama=false,todoMuat=false;
const idOp=o=>o.todo?o.todo.id:o.id;
const simpanTodo=()=>{simpan.set('pdd-todo',todos);simpan.set('pdd-todo-antri',antri)};
const tanggalTodo=d=>{const n=new Date(),b=new Date(n.getFullYear(),n.getMonth(),n.getDate()+1),t=new Date(d+'T00:00:00');return d===ymd(n)?'Hari Ini':d===ymd(b)?'Besok':HARI[t.getDay()]+', '+t.getDate()+' '+BLN[t.getMonth()]};
function terapkanAntri(daftar){
  let r=daftar.slice();
  for(const o of antri){if(o.op==='simpan'){const i=r.findIndex(x=>x.id===o.todo.id);if(i>=0)r[i]=o.todo;else r.push(o.todo)}else r=r.filter(x=>x.id!==o.id)}
  return r;
}
function antriKan(op){antri=antri.filter(o=>idOp(o)!==idOp(op));antri.push(op);simpanTodo()}
async function sinkron(){
  if(sinkronJalan||!antri.length||!S||skripLama)return;
  sinkronJalan=true;
  try{
    while(antri.length&&S){
      const op=antri[0];
      if(op.op==='simpan')await drive('todoSimpan',{todo:op.todo});else await drive('todoHapus',{id:op.id});
      const i=antri.indexOf(op);if(i>=0)antri.splice(i,1);simpanTodo();
    }
  }catch(e){if(/tidak dikenal/i.test(e.message))skripLama=true}
  sinkronJalan=false;if(tampil==='todo')isiTodo();
}
async function muatTodo(){
  todoMuat=true;if(tampil==='todo')isiTodo();
  try{const d=(await drive('todoDaftar')).todo;todos=terapkanAntri(d);simpanTodo();skripLama=false}
  catch(e){if(/tidak dikenal/i.test(e.message))skripLama=true}
  todoMuat=false;if(tampil==='todo')isiTodo();
}
async function bukaTodo(){
  tampil='todo';scrollTo(0,0);skripLama=false;
  if(todos===null)todos=simpan.get('pdd-todo')||[];
  renderTodo();
  await sinkron();await muatTodo();
}
function renderTodo(){
  $('#app').innerHTML=`<div class="top"><button class="btn" data-tback="1">← Kembali</button><span class="mini" id="hdr"></span></div>
  <div class="dua"><aside><div class="thero"><span class="tfl">📝</span><h2><span class="blk b2">To-Do List</span></h2><p>Catatan tugas untuk hari ke depan</p><div class="tprog"><i id="tbar"></i></div><small id="tcount"></small></div>
  <form id="tform" class="panel nform"><label>Ditulis oleh<input id="t-oleh" type="text" maxlength="30" value="${esc(simpan.get('pdd-penulis')||S.nama)}" placeholder="Nama penulis tugas" autocomplete="off" required></label>
  <label>Tugas<input id="t-teks" type="text" maxlength="200" placeholder="Contoh: Cetak banner untuk Bu Sari" autocomplete="off" required></label>
  <label>Tanggal (boleh tanggal yang sudah lewat)<input id="t-tgl" type="date" value="${ymd(new Date())}"></label>
  <div class="chips"><button type="button" class="btn" data-tq="-7">7 Hari Lalu</button><button type="button" class="btn" data-tq="-1">Kemarin</button><button type="button" class="btn" data-tq="0">Hari Ini</button><button type="button" class="btn" data-tq="1">Besok</button><button type="button" class="btn" data-tq="2">Lusa</button><button type="button" class="btn" data-tq="7">Minggu Depan</button></div>
  <label class="cbx"><input type="checkbox" id="t-sel"> Sudah selesai</label><button class="btn pu" type="submit">＋ Tambah Tugas</button></form></aside>
  <section><div id="tstatus" class="aku"></div><div id="tlist"></div></section></div>`;
  isiTodo();tick();
}
function isiTodo(){
  const L=$('#tlist');if(!L)return;
  const hariIni=ymd(new Date()),urut=(a,b)=>(a.tanggal||'9999').localeCompare(b.tanggal||'9999')||a.dibuat-b.dibuat;
  const buka=todos.filter(x=>!x.selesai).sort(urut),sel=todos.filter(x=>x.selesai).sort((a,b)=>b.dibuat-a.dibuat);
  const baris=x=>`<div class="trow${x.selesai?' sel':''}${!x.selesai&&x.tanggal&&x.tanggal<hariIni?' tlt':''}"><button class="cek" data-tcek="${esc(x.id)}" aria-label="Tandai selesai">${x.selesai?'☑':'☐'}</button><div class="tt"><span>${esc(x.teks)}</span><small class="pn">✍️ Ditulis oleh <b>${esc(x.oleh||'-')}</b>${x.tanggal?' • 🗓️ '+tanggalTodo(x.tanggal):''}</small></div><button class="add" data-thapus="${esc(x.id)}" aria-label="Hapus">✕</button></div>`;
  const grup=(j,a)=>a.length?`<div class="tjudul ${/Terlambat/.test(j)?'r':/Hari Ini/.test(j)?'y':/Selesai/.test(j)?'g':'p'}">${j} (${a.length})</div>`+a.map(baris).join(''):'';
  const tlt=buka.filter(x=>x.tanggal&&x.tanggal<hariIni),hi=buka.filter(x=>x.tanggal===hariIni),nanti=buka.filter(x=>x.tanggal>hariIni),tanpa=buka.filter(x=>!x.tanggal);
  const tg={};nanti.forEach(x=>(tg[x.tanggal]=tg[x.tanggal]||[]).push(x));
  L.innerHTML=(buka.length?grup('⚠️ Terlambat',tlt)+grup('📌 Hari Ini',hi)+Object.keys(tg).sort().map(d=>grup('🗓️ '+tanggalTodo(d),tg[d])).join('')+grup('Tanpa Tanggal',tanpa):'<div class="empty">Belum ada tugas. Tambahkan lewat formulir.</div>')
    +(sel.length?grup('✅ Selesai',sel.slice(0,15))+'<div class="bar"><button class="btn" data-tbersih="1">Hapus Semua yang Selesai</button></div>':'');
  const tot=todos.length,dn=sel.length;$('#tbar').style.width=(tot?Math.round(dn/tot*100):0)+'%';$('#tcount').textContent=tot?`${dn} dari ${tot} tugas selesai`:'Mulai tambahkan tugas pertama Anda';
  $('#tstatus').textContent=antri.length?`⏳ ${antri.length} perubahan menunggu sinyal. Sudah tersimpan di perangkat ini dan akan terkirim otomatis.`:skripLama?'⚠️ Skrip Google perlu diperbarui agar tugas bisa dibagikan. Sementara tersimpan di perangkat ini.':todoMuat?'🔄 Menyinkronkan…':'✅ Tersinkron dengan Google Sheets';
}
function tambahTodo(){
  const teks=$('#t-teks').value.trim(),pn=($('#t-oleh').value.trim()||S.nama).slice(0,30);if(!teks)return;simpan.set('pdd-penulis',pn);
  const x={id:'t'+Date.now().toString(36)+Math.random().toString(36).slice(2,8),teks,tanggal:$('#t-tgl').value||'',selesai:$('#t-sel').checked,oleh:pn,dibuat:Date.now()};
  todos.push(x);antriKan({op:'simpan',todo:x});$('#t-teks').value='';$('#t-sel').checked=false;isiTodo();sinkron();
}
function ubahTodo(id,f){const x=todos.find(t=>t.id===id);if(!x)return;f(x);antriKan({op:'simpan',todo:{...x}});isiTodo();sinkron()}
function hapusTodo(id){todos=todos.filter(x=>x.id!==id);antriKan({op:'hapus',id});isiTodo();sinkron()}
document.addEventListener('submit',e=>{if(e.target.id==='tform'){e.preventDefault();tambahTodo()}});
addEventListener('online',()=>{sinkron();sinkronCat()});
/* ===== catatan harian (tersimpan di tab "Catatan Harian" pada Google Sheets, sama seperti To-Do) ===== */
let cats=null,catAntri=simpan.get('pdd-cat-antri')||[],catJalan=false,catLama=false,catMuat=false,catUbah=null;
const simpanCat=()=>{simpan.set('pdd-cat',cats);simpan.set('pdd-cat-antri',catAntri)};
const antriCat=op=>{catAntri=catAntri.filter(o=>(o.catatan?o.catatan.id:o.id)!==(op.catatan?op.catatan.id:op.id));catAntri.push(op);simpanCat()};
const terapCat=d=>{let r=d.slice();for(const o of catAntri){if(o.op==='simpan'){const i=r.findIndex(x=>x.id===o.catatan.id);if(i>=0)r[i]=o.catatan;else r.push(o.catatan)}else r=r.filter(x=>x.id!==o.id)}return r};
async function sinkronCat(){
  if(catJalan||!catAntri.length||!S||catLama)return;
  catJalan=true;
  try{while(catAntri.length&&S){const op=catAntri[0];if(op.op==='simpan')await drive('catSimpan',{catatan:op.catatan});else await drive('catHapus',{id:op.id});const i=catAntri.indexOf(op);if(i>=0)catAntri.splice(i,1);simpanCat()}}
  catch(e){if(/tidak dikenal/i.test(e.message))catLama=true}
  catJalan=false;if(tampil==='cat')isiCat();
}
async function muatCat(){
  catMuat=true;if(tampil==='cat')isiCat();
  try{cats=terapCat((await drive('catDaftar')).catatan);simpanCat();catLama=false}catch(e){if(/tidak dikenal/i.test(e.message))catLama=true}
  catMuat=false;if(tampil==='cat')isiCat();
}
async function bukaCat(){
  tampil='cat';scrollTo(0,0);catLama=false;catUbah=null;
  if(cats===null)cats=simpan.get('pdd-cat')||[];
  renderCat();await sinkronCat();await muatCat();
}
function renderCat(){
  $('#app').innerHTML=`<div class="top"><button class="btn" data-tback="1">← Kembali</button><span class="mini" id="hdr"></span></div>
  <div class="dua"><aside><div class="thero"><span class="tfl">📓</span><h2><span class="blk b3">Catatan Harian</span></h2><p>Tulis kegiatan hari ini, atau isi hari yang terlewat</p></div>
  <form id="cform" class="panel nform"><label>Ditulis oleh<input id="c-oleh" type="text" maxlength="30" value="${esc(simpan.get('pdd-penulis')||S.nama)}" placeholder="Nama penulis catatan" autocomplete="off" required></label>
  <label>Tanggal (boleh tanggal yang sudah lewat)<input id="c-tgl" type="date" value="${ymd(new Date())}" required></label>
  <div class="chips"><button type="button" class="btn" data-cq="-7">7 Hari Lalu</button><button type="button" class="btn" data-cq="-2">Lusa Lalu</button><button type="button" class="btn" data-cq="-1">Kemarin</button><button type="button" class="btn" data-cq="0">Hari Ini</button></div>
  <label>Catatan<textarea id="c-teks" rows="4" maxlength="2000" placeholder="Contoh: Cetak banner Bu Sari, rapat jam 10, foto kegiatan di aula" required></textarea></label>
  <button class="btn pu" id="c-simpan" type="submit">＋ Simpan Catatan</button></form></aside>
  <section><div id="cstatus" class="aku"></div><div id="clist"></div></section></div>`;
  isiCat();tick();
}
function isiCat(){
  const L=$('#clist');if(!L)return;
  const per={};(cats||[]).forEach(x=>(per[x.tanggal||'-']=per[x.tanggal||'-']||[]).push(x));
  const hari=Object.keys(per).sort().reverse();
  L.innerHTML=hari.length?hari.map(d=>{const t=new Date(d+'T00:00:00'),n=per[d].sort((a,b)=>a.dibuat-b.dibuat);
    return `<div class="tjudul p">📅 ${d==='-'?'Tanpa Tanggal':HARI[t.getDay()]+', '+t.getDate()+' '+BLN[t.getMonth()]+' '+t.getFullYear()} (${n.length})</div>`+n.map(x=>`<div class="trow cat"><div class="tt"><span>${esc(x.teks)}</span><small class="pn">✍️ Ditulis oleh <b>${esc(x.oleh||'-')}</b>${x.dibuat?' • 🕒 '+p2(new Date(x.dibuat).getHours())+':'+p2(new Date(x.dibuat).getMinutes()):''}</small></div><button class="add" data-cubah="${esc(x.id)}" aria-label="Ubah">✏️</button><button class="add" data-chapus="${esc(x.id)}" aria-label="Hapus">✕</button></div>`).join('')}).join(''):'<div class="empty">Belum ada catatan. Tulis catatan pertama lewat formulir.</div>';
  $('#cstatus').textContent=catAntri.length?`⏳ ${catAntri.length} perubahan menunggu sinyal. Sudah tersimpan di perangkat ini dan akan terkirim otomatis.`:catLama?'⚠️ Skrip Google perlu diperbarui agar catatan bisa dibagikan. Sementara tersimpan di perangkat ini.':catMuat?'🔄 Menyinkronkan…':'✅ Tersinkron dengan Google Sheets';
}
function simpanCatatan(){
  const teks=$('#c-teks').value.trim(),tgl=$('#c-tgl').value,pn=($('#c-oleh').value.trim()||S.nama).slice(0,30);if(!teks||!tgl)return;simpan.set('pdd-penulis',pn);
  const lama=catUbah&&cats.find(c=>c.id===catUbah),x={id:lama?lama.id:'c'+Date.now().toString(36)+Math.random().toString(36).slice(2,8),tanggal:tgl,teks,oleh:pn,dibuat:lama?lama.dibuat:Date.now()};
  if(lama)cats[cats.indexOf(lama)]=x;else cats.push(x);
  antriCat({op:'simpan',catatan:x});catUbah=null;$('#c-teks').value='';$('#c-simpan').textContent='＋ Simpan Catatan';isiCat();sinkronCat();
}
function hapusCat(id){cats=cats.filter(x=>x.id!==id);antriCat({op:'hapus',id});isiCat();sinkronCat()}
document.addEventListener('submit',e=>{if(e.target.id==='cform'){e.preventDefault();simpanCatatan()}});
setInterval(()=>{if(!document.hidden&&S&&!catLama)sinkronCat()},15000);
setInterval(()=>{if(!document.hidden&&tampil==='cat'&&!catJalan&&!catAntri.length)muatCat()},60000);

setInterval(()=>{if(!document.hidden&&S&&!skripLama)sinkron()},15000);
setInterval(()=>{if(!document.hidden&&tampil==='todo'&&!sinkronJalan&&!antri.length)muatTodo()},60000);

document.addEventListener('click',async e=>{
  const t=e.target.closest('button');if(!t)return;const d=t.dataset;
  if(t.id==='enter'){if(S||await pulihkan())bukaArsip();else bukaLogin();$('#splash').classList.add('off');return}
  if(d.y){year+=+d.y;render()}
  else if(d.m!==undefined){month=+d.m;render();scrollTo(0,0)}
  else if(d.back){month=null;render();scrollTo(0,0)}
  else if(d.up)upPanel();
  else if(d.add)addFor(d.add);
  else if(d.go)document.getElementById('d-'+d.go).scrollIntoView({behavior:'smooth',block:'center'});
  else if(d.zip)zip();
  else if(d.v)openView(d.v);
  else if(d.close)tutup();
  else if(d.keluar)keluar();
  else if(d.nota)bukaNota();
  else if(d.kat){kat=d.kat==='video'?'video':'foto';simpan.set('pdd-kat',kat);render()}
  else if(d.sambung){
    const k=d.sambung,nama=k==='drive'?'Google Drive':'Google Sheets';t.disabled=true;t.textContent='Menghubungkan…';
    try{const j=await drive(k==='drive'?'driveSambung':'sheetsSambung');const m=simpan.get('pdd-tautan')||{};m[k]=j.url;simpan.set('pdd-tautan',m);toast(nama+' terhubung');render()}
    catch(x){t.disabled=false;t.textContent='🔗 Hubungkan '+nama;alert('Gagal menghubungkan '+nama+': '+x.message+(k==='sheets'?'\n\nPemilik akun perlu menjalankan fungsi sambungkanSheets sekali di Apps Script untuk memberi izin, lalu Deploy versi baru.':''))}
  }
  else if(d.todo)bukaTodo();
  else if(d.cat)bukaCat();
  else if(d.cq){const n=new Date();n.setDate(n.getDate()+(+d.cq));$('#c-tgl').value=ymd(n)}
  else if(d.chapus){if(d.sure!=='1'){t.dataset.sure='1';t.textContent='Yakin?';return}hapusCat(d.chapus)}
  else if(d.cubah){const x=cats.find(c=>c.id===d.cubah);if(x){catUbah=x.id;$('#c-tgl').value=x.tanggal;$('#c-teks').value=x.teks;$('#c-oleh').value=x.oleh||'';$('#c-simpan').textContent='💾 Simpan Perubahan';scrollTo(0,0);$('#c-teks').focus()}}
  else if(d.tback){tampil='arsip';render();scrollTo(0,0)}
  else if(d.tcek)ubahTodo(d.tcek,x=>{x.selesai=!x.selesai});
  else if(d.tq){const n=new Date();n.setDate(n.getDate()+(+d.tq));$('#t-tgl').value=ymd(n)}
  else if(d.tbersih){todos.filter(x=>x.selesai).forEach(x=>hapusTodo(x.id))}
  else if(d.thapus){if(d.sure!=='1'){t.dataset.sure='1';t.textContent='Yakin?';return}hapusTodo(d.thapus)}
  else if(d.nback){if(nf){if(nf.id)nd=nf.id;nf=null;renderNota()}else if(nd!==null){nd=null;renderNota()}else{tampil='arsip';render();scrollTo(0,0)}}
  else if(d.nbaru){nf={tanggal:ymd(new Date()),pelanggan:'',kategori:'jasa',items:[{nama:'',qty:1,harga:''}],bayar:'lunas',catatan:'',oleh:simpan.get('pdd-penulis')||S.nama,_dari:'list'};renderNota();scrollTo(0,0)}
  else if(d.nbuka){nd=d.nbuka;renderNota();scrollTo(0,0)}
  else if(d.nlunas){gantiLunas(d.nlunas)}
  else if(d.nubah){nf=JSON.parse(JSON.stringify(notas.find(x=>x.id===d.nubah)));nf._dari='detail';nd=null;renderNota();scrollTo(0,0)}
  else if(d.nbln){notaBulan=geserBulan(notaBulan,+d.nbln);renderNota()}
  else if(d.nrow){bacaForm();nf.items.push({nama:'',qty:1,harga:''});renderNota()}
  else if(d.ndelrow){bacaForm();nf.items.splice(+d.ndelrow,1);if(!nf.items.length)nf.items.push({nama:'',qty:1,harga:''});renderNota()}
  else if(d.nsimpan)simpanNota(t);
  else if(d.nhapus){if(d.sure!=='1'){t.dataset.sure='1';t.textContent='Yakin? Tekan lagi';return}hapusNota(d.nhapus)}
  else if(d.ncetak)window.print();
  else if(d.nsalin)salinNota(d.nsalin);
  else if(d.pindah)pindah();
  else if(d.notif){await Notification.requestPermission();render()}
  else if(d.del){
    if(d.sure!=='1'){t.dataset.sure='1';t.textContent='Yakin? Tekan lagi';return}
    const it=items.find(i=>i.id===d.del);
    try{if(SIAP)await drive('hapus',{id:it.id});else await hapusLokal(it.id);items=items.filter(i=>i!==it);tutup();render();toast('File dihapus')}
    catch(x){toast('Gagal menghapus file')}
  }
});
setInterval(tick,1000);tick();
if('serviceWorker' in navigator){const had=navigator.serviceWorker.controller;navigator.serviceWorker.addEventListener('controllerchange',()=>{if(had&&!window.__r&&!sibuk){window.__r=1;location.reload()}});addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}))}
// ambil izin sejak halaman dibuka; ini juga membangunkan skrip Google sebelum dibutuhkan
if(SIAP&&C.sandiOtomatis)tokenDini=drive('masuk',{sandi:C.sandiOtomatis}).then(j=>j.token).catch(()=>null);
