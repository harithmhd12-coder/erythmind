/* Ruang Ilmu · app.
   Satu halaman, banyak paparan. Laluan dibaca dari #token (contoh #a.bias-pengesahan) supaya pautan boleh dikongsi.
   Data pengguna disimpan dalam localStorage peranti ini. Dalam produksi, lapisan simpan()/muat() digantikan dengan backend. */
(() => {
'use strict';

/* ================= Utiliti ================= */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const sorot = s => esc(s).replace(/==(.+?)==/g, '<mark>$1</mark>');
const polos = s => String(s ?? '').replace(/==/g, '');
const BULAN = ['Jan', 'Feb', 'Mac', 'Apr', 'Mei', 'Jun', 'Jul', 'Ogo', 'Sep', 'Okt', 'Nov', 'Dis'];
const tarikh = iso => { const d = new Date(iso); return isNaN(d) ? '' : `${d.getDate()} ${BULAN[d.getMonth()]} ${d.getFullYear()}`; };
const hariIni = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const rm = n => 'RM' + n.toFixed(2);
const kiraPerkataan = s => (String(s).match(/\S+/g) || []).length;
const KAT = Object.fromEntries(KATEGORI.map(k => [k.id, k]));
const PROD = Object.fromEntries(PRODUK.map(p => [p.id, p]));

const IKON = {
  main: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13l11-6.5z"/></svg>',
  jeda: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14"/><rect x="14" y="5" width="4" height="14"/></svg>',
  dengar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 14v-2a8 8 0 0 1 16 0v2"/><rect x="3" y="14" width="5" height="6" rx="1.5"/><rect x="16" y="14" width="5" height="6" rx="1.5"/></svg>',
  lihat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m10 9 5 3-5 3z" fill="currentColor"/></svg>',
  simpan: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M6 3h12v18l-6-4-6 4z"/></svg>',
  simpanPenuh: '<svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.8"><path d="M6 3h12v18l-6-4-6 4z"/></svg>',
  kongsi: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></svg>',
  aa: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 19 8 6l5 13M5 14h6M14 19l3.5-9 3.5 9M15.2 16h4.6"/></svg>',
  tanda: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m5 12 5 5 9-10"/></svg>',
  undur: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M11 7 6 12l5 5M18 7l-5 5 5 5"/></svg>',
  maju: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="m13 7 5 5-5 5M6 7l5 5-5 5"/></svg>',
  tutup: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M6 6l12 12M18 6 6 18"/></svg>'
};

/* ================= Keadaan pengguna ================= */
const KUNCI = 'ruangilmu.v1';
const asal = () => ({
  simpan: [], selesai: {}, kuiz: {}, nota: {}, posisi: {}, format: {}, akses: {}, dengar: {}, lihat: {},
  xp: 0, hari: {}, laluanSiap: {}, rehat: 0, laporan: [], draf: [], troli: {}, pesanan: [],
  peristiwa: [], pembetulan: {}, lihatBetul: {}, semak: {},
  surat: null, akaun: null, ahli: null,
  tetapan: { tema: 'sistem', fon: 1, notifikasi: 'mingguan', sorokKopi: false, matlamat: 10, siri: true, rehatMata: true, sambungAuto: true }
});
let S = (() => {
  try {
    const r = JSON.parse(localStorage.getItem(KUNCI) || 'null');
    if (r && typeof r === 'object') { const a = asal(); return Object.assign(a, r, { tetapan: Object.assign(a.tetapan, r.tetapan || {}) }); }
  } catch (e) { /* storan disekat: guna keadaan baharu */ }
  return asal();
})();
const simpan = () => { try { localStorage.setItem(KUNCI, JSON.stringify(S)); } catch (e) { /* abaikan */ } };
Object.keys(S.troli).forEach(id => { if (!PROD[id]) delete S.troli[id]; });
/* Tanda senarai semak: hanya { slugSiri: { kunci: tarikh } } dengan kunci yang wujud dalam SEMAK. */
S.semak = Object.fromEntries(Object.entries(S.semak && typeof S.semak === 'object' ? S.semak : {}).filter(([k, v]) => Object.hasOwn(SEMAK, k) && v && typeof v === 'object').map(([k, v]) => [k, Object.fromEntries(Object.entries(v).filter(([i, t]) => /^\d+-\d+$/.test(i) && typeof t === 'string'))]));
S.laporan.forEach(l => { l.id ||= Math.random().toString(36).slice(2, 8); l.status ||= 'baru'; });
const rekodHari = () => (S.hari[hariIni()] ||= { saat: 0, aktif: false });
const tandaAktif = () => { rekodHari().aktif = true; simpan(); };
const tambahXP = (n, sebab) => { S.xp += n; tandaAktif(); toast(`+${n} XP · ${sebab}`); kemasPengepala(); };

/* ================= Kandungan ================= */
/* ================= Integriti (rujuk TAKTIK dalam data.js) ================= */
const JENIS_SUMBER = { primer: 'Primer', ulasan: 'Ulasan', rasmi: 'Rasmi', esei: 'Esei', pengiraan: 'Pengiraan' };
const JENIS_DAKWAAN = { fakta: 'Fakta', pengiraan: 'Pengiraan', tafsiran: 'Tafsiran', dibahas: 'Dibahas', riwayat: 'Riwayat', pendapat: 'Pendapat', nasihat: 'Nasihat' };
const PERLU_SUMBER = ['fakta', 'pengiraan'];
const bacaSumber = r => {
  if (r && typeof r === 'object') return r;
  const m = String(r).match(/^\s*(primer|ulasan|rasmi|esei|pengiraan)\s*[:|]\s*(.+)$/i);
  return m ? { j: m[1].toLowerCase(), t: m[2].trim() } : { j: '', t: String(r).trim() };
};
const bacaDakwaan = baris => {
  const m = String(baris).match(/^\s*(fakta|pengiraan|tafsiran|dibahas|riwayat|pendapat|nasihat)\s*:\s*(.+?)\s*(?:\[([\d,\s]+)\])?\s*$/i);
  if (!m) return { t: String(baris).trim(), j: '', s: [] };
  return { t: m[2], j: m[1].toLowerCase(), s: (m[3] || '').split(',').map(x => parseInt(x, 10) - 1).filter(x => x >= 0) };
};
const UMPAN = ['tak akan percaya', 'tidak akan percaya', 'takkan percaya', 'mengejutkan', 'gempar', 'terbongkar', 'wajib baca', 'wajib tahu', 'sebelum dipadam', 'viral', 'rahsia yang', 'klik', 'awas!', 'anda perlu tahu'];
function semakTajuk(tajuk, ringkas60) {
  const isu = []; const t = String(tajuk || '');
  if (!t.trim()) return ['Tajuk kosong'];
  if (t.length > 90) isu.push('Tajuk melebihi 90 aksara');
  if (/!{2,}|\?!|!\?/.test(t)) isu.push('Tanda seru berganda');
  if ((t.match(/\b[A-Z]{3,}\b/g) || []).filter(w => !/^(AI|PBB|BNM|EFSA|RM|CO)$/.test(w)).length >= 2) isu.push('Huruf besar penuh');
  const kecil = t.toLowerCase(); const u = UMPAN.find(p => kecil.includes(p)); if (u) isu.push(`Frasa umpan klik: "${u}"`);
  if (t.trim().endsWith('?') && kiraPerkataan(ringkas60 || '') < 20) isu.push('Tajuk soalan belum dijawab dalam Faham dalam 60 saat');
  return isu;
}
const pembetulanBahan = slug => S.pembetulan[slug] || [];
function sejarahBahan(a) {
  const x = a.terbit ? [{ tarikh: a.terbit, jenis: 'Terbit', teks: 'Diterbitkan selepas semakan editorial.' }] : [];
  if (a.kemas && a.kemas !== a.terbit) x.push({ tarikh: a.kemas, jenis: 'Semakan', teks: a.episod?.disemak ? 'Dakwaan dalam rakaman disemak oleh pemilik Ruang Ilmu.' : 'Fakta dan sumber disemak semula oleh penyemak bidang.' });
  pembetulanBahan(a.slug).forEach(p => x.push({ tarikh: p.tarikh, jenis: 'Pembetulan', teks: p.teks }));
  return x.sort((p, q) => String(q.tarikh).localeCompare(String(p.tarikh)));
}
const kepentingan = a => a.kepentingan || (a.pasangan ? `Bahan ini dipaparkan bersama ${PROD[a.pasangan]?.nama || 'produk'} dari Sip 'n Go, rakan komersial Ruang Ilmu. Dasar kami: rakan komersial tidak menulis, menyemak atau mengubah isi bahan, dan padanan dibuat selepas bahan ditulis.` : 'Tiada kepentingan komersial pada bahan ini.');
/* Log peristiwa: asas ukuran yang kami pilih (bukan pageview). Disimpan dalam peranti ini sahaja. */
function catat(jenis, slug, lain) { S.peristiwa.push({ t: Date.now(), j: jenis, s: slug || '', ...(lain || {}) }); if (S.peristiwa.length > 1500) S.peristiwa.splice(0, S.peristiwa.length - 1500); simpan(); }
function ukuran(slug) {
  const p = S.peristiwa.filter(e => e.s === slug); const ada = j => p.filter(e => e.j === j).length;
  const kuiz = p.filter(e => e.j === 'kuiz');
  return { buka: ada('buka'), baca80: ada('baca80'), selesai: ada('selesai'), dengar: ada('dengar'), lihat: ada('lihat'), simpan: ada('simpan'), kongsi: ada('kongsi'), kuizTepat: kuiz.length ? Math.round(kuiz.filter(e => e.betul).length / kuiz.length * 100) : null };
}
/* Semakan integriti data: dijalankan oleh Studio. Menyekat dakwaan fakta tanpa sumber (Taktik #9). */
function sahkanKandungan() {
  const isu = []; const slugs = new Set(semua().map(a => a.slug));
  semua().forEach(a => {
    const tempat = a.tajuk;
    (a.rujukan || []).forEach((r, i) => { const o = bacaSumber(r); if (!JENIS_SUMBER[o.j]) isu.push([tempat, `Sumber ${i + 1} tiada jenis`]); });
    if (!(a.dakwaan || []).length) isu.push([tempat, 'Tiada dakwaan utama']);
    (a.dakwaan || []).forEach((d, i) => {
      if (!JENIS_DAKWAAN[d.j]) isu.push([tempat, `Dakwaan ${i + 1} tiada jenis`]);
      if (PERLU_SUMBER.includes(d.j) && !d.s.length) isu.push([tempat, `Dakwaan ${i + 1} (${d.j}) tiada sumber`]);
      d.s.forEach(n => { if (n >= (a.rujukan || []).length) isu.push([tempat, `Dakwaan ${i + 1} merujuk sumber ${n + 1} yang tiada`]); });
    });
    semakTajuk(a.tajuk, a.ringkas60).forEach(m => isu.push([tempat, m]));
    (a.berkaitan || []).forEach(b => { if (!slugs.has(b)) isu.push([tempat, `Bahan berkaitan "${b}" tiada`]); });
    if (a.pasangan && !PROD[a.pasangan]) isu.push([tempat, `Produk "${a.pasangan}" tiada`]);
  });
  LALUAN.forEach(l => l.item.forEach(i => { if (!slugs.has(i)) isu.push([`Laluan ${l.nama}`, `Bahan "${i}" tiada`]); }));
  PRODUK.forEach(p => { if (p.pasangan && !slugs.has(p.pasangan)) isu.push([`Produk ${p.nama}`, `Bacaan "${p.pasangan}" tiada`]); });
  return isu;
}
/* Pembetulan yang belum dilihat, untuk bahan yang pernah dibuka, disimpan atau diselesaikan pengguna (lawan mitos pembetulan). */
const pembetulanUntukAku = () => semua().filter(a => (S.akses[a.slug] || S.selesai[a.slug] || disimpan(a.slug)) && pembetulanBahan(a.slug).some(p => p.masa > (S.lihatBetul[a.slug] || 0)));

function drafKeArtikel(d) {
  const bahagian = []; let semasa = null;
  String(d.isi || '').split(/\n\s*\n/).map(x => x.trim()).filter(Boolean).forEach(blok => {
    if (blok.startsWith('## ')) { semasa = { h: blok.slice(3).split('\n')[0], v: '', p: [] }; const baki = blok.split('\n').slice(1).join(' ').trim(); if (baki) semasa.p.push(baki); bahagian.push(semasa); }
    else { if (!semasa) { semasa = { h: 'Pengenalan', v: '', p: [] }; bahagian.push(semasa); } semasa.p.push(blok.replace(/\n/g, ' ')); }
  });
  return {
    slug: 'd-' + d.id, tajuk: d.tajuk, dek: d.dek, kategori: d.kategori, tag: d.tag, tahap: d.tahap,
    terbit: d.terbit || hariIni(), kemas: d.kemas || hariIni(), ringkas60: d.ringkas60, bahagian,
    fakta: [], kuiz: [], refleksi: '', rujukan: (d.sumber || []).map(bacaSumber), dakwaan: (d.dakwaan || []).map(bacaDakwaan),
    kepentingan: d.kepentingan, berkaitan: [], penulis: d.penulis, penyemak: d.penyemak, drafStudio: true
  };
}
/* Siri: episod soal-jawab dan kuliah ditukar kepada bentuk bahan supaya simpan, selesai, dengar, carian, peta ilmu dan Kad integriti berfungsi tanpa kod pendua. */
const SIRI_OF = Object.fromEntries(SIRI.map(s => [s.slug, s]));
/* Nama unit: episod/soalan untuk soal-jawab, kuliah/bahagian untuk kuliah. */
const unitSiri = slug => SIRI_OF[slug]?.unit || ['Episod', 'soalan'];
/* Episod bertarikh hadapan (skrip yang disediakan awal) hanya dipaparkan apabila tarikhnya tiba. */
const EP = EPISOD.filter(e => e.tarikh <= hariIni()).sort((x, y) => x.tarikh.localeCompare(y.tarikh));
EP.forEach(e => { const s = SIRI_OF[e.siri]; if (!s) return; if (!s.episod.includes(e.slug)) s.episod.push(e.slug); e.no = s.episod.indexOf(e.slug) + 1; });
const polosAyat = t => String(t || '').replace(/[؀-ۿݐ-ݿﭐ-﷿ﹰ-﻿]+[\s؀-ۿݐ-ݿﭐ-﷿ﹰ-﻿.,:;!?()"'«»…\-]*/g, '').replace(/\s{2,}/g, ' ').trim();
function episodKeBahan(e) {
  const siri = SIRI_OF[e.siri]; const sumber = []; const dakwaan = [];
  if (e.luar) { sumber.push({ j: 'primer', t: `Rakaman "${e.luar.tajuk}" (sesi ${e.luar.sesi}), penceramah ${e.luar.penceramah}, saluran YouTube ${e.luar.saluran}: ${e.luar.url}` }); (e.dakwaan || []).forEach(d => dakwaan.push({ t: `${d.oleh === 'moderator' ? 'Moderator' : 'Penceramah'}${e.disemak ? '' : ' (belum disemak)'}: ${d.t}`, j: d.j, s: e.disemak ? [0] : [], mula: d.mula })); }
  sumber.push(...(e.sumber || []).map(bacaSumber));
  if (!e.luar) dakwaan.push(...(e.dakwaan || []).map(bacaDakwaan));
  const indeks = ruj => { let i = sumber.findIndex(x => x.t === ruj); if (i < 0) { sumber.push({ j: 'primer', t: ruj }); i = sumber.length - 1; } return i; };
  e.soalan.forEach(q => q.blok.forEach(b => {
    if (b.j === 'ayat' || b.j === 'hadis' || b.j === 'petikan') {
      const ringkas = polosAyat(b.maksud).replace(/^Maksudnya:\s*/i, '');
      if (b.ruj) dakwaan.push({ t: `${b.ruj}: ${ringkas.length > 140 ? ringkas.slice(0, 137) + '…' : ringkas}`, j: b.j === 'petikan' ? 'tafsiran' : 'fakta', s: [indeks(b.ruj)] });
      else dakwaan.push({ t: `Hadis: ${ringkas.length > 140 ? ringkas.slice(0, 137) + '…' : ringkas}`, j: 'riwayat', s: [] });
    }
  }));
  const teks = q => q.blok.flatMap(b => b.j === 'teks' ? [polosAyat(b.t)] : b.maksud ? [polosAyat(b.maksud)] : []).filter(Boolean);
  const pertama = e.soalan[0]?.blok.find(b => b.j === 'teks');
  const r60 = polosAyat(pertama?.t || '').split(/\s+/).slice(0, 60).join(' ');
  return {
    slug: e.slug, tajuk: e.tajuk, dek: `${siri?.nama || 'Siri'} · ${unitSiri(e.siri)[0]} ${e.no}${e.julat ? ` · ${e.julat}` : ''}`,
    kategori: e.kategori || siri?.kategori || 'agama', tag: e.tag || [], tahap: 'Asas', terbit: e.tarikh, kemas: e.disemak || e.tarikh,
    ringkas60: r60, bahagian: e.soalan.map(q => ({ h: polosAyat(q.s), v: '', p: teks(q) })),
    fakta: [], kuiz: [], refleksi: '', rujukan: sumber, dakwaan, berkaitan: [], episod: e,
    kepentingan: e.luar ? `Rakaman milik saluran YouTube ${e.luar.saluran}. Ruang Ilmu tidak berafiliasi dengan penceramah atau saluran itu dan tiada kepentingan komersial pada bahan ini.` : undefined
  };
}
const BAHAN_SIRI = EP.map(episodKeBahan);
const semua = () => KANDUNGAN.concat(BAHAN_SIRI, S.draf.filter(d => d.langkah >= 6).map(drafKeArtikel));
const cari = slug => semua().find(a => a.slug === slug);
/* Sambung membaca: halaman bacaan terakhir { hash, peratus, masa }. Hanya artikel (a.), episod (e.) dan siri (s.) yang masih wujud. */
const HASH_BACAAN = /^([aes])\.([a-z0-9-]+)$/;
const terakhirSah = () => {
  const t = S.terakhir;
  if (!t || typeof t !== 'object' || typeof t.hash !== 'string' || !Number.isFinite(t.peratus) || !Number.isFinite(t.masa)) return null;
  const m = HASH_BACAAN.exec(t.hash); if (!m) return null;
  if (m[1] === 's') { const s = Object.hasOwn(SIRI_OF, m[2]) && SIRI_OF[m[2]]; return s && s.jenis !== 'akan-datang' ? { ...t, tajuk: s.nama, sub: 'Siri' } : null; }
  const a = cari(m[2]); return a ? { ...t, tajuk: a.tajuk, sub: a.episod ? a.dek : (KAT[a.kategori]?.nama || '') } : null;
};
const teksPenuh = a => [a.ringkas60, ...a.bahagian.flatMap(b => b.p)].join(' ');
const minit = a => {
  const w = kiraPerkataan(teksPenuh(a));
  return { baca: Math.max(2, Math.round(w / 200)), dengar: Math.max(2, Math.round(w / 150)), lihat: Math.max(1, Math.round(adegan(a).reduce((t, x) => t + x.saat, 0) / 60)) };
};
const penulis = a => a.penulis || 'Meja Editorial Ruang Ilmu';
const penyemak = a => a.penyemak || `Penyemak bidang (${KAT[a.kategori]?.nama.split(' & ')[0] || 'Umum'})`;
const selesai = slug => !!S.selesai[slug];
/* Bahan sebenar yang selesai (tanpa kunci siri sintetik 's-<slug>' bagi senarai semak dan karusel). */
const bahanSelesai = () => Object.keys(S.selesai).filter(k => !k.startsWith('s-'));
function disimpan(slug) { return S.simpan.includes(slug); }

function adegan(a) {
  const ayat = s => (polos(s).match(/[^.!?]+[.!?]+/g) || [polos(s)]).map(x => x.trim());
  const duaAyat = s => ayat(s).slice(0, 2).join(' ');
  const x = [
    { kat: KAT[a.kategori]?.nama || '', v: '', h: a.tajuk, cap: a.dek || '' },
    { kat: 'Faham dalam 60 saat', v: '60 s', h: ayat(a.ringkas60)[0], cap: ayat(a.ringkas60).slice(1, 3).join(' ') },
    ...a.bahagian.map(b => ({ kat: 'Bab', v: b.v || '', h: b.h, cap: duaAyat(b.p[0] || '') }))
  ];
  if (a.refleksi) x.push({ kat: 'Soalan refleksi', v: '?', h: a.refleksi, cap: 'Jeda sebentar dan fikirkan jawapan kau sendiri.' });
  return x.map(s => ({ ...s, saat: Math.max(6, Math.round(kiraPerkataan(s.cap + ' ' + s.h) / 2.4)) }));
}

/* ================= Carian ================= */
const HENTI = new Set('kenapa mengapa apa apakah bagaimana macam mana aku saya kau kita yang dan di ke dari untuk dengan ini itu sesuatu bila patut adakah ada atau pada dalam tentang selalu boleh lebih the of a an to is'.split(' '));
const pangkas = w => {
  let s = w;
  s = s.replace(/^(meng|meny|mem|men|me|ber|be|ter|di|ke|peng|pem|pen|per|pe|se)(?=[a-z]{4,})/, '');
  s = s.replace(/(kan|an|nya|lah|i)$/, m => (s.length - m.length >= 4 ? '' : m));
  return s;
};
const token = s => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9\s-]/g, ' ').split(/[\s-]+/).filter(w => w.length > 1 && !HENTI.has(w)).map(pangkas);
let INDEKS = null;
function bina() {
  INDEKS = semua().map(a => ({ a, medan: [[token(a.tajuk), 4], [token(a.tag.join(' ')), 3], [token((KAT[a.kategori]?.nama || '') + ' ' + a.dek), 2], [token(teksPenuh(a)), 1]] }));
}
function carian(q) {
  if (!INDEKS) bina();
  const t = token(q); if (!t.length) return [];
  return INDEKS.map(({ a, medan }) => {
    let skor = 0, padan = 0;
    t.forEach(w => { let ada = false; medan.forEach(([ws, berat]) => { const n = ws.filter(x => x === w || (w.length >= 4 && (x.startsWith(w) || w.startsWith(x) && x.length >= 4))).length; if (n) { skor += berat * Math.min(n, 3); ada = true; } }); if (ada) padan++; });
    return { a, skor: skor * (padan / t.length) };
  }).filter(r => r.skor > 0).sort((x, y) => y.skor - x.skor).map(r => r.a);
}

/* ================= Toast & modal ================= */
let toastT;
function toast(m) { const t = $('#toast'); t.textContent = m; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, 2600); }
function bukaModal(tajuk, isi) {
  $('#lapisan').innerHTML = `<div class="lapik"><div class="modal" role="dialog" aria-modal="true" aria-labelledby="modalTajuk"><div class="modal-kepala"><h2 id="modalTajuk" class="h-seksyen" style="font-size:1.6rem">${tajuk}</h2><button class="ikon-btn" data-act="tutup-modal" aria-label="Tutup">${IKON.tutup}</button></div>${isi}</div></div>`;
  const f = $('#lapisan input, #lapisan textarea, #lapisan button.btn'); if (f) f.focus();
}
const tutupModal = () => { $('#lapisan').innerHTML = ''; };

/* ================= Komponen ================= */
const MEDIA = 'media/sng/';
const kotakBotol = (p, kelas = '') => `<div class="botol ${kelas}" style="--tint:${p.warna}"><img src="${MEDIA}botol-${p.id}.webp" alt="Botol ${esc(p.nama)} Sip 'n Go" loading="lazy" decoding="async"></div>`;
const PROFIL = { ringan: 'Ringan', manis: 'Manis', pekat: 'Pekat' };
const KATEGORI_MENU = [{ id: 'kopi', n: 'Kopi' }, { id: 'matcha', n: 'Matcha' }, { id: 'coklat', n: 'Coklat' }];
const fmtLencana = a => { const m = minit(a); return `<div class="lencana-format"><span>Baca ${m.baca} min</span><span>Dengar ${m.dengar} min</span><span>Lihat ${m.lihat} min</span>${selesai(a.slug) ? '<span class="cip selesai">Selesai</span>' : ''}</div>`; };
const kadArtikel = (a, sampul = true) => `<article class="artikel-kad">
  ${sampul ? `<a class="sampul" href="${pautanBahan(a)}" data-kat="${esc(KAT[a.kategori]?.nama)}" tabindex="-1" aria-hidden="true"><span>${esc(a.bahagian[0]?.v || a.tajuk.split(' ').slice(0, 3).join(' '))}</span></a>` : ''}
  <div class="meta"><span>${esc(KAT[a.kategori]?.nama)}</span><span>${esc(a.tahap)}</span></div>
  <h3><a href="${pautanBahan(a)}">${esc(a.tajuk)}</a></h3>
  <p>${esc(a.dek)}</p>${fmtLencana(a)}</article>`;
const barisDengar = (a, i) => { const m = minit(a); const aktif = Pemain.slug === a.slug && Pemain.main; return `<li><div class="baris"><span class="no">${String(i + 1).padStart(2, '0')}</span><div class="tajuk-baris"><a href="#a.${a.slug}">${esc(a.tajuk)}</a><span class="meta"><span>${esc(KAT[a.kategori]?.nama)}</span><span>${m.dengar} min</span>${S.dengar[a.slug] ? `<span>Sambung dari bahagian ${S.dengar[a.slug] + 1}</span>` : ''}</span></div><button class="main-btn" data-act="dengar" data-slug="${a.slug}" aria-label="${aktif ? 'Jeda' : 'Dengar'} ${esc(a.tajuk)}">${aktif ? IKON.jeda : IKON.main}</button></div></li>`; };
const kepalaSeksyen = (eyebrow, tajuk, teks, pautan) => `<div class="seksyen-kepala"><div><span class="eyebrow">${eyebrow}</span><h2 class="h-seksyen">${tajuk}</h2>${teks ? `<p>${teks}</p>` : ''}</div>${pautan || ''}</div>`;
const borangSurat = id => S.surat
  ? `<p class="kecil-nota">Kau sudah melanggan Surat Ilmu sebagai <b>${esc(S.surat.emel)}</b>. Surat seterusnya tiba pagi Ahad.</p>`
  : `<form class="borang-surat" data-borang="surat"><label class="sr" for="${id}">Emel kau</label><input id="${id}" type="email" required placeholder="nama@emel.com" autocomplete="email"><button class="btn merah" type="submit">Langgan percuma</button></form>
     <p class="kecil-nota"><label><input type="checkbox" id="${id}-setuju" required> Aku bersetuju menerima Surat Ilmu mingguan dan boleh berhenti pada bila-bila masa.</label></p>`;

function cadangan(n = 3, kecuali = []) {
  const minat = {};
  Object.keys(S.selesai).concat(S.simpan).forEach(s => { const a = cari(s); if (a) minat[a.kategori] = (minat[a.kategori] || 0) + 1; });
  return semua().filter(a => !selesai(a.slug) && !kecuali.includes(a.slug))
    .map(a => ({ a, s: (minat[a.kategori] || 0) * 2 + (a.pilihan ? 1 : 0) + (S.akses[a.slug] ? -0.5 : 0) + new Date(a.terbit).getTime() / 1e13 }))
    .sort((x, y) => y.s - x.s).slice(0, n).map(x => x.a);
}
const ilmuHariIni = () => { const n = Math.floor(Date.now() / 864e5); const senarai = KANDUNGAN; return senarai[n % senarai.length]; };

/* ================= Laluan ================= */
const kemajuanLaluan = l => { const siap = l.item.filter(selesai).length; return { siap, jumlah: l.item.length, peratus: Math.round(siap / l.item.length * 100) }; };
const kadLaluan = l => { const k = kemajuanLaluan(l); return `<a class="laluan-kad" href="#l.${l.slug}"><span class="eyebrow">${l.item.length} langkah · ${esc(l.kurator)}</span><h3>${esc(l.nama)}</h3><p>${esc(l.ringkas)}</p><div class="bar" role="progressbar" aria-valuenow="${k.peratus}" aria-valuemin="0" aria-valuemax="100"><i style="width:${k.peratus}%"></i></div><span class="meta"><span>${k.siap}/${k.jumlah} selesai</span></span></a>`; };
function semakLaluan() {
  LALUAN.forEach(l => { if (!S.laluanSiap[l.slug] && l.item.every(selesai)) { S.laluanSiap[l.slug] = hariIni(); simpan(); setTimeout(() => tambahXP(50, `Laluan "${l.nama}" selesai`), 900); } });
}

/* ================= Lencana & siri ================= */
function lencanaSenarai() {
  const katSiap = new Set(Object.keys(S.selesai).map(s => cari(s)?.kategori).filter(Boolean));
  const formatGuna = new Set(Object.values(S.format).flatMap(f => Object.keys(f)));
  const kuizPenuh = Object.entries(S.kuiz).some(([slug, j]) => { const a = cari(slug); return a && a.kuiz.length && a.kuiz.every((q, i) => j[i] === q.j); });
  const hariAktif = Object.values(S.hari).filter(h => h.aktif).length;
  return [
    { s: 'Ⅰ', n: 'Langkah pertama', d: 'Selesaikan satu kandungan.', ok: bahanSelesai().length >= 1 },
    { s: '◎', n: 'Tiga deria', d: 'Baca, lihat dan dengar sekurang-kurangnya sekali.', ok: ['baca', 'lihat', 'dengar'].every(f => formatGuna.has(f)) },
    { s: '✓', n: 'Faham betul', d: 'Jawab semua soalan satu kuiz dengan tepat.', ok: kuizPenuh },
    { s: '⟶', n: 'Penjejak laluan', d: 'Lengkapkan satu laluan ilmu.', ok: Object.keys(S.laluanSiap).length >= 1 },
    { s: '⁂', n: 'Pengembara bidang', d: 'Selesaikan kandungan dalam tiga bidang.', ok: katSiap.size >= 3 },
    { s: '☕', n: 'Rehat bermakna', d: 'Habiskan satu sesi Coffee Break 15 minit.', ok: S.rehat >= 1 },
    { s: '¶', n: 'Nota pertama', d: 'Tulis nota atau jawapan refleksi.', ok: Object.values(S.nota).some(n => n && n.trim().length > 10) },
    { s: '七', n: 'Tujuh hari ilmu', d: 'Aktif pada tujuh hari berbeza. Tidak perlu berturut-turut.', ok: hariAktif >= 7 }
  ];
}
function kiraSiri() {
  const aktif = d => S.hari[d]?.aktif;
  const fmt = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const d = new Date(); if (!aktif(fmt(d))) d.setDate(d.getDate() - 1);
  let kira = 0, rehat = 0, kosongBerturut = 0;
  for (let i = 0; i < 400; i++) {
    if (aktif(fmt(d))) { kira++; kosongBerturut = 0; }
    else { kosongBerturut++; if (kosongBerturut > 1 || rehat >= Math.floor(kira / 6) + 1) break; rehat++; }
    d.setDate(d.getDate() - 1);
  }
  return kira;
}

/* ================= Pemain audio (Dengar) ================= */
const sokongSuara = 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
const Pemain = {
  slug: null, seg: [], i: 0, main: false, laju: 1, tidur: 0, tidurHingga: 0, id: 0, suara: null,
  /* Dipecah ikut ayat (maksimum ~220 aksara) kerana sesetengah suara pelayar terhenti pada ucapan yang panjang. */
  segmen(a) {
    const pecah = t => { const ay = polos(t).match(/[^.!?]+[.!?]*/g) || [polos(t)]; const out = []; ay.forEach(x => { x = x.trim(); if (!x) return; if (out.length && (out[out.length - 1] + ' ' + x).length <= 220) out[out.length - 1] += ' ' + x; else out.push(x); }); return out; };
    return [a.tajuk + '. ' + polos(a.dek), ...pecah('Faham dalam enam puluh saat. ' + a.ringkas60), ...a.bahagian.flatMap(b => [b.h + '.', ...b.p.flatMap(pecah)])];
  },
  pilihSuara() {
    if (!sokongSuara) return null;
    const v = speechSynthesis.getVoices();
    return v.find(x => /^ms/i.test(x.lang)) || v.find(x => /^id/i.test(x.lang)) || v.find(x => x.default) || v[0] || null;
  },
  mula(slug, dari) {
    if (!sokongSuara) { toast('Pelayar ini tidak menyokong bacaan suara. Cuba Chrome atau Safari terkini.'); return; }
    const a = cari(slug); if (!a) return;
    Video.henti();
    this.slug = slug; this.seg = this.segmen(a);
    this.i = Math.min(dari ?? S.dengar[slug] ?? 0, this.seg.length - 1);
    S.akses[slug] = Date.now(); simpan();
    this.main = true; this.cakap(); this.lukis(); kemasButangMain();
  },
  cakap() {
    speechSynthesis.cancel();
    const id = ++this.id;
    const u = new SpeechSynthesisUtterance(this.seg[this.i]);
    this.suara ||= this.pilihSuara();
    if (this.suara) { u.voice = this.suara; u.lang = this.suara.lang; } else u.lang = 'ms-MY';
    u.rate = this.laju;
    u.onend = () => { if (id !== this.id || !this.main) return; this.seterusnya(true); };
    u.onerror = e => { if (id !== this.id || e.error === 'interrupted' || e.error === 'canceled') return; this.main = false; this.lukis(); kemasButangMain(); toast('Suara terhenti. Tekan main untuk cuba semula.'); };
    speechSynthesis.speak(u);
  },
  seterusnya(auto) {
    if (auto && this.tidurHingga && Date.now() >= this.tidurHingga) { this.jeda(); toast('Pemasa tidur: audio dihentikan.'); this.tidur = 0; this.tidurHingga = 0; this.lukis(); return; }
    this.i++;
    S.dengar[this.slug] = this.i; simpan();
    if (this.i >= this.seg.length) {
      this.main = false; S.dengar[this.slug] = 0; (S.format[this.slug] ||= {}).dengar = true; catat('dengar', this.slug); tandaAktif();
      toast('Selesai mendengar. Jawab kuiz untuk mengukuhkan ingatan.'); this.i = 0; this.lukis(); kemasButangMain(); return;
    }
    if (this.i >= 2) { (S.format[this.slug] ||= {}).dengar = true; simpan(); }
    this.cakap(); this.lukis();
  },
  togol() { if (this.main) this.jeda(); else { this.main = true; this.cakap(); this.lukis(); kemasButangMain(); } },
  jeda() { this.main = false; this.id++; if (sokongSuara) speechSynthesis.cancel(); this.lukis(); kemasButangMain(); },
  lompat(n) { this.i = Math.max(0, Math.min(this.seg.length - 1, this.i + n)); S.dengar[this.slug] = this.i; simpan(); if (this.main) this.cakap(); this.lukis(); },
  tukarLaju() { const l = [1, 1.25, 1.5, 0.85]; this.laju = l[(l.indexOf(this.laju) + 1) % l.length]; if (this.main) this.cakap(); this.lukis(); },
  tukarTidur() { const t = [0, 15, 30, 60]; this.tidur = t[(t.indexOf(this.tidur) + 1) % t.length]; this.tidurHingga = this.tidur ? Date.now() + this.tidur * 60000 : 0; toast(this.tidur ? `Pemasa tidur: ${this.tidur} minit` : 'Pemasa tidur dimatikan'); this.lukis(); },
  tutup() { this.jeda(); this.slug = null; $('#pemain').hidden = true; kemasButangMain(); },
  lukis() {
    const el = $('#pemain'); const a = this.slug && cari(this.slug);
    if (!a) { el.hidden = true; return; }
    el.hidden = false;
    const p = Math.round(this.i / Math.max(1, this.seg.length - 1) * 100);
    el.innerHTML = `<button class="main-btn" data-act="pemain-togol" aria-label="${this.main ? 'Jeda' : 'Main'}">${this.main ? IKON.jeda : IKON.main}</button>
      <div class="info"><b><a href="#a.${a.slug}" style="text-decoration:none">${esc(a.tajuk)}</a></b><small>Bahagian ${this.i + 1} daripada ${this.seg.length} · suara ${esc(this.suara?.name || 'peranti')}${this.tidur ? ` · tidur ${this.tidur} min` : ''}</small><div class="bar"><i style="width:${p}%"></i></div></div>
      <div class="kawalan"><button data-act="pemain-undur" aria-label="Bahagian sebelum">${IKON.undur}</button><button data-act="pemain-maju" aria-label="Bahagian seterusnya">${IKON.maju}</button><button data-act="pemain-laju" aria-label="Kelajuan">${this.laju}×</button><button data-act="pemain-tidur" aria-label="Pemasa tidur">z${this.tidur ? this.tidur : ''}</button><button data-act="pemain-tutup" aria-label="Tutup pemain">${IKON.tutup}</button></div>`;
  }
};
if (sokongSuara) speechSynthesis.addEventListener?.('voiceschanged', () => { Pemain.suara = Pemain.pilihSuara(); });
function kemasButangMain() {
  $$('[data-act="dengar"]').forEach(b => { const aktif = Pemain.slug === b.dataset.slug && Pemain.main; if (b.classList.contains('main-btn')) b.innerHTML = aktif ? IKON.jeda : IKON.main; else b.setAttribute('aria-pressed', aktif ? 'true' : 'false'); });
}

/* ================= Pemain visual (Lihat) ================= */
const Video = {
  slug: null, x: [], i: 0, t: 0, main: false, kapsyen: true, narasi: false, cakapSiap: true, pemasa: null,
  sedia(slug) { this.henti(); const a = cari(slug); this.slug = slug; this.x = adegan(a); this.i = Math.min(S.lihat[slug] || 0, this.x.length - 1); this.t = 0; this.lukis(); },
  mula() {
    if (!this.slug) return;
    if (Pemain.main) Pemain.jeda();
    this.main = true; S.akses[this.slug] = Date.now(); simpan();
    this.bacaNarasi();
    clearInterval(this.pemasa);
    this.pemasa = setInterval(() => this.detik(), 100);
    this.lukis();
  },
  detik() {
    if (!this.main) return;
    this.t += 0.1;
    const s = this.x[this.i];
    if (this.t >= s.saat && (this.cakapSiap || !this.narasi)) this.ke(this.i + 1);
    else this.lukisMasa();
  },
  ke(i) {
    if (i >= this.x.length) { this.main = false; clearInterval(this.pemasa); this.i = this.x.length - 1; this.t = this.x[this.i].saat; S.lihat[this.slug] = 0; (S.format[this.slug] ||= {}).lihat = true; catat('lihat', this.slug); tandaAktif(); toast('Video selesai. Teruskan dengan artikel penuh atau kuiz.'); this.lukis(); return; }
    this.i = Math.max(0, i); this.t = 0; S.lihat[this.slug] = this.i; if (this.i >= 2) (S.format[this.slug] ||= {}).lihat = true; simpan();
    if (this.main) this.bacaNarasi();
    this.lukis();
  },
  bacaNarasi() {
    if (!this.narasi || !sokongSuara) { this.cakapSiap = true; return; }
    speechSynthesis.cancel(); this.cakapSiap = false;
    const s = this.x[this.i]; const u = new SpeechSynthesisUtterance(`${s.h}. ${s.cap}`);
    const v = Pemain.pilihSuara(); if (v) { u.voice = v; u.lang = v.lang; } else u.lang = 'ms-MY';
    u.onend = u.onerror = () => { this.cakapSiap = true; };
    speechSynthesis.speak(u);
  },
  jeda() { this.main = false; clearInterval(this.pemasa); if (this.narasi && sokongSuara) speechSynthesis.cancel(); this.cakapSiap = true; this.lukis(); },
  henti() { this.main = false; clearInterval(this.pemasa); if (this.narasi && sokongSuara && !Pemain.main) speechSynthesis.cancel(); },
  masaMula(i) { return this.x.slice(0, i).reduce((t, s) => t + s.saat, 0); },
  lukisMasa() {
    $$('.garis-masa button i').forEach((el, j) => { el.style.width = j < this.i ? '100%' : j === this.i ? Math.min(100, this.t / this.x[j].saat * 100) + '%' : '0'; });
    const m = $('#masaVideo'); if (m) { const s = Math.floor(this.masaMula(this.i) + this.t), jum = this.masaMula(this.x.length); m.textContent = `${fmtMasa(s)} / ${fmtMasa(jum)}`; }
  },
  lukis() {
    const p = $('#pentas'); if (!p || !this.slug) return;
    $$('.adegan', p).forEach((el, j) => el.classList.toggle('aktif', j === this.i));
    const sk = $('#sariKata'); if (sk) { sk.hidden = !this.kapsyen; sk.innerHTML = `<span>${esc(this.x[this.i].cap)}</span>`; }
    const b = $('#videoMain'); if (b) { b.innerHTML = this.main ? IKON.jeda : IKON.main; b.setAttribute('aria-label', this.main ? 'Jeda' : 'Main'); }
    $$('.bab-senarai button').forEach((el, j) => el.classList.toggle('aktif', j === this.i));
    const k = $('#togolKapsyen'); if (k) k.setAttribute('aria-pressed', this.kapsyen);
    const n = $('#togolNarasi'); if (n) n.setAttribute('aria-pressed', this.narasi);
    this.lukisMasa();
  }
};
const fmtMasa = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

/* ================= Rehat 15 minit ================= */
const FASA = [{ n: 'Baca', d: 'Lima minit membaca', saat: 300 }, { n: 'Dengar / Lihat', d: 'Lima minit mendengar atau menonton', saat: 300 }, { n: 'Refleksi', d: 'Lima minit menulis', saat: 300 }];
const Rehat = {
  slug: null, mula: 0, terkumpul: 0, main: false, pemasa: null,
  jumlah() { return this.terkumpul + (this.main ? (Date.now() - this.mula) / 1000 : 0); },
  fasa() { const t = this.jumlah(); return t >= 900 ? 3 : Math.floor(t / 300); },
  togol() {
    if (this.main) { this.terkumpul = this.jumlah(); this.main = false; }
    else { this.mula = Date.now(); this.main = true; }
    clearInterval(this.pemasa);
    if (this.main) this.pemasa = setInterval(() => this.detik(), 500);
    this.lukis();
  },
  langkau() { const f = this.fasa(); this.terkumpul = Math.min(900, (f + 1) * 300); if (this.main) this.mula = Date.now(); this.detik(); this.lukis(); },
  set() { this.terkumpul = 0; this.main = false; clearInterval(this.pemasa); this.lukis(); },
  detik() {
    const f0 = this._f; const f = this.fasa(); this._f = f;
    if (f >= 3) { clearInterval(this.pemasa); this.main = false; this.terkumpul = 900; S.rehat++; simpan(); tambahXP(15, 'Coffee Break 15 minit selesai'); if (CURR.v === 'rehat') render(); return; }
    if (f0 !== undefined && f0 !== f && CURR.v === 'rehat') render(); else this.lukis();
  },
  lukis() {
    const m = $('#masaRehat'); if (!m) return;
    const baki = Math.max(0, 300 - (this.jumlah() % 300)); const f = this.fasa();
    m.textContent = f >= 3 ? '0:00' : fmtMasa(baki);
    $$('.fasa > div').forEach((el, j) => { el.classList.toggle('aktif', j === f); el.classList.toggle('siap', j < f); });
    const b = $('#rehatMain'); if (b) b.textContent = this.main ? 'Jeda' : this.terkumpul ? 'Sambung' : 'Mula rehat';
  }
};

/* ================= Paparan ================= */
let CURR = { v: 'utama', p: '' };
const NAV_TAB = { siri: 'teroka', s: 'teroka', utama: 'utama', surat: 'utama', teroka: 'teroka', baca: 'teroka', lihat: 'teroka', dengar: 'dengar', laluan: 'teroka', l: 'teroka', a: 'teroka', v: 'teroka', kopi: 'kopi', p: 'kopi', troli: 'kopi', o: 'kopi', rehat: 'kopi', profil: 'profil', ahli: 'profil', masuk: 'profil' };
const NAV_ATAS = { siri: 'siri', s: 'siri', baca: 'baca', a: 'baca', lihat: 'lihat', v: 'lihat', dengar: 'dengar', teroka: 'teroka', laluan: 'laluan', l: 'laluan', kopi: 'kopi', p: 'kopi', troli: 'kopi', o: 'kopi', rehat: 'kopi', ahli: 'ahli' };

const V = {};

const JENIS_SIRI = { 'soal-jawab': 'Soal-jawab', kuliah: 'Kuliah', bacaan: 'Bacaan', 'senarai-semak': 'Senarai semak', karusel: 'Karusel' };
V.utama = () => {
  const h = ilmuHariIni(); const m = minit(h);
  const sambung = Object.entries(S.akses).sort((x, y) => y[1] - x[1]).map(([s]) => cari(s)).filter(a => a && !selesai(a.slug)).slice(0, 3);
  const rek = rekodHari(); const minitHari = Math.floor(rek.saat / 60);
  const akhir = terakhirSah();
  const siriAda = SIRI.filter(x => x.jenis !== 'akan-datang');
  const jenisAda = Object.keys(JENIS_SIRI).filter(j => siriAda.some(x => x.jenis === j));
  const pilih = SIRI_OF[EP.at(-1)?.siri] || siriAda[0];
  const bilPilih = EP.filter(e => e.siri === pilih.slug).length;
  return `
  ${akhir && akhir.peratus < 95 ? `<div class="bekas"><section class="kad-sambung" aria-label="Sambung membaca">
    <div class="kad-sambung-teks"><span class="eyebrow">Sambung membaca</span><b>${esc(akhir.tajuk)}</b>${akhir.sub ? `<small>${esc(akhir.sub)}</small>` : ''}
      <div class="bar" role="progressbar" aria-label="Kemajuan bacaan" aria-valuenow="${akhir.peratus}" aria-valuemin="0" aria-valuemax="100"><i style="width:${akhir.peratus}%"></i></div></div>
    <a class="btn kecil" href="#${akhir.hash}" data-act="sambung-terakhir">Sambung</a></section></div>` : ''}
  <div class="bekas">
    <section class="hero hero-buku">
      <a class="buku" href="#s.${pilih.slug}" aria-label="Siri ${esc(pilih.nama)}: ${bilPilih} ${esc(unitSiri(pilih.slug)[0].toLowerCase())}">
        <span class="kulit-buku" aria-hidden="true"><small>Ruang Ilmu · Siri</small><b>${esc(pilih.nama)}</b></span>
        <span class="lencana-buku" aria-hidden="true"><b>${bilPilih}</b><span>${esc(unitSiri(pilih.slug)[0].toLowerCase())}<br>terbit</span></span>
      </a>
      <div class="hero-teks">
        <span class="eyebrow">Surat Ilmu · setiap pagi Ahad</span>
        <h1 class="h-besar">Hidup akhir zaman keras, <em>hadapi zaman fitnah dengan Ilmu &amp; Iman</em></h1>
        <p class="lede">Baca, lihat dan dengar ilmu yang disemak sumbernya: agama, psikologi, sejarah dan sains. Lima minit sehari, tanpa iklan yang mengganggu bacaan.</p>
        <div id="surat-borang">${borangSurat('emelHero')}</div>
      </div>
    </section>

    <section class="petikan-ayat" aria-label="Petikan ayat">
      <p class="ar" lang="ar" dir="rtl">وَقُل رَّبِّ زِدْنِي عِلْمًا</p>
      <p class="maksud">“Dan berdoalah dengan berkata: ‘Wahai Tuhanku, tambahilah ilmuku.’”</p>
      <span class="eyebrow">Surah Taha, ayat 114</span>
    </section>

    <section class="stat-bulat" aria-label="Ruang Ilmu dalam angka">
      <div><b>${KANDUNGAN.length}</b><span>bahan</span></div>
      <div><b>${siriAda.length}</b><span>siri</span></div>
      <div><b>${EP.length}</b><span>episod, kuliah &amp; bacaan</span></div>
    </section>

    <section class="tonggak" aria-labelledby="tonggakTajuk">
      <h2 id="tonggakTajuk">Ilmu. Iman. Amal.</h2>
      <div><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M4 5h7v14H4zM13 5h7v14h-7z"/></svg><b>Ilmu yang disemak</b><p>Setiap dakwaan berlabel dan bersumber.</p></div>
      <div><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M12 21s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 5.5-7 10-7 10z"/></svg><b>Iman yang tenang</b><p>Tadabbur dan muhasabah, satu episod pada satu masa.</p></div>
      <div><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="m5 12 5 5 9-10"/></svg><b>Amal yang konsisten</b><p>Laluan ilmu dan ritual lima minit sehari.</p></div>
    </section>

    <aside class="kad-hari panel-hari" aria-label="Satu ilmu untuk hari ini">
      <span class="eyebrow">Satu ilmu untuk hari ini</span>
      <h2><a href="#a.${h.slug}">${esc(h.tajuk)}</a></h2>
      <p class="enam-puluh">${esc(h.ringkas60)}</p>
      <div class="meta"><span>${esc(KAT[h.kategori].nama)}</span><span>Disemak ${tarikh(h.kemas)}</span></div>
      <div class="butang-format">
        <a class="btn kecil" href="#a.${h.slug}">Baca ${m.baca} min</a>
        <button class="btn kecil garis" data-act="dengar" data-slug="${h.slug}">${IKON.dengar.replace('<svg', '<svg width="16" height="16"')} Dengar ${m.dengar} min</button>
        <a class="btn kecil garis" href="#v.${h.slug}">Lihat ${m.lihat} min</a>
      </div>
    </aside>

    <section class="siri-pilihan" aria-labelledby="siriPilihanTajuk">
      <h2 class="tajuk-tengah" id="siriPilihanTajuk">Siri pilihan</h2>
      <div class="penapis tengah" role="group" aria-label="Tapis siri"><button type="button" data-act="tapis-siri" data-j="" aria-pressed="true">Semua</button>${jenisAda.map(j => `<button type="button" data-act="tapis-siri" data-j="${j}" aria-pressed="false">${JENIS_SIRI[j]}</button>`).join('')}</div>
      <div class="grid-siri" id="gridSiriPilihan">${siriAda.map(kadSiri).join('')}</div>
    </section>

    <section class="jalur-siri" aria-label="Mula dengan satu siri">
      <span class="eyebrow">Mula dengan satu siri</span>
      <p>Ikut satu siri dari mula hingga habis.</p>
      <div>${siriAda.map(x => `<a class="pil" href="#s.${x.slug}">${esc(x.nama)}</a>`).join('')}</div>
    </section>
  </div>

  ${pembetulanUntukAku().length ? `<div class="bekas"><section class="seksyen">${kepalaSeksyen('Pembetulan', 'Kemas kini untuk bahan yang pernah kau baca', 'Kami memaklumkan pembetulan kepada pembaca asal, bukan sekadar mengubah artikel secara senyap.')}<ul class="senarai-baris">${pembetulanUntukAku().map(a => { const p = pembetulanBahan(a.slug).at(-1); return `<li><div class="baris" style="grid-template-columns:1fr auto"><div class="tajuk-baris"><a href="#a.${a.slug}">${esc(a.tajuk)}</a><span class="kecil-nota">${tarikh(p.tarikh)}: ${esc(p.teks)}</span></div><a class="btn kecil garis" href="#a.${a.slug}">Baca versi terkini</a></div></li>`; }).join('')}</ul></section></div>` : ''}

  ${sambung.length ? `<div class="bekas"><section class="seksyen">${kepalaSeksyen('Teruskan penerokaan', 'Bahan yang belum selesai', `Hari ini: ${minitHari} daripada ${S.tetapan.matlamat} minit ritual ilmu.`, '<a class="pautan" href="#profil">Lihat peta ilmu</a>')}
    <ul class="senarai-baris">${sambung.map((a, i) => `<li><div class="baris"><span class="no">${String(i + 1).padStart(2, '0')}</span><div class="tajuk-baris"><a href="#a.${a.slug}">${esc(a.tajuk)}</a><span class="meta">${S.posisi[a.slug] ? `<span>Dibaca ${S.posisi[a.slug]}%</span>` : ''}${S.dengar[a.slug] ? `<span>Audio bahagian ${S.dengar[a.slug] + 1}</span>` : ''}${S.lihat[a.slug] ? `<span>Video bab ${S.lihat[a.slug] + 1}</span>` : ''}</span></div><a class="btn kecil garis" href="#a.${a.slug}">Sambung</a></div></li>`).join('')}</ul></section></div>` : ''}

  <div class="bekas"><section class="seksyen">${kepalaSeksyen('Untuk rasa ingin tahu kau', 'Pilihan seterusnya', 'Dicadangkan berdasarkan bidang yang kau teroka. Tiada suapan tanpa penghujung: tiga pilihan sudah cukup.')}
    <div class="grid-artikel tiga">${cadangan(3).map(a => kadArtikel(a)).join('')}</div></section></div>

  <div class="bekas"><section class="seksyen">${kepalaSeksyen('Teroka bidang ilmu', 'Enam bidang, satu rasa ingin tahu', '', '<a class="pautan" href="#teroka">Cari dengan soalan</a>')}
    <div class="grid-kategori">${KATEGORI.map(k => `<a class="kategori-kad" href="#teroka.${k.id}"><h3>${esc(k.nama)}<small>${semua().filter(a => a.kategori === k.id).length} bahan</small></h3><p>${esc(k.ringkas)}</p></a>`).join('')}</div></section></div>

  <div class="bekas"><section class="seksyen">${kepalaSeksyen('Siri', 'Siri terkini', 'Soal-jawab tadabbur, akhlak dan kuliah, satu episod pada satu masa.', '<a class="pautan" href="#siri">Semua siri</a>')}
    <ul class="senarai-baris">${EP.slice().sort((x, y) => y.tarikh.localeCompare(x.tarikh)).slice(0, 4).map(e => `<li><div class="baris"><span class="no">${e.tarikh ? tarikh(e.tarikh).split(' ').slice(0, 2).join(' ') : String(e.no).padStart(2, '0')}</span><div class="tajuk-baris"><a href="#e.${e.slug}">${esc(e.tajuk)}</a><span class="meta"><span>${esc(SIRI_OF[e.siri].nama)}</span><span>${unitSiri(e.siri)[0]} ${e.no}</span>${e.julat ? `<span>${esc(e.julat)}</span>` : ''}</span></div>${selesai(e.slug) ? '<span class="cip selesai">Selesai</span>' : `<span class="cip">${e.soalan.length} ${unitSiri(e.siri)[1]}</span>`}</div></li>`).join('')}</ul></section></div>

  <div class="bekas"><section class="seksyen">${kepalaSeksyen('Koleksi pilihan kurator', 'Laluan ilmu', 'Topik yang disusun mengikut urutan. Setiap langkah membina yang seterusnya.', '<a class="pautan" href="#laluan">Semua laluan</a>')}
    <div class="grid-laluan">${LALUAN.map(kadLaluan).join('')}</div></section></div>

  <div class="bekas"><section class="seksyen">${kepalaSeksyen('Dengar sambil bergerak', 'Audio terkini', 'Setiap artikel boleh didengar. Sesuai untuk perjalanan, rehat atau sebelum tidur.', '<a class="pautan" href="#dengar">Semua audio</a>')}
    <ul class="senarai-baris">${semua().slice().sort((x, y) => y.terbit.localeCompare(x.terbit)).slice(0, 5).map(barisDengar).join('')}</ul></section></div>

  ${S.tetapan.sorokKopi ? '' : jalurKopi()}

  <div class="bekas"><section class="seksyen">${kepalaSeksyen('Baru diterbitkan', 'Telah disemak dan diterbitkan', '', '<a class="pautan" href="#baca">Arkib bacaan</a>')}
    <ul class="senarai-baris">${semua().slice().sort((x, y) => y.terbit.localeCompare(x.terbit)).slice(0, 6).map((a, i) => `<li><div class="baris"><span class="no">${tarikh(a.terbit).split(' ').slice(0, 2).join(' ')}</span><div class="tajuk-baris"><a href="#a.${a.slug}">${esc(a.tajuk)}</a><span class="meta"><span>${esc(KAT[a.kategori]?.nama)}</span><span>${minit(a).baca} min baca</span></span></div><span class="cip">${esc(a.tahap)}</span></div></li>`).join('')}</ul></section></div>

  <div class="bekas"><section class="seksyen">${kepalaSeksyen('Keahlian', 'Belajar lebih dalam, dengan tenang.', 'Kandungan asas kekal percuma. Keahlian membuka koleksi premium, audio penuh dan laluan mendalam.', '<a class="btn" href="#ahli">Lihat pakej</a>')}</section></div>`;
};

function jalurKopi() {
  const pilih = ['classic', 'caramel', 'matcha'].map(id => PROD[id]);
  return `<section class="jalur-kopi" aria-label="Sip 'n Go Coffee"><div class="bekas">
    <div style="display:grid;gap:16px;align-content:start;min-width:0">
      <span class="eyebrow">Coffee Break · teman rehat</span>
      <a class="logo-sng" href="#kopi"><img src="${MEDIA}logo.webp" alt="Sip 'n Go Coffee & Bakery" width="520" height="422"></a>
      <p class="lede">${esc(SNG.slogan)} Kopi, matcha dan coklat dalam botol, dibancuh segar di ${esc(SNG.lokasi)}. Setiap botol datang dengan satu kad ilmu.</p>
      <p class="kecil-nota" style="color:var(--jalur-kelabu)">Pilihan, bukan syarat: semua kandungan percuma kekal percuma.</p>
      <div class="rehat-15"><b style="font-family:var(--serif);font-size:1.3rem">The 15-Minute Coffee Break</b><p>Lima minit membaca, lima minit mendengar atau menonton, lima minit refleksi.</p><a class="btn kecil" href="#rehat">Mula rehat 15 minit</a></div>
    </div>
    <div style="display:grid;gap:20px;min-width:0"><div class="grid-produk">${pilih.map(kadProduk).join('')}</div><div><a class="btn garis" href="#kopi">Lihat menu Sip 'n Go</a></div></div>
  </div></section>`;
}
const kadProduk = p => `<div class="produk-kad">
  <a href="#p.${p.id}" tabindex="-1" aria-hidden="true">${kotakBotol(p)}</a>
  <h3><a href="#p.${p.id}">${esc(p.nama)}</a></h3>
  <span class="meta"><span>${esc(KATEGORI_MENU.find(k => k.id === p.kategori).n)}</span><span>Profil rasa: ${PROFIL[p.profil]}</span></span>
  <div class="produk-bawah"><span class="harga">${rm(p.harga)}</span><button class="btn kecil" data-act="tambah-satu" data-id="${p.id}" aria-label="Tambah ${esc(p.nama)} ke troli">Tambah</button></div>
</div>`;

V.surat = V.utama;

V.baca = () => {
  const senarai = semua().slice().sort((x, y) => y.terbit.localeCompare(x.terbit));
  return `<div class="bekas"><header class="halaman-kepala"><span class="eyebrow">Baca</span><h1>Artikel, nota dan e-buku</h1><p class="lede">Artikel pendek 2–5 minit dan bacaan mendalam. Setiap satu bermula dengan ringkasan "Faham dalam 60 saat", diakhiri dengan sumber dan kuiz.</p></header>
  <section class="seksyen">${kepalaSeksyen('Arkib', 'Semua artikel', `${senarai.length} artikel telah disemak.`)}<div class="grid-artikel tiga">${senarai.map(a => kadArtikel(a)).join('')}</div></section>
  <section class="seksyen">${kepalaSeksyen('E-buku & nota digital', 'Koleksi tersusun', 'Untuk pembaca yang mahu pergi lebih jauh.')}
  <div class="grid-laluan">${EBUKU.map(e => `<div class="laluan-kad"><span class="eyebrow">${e.halaman} halaman · ${e.plus ? 'Knowledge Plus' : 'Percuma'}</span><h3>${esc(e.tajuk)}</h3><p>${esc(e.ringkas)}</p><span class="meta"><span>${esc(e.harga)}</span></span>${e.plus ? `<a class="btn kecil garis" href="#ahli">Buka dengan keahlian</a>` : `<a class="btn kecil garis" href="#surat">Dapatkan melalui Surat Ilmu</a>`}</div>`).join('')}</div></section></div>`;
};

V.lihat = () => {
  const senarai = semua();
  return `<div class="bekas"><header class="halaman-kepala"><span class="eyebrow">Lihat</span><h1>Video penerangan</h1><p class="lede">Penerangan visual 1–3 minit dengan bab, sari kata dan transkrip. Setiap video berkongsi fakta dan sumber yang sama dengan artikelnya.</p></header>
  <section class="seksyen"><div class="grid-artikel tiga">${senarai.map(a => { const m = minit(a); return `<article class="artikel-kad"><a class="sampul" href="#v.${a.slug}" data-kat="${esc(KAT[a.kategori]?.nama)}" style="background:var(--pentas);border-color:var(--pentas)"><span style="color:var(--pentas-aksen)">${esc(a.bahagian[0]?.v || '▶')}</span></a><div class="meta"><span>${m.lihat} min</span><span>${adegan(a).length} bab</span><span>Sari kata</span></div><h3><a href="#v.${a.slug}">${esc(a.tajuk)}</a></h3></article>`; }).join('')}</div></section></div>`;
};

V.dengar = () => {
  const s = semua();
  const kumpulan = [
    { n: 'Dalam perjalanan', d: 'Lima minit atau kurang.', x: s.filter(a => minit(a).dengar <= 5) },
    { n: 'Rehat kopi', d: 'Tentang kopi, untuk diminum bersama kopi.', x: s.filter(a => a.kopi) },
    { n: 'Sebelum tidur', d: 'Topik yang tenang. Pasang pemasa tidur pada pemain.', x: s.filter(a => ['agama', 'sejarah'].includes(a.kategori)) },
    { n: 'Belajar', d: 'Teknik dan pemikiran untuk belajar lebih baik.', x: s.filter(a => ['psikologi', 'kreatif'].includes(a.kategori)) }
  ];
  return `<div class="bekas"><header class="halaman-kepala"><span class="eyebrow">Dengar</span><h1>Dengar sambil bergerak</h1><p class="lede">Setiap artikel boleh didengar. Pemain menyambung bacaan dari tempat terakhir dan dilengkapi kawalan kelajuan serta pemasa tidur.</p>
  <p class="kecil-nota">${sokongSuara ? 'Prototaip ini menggunakan suara sintetik peranti kau. Versi pelancaran akan menggunakan rakaman narator manusia.' : 'Pelayar ini tidak menyokong bacaan suara. Cuba Chrome atau Safari terkini.'}</p></header>
  ${kumpulan.map(k => `<section class="seksyen">${kepalaSeksyen('Koleksi audio', k.n, k.d)}<ul class="senarai-baris">${k.x.map(barisDengar).join('')}</ul></section>`).join('')}</div>`;
};

V.teroka = (kat) => {
  const soalan = ['Mengapakah aku selalu bertangguh?', 'Bagaimanakah sesuatu kepercayaan terbentuk?', 'Bilakah masa yang sesuai untuk berhenti minum kopi?', 'Mengapakah langit berwarna biru?', 'Cara belajar supaya tidak mudah lupa'];
  return `<div class="bekas"><header class="halaman-kepala"><span class="eyebrow">Teroka</span><h1>Tanya apa yang kau ingin tahu</h1></header>
  <form class="carian-besar" data-borang="cari" role="search"><label class="sr" for="medanCari">Cari ilmu</label><input id="medanCari" type="search" placeholder="Cari topik atau tanya soalan…" value="${esc(CARI.q)}" autocomplete="off"><button class="btn" type="submit">Cari</button></form>
  <div style="display:grid;gap:14px;padding-block:18px">
    <div class="cadangan-soalan">${soalan.map(q => `<button type="button" data-act="soalan" data-q="${esc(q)}">${esc(q)}</button>`).join('')}</div>
    <div class="penapis" role="group" aria-label="Tapis bidang"><button type="button" data-act="tapis-kat" data-kat="" aria-pressed="${!kat}">Semua bidang</button>${KATEGORI.map(k => `<button type="button" data-act="tapis-kat" data-kat="${k.id}" aria-pressed="${kat === k.id}">${esc(k.nama)}</button>`).join('')}</div>
    <div class="penapis" role="group" aria-label="Tapis tahap">${['', 'Asas', 'Pertengahan'].map(t => `<button type="button" data-act="tapis-tahap" data-tahap="${t}" aria-pressed="${CARI.tahap === t}">${t || 'Semua tahap'}</button>`).join('')}<button type="button" data-act="tapis-pendek" aria-pressed="${CARI.pendek}">5 minit atau kurang</button></div>
  </div>
  <section class="seksyen" id="hasilCari" aria-live="polite">${hasilCari(kat)}</section></div>`;
};
const CARI = { q: '', tahap: '', pendek: false };
function hasilCari(kat) {
  let x = CARI.q.trim() ? carian(CARI.q) : semua().slice().sort((a, b) => b.terbit.localeCompare(a.terbit));
  if (kat) x = x.filter(a => a.kategori === kat);
  if (CARI.tahap) x = x.filter(a => a.tahap === CARI.tahap);
  if (CARI.pendek) x = x.filter(a => minit(a).baca <= 5);
  const tajuk = CARI.q.trim() ? `${x.length} hasil untuk "${esc(CARI.q)}"` : kat ? esc(KAT[kat].nama) : 'Semua bahan';
  return `<div class="seksyen-kepala"><div><span class="eyebrow">Hasil</span><h2 class="h-seksyen">${tajuk}</h2>${kat ? `<p>${esc(KAT[kat].ringkas)}</p>` : ''}</div></div>` +
    (x.length ? `<div class="grid-artikel tiga">${x.map(a => kadArtikel(a)).join('')}</div>` : `<p class="kosong">Belum ada bahan yang sepadan. Cuba perkataan lain, atau <button class="pautan" data-act="cadang-topik">cadangkan topik ini</button> kepada pasukan editorial.</p>`);
}

V.laluan = () => `<div class="bekas"><header class="halaman-kepala"><span class="eyebrow">Laluan ilmu</span><h1>Koleksi yang disusun mengikut urutan</h1><p class="lede">Ikut satu laluan dari mula hingga habis, atau berhenti pada bila-bila masa. Kemajuan kau tidak hilang jika kau berehat.</p></header>
  <section class="seksyen"><div class="grid-laluan">${LALUAN.map(kadLaluan).join('')}</div></section></div>`;

V.l = slug => {
  const l = LALUAN.find(x => x.slug === slug); if (!l) return V.tiada();
  const k = kemajuanLaluan(l); const seterusnya = l.item.find(s => !selesai(s));
  return `<div class="bekas"><header class="halaman-kepala"><span class="eyebrow">Laluan · ${esc(l.kurator)}</span><h1>${esc(l.nama)}</h1><p class="lede">${esc(l.ringkas)}</p>
  <div class="bar" style="max-width:420px"><i style="width:${k.peratus}%"></i></div><span class="meta"><span>${k.siap} daripada ${k.jumlah} langkah selesai</span>${S.laluanSiap[l.slug] ? `<span>Lengkap pada ${tarikh(S.laluanSiap[l.slug])}</span>` : ''}</span>
  ${seterusnya ? `<div><a class="btn" href="#a.${seterusnya}">${k.siap ? 'Sambung laluan' : 'Mula laluan'}</a></div>` : '<p><b>Laluan ini lengkap. Pilih laluan baharu di bawah.</b></p>'}</header>
  <section class="seksyen"><ul class="senarai-baris">${l.item.map((s, i) => { const a = cari(s); return `<li><div class="baris"><span class="no">${String(i + 1).padStart(2, '0')}</span><div class="tajuk-baris"><a href="#a.${s}">${esc(a.tajuk)}</a><span class="meta"><span>${esc(KAT[a.kategori].nama)}</span><span>${minit(a).baca} min</span></span></div>${selesai(s) ? '<span class="cip selesai">Selesai</span>' : s === seterusnya ? '<span class="cip merah">Seterusnya</span>' : '<span class="cip">Belum</span>'}</div></li>`; }).join('')}</ul></section>
  <section class="seksyen">${kepalaSeksyen('Laluan lain', 'Teroka arah lain', '')}<div class="grid-laluan">${LALUAN.filter(x => x !== l).map(kadLaluan).join('')}</div></section></div>`;
};

function kadIntegriti(a) {
  const src = a.rujukan.map(bacaSumber);
  const kira = Object.keys(JENIS_SUMBER).map(j => [j, src.filter(r => r.j === j).length]).filter(x => x[1]);
  const soalan = a.tajuk.trim().endsWith('?');
  return `<section class="kotak integriti" id="integriti" aria-label="Kad integriti"><span class="eyebrow">Kad integriti</span><h3>Empat soalan sebelum percaya</h3>
  <dl class="empat-soalan">
    <div><dt>Siapa sumber asal?</dt><dd>${kira.map(([j, n]) => `${n} ${JENIS_SUMBER[j].toLowerCase()}`).join(', ') || 'Tiada sumber'}. Senarai penuh di bawah, dirujuk terus kepada asalnya.</dd></div>
    <div><dt>Siapa yang untung?</dt><dd>${esc(kepentingan(a))}</dd></div>
    <div><dt>Adakah tajuk dijawab?</dt><dd>${a.episod ? (a.episod.luar ? `Nota kuliah sumber luar. Setiap bahagian dipautkan ke minit rakaman asal${a.episod.disemak ? `, dan dakwaan dalam rakaman telah disemak pemilik pada ${tarikh(a.episod.disemak)}.` : ', dan dakwaan penceramah yang belum disemak disenaraikan berasingan.'}` : SIRI_OF[a.episod.siri]?.jenis === 'kuliah' ? 'Kuliah ini disusun mengikut sebab; setiap sebab disertakan matan kitab berhalaman, dalil dan huraiannya.' : 'Ya. Episod ini disusun sebagai soal-jawab; setiap soalan dijawab terus dengan ayat atau hadis dan huraiannya.') : soalan ? (kiraPerkataan(a.ringkas60) >= 20 ? 'Ya. Jawapan ringkas berada di bahagian Faham dalam 60 saat, sebelum isi penuh.' : 'Belum. Bahan ini sedang disemak.') : 'Tajuk bukan soalan. Ringkasan berada di bahagian Faham dalam 60 saat.'}</dd></div>
    <div><dt>Apa yang telah berubah?</dt><dd><ol class="sejarah">${sejarahBahan(a).map(h => `<li><span class="meta"><span>${tarikh(h.tarikh)}</span><span>${h.jenis}</span></span>${esc(h.teks)}</li>`).join('')}</ol></dd></div>
  </dl>
  ${a.episod?.luar && !a.episod.disemak ? '<p class="kecil-nota">Dakwaan dalam rakaman disenaraikan dalam kotak "Dakwaan dalam rakaman yang belum disemak" bersama pautan minitnya.</p>' : (a.dakwaan || []).length ? `<h4>Dakwaan utama</h4><ol class="dakwaan">${a.dakwaan.map(d => `<li><span class="cip dakwaan-${d.j}">${JENIS_DAKWAAN[d.j] || 'Belum dilabel'}</span> ${esc(d.t)}${d.s.length ? ` <span class="rujuk">${d.s.map(n => `[${n + 1}]`).join('')}</span>` : ''}${a.episod?.luar && d.mula != null ? ` <a class="pautan kecil-nota" href="${esc(pautanMinit(a.episod.luar, d.mula))}" target="_blank" rel="noopener noreferrer">minit ${minitRakaman(d.mula)} ↗</a>` : ''}</li>`).join('')}</ol><p class="kecil-nota">Nombor dalam kurungan merujuk senarai sumber di bawah. Fakta dan pengiraan wajib bersumber.</p>` : ''}
</section>`;
}

V.a = slug => {
  const a = cari(slug); if (!a) return V.tiada();
  if (a.episod) return paparanEpisod(a);
  const m = minit(a); const jawapan = S.kuiz[slug] || {};
  const laluan = LALUAN.find(l => l.item.includes(slug));
  const lepas = laluan && laluan.item[laluan.item.indexOf(slug) + 1];
  const prod = a.pasangan && PROD[a.pasangan];
  const pos = S.posisi[slug] || 0;
  return `<div class="bekas"><article class="artikel">
  <div class="badan-utama">
    <header class="artikel-kepala">
      <div class="meta"><a href="#teroka.${a.kategori}" style="color:var(--merah);text-decoration:none">${esc(KAT[a.kategori]?.nama)}</a><span>${esc(a.tahap)}</span>${a.drafStudio ? '<span>Dari Studio</span>' : ''}</div>
      <h1>${esc(a.tajuk)}</h1>
      <p class="lede">${esc(a.dek)}</p>
      <div class="meta"><span>Oleh ${esc(penulis(a))}</span><span>Disemak oleh ${esc(penyemak(a))}</span><span>Kemas kini ${tarikh(a.kemas)}</span></div>
    </header>
    <div class="bar-tindakan" style="position:relative">
      <button class="btn-tindak" data-act="dengar" data-slug="${slug}" aria-pressed="${Pemain.slug === slug && Pemain.main}">${IKON.dengar} Dengar ${m.dengar} min</button>
      <a class="btn-tindak" href="#v.${slug}">${IKON.lihat} Lihat ${m.lihat} min</a>
      <span class="ruang"></span>
      ${pos > 5 && pos < 95 ? `<button class="btn-tindak" data-act="sambung-baca">Sambung ${pos}%</button>` : ''}
      <button class="btn-tindak" data-act="simpan" data-slug="${slug}" aria-pressed="${disimpan(slug)}">${disimpan(slug) ? IKON.simpanPenuh : IKON.simpan} ${disimpan(slug) ? 'Disimpan' : 'Simpan'}</button>
      <button class="btn-tindak" data-act="kongsi" aria-label="Salin pautan">${IKON.kongsi}</button>
      <button class="btn-tindak" data-act="tetapan-baca" aria-label="Tetapan bacaan" aria-expanded="false">${IKON.aa}</button>
    </div>
    ${pembetulanBahan(slug).length ? `<div class="notis-betul" role="note"><b>Dibetulkan ${tarikh(pembetulanBahan(slug).at(-1).tarikh)}</b><span>${esc(pembetulanBahan(slug).at(-1).teks)}</span><a class="pautan" href="#a.${slug}" data-act="ke-seksyen" data-id="integriti">Lihat sejarah</a></div>` : ''}
    <section class="enam-puluh-kotak" aria-label="Faham dalam 60 saat"><span class="eyebrow">Faham dalam 60 saat</span><p>${sorot(a.ringkas60)}</p></section>
    <div class="prosa" id="prosa">${a.bahagian.map((b, i) => `<h2 id="bab-${i}">${esc(b.h)}</h2>${b.p.map(p => `<p>${sorot(p)}</p>`).join('')}`).join('')}</div>
    ${a.fakta.length ? `<section style="display:grid;gap:14px"><span class="eyebrow">Kad fakta</span><div class="kad-fakta-baris">${a.fakta.map((f, i) => `<div class="kad-fakta"><b>FAKTA ${i + 1}/${a.fakta.length}</b><p>${esc(f)}</p><span class="meta"><span>Ruang Ilmu · ${esc(KAT[a.kategori].nama)}</span></span><button class="pautan" data-act="salin-fakta" data-slug="${slug}" data-i="${i}">Salin bersama sumber</button></div>`).join('')}</div></section>` : ''}
    <div class="kotak isi" style="display:flex;flex-wrap:wrap;gap:14px;justify-content:space-between;align-items:center">
      <div style="display:grid;gap:4px;min-width:0"><b style="font-family:var(--serif);font-size:1.2rem">${selesai(slug) ? 'Kau telah menyelesaikan bahan ini.' : 'Sudah habis membaca?'}</b><span class="kecil-nota">${selesai(slug) ? `Ditanda pada ${tarikh(S.selesai[slug])}.` : 'Tanda selesai untuk mengemas kini peta ilmu dan laluan kau.'}</span></div>
      <button class="btn ${selesai(slug) ? 'garis' : ''}" data-act="selesai" data-slug="${slug}">${selesai(slug) ? IKON.tanda.replace('<svg', '<svg width="16" height="16"') + ' Selesai' : 'Tanda selesai'}</button>
    </div>
    ${a.kuiz.length ? `<section class="kotak" aria-label="Kuiz"><span class="eyebrow">Kuiz · 3 soalan</span><h3>Uji ingatan, bukan peperiksaan</h3>${a.kuiz.map((q, i) => { const dijawab = jawapan[i] !== undefined; return `<div class="kuiz-soalan"><b>${i + 1}. ${esc(q.s)}</b><div class="pilihan">${q.p.map((p, j) => `<button ${dijawab ? 'disabled' : ''} class="${dijawab && j === q.j ? 'betul' : dijawab && j === jawapan[i] ? 'salah' : ''}" data-act="jawab" data-slug="${slug}" data-q="${i}" data-j="${j}">${esc(p)}</button>`).join('')}</div>${dijawab ? `<p class="terang">${jawapan[i] === q.j ? 'Betul. ' : 'Belum tepat. '}${esc(q.t)}</p>` : ''}</div>`; }).join('')}
      ${Object.keys(jawapan).length === a.kuiz.length ? `<p class="kecil-nota">Skor: ${a.kuiz.filter((q, i) => jawapan[i] === q.j).length}/${a.kuiz.length}. <button class="pautan" data-act="ulang-kuiz" data-slug="${slug}">Cuba semula</button> (XP hanya untuk cubaan pertama).</p>` : ''}</section>` : ''}
    <section class="kotak" aria-label="Refleksi dan nota"><span class="eyebrow">${a.refleksi ? 'Soalan refleksi' : 'Nota peribadi'}</span>${a.refleksi ? `<h3>${esc(a.refleksi)}</h3>` : ''}<label class="sr" for="nota-${slug}">Nota peribadi</label><textarea id="nota-${slug}" rows="4" data-nota="${slug}" placeholder="Tulis jawapan atau nota kau. Disimpan secara automatik dan hanya kau yang boleh lihat.">${esc(S.nota[slug] || '')}</textarea><span class="kecil-nota" id="notaStatus">${S.nota[slug] ? 'Disimpan.' : ''}</span></section>
    ${kadIntegriti(a)}
    <section style="display:grid;gap:12px;max-width:var(--lajur)" id="sumber"><span class="eyebrow">Sumber & rujukan</span><ol class="rujukan">${a.rujukan.map(bacaSumber).map(r => `<li>${JENIS_SUMBER[r.j] ? `<span class="cip sumber-${r.j}">${JENIS_SUMBER[r.j]}</span> ` : ''}${esc(r.t)}</li>`).join('')}</ol>
      <p class="kecil-nota">Kemas kini terakhir ${tarikh(a.kemas)}. Terjumpa kesilapan? <button class="pautan" data-act="lapor" data-slug="${slug}">Laporkan kesilapan</button>. Baca <a class="pautan" href="#tentang">standard editorial</a> kami.</p></section>
    ${prod && !S.tetapan.sorokKopi ? `<aside class="teman-kopi" aria-label="Teman bacaan">${kotakBotol(prod)}<p><b>Teman bacaan:</b> ${esc(prod.nama)} dari Sip 'n Go, ${rm(prod.harga)}. ${esc(prod.sebab)} <a class="pautan" href="#p.${prod.id}">Lihat botol</a> · <span>Pilihan, bukan syarat.</span></p></aside>` : ''}
    <section style="display:grid;gap:20px">
      ${lepas ? `<div class="kotak"><span class="eyebrow">Seterusnya dalam laluan "${esc(laluan.nama)}"</span><h3><a href="#a.${lepas}" style="text-decoration:none">${esc(cari(lepas).tajuk)} →</a></h3></div>` : ''}
      <span class="eyebrow">Jika kau minat ini, teroka ini pula</span>
      <div class="grid-artikel">${(a.berkaitan.length ? a.berkaitan.map(cari).filter(Boolean) : cadangan(2, [slug])).map(x => kadArtikel(x, false)).join('')}</div>
    </section>
  </div>
  <aside class="sisi" aria-label="Isi kandungan"><div><span class="eyebrow">Isi kandungan</span><ol class="isi-kandungan">${a.bahagian.map((b, i) => `<li><a href="#a.${slug}" data-act="bab" data-bab="${i}">${esc(b.h)}</a></li>`).join('')}</ol>
    <div class="meta" style="margin-top:8px"><span>${m.baca} min baca</span><span>${a.rujukan.length} sumber</span><span>${a.rujukan.map(bacaSumber).filter(r => r.j === 'primer' || r.j === 'rasmi').length} primer/rasmi</span></div>
    ${a.tag.length ? `<div class="lencana-format">${a.tag.map(t => `<span>${esc(t)}</span>`).join('')}</div>` : ''}</div></aside>
  </article></div>`;
};

V.v = slug => {
  const a = cari(slug); if (!a) return V.tiada();
  const x = adegan(a); let t = 0;
  return `<div class="bekas" style="padding-block:32px">
  <div class="dua-lajur"><div style="min-width:0;display:grid;gap:4px">
    <div class="pentas" id="pentas" aria-label="Video penerangan: ${esc(a.tajuk)}">
      ${x.map((s, j) => `<div class="adegan${j === 0 ? ' aktif' : ''}">${s.kat ? `<span class="kat">${esc(s.kat)}</span>` : ''}${s.v ? `<span class="v">${esc(s.v)}</span>` : ''}<span class="h">${esc(s.h)}</span></div>`).join('')}
      <div class="sari-kata" id="sariKata"></div>
    </div>
    <div class="kawalan-video">
      <button class="main-btn" id="videoMain" data-act="video-togol" aria-label="Main">${IKON.main}</button>
      <div class="garis-masa">${x.map((s, j) => `<button data-act="video-ke" data-i="${j}" aria-label="Bab ${j + 1}"><i></i></button>`).join('')}</div>
      <span class="meta" id="masaVideo">0:00</span>
      <button class="btn-tindak" id="togolKapsyen" data-act="video-kapsyen" aria-pressed="true">Sari kata</button>
      <button class="btn-tindak" id="togolNarasi" data-act="video-narasi" aria-pressed="false" ${sokongSuara ? '' : 'disabled'}>Narasi</button>
    </div>
    <header class="artikel-kepala" style="padding-top:12px"><div class="meta"><span>${esc(KAT[a.kategori]?.nama)}</span><span>${m2(a)} min</span><span>Disemak ${tarikh(a.kemas)}</span></div><h1 style="font-size:clamp(1.8rem,4vw,2.6rem)">${esc(a.tajuk)}</h1>
      <div class="butang-format"><a class="btn kecil" href="#a.${slug}">Baca artikel penuh</a><button class="btn kecil garis" data-act="dengar" data-slug="${slug}">Dengar versi audio</button><button class="btn kecil garis" data-act="simpan" data-slug="${slug}" aria-pressed="${disimpan(slug)}">${disimpan(slug) ? 'Disimpan' : 'Simpan'}</button></div></header>
    <p class="kecil-nota">Prototaip: video dipaparkan sebagai penerangan visual animasi. Versi pelancaran akan menggunakan video yang dihasilkan pasukan media, dengan bab dan transkrip yang sama.</p>
  </div>
  <aside style="display:grid;gap:22px;align-content:start;min-width:0">
    <div style="display:grid;gap:8px"><span class="eyebrow">Bab</span><ol class="bab-senarai">${x.map((s, j) => { const mula = t; t += s.saat; return `<li><button data-act="video-ke" data-i="${j}"><span>${fmtMasa(mula)}</span>${esc(s.h)}</button></li>`; }).join('')}</ol></div>
    <details><summary style="cursor:pointer;font-weight:600">Transkrip penuh</summary><div class="prosa" style="font-size:1rem;margin-top:12px">${x.map(s => `<p><b>${esc(s.h)}</b> ${esc(s.cap)}</p>`).join('')}</div></details>
    <div style="display:grid;gap:8px"><span class="eyebrow">Sumber</span><ol class="rujukan">${a.rujukan.map(bacaSumber).map(r => `<li>${JENIS_SUMBER[r.j] ? `<span class="cip sumber-${r.j}">${JENIS_SUMBER[r.j]}</span> ` : ''}${esc(r.t)}</li>`).join('')}</ol></div>
  </aside></div></div>`;
};
const m2 = a => minit(a).lihat;

const KUIZ_MENU = { asas: null };
const pilihMenu = (b, c) => b === 'kopi' ? (c === 'ringan' ? 'classic' : c === 'manis' ? 'caramel' : 'mocha') : b === 'matcha' ? (c === 'manis' ? 'straw' : 'matcha') : 'choc';
function kotakKuizMenu(hasil) {
  if (hasil) { const p = PROD[hasil]; return `<div class="kuiz-hasil">${kotakBotol(p)}<div style="display:grid;gap:10px;align-content:center;min-width:0"><span class="eyebrow">Cadangan kami</span><h3 style="font-size:1.7rem">${esc(p.nama)}</h3><span class="harga">${rm(p.harga)}</span><p style="color:var(--kelabu)">${esc(p.nota)}</p><div class="butang-format"><button class="btn kecil" data-act="tambah-satu" data-id="${p.id}">Tambah ke troli</button><button class="btn kecil garis" data-act="kuiz-menu" data-v="">Cuba lagi</button></div></div></div>`; }
  if (!KUIZ_MENU.asas) return `<p class="meta"><span>Soalan 1 daripada 2</span></p><h3 class="soalan-menu">Anda teringin yang mana?</h3><div class="pilihan-menu">${KATEGORI_MENU.map(k => `<button data-act="kuiz-menu" data-v="${k.id}">${k.n}</button>`).join('')}</div>`;
  return `<p class="meta"><span>Soalan 2 daripada 2</span></p><h3 class="soalan-menu">Rasa yang bagaimanakah anda suka?</h3><div class="pilihan-menu"><button data-act="kuiz-rasa" data-v="ringan">Ringan dan tidak terlalu manis</button><button data-act="kuiz-rasa" data-v="manis">Manis dan berkrim</button><button data-act="kuiz-rasa" data-v="pekat">Pekat dan kaw</button></div>`;
}

V.kopi = () => {
  const subjek = semua().filter(a => a.kopi);
  return `<section class="jalur-kopi"><div class="bekas hero-kopi">
    <div style="display:grid;gap:18px;align-content:center;min-width:0">
      <span class="eyebrow">${esc(SNG.nama)} · Dibancuh segar</span>
      <a class="logo-sng besar" href="#kopi"><img src="${MEDIA}logo.webp" alt="Sip 'n Go Coffee & Bakery" width="520" height="422"></a>
      <h1 class="h-besar" style="color:var(--jalur-dakwat)">${esc(SNG.slogan)}</h1>
      <p class="lede">${esc(SNG.ringkas)}</p>
      <div class="butang-format"><a class="btn" href="#kopi" data-act="ke-seksyen" data-id="menu">Lihat menu</a><a class="btn garis" href="#kopi" data-act="ke-seksyen" data-id="cari-menu">Cari menu anda</a><a class="btn garis" href="#troli">Troli${kiraTroli() ? ` (${kiraTroli()})` : ''}</a></div>
    </div>
    <figure class="foto-sng"><img src="${MEDIA}botol-mesin.webp" alt="Botol Caramel Latte, Rich Mocha dan Classic Latte Sip 'n Go di atas mesin espresso" loading="lazy" width="1600" height="1200"></figure>
  </div></section>
  <div class="bekas">
    <section class="seksyen"><div class="tiga-nilai">${SNG.nilai.map(n => `<div class="blok-teks"><h3>${esc(n.h)}</h3><p>${esc(n.p)}</p></div>`).join('')}</div></section>
    <section class="seksyen" id="menu">${kepalaSeksyen('Menu', '6 minuman, dari RM9', 'Tekan Tambah pada botol pilihan, kemudian checkout di WhatsApp. Order anda akan terus sampai kepada kami.')}
      ${[['kopi', 'Kopi'], ['matcha-coklat', 'Matcha & Coklat']].map(([k, n]) => `<h3 class="sub-menu">${n}</h3><div class="grid-produk">${PRODUK.filter(p => k === 'kopi' ? p.kategori === 'kopi' : p.kategori !== 'kopi').map(kadProduk).join('')}</div>`).join('')}</section>
    <section class="seksyen" id="cari-menu">${kepalaSeksyen('Cari menu anda', 'Tidak tahu hendak memilih yang mana?', 'Jawab dua soalan, dan kami akan mencadangkan botol yang sesuai dengan anda.')}<div class="kotak kuiz-menu" id="kuizMenu">${kotakKuizMenu()}</div></section>
    <section class="seksyen">${kepalaSeksyen('Kad Ilmu · ' + KAD_ILMU.set.split('·')[0].trim(), 'Setiap botol membawa satu ilmu.', `${KAD_ILMU.set.split('·')[1].trim()}. Kumpul kad A, B, C dan D untuk set penuh. Order 3 kopi, dapat 3 ilmu yang berbeza.`)}
      <div class="grid-kad-ilmu">${KAD_ILMU.kad.map(k => `<article class="kad-ilmu"><div class="kad-ilmu-atas"><span>1 KOPI SEHARI, 1 ILMU BARU</span><b>${k.huruf}</b></div><p class="kad-ilmu-teks">${esc(k.teks)}</p><p class="kad-ilmu-dalil">${esc(k.dalil)}</p><span class="meta"><span>${esc(KAD_ILMU.set)}</span><span>${k.kod}</span></span></article>`).join('')}</div>
      <p class="kecil-nota" style="padding-top:14px">Mahu lebih? Teroka bidang <a class="pautan" href="#teroka.agama">Agama &amp; Kerohanian</a> di Ruang Ilmu.</p></section>
    <section class="seksyen">${kepalaSeksyen('Coffee + Knowledge', 'Padanan botol dan bacaan', 'Setiap botol dipadankan dengan satu bacaan Ruang Ilmu.')}
      <ul class="senarai-baris">${PRODUK.map(p => { const a = cari(p.pasangan); return `<li><div class="baris baris-padan">${kotakBotol(p)}<div class="tajuk-baris"><a href="#p.${p.id}">${esc(p.nama)}</a><span class="meta"><span>dengan</span><a href="#a.${a.slug}" style="color:var(--merah)">${esc(a.tajuk)}</a></span><span class="kecil-nota">${esc(p.sebab)}</span></div><span class="harga meta">${rm(p.harga)}</span></div></li>`; }).join('')}</ul></section>
    <section class="seksyen">${kepalaSeksyen('Peta biji', '3 negara dalam 1 botol.', `Classic Latte dan Caramel Latte menggunakan biji kopi Ethiopia, Colombia dan Brazil. Semuanya berakhir di ${esc(SNG.lokasi)}.`)}
      <div class="peta-biji">${SNG.biji.map((b, i) => `<div><span class="meta"><span>0${i + 1}</span></span><h3>${esc(b.negara)}</h3><p>${esc(b.untuk)}</p></div>`).join('')}<div class="akhir-biji"><span class="meta"><span>Destinasi</span></span><h3>${esc(SNG.lokasi.split(',')[0])}</h3><p>${esc(SNG.lokasi.split(',').slice(1).join(',').trim())}</p></div></div></section>
    <section class="seksyen">${kepalaSeksyen('Coffee as a subject', 'Ilmu tentang kopi', 'Sejarah, sains dan kesan kopi, ditulis dengan standard editorial Ruang Ilmu.')}<div class="grid-artikel tiga">${subjek.map(a => kadArtikel(a)).join('')}</div></section>
    <section class="seksyen">${kepalaSeksyen('Kata pelanggan', 'Dibancuh dengan teliti.', '')}<div class="grid-ulasan">${SNG.ulasan.map(u => `<blockquote class="ulasan"><p>“${esc(u.q)}”</p><cite>${esc(u.siapa)}</cite></blockquote>`).join('')}</div></section>
    <section class="seksyen">${kepalaSeksyen('Komuniti', 'Kongsi saat minum kopi anda dan tag kami.', `${esc(SNG.ig)} ${esc(SNG.hashtag)}`)}
      <div class="grid-komuniti"><figure class="foto-sng"><img src="${MEDIA}kopi-buku.webp" alt="Botol Classic Latte dan Strawberry Matcha di atas meja dalam kapal terbang, di sebelah sebuah buku" loading="lazy" width="750" height="1000"></figure><figure class="foto-sng"><img src="${MEDIA}komuniti.webp" alt="Empat tangan memegang botol Rich Mocha dan Caramel Latte Sip 'n Go bersama" loading="lazy" width="1050" height="1400"></figure>
      <div class="blok-teks" style="align-content:start"><h3>Lawati kami</h3><p><b>Lokasi:</b> ${esc(SNG.lokasi)}</p><p><a class="pautan" href="${SNG.peta}" target="_blank" rel="noopener">Buka di Google Maps →</a></p><p><b>Order:</b> tambah botol ke troli, kemudian checkout di WhatsApp.</p><p><a class="pautan" href="${SNG.instagram}" target="_blank" rel="noopener">Ikut ${esc(SNG.ig)} di Instagram →</a></p></div></div></section>
    <section class="seksyen">${kepalaSeksyen('Coffee Break Club', 'Kelab untuk peminum kopi yang suka membaca', 'Botol bulanan, kandungan khas dan acara bersama penulis. Harga sedang diuji.', `<a class="btn garis" href="#ahli">Sertai senarai menunggu</a>`)}</section>
  </div>`;
};
const kiraTroli = () => Object.values(S.troli).reduce((t, n) => t + n, 0);

V.p = id => {
  const p = PROD[id]; if (!p) return V.tiada();
  const a = p.pasangan && cari(p.pasangan);
  return `<div class="bekas"><div class="produk-halaman">
    ${kotakBotol(p, 'besar')}
    <div style="display:grid;gap:18px;min-width:0;align-content:start">
      <a class="pautan" href="#kopi" style="font-weight:600">← Sip 'n Go Coffee</a>
      <span class="eyebrow">${esc(KATEGORI_MENU.find(k => k.id === p.kategori).n)} · Profil rasa: ${PROFIL[p.profil]}</span><h1 class="h-besar" style="font-size:clamp(2.2rem,5vw,3.4rem)">${esc(p.nama)}</h1>
      <p class="lede">${esc(p.nota)}</p>
      <span style="font-family:var(--serif);font-size:1.8rem">${rm(p.harga)}</span>
      <div style="display:flex;gap:12px;flex-wrap:wrap;align-items:stretch"><div class="kuantiti"><button data-act="kuantiti-produk" data-d="-1" aria-label="Kurang">−</button><span id="kuantitiProduk">1</span><button data-act="kuantiti-produk" data-d="1" aria-label="Tambah">+</button></div><button class="btn merah" data-act="tambah-troli" data-id="${p.id}">Tambah ke troli</button></div>
      <div class="jadual-bekas"><table class="jadual"><tbody>
        <tr><th>Bahan</th><td>${p.bahan.map(esc).join('<br>')}</td></tr>
        <tr><th>Alergen</th><td>Mengandungi susu (susu segar)</td></tr>
        <tr><th>Kafein</th><td>${p.kafein ? `Ya, daripada ${p.kategori === 'matcha' ? 'matcha' : 'kopi'}` : 'Tanpa kopi'}</td></tr>
        <tr><th>Cara minum</th><td>Goncang sebelum diminum. Lebih sedap dengan ais.</td></tr>
        <tr><th>Bonus</th><td>Satu kad ilmu dalam setiap botol</td></tr>
        ${a ? `<tr><th>Bacaan padanan</th><td><a class="pautan" href="#a.${a.slug}">${esc(a.tajuk)}</a><br><span class="kecil-nota">${esc(p.sebab)}</span></td></tr>` : ''}
      </tbody></table></div>
      ${p.kafein && p.kategori === 'kopi' ? `<p class="kecil-nota">Minum petang? Baca <a class="pautan" href="#a.kafein-dan-tidur">Kafein dan tidur</a> dahulu.</p>` : ''}
    </div></div>
    <section class="seksyen">${kepalaSeksyen('Lagi dari Sip \'n Go', 'Pilihan lain', '')}<div class="grid-produk">${PRODUK.filter(x => x.id !== id).slice(0, 4).map(kadProduk).join('')}</div></section></div>`;
};

function jumlahTroli() {
  const baris = Object.entries(S.troli).filter(([id, n]) => PROD[id] && n > 0).map(([id, n]) => ({ p: PROD[id], n }));
  const sub = baris.reduce((t, b) => t + b.p.harga * b.n, 0);
  return { baris, sub };
}
const mesejOrder = (baris, nama, nota) => {
  let m = "Hai Sip 'n Go! Saya ingin membuat order:\n";
  baris.forEach((b, i) => { m += `${i + 1}. ${b.p.nama} x${b.n} = RM ${(b.p.harga * b.n).toFixed(2)}\n`; });
  m += `\nJumlah: RM ${baris.reduce((t, b) => t + b.p.harga * b.n, 0).toFixed(2)}\nNama: ${nama || '-'}`;
  if (nota) m += `\nCatatan: ${nota}`;
  return m;
};
const pautanWA = teks => `https://wa.me/${SNG.whatsapp || ''}?text=${encodeURIComponent(teks)}`;
const TROLI = { nama: '', nota: '' };
V.troli = () => {
  const { baris, sub } = jumlahTroli();
  if (!TROLI.nama && S.akaun?.nama) TROLI.nama = S.akaun.nama;
  return `<div class="bekas"><header class="halaman-kepala"><span class="eyebrow">Sip 'n Go Coffee</span><h1>Troli anda</h1></header>
  ${baris.length ? `<div class="dua-lajur" style="padding-bottom:40px"><div style="min-width:0">
    ${baris.map(b => `<div class="troli-baris">${kotakBotol(b.p)}<div style="min-width:0;display:grid;gap:4px"><a href="#p.${b.p.id}" style="font-family:var(--serif);font-size:1.15rem;font-weight:600;text-decoration:none">${esc(b.p.nama)}</a><span class="meta"><span>${rm(b.p.harga)} · ${rm(b.p.harga * b.n)}</span></span></div><div class="kuantiti"><button data-act="troli-ubah" data-id="${b.p.id}" data-d="-1" aria-label="Kurang">−</button><span>${b.n}</span><button data-act="troli-ubah" data-id="${b.p.id}" data-d="1" aria-label="Tambah">+</button></div></div>`).join('')}
    <p style="padding-top:14px;display:flex;gap:18px;flex-wrap:wrap"><a class="pautan" href="#kopi">← Pilih botol lagi</a><button class="pautan" data-act="kosong-troli">Kosongkan troli</button></p>
  </div>
  <div class="kotak" style="align-content:start">
    <h3>Checkout</h3>
    <div class="medan"><label for="pNama">Nama</label><input id="pNama" required autocomplete="name" value="${esc(TROLI.nama)}" data-troli="nama"></div>
    <div class="medan"><label for="pNota">Catatan (pilihan)</label><textarea id="pNota" rows="2" data-troli="nota" placeholder="Contoh: ambil petang ini, kurang manis">${esc(TROLI.nota)}</textarea></div>
    <div class="jumlah"><div class="akhir"><span>Jumlah</span><span>${rm(sub)}</span></div></div>
    <p class="kecil-nota">${baris.reduce((t, b) => t + b.n, 0)} botol, ${baris.reduce((t, b) => t + b.n, 0)} kad ilmu. Lokasi: ${esc(SNG.lokasi)}.</p>
    <a class="btn merah" id="waCheckout" href="${pautanWA(mesejOrder(baris, TROLI.nama, TROLI.nota))}" target="_blank" rel="noopener">Checkout di WhatsApp</a>
    <p class="kecil-nota" id="waStatus">WhatsApp dibuka dengan senarai order anda. Tekan Hantar dalam WhatsApp untuk sahkan.</p>
  </div></div>` : `<p class="kosong">Troli masih kosong. <a class="pautan" href="#kopi">Pilih botol</a></p>`}
  ${S.pesanan.length ? `<section class="seksyen">${kepalaSeksyen('Sejarah order', 'Order terdahulu', 'Order disahkan dalam WhatsApp. Senarai ini hanya rekod dalam peranti kau.')}<ul class="senarai-baris">${S.pesanan.map(o => `<li><div class="baris"><span class="no">${tarikh(o.masa).split(' ').slice(0, 2).join(' ')}</span><div class="tajuk-baris"><a href="#o.${o.id}">${o.item.map(i => `${i.n}× ${esc(PROD[i.id]?.nama || i.id)}`).join(', ')}</a><span class="meta"><span>${rm(o.jumlah)}</span></span></div><button class="btn kecil garis" data-act="pesan-semula" data-id="${o.id}">Order semula</button></div></li>`).join('')}</ul></section>` : ''}
  </div>`;
};

V.o = id => {
  const o = S.pesanan.find(x => x.id === id); if (!o) return V.tiada();
  return `<div class="bekas"><header class="halaman-kepala"><span class="eyebrow">Order · ${tarikh(o.masa)}</span><h1>Dihantar ke WhatsApp</h1><p class="lede">Sip 'n Go mengesahkan order, masa ambil dan bayaran terus dalam chat.</p></header>
  <div class="dua-lajur" style="padding-bottom:40px"><div class="kotak" style="min-width:0"><h3>Mesej order</h3><pre class="mesej-wa">${esc(o.mesej || '')}</pre>
    <div class="butang-format"><a class="btn" href="${pautanWA(o.mesej || '')}" target="_blank" rel="noopener">Buka WhatsApp semula</a><button class="btn garis" data-act="pesan-semula" data-id="${o.id}">Order semula</button><a class="btn garis" href="#rehat">Mula rehat 15 minit</a></div></div>
  <div class="kotak" style="align-content:start;min-width:0"><h3>Ringkasan</h3>${o.item.map(i => `<div class="jumlah"><div><span>${i.n}× ${esc(PROD[i.id]?.nama || i.id)}</span><span>${PROD[i.id] ? rm(PROD[i.id].harga * i.n) : ''}</span></div></div>`).join('')}<div class="jumlah"><div class="akhir"><span>Jumlah</span><span>${rm(o.jumlah)}</span></div></div><span class="meta"><span>${esc(o.nama)}</span></span></div></div></div>`;
};

V.rehat = () => {
  if (!Rehat.slug || !cari(Rehat.slug)) Rehat.slug = cadangan(1)[0]?.slug || ilmuHariIni().slug;
  const a = cari(Rehat.slug); const f = Rehat.fasa();
  const isi = [
    `<div class="enam-puluh-kotak"><span class="eyebrow">Faham dalam 60 saat</span><p>${sorot(a.ringkas60)}</p></div><div class="prosa">${a.bahagian.slice(0, 2).map(b => `<h2>${esc(b.h)}</h2>${b.p.map(p => `<p>${sorot(p)}</p>`).join('')}`).join('')}</div><p><a class="pautan" href="#a.${a.slug}">Buka artikel penuh</a> <span class="kecil-nota">(pemasa terus berjalan)</span></p>`,
    `<p class="lede">Pilih satu: dengar versi audio, atau tonton penerangan visual.</p><div class="butang-format"><button class="btn" data-act="dengar" data-slug="${a.slug}">${IKON.dengar.replace('<svg', '<svg width="16" height="16"')} Dengar artikel</button><a class="btn garis" href="#v.${a.slug}">Tonton penerangan</a></div>`,
    `<h3 style="font-size:1.5rem">${esc(a.refleksi || 'Apakah satu perkara yang kau pelajari hari ini?')}</h3><label class="sr" for="nota-rehat">Refleksi</label><textarea id="nota-rehat" rows="5" data-nota="${a.slug}" placeholder="Tulis dengan bebas. Tiada yang menilai.">${esc(S.nota[a.slug] || '')}</textarea><span class="kecil-nota" id="notaStatus"></span>`,
    `<h3 style="font-size:1.6rem">Rehat 15 minit selesai.</h3><p class="lede">Kau sudah membaca, mendengar dan berfikir. Itu sudah cukup untuk hari ini.</p><div class="butang-format"><a class="btn" href="#a.${a.slug}">Jawab kuiz</a><button class="btn garis" data-act="rehat-set">Rehat baharu</button></div>`
  ][f];
  return `<div class="bekas"><header class="halaman-kepala"><span class="eyebrow">The 15-Minute Coffee Break</span><h1>Lima, lima, lima.</h1><p class="lede">Lima minit membaca, lima minit mendengar atau menonton, lima minit refleksi. Kopi boleh menemani, tetapi tidak diwajibkan.</p></header>
  <div class="jam-rehat"><div class="fasa">${FASA.map((x, i) => `<div class="${i === f ? 'aktif' : i < f ? 'siap' : ''}"><b>${x.n}</b><small>5 minit</small></div>`).join('')}</div>
    <div class="masa" id="masaRehat" role="timer" aria-live="off">5:00</div>
    <div class="butang-format" style="justify-content:center"><button class="btn merah" id="rehatMain" data-act="rehat-togol">Mula rehat</button><button class="btn garis" data-act="rehat-langkau">Langkau fasa</button>${Rehat.terkumpul ? '<button class="btn garis" data-act="rehat-set">Set semula</button>' : ''}</div>
    <div class="medan" style="max-width:420px;width:100%;text-align:left"><label for="pilihRehat">Topik rehat ini</label><select id="pilihRehat" data-act="pilih-rehat">${semua().map(x => `<option value="${x.slug}" ${x.slug === a.slug ? 'selected' : ''}>${esc(x.tajuk)}</option>`).join('')}</select></div>
  </div>
  <section class="seksyen"><div style="max-width:var(--lajur);margin:0 auto;display:grid;gap:18px"><span class="eyebrow">${f < 3 ? `Fasa ${f + 1}: ${FASA[f].d}` : 'Selesai'}</span><h2 class="h-seksyen">${esc(a.tajuk)}</h2>${isi}</div></section>
  ${S.tetapan.sorokKopi ? '' : `<section class="seksyen"><div style="max-width:var(--lajur);margin:0 auto;display:grid;gap:14px"><span class="eyebrow">Teman rehat (pilihan)</span><div class="grid-produk">${['classic', 'matcha', 'choc'].map(i => kadProduk(PROD[i])).join('')}</div></div></section>`}</div>`;
};

V.ahli = () => `<div class="bekas"><header class="halaman-kepala"><span class="eyebrow">Keahlian</span><h1>Berfikir lebih jelas. Belajar dengan tenang.</h1><p class="lede">Ilmu asas kekal percuma. Keahlian menyokong penulis dan penyemak, serta membuka koleksi yang lebih mendalam.</p></header>
  <section style="padding-bottom:40px"><div class="grid-pakej">
    <div class="pakej"><span class="eyebrow">Explorer</span><h3>Peneroka</h3><div class="nilai">Percuma</div><ul><li>Semua artikel, audio dan video asas</li><li>Simpanan, nota dan kemajuan</li><li>Laluan ilmu dan kuiz</li><li>Surat Ilmu mingguan</li></ul><a class="btn garis" href="#profil">${S.akaun ? 'Akaun aktif' : 'Mula percuma'}</a></div>
    <div class="pakej utama"><span class="eyebrow">Knowledge Plus</span><h3>Ilmu Plus</h3><div class="nilai">RM15 <small>/ bulan · harga sedang diuji</small></div><ul><li>Semua dalam Explorer</li><li>E-buku dan koleksi premium</li><li>Audio narator manusia dan muat turun luar talian</li><li>Laluan mendalam dan sesi soal jawab bulanan</li></ul><button class="btn merah" data-act="ahli" data-pakej="Knowledge Plus">${S.ahli === 'Knowledge Plus' ? 'Dalam senarai menunggu' : 'Sertai senarai menunggu'}</button></div>
    <div class="pakej"><span class="eyebrow">Coffee Break Club</span><h3>Kelab Rehat Kopi</h3><div class="nilai">Diuji <small>/ bulan</small></div><ul><li>Semua dalam Knowledge Plus</li><li>Botol Sip 'n Go bulanan dengan set Kad Ilmu baharu</li><li>Kandungan khas tentang kopi</li><li>Promosi ahli dan acara bersama penulis</li></ul><button class="btn garis" data-act="ahli" data-pakej="Coffee Break Club">${S.ahli === 'Coffee Break Club' ? 'Dalam senarai menunggu' : 'Sertai senarai menunggu'}</button></div>
  </div><p class="kecil-nota" style="padding-top:14px">Pakej dan harga ialah hipotesis yang sedang diuji dengan pembaca. Tiada caj dikenakan semasa menyertai senarai menunggu.</p></section>
  <section class="seksyen"><div class="dua-kolum-teks">
    <div class="blok-teks"><h3>Adakah kandungan percuma akan kekal percuma?</h3><p>Ya. Artikel, audio dan video asas kekal percuma. Keahlian menambah koleksi, bukan mengunci yang sedia ada.</p></div>
    <div class="blok-teks"><h3>Perlukah aku membeli kopi?</h3><p>Tidak. Sip 'n Go ialah teman rehat yang pilihan. Kau boleh menyembunyikan semua promosi kopi dalam tetapan profil.</p></div>
    <div class="blok-teks"><h3>Ke mana wang keahlian pergi?</h3><p>Kepada penulis, penyemak dan narator yang menghasilkan kandungan, serta untuk kos pengehosan media.</p></div>
    <div class="blok-teks"><h3>Bolehkah aku berhenti pada bila-bila masa?</h3><p>Boleh. Kemajuan, nota dan simpanan kau kekal dalam akaun Explorer.</p></div>
  </div></section></div>`;

function petaIlmu() {
  const W = 800, H = 560, cx = 400, cy = 272;
  const pos = {}; const s = semua().filter(a => !a.episod);
  const nod = KATEGORI.map((k, i) => {
    const sud = -Math.PI / 2 + i * Math.PI * 2 / KATEGORI.length;
    const kx = cx + 300 * Math.cos(sud), ky = cy + 170 * Math.sin(sud);
    const ahli = s.filter(a => a.kategori === k.id);
    ahli.forEach((a, j) => { const t = j * Math.PI * 2 / Math.max(1, ahli.length) + 0.4; const r = ahli.length > 1 ? 40 : 0; pos[a.slug] = [kx + r * Math.cos(t), ky + r * Math.sin(t)]; });
    const bawah = Math.sin(sud) > 0.9; const ly = bawah ? ky + 80 : ky - 72;
    const siap = ahli.filter(a => selesai(a.slug)).length;
    return `<g><circle cx="${kx}" cy="${ky}" r="62" class="peta-kawasan${siap ? ' ada' : ''}"/><text x="${kx}" y="${ly}" text-anchor="middle" class="peta-label">${esc(k.nama)}</text><text x="${kx}" y="${ly + 15}" text-anchor="middle" class="peta-kira">${siap}/${ahli.length} selesai</text></g>`;
  }).join('');
  const garis = new Set(); let tepi = '';
  s.forEach(a => (a.berkaitan || []).forEach(b => { if (!pos[b]) return; const k = [a.slug, b].sort().join('|'); if (garis.has(k)) return; garis.add(k); const [x1, y1] = pos[a.slug], [x2, y2] = pos[b]; const kedua = selesai(a.slug) && selesai(b); tepi += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" class="peta-garis${kedua ? ' kuat' : ''}"/>`; }));
  const titik = s.map(a => { const [x, y] = pos[a.slug]; const k = selesai(a.slug) ? 'selesai' : (S.format[a.slug] || S.akses[a.slug]) ? 'dibuka' : ''; return `<a href="#a.${a.slug}"><title>${esc(a.tajuk)}</title><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="9" class="peta-nod ${k}"/></a>`; }).join('');
  return `<svg class="peta-ilmu" viewBox="0 0 ${W} ${H}" role="img" aria-label="Peta ilmu peribadi: bidang dan topik yang telah diteroka">${nod}${tepi}${titik}</svg>`;
}

V.profil = () => {
  const rek = rekodHari(); const minitHari = Math.floor(rek.saat / 60); const g = S.tetapan.matlamat;
  const p = Math.min(1, minitHari / g); const C = 2 * Math.PI * 52;
  const L = lencanaSenarai(); const siri = kiraSiri();
  const nota = Object.entries(S.nota).filter(([, n]) => n && n.trim());
  return `<div class="bekas"><header class="halaman-kepala"><span class="eyebrow">${S.akaun ? 'Akaun' : 'Tetamu · data disimpan dalam peranti ini'}</span><h1>${S.akaun ? `Salam, ${esc(S.akaun.nama)}.` : 'Peta ilmu kau'}</h1>
  ${S.akaun ? `<p class="lede">${esc(S.akaun.emel)}</p>` : `<p class="lede">Kau boleh meneroka tanpa mendaftar. Cipta akaun untuk menyelaras simpanan dan kemajuan merentas peranti.</p><div><button class="btn" data-act="masuk">Cipta akaun / log masuk</button></div>`}</header>
  <div class="statistik"><div><b>${S.xp}</b><span>XP kefahaman</span></div><div><b>${bahanSelesai().length}</b><span>bahan selesai</span></div><div><b>${Object.values(S.hari).filter(h => h.aktif).length}</b><span>hari aktif</span></div>${S.tetapan.siri ? `<div><b>${siri}</b><span>siri hari · 1 hari rehat seminggu dibenarkan</span></div>` : ''}<div><b>${S.rehat}</b><span>Coffee Break 15 minit</span></div></div>

  <section class="seksyen"><div class="ritual"><svg class="cincin" viewBox="0 0 120 120" role="img" aria-label="${minitHari} daripada ${g} minit hari ini"><circle cx="60" cy="60" r="52" fill="none" stroke="var(--garis)" stroke-width="8"/><circle cx="60" cy="60" r="52" fill="none" stroke="var(--merah)" stroke-width="8" stroke-linecap="${p > 0 ? 'round' : 'butt'}" stroke-dasharray="${(C * p).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 60 60)"/><text x="60" y="58" text-anchor="middle" font-family="Newsreader, Georgia, serif" font-size="28" fill="var(--dakwat)">${minitHari}</text><text x="60" y="78" text-anchor="middle" font-family="Public Sans, sans-serif" font-size="11" fill="var(--kelabu)">/ ${g} minit</text></svg>
    <div style="display:grid;gap:10px;min-width:0;flex:1 1 260px"><span class="eyebrow">Ritual ilmu harian</span><h2 class="h-seksyen">${p >= 1 ? 'Matlamat hari ini tercapai.' : 'Sasaran kecil, setiap hari.'}</h2><p class="kecil-nota">Masa dikira semasa membaca, mendengar atau menonton. XP pula hanya diberi untuk kefahaman: tanda selesai, kuiz dan laluan.</p>
    <div class="segmen" role="group" aria-label="Matlamat harian" style="max-width:300px">${[5, 10, 20].map(n => `<button data-act="matlamat" data-n="${n}" aria-pressed="${g === n}">${n} minit</button>`).join('')}</div></div></div></section>

  <section class="seksyen">${kepalaSeksyen('Peta ilmu peribadi', 'Bidang yang telah kau teroka', 'Setiap titik ialah satu topik. Merah: selesai. Bergaris: sudah dibuka. Garisan menunjukkan topik yang berkaitan.')}<div class="peta-bekas">${petaIlmu()}</div></section>

  <section class="seksyen">${kepalaSeksyen('Lencana', `${L.filter(x => x.ok).length} daripada ${L.length}`, 'Ganjaran untuk kefahaman dan kepelbagaian, bukan masa skrin.')}<div class="lencana-grid">${L.map(x => `<div class="lencana ${x.ok ? 'dapat' : ''}"><span class="simbol" aria-hidden="true">${x.s}</span><b>${esc(x.n)}</b><small>${esc(x.d)}</small></div>`).join('')}</div></section>

  <section class="seksyen">${kepalaSeksyen('Koleksi peribadi', 'Simpanan', S.simpan.length ? '' : 'Tekan Simpan pada mana-mana artikel atau video.')}${S.simpan.length ? `<div class="grid-artikel tiga">${S.simpan.map(cari).filter(Boolean).map(a => kadArtikel(a, false)).join('')}</div>` : ''}</section>

  ${nota.length ? `<section class="seksyen">${kepalaSeksyen('Nota', 'Nota dan refleksi kau', '')}<ul class="senarai-baris">${nota.map(([s, n]) => { const a = cari(s); return a ? `<li><div class="baris" style="grid-template-columns:1fr"><div class="tajuk-baris"><a href="#a.${s}">${esc(a.tajuk)}</a><span style="font-family:var(--serif);color:var(--kelabu)">${esc(n.slice(0, 220))}${n.length > 220 ? '…' : ''}</span></div></div></li>` : ''; }).join('')}</ul></section>` : ''}

  ${S.pesanan.length ? `<section class="seksyen">${kepalaSeksyen('Sip \'n Go', 'Pesanan kopi', '', '<a class="pautan" href="#troli">Troli</a>')}<ul class="senarai-baris">${S.pesanan.slice(0, 5).map(o => `<li><div class="baris"><span class="no">${tarikh(o.masa).split(' ').slice(0, 2).join(' ')}</span><div class="tajuk-baris"><a href="#o.${o.id}">${esc(o.id)}</a><span class="meta"><span>${rm(o.jumlah)} · dihantar ke WhatsApp</span></span></div><button class="btn kecil garis" data-act="pesan-semula" data-id="${o.id}">Order semula</button></div></li>`).join('')}</ul></section>` : ''}

  <section class="seksyen">${kepalaSeksyen('Tetapan', 'Pengalaman kau, peraturan kau', '')}<div class="tetapan-senarai">
    <div class="tetapan-baris"><div><b>Tema</b><small>Sepia untuk bacaan siang yang panjang; Malam untuk bacaan sebelum tidur.</small></div><div class="segmen" role="group" aria-label="Tema">${TEMA.map(([v, n]) => `<button data-act="tema" data-v="${v}" aria-pressed="${S.tetapan.tema === v}">${n}</button>`).join('')}</div></div>
    <div class="tetapan-baris"><div><b>Saiz teks bacaan</b></div><div class="segmen" role="group" aria-label="Saiz teks">${['S', 'M', 'L', 'XL'].map((n, i) => `<button data-act="fon" data-v="${i}" aria-pressed="${S.tetapan.fon === i}">${n}</button>`).join('')}</div></div>
    <div class="tetapan-baris"><div><b>Kekerapan peringatan</b><small>Kau yang tentukan. Tiada peringatan bertubi-tubi.</small></div><div class="segmen" role="group" aria-label="Notifikasi">${[['tiada', 'Tiada'], ['mingguan', 'Mingguan'], ['harian', 'Harian']].map(([v, n]) => `<button data-act="notifikasi" data-v="${v}" aria-pressed="${S.tetapan.notifikasi === v}">${n}</button>`).join('')}</div></div>
    <div class="tetapan-baris"><div><b>Paparkan siri hari</b><small>Matikan jika siri hari membuatkan kau berasa tertekan.</small></div><button class="suis" role="switch" aria-checked="${S.tetapan.siri}" data-act="suis" data-k="siri" aria-label="Paparkan siri hari"></button></div>
    <div class="tetapan-baris"><div><b>Peringatan rehat mata</b><small>Setiap 20 minit membaca, pandang sesuatu sejauh 6 meter selama 20 saat.</small></div><button class="suis" role="switch" aria-checked="${!!S.tetapan.rehatMata}" data-act="suis" data-k="rehatMata" aria-label="Peringatan rehat mata"></button></div>
    <div class="tetapan-baris"><div><b>Sambung dari tempat terakhir</b><small>Bila app dibuka semula, terus ke halaman terakhir yang kau baca.</small></div><button class="suis" role="switch" aria-checked="${!!S.tetapan.sambungAuto}" data-act="suis" data-k="sambungAuto" aria-label="Sambung dari tempat terakhir"></button></div>
    <div class="tetapan-baris"><div><b>Sembunyikan promosi kopi</b><small>Buang jalur Sip 'n Go dan cadangan kopi daripada halaman bacaan.</small></div><button class="suis" role="switch" aria-checked="${S.tetapan.sorokKopi}" data-act="suis" data-k="sorokKopi" aria-label="Sembunyikan promosi kopi"></button></div>
    <div class="tetapan-baris"><div><b>Pasang sebagai app</b><small>Buka Ruang Ilmu dari skrin utama telefon atau komputer.</small></div><button class="btn kecil garis" data-act="pasang">Pasang app</button></div>
    <div class="tetapan-baris"><div><b>Padam data dalam peranti ini</b><small>Kemajuan, nota, troli dan pesanan akan dipadam.</small></div><button class="btn kecil garis" data-act="padam-data">Padam data</button></div>
    ${S.akaun ? `<div class="tetapan-baris"><div><b>Log keluar</b></div><button class="btn kecil garis" data-act="keluar">Log keluar</button></div>` : ''}
  </div></section></div>`;
};

V.tentang = () => `<div class="bekas"><header class="halaman-kepala"><span class="eyebrow">Tentang Ruang Ilmu</span><h1>Orang datang kerana kandungan, kembali kerana pengalaman, dan membeli kerana kepercayaan.</h1><p class="lede">Ruang Ilmu ialah platform untuk membaca, melihat, mendengar dan meneroka ilmu dalam pengalaman yang santai, menarik, mudah diakses dan boleh dipercayai. Sip 'n Go Coffee ialah teman rehatnya.</p></header>
  <section class="seksyen"><div class="dua-kolum-teks">
    <div class="blok-teks"><h3>Misi</h3><ul><li>Menjadikan ilmu lebih mudah difahami oleh orang awam.</li><li>Membolehkan pengguna belajar mengikut masa, minat dan gaya mereka.</li><li>Menghubungkan ilmu daripada pelbagai bidang.</li><li>Membina tabiat pembelajaran sepanjang hayat.</li><li>Menyokong pencipta kandungan dan perniagaan kopi dalam ekosistem yang sama.</li></ul></div>
    <div class="blok-teks"><h3>Prinsip produk</h3><ul><li>Ilmu dahulu: kandungan berkualiti ialah sebab utama pengguna datang.</li><li>Pelbagai format: satu topik dalam teks, visual dan audio.</li><li>Penerokaan yang berhubung melalui laluan dan cadangan yang relevan.</li><li>Gamifikasi sihat: tiada hukuman apabila berehat.</li><li>Perniagaan yang jelas: kandungan percuma, produk digital dan kopi dibezakan.</li></ul></div>
  </div></section>
  <section class="seksyen" id="taktik">${kepalaSeksyen('Mengapa kami tidak mengejar pageview', 'Sembilan taktik manipulasi media, dan benteng kami', 'Dalam Trust Me, I\'m Lying, Ryan Holiday mendedahkan bagaimana penerbit yang dibayar mengikut tontonan mudah dimanipulasi. Ruang Ilmu dibina supaya setiap taktik itu tidak berkesan di sini.', '<a class="pautan" href="#a.taktik-manipulasi-media">Baca ringkasan buku</a>')}
  <div class="jadual-bekas"><table class="jadual taktik"><thead><tr><th>Taktik</th><th>Bahaya</th><th>Benteng Ruang Ilmu</th></tr></thead><tbody>${TAKTIK.map(t => `<tr><td><b>#${t.n}</b> ${esc(t.taktik)}</td><td>${esc(t.bahaya)}</td><td>${esc(t.benteng)}</td></tr>`).join('')}${BENTENG_LAIN.map(t => `<tr><td><b>${esc(t.n)}</b></td><td>Dibincangkan dalam bab yang sama.</td><td>${esc(t.benteng)}</td></tr>`).join('')}</tbody></table></div>
  <p style="padding-top:16px"><a class="btn garis" href="#l.celik-media">Ikut laluan Celik media</a></p></section>
  <section class="seksyen" id="standard">${kepalaSeksyen('Standard editorial', 'Bagaimana setiap bahan dihasilkan', '')}
  <div class="jadual-bekas"><table class="jadual"><thead><tr><th>Langkah</th><th>Aktiviti</th><th>Kawalan kualiti</th></tr></thead><tbody>${LANGKAH.map((l, i) => `<tr><td>${i + 1}. ${l[0]}</td><td>${l[1]}</td><td>${l[2]}</td></tr>`).join('')}</tbody></table></div>
  <div class="dua-kolum-teks" style="padding-top:28px"><div class="blok-teks"><h3>Kami berjanji</h3><ul><li>Membezakan fakta, tafsiran dan pendapat.</li><li>Menyediakan sumber yang boleh diperiksa dan tarikh kemas kini.</li><li>Menjelaskan hak penggunaan teks, imej, audio dan video.</li><li>Membetulkan kesilapan secara terbuka.</li></ul></div>
  <div class="blok-teks"><h3>Untuk topik sensitif</h3><ul><li>Kandungan agama membezakan teks sumber, terjemahan, huraian dan pendapat, dan disemak oleh penyemak yang berkelayakan.</li><li>Kandungan psikologi dan kesihatan mengelak diagnosis dan dakwaan sebab-akibat tanpa bukti mencukupi.</li><li>AI boleh membantu penyelidikan awal dan penyuntingan, tetapi tidak menggantikan semakan manusia.</li></ul></div></div>
  <p style="padding-top:20px"><button class="btn garis" data-act="lapor">Laporkan kesilapan</button> <a class="btn garis" href="#studio">Lihat Studio editorial</a></p></section>
  <section class="seksyen">${kepalaSeksyen('Pelan', 'Pelan pelaksanaan 12 bulan', 'Jadual ialah sasaran perancangan, bukan jaminan tempoh.')}
  <div class="jadual-bekas"><table class="jadual"><thead><tr><th>Tempoh</th><th>Fokus</th><th>Hasil yang dikehendaki</th></tr></thead><tbody>
    <tr><td>Bulan 1</td><td>Temu bual 15–25 pengguna, prototaip, 10–15 kandungan, uji minat kopi</td><td>Bukti masalah dan konsep mempunyai tarikan</td></tr>
    <tr><td>Bulan 2–3</td><td>MVP website, CMS, kandungan teks/audio/video, simpanan, kedai kopi, analitik</td><td>Versi beta yang boleh diuji</td></tr>
    <tr><td>Bulan 4–6</td><td>Laluan ilmu, kuiz, cadangan, ujian keahlian dan kempen kopi</td><td>Bukti pengguna kembali dan permintaan berbayar</td></tr>
    <tr><td>Bulan 7–9</td><td>Penyumbang terpilih, koleksi premium, acara, SEO dan kerjasama</td><td>Kandungan berkembang dengan proses terkawal</td></tr>
    <tr><td>Bulan 10–12</td><td>Nilai aplikasi native, luar talian, audio dan langganan</td><td>Keputusan pengembangan berdasarkan data</td></tr>
  </tbody></table></div></section>
  <section class="seksyen">${kepalaSeksyen('Komuniti', 'Peranan penyumbang', 'Kami bermula dengan pasukan editorial. Penyertaan dibuka secara berperingkat selepas proses stabil.')}
  <div class="dua-kolum-teks"><div class="blok-teks"><h3>Kurator, penyumbang, penyemak</h3><p>Kurator memilih topik dan menyusun koleksi. Penyumbang menghasilkan artikel, audio atau video. Penyemak memastikan ketepatan, konteks, bahasa dan kesesuaian.</p></div><div class="blok-teks"><h3>Ingin menyumbang?</h3><p>Hantar cadangan topik atau minat menjadi penyumbang. Kami akan menghubungi apabila penyertaan dibuka.</p><div><button class="btn kecil garis" data-act="cadang-topik">Cadangkan topik</button></div></div></div></section>
  <p class="kecil-nota" style="padding-bottom:32px">"Ruang Ilmu" ialah nama kerja. Identiti dan nama akhir akan diuji sebelum pelancaran.</p></div>`;
const LANGKAH = [
  ['Pemilihan topik', 'Pilih soalan pengguna dan jurang pengetahuan', 'Relevan dan jelas skopnya'],
  ['Penyelidikan', 'Kumpul sumber primer dan sekunder', 'Catat sumber dan tarikh akses'],
  ['Penulisan', 'Bina manuskrip utama', 'Hujah dan struktur jelas'],
  ['Semakan', 'Semak fakta, bahasa, konteks dan dakwaan', 'Penyemak yang sesuai dengan bidang'],
  ['Adaptasi', 'Sediakan artikel, audio, video dan visual', 'Format sesuai dengan medium'],
  ['Penerbitan', 'Tambah metadata dan pautan berkaitan', 'Semak paparan dan hak media'],
  ['Penilaian', 'Ukur penggunaan dan maklum balas', 'Baiki kandungan berdasarkan bukti']
];

function semakMetadata(d) {
  const src = (d.sumber || []).map(bacaSumber); const dk = (d.dakwaan || []).map(bacaDakwaan);
  const tajukIsu = semakTajuk(d.tajuk, d.ringkas60);
  return [
    ['Tajuk dan ringkasan', !!(d.tajuk && d.dek && d.ringkas60)],
    [tajukIsu.length ? `Semakan tajuk: ${tajukIsu.join('; ')}` : 'Tajuk lulus semakan umpan klik', !tajukIsu.length],
    ['Kategori, tag dan tahap', !!(d.kategori && d.tag?.length && d.tahap)],
    ['Isi sekurang-kurangnya 80 perkataan', kiraPerkataan(d.isi || '') >= 80],
    ['Sekurang-kurangnya satu sumber primer atau rasmi', src.some(r => r.j === 'primer' || r.j === 'rasmi')],
    ['Setiap sumber berlabel jenis', src.length > 0 && src.every(r => JENIS_SUMBER[r.j])],
    ['Dakwaan utama berlabel, fakta dan pengiraan bersumber', dk.length > 0 && dk.every(x => JENIS_DAKWAAN[x.j] && (!PERLU_SUMBER.includes(x.j) || (x.s.length && x.s.every(n => n < src.length))))],
    ['Pendedahan kepentingan diisi', !!(d.kepentingan && d.kepentingan.trim())],
    ['Penulis dan penyemak dinamakan', !!(d.penulis && d.penyemak)]
  ];
}
const LABEL_STATUS = { baru: 'Baru', disemak: 'Disemak', dibetulkan: 'Dibetulkan', ditolak: 'Ditolak' };
V.studio = () => {
  const isu = sahkanKandungan();
  const bahan = semua();
  const jum = k => bahan.reduce((t, a) => t + ukuran(a.slug)[k], 0);
  const kuizSemua = S.peristiwa.filter(e => e.j === 'kuiz');
  const hariAktif = Object.values(S.hari).filter(h => h.aktif).length;
  return `<div class="bekas"><header class="halaman-kepala"><span class="eyebrow">Studio editorial · prototaip CMS</span><h1>Daripada soalan pembaca kepada bahan yang disemak</h1><p class="lede">Setiap bahan melalui tujuh langkah. Butang terbit hanya aktif apabila metadata, sumber dan dakwaan lulus semakan. Draf disimpan dalam peranti ini.</p><div class="butang-format"><button class="btn" data-act="draf-baru">Draf baharu</button><a class="btn garis" href="#tentang" data-act="ke-tentang-taktik">Mengapa begini?</a></div></header>

  <section class="seksyen">${kepalaSeksyen('Semakan integriti data', isu.length ? `${isu.length} isu perlu dibetulkan` : 'Semua bahan lulus semakan', 'Dijalankan setiap kali Studio dibuka: jenis sumber, dakwaan fakta tanpa sumber, rujukan yang tiada, tajuk umpan klik dan pautan yang putus.')}
    ${isu.length ? `<ul class="senarai-isu">${isu.map(([t, m]) => `<li><b>${esc(t)}</b> · ${esc(m)}</li>`).join('')}</ul>` : `<p class="lulus">✓ ${bahan.length} bahan, ${bahan.reduce((t, a) => t + (a.dakwaan || []).length, 0)} dakwaan, ${bahan.reduce((t, a) => t + a.rujukan.length, 0)} sumber, ${LALUAN.length} laluan dan ${PRODUK.length} produk disemak.</p>`}</section>

  ${(() => { const h = EP.flatMap(e => e.soalan.flatMap((q, n) => q.blok.filter(b => (b.j === 'hadis' || b.j === 'petikan') && !b.ruj).map(b => ({ e, n, b })))); return `<section class="seksyen">${kepalaSeksyen('Rujukan untuk disemak', h.length ? `${h.length} ${h.every(x => x.b.j === 'hadis') ? 'hadis' : 'hadis/petikan'} tanpa rujukan` : 'Semua hadis bersumber', 'Hadis dalam skrip asal yang belum dinyatakan rujukannya. Dipaparkan kepada pembaca sebagai "Rujukan belum dinyatakan". Tiada rujukan direka.')}${h.length ? `<ul class="senarai-baris">${h.map(({ e, n, b }) => `<li><div class="baris" style="grid-template-columns:1fr"><div class="tajuk-baris"><a href="#e.${e.slug}">${esc(e.tajuk)} · Soalan ${n + 1}</a><span class="kecil-nota" lang="ar" dir="rtl" style="font-family:Amiri,serif;font-size:1.05rem;text-align:right">${esc(b.ar)}</span><span class="kecil-nota">${esc(b.maksud || '')}</span></div></div></li>`).join('')}</ul>` : ''}</section>`; })()}

  <section class="seksyen">${kepalaSeksyen('Ukuran yang kami pilih', 'Kefahaman, bukan pageview', 'Data daripada peranti ini sahaja. Kami sengaja tidak menjadikan jumlah tontonan sebagai ukuran utama, kerana penerbit yang mengejar tontonan akan mengejar sensasi.')}
    <div class="statistik"><div><b>${jum('buka') ? Math.round(jum('selesai') / jum('buka') * 100) + '%' : '–'}</b><span>kadar lengkap (selesai ÷ dibuka)</span></div><div><b>${kuizSemua.length ? Math.round(kuizSemua.filter(e => e.betul).length / kuizSemua.length * 100) + '%' : '–'}</b><span>jawapan kuiz tepat</span></div><div><b>${hariAktif}</b><span>hari pembaca kembali aktif</span></div><div><b>${Object.values(S.format).filter(f => Object.keys(f).length > 1).length}</b><span>bahan dinikmati dalam lebih satu format</span></div><div><b>${jum('simpan')}</b><span>disimpan untuk dibaca semula</span></div></div>
    <div class="jadual-bekas" style="margin-top:20px"><table class="jadual ukuran"><thead><tr><th>Bahan</th><th>Dibuka</th><th>Dibaca ≥80%</th><th>Selesai</th><th>Kuiz tepat</th><th>Disimpan</th><th>Dikongsi</th></tr></thead><tbody>${bahan.map(a => { const u = ukuran(a.slug); return `<tr><td><a class="pautan" href="#a.${a.slug}" style="font-weight:400">${esc(a.tajuk)}</a></td><td>${u.buka}</td><td>${u.baca80}</td><td>${u.selesai}</td><td>${u.kuizTepat == null ? '–' : u.kuizTepat + '%'}</td><td>${u.simpan}</td><td>${u.kongsi}</td></tr>`; }).join('')}</tbody></table></div></section>

  <section class="seksyen">${kepalaSeksyen('Dalam proses', `${S.draf.length} draf`, S.draf.length ? '' : 'Belum ada draf. Mulakan dengan satu soalan yang sering ditanya pembaca.')}
  ${S.draf.map(d => { const sm = semakMetadata(d); const lengkap = sm.every(x => x[1]); return `<div class="studio-baris"><div class="atas"><b style="font-family:var(--serif);font-size:1.25rem">${esc(d.tajuk || 'Tanpa tajuk')}</b><span class="meta"><span>${esc(KAT[d.kategori]?.nama || '—')}</span><span>Langkah ${Math.min(d.langkah + 1, 7)}/7: ${LANGKAH[Math.min(d.langkah, 6)][0]}</span>${d.langkah >= 6 ? '<span style="color:var(--baik)">Diterbitkan</span>' : ''}</span></div>
    <div class="aliran" aria-hidden="true">${LANGKAH.map((l, i) => `<span class="${i <= d.langkah ? 'siap' : ''}"></span>`).join('')}</div>
    <ul class="semak-senarai">${sm.map(([n, ok]) => `<li class="${ok ? 'ok' : ''}">${esc(n)}</li>`).join('')}</ul>
    <div class="butang-format"><button class="btn kecil garis" data-act="draf-sunting" data-id="${d.id}">Sunting</button>${d.langkah < 5 ? `<button class="btn kecil" data-act="draf-maju" data-id="${d.id}">Maju ke ${LANGKAH[d.langkah + 1][0]}</button>` : d.langkah === 5 ? `<button class="btn kecil merah" data-act="draf-maju" data-id="${d.id}" ${lengkap ? '' : 'disabled'}>Terbitkan</button>${lengkap ? '' : '<span class="kecil-nota">Lengkapkan semakan untuk terbit.</span>'}` : `<a class="btn kecil" href="#a.d-${d.id}">Lihat bahan</a>`}<button class="btn kecil garis" data-act="draf-padam" data-id="${d.id}">Padam</button></div></div>`; }).join('')}</section>

  <section class="seksyen">${kepalaSeksyen('Laporan pembaca', S.laporan.length ? `${S.laporan.filter(l => l.status === 'baru' || !l.status).length} baru` : 'Tiada laporan', 'Setiap laporan disemak manusia. Pembetulan diterbitkan secara terbuka dan dihantar kepada pembaca yang pernah membuka bahan itu.')}
  ${S.laporan.length ? `<ul class="senarai-baris">${S.laporan.map(l => { const st = l.status || 'baru'; return `<li><div class="baris" style="grid-template-columns:1fr"><div class="tajuk-baris"><span class="meta"><span class="cip status-${st}">${LABEL_STATUS[st]}</span><span>${esc(l.jenis)}</span><span>${tarikh(l.masa)}</span></span><b>${l.slug ? esc(cari(l.slug)?.tajuk || l.slug) : 'Umum'}</b><span style="color:var(--kelabu)">${esc(l.teks)}</span>
    ${st === 'baru' || st === 'disemak' ? `<div class="butang-format" style="margin-top:6px">${st === 'baru' ? `<button class="btn kecil garis" data-act="laporan-status" data-id="${l.id}" data-status="disemak">Tandakan disemak</button>` : ''}${l.slug ? `<button class="btn kecil" data-act="laporan-betulkan" data-id="${l.id}">Terbitkan pembetulan</button>` : ''}<button class="btn kecil garis" data-act="laporan-status" data-id="${l.id}" data-status="ditolak">Tolak</button></div>` : ''}</div></div></li>`; }).join('')}</ul>` : ''}</section>

  <section class="seksyen">${kepalaSeksyen('Diterbitkan', `${bahan.length} bahan`, 'Setiap bahan mempunyai sumber berlabel, dakwaan berlabel dan sejarah versi.')}
  <div class="jadual-bekas"><table class="jadual"><thead><tr><th>Tajuk</th><th>Bidang</th><th>Sumber (primer/rasmi)</th><th>Dakwaan</th><th>Pembetulan</th><th>Kemas kini</th></tr></thead><tbody>${bahan.map(a => `<tr><td><a class="pautan" href="#a.${a.slug}" style="font-weight:400">${esc(a.tajuk)}</a></td><td>${esc(KAT[a.kategori]?.nama || '')}</td><td>${a.rujukan.length} (${a.rujukan.map(bacaSumber).filter(r => r.j === 'primer' || r.j === 'rasmi').length})</td><td>${(a.dakwaan || []).length}</td><td>${pembetulanBahan(a.slug).length}</td><td>${tarikh(a.kemas)}</td></tr>`).join('')}</tbody></table></div></section></div>`;
};

function borangDraf(d) {
  return `<form class="borang-grid" data-borang="draf" data-id="${d?.id || ''}">
    <div class="medan"><label for="dTajuk">Tajuk</label><input id="dTajuk" required value="${esc(d?.tajuk)}" placeholder="Soalan atau tajuk yang jelas. Jika soalan, jawab dalam Faham dalam 60 saat."></div>
    <div class="medan"><label for="dDek">Ringkasan satu ayat</label><input id="dDek" value="${esc(d?.dek)}"></div>
    <div class="borang-grid dua"><div class="medan"><label for="dKat">Kategori</label><select id="dKat">${KATEGORI.map(k => `<option value="${k.id}" ${d?.kategori === k.id ? 'selected' : ''}>${esc(k.nama)}</option>`).join('')}</select></div><div class="medan"><label for="dTahap">Tahap</label><select id="dTahap">${['Asas', 'Pertengahan', 'Mendalam'].map(t => `<option ${d?.tahap === t ? 'selected' : ''}>${t}</option>`).join('')}</select></div></div>
    <div class="medan"><label for="dTag">Tag (pisahkan dengan koma)</label><input id="dTag" value="${esc((d?.tag || []).join(', '))}"></div>
    <div class="medan"><label for="dRingkas">Faham dalam 60 saat</label><textarea id="dRingkas" rows="3">${esc(d?.ringkas60)}</textarea></div>
    <div class="medan"><label for="dIsi">Isi (mulakan bab dengan "## ", pisahkan perenggan dengan baris kosong, ==sorotan==)</label><textarea id="dIsi" rows="8">${esc(d?.isi)}</textarea></div>
    <div class="medan"><label for="dSumber">Sumber, satu setiap baris, dimulakan dengan jenis: primer:, ulasan:, rasmi:, esei: atau pengiraan:</label><textarea id="dSumber" rows="3" placeholder="primer: Forer, B. R. (1949). The fallacy of personal validation.">${esc((d?.sumber || []).join('\n'))}</textarea></div>
    <div class="medan"><label for="dDakwaan">Dakwaan utama, satu setiap baris: jenis: teks [nombor sumber]. Jenis: fakta, pengiraan, tafsiran, dibahas, riwayat, pendapat, nasihat</label><textarea id="dDakwaan" rows="3" placeholder="fakta: Purata penilaian ketepatan ialah 4.26 daripada 5. [1]">${esc((d?.dakwaan || []).join('\n'))}</textarea></div>
    <div class="medan"><label for="dKepentingan">Pendedahan kepentingan</label><input id="dKepentingan" value="${esc(d?.kepentingan ?? 'Tiada kepentingan komersial pada bahan ini.')}"></div>
    <div class="borang-grid dua"><div class="medan"><label for="dPenulis">Penulis</label><input id="dPenulis" value="${esc(d?.penulis)}"></div><div class="medan"><label for="dPenyemak">Penyemak</label><input id="dPenyemak" value="${esc(d?.penyemak)}"></div></div>
    <button class="btn" type="submit">Simpan draf</button></form>`;
}

/* ================= Siri ================= */
const itemSemak = slug => (SEMAK[slug]?.kumpulan || []).flatMap((g, a) => g.item.map((x, b) => ({ ...x, k: `${a}-${b}` })));
const kiraSemak = slug => { const item = itemSemak(slug); return { siap: item.filter(x => S.semak[slug]?.[x.k]).length, jumlah: item.length }; };
const pautanBahan = a => a.episod ? `#e.${a.slug}` : `#a.${a.slug}`;
function kemajuanSiri(s) {
  if (s.jenis === 'senarai-semak') { const { siap, jumlah } = kiraSemak(s.slug); return { siap, jumlah, peratus: jumlah ? Math.round(siap / jumlah * 100) : 0 }; }
  if (s.jenis === 'karusel') { const siap = selesai('s-' + s.slug) ? 1 : 0; return { siap, jumlah: 1, peratus: siap * 100 }; }
  const jumlah = s.episod.length; const siap = s.episod.filter(selesai).length;
  return { siap, jumlah, peratus: jumlah ? Math.round(siap / jumlah * 100) : 0 };
}
function labelSiri(s) {
  if (s.jenis === 'akan-datang') return 'Akan datang';
  if (s.jenis === 'senarai-semak') return `Senarai semak · ${itemSemak(s.slug).length} soalan muhasabah`;
  if (s.jenis === 'karusel') return `Karusel · ${(KARUSEL[s.slug]?.slaid || []).length} slaid`;
  if (s.jenis === 'kuliah' || s.jenis === 'bacaan') return `${s.episod.length} ${unitSiri(s.slug)[0].toLowerCase()}`;
  const tarikhan = s.episod.map(x => EP.find(e => e.slug === x)?.tarikh).filter(Boolean).sort();
  const bulan = d => BULAN[new Date(d).getMonth()];
  const julat = tarikhan.length ? (bulan(tarikhan[0]) === bulan(tarikhan.at(-1)) ? `${bulan(tarikhan[0])} ${tarikhan[0].slice(0, 4)}` : `${bulan(tarikhan[0])}–${bulan(tarikhan.at(-1))} ${tarikhan.at(-1).slice(0, 4)}`) : '';
  return `${s.episod.length} episod${julat ? ' · ' + julat : ''}`;
}
const kadSiri = s => {
  if (s.jenis === 'akan-datang') return `<div class="siri-kad kosong-siri" aria-label="${esc(s.nama)}, akan datang"><div class="kulit-siri"><span class="eyebrow">Akan datang</span><h3>${esc(s.nama)}</h3></div><div class="isi-siri"><p>${esc(s.ringkas)}</p></div></div>`;
  const k = kemajuanSiri(s);
  return `<a class="siri-kad" href="#s.${s.slug}" data-jenis="${s.jenis}"><div class="kulit-siri"><span class="eyebrow">${esc(labelSiri(s))}</span><h3>${esc(s.nama)}</h3></div><div class="isi-siri"><p>${esc(s.ringkas)}</p><div class="bar" role="progressbar" aria-label="Kemajuan siri" aria-valuenow="${k.peratus}" aria-valuemin="0" aria-valuemax="100"><i style="width:${k.peratus}%"></i></div><span class="meta"><span>${k.siap}/${k.jumlah} selesai</span></span></div></a>`;
};
V.siri = () => `<div class="bekas"><header class="halaman-kepala"><span class="eyebrow">Siri ilmu</span><h1>Siri</h1><p class="lede">Himpunan bacaan, soal-jawab, kuliah dan karusel.</p></header>
  <section class="seksyen" style="border-top:0;padding-top:0"><div class="grid-siri">${SIRI.map(kadSiri).join('')}</div></section></div>`;
V.s = slug => {
  const s = Object.hasOwn(SIRI_OF, slug) && SIRI_OF[slug]; if (!s || s.jenis === 'akan-datang') return V.tiada();
  const k = kemajuanSiri(s);
  const kepala = `<header class="halaman-kepala"><a class="pautan" href="#siri">← Semua siri</a><span class="eyebrow">${esc(labelSiri(s))}</span><h1>${esc(s.nama)}</h1><p class="lede">${esc(s.ringkas)}</p>
    <div class="bar" style="max-width:420px"><i style="width:${k.peratus}%"></i></div><span class="meta"><span id="kemajuanSiri">${k.siap} daripada ${k.jumlah} ${s.jenis === 'senarai-semak' ? 'sudah direnung' : 'selesai'}</span></span>`;
  if (s.jenis === 'senarai-semak') return `<div class="bekas">${kepala}</header>${paparanSemak(s)}</div>`;
  if (s.jenis === 'karusel') return `<div class="bekas">${kepala}</header>${paparanKarusel(s)}</div>`;
  const bahan = s.episod.map(cari).filter(Boolean);
  const lepas = bahan.find(a => !selesai(a.slug));
  return `<div class="bekas">${kepala}${lepas ? `<div><a class="btn" href="${pautanBahan(lepas)}">${k.siap ? `Sambung ${unitSiri(s.slug)[0].toLowerCase()} ${bahan.indexOf(lepas) + 1}` : `Mula ${unitSiri(s.slug)[0].toLowerCase()} 1`}</a></div>` : bahan.length ? '<p><b>Siri ini lengkap.</b></p>' : ''}</header>
  <section class="seksyen">${bahan.length ? `<ul class="senarai-baris">${bahan.map((a, i) => `<li><div class="baris"><span class="no">${String(i + 1).padStart(2, '0')}</span><div class="tajuk-baris"><a href="${pautanBahan(a)}">${esc(a.tajuk)}</a><span class="meta">${a.episod ? `<span>${a.episod.soalan.length} ${unitSiri(s.slug)[1]}</span>${a.episod.julat ? `<span>${esc(a.episod.julat)}</span>` : ''}${a.episod.tarikh ? `<span>${tarikh(a.terbit)}</span>` : ''}` : `<span>${minit(a).baca} min baca</span>`}</span></div>${selesai(a.slug) ? '<span class="cip selesai">Selesai</span>' : a === lepas ? '<span class="cip merah">Seterusnya</span>' : '<span class="cip">Belum</span>'}</div></li>`).join('')}</ul>` : '<p class="kosong">Episod sedang disediakan.</p>'}</section></div>`;
};
const blokEpisod = b => {
  if (b.j === 'penanda') return `<span class="kecil-nota halaman-buku">${esc(b.t)}</span>`;
  if (b.j === 'subtajuk') return `<h3>${esc(b.t)}</h3>`;
  if (b.j === 'halaman') return `<a class="pautan kecil-nota halaman-buku" href="${esc(b.url)}" target="_blank" rel="noopener noreferrer" aria-label="${esc(b.t)} · buka imbasan asal">${esc(b.t)} ↗</a>`;
  if (b.j === 'indeks') return `<p class="huraian entri-indeks${b.anak ? ' entri-indeks-anak' : ''}">${esc(b.t)}</p>`;
  if (b.j === 'teks') return `<p class="huraian">${esc(b.t)}</p>`;
  const label = b.j === 'hadis' ? '<span class="eyebrow">Hadis</span>' : b.j === 'petikan' ? '<span class="eyebrow">Petikan kitab</span>' : '';
  const ruj = b.ruj ? `<span class="ruj">${esc(b.ruj)}</span>` : `<span class="cip tiada-ruj">Rujukan belum dinyatakan</span>`;
  return `<figure class="ayat ${b.j}">${label}${b.ar ? `<p class="ar" lang="ar" dir="rtl">${esc(b.ar)}</p>` : ''}<figcaption>${b.maksud ? `<p class="maksud">Maksudnya: “${esc(b.maksud)}”</p>` : ''}${ruj}</figcaption></figure>`;
};
const minitRakaman = n => { const j = Math.floor(n / 3600), m = Math.floor(n % 3600 / 60), d = n % 60; return `${j ? `${j}:${String(m).padStart(2, '0')}` : m}:${String(d).padStart(2, '0')}`; };
/* Pautan minit ke rakaman; hanya URL https diterima. */
const pautanMinit = (luar, n) => { try { const u = new URL(luar.url); if (u.protocol !== 'https:') return '#'; u.searchParams.set('t', `${Math.max(0, Math.floor(n))}s`); return u.href; } catch (e) { return '#'; } };
const kreditLuar = l => `<aside class="kredit-luar" aria-label="Sumber luar"><span class="cip luar">Sumber luar</span><p>Sesi <b>${esc(l.sesi)}</b> · penceramah <b>${esc(l.penceramah)}</b> · saluran YouTube <b>${esc(l.saluran)}</b></p><p class="kecil-nota">${esc(l.nota)}</p><a class="pautan" href="${esc(pautanMinit(l, 0).replace(/[?&]t=0s$/, ''))}" target="_blank" rel="noopener noreferrer">Tonton rakaman asal di YouTube ↗</a></aside>`;
function tambahanLuar(e) {
  if (!e.luar) return '';
  return `${e.disemak ? '' : `<section class="kotak dakwaan-luar" aria-label="Dakwaan dalam rakaman yang belum disemak"><span class="eyebrow">Dakwaan dalam rakaman yang belum disemak</span><p class="kecil-nota">Dakwaan ini disebut dalam rakaman tanpa sumber. Ruang Ilmu belum menyemaknya. Jangan kongsi sebagai fakta.</p>
    <ol class="dakwaan">${(e.dakwaan || []).map(d => `<li><span class="cip dakwaan-${esc(d.j)}">${JENIS_DAKWAAN[d.j] || 'Belum dilabel'}</span> <b>${d.oleh === 'moderator' ? 'Moderator' : 'Penceramah'}:</b> ${esc(d.t)} <a class="pautan kecil-nota" href="${esc(pautanMinit(e.luar, d.mula))}" target="_blank" rel="noopener noreferrer">minit ${minitRakaman(d.mula)} ↗</a></li>`).join('')}</ol></section>`}
  ${(e.bacaan || []).length ? `<section class="kotak" aria-label="Bacaan yang disyorkan penceramah"><span class="eyebrow">Bacaan yang disyorkan penceramah</span><ul class="bacaan-luar">${e.bacaan.map(b => `<li>${esc(b)}</li>`).join('')}</ul></section>` : ''}`;
}
function paparanBlokBacaan(blok, istilah, bab, tajukNota = 'Nota kaki istilah ekonomi') {
  if (!istilah) return blok.map(blokEpisod).join('');
  const pola = Object.keys(istilah).sort((a, b) => b.length - a.length)
    .map(t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
  const padanan = new RegExp(`\\b(${pola})\\b`, 'gi');
  const istilahNota = new Map();
  const isi = blok.map(b => {
    if (b.j !== 'teks') return blokEpisod(b);
    let selepas = 0;
    let teks = '';
    for (const jumpa of b.t.matchAll(padanan)) {
      const nama = jumpa[0].toLowerCase();
      if (istilahNota.has(nama)) continue;
      const no = istilahNota.size + 1;
      istilahNota.set(nama, no);
      const id = `nota-istilah-${bab}-${no}`;
      teks += esc(b.t.slice(selepas, jumpa.index));
      teks += `<mark class="istilah-ekonomi">${esc(jumpa[0])}</mark><sup><button class="pautan" type="button" data-act="nota-istilah" data-sasaran="${id}" id="rujuk-${id}" aria-label="Nota kaki ${no}: ${esc(jumpa[0])}">${no}</button></sup>`;
      selepas = jumpa.index + jumpa[0].length;
    }
    return `<p class="huraian">${teks}${esc(b.t.slice(selepas))}</p>`;
  }).join('');
  if (!istilahNota.size) return isi;
  const nota = [...istilahNota].map(([nama, no]) => {
    const id = `nota-istilah-${bab}-${no}`;
    return `<li id="${id}" tabindex="-1"><b>${esc(nama)}</b> — ${esc(istilah[nama])} <button class="pautan" type="button" data-act="nota-istilah" data-sasaran="rujuk-${id}" aria-label="Kembali ke istilah ${esc(nama)}">↩</button></li>`;
  }).join('');
  return `${isi}<aside class="nota-istilah" aria-label="${esc(tajukNota)}"><h3>${esc(tajukNota)}</h3><ol>${nota}</ol></aside>`;
}
function paparanEpisod(a) {
  const e = a.episod; const s = SIRI_OF[e.siri]; const m = minit(a); const [unit, bhg] = unitSiri(e.siri); const unitKecil = unit.toLowerCase();
  const senarai = s.episod; const i = senarai.indexOf(a.slug);
  const sebelum = i > 0 && cari(senarai[i - 1]), lepas = i < senarai.length - 1 && cari(senarai[i + 1]);
  return `<div class="bekas"><article class="artikel episod-qa">
  <div class="badan-utama">
    <header class="artikel-kepala">
      <div class="meta"><a href="#s.${s.slug}" style="color:var(--merah);text-decoration:none">${esc(s.nama)}</a><span>${unit} ${e.no} daripada ${senarai.length}</span></div>
      <h1>${esc(a.tajuk)}</h1>
      <div class="meta">${e.julat ? `<span>${esc(e.julat)}</span>` : ''}<span>${e.soalan.length} ${bhg}</span><span>${m.baca} min baca</span>${e.tarikh ? `<span>${tarikh(e.tarikh)}</span>` : ''}</div>
      ${e.luar ? kreditLuar(e.luar) : ''}
    </header>
    <div class="bar-tindakan" style="position:relative">
      <button class="btn-tindak" data-act="dengar" data-slug="${a.slug}" aria-pressed="${Pemain.slug === a.slug && Pemain.main}">${IKON.dengar} Dengar ${m.dengar} min</button>
      <span class="ruang"></span>
      <button class="btn-tindak" data-act="simpan" data-slug="${a.slug}" aria-pressed="${disimpan(a.slug)}">${disimpan(a.slug) ? IKON.simpanPenuh : IKON.simpan} ${disimpan(a.slug) ? 'Disimpan' : 'Simpan'}</button>
      <button class="btn-tindak" data-act="kongsi" aria-label="Salin pautan">${IKON.kongsi}</button>
      <button class="btn-tindak" data-act="tetapan-baca" aria-label="Tetapan bacaan" aria-expanded="false">${IKON.aa}</button>
    </div>
    ${e.isiBuku ? `<p class="kecil-nota">${esc(e.notaPenyunting || 'Teks bacaan berdasarkan imbasan edisi 1989 dengan suntingan laras bahasa. Pilih nombor halaman untuk menyemak imbasan asal.')}</p><details class="kotak isi-buku"><summary>Isi kandungan buku</summary><ol>${e.soalan.map((q, n) => `<li><a href="#e.${a.slug}" data-act="bab" data-bab="${n}">${esc(q.s)}</a></li>`).join('')}</ol></details>` : ''}
    <div id="prosa" class="soal-jawab${e.isiBuku ? ' prosa-buku' : ''}">${e.soalan.map((q, n) => `<section class="soalan-ep" aria-labelledby="bab-${n}"><span class="no-soal">${esc(q.label || `Soalan ${n + 1}`)}</span><h2 id="bab-${n}" class="soal">${esc(q.s)}</h2>${e.luar && q.mula != null ? `<a class="pautan kecil-nota tonton" href="${esc(pautanMinit(e.luar, q.mula))}" target="_blank" rel="noopener noreferrer">Tonton bahagian ini (minit ${minitRakaman(q.mula)}) ↗</a>` : ''}${paparanBlokBacaan(q.blok, e.istilah, n, e.tajukNotaIstilah)}</section>`).join('')}</div>
    ${tambahanLuar(e)}
    <div class="kotak isi" style="display:flex;flex-wrap:wrap;gap:14px;justify-content:space-between;align-items:center">
      <div style="display:grid;gap:4px;min-width:0"><b style="font-family:var(--serif);font-size:1.2rem">${selesai(a.slug) ? `${unit} ini telah kau selesaikan.` : 'Sudah faham?'}</b><span class="kecil-nota">${selesai(a.slug) ? `Ditanda pada ${tarikh(S.selesai[a.slug])}.` : 'Tanda selesai untuk mengemas kini kemajuan siri.'}</span></div>
      <button class="btn ${selesai(a.slug) ? 'garis' : ''}" data-act="selesai" data-slug="${a.slug}">${selesai(a.slug) ? 'Selesai' : `Tanda ${unitKecil} selesai`}</button>
    </div>
    <section class="kotak" aria-label="Nota peribadi"><span class="eyebrow">Nota peribadi</span><label class="sr" for="nota-${a.slug}">Nota peribadi</label><textarea id="nota-${a.slug}" rows="3" data-nota="${a.slug}" placeholder="Apa yang kau ambil daripada ${unitKecil} ini?">${esc(S.nota[a.slug] || '')}</textarea><span class="kecil-nota" id="notaStatus">${S.nota[a.slug] ? 'Disimpan.' : ''}</span></section>
    ${kadIntegriti(a)}
    <section style="display:grid;gap:12px;max-width:var(--lajur)" id="sumber"><span class="eyebrow">Sumber</span><ol class="rujukan">${a.rujukan.map(r => `<li><span class="cip sumber-primer">Primer</span> ${esc(r.t)}</li>`).join('')}</ol>
      <p class="kecil-nota">Terjumpa kesilapan? <button class="pautan" data-act="lapor" data-slug="${a.slug}">Laporkan kesilapan</button>.</p></section>
    <nav class="navep" aria-label="${unit} lain">${sebelum ? `<a class="pautan" href="#e.${sebelum.slug}">← ${esc(sebelum.tajuk)}</a>` : '<span></span>'}${lepas ? `<a class="pautan" href="#e.${lepas.slug}">${esc(lepas.tajuk)} →</a>` : `<a class="pautan" href="#s.${s.slug}">Kembali ke siri</a>`}</nav>
  </div>
  <aside class="sisi" aria-label="Isi ${unitKecil}"><div><span class="eyebrow">${unit === 'Episod' ? 'Soalan' : `Isi ${unitKecil}`}</span><ol class="isi-kandungan">${e.soalan.map((q, n) => `<li><a href="#e.${a.slug}" data-act="bab" data-bab="${n}">${esc(q.s.length > 70 ? q.s.slice(0, 67) + '…' : q.s)}</a></li>`).join('')}</ol></div></aside>
  </article></div>`;
}
function paparanSemak(s) {
  const d = SEMAK[s.slug]; if (!d) return '<p class="kosong">Senarai semak sedang disediakan.</p>';
  const tanda = S.semak[s.slug] || {};
  const dalil = x => x ? blokEpisod(x) : '';
  return `<section class="seksyen semak-muhasabah" style="border-top:0;padding-top:0">
    <p class="nota-privasi" role="note"><b>Untuk muhasabah diri, bukan untuk menilai orang lain.</b> Tanda kau disimpan dalam peranti ini sahaja.</p>
    <div class="pengenalan-semak">${d.pengenalan.map(p => `<p>${esc(p)}</p>`).join('')}</div>
    ${d.kumpulan.map((g, a) => `<h2 class="tajuk-kumpulan">${esc(g.tajuk)}</h2><ol class="senarai-muhasabah" start="${d.kumpulan.slice(0, a).reduce((t, x) => t + x.item.length, 0) + 1}">${g.item.map((x, b) => { const k = `${a}-${b}`; return `<li class="item-muhasabah${tanda[k] ? ' direnung' : ''}">
      <p class="soal-muhasabah">${esc(x.t)}</p>${dalil(x.dalil)}
      <div class="kaki-item"><label class="tanda-renung"><input type="checkbox" data-semak="${esc(s.slug)}" data-k="${k}"${tanda[k] ? ' checked' : ''}> Sudah kurenung</label><span class="kecil-nota">al-Maydani, hlm. ${esc(x.hlm)}</span></div></li>`; }).join('')}</ol>`).join('')}
    <div class="kotak isi" style="display:flex;flex-wrap:wrap;gap:14px;justify-content:space-between;align-items:center">
      <div style="display:grid;gap:4px;min-width:0"><b style="font-family:var(--serif);font-size:1.2rem" id="statusSemak">${kiraSemak(s.slug).siap === kiraSemak(s.slug).jumlah ? 'Muhasabah lengkap.' : 'Renung satu demi satu.'}</b><span class="kecil-nota">Muhasabah boleh diulang. Kosongkan tanda untuk mula semula.</span></div>
      <button class="btn garis" data-act="semak-kosong" data-slug="${esc(s.slug)}"${kiraSemak(s.slug).siap ? '' : ' disabled'}>Kosongkan tanda</button>
    </div>
    <figure class="ayat doa"><span class="eyebrow">Doa</span><p class="ar" lang="ar" dir="rtl">${esc(d.doa.ar)}</p><figcaption><p class="maksud">Maksudnya: “${esc(d.doa.maksud)}”</p><span class="ruj">${esc(d.doa.ruj)}</span></figcaption></figure>
    <p class="kecil-nota">Sumber: analisis pemilik atas kitab ${esc(d.kitab)}. Nombor halaman merujuk kepada fail PDF kitab. Ayat al-Quran disalin daripada mushaf; hadis daripada Sahih al-Bukhari dan Sahih Muslim.</p>
  </section>`;
}
/* Karusel: trek scroll-snap mendatar (leret sentuh asli), butang, titik dan kekunci anak panah. */
const Karusel = { indeks: {} };
function slaidKarusel(x, i, n) {
  const ar = x.ar ? `<p class="ar" lang="ar" dir="rtl">${esc(x.ar)}</p>` : '';
  return `<div class="slaid${x.kulit ? ' kulit' : ''}" role="group" aria-roledescription="slaid" aria-label="${i + 1} daripada ${n}: ${esc(x.tajuk)}" data-i="${i}">
    <span class="eyebrow">${esc(x.label)}</span>
    ${x.besar ? `<p class="besar-ar" lang="ar" dir="rtl">${esc(x.besar)}</p>` : ''}
    <h2>${esc(x.tajuk)}</h2>
    ${ar}${x.maksud ? `<p class="maksud">${esc(x.maksud)}</p>` : ''}${x.ruj ? `<span class="ruj">${esc(x.ruj)}</span>` : ''}
    ${x.nama ? `<ul class="nama-berhala">${x.nama.map(([a, l]) => `<li><span lang="ar" dir="rtl">${esc(a)}</span>${l ? `<small>${esc(l)}</small>` : ''}</li>`).join('')}</ul>` : ''}
    ${x.butir ? `<dl class="butir">${x.butir.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>` : ''}
    ${x.langkah ? `<ol class="langkah">${x.langkah.map(t => `<li>${esc(t)}</li>`).join('')}</ol>` : ''}
    ${x.alur ? `<ol class="alur" aria-label="Urutan">${x.alur.map(t => `<li>${esc(t)}</li>`).join('')}</ol>` : ''}
    ${x.nota ? `<aside class="nota-tahqiq"><b>${esc(x.nota[0])}</b> ${esc(x.nota[1])}</aside>` : ''}
    ${(x.isi || []).map(t => `<p class="isi-slaid">${esc(t)}</p>`).join('')}
    ${x.petik ? `<p class="petik">${esc(x.petik)}</p>` : ''}${x.ruj2 ? `<span class="ruj">${esc(x.ruj2)}</span>` : ''}
    <span class="no-slaid" aria-hidden="true">${String(i + 1).padStart(2, '0')} / ${n}</span>
  </div>`;
}
function paparanKarusel(s) {
  const d = KARUSEL[s.slug]; if (!d) return '<p class="kosong">Karusel sedang disediakan.</p>';
  const n = d.slaid.length; const i = Math.min(Karusel.indeks[s.slug] || 0, n - 1); const sel = 's-' + s.slug;
  return `<section class="seksyen" style="border-top:0;padding-top:0">
    <div class="karusel" role="region" aria-roledescription="karusel" aria-label="${esc(d.tajuk)}" data-karusel="${esc(s.slug)}">
      <div class="trek" tabindex="0" aria-label="Slaid. Leret atau gunakan kekunci anak panah.">${d.slaid.map((x, j) => slaidKarusel(x, j, n)).join('')}</div>
      <div class="kawalan-karusel">
        <button class="btn-tindak" data-act="karusel" data-arah="-1" aria-label="Slaid sebelum"${i === 0 ? ' disabled' : ''}>←</button>
        <div class="titik" role="group" aria-label="Pilih slaid">${d.slaid.map((x, j) => `<button data-act="karusel" data-ke="${j}" aria-label="Slaid ${j + 1}" aria-current="${j === i}"></button>`).join('')}</div>
        <button class="btn-tindak" data-act="karusel" data-arah="1" aria-label="Slaid seterusnya"${i === n - 1 ? ' disabled' : ''}>→</button>
      </div>
      <p class="kiraan-slaid" aria-live="polite" id="kiraanSlaid">Slaid ${i + 1} daripada ${n}</p>
    </div>
    <div class="kotak isi" style="display:flex;flex-wrap:wrap;gap:14px;justify-content:space-between;align-items:center;max-width:var(--lajur)">
      <div style="display:grid;gap:4px;min-width:0"><b style="font-family:var(--serif);font-size:1.2rem">${selesai(sel) ? 'Karusel ini telah kau selesaikan.' : 'Sudah sampai slaid terakhir?'}</b><span class="kecil-nota">${selesai(sel) ? `Ditanda pada ${tarikh(S.selesai[sel])}.` : 'Tanda selesai untuk mengemas kini kemajuan siri.'}</span></div>
      <button class="btn ${selesai(sel) ? 'garis' : ''}" data-act="selesai" data-slug="${esc(sel)}">${selesai(sel) ? 'Selesai' : 'Tanda selesai'}</button>
    </div>
  </section>`;
}
Karusel.ke = (slug, i, lancar = true) => {
  const k = $(`[data-karusel="${CSS.escape(slug)}"]`); if (!k) return;
  const trek = $('.trek', k); const n = trek.children.length; i = Math.max(0, Math.min(n - 1, i));
  trek.scrollTo({ left: i * trek.clientWidth, behavior: lancar && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'auto' });
  Karusel.tanda(slug, i);
};
Karusel.tanda = (slug, i) => {
  const k = $(`[data-karusel="${CSS.escape(slug)}"]`); if (!k) return;
  Karusel.indeks[slug] = i; const n = $('.trek', k).children.length; const kira = $('#kiraanSlaid');
  const teks = `Slaid ${i + 1} daripada ${n}`; if (kira.textContent !== teks) kira.textContent = teks;
  $$('.titik button', k).forEach((b, j) => b.setAttribute('aria-current', String(j === i)));
  $('[data-arah="-1"]', k).disabled = i === 0; $('[data-arah="1"]', k).disabled = i === n - 1;
};
Karusel.pasang = slug => {
  const k = $(`[data-karusel="${CSS.escape(slug)}"]`); if (!k) return;
  const trek = $('.trek', k); let bingkai = 0;
  trek.addEventListener('scroll', () => { cancelAnimationFrame(bingkai); bingkai = requestAnimationFrame(() => Karusel.tanda(slug, Math.round(trek.scrollLeft / trek.clientWidth))); }, { passive: true });
  Karusel.ke(slug, Karusel.indeks[slug] || 0, false);
};

V.tiada = () => `<div class="bekas"><header class="halaman-kepala"><span class="eyebrow">Tidak dijumpai</span><h1>Halaman ini tiada di rak kami.</h1><p class="lede">Mungkin pautannya sudah berubah. <a class="pautan" href="#teroka">Cari ilmu</a> atau kembali ke <a class="pautan" href="#utama">halaman utama</a>.</p></header></div>`;

/* ================= Kaki ================= */
function kaki() {
  $('#kaki').innerHTML = `<div class="bekas">
    <div><a class="jenama" href="#utama"><b>Ruang Ilmu<i>.</i></b></a><p class="kecil-nota" style="margin-top:10px;max-width:28ch">Ilmu yang tahan zaman, dengan Sip 'n Go Coffee sebagai teman rehat.</p></div>
    <div><h4>Format</h4><ul><li><a href="#baca">Baca</a></li><li><a href="#lihat">Lihat</a></li><li><a href="#dengar">Dengar</a></li><li><a href="#laluan">Laluan ilmu</a></li><li><a href="#teroka">Teroka & cari</a></li></ul></div>
    <div><h4>Sip 'n Go Coffee</h4><ul><li><a href="#kopi">Kedai</a></li><li><a href="#rehat">Rehat 15 minit</a></li><li><a href="#ahli">Coffee Break Club</a></li><li><a href="#troli">Troli & pesanan</a></li></ul></div>
    <div><h4>Ruang Ilmu</h4><ul><li><a href="#tentang">Tentang & standard editorial</a></li><li><a href="#ahli">Keahlian</a></li><li><a href="#studio">Studio editorial</a></li><li><button class="pautan" data-act="lapor" style="color:inherit;font-weight:400;text-decoration:none">Laporkan kesilapan</button></li><li><button class="pautan" data-act="privasi" style="color:inherit;font-weight:400;text-decoration:none">Privasi & terma</button></li></ul></div>
    <p class="nota-kaki">Prototaip ${new Date().getFullYear()}. Kemajuan, nota dan troli disimpan dalam peranti ini sahaja. Menu dan harga daripada Sip \'n Go Coffee &amp; Bakery; pakej keahlian ialah andaian yang sedang diuji. "Ruang Ilmu" ialah nama kerja.</p>
  </div>`;
}

/* ================= Router ================= */
function bacaHash() {
  const h = decodeURIComponent(location.hash.replace(/^#/, '')) || 'utama';
  const i = h.indexOf('.');
  const r = i > 0 ? { v: h.slice(0, i), p: h.slice(i + 1) } : { v: h, p: '' };
  if (r.v === 'e') { r.v = 'a'; r.nav = 'siri'; }
  return r;
}
function render() {
  const r = bacaHash();
  const lama = CURR; CURR = r;
  if (lama.v !== r.v || lama.p !== r.p) $('#notaSambung')?.remove();
  if (lama.v === 'v' && (r.v !== 'v' || r.p !== lama.p)) Video.henti();
  const fn = V[r.v] || V.tiada;
  const main = $('#kandungan');
  main.innerHTML = fn(r.p);
  document.title = tajukHalaman(r);
  $$('[data-nav]').forEach(a => { if (a.dataset.nav === NAV_ATAS[r.nav || r.v]) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  $$('[data-tab]').forEach(a => { if (a.dataset.tab === (NAV_TAB[r.nav || r.v] || '')) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  $('#kemajuanBaca').hidden = r.v !== 'a';
  document.body.classList.remove('kepala-sorok'); tatalLepas = 0;
  selepasRender(r, lama);
}
function tajukHalaman(r) {
  if (r.v === 'a' || r.v === 'v') { const a = cari(r.p); return a ? `${a.tajuk} · Ruang Ilmu` : 'Ruang Ilmu'; }
  if (r.v === 'p') return `${PROD[r.p]?.nama || 'Kopi'} · Sip 'n Go Coffee`;
  if (r.v === 's') return `${SIRI_OF[r.p]?.nama || 'Siri'} · Ruang Ilmu`;
  const n = { siri: 'Siri', baca: 'Baca', lihat: 'Lihat', dengar: 'Dengar', teroka: 'Teroka', laluan: 'Laluan Ilmu', kopi: "Sip 'n Go Coffee", troli: 'Troli', rehat: 'Coffee Break 15 Minit', ahli: 'Keahlian', profil: 'Profil', tentang: 'Tentang', studio: 'Studio' }[r.v];
  return n ? `${n} · Ruang Ilmu` : 'Ruang Ilmu';
}
function selepasRender(r, lama) {
  const samaHalaman = lama.v === r.v && lama.p === r.p;
  if (!samaHalaman) window.scrollTo(0, 0);
  if (r.v === 'surat') { const e = $('#emelHero'); const s = $('#surat-borang'); if (s) s.scrollIntoView({ block: 'center' }); if (e) e.focus({ preventScroll: true }); }
  if (r.v === 'a') pasangBacaan(r.p);
  if (tatalTertunda && tatalTertunda.hash === hashSemasa()) { const p = tatalTertunda.peratus; tatalTertunda = null; tatalKe(p); }
  if (r.v === 'v') { if (Video.slug !== r.p || !samaHalaman) Video.sedia(r.p); Video.lukis(); }
  if (r.v === 'rehat') { Rehat.lukis(); }
  if (r.v === 's' && Object.hasOwn(KARUSEL, r.p)) Karusel.pasang(r.p);
  if (Pemain.slug) Pemain.lukis();
  kemasPengepala();
}
function kemasPengepala() {
  const n = kiraTroli(); const b = $('#kiraTroli'); b.hidden = !n; b.textContent = n;
}

/* ================= Bacaan: kemajuan, isi kandungan ================= */
let pemerhati, gulungT;
function pasangBacaan(slug) {
  S.akses[slug] = Date.now(); S.lihatBetul[slug] = Date.now(); catat('buka', slug);
  const pro = $('#prosa'); if (!pro) return;
  pemerhati?.disconnect();
  const tajuk = $$('h2', pro); const pautan = $$('.isi-kandungan a');
  if ('IntersectionObserver' in window) {
    pemerhati = new IntersectionObserver(en => { en.forEach(e => { if (e.isIntersecting) { const i = tajuk.indexOf(e.target); pautan.forEach((p, j) => p.classList.toggle('aktif', j === i)); } }); }, { rootMargin: '-20% 0px -70% 0px' });
    tajuk.forEach(t => pemerhati.observe(t));
  }
}
/* Pengepala menyorok di halaman bacaan (artikel dan episod) apabila menatal ke bawah. */
let tatalLepas = 0;
const kemasKepala = () => {
  const y = scrollY, bacaan = CURR.v === 'a' && !$('.lapik') && !$('.popover');
  const kelas = document.body.classList;
  if (!bacaan || y <= 160) kelas.remove('kepala-sorok');
  else if (y > tatalLepas + 4) kelas.add('kepala-sorok');
  else if (y < tatalLepas - 4) kelas.remove('kepala-sorok');
  tatalLepas = y;
};
window.addEventListener('scroll', kemasKepala, { passive: true });
window.addEventListener('scroll', () => {
  if (CURR.v !== 'a') return;
  const pro = $('#prosa'); if (!pro) return;
  const r = pro.getBoundingClientRect(); const tinggi = r.height - innerHeight * 0.6;
  const p = Math.max(0, Math.min(100, Math.round((-r.top + innerHeight * 0.2) / Math.max(1, tinggi) * 100)));
  $('#kemajuanBaca').style.width = p + '%';
  clearTimeout(gulungT);
  gulungT = setTimeout(() => {
    const slug = CURR.p; if (!cari(slug)) return;
    if (p > (S.posisi[slug] || 0) || p < 3) S.posisi[slug] = p;
    if (p >= 80) { if (!S.format[slug]?.baca) catat('baca80', slug); (S.format[slug] ||= {}).baca = true; }
    simpan();
  }, 400);
}, { passive: true });

/* Sambung membaca: catat halaman bacaan terakhir dan kedudukan tatalnya. */
let tatalTertunda = null, terakhirT;
const hashSemasa = () => { const h = location.hash.replace(/^#/, ''); try { return decodeURIComponent(h); } catch (e) { return h; } };
const peratusTatal = () => Math.max(0, Math.min(100, Math.round(scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight) * 100)));
/* Tunggu fon selesai dimuat (paling lama 1.5 saat) supaya ketinggian halaman stabil sebelum menatal. */
const tatalKe = p => Promise.race([document.fonts?.ready, new Promise(r => setTimeout(r, 1500))]).then(() => requestAnimationFrame(() => window.scrollTo(0, Math.round((document.documentElement.scrollHeight - innerHeight) * p / 100))));
/* Dicatat hanya apabila pembaca menatal. Halaman lain menggantikan tempat terakhir hanya selepas dibaca sekurang-kurangnya 5%,
   supaya membuka halaman lain seketika (atau kembali ke indeks siri) tidak memadam kedudukan bacaan. */
function catatTerakhir(peratus) {
  const h = hashSemasa(); if (!HASH_BACAAN.test(h) || !['a', 's'].includes(CURR.v)) return;
  if (S.terakhir?.hash !== h && peratus < 5) return;
  S.terakhir = { hash: h, peratus, masa: Date.now() }; simpan();
}
window.addEventListener('scroll', () => { clearTimeout(terakhirT); terakhirT = setTimeout(() => catatTerakhir(peratusTatal()), 400); }, { passive: true });
/* Semasa app dibuka (sekali bagi setiap sesi), pergi ke halaman terakhir jika pembaca bermula di Utama. */
function lencongSambung() {
  let sudah = false;
  try { sudah = sessionStorage.getItem('ruangilmu.sambung') === '1'; sessionStorage.setItem('ruangilmu.sambung', '1'); } catch (e) { sudah = true; /* storan sesi disekat: jangan lencong setiap kali dibuka */ }
  const h = hashSemasa();
  if (sudah || !S.tetapan.sambungAuto || (h && h !== 'utama')) return null;
  const t = terakhirSah();
  if (!t || t.peratus >= 95 || Date.now() - t.masa > 14 * 864e5) return null;
  history.replaceState(null, '', '#' + t.hash);
  tatalTertunda = { hash: t.hash, peratus: t.peratus };
  return t;
}
function notaSambung() {
  const e = document.createElement('div'); e.id = 'notaSambung'; e.className = 'nota-sambung'; e.setAttribute('role', 'status');
  e.innerHTML = `<div>Disambung dari tempat terakhir.</div><a class="pautan" href="#utama">Ke Utama</a><button class="ikon-btn" data-act="sambung-tutup" aria-label="Tutup nota">${IKON.tutup}</button>`;
  document.body.appendChild(e);
  setTimeout(() => e.remove(), 8000);
}

/* Masa ritual: dikira hanya ketika halaman kelihatan dan pengguna sedang membaca, menonton atau mendengar. */
setInterval(() => {
  if (document.visibilityState !== 'visible' && !Pemain.main) return;
  const aktif = Pemain.main || (Video.main && CURR.v === 'v') || (CURR.v === 'a' && Date.now() - (window.__gerak || 0) < 60000) || (Rehat.main);
  if (!aktif) return;
  const r = rekodHari(); const sebelum = Math.floor(r.saat / 60); r.saat += 5;
  if (Math.floor(r.saat / 60) >= S.tetapan.matlamat && sebelum < S.tetapan.matlamat) { r.aktif = true; toast(`Ritual ${S.tetapan.matlamat} minit hari ini tercapai.`); }
  simpan();
}, 5000);
['scroll', 'pointermove', 'keydown', 'touchstart'].forEach(e => window.addEventListener(e, () => { window.__gerak = Date.now(); }, { passive: true }));

/* Rehat mata (peraturan 20-20-20): selepas 20 minit bacaan aktif di halaman artikel, episod atau siri,
   paparkan jalur kecil yang tidak menghalang bacaan. Dikira hanya ketika tab kelihatan dan ada aktiviti dalam 60 saat terakhir. */
const RehatMata = { saat: 0, HAD: 20 * 60, LANGKAH: 15 };
setInterval(() => {
  if (!S.tetapan.rehatMata || document.visibilityState !== 'visible') return;
  if (!['a', 's'].includes(CURR.v) || Date.now() - (window.__gerak || 0) >= 60000 || $('#rehatMata')) return;
  RehatMata.saat += RehatMata.LANGKAH;
  if (RehatMata.saat < RehatMata.HAD) return;
  RehatMata.saat = 0;
  const e = document.createElement('div'); e.id = 'rehatMata'; e.className = 'rehat-mata'; e.setAttribute('role', 'status');
  e.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6S2 12 2 12z"/><circle cx="12" cy="12" r="2.6"/></svg><div><b>Rehatkan mata 20 saat.</b> Pandang sesuatu sejauh 6 meter.</div><button class="btn kecil garis" data-act="rehat-mata-tutup">Baik</button>`;
  document.body.appendChild(e);
}, RehatMata.LANGKAH * 1000);

/* ================= Tema ================= */
/* Tema: sistem ikut peranti; pilihan lain ditetapkan pada <html data-theme>. theme-color mengikut latar tema. */
const TEMA = [['sistem', 'Sistem'], ['light', 'Terang'], ['sepia', 'Sepia'], ['dark', 'Gelap'], ['malam', 'Malam']];
const WARNA_TEMA = { light: '#FAF7F0', sepia: '#F4ECD8', dark: '#1C1B19', malam: '#14110E' };
function terapTetapan() {
  if (!TEMA.some(([v]) => v === S.tetapan.tema)) S.tetapan.tema = 'sistem';
  const t = S.tetapan.tema; if (t === 'sistem') document.documentElement.removeAttribute('data-theme'); else document.documentElement.setAttribute('data-theme', t);
  $$('meta[name="theme-color"]').forEach(m => { m.dataset.asal ||= m.content; m.content = WARNA_TEMA[t] || m.dataset.asal; });
  document.documentElement.style.setProperty('--fs-bacaan', ['1.05rem', '1.2rem', '1.35rem', '1.5rem'][S.tetapan.fon] || '1.2rem');
}

/* ================= Aksi ================= */
const A = {};
A['sambung-terakhir'] = el => {
  const t = terakhirSah(); if (!t) return;
  tatalTertunda = { hash: t.hash, peratus: t.peratus };
  if (hashSemasa() === t.hash) { tatalTertunda = null; tatalKe(t.peratus); } else location.hash = t.hash;
};
A['tapis-siri'] = el => {
  const j = el.dataset.j;
  $$('[data-act="tapis-siri"]').forEach(b => b.setAttribute('aria-pressed', String(b === el)));
  $$('#gridSiriPilihan > [data-jenis]').forEach(k => { k.hidden = !!j && k.dataset.jenis !== j; });
};
A['sambung-tutup'] = () => $('#notaSambung')?.remove();
A['tutup-modal'] = tutupModal;
A.dengar = el => { const s = el.dataset.slug; if (Pemain.slug === s) Pemain.togol(); else Pemain.mula(s); };
A['pemain-togol'] = () => Pemain.togol();
A['pemain-undur'] = () => Pemain.lompat(-1);
A['pemain-maju'] = () => Pemain.lompat(1);
A['pemain-laju'] = () => Pemain.tukarLaju();
A['pemain-tidur'] = () => Pemain.tukarTidur();
A['pemain-tutup'] = () => Pemain.tutup();
A['video-togol'] = () => { if (Video.main) Video.jeda(); else { if (Video.i === Video.x.length - 1 && Video.t >= Video.x[Video.i].saat) Video.ke(0); Video.mula(); } };
A['video-ke'] = el => { Video.ke(+el.dataset.i); if (!Video.main) Video.mula(); };
A['video-kapsyen'] = () => { Video.kapsyen = !Video.kapsyen; Video.lukis(); };
A['video-narasi'] = () => { Video.narasi = !Video.narasi; if (!Video.narasi && sokongSuara) { speechSynthesis.cancel(); Video.cakapSiap = true; } else if (Video.main) Video.bacaNarasi(); Video.lukis(); };
A.simpan = el => {
  const s = el.dataset.slug; const i = S.simpan.indexOf(s);
  if (i >= 0) S.simpan.splice(i, 1); else { S.simpan.unshift(s); catat('simpan', s); }
  simpan(); toast(i >= 0 ? 'Dibuang dari simpanan' : 'Disimpan dalam koleksi peribadi'); render();
};
A.kongsi = () => {
  const url = location.href; if (CURR.v === 'a' || CURR.v === 'v') catat('kongsi', CURR.p);
  const gagal = () => bukaModal('Salin pautan', `<div class="medan"><label for="pautanKongsi">Pautan</label><input id="pautanKongsi" readonly value="${esc(url)}"></div>`) || setTimeout(() => $('#pautanKongsi')?.select(), 30);
  try { navigator.clipboard.writeText(url).then(() => toast('Pautan disalin'), gagal); } catch (e) { gagal(); }
};
A['sambung-baca'] = () => {
  const pro = $('#prosa'); const p = S.posisi[CURR.p] || 0; if (!pro) return;
  const r = pro.getBoundingClientRect(); window.scrollTo({ top: scrollY + r.top + (r.height - innerHeight * 0.6) * p / 100 - innerHeight * 0.2, behavior: 'smooth' });
};
A['tetapan-baca'] = el => {
  const ada = $('.popover'); if (ada) { ada.remove(); el.setAttribute('aria-expanded', 'false'); return; }
  el.setAttribute('aria-expanded', 'true');
  const d = document.createElement('div'); d.className = 'popover'; d.style.right = '0'; d.style.top = '100%';
  d.innerHTML = `<b>Tetapan bacaan</b><div class="segmen" role="group" aria-label="Saiz teks">${['S', 'M', 'L', 'XL'].map((n, i) => `<button data-act="fon" data-v="${i}" aria-pressed="${S.tetapan.fon === i}">${n}</button>`).join('')}</div><div class="segmen" role="group" aria-label="Tema">${TEMA.map(([v, n]) => `<button data-act="tema" data-v="${v}" aria-pressed="${S.tetapan.tema === v}">${n}</button>`).join('')}</div>`;
  el.parentElement.appendChild(d);
};
A.fon = el => { S.tetapan.fon = +el.dataset.v; simpan(); terapTetapan(); $$('[data-act="fon"]').forEach(b => b.setAttribute('aria-pressed', b === el || +b.dataset.v === S.tetapan.fon)); };
A.tema = el => { S.tetapan.tema = el.dataset.v; simpan(); terapTetapan(); $$('[data-act="tema"]').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === S.tetapan.tema)); };
A.selesai = el => {
  const s = el.dataset.slug;
  if (S.selesai[s]) { delete S.selesai[s]; simpan(); toast('Tanda selesai dibuang'); render(); return; }
  S.selesai[s] = hariIni(); if (!s.startsWith('s-')) { (S.format[s] ||= {}).baca = true; catat('selesai', s); }
  if (!S.xpSelesai?.[s]) { (S.xpSelesai ||= {})[s] = 1; tambahXP(20, 'Bahan selesai'); } else { tandaAktif(); toast('Ditanda selesai'); }
  semakLaluan(); render();
};
A.jawab = el => {
  const s = el.dataset.slug, q = +el.dataset.q, j = +el.dataset.j; const a = cari(s);
  const pertama = !(S.xpKuiz?.[s]?.[q]);
  (S.kuiz[s] ||= {})[q] = j; catat('kuiz', s, { betul: j === a.kuiz[q].j });
  if (pertama) { ((S.xpKuiz ||= {})[s] ||= {})[q] = 1; if (j === a.kuiz[q].j) tambahXP(10, 'Jawapan tepat'); else tandaAktif(); }
  simpan();
  const y = scrollY; render(); window.scrollTo(0, y);
};
A['ulang-kuiz'] = el => { delete S.kuiz[el.dataset.slug]; simpan(); const y = scrollY; render(); window.scrollTo(0, y); };
A.lapor = el => {
  const s = el.dataset.slug || (CURR.v === 'a' ? CURR.p : '');
  bukaModal('Laporkan kesilapan', `<form class="borang-grid" data-borang="lapor" data-slug="${esc(s)}"><p class="kecil-nota">${s ? `Untuk: <b>${esc(cari(s)?.tajuk)}</b>. ` : ''}Terangkan apa yang salah dan, jika boleh, sertakan sumber pembetulan. Pasukan editorial menyemak setiap laporan.</p><div class="medan"><label for="lJenis">Jenis</label><select id="lJenis"><option>Fakta tidak tepat</option><option>Sumber tidak sesuai</option><option>Bahasa atau ejaan</option><option>Isu hak cipta</option><option>Lain-lain</option></select></div><div class="medan"><label for="lTeks">Butiran</label><textarea id="lTeks" rows="4" required></textarea></div><button class="btn" type="submit">Hantar laporan</button></form>`);
};
A['cadang-topik'] = () => bukaModal('Cadangkan topik', `<form class="borang-grid" data-borang="lapor" data-jenis="Cadangan topik"><div class="medan"><label for="lTeks">Soalan atau topik yang kau ingin tahu</label><textarea id="lTeks" rows="3" required>${esc(CARI.q)}</textarea></div><button class="btn" type="submit">Hantar cadangan</button></form>`);
A.soalan = el => { CARI.q = el.dataset.q; const m = $('#medanCari'); if (m) m.value = CARI.q; $('#hasilCari').innerHTML = hasilCari(CURR.p); };
A['tapis-kat'] = el => { location.hash = el.dataset.kat ? 'teroka.' + el.dataset.kat : 'teroka'; };
A['tapis-tahap'] = el => { CARI.tahap = el.dataset.tahap; render(); };
A['tapis-pendek'] = () => { CARI.pendek = !CARI.pendek; render(); };
A['kuantiti-produk'] = el => { const s = $('#kuantitiProduk'); s.textContent = Math.max(1, Math.min(20, +s.textContent + +el.dataset.d)); };
A['tambah-troli'] = el => { const n = +($('#kuantitiProduk')?.textContent || 1); S.troli[el.dataset.id] = (S.troli[el.dataset.id] || 0) + n; simpan(); kemasPengepala(); toast(`${n}× ${PROD[el.dataset.id].nama} ditambah ke troli`); };
A['troli-ubah'] = el => { const id = el.dataset.id; S.troli[id] = Math.max(0, (S.troli[id] || 0) + +el.dataset.d); if (!S.troli[id]) delete S.troli[id]; simpan(); render(); };
A['tambah-satu'] = el => { S.troli[el.dataset.id] = (S.troli[el.dataset.id] || 0) + 1; simpan(); kemasPengepala(); toast(`${PROD[el.dataset.id].nama} ditambah ke troli`); };
A['kosong-troli'] = () => { S.troli = {}; simpan(); kemasPengepala(); render(); };
A['kuiz-menu'] = el => { KUIZ_MENU.asas = el.dataset.v || null; $('#kuizMenu').innerHTML = kotakKuizMenu(); };
A['kuiz-rasa'] = el => { $('#kuizMenu').innerHTML = kotakKuizMenu(pilihMenu(KUIZ_MENU.asas, el.dataset.v)); KUIZ_MENU.asas = null; };
A['ke-seksyen'] = el => { $('#' + el.dataset.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
A['pesan-semula'] = el => { const o = S.pesanan.find(x => x.id === el.dataset.id); if (!o) return; o.item.forEach(i => { S.troli[i.id] = (S.troli[i.id] || 0) + i.n; }); simpan(); location.hash = 'troli'; toast('Botol order lama ditambah ke troli'); };
A['rehat-togol'] = () => Rehat.togol();
A['rehat-langkau'] = () => { Rehat.langkau(); render(); };
A['rehat-set'] = () => { Rehat.set(); render(); };
A.ahli = el => { S.ahli = el.dataset.pakej; simpan(); toast(`Kau dalam senarai menunggu ${S.ahli}. Tiada caj dikenakan.`); render(); };
A.matlamat = el => { S.tetapan.matlamat = +el.dataset.n; simpan(); render(); };
A.notifikasi = el => { S.tetapan.notifikasi = el.dataset.v; simpan(); toast('Kekerapan peringatan dikemas kini'); render(); };
A['rehat-mata-tutup'] = () => { $('#rehatMata')?.remove(); RehatMata.saat = 0; };
A.suis = el => { const k = el.dataset.k; S.tetapan[k] = !S.tetapan[k]; simpan(); render(); };
A['padam-data'] = () => bukaModal('Padam semua data?', `<p>Kemajuan, XP, nota, simpanan, troli, pesanan dan draf Studio dalam peranti ini akan dipadam. Tindakan ini tidak boleh dibatalkan.</p><div class="butang-format"><button class="btn merah" data-act="padam-sah">Ya, padam</button><button class="btn garis" data-act="tutup-modal">Batal</button></div>`);
A['padam-sah'] = () => { S = asal(); simpan(); INDEKS = null; tutupModal(); terapTetapan(); toast('Data dipadam'); render(); };
A.masuk = () => bukaModal('Akaun Ruang Ilmu', `<form class="borang-grid" data-borang="akaun"><p class="kecil-nota">Prototaip: akaun disimpan dalam peranti ini sahaja untuk menunjukkan aliran. Versi pelancaran menggunakan log masuk emel yang selamat.</p><div class="medan"><label for="aNama">Nama paparan</label><input id="aNama" required autocomplete="nickname"></div><div class="medan"><label for="aEmel">Emel</label><input id="aEmel" type="email" required autocomplete="email" value="${esc(S.surat?.emel || '')}"></div><button class="btn" type="submit">Teruskan</button></form>`);
A.keluar = () => { S.akaun = null; simpan(); toast('Kau telah log keluar. Kemajuan kekal dalam peranti ini.'); render(); };
A.privasi = () => bukaModal('Privasi & terma', `<div class="blok-teks"><p>Prototaip ini tidak menghantar data ke mana-mana pelayan. Semua kemajuan, nota dan pesanan disimpan dalam storan pelayar peranti kau.</p><p>Versi pelancaran akan mengumpul data minimum: emel untuk akaun dan surat, kemajuan pembelajaran, dan butiran pesanan untuk penghantaran. Data tidak dijual. Kau boleh meminta data dipadam bila-bila masa.</p><p>Kandungan dilindungi hak cipta Ruang Ilmu atau pemilik asal yang dinyatakan dalam sumber.</p></div>`);
A.pasang = () => {
  if (window.__pasang) { window.__pasang.prompt(); window.__pasang = null; return; }
  bukaModal('Pasang Ruang Ilmu', `<div class="blok-teks"><p><b>Android (Chrome):</b> menu ⋮ → <i>Install app</i> atau <i>Tambah ke skrin utama</i>.</p><p><b>iPhone (Safari):</b> butang Kongsi → <i>Add to Home Screen</i>.</p><p><b>Komputer (Chrome/Edge):</b> ikon pasang di hujung bar alamat.</p><p class="kecil-nota">App yang dipasang dibuka tanpa bar pelayar dan boleh membuka bahan yang pernah dibaca walaupun tanpa internet.</p></div>`);
};
A['pilih-rehat'] = () => {};
A['salin-fakta'] = el => {
  const a = cari(el.dataset.slug); const f = a.fakta[+el.dataset.i];
  const src = a.rujukan.map(bacaSumber); const utama = src.find(r => r.j === 'primer' || r.j === 'rasmi') || src[0];
  const teks = `${f}\nSumber: ${utama ? utama.t : 'Ruang Ilmu'}\nDari "${a.tajuk}", Ruang Ilmu: ${location.href.split('#')[0]}#a.${a.slug}`;
  catat('kongsi', a.slug);
  const gagal = () => { bukaModal('Salin kad fakta', `<div class="medan"><label for="teksFakta">Teks untuk dikongsi</label><textarea id="teksFakta" rows="6" readonly>${esc(teks)}</textarea></div>`); setTimeout(() => $('#teksFakta')?.select(), 30); };
  try { navigator.clipboard.writeText(teks).then(() => toast('Kad fakta disalin bersama sumbernya'), gagal); } catch (e) { gagal(); }
};
A['laporan-status'] = el => { const l = S.laporan.find(x => x.id === el.dataset.id); if (!l) return; l.status = el.dataset.status; simpan(); render(); };
A['laporan-betulkan'] = el => {
  const l = S.laporan.find(x => x.id === el.dataset.id); if (!l) return; const a = cari(l.slug);
  bukaModal('Terbitkan pembetulan', `<form class="borang-grid" data-borang="betul" data-id="${l.id}"><p class="kecil-nota">Untuk: <b>${esc(a?.tajuk || l.slug)}</b>. Laporan pembaca: "${esc(l.teks)}"</p><div class="medan"><label for="bTeks">Apa yang dibetulkan (dipaparkan di atas artikel dan kepada pembaca asal)</label><textarea id="bTeks" rows="3" required placeholder="Contoh: Tarikh terbitan kajian dibetulkan daripada 1948 kepada 1949."></textarea></div><button class="btn" type="submit">Terbitkan pembetulan</button></form>`);
};
A['nota-istilah'] = el => {
  const sasaran = document.getElementById(el.dataset.sasaran);
  if (!sasaran) return;
  sasaran.focus({ preventScroll: true });
  sasaran.scrollIntoView({ block: 'center' });
};
A.bab = el => { const h = $('#bab-' + el.dataset.bab); if (h) h.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
A['draf-baru'] = () => bukaModal('Draf baharu', borangDraf(null));
A['draf-sunting'] = el => bukaModal('Sunting draf', borangDraf(S.draf.find(d => d.id === el.dataset.id)));
A['ke-tentang-taktik'] = () => { location.hash = 'tentang'; setTimeout(() => $('#taktik')?.scrollIntoView({ behavior: 'smooth' }), 120); };
A['draf-maju'] = el => {
  const d = S.draf.find(x => x.id === el.dataset.id); if (!d) return;
  if (d.langkah === 5 && !semakMetadata(d).every(x => x[1])) { toast('Lengkapkan metadata dahulu'); return; }
  d.langkah++; if (d.langkah === 6) { d.terbit = hariIni(); d.kemas = hariIni(); INDEKS = null; toast('Diterbitkan. Bahan kini muncul di Teroka.'); }
  simpan(); render();
};
A.karusel = el => { const slug = el.closest('[data-karusel]').dataset.karusel; Karusel.ke(slug, el.dataset.ke != null ? +el.dataset.ke : (Karusel.indeks[slug] || 0) + +el.dataset.arah); };
A['semak-kosong'] = el => { const sm = el.dataset.slug; delete S.semak[sm]; delete S.selesai['s-' + sm]; simpan(); toast('Tanda dikosongkan'); render(); };
A['draf-padam'] = el => { S.draf = S.draf.filter(d => d.id !== el.dataset.id); INDEKS = null; simpan(); render(); };

document.addEventListener('click', e => {
  const wa = e.target.closest('#waCheckout');
  if (wa) {
    const { baris, sub } = jumlahTroli();
    if (!TROLI.nama.trim()) { e.preventDefault(); $('#waStatus').textContent = 'Isi nama dahulu supaya kami tahu order siapa.'; $('#pNama').focus(); return; }
    const mesej = mesejOrder(baris, TROLI.nama.trim(), TROLI.nota.trim());
    wa.href = pautanWA(mesej);
    S.pesanan.unshift({ id: 'SNG-' + Math.random().toString(36).slice(2, 6).toUpperCase(), masa: Date.now(), item: baris.map(b => ({ id: b.p.id, n: b.n })), jumlah: sub, nama: TROLI.nama.trim(), mesej });
    simpan(); $('#waStatus').innerHTML = `WhatsApp dibuka dengan senarai order anda. Tekan Hantar dalam WhatsApp untuk sahkan. <a class="pautan" href="#o.${S.pesanan[0].id}">Lihat rekod order</a>`;
    return;
  }
  if (e.target.classList?.contains('lapik')) { tutupModal(); return; }
  const t = e.target.closest('[data-act]');
  if (!$('.popover')?.contains(e.target) && !e.target.closest('[data-act="tetapan-baca"]')) $('.popover')?.remove();
  if (t && t.tagName === 'SELECT') return;
  if (t && t.tagName === 'INPUT' && t.type === 'radio') { A[t.dataset.act]?.(t, e); return; }
  if (!t) return;
  const f = A[t.dataset.act]; if (!f) return;
  e.preventDefault(); f(t, e);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { tutupModal(); $('.popover')?.remove(); return; }
  if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && !e.altKey && !e.ctrlKey && !e.metaKey && (e.target.closest?.('.karusel') || e.target === document.body) && !$('.lapik')) {
    const k = $('[data-karusel]'); if (!k) return;
    e.preventDefault(); const slug = k.dataset.karusel; Karusel.ke(slug, (Karusel.indeks[slug] || 0) + (e.key === 'ArrowRight' ? 1 : -1));
  }
});
document.addEventListener('change', e => {
  if (e.target.id === 'pilihRehat') { Rehat.slug = e.target.value; render(); return; }
  const sm = e.target.dataset?.semak;
  if (sm && Object.hasOwn(SEMAK, sm)) {
    const k = e.target.dataset.k; const t = (S.semak[sm] ||= {});
    Object.keys(t).forEach(x => { if (!itemSemak(sm).some(i => i.k === x)) delete t[x]; });
    if (e.target.checked) t[k] = hariIni(); else delete t[k];
    const { siap, jumlah } = kiraSemak(sm); const lengkap = siap === jumlah;
    if (lengkap && !S.selesai['s-' + sm]) { S.selesai['s-' + sm] = hariIni(); if (!S.xpSelesai?.['s-' + sm]) { (S.xpSelesai ||= {})['s-' + sm] = 1; tambahXP(20, 'Muhasabah lengkap'); } }
    if (!lengkap) delete S.selesai['s-' + sm];
    simpan(); tandaAktif();
    const y = scrollY; render(); window.scrollTo(0, y);
    $(`[data-semak="${CSS.escape(sm)}"][data-k="${CSS.escape(k)}"]`)?.focus({ preventScroll: true });
  }
});

let notaT;
document.addEventListener('input', e => {
  const s = e.target.dataset?.nota;
  if (s) { clearTimeout(notaT); const st = $('#notaStatus'); if (st) st.textContent = 'Menyimpan…'; notaT = setTimeout(() => { S.nota[s] = e.target.value; tandaAktif(); if (st) st.textContent = 'Disimpan.'; }, 500); return; }
  const tr = e.target.dataset?.troli;
  if (tr) { TROLI[tr] = e.target.value; const { baris } = jumlahTroli(); const w = $('#waCheckout'); if (w) w.href = pautanWA(mesejOrder(baris, TROLI.nama.trim(), TROLI.nota.trim())); return; }
  if (e.target.id === 'medanCari') { CARI.q = e.target.value; $('#hasilCari').innerHTML = hasilCari(CURR.v === 'teroka' ? CURR.p : ''); }
});

document.addEventListener('submit', e => {
  const f = e.target; const jenis = f.dataset.borang; if (!jenis) return;
  e.preventDefault();
  if (jenis === 'surat') {
    const emel = f.querySelector('input[type="email"]').value.trim();
    S.surat = { emel, tarikh: hariIni() }; simpan(); toast('Terima kasih. Surat Ilmu pertama tiba pagi Ahad.');
    $$('#surat-borang').forEach(el => { el.innerHTML = borangSurat('emelHero'); });
  }
  if (jenis === 'cari') { CARI.q = $('#medanCari').value; $('#hasilCari').innerHTML = hasilCari(CURR.p); $('#hasilCari').scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  if (jenis === 'lapor') { S.laporan.unshift({ id: Math.random().toString(36).slice(2, 8), status: 'baru', jenis: f.dataset.jenis || $('#lJenis')?.value || 'Laporan', slug: f.dataset.slug || '', teks: $('#lTeks').value.trim(), masa: Date.now() }); simpan(); tutupModal(); toast('Terima kasih. Pasukan editorial akan menyemaknya.'); }
  if (jenis === 'akaun') { S.akaun = { nama: $('#aNama').value.trim(), emel: $('#aEmel').value.trim() }; simpan(); tutupModal(); toast(`Selamat datang, ${S.akaun.nama}.`); render(); }
  if (jenis === 'betul') {
    const l = S.laporan.find(x => x.id === f.dataset.id); if (!l) return;
    (S.pembetulan[l.slug] ||= []).push({ tarikh: hariIni(), masa: Date.now(), teks: $('#bTeks').value.trim(), laporan: l.id });
    l.status = 'dibetulkan'; INDEKS = null; simpan(); tutupModal(); toast('Pembetulan diterbitkan. Pembaca asal akan dimaklumkan.'); render();
  }
  if (jenis === 'draf') {
    const id = f.dataset.id || Math.random().toString(36).slice(2, 8);
    let d = S.draf.find(x => x.id === id); if (!d) { d = { id, langkah: 0 }; S.draf.unshift(d); }
    Object.assign(d, {
      tajuk: $('#dTajuk').value.trim(), dek: $('#dDek').value.trim(), kategori: $('#dKat').value, tahap: $('#dTahap').value,
      tag: $('#dTag').value.split(',').map(x => x.trim()).filter(Boolean), ringkas60: $('#dRingkas').value.trim(), isi: $('#dIsi').value,
      sumber: $('#dSumber').value.split('\n').map(x => x.trim()).filter(Boolean), dakwaan: $('#dDakwaan').value.split('\n').map(x => x.trim()).filter(Boolean), kepentingan: $('#dKepentingan').value.trim(), penulis: $('#dPenulis').value.trim(), penyemak: $('#dPenyemak').value.trim(), kemas: hariIni()
    });
    INDEKS = null; simpan(); tutupModal(); toast('Draf disimpan'); render();
  }
});


/* ================= App boleh dipasang ================= */
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); window.__pasang = e; });
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  try { navigator.serviceWorker.register('sw.js').catch(() => {}); } catch (e) { /* bingkai tanpa service worker */ }
}

/* ================= Mula ================= */
terapTetapan();
kaki();
window.addEventListener('hashchange', render);
const disambung = lencongSambung();
render();
if (disambung) notaSambung();
})();
