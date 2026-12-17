# Ruang Ilmu · Ilmu + Coffee Break

Platform web dan app (PWA) yang dibina daripada *Blueprint Platform Ilmu + Coffee Break* (Versi 1.0, Oktober 2026), dengan gaya editorial ala [fs.blog](https://fs.blog). Bahagian kopi menggunakan jenama **Sip 'n Go Coffee**.

Satu kod, dua bentuk: website responsif di komputer, dan app boleh dipasang di telefon (tab bawah, buka dari skrin utama, berfungsi luar talian untuk bahan yang pernah dibuka).

## Apa yang ada (ikut blueprint)

| Blueprint | Dalam app |
|---|---|
| §3 Baca, Lihat, Dengar | Artikel dengan "Faham dalam 60 saat", sorotan, isi kandungan, tetapan saiz teks dan tema; video penerangan dengan bab, sari kata, transkrip dan narasi; audio dengan sambung dari tempat terakhir, kelajuan dan pemasa tidur |
| §4 Kategori & metadata | 6 bidang, 15 bahan contoh. Setiap bahan ada sumber berlabel jenis (primer, ulasan, rasmi, esei, pengiraan), dakwaan utama berlabel (fakta, tafsiran, dibahas, pendapat…) yang dipautkan ke sumbernya, penulis, penyemak, tahap, tag dan sejarah versi |
| §5 Reka bentuk pengalaman | Halaman utama: teruskan penerokaan, cadangan, bidang, koleksi kurator, satu ilmu untuk hari ini, audio, Coffee Break, baru diterbitkan. Teroka tanpa daftar |
| §6 Explore Loop | Laluan ilmu, peta ilmu peribadi, ritual harian 5/10/20 minit, XP untuk kefahaman (bukan masa skrin), 8 lencana, siri hari dengan hari rehat dan boleh dimatikan, kawalan kekerapan peringatan |
| §7 Integrasi kopi | Data dan gambar sebenar Sip 'n Go Coffee & Bakery: 6 menu botol (RM9–12), kuiz "Cari menu anda", Kad Ilmu Set #1, peta biji, ulasan, lokasi Taman Arked Dengkil; troli dengan checkout di WhatsApp; padanan botol + bacaan; Coffee as a Subject; The 15-Minute Coffee Break; pilihan sembunyikan promosi kopi |
| §8 Model pendapatan | Pakej Explorer / Knowledge Plus / Coffee Break Club dengan senarai menunggu (uji kesanggupan membayar), e-buku |
| §10 Sistem editorial | Studio: draf, aliran kerja 7 langkah, semakan integriti data, semakan tajuk umpan klik, ukuran kefahaman (bukan pageview), laporan pembaca → pembetulan terbuka yang dimaklumkan kepada pembaca asal |
| Integriti (Trust Me, I'm Lying) | 9 taktik Ryan Holiday dipetakan kepada benteng dalam app (`TAKTIK` dalam `data.js`, dipaparkan di Tentang). Kad integriti di setiap artikel menjawab: siapa sumber asal, siapa untung, adakah tajuk dijawab, apa yang berubah. Kad fakta disalin bersama sumbernya. Laluan baharu Celik media |
| Siri (ilmu pemilik) | `#siri`: **Tadabbur Surah al-Mukminun** (15 episod soal-jawab, Sep–Nov 2026) dan **Akhlak dan Adab** (4 episod) disalin hampir verbatim daripada skrip, dengan ayat dan hadis Arab (RTL), maksud dan rujukan; **Kenali Munafik** (17 soalan muhasabah daripada analisis kitab al-Maydani, tanda disimpan dalam peranti sahaja); **Kenali Kebenaran** (karusel 12 slaid, 5 Berhala Kaum Nuh); **Kuliah Pemikiran** (3 kuliah, 11 sebab kesilapan berfikir, serta Kuliah 4 *WUI 1.0: Kolonial Kapitalis, Neo Liberalisme* sebagai sumber luar berkredit, dengan pautan minit ke rakaman; dakwaan dalam rakaman disemak pemilik pada 17 Nov 2026 dan dimasukkan ke dalam isi); **Sip n Speak** (akan datang). Episod bertarikh hadapan muncul pada tarikhnya. Hadis tanpa rujukan dilabel "Rujukan belum dinyatakan" dan disenaraikan di Studio |
| Mod fokus bacaan | Palet "kertas hangat" (latar putih gading, teks hitam kecoklatan, kontras 7:1 ke atas tetapi tidak silau); tema Sistem, Terang, Sepia, Gelap dan Malam dalam tetapan Aa dan Profil; jarak baris 1.78 dan lajur ~65 aksara; pengepala menyorok semasa membaca; peringatan rehat mata (20-20-20) setiap 20 minit bacaan aktif, boleh dimatikan dalam Profil |
| Sambung membaca | App ingat halaman bacaan terakhir (artikel, episod atau siri) dan kedudukan tatalnya (`S.terakhir`). Bila app dibuka semula di Utama, ia terus ke situ sekali bagi setiap sesi, dengan nota "Disambung dari tempat terakhir · Ke Utama". Pautan terus dihormati; tiada lencongan selepas 14 hari atau jika bacaan 95% ke atas. Kad "Sambung membaca" di Utama. Boleh dimatikan dalam Profil |
| Reka bentuk perpustakaan | Fon serif klasik EB Garamond untuk logo, menu, tajuk, butang dan pil (prosa bacaan kekal Newsreader); menu aktif bergaris bawah; kad siri bergaya kulit buku. Utama gaya halaman buku: kulit buku siri terbaru dengan lencana, petikan Surah Taha ayat 114, statistik dikira daripada data, tiga tonggak Ilmu. Iman. Amal., panel ilmu hari ini, Siri pilihan dengan pil penapis, jalur "Mula dengan satu siri" |
| §11, §12 | Halaman Tentang: misi, prinsip, standard editorial, peranan komuniti, pelan 12 bulan |

## Buka

Fail statik sahaja, tiada langkah bina.

```
cd ruang-ilmu
python3 -m http.server 8000
# buka http://localhost:8000
```

Laras bahasa mengikut `GAYA.md`. Ujian `tests/ruang-ilmu-laras.cjs` menolak pola yang tidak baku dan memastikan matan Arab, terjemahan ayat/hadis dan rujukan tidak berubah (cap jari dalam `tests/ruang-ilmu-cap-jari.json`).

Kuliah 7, **Membangun Sebaik-baik Tamadun**, memuatkan terjemahan kajian Ali Abd al-Wahid Wafi tentang Kota Utama, termasuk lima petikan al-Farabi, ulasan Wafi dan nota kaki istilah falsafah. Laluan terus ialah `#e.membangun-sebaik-baik-tamadun`.

Siri **Bisnes** menggunakan laluan `#s.bisnes`. Bacaan pertama, *Company of One* oleh Paul Jarvis, menggunakan `#e.company-of-one`. Edisi bahasa Melayu merangkumi kesemua 13 bab, nota rujukan, indeks naskhah asal dan nota kaki istilah perniagaan. Penanda PDF merujuk kepada halaman fail sumber. Nombor dalam indeks dan nota rujukan merujuk kepada halaman edisi asal.

Ujian asap (dari root repo, sambil menghidangkan repo pada port 8000): `node tests/ruang-ilmu-smoke.cjs`. `TEST_ORIGIN=https://harithmhd12-coder.github.io/erythmind` menguji laman sebenar.

Di GitHub Pages (repo ini dihidangkan dari `main`, folder root), app ini berada di `https://harithmhd12-coder.github.io/erythmind/ruang-ilmu/`.

## Pautan halaman

Setiap paparan mempunyai pautan sendiri: `#utama`, `#baca`, `#lihat`, `#dengar`, `#teroka`, `#teroka.psikologi`, `#laluan`, `#l.berfikir-jelas`, `#a.kenapa-percaya-ramalan` (artikel), `#v.kenapa-percaya-ramalan` (video), `#kopi`, `#p.caramel` (produk), `#troli`, `#rehat`, `#ahli`, `#profil`, `#tentang`, `#studio`, `#siri`, `#s.kenali-munafik` (halaman siri), `#e.benci-kepada-kebenaran` (episod).

## Struktur

```
index.html            rangka halaman, kepala, tab bar telefon
styles.css            token warna (terang + gelap), tipografi, susun atur
data.js               skema bahan, kategori, 15 bahan, laluan, taktik & benteng, e-buku, produk Sip 'n Go
siri.js               siri ilmu pemilik: SIRI, EPISOD (soal-jawab dan kuliah), SEMAK (senarai semak), KARUSEL
al-farabi.js          bacaan Kuliah 7 dan takrif istilah falsafah
SPEC.md, PLAN.md      spesifikasi dan pelan kerja ciri Siri
GAYA.md               panduan gaya bahasa (gaya Dewan Sastera, DBP); disemak automatik oleh ujian laras
app.js                router, paparan, pemain audio/video, kedai, profil, studio
manifest.webmanifest  app boleh dipasang (ikon, pintasan Dengar / Rehat / Kedai)
sw.js                 luar talian: rangkaian dahulu, salinan simpanan bila tiada internet
icons/                ikon app
media/sng/            gambar botol, logo dan foto Sip 'n Go
```

## Had prototaip (perlu sebelum pelancaran)

- **Data pengguna** (kemajuan, nota, troli, pesanan, draf Studio, log ukuran, pembetulan) disimpan dalam `localStorage` peranti. Langkah seterusnya: sambung ke backend (blueprint §9 mencadangkan Supabase/PostgreSQL) dan log masuk emel sebenar.
- **Order kopi** dihantar melalui WhatsApp seperti laman Sip 'n Go. Isi nombor penerima dalam `SNG.whatsapp` (`data.js`, format 60123456789); jika kosong, WhatsApp meminta pengguna memilih penerima.
- **Audio** menggunakan suara sintetik pelayar (Web Speech). Gantikan dengan rakaman narator.
- **Video** ialah penerangan visual animasi yang dijana daripada artikel. Gantikan dengan video sebenar; bab dan transkrip sudah tersedia.
- **Pakej keahlian** ialah andaian yang perlu disahkan. Bahan contoh perlu disemak oleh penyemak bidang sebenar (terutama kandungan agama) sebelum diterbitkan.
- **Siri**: kelompok kedua skrip SMU dan Dhuha, bahan Sip n Speak, dan takhrij 12 hadis berlabel "Rujukan belum dinyatakan" masih menunggu.
- "Ruang Ilmu" ialah nama kerja seperti dalam blueprint.
