/* Ujian asap Ruang Ilmu. Jalankan sambil menghidangkan repo ini:
   python3 -m http.server 8000 --bind 127.0.0.1 &  node tests/ruang-ilmu-smoke.cjs
   TEST_ORIGIN boleh ditetapkan kepada URL sebenar selepas deploy. */
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const origin = (process.env.TEST_ORIGIN || 'http://127.0.0.1:8000') + '/ruang-ilmu/';
const shots = process.env.SHOTS || '';

const tiadaLimpahanUntuk = async (page, h) => assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0, `Limpahan mendatar pada ${h}`);

(async () => {
  const browser = await chromium.launch();
  for (const [nama, viewport] of [['tel', { width: 400, height: 860 }], ['desk', { width: 1366, height: 900 }]]) {
    const ctx = await browser.newContext({ serviceWorkers: 'block', timezoneId: 'Asia/Kuala_Lumpur', viewport });
    if (!process.env.FONTS) await ctx.route('https://fonts.googleapis.com/**', r => r.abort());
    await ctx.addInitScript(() => {
      window.__ucapan = [];
      window.SpeechSynthesisUtterance = function (t) { this.text = t; };
      Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: { speak(u) { window.__ucapan.push(u.text); setTimeout(() => u.onend && u.onend(), 5); }, cancel() {}, getVoices() { return []; }, addEventListener() {} } });
    });
    const page = await ctx.newPage(); const errors = [];
    // Jam ditetapkan selepas episod terakhir kelompok pertama (26 Nov 2026) supaya semua episod kelihatan.
    await page.clock.setFixedTime(new Date('2026-11-27T09:00:00+08:00'));
    page.on('pageerror', e => errors.push(e.message));
    const buka = async h => { await page.goto(origin + '#' + h); await page.waitForTimeout(250); };
    const tiadaLimpahan = async h => assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0, `Limpahan mendatar pada ${h} (${nama})`);
    const shot = async n => { if (shots) await page.screenshot({ path: `${shots}/${nama}-${n}.png`, fullPage: true }); };

    // Siri: indeks
    await buka('siri');
    assert.equal(await page.locator('.siri-kad').count(), 7, 'Tujuh kad siri');
    await page.getByRole('link', { name: /Bisnes/ }).click();
    await page.getByRole('heading', { name: 'Bisnes', level: 1, exact: true }).waitFor();
    await page.getByRole('link', { name: 'Company of One', exact: true }).click();
    await page.getByRole('heading', { name: 'Company of One', level: 1, exact: true }).waitFor();
    assert.match(await page.locator('.artikel-kepala').innerText(), /Bacaan 1 daripada 1/i);
    assert.equal(await page.locator('#prosa .soalan-ep').count(), 26, 'Semua bahagian Company of One dipaparkan');
    assert.deepEqual(await page.locator('#prosa .halaman-buku').allTextContents(),
      Array.from({ length: 209 }, (_, i) => `PDF ${i + 1}`), 'Semua halaman PDF tersedia mengikut turutan');
    await page.getByRole('heading', { name: /^13\. Pengalaman saya memulakan/ }).waitFor();
    await page.getByRole('heading', { name: 'Nota rujukan', exact: true }).waitFor();
    await page.getByRole('heading', { name: 'Indeks naskhah asal', exact: true }).waitFor();
    assert.ok(await page.locator('#prosa .entri-indeks-anak').count() > 0, 'Subentri indeks ditandakan');
    const notaPerniagaan = page.getByRole('button', { name: /^Nota kaki \d+: perniagaan kekal kecil$/i }).first();
    await notaPerniagaan.click();
    assert.match(await page.locator(':focus').innerText(), /mengekalkan skala/);
    const indeksCompany = page.getByRole('heading', { name: 'Indeks naskhah asal', exact: true });
    const kandunganCompany = page.locator(nama === 'tel' ? '.isi-buku' : '.isi-kandungan');
    if (nama === 'tel') await kandunganCompany.locator('summary').click();
    await kandunganCompany.getByRole('link', { name: 'Indeks naskhah asal', exact: true }).click();
    await page.waitForFunction(id => {
      const rect = document.getElementById(id).getBoundingClientRect();
      return rect.top >= 0 && rect.bottom <= window.innerHeight;
    }, await indeksCompany.getAttribute('id'));
    await tiadaLimpahan('company-of-one');
    await buka('siri');
    assert.match(await page.locator('.kosong-siri').innerText(), /Akan datang[\s\S]*Sip n Speak/i);
    assert.equal(await page.locator('.kosong-siri a, a.kosong-siri').count(), 0, 'Sip n Speak tidak boleh dibuka');
    assert.equal(await page.locator('[data-nav="siri"][aria-current="page"]').count(), 1);
    await tiadaLimpahan('siri'); await shot('siri');
    for (const h of ['s.constructor', 's.__proto__', 'e.constructor']) { await buka(h); assert.match(await page.locator('h1').innerText(), /tiada di rak/, `Laluan ${h} ditolak`); }
    await buka('s.sip-n-speak');
    assert.match(await page.locator('h1').innerText(), /tiada di rak/, 'Siri akan datang tiada halaman');

    // Episod soal-jawab (arah A: semua soalan terbuka)
    await buka('e.benci-kepada-kebenaran');
    assert.match(await page.locator('h1').innerText(), /Benci kepada Kebenaran/);
    assert.equal(await page.locator('.soalan-ep').count(), 2, 'Dua soalan dipaparkan');
    assert.ok(await page.locator('.ayat .ar').count() >= 5, 'Ayat dipaparkan');
    assert.equal(await page.locator('.ayat .ar').first().getAttribute('dir'), 'rtl');
    assert.match(await page.locator('.ayat .ruj').first().innerText(), /Surah al-Mukminun, ayat 68/);
    const teks = await page.locator('#kandungan').innerText();
    for (const larang of [/Assalamualaikum Subuh/i, /PANEL/, /USTAZ BAKHTIAR/i, /MUSIL/, /Al-?Bayan/i, /drive\.google/i, /QR/]) assert.doesNotMatch(teks, larang, `Teks terlarang: ${larang}`);
    assert.equal(await page.locator('[data-nav="siri"][aria-current="page"]').count(), 1, 'Nav Siri aktif di episod');
    await tiadaLimpahan('episod'); await shot('episod');
    await page.click('[data-act="selesai"][data-slug="benci-kepada-kebenaran"]');
    await buka('s.tadabbur-al-mukminun');
    assert.match(await page.locator('.halaman-kepala').innerText(), /1 daripada 15 selesai/, 'Kemajuan siri dikemas kini');
    await buka('siri');
    assert.match(await page.locator('.siri-kad').first().innerText(), /1\/15 selesai/);

    // Setiap episod siri soal-jawab dibuka bersih (Tugasan 3 dan 4)
    const episod = await page.evaluate(() => SIRI.filter(s => s.jenis === 'soal-jawab').flatMap(s => s.episod));
    assert.ok(episod.length >= 19, `Sekurang-kurangnya 19 episod (dapat ${episod.length})`);
    for (const slug of episod) {
      await buka('e.' + slug);
      assert.ok(await page.locator('.soalan-ep').count() >= 1, `Episod ${slug} ada soalan`);
      const t = await page.locator('#kandungan').innerText();
      for (const larang of [/Assalamualaikum (Subuh|Dhuha)/i, /\bPANEL\b/, /BAKHTIAR/i, /PU AMIN/i, /DAI (FUAD|HAKIM)/i, /MUSIL/, /Al-?Bayan/i, /drive\.google/i, /\bPOSTER\b/i, /Durasi/i]) assert.doesNotMatch(t, larang, `Teks terlarang ${larang} dalam ${slug}`);
      assert.equal(await page.locator('.ayat .ruj, .ayat .tiada-ruj').count(), await page.locator('.ayat').count(), `Setiap blok ayat/hadis dalam ${slug} ada rujukan atau label`);
    }
    await buka('siri');
    assert.match(await page.locator('.siri-kad').first().innerText(), /15 episod/i);
    assert.match(await page.locator('.siri-kad').nth(1).innerText(), /4 episod/i);
    await buka('e.sifat-malu');
    assert.ok(await page.locator('.tiada-ruj').count() >= 1, 'Hadis tanpa rujukan dilabel');
    assert.match(await page.locator('.tiada-ruj').first().innerText(), /Rujukan belum dinyatakan/i);

    // Kenali Munafik: senarai semak muhasabah (Tugasan 6)
    await buka('s.kenali-munafik');
    const kotak = page.locator('input[data-semak="kenali-munafik"]');
    const jumlahSemak = await kotak.count();
    assert.ok(jumlahSemak >= 12, `Item muhasabah dipaparkan (${jumlahSemak})`);
    assert.match(await page.locator('.nota-privasi').innerText(), /Untuk muhasabah diri, bukan untuk menilai orang lain\. Tanda kau disimpan dalam peranti ini sahaja\./);
    assert.equal(await page.locator('.item-muhasabah .ayat .ruj').count(), await page.locator('.item-muhasabah .ayat').count(), 'Setiap dalil ada rujukan');
    assert.equal(await page.locator('.item-muhasabah .tiada-ruj').count(), 0, 'Tiada dalil tanpa rujukan');
    assert.doesNotMatch(await page.locator('#kandungan').innerText(), /Freemason|Rotary|Lions|Protokol|Protocols/i, 'Bahagian sejarah dan pertubuhan tidak dimasukkan');
    await tiadaLimpahan('semak'); await shot('semak');
    const permintaan = []; const catatMinta = r => permintaan.push(r.url());
    page.on('request', catatMinta);
    await kotak.nth(0).check(); await kotak.nth(3).check();
    await page.waitForTimeout(200);
    page.off('request', catatMinta);
    assert.deepEqual(permintaan, [], 'Menanda tidak menghantar apa-apa permintaan rangkaian');
    assert.match(await page.locator('#kemajuanSiri').innerText(), new RegExp(`2 daripada ${jumlahSemak} sudah direnung`));
    assert.equal(await page.evaluate(() => document.activeElement?.dataset?.k), '0-3', 'Fokus kekal pada kotak yang ditanda');
    await page.reload(); await page.waitForTimeout(250);
    assert.ok(await kotak.nth(0).isChecked() && await kotak.nth(3).isChecked() && !(await kotak.nth(1).isChecked()), 'Tanda kekal selepas muat semula');
    assert.equal(await page.locator('.item-muhasabah.direnung').count(), 2);
    await buka('siri');
    assert.match(await page.locator('.siri-kad').nth(2).innerText(), new RegExp(`2/${jumlahSemak} selesai`));
    await buka('s.kenali-munafik');
    for (let i = 0; i < jumlahSemak; i++) if (!(await kotak.nth(i).isChecked())) await kotak.nth(i).check();
    assert.match(await page.locator('#statusSemak').innerText(), /Muhasabah lengkap/);
    assert.equal(await page.evaluate(() => !!JSON.parse(localStorage.getItem('ruangilmu.v1')).selesai['s-kenali-munafik']), true, 'Muhasabah lengkap ditanda selesai');
    await page.click('[data-act="semak-kosong"]');
    assert.equal(await page.locator('input[data-semak]:checked').count(), 0, 'Kosongkan tanda');
    await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('ruangilmu.v1')); s.semak = { 'kenali-munafik': { '0-0': '2026-11-01', '<img>': 'x', '0-1': 5 }, palsu: { '0-0': 'x' } }; localStorage.setItem('ruangilmu.v1', JSON.stringify(s)); });
    await page.reload(); await page.waitForTimeout(250);
    assert.equal(await page.locator('input[data-semak]:checked').count(), 1, 'Data semak yang rosak ditapis semasa dimuat');

    // Kenali Kebenaran: karusel (Tugasan 7)
    await buka('s.kenali-kebenaran');
    const kiraan = () => page.locator('#kiraanSlaid').innerText();
    const tungguSlaid = n => page.waitForFunction(n => document.querySelector('#kiraanSlaid')?.textContent === `Slaid ${n} daripada 12` && document.querySelector('.trek').scrollLeft === (n - 1) * document.querySelector('.trek').clientWidth, n, { timeout: 4000 }).catch(() => {});
    const kiriKanan = () => page.evaluate(() => { const t = document.querySelector('.trek'); return Math.round(t.scrollLeft / t.clientWidth); });
    assert.equal(await page.locator('.slaid').count(), 12, 'Dua belas slaid');
    assert.equal(await kiraan(), 'Slaid 1 daripada 12');
    assert.equal(await page.locator('[data-arah="-1"]').isDisabled(), true, 'Butang sebelum dimatikan pada slaid 1');
    const teksKarusel = await page.locator('.karusel').innerText();
    for (const larang of [/@\w/, /TikTok/i, /felt demonic/i, /Disediakan oleh/i, /Geser/i]) assert.doesNotMatch(teksKarusel, larang, `Teks terlarang dalam karusel: ${larang}`);
    assert.match(teksKarusel, /Sahih al-Bukhari no\. 4920/);
    assert.equal(await page.locator('.slaid .ar[dir="rtl"]').count(), 10, 'Teks Arab RTL');
    await tiadaLimpahan('karusel'); await shot('karusel');
    await page.click('[data-arah="1"]'); await tungguSlaid(2);
    assert.equal(await kiraan(), 'Slaid 2 daripada 12', 'Butang seterusnya');
    assert.equal(await kiriKanan(), 1);
    await page.keyboard.press('ArrowRight'); await tungguSlaid(3);
    assert.equal(await kiraan(), 'Slaid 3 daripada 12', 'Kekunci anak panah kanan');
    await page.keyboard.press('ArrowLeft'); await tungguSlaid(2);
    assert.equal(await kiraan(), 'Slaid 2 daripada 12', 'Kekunci anak panah kiri');
    await page.locator('.trek .slaid').nth(1).locator('h2').scrollIntoViewIfNeeded();
    const kotakTrek = await page.locator('.trek .slaid').nth(1).locator('h2').boundingBox();
    await page.mouse.move(kotakTrek.x + 20, kotakTrek.y + kotakTrek.height / 2);
    await page.mouse.wheel(kotakTrek.width, 0); await tungguSlaid(3);
    assert.equal(await kiraan(), 'Slaid 3 daripada 12', 'Leret mendatar menukar slaid');
    await page.click('.titik button:nth-child(12)'); await tungguSlaid(12);
    assert.equal(await kiraan(), 'Slaid 12 daripada 12', 'Titik membuka slaid terakhir');
    assert.equal(await page.locator('[data-arah="1"]').isDisabled(), true);
    await page.click('[data-act="selesai"][data-slug="s-kenali-kebenaran"]'); await page.waitForTimeout(400);
    assert.equal(await kiraan(), 'Slaid 12 daripada 12', 'Kedudukan slaid kekal selepas tanda selesai');
    assert.equal(await kiriKanan(), 11);
    await buka('siri');
    assert.match(await page.locator('.siri-kad').nth(3).innerText(), /Karusel · 12 slaid[\s\S]*1\/1 selesai/i);

    // Kuliah Pemikiran (Tugasan 8)
    await buka('s.kuliah-pemikiran');
    assert.equal(await page.locator('.senarai-baris li').count(), 7, 'Tujuh kuliah');
    assert.match(await page.locator('.halaman-kepala').innerText(), /Mula kuliah 1/i);
    const kuliah = await page.evaluate(() => SIRI.find(s => s.slug === 'kuliah-pemikiran').episod);
    let jumlahSebab = 0;
    for (const [i, slug] of kuliah.slice(0, 3).entries()) {
      await buka('e.' + slug);
      assert.match(await page.locator('.artikel-kepala').innerText(), new RegExp(`Kuliah ${i + 1} daripada 7`, 'i'));
      jumlahSebab += await page.locator('.no-soal', { hasText: /^Sebab \d+$/ }).count();
      assert.ok(await page.locator('.ayat.petikan .ar[dir="rtl"]').count() >= 1, `Matan kitab dalam ${slug}`);
      assert.equal(await page.locator('.ayat .ruj, .ayat .tiada-ruj').count(), await page.locator('.ayat').count(), `Rujukan setiap blok dalam ${slug}`);
      const t = await page.locator('#kandungan').innerText();
      for (const larang of [/Jangan menamakan/i, /Bacakan teguran/i, /Wajib sampaikan/i, /belum disemak dalam kitab hadis/i, /claude\.ai/i]) assert.doesNotMatch(t, larang, `Nota penceramah ${larang} dalam ${slug}`);
      assert.match(t, /Amalan untuk minggu ini/);
    }
    assert.equal(jumlahSebab, 11, 'Sebelas sebab dalam tiga kuliah');

    await tiadaLimpahan('kuliah'); await shot('kuliah');

    await buka('e.perangai-bangsa-melayu');
    assert.equal(await page.locator('h1').innerText(), 'Perangai Bangsa Melayu');
    assert.match(await page.locator('.artikel-kepala').innerText(), /Kuliah 5 daripada 7/i);
    assert.match(await page.locator('.soalan-ep').first().innerText(), /Syed Hussein Alatas/);
    assert.match(await page.locator('#sumber').innerText(), /Dewan Bahasa dan Pustaka, 1989/);
    assert.equal(await page.locator('.soalan-ep').count(), 18, 'Halaman awal, 12 bab, penutup, bibliografi dan indeks');
    const halamanBuku = page.locator('.halaman-buku');
    assert.equal(await halamanBuku.count(), 330, 'Setiap halaman bertulis ada pautan ke imbasan asal');
    assert.match(await halamanBuku.last().getAttribute('href'), /\/page\/n332\/mode\/1up$/);
    if (nama === 'tel') {
      await page.locator('.isi-buku summary').click();
      const indeks = page.locator('.isi-buku a', { hasText: /^Indeks$/ });
      await indeks.click();
      await page.locator('.soalan-ep h2', { hasText: /^Indeks$/ }).waitFor({ state: 'visible' });
    }
    await tiadaLimpahan('perangai-bangsa-melayu');

    await buka('e.evolusi-kolonialisme');
    assert.equal(await page.locator('h1').innerText(), 'Evolusi Kolonialisme');
    assert.match(await page.locator('.artikel-kepala').innerText(), /Kuliah 6 daripada 7/i);
    const notaAwan = page.getByRole('button', { name: /^Nota kaki \d+: modal awan$/i }).first();
    await notaAwan.click();
    assert.match(await page.locator(':focus').innerText(), /infrastruktur digital/);
    await page.locator(':focus').getByRole('button', { name: 'Kembali ke istilah modal awan' }).click();
    assert.equal(await notaAwan.evaluate(el => document.activeElement === el), true);
    await tiadaLimpahan('evolusi-kolonialisme');

    await buka('e.membangun-sebaik-baik-tamadun');
    assert.equal(await page.locator('h1').innerText(), 'Membangun Sebaik-baik Tamadun');
    assert.match(await page.locator('.artikel-kepala').innerText(), /Kuliah 7 daripada 7/i);
    const halamanFarabi = await page.locator('#prosa .halaman-buku').allTextContents();
    assert.equal(halamanFarabi.length, 101, 'Semua halaman berisi teks dalam naskhah al-Farabi');
    assert.equal(halamanFarabi.at(-1), 'PDF 106');
    assert.match(await page.locator('#sumber').innerText(), /Ali Abd al-Wahid Wafi/);
    const notaAkal = page.getByRole('button', { name: /^Nota kaki \d+: akal aktif$/i }).first();
    await notaAkal.click();
    assert.match(await page.locator(':focus').innerText(), /akal kesepuluh/);
    await page.locator(':focus').getByRole('button', { name: 'Kembali ke istilah akal aktif' }).click();
    assert.equal(await notaAkal.evaluate(el => document.activeElement === el), true);
    await tiadaLimpahan('membangun-sebaik-baik-tamadun');

    // Kuliah 4: sumber luar WUI 1.0 (Tugasan 10–11)
    const mintaLuar = []; const catatLuar = r => { if (/youtube|ytimg|googlevideo/.test(r.url())) mintaLuar.push(r.url()); };
    page.on('request', catatLuar);
    await buka('e.kolonial-kapitalis-neoliberalisme');
    page.off('request', catatLuar);
    assert.deepEqual(mintaLuar, [], 'Tiada permintaan ke YouTube semasa halaman dibuka');
    assert.equal(await page.locator('iframe').count(), 0, 'Tiada video dibenam');
    assert.match(await page.locator('.artikel-kepala').innerText(), /Kuliah 4 daripada 7/i);
    const kredit = await page.locator('.kredit-luar').innerText();
    assert.match(kredit, /Sumber luar/i); assert.match(kredit, /Prof\. Farish/); assert.match(kredit, /Abdul Razak/);
    assert.equal(await page.locator('.kredit-luar a').getAttribute('href'), 'https://www.youtube.com/watch?v=4uPTvYYC9bw');
    const tonton = page.locator('.soalan-ep a.tonton');
    assert.equal(await tonton.count(), await page.locator('.soalan-ep').count(), 'Setiap bahagian ada pautan minit');
    assert.equal(await tonton.nth(1).getAttribute('href'), 'https://www.youtube.com/watch?v=4uPTvYYC9bw&t=420s');
    for (const a of await page.locator('#kandungan a[target="_blank"]').all()) assert.match(await a.getAttribute('rel'), /noopener/, 'Pautan luar guna noopener');
    // Dakwaan telah disemak pemilik (17 Nov 2026): masuk ke dalam isi, kotak "belum disemak" tiada
    assert.equal(await page.locator('.dakwaan-luar').count(), 0, 'Kotak dakwaan belum disemak dibuang');
    const prosa4 = await page.locator('#prosa').innerText();
    for (const isi of [/Nvidia/, /minyak sawit terbesar ke Israel/, /colouring the map blue/, /Lumumba/, /Financial Times/, /MSCI/, /AOPIG/, /75 tahun/, /konflik di Afrika/, /Snouck Hurgronje/]) assert.match(prosa4, isi, `Dakwaan dalam isi: ${isi}`);
    assert.equal(await page.locator('#integriti ol.dakwaan li').count(), 11, 'Kad integriti menyenaraikan 11 dakwaan');
    assert.equal(await page.locator('#integriti ol.dakwaan li a[href*="&t="]').count(), 11, 'Setiap dakwaan ada pautan minit');
    assert.match(await page.locator('#integriti ol.dakwaan li', { hasText: /AOPIG/ }).innerText(), /minit 1:19:00/);
    assert.equal(await page.locator('#integriti .dakwaan-fakta').count(), 0, 'Tiada dakwaan berlabel fakta tanpa sumber');
    assert.equal(await page.locator('#integriti ol.dakwaan li', { hasText: /Moderator:/ }).count(), 2, 'Dakwaan moderator dinisbahkan kepada moderator');
    assert.doesNotMatch(await page.locator('#integriti').innerText(), /belum disemak/i);
    assert.match(await page.locator('#integriti').innerText(), /disemak pemilik pada 17 Nov 2026/);
    assert.match(await page.locator('#integriti .sejarah').innerText(), /17 Nov 2026[\s\S]*disemak oleh pemilik/i, 'Sejarah versi mencatat semakan pemilik');
    assert.match(await page.locator('.soalan-ep').last().locator('a.tonton').innerText(), /minit 2:06:00/, 'Minit melebihi sejam dipapar sebagai j:mm:ss');
    assert.match(await page.locator('.bacaan-luar').innerText(), /Varoufakis/);
    const t4 = await page.locator('#kandungan').innerText();
    for (const larang of [/akan mati/i, /Tauri/i, /Captain Ibrahim/i, /Dubai chocolate/i]) assert.doesNotMatch(t4, larang, `Teks yang dikecualikan: ${larang}`);
    await tiadaLimpahan('kuliah4'); await shot('kuliah4');

    // Integrasi (Tugasan 5)
    await buka('teroka');
    await page.fill('#medanCari', 'benci kebenaran');
    assert.match(await page.locator('#hasilCari').innerText(), /Benci kepada Kebenaran/, 'Carian menemui episod');
    await page.fill('#medanCari', 'sifat malu');
    assert.match(await page.locator('#hasilCari').innerText(), /Sifat Malu/);
    assert.match(await page.locator('#hasilCari a[href^="#e."]').first().getAttribute('href'), /^#e\./, 'Kad carian membuka paparan episod');
    await buka('utama');
    assert.match(await page.locator('#kandungan').innerText(), /Siri terkini/i);
    assert.equal((await page.locator('h1.h-besar').innerText()).replace(/\s+/g, ' ').trim(), 'Hidup akhir zaman keras, hadapi zaman fitnah dengan Ilmu & Iman', 'Tajuk utama halaman Utama');
    await buka('e.kuasa-mutlak-allah');
    await page.click('[data-act="dengar"][data-slug="kuasa-mutlak-allah"]');
    await page.waitForTimeout(600);
    const ucapan = await page.evaluate(() => window.__ucapan);
    assert.ok(ucapan.length >= 3, 'Pemain Dengar membaca episod');
    assert.ok(ucapan.every(u => !/[؀-ۿ]/.test(u)), 'Teks Arab dilangkau oleh pemain');
    await page.click('[data-act="pemain-tutup"]');
    await buka('studio');
    const studio = await page.locator('#kandungan').innerText();
    assert.match(studio, /Semua bahan lulus semakan/i, 'Semakan integriti lulus');
    assert.match(studio, /12 hadis tanpa rujukan/i, 'Studio menyenaraikan hadis tanpa rujukan (11 skrip + 1 hadis fitrah kuliah)');
    await buka('profil'); await tiadaLimpahan('profil');
    assert.match(await page.locator('.statistik').first().innerText(), /\b1\s*bahan selesai/i, 'Karusel dan senarai semak tidak dikira sebagai bahan');

    for (const h of ['utama', 'a.kenapa-percaya-ramalan', 'kopi', 'studio', 'tentang']) { await buka(h); await tiadaLimpahan(h); }
    assert.deepEqual(errors, [], 'Tiada ralat konsol');
    await ctx.close();
  }

  // Episod bertarikh hadapan hanya dipaparkan apabila tarikhnya tiba
  {
    const ctx = await browser.newContext({ serviceWorkers: 'block', timezoneId: 'Asia/Kuala_Lumpur', viewport: { width: 400, height: 860 } });
    await ctx.route('https://fonts.googleapis.com/**', r => r.abort());
    const page = await ctx.newPage(); const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.clock.setFixedTime(new Date('2026-11-16T09:00:00+08:00'));
    const buka = async h => { await page.goto(origin + '#' + h); await page.waitForTimeout(250); };
    await buka('s.tadabbur-al-mukminun');
    const senarai = await page.locator('.senarai-baris').innerText();
    assert.match(senarai, /Menolak Kejahatan dengan Kebaikan/, 'Episod 11 Nov kelihatan');
    assert.doesNotMatch(senarai, /Rabbi Arji|Timbangan Amal|Penyesalan Ahli Neraka/i, 'Episod 18–26 Nov belum kelihatan');
    assert.match(await page.locator('.halaman-kepala').innerText(), /0 daripada 12 selesai/);
    await buka('e.permintaan-di-saat-nazak');
    assert.match(await page.locator('h1').innerText(), /tiada di rak/, 'Episod hadapan tidak boleh dibuka melalui pautan');
    await buka('teroka'); await page.fill('#medanCari', 'timbangan amal');
    assert.doesNotMatch(await page.locator('#hasilCari').innerText(), /Timbangan Amal Penentu/i, 'Carian tidak mendedahkan episod hadapan');
    await page.clock.setFixedTime(new Date('2026-11-18T06:00:00+08:00'));
    await buka('s.tadabbur-al-mukminun'); await page.reload(); await page.waitForTimeout(250);
    assert.match(await page.locator('.senarai-baris').innerText(), /Rabbi Arji/i, 'Episod muncul pada tarikhnya');
    assert.deepEqual(errors, [], 'Tiada ralat konsol (jam)');
    await ctx.close();
  }
  // Mod fokus bacaan: kontras tema dan pilihan tema (Tugasan 19)
  {
    const ctx = await browser.newContext({ serviceWorkers: 'block', viewport: { width: 400, height: 860 } });
    await ctx.route('https://fonts.googleapis.com/**', r => r.abort());
    const page = await ctx.newPage(); const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    const rgb = s => s.match(/\d+(\.\d+)?/g).slice(0, 3).map(Number);
    const lum = c => { const [r, g, b] = c.map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
    const kontras = (a, b) => { const [x, y] = [lum(rgb(a)), lum(rgb(b))].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
    await page.goto(origin + '#e.benci-kepada-kebenaran'); await page.waitForTimeout(300);
    for (const tema of ['light', 'sepia', 'dark', 'malam']) {
      await page.evaluate(t => { const s = JSON.parse(localStorage.getItem('ruangilmu.v1') || '{}'); s.tetapan = Object.assign(s.tetapan || {}, { tema: t }); localStorage.setItem('ruangilmu.v1', JSON.stringify(s)); }, tema);
      await page.reload(); await page.waitForTimeout(300);
      assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), tema, `Tema ${tema} kekal selepas muat semula`);
      const w = await page.evaluate(() => { const c = getComputedStyle(document.body); const k = document.createElement('span'); k.style.color = 'var(--kelabu)'; document.body.appendChild(k); const kel = getComputedStyle(k).color; k.remove();
        return { latar: c.backgroundColor, teks: getComputedStyle(document.querySelector('.huraian')).color, kelabu: kel, meta: [...document.querySelectorAll('meta[name="theme-color"]')].map(m => m.content) }; });
      const kt = kontras(w.teks, w.latar), kk = kontras(w.kelabu, w.latar);
      assert.ok(kt >= 7, `Kontras teks tema ${tema} ${kt.toFixed(1)} >= 7`);
      assert.ok(kk >= 4.5, `Kontras teks kelabu tema ${tema} ${kk.toFixed(1)} >= 4.5`);
      if (tema === 'light') assert.ok(kt <= 16, `Tema terang tidak terlalu tajam (${kt.toFixed(1)})`);
      assert.ok(w.meta.every(m => rgb(w.latar).join() === [1, 3, 5].map(i => parseInt(m.slice(i, i + 2), 16)).join()), `theme-color ikut latar tema ${tema}`);
      await tiadaLimpahanUntuk(page, `tema ${tema}`);
    }
    await page.click('[data-act="tetapan-baca"]');
    assert.deepEqual(await page.locator('.popover [data-act="tema"]').allInnerTexts(), ['Sistem', 'Terang', 'Sepia', 'Gelap', 'Malam'], 'Lima pilihan tema dalam Aa');
    assert.equal(await page.evaluate(() => [...document.querySelectorAll('.popover [data-act="tema"]')].filter(b => b.scrollWidth > b.clientWidth + 1).length), 0, 'Label tema tidak terpotong');
    await page.click('.popover [data-act="tema"][data-v="sepia"]');
    assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), 'sepia');
    await page.goto(origin + '#profil'); await page.waitForTimeout(250);
    assert.equal(await page.locator('.tetapan-baris [data-act="tema"]').count(), 5, 'Lima pilihan tema dalam Profil');
    assert.equal(await page.locator('.tetapan-baris [data-act="tema"][data-v="sepia"]').getAttribute('aria-pressed'), 'true');
    await tiadaLimpahanUntuk(page, 'profil sepia');
    // Pengepala menyorok semasa menatal ke bawah di halaman bacaan (Tugasan 20)
    await page.goto(origin + '#e.benci-kepada-kebenaran'); await page.waitForTimeout(300);
    const kepalaAtas = () => page.evaluate(() => Math.round(document.querySelector('.kepala').getBoundingClientRect().bottom));
    await page.mouse.wheel(0, 900); await page.waitForTimeout(450);
    assert.ok(await kepalaAtas() <= 0, 'Pengepala menyorok apabila menatal ke bawah');
    await page.mouse.wheel(0, -200); await page.waitForTimeout(450);
    assert.ok(await kepalaAtas() > 0, 'Pengepala muncul apabila menatal ke atas');
    assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('.huraian')).lineHeight.endsWith('px') && parseFloat(getComputedStyle(document.querySelector('.huraian')).lineHeight) / parseFloat(getComputedStyle(document.querySelector('.huraian')).fontSize) > 1.75), true, 'Jarak baris bacaan lapang');
    await page.goto(origin + '#siri'); await page.waitForTimeout(250); await page.mouse.wheel(0, 900); await page.waitForTimeout(450);
    assert.ok(await kepalaAtas() > 0, 'Pengepala kekal di halaman bukan bacaan');
    assert.deepEqual(errors, [], 'Tiada ralat konsol (tema)');
    await ctx.close();
  }

  // Komponen gaya perpustakaan dan Utama baharu: fon, kontras dalam lima tema, tiada limpahan (Tugasan 24–25)
  {
    const ctx = await browser.newContext({ serviceWorkers: 'block', timezoneId: 'Asia/Kuala_Lumpur', viewport: { width: 400, height: 860 } });
    await ctx.route('https://fonts.googleapis.com/**', r => r.abort());
    const page = await ctx.newPage(); const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.clock.setFixedTime(new Date('2026-11-27T09:00:00+08:00'));
    const buka = async h => { await page.goto(origin + '#' + h); await page.waitForTimeout(250); };
    await buka('siri');
    const fon = sel => page.evaluate(sel => getComputedStyle(document.querySelector(sel)).fontFamily, sel);
    for (const sel of ['.nav a', '.jenama b', '.halaman-kepala h1', '.siri-kad h3', '.btn']) assert.match(await fon(sel), /^"?EB Garamond/, `${sel} guna EB Garamond`);
    await buka('a.' + await page.evaluate(() => KANDUNGAN[0].slug));
    assert.match(await fon('#prosa'), /^"?Newsreader/, 'Prosa artikel kekal Newsreader');
    assert.match(await fon('#prosa h2'), /^"?Newsreader/, 'Tajuk dalam prosa kekal Newsreader');
    await buka('siri');
    assert.match(await page.evaluate(() => getComputedStyle(document.querySelector('.nav a[aria-current="page"]')).textDecorationLine), /underline/, 'Menu aktif bergaris bawah');
    // Kontras: warna teks berbanding latar pepejal terdekat
    const kontrasSemua = sels => page.evaluate(sels => {
      const rgb = s => s.match(/[\d.]+/g).map(Number);
      const lum = c => { const [r, g, b] = c.slice(0, 3).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
      const latar = el => { for (let e = el; e; e = e.parentElement) { const c = getComputedStyle(e).backgroundColor; const v = rgb(c); if (v.length < 4 || v[3] > 0.99) return c; } return 'rgb(255,255,255)'; };
      return sels.flatMap(sel => [...document.querySelectorAll(sel)].slice(0, 6).map(el => { const [x, y] = [lum(rgb(getComputedStyle(el).color)), lum(rgb(latar(el)))].sort((p, q) => q - p); return [sel, +((x + 0.05) / (y + 0.05)).toFixed(2)]; }));
    }, sels);
    for (const tema of ['light', 'sepia', 'dark', 'malam']) {
      await page.evaluate(t => { const s = JSON.parse(localStorage.getItem('ruangilmu.v1') || '{}'); s.tetapan = Object.assign(s.tetapan || {}, { tema: t }); localStorage.setItem('ruangilmu.v1', JSON.stringify(s)); }, tema);
      for (const [h, sels] of [['siri', ['.kulit-siri h3', '.kulit-siri .eyebrow', '.siri-kad p', '.nav a']], ['teroka', ['.penapis button[aria-pressed="true"]', '.penapis button[aria-pressed="false"]']], ['utama', ['.btn', '.btn.merah', '.kulit-buku b', '.kulit-buku small', '.lencana-buku b', '.lencana-buku span', '.petikan-ayat .maksud', '.petikan-ayat .eyebrow', '.stat-bulat b', '.stat-bulat span', '.tonggak p', '.panel-hari .eyebrow', '.panel-hari h2 a', '.panel-hari .meta span', '.panel-hari .btn', '.jalur-siri .eyebrow', '.jalur-siri p', '.jalur-siri .pil', '.penapis.tengah button[aria-pressed="true"]', '.penapis.tengah button[aria-pressed="false"]']]]) {
        await page.goto(origin + '#' + h); await page.reload(); await page.waitForTimeout(250);
        for (const [sel, k] of await kontrasSemua(sels)) assert.ok(k >= 4.5, `Kontras ${sel} tema ${tema} #${h}: ${k} >= 4.5`);
        for (const vp of [{ width: 360, height: 800 }, { width: 400, height: 860 }, { width: 1366, height: 900 }]) { await page.setViewportSize(vp); await tiadaLimpahanUntuk(page, `#${h} tema ${tema} ${vp.width}px`); }
        await page.setViewportSize({ width: 400, height: 860 });
        if (shots && tema === 'light') await page.screenshot({ path: `${shots}/gaya-${h}.png`, fullPage: true });
      }
    }
    // Utama gaya halaman buku (Tugasan 25, kriteria 29)
    await page.goto(origin + '#utama'); await page.waitForTimeout(250);
    const data = await page.evaluate(() => { const hari = new Date().toLocaleDateString('en-CA'); const EP = EPISOD.filter(e => e.tarikh <= hari).sort((x, y) => x.tarikh.localeCompare(y.tarikh)); return { bahan: KANDUNGAN.length, siri: SIRI.filter(s => s.jenis !== 'akan-datang').length, ep: EP.length, siriAkhir: EP.at(-1).siri, jenis: SIRI.filter(s => s.jenis !== 'akan-datang').map(s => s.jenis) }; });
    assert.deepEqual(await page.locator('.stat-bulat b').allInnerTexts(), [String(data.bahan), String(data.siri), String(data.ep)], 'Statistik dikira daripada data');
    assert.equal(await page.locator('a.buku').getAttribute('href'), '#s.' + data.siriAkhir, 'Kulit buku memaut ke siri terbaru');
    assert.equal(await page.locator('.petikan-ayat .ar').getAttribute('dir'), 'rtl');
    assert.match(await page.locator('.petikan-ayat').innerText(), /Surah Taha, ayat 114/i);
    assert.equal(await page.locator('#gridSiriPilihan > .siri-kad').count(), data.siri, 'Semua siri dalam Siri pilihan');
    await page.click('[data-act="tapis-siri"][data-j="kuliah"]');
    assert.equal(await page.locator('#gridSiriPilihan > .siri-kad:visible').count(), data.jenis.filter(j => j === 'kuliah').length, 'Pil Kuliah menapis kad');
    assert.equal(await page.locator('[data-act="tapis-siri"][data-j="kuliah"]').getAttribute('aria-pressed'), 'true');
    await page.click('[data-act="tapis-siri"][data-j=""]');
    assert.equal(await page.locator('#gridSiriPilihan > .siri-kad:visible').count(), data.siri, 'Pil Semua memaparkan semua kad');
    assert.equal(await page.locator('.jalur-siri .pil').count(), data.siri, 'Jalur memaut ke setiap siri');
    assert.equal((await page.locator('h1.h-besar').innerText()).replace(/\s+/g, ' ').trim(), 'Hidup akhir zaman keras, hadapi zaman fitnah dengan Ilmu & Iman');
    assert.deepEqual(errors, [], 'Tiada ralat konsol (gaya)');
    await ctx.close();
  }

  // Rehat mata setiap 20 minit bacaan aktif (Tugasan 21)
  {
    const ctx = await browser.newContext({ serviceWorkers: 'block', viewport: { width: 400, height: 860 } });
    await ctx.route('https://fonts.googleapis.com/**', r => r.abort());
    const page = await ctx.newPage(); const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.clock.install({ time: new Date('2026-11-27T09:00:00+08:00') });
    const baca = async minit => { for (let i = 0; i < minit; i++) { await page.mouse.move(100 + (i % 2) * 10, 300); await page.clock.runFor(60_000); } };
    await page.goto(origin + '#e.benci-kepada-kebenaran'); await page.waitForTimeout(300);
    await baca(19);
    assert.equal(await page.locator('#rehatMata').count(), 0, 'Tiada peringatan sebelum 20 minit');
    await baca(2);
    assert.match(await page.locator('#rehatMata[role="status"]').innerText(), /Rehatkan mata 20 saat\.\s*Pandang sesuatu sejauh 6 meter\./, 'Peringatan muncul selepas 20 minit');
    await tiadaLimpahanUntuk(page, 'rehat mata');
    await page.click('[data-act="rehat-mata-tutup"]');
    assert.equal(await page.locator('#rehatMata').count(), 0, 'Butang Baik menutup peringatan');
    await page.clock.runFor(25 * 60_000);
    assert.equal(await page.locator('#rehatMata').count(), 0, 'Tiada peringatan tanpa aktiviti membaca');
    await page.goto(origin + '#profil'); await page.waitForTimeout(250);
    await page.click('[data-act="suis"][data-k="rehatMata"]');
    assert.equal(await page.locator('[data-act="suis"][data-k="rehatMata"]').getAttribute('aria-checked'), 'false', 'Tetapan rehat mata boleh dimatikan');
    await page.goto(origin + '#e.benci-kepada-kebenaran'); await page.waitForTimeout(300);
    await baca(21);
    assert.equal(await page.locator('#rehatMata').count(), 0, 'Tiada peringatan apabila tetapan dimatikan');
    assert.deepEqual(errors, [], 'Tiada ralat konsol (rehat mata)');
    await ctx.close();
  }

  // Sambung membaca: app dibuka semula ke halaman dan kedudukan terakhir (Tugasan 23)
  {
    const ctx = await browser.newContext({ serviceWorkers: 'block', timezoneId: 'Asia/Kuala_Lumpur', viewport: { width: 400, height: 860 } });
    await ctx.route('https://fonts.googleapis.com/**', r => r.abort());
    const errors = []; const T = new Date('2026-11-27T09:00:00+08:00').getTime();
    await ctx.clock.install({ time: T });
    // Event tatal dan hashchange ialah tugasan pelayar biasa: beri masa sebenar sebelum memajukan jam palsu.
    const tunggu = async (p, ms = 500) => { await p.waitForTimeout(60); await p.clock.runFor(ms); await p.waitForTimeout(30); };
    const tabBaharu = async h => { const p = await ctx.newPage(); p.on('pageerror', e => errors.push(e.message)); await p.goto(origin + (h ? '#' + h : '')); await tunggu(p); return p; };
    const peratus = p => p.evaluate(() => Math.round(scrollY / (document.documentElement.scrollHeight - innerHeight) * 100));
    const ubahS = (p, f) => p.evaluate(f => { const s = JSON.parse(localStorage.getItem('ruangilmu.v1')); new Function('s', f)(s); localStorage.setItem('ruangilmu.v1', JSON.stringify(s)); }, f);

    const p1 = await tabBaharu('e.benci-kepada-kebenaran');
    await p1.evaluate(() => window.scrollTo(0, (document.documentElement.scrollHeight - innerHeight) * 0.5));
    await tunggu(p1, 1000);
    const t1 = await p1.evaluate(() => JSON.parse(localStorage.getItem('ruangilmu.v1')).terakhir);
    assert.equal(t1.hash, 'e.benci-kepada-kebenaran', 'Halaman terakhir dicatat');
    assert.ok(Math.abs(t1.peratus - 50) <= 2, `Kedudukan tatal dicatat (${t1.peratus}%)`);
    await p1.close();

    // Kriteria 25: buka semula pada #utama dalam tab baharu
    const p2 = await tabBaharu('utama');
    assert.equal(await p2.evaluate(() => location.hash), '#e.benci-kepada-kebenaran', 'Dibawa ke halaman terakhir');
    assert.ok(Math.abs(await peratus(p2) - 50) <= 10, `Kedudukan tatal dipulihkan (${await peratus(p2)}%)`);
    assert.match(await p2.locator('#notaSambung[role="status"]').innerText(), /Disambung dari tempat terakhir\./);
    await tiadaLimpahanUntuk(p2, 'nota sambung');
    if (shots) await p2.screenshot({ path: `${shots}/tel-nota-sambung.png` });
    // Kriteria 26: Ke Utama kekal di Utama; muat semula dalam sesi yang sama tidak melencong
    await p2.click('#notaSambung a[href="#utama"]'); await tunggu(p2);
    assert.equal(await p2.evaluate(() => location.hash), '#utama', 'Ke Utama kekal di Utama');
    assert.equal(await p2.locator('#notaSambung').count(), 0, 'Nota hilang apabila halaman bertukar');
    await p2.reload(); await tunggu(p2);
    assert.equal(await p2.evaluate(() => location.hash), '#utama', 'Lencongan sekali sahaja bagi setiap sesi');
    // Kriteria 28: kad Sambung membaca di Utama
    const kad = p2.locator('.kad-sambung');
    assert.match(await kad.innerText(), /Sambung membaca[\s\S]*Benci kepada Kebenaran[\s\S]*Tadabbur Surah al-Mukminun/i);
    await tiadaLimpahanUntuk(p2, 'kad sambung');
    if (shots) await p2.screenshot({ path: `${shots}/tel-kad-sambung.png` });
    await kad.locator('[data-act="sambung-terakhir"]').click(); await tunggu(p2);
    assert.equal(await p2.evaluate(() => location.hash), '#e.benci-kepada-kebenaran', 'Kad membawa ke halaman terakhir');
    assert.ok(Math.abs(await peratus(p2) - 50) <= 10, `Kad memulihkan kedudukan tatal (${await peratus(p2)}%)`);
    // Membuka indeks siri tanpa membaca tidak memadam tempat terakhir
    await p2.goto(origin + '#s.tadabbur-al-mukminun'); await tunggu(p2, 1000);
    assert.equal(await p2.evaluate(() => JSON.parse(localStorage.getItem('ruangilmu.v1')).terakhir.hash), 'e.benci-kepada-kebenaran', 'Halaman yang dibuka seketika tidak menggantikan tempat terakhir');
    await p2.close();

    // Kriteria 26: pautan terus tidak dilencongkan
    const p3 = await tabBaharu('baca');
    assert.equal(await p3.evaluate(() => location.hash), '#baca', 'Pautan terus dihormati');
    // Kriteria 27: tetapan dimatikan
    await p3.goto(origin + '#profil'); await tunggu(p3);
    await p3.click('[data-act="suis"][data-k="sambungAuto"]');
    assert.equal(await p3.locator('[data-act="suis"][data-k="sambungAuto"]').getAttribute('aria-checked'), 'false', 'Tetapan boleh dimatikan');
    const p4 = await tabBaharu('utama');
    assert.equal(await p4.evaluate(() => location.hash), '#utama', 'Tiada lencongan apabila tetapan dimatikan');
    assert.equal(await p4.locator('.kad-sambung').count(), 1, 'Kad kekal walaupun tetapan dimatikan');
    await ubahS(p4, 's.tetapan.sambungAuto = true');
    // 95% ke atas: dianggap habis
    await ubahS(p4, 's.terakhir.peratus = 96');
    const p5 = await tabBaharu('');
    assert.equal(await p5.evaluate(() => location.hash), '', 'Tiada lencongan untuk bacaan yang hampir habis');
    assert.equal(await p5.locator('.kad-sambung').count(), 0, 'Tiada kad untuk bacaan yang hampir habis');
    await ubahS(p5, 's.terakhir.peratus = 40');
    // Lebih 14 hari
    await ctx.clock.setSystemTime(T + 15 * 864e5);
    const p6 = await tabBaharu('utama');
    assert.equal(await p6.evaluate(() => location.hash), '#utama', 'Tiada lencongan selepas 14 hari');
    // Data rosak tidak dipercayai
    await ubahS(p6, 's.terakhir = { hash: "a.<img>", peratus: 10, masa: Date.now() }');
    await ctx.clock.setSystemTime(T);
    const p7 = await tabBaharu('utama');
    assert.equal(await p7.evaluate(() => location.hash), '#utama', 'Hash rosak diabaikan');
    assert.equal(await p7.locator('.kad-sambung').count(), 0);
    assert.deepEqual(errors, [], 'Tiada ralat konsol (sambung membaca)');
    await ctx.close();
  }

  // Laras bahasa (GAYA.md): matan, terjemahan dan rujukan tidak berubah; tiada pola terlarang
  {
    const laras = require('./ruang-ilmu-laras.cjs');
    const ctx = await browser.newContext({ serviceWorkers: 'block', timezoneId: 'Asia/Kuala_Lumpur' });
    await ctx.route('https://fonts.googleapis.com/**', r => r.abort());
    const page = await ctx.newPage();
    await page.clock.setFixedTime(new Date('2026-11-27T09:00:00+08:00'));
    await page.goto(origin); await page.waitForTimeout(300);
    const { dilindungi, teks } = await page.evaluate(laras.kumpul);
    const simpanan = JSON.parse(require('node:fs').readFileSync(laras.FAIL_CAP_JARI, 'utf8'));
    const kini = laras.capJari(dilindungi);
    for (const [k, v] of Object.entries(simpanan)) assert.equal(kini[k], v, `Matan, terjemahan atau rujukan berubah dalam ${k}`);
    const isu = laras.semakTeks(teks);
    assert.deepEqual(isu, [], 'Laras bahasa ikut GAYA.md');
    // Teks UI pada halaman utama aplikasi (tanpa blok ayat/hadis yang dilindungi)
    for (const h of ['utama', 'baca', 'lihat', 'dengar', 'teroka', 'siri', 'laluan', 'kopi', 'ahli', 'profil', 'tentang', 'studio', 'troli', 'rehat']) {
      await page.goto(origin + '#' + h); await page.waitForTimeout(200);
      const t = await page.evaluate(() => { const b = document.body.cloneNode(true); b.querySelectorAll('.ayat, .ar, script, style').forEach(e => e.remove()); return b.innerText; });
      assert.deepEqual(laras.semakTeks(t.split('\n').map(x => [h, x])), [], `Laras UI pada #${h}`);
    }
    await ctx.close();
  }

  // Mod gelap, keadaan kosong (pengguna baharu) dan service worker
  {
    const ctx = await browser.newContext({ timezoneId: 'Asia/Kuala_Lumpur', colorScheme: 'dark', viewport: { width: 400, height: 860 } });
    await ctx.route('https://fonts.googleapis.com/**', r => r.abort());
    const page = await ctx.newPage(); const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.clock.setFixedTime(new Date('2026-11-27T09:00:00+08:00'));
    for (const h of ['siri', 's.tadabbur-al-mukminun', 'e.sifat-malu', 's.kenali-munafik', 's.kenali-kebenaran', 'e.buaian-pemikiran', 'e.kolonial-kapitalis-neoliberalisme', 'profil', 'studio']) {
      await page.goto(origin + '#' + h); await page.waitForTimeout(250);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0, `Limpahan mendatar (gelap) pada ${h}`);
      const [latar, teks] = await page.evaluate(() => [getComputedStyle(document.body).backgroundColor, getComputedStyle(document.querySelector('h1')).color]);
      assert.notEqual(latar, teks, `Teks kelihatan dalam mod gelap pada ${h}`);
    }
    if (shots) await page.screenshot({ path: `${shots}/gelap-siri.png`, fullPage: true });
    await page.goto(origin + '#siri'); await page.waitForTimeout(250);
    assert.match(await page.locator('.siri-kad').first().innerText(), /0\/15 selesai/, 'Keadaan kosong: tiada kemajuan');
    const cache = await page.evaluate(async () => {
      if (location.protocol !== 'https:') await navigator.serviceWorker.register('sw.js'); // app hanya mendaftar pada https
      const reg = await Promise.race([navigator.serviceWorker.ready, new Promise((_, gagal) => setTimeout(() => gagal(new Error('service worker tidak aktif')), 10000))]);
      const nama = (await caches.keys()).find(k => k.startsWith('ruang-ilmu-'));
      const c = await caches.open(nama);
      return { nama, siri: !!(await c.match('./siri.js')), alatas: !!(await c.match('./alatas.js')), tekno: !!(await c.match('./teknofeudalisme.js')), farabi: !!(await c.match('./al-farabi.js')), bisnes: !!(await c.match('./company-of-one.js')), aktif: !!reg.active };
    });
    assert.ok(cache.aktif && cache.siri && cache.alatas && cache.tekno && cache.farabi && cache.bisnes, `Service worker menyimpan kandungan siri untuk luar talian (${cache.nama})`);
    await ctx.setOffline(true);
    await page.goto(origin + '#e.company-of-one');
    await page.reload();
    await page.getByRole('heading', { name: 'Company of One', exact: true, level: 1 }).waitFor();
    await page.getByRole('heading', { name: 'Indeks naskhah asal', exact: true }).waitFor();
    assert.equal(await page.locator('#prosa .halaman-buku').count(), 209, 'Terjemahan penuh boleh dibaca luar talian');
    assert.deepEqual(errors, [], 'Tiada ralat konsol (gelap)');
    await ctx.close();
  }
  await browser.close();
  console.log('Ruang Ilmu: ujian asap lulus');
})().catch(e => { console.error(e); process.exit(1); });
