// KAZEPLAY Curatorial Manifesto, Color Psychology & Shape-Anatomy Engine v4.0 (`web/fine_art_corporate.js`)
// Registers all 33 original 12-Legends print-craft artworks from `web/fine_art_legends_art.js` into `KazeFineArt`
// AND delivers complete Brand Philosophy, Shape/Form Anatomy, Color Ecosystem (HEX/RGB/CMYK + Psychology),
// Typography Logic & Print Paper Spec for ALL 42 KAZEPLAY SKUs!
(function (root) {
  const FA = root.KazeFineArt;
  const LA = root.KazeLegendsArt;
  if (!FA) return;

  const HELV = '"Inter", "Plus Jakarta Sans", sans-serif';
  const SERIF = '"Instrument Serif", Georgia, serif';
  const MONO = '"JetBrains Mono", monospace';

  function hexToRgbCmyk(hex) {
    const h = String(hex || '#111111').replace('#', '').trim();
    const r = parseInt(h.slice(0, 2), 16) || 0;
    const g = parseInt(h.slice(2, 4), 16) || 0;
    const b = parseInt(h.slice(4, 6), 16) || 0;
    const rf = r / 255, gf = g / 255, bf = b / 255;
    const k = 1 - Math.max(rf, gf, bf);
    const c = k >= 1 ? 0 : Math.round(((1 - rf - k) / (1 - k)) * 100);
    const m = k >= 1 ? 0 : Math.round(((1 - gf - k) / (1 - k)) * 100);
    const y = k >= 1 ? 0 : Math.round(((1 - bf - k) / (1 - k)) * 100);
    return { hex: '#' + h.toUpperCase(), rgb: `${r}, ${g}, ${b}`, cmyk: `${c}/${m}/${y}/${Math.round(k * 100)}` };
  }

  // ==================== COMPLETE CURATORIAL MANIFESTO FOR ALL 42 SKUS ====================
  // Format per SKU:
  //   bg, lineage, philosophy, shapes: [[form, meaning], ...], colors: [[hex, name, psychology], ...], typography, paperRec
  const MANIFESTO_42 = {
    PACK_BRAND_KIT_UMKM: {
      bg: '#F4EFE6', lineage: 'Sintesis Orisinal — Prinsip Paul Rand × Thinking*Room',
      philosophy: 'Identitas UMKM yang cerdas tidak butuh ornamen rumit. Empat blok tinta primer yang saling mengunci membuktikan bahwa bisnis lokal bisa tampil setegas korporasi global.',
      shapes: [
        ['Monogram Split-Prism K', 'Dua bidang tajam yang bertemu di poros tengah — melambangkan pertemuan antara kualitas produk dan daya ingat pasar.'],
        ['Bingkai Bertingkat & Lingkaran Mata', 'Kesinambungan sistem identitas dari logo ke kartu nama dan kemasan, dengan titik pandang fokus audiens.'],
        ['Seperempat Busur Kompas & Segitiga Diagonal', 'Arah pertumbuhan usaha yang terukur serta keseimbangan antara seni (craft) dan penjualan (commerce).'],
      ],
      colors: [
        ['#F4EFE6', 'Raw Cotton', 'Kejujuran material kertas cetak dan ruang bernapas bagi mata.'],
        ['#141413', 'Archival Ink', 'Wibawa, ketegasan struktur, dan keabadian identitas.'],
        ['#B84224', 'Terracotta Sienna', 'Kehangatan tangan pengrajin lokal dan energi wirausaha.'],
        ['#1B4965', 'Mineral Blue', 'Kepercayaan korporat, stabilitas, dan kredibilitas B2B.'],
        ['#E3A82B', 'Warm Ochre', 'Optimisme, kecerdasan visual, dan sorotan perhatian instan.'],
      ],
      typography: 'Inter ExtraBold + JetBrains Mono — kejernihan Neo-Grotesk tahan lama.',
      paperRec: 'Uncoated Cotton 350gsm (Kartu Nama) + Matte Sticker Vinyl',
    },
    PACK_CV_ATS_PRO: {
      bg: '#F6F4EE', lineage: 'Sintesis Orisinal — Prinsip Massimo Vignelli × Nusae',
      philosophy: 'Perekrut HRD dan sistem ATS membaca CV dalam 6 detik. Disiplin tulang punggung vertikal dan garis ledger menghilangkan kebisingan visual sehingga prestasi kandidat langsung menonjol.',
      shapes: [
        ['Tulang Punggung Vertikal Gelap (Left Spine)', 'Jangkar struktural yang memisahkan metadata teknis dari narasi karier tanpa kotak-kotak sempit.'],
        ['Garis Ledger Merah 10px', 'Pemandu jalur baca mata (optical rail) menuju nama kandidat dan judul jabatan.'],
        ['Stempel Indeks Kotak [01][02][03]', 'Penanda urutan kronologis ketat yang memberi ritme arsitektural bersih dan mudah dipindai mesin ATS.'],
      ],
      colors: [
        ['#F6F4EE', 'Alabaster Stock', 'Kontras cetak ramah mata tanpa silau putih digital tajam.'],
        ['#161922', 'Deep Slate Ink', 'Otoritas intelektual dan ketenangan profesional eksekutif.'],
        ['#C42525', 'Crimson Ledger', 'Penanda fokus presisi pada pencapaian dan hierarki bagian.'],
      ],
      typography: 'Inter Bold/Regular + JetBrains Mono — 100% True-Text terbaca ATS.',
      paperRec: 'HVS / Concord Ultra-Smooth 100gsm A4 + Digital PDF True-Text',
    },
    PACK_PROPOSAL_SPONSOR: {
      bg: '#F4F1EA', lineage: 'Sintesis Orisinal — Prinsip Massimo Vignelli × TableSix',
      philosophy: 'Sponsor membeli kepastian hasil, bukan slide ramai. Pembagian horizon gelap-terang dan tiga kolom monolit menaikkan kepercayaan diri penawaran sejak halaman sampul.',
      shapes: [
        ['Blok Horizon Arang Atas', 'Panggung serius bagi pernyataan misi utama agar langsung menciptakan kesan eksekutif.'],
        ['Tiga Kolom Monolit Bertingkat', 'Representasi visual langsung eskalasi nilai (Audiens → Exposure → Sponsor ROI +284%) tanpa grafik 3D murahan.'],
        ['Garis Rambut Indeks Kanan', 'Menunjukkan keteraturan struktur 8 slide widescreen secara transparan.'],
      ],
      colors: [
        ['#121419', 'Obsidian Slate', 'Kredibilitas dewan direksi dan ketajaman presentasi strategis.'],
        ['#F4F1EA', 'Bone Paper', 'Kejernihan data dan ruang negatif lega bagi angka-angka kunci.'],
        ['#1D4ED8', 'Cobalt Trust', 'Integritas bisnis dan pertumbuhan audiens yang terukur.'],
        ['#D97706', 'Signal Ochre', 'Sorotan langsung pada puncak ROI (+284%) dan ajakan kemitraan.'],
      ],
      typography: 'Inter ExtraBold + JetBrains Mono — terbaca jelas di proyektor ruang rapat.',
      paperRec: '16:9 Widescreen PPTX/PDF + Art Carton 260gsm (Hardcopy Pitch)',
    },
    PACK_SHOPEE_TIKTOK_FRAME: {
      bg: '#F2BD1F', lineage: 'Sintesis Orisinal — Prinsip Paula Scher × Sciencewerk',
      philosophy: 'Di etalase marketplace yang padat, tipografi itu sendiri adalah arsitektur penarik klik. Bidang diagonal berenergi tinggi menghentikan jempol pembeli tanpa terlihat seperti stiker promo pasaran.',
      shapes: [
        ['Tiga Bidang Diagonal Bertumpuk', 'Kemiringan tajam menciptakan efek gerak cepat (flash momentum) yang menstimulasi keputusan beli spontan.'],
        ['Jendela Produk Panggung Kapur Besar (Kanan)', 'Panggung bersih 488×524px bergaya podium arsitektural — siap menampung foto produk seller utuh (Cover/Contain) tanpa tertutup teks.'],
        ['Bilah Garansi Hitam & Tipografi Diagonal', 'Menonjolkan pesan kepercayaan (Gratis Ongkir · Ori · COD) tepat di bawah produk agar klik checkout meningkat.'],
      ],
      colors: [
        ['#F2BD1F', 'Warm Saffron', 'Energi diskon instan dan keterbacaan tertinggi di layar HP kecil.'],
        ['#DF3C1F', 'Persimmon Vermilion', 'Urgensi promo terbatas (Flash Sale) yang menggugah aksi cepat.'],
        ['#111111', 'Carbon Black', 'Penyeimbang kontras ekstrem agar warna cerah tetap terasa mahal.'],
        ['#F7F4EC', 'Chalk White', 'Latar netral bersih yang menjaga keaslian warna produk etalase.'],
      ],
      typography: 'Anton Condensed + Inter ExtraBold — daya henti scroll dalam 0,2 detik.',
      paperRec: '1080×1080 Marketplace Digital Master (Shopee / TikTok / Tokopedia)',
    },
    PACK_PENSI_PEMUDA: {
      bg: '#CC331E', lineage: 'Sintesis Orisinal — Prinsip Saul Bass × Sciencewerk',
      philosophy: 'Festival musik anak muda harus terasa liar, hidup, dan organik — bukan kaku. Potongan kertas asimetris dan ritme gelombang suara menangkap getaran panggung live secara autentik.',
      shapes: [
        ['Blok Kertas Potong Asimetris', 'Tepi sedikit miring meniru potongan gunting tangan poster cetak analog — penuh energi pemberontakan kreatif.'],
        ['Corong Akustik & 4 Bilah Gelombang Suara', 'Simbol amplifikasi musik live dan detak bass panggung festival.'],
        ['Huruf Judul Bergoyang Organik', 'Kemiringan mikro per karakter menghidupkan irama musik bahkan dalam media diam.'],
      ],
      colors: [
        ['#CC331E', 'Signal Scarlet', 'Adrenalin panggung, gairah pemuda, dan keberanian berekspresi.'],
        ['#131211', 'Matte Ink Black', 'Bobot akustik, kontras dramatis, dan nuansa konser malam.'],
        ['#F3ECE0', 'Raw Newsprint', 'Kejujuran zine independen dan poster cetak jalanan.'],
        ['#F0B418', 'Cadmium Spotlight', 'Sorotan lampu panggung bagi informasi tiket presale.'],
      ],
      typography: 'Anton Cut-Lettering + Inter Bold — karisma poster konser legendaris.',
      paperRec: 'Art Paper 190gsm Matte / Risograph Print A3 & Digital Story 9:16',
    },
    PACK_BUDGET_PLANNER: {
      bg: '#EBE7DF', lineage: 'Sintesis Orisinal — Prinsip Dieter Rams × Nusae',
      philosophy: 'Mengatur keuangan sering memicu stres jika tampilannya penuh hiasan. Pendekatan instrumen fungsional jujur (less, but better) membuat arus kas terbaca setenang alat ukur presisi.',
      shapes: [
        ['Skala Proporsi Linear 50·30·20 + Garis Mistar', 'Menerjemahkan rumus keuangan menjadi perbandingan panjang nyata yang langsung dipahami otak tanpa berpikir keras.'],
        ['Matriks 30 Kotak Konsistensi', 'Visualisasi disiplin harian yang jujur dan terukur — satu kotak oranye menandai pencapaian hari aktif.'],
        ['Bingkai Garis Ukir Halus', 'Memberi ketertiban ruang layaknya lembar instrumen cetak Jerman.'],
      ],
      colors: [
        ['#EBE7DF', 'Limestone Chalk', 'Permukaan matte tenang yang menurunkan kecemasan saat mencatat uang.'],
        ['#191918', 'Graphite Charcoal', 'Kejelasan angka pokok dan disiplin struktur anggaran.'],
        ['#7A766E', 'Warm Stone', 'Hierarki sekunder yang lembut untuk pos gaya hidup (30%).'],
        ['#D9480F', 'Signal Vermilion', 'Satu-satunya titik aksen fungsional untuk target tabungan & investasi (20%).'],
      ],
      typography: 'Inter Bold/Regular — keterbacaan angka dan tabel tingkat instrumen.',
      paperRec: 'Bookpaper Cream 90gsm / HVS 100gsm A4 + Spreadsheet CSV Formula',
    },
    PACK_NYEPI_GALUNGAN: {
      bg: '#14213D', lineage: 'Sintesis Orisinal — Prinsip Herry Dim × Monez Bali × Thinking*Room',
      philosophy: 'Keheningan Catur Brata Penyepian bukan kehampaan, melainkan titik keseimbangan kosmos. Perpaduan ukiran arsitektur Bali dan cetak sablon Nusantara menghadirkan kehormatan budaya tanpa klise turistik.',
      shapes: [
        ['Lengkung Kubah Terakota', 'Ruang lindung kosmos dan kehangatan tanah Pulau Dewata.'],
        ['Siluet Candi Bentar Bertingkat', 'Gerbang suci keseimbangan dualitas (Rwa Bhineda) dalam tradisi arsitektur Bali.'],
        ['16 Pancaran Surya Majapahit & Kamboja 5 Kelopak', 'Cahaya pencerahan batin dan kesucian doa di tengah heningnya malam Nyepi.'],
      ],
      colors: [
        ['#14213D', 'Indigo Night', 'Keheningan langit malam Nyepi dan kedalaman refleksi batin.'],
        ['#C8553D', 'Bali Terracotta', 'Kehangatan bata merah candi dan akar bumi Nusantara.'],
        ['#EAB308', 'Turmeric Gold', 'Kesucian sinar surya, kemuliaan tradisi, dan cahaya kesadaran.'],
        ['#F4E8D1', 'Natural Lontar', 'Kejernihan daun lontar tempat aksara suci ditulis.'],
      ],
      typography: 'Instrument Serif Italic + Space Grotesk — harmoni puitis & modern.',
      paperRec: 'Natural Uncoated Textured Paper 280gsm + Digital Greeting',
    },
    PACK_RAMADHAN_2027: {
      bg: '#0D2B22', lineage: 'Sintesis Orisinal — Prinsip Thinking*Room × Herry Dim',
      philosophy: 'Ramadhan adalah perjalanan masuk ke dalam ruang hening menuju cahaya. Tiga lengkung mihrab bertingkat dan seberkas sinar fajar miring menghadirkan kekhusyukan tanpa kartun lentera pasaran.',
      shapes: [
        ['Tiga Lengkung Mihrab Bertingkat', 'Simbol tiga fase Ramadhan (rahmat, ampunan, pembebasan) yang membawa pandangan masuk ke pusat spiritual.'],
        ['Berkas Cahaya Miring Emas', 'Sinar fajar sahur yang membelah keheningan — simbol hidayah dan kehangatan berbagi hampers.'],
        ['Sabit Geometris & Garis Lot Vertikal', 'Keteguhan iman yang lurus dan kesederhanaan kalender hijriah.'],
      ],
      colors: [
        ['#0D2B22', 'Deep Cypress', 'Ketenangan taman spiritual dan wibawa tradisi Islam klasik.'],
        ['#D69F4C', 'Sandstone Gold', 'Kehangatan lentera senja berbuka dan kemewahan hampers.'],
        ['#F4EFE4', 'Alabaster Ivory', 'Kesucian niat dan keterbacaan bersih jadwal imsakiyah.'],
      ],
      typography: 'Instrument Serif Italic + Space Grotesk — khidmat dan berwibawa.',
      paperRec: 'Ivory Textured Linen 250gsm + Hangtag Hampers Foil Emas',
    },
    PACK_LEBARAN_2027: {
      bg: '#F5F0E5', lineage: 'Sintesis Orisinal — Prinsip Nusae × Paul Rand',
      philosophy: 'Ketupat adalah mahakarya geometri anyaman Nusantara yang melambangkan kerendahan hati dan ikatan silaturahmi. Mengabstraksinya ke konstruktivisme bersih menjadikan ucapan Idul Fitri segar & abadi.',
      shapes: [
        ['Belah Ketupat Anyaman 3×3 Interlocking', 'Simbol rajutan silaturahmi yang saling menguatkan dan kesempurnaan saling memaafkan.'],
        ['Inti Kotak Ivory di Pusat', 'Melambangkan hati yang kembali fitri, bersih, dan lapang di hari kemenangan.'],
        ['Dua Pita Ekor Vertikal', 'Kesinambungan tradisi Nusantara yang membumi.'],
      ],
      colors: [
        ['#F5F0E5', 'Warm Janur Ivory', 'Kesucian fitrah dan kehangatan pagi Lebaran bersama keluarga.'],
        ['#0E4D3B', 'Emerald Leaf', 'Kesegaran daun janur muda dan pembaruan kehidupan.'],
        ['#C9933B', 'Woven Brass', 'Kemuliaan hari raya dan bingkisan parcel istimewa.'],
        ['#7EA68C', 'Soft Sage', 'Keteduhan suasana maaf lahir dan batin.'],
      ],
      typography: 'Instrument Serif Italic + Inter Bold — hangat, ramah, tetap mewah.',
      paperRec: 'Cotton Cardstock 300gsm (Kartu Parcel & Amplop Lebaran)',
    },
    PACK_IMLEK_2027: {
      bg: '#8F1616', lineage: 'Sintesis Orisinal — Prinsip Saul Bass × Herry Dim',
      philosophy: 'Menghormati kemeriahan Tahun Baru Imlek tanpa klise naga murahan. Gerbang bulan (moon gate) dan siluet lampion bergaris presisi menyalurkan kemakmuran bergaya dinasti kontemporer.',
      shapes: [
        ['Lingkaran Moon Gate Kertas Beras', 'Simbol keutuhan keluarga, reuni harmonis, dan siklus keberuntungan baru.'],
        ['Rangka Lampion Elips Berlapis', 'Cahaya penuntun rezeki dan semangat perayaan yang terstruktur rapi.'],
        ['Stempel Hanko Persegi 2578', 'Pengesahan otentik ala cap tinta klasik kaligrafi Timur.'],
      ],
      colors: [
        ['#8F1616', 'Cinnabar Lacquer', 'Keberuntungan, kegembiraan, dan kemakmuran klasik Imperial.'],
        ['#EAB748', 'Burnished Gold', 'Kelimpahan rezeki dan kehormatan tradisi angpao.'],
        ['#F6EFE2', 'Rice Paper', 'Keseimbangan tenang agar merah pekat terasa elegan.'],
        ['#141010', 'Sumi Ink', 'Kedalaman aksen kaligrafi dan ketegasan siluet.'],
      ],
      typography: 'Instrument Serif Italic + Inter ExtraBold — kemewahan oriental modern.',
      paperRec: 'Red Dyed Cotton Stock 300gsm + Hot Foil Stamping Gold',
    },
    PACK_NEWYEAR_2027: {
      bg: '#0E0F12', lineage: 'Sintesis Orisinal — Prinsip Stefan Sagmeister × Massimo Vignelli',
      philosophy: 'Pergantian tahun adalah garis ambang tipis antara masa lalu dan masa depan. Angka raksasa 20/27 yang terbelah tepat di horizon tengah menciptakan ketegangan optis yang langsung berkesan.',
      shapes: [
        ['Angka Monumental 20 & 27 Terpisah Diagonal', 'Menangkap momen transisi dari bab lama menuju lompatan besar 2027.'],
        ['Garis Horizon Sampanye Tipis', 'Ambang tengah malam tepat pukul 00:00 — garis presisi awal babak baru.'],
        ['Titik Cahaya Pusat', 'Fokus resolusi dan mercusuar visi brand di tahun baru.'],
      ],
      colors: [
        ['#0E0F12', 'Midnight Obsidian', 'Keheningan detik pergantian tahun yang dramatis dan eksklusif.'],
        ['#DFB96B', 'Champagne Gold', 'Selebrasi berkelas, pencapaian, dan optimisme elegan.'],
        ['#F6F3EC', 'Chalk Ivory', 'Kejelasan niat baru yang tajam dan modern.'],
      ],
      typography: 'Anton Monumental + Instrument Serif Italic — kontras arsitektural & puitis.',
      paperRec: 'Matte Black Art Carton 300gsm + Spot UV / Gold Foil',
    },
    PACK_NATAL_YEAREND: {
      bg: '#0D261E', lineage: 'Sintesis Orisinal — Prinsip Paul Rand × Dieter Rams',
      philosophy: 'Mengganti dekorasi Natal kartun dengan tumpukan tiga segitiga pinus cut-paper gaya Nordik. Sederhana, hangat, dan langsung memberi citra butik internasional pada kartu hampers.',
      shapes: [
        ['Tiga Segitiga Pinus Bertumpuk', 'Abstraksi geometris pohon cemara yang melambangkan kehidupan abadi dan kehangatan keluarga.'],
        ['Tiga Titik Berry Merah Simetris', 'Aksen sukacita secukupnya — membuktikan sedikit warna merah jauh lebih kuat daripada penuh dekorasi.'],
        ['Bintang 8-Sinar Kertas Potong', 'Bintang penuntun damai di puncak komposisi.'],
      ],
      colors: [
        ['#0D261E', 'Deep Pine', 'Ketenangan hutan musim dingin dan kemewahan butik Eropa.'],
        ['#F5EFE4', 'Winter Ivory', 'Kemurnian damai Natal dan kejelasan ruang cetak.'],
        ['#D9A74A', 'Warm Brass', 'Kehangatan cahaya lilin dan kebersamaan akhir tahun.'],
        ['#B82924', 'Holly Berry', 'Percikan sukacita tradisional yang terkendali dan berkelas.'],
      ],
      typography: 'Instrument Serif Italic + Inter — hangat dan abadi.',
      paperRec: 'Textured Cotton 300gsm + Emboss / Foil Stamping',
    },
    PACK_DEEPAVALI_DIWALI: {
      bg: '#1F0E24', lineage: 'Sintesis Orisinal — Prinsip Monez × Milton Glaser',
      philosophy: 'Deepavali merayakan kemenangan cahaya ilmu atas kegelapan. Pelita Diya geometris dengan lingkaran pancaran marigold berlapis memancarkan martabat budaya yang hangat dan megah.',
      shapes: [
        ['Wadah Pelita Diya Setengah Lingkaran', 'Kestabilan tanah liat yang menopang api kehidupan dengan rendah hati.'],
        ['Lidah Api Tetesan Berlapis', 'Energi terang spiritual yang menyala tenang di pusat gelapnya malam.'],
        ['Tiga Lingkaran Konsentris Marigold', 'Gelombang kehangatan dan kebahagiaan yang menyebar ke sekeliling rumah.'],
      ],
      colors: [
        ['#1F0E24', 'Deep Aubergine', 'Kemuliaan malam perayaan yang mempertegas kilau api pelita.'],
        ['#F29F05', 'Marigold Saffron', 'Kemakmuran, kesucian, dan sukacita khas festival cahaya.'],
        ['#D93D1A', 'Flame Vermilion', 'Kehangatan energi hidup dan semangat perayaan.'],
        ['#FAF1DF', 'Warm Cream', 'Kecerahan inti cahaya yang lembut di mata.'],
      ],
      typography: 'Instrument Serif Italic + Space Grotesk — perpaduan tradisi dan modernitas.',
      paperRec: 'Mohawk Eggshell 270gsm Warm White',
    },
    PACK_WAISAK_VESAK: {
      bg: '#111D35', lineage: 'Sintesis Orisinal — Prinsip Herry Dim × Thinking*Room',
      philosophy: 'Terinspirasi keheningan candi Borobudur di bawah purnama Waisak. Siluet stupa lonceng berlubang berlian di atas kelopak teratai Padma menyalurkan ketenangan meditatif yang mendalam.',
      shapes: [
        ['Bulan Purnama Penuh', 'Simbol pencerahan sempurna dan kejernihan batin pada malam Tri Suci Waisak.'],
        ['Siluet Stupa Borobudur & Lubang Belah Ketupat', 'Monumen warisan Nusantara dengan jendela cahaya emas pencerahan di dalamnya.'],
        ['Tujuh Kelopak Teratai Padma', 'Kemurnian yang tumbuh mekar tenang di atas permukaan dunia.'],
      ],
      colors: [
        ['#111D35', 'Twilight Cobalt', 'Ketenangan langit senja Borobudur yang meditatif.'],
        ['#E8BC52', 'Lotus Gold', 'Cahaya kebijaksanaan dan lampion doa yang melangit.'],
        ['#D6B88C', 'Temple Sandstone', 'Tekstur batu andesit candi yang abadi.'],
        ['#F3EDE0', 'Moonlight Cream', 'Kedamaian dan kesejukan purnama.'],
      ],
      typography: 'Instrument Serif Italic + Space Grotesk — tenang dan agung.',
      paperRec: 'Matte Fine-Art Paper 250gsm',
    },
    PACK_PASKAH_EASTER: {
      bg: '#F7F3EA', lineage: 'Sintesis Orisinal — Prinsip Milton Glaser × Thinking*Room',
      philosophy: 'Paskah adalah fajar pembaruan dan pengharapan baru. Setengah matahari terbit yang ditembus tangkai bunga bakung putih tunggal menghadirkan puisi visual yang tenang dan menyentuh.',
      shapes: [
        ['Lengkung Kubah Fajar Stained-Glass 11 Sinar', 'Arsitektur jendela fajar dengan 11 berkas sinar emas oker — simbol kebangkitan, hari baru, dan cahaya pengharapan yang terbit pasti.'],
        ['Bunga Bakung Putih Berlapis & Tangkai Zaitun', 'Kemurnian, pembaruan jiwa, dan ketulusan kasih dalam siluet botani bergaya cetak sablon Milton Glaser.'],
        ['Pita Horizon Hijau Zaitun', 'Bumi yang damai dan menopang tumbuhnya kehidupan baru.'],
      ],
      colors: [
        ['#F7F3EA', 'Dawn Chalk', 'Kecerahan pagi hari yang bersih dan penuh damai.'],
        ['#E3B23C', 'Morning Ochre', 'Kehangatan sinar matahari terbit dan harapan baru.'],
        ['#2E4A3B', 'Olive Cypress', 'Kedamaian, kehidupan baru, dan keteduhan rohani.'],
        ['#C96543', 'Warm Terracotta', 'Sentuhan kemanusiaan dan kehangatan pelayanan.'],
      ],
      typography: 'Instrument Serif Italic + Inter ExtraBold — lembut sekaligus berwibawa.',
      paperRec: 'Warm Cotton Rag 300gsm',
    },
    PACK_IDUL_ADHA_SANTRI: {
      bg: '#F2ECE0', lineage: 'Sintesis Orisinal — Prinsip Nusae × Massimo Vignelli',
      philosophy: 'Bintang delapan Rub el Hizb — dua bujur sangkar yang saling berputar 45 derajat — menyimbolkan delapan penjuru keikhlasan, pembagian berkah qurban yang adil, dan keteguhan ilmu santri.',
      shapes: [
        ['Panel Galeri Hijau Cypress & 4 Ubin Sudut', 'Ruang suci berbingkai arsitektural yang menaungi seluruh informasi panitia dengan wibawa dan ketenangan.'],
        ['Oktagram Rub el Hizb 3 Lapis + Sabit Kuningan', 'Keseimbangan antara ibadah vertikal dan kepedulian sosial horizontal di 8 penjuru, berpusat pada sabit dan bintang 8-sinar keikhlasan.'],
      ],
      colors: [
        ['#F2ECE0', 'Archival Parchment', 'Kejernihan lembar kitab dan transparansi informasi panitia.'],
        ['#0F3829', 'Cypress Ink', 'Keteduhan masjid dan keteguhan tradisi pesantren.'],
        ['#B84323', 'Earth Terracotta', 'Keberanian berkurban dan kehangatan berbagi kepada sesama.'],
        ['#C79A4B', 'Heritage Brass', 'Kemuliaan hari raya Dzulhijjah.'],
      ],
      typography: 'Instrument Serif Italic + Inter Bold — khidmat dan sangat mudah dibaca.',
      paperRec: 'Art Paper 170gsm Matte (Poster A4 & Kupon Qurban)',
    },
    PACK_KARTINI_GURU_IBU: {
      bg: '#141E36', lineage: 'Sintesis Orisinal — Prinsip Monez × Thinking*Room',
      philosophy: 'Motif Batik Kawung melambangkan kesucian hati, pengendalian diri, dan sumber manfaat bagi sekitar — diterjemahkan ke grid geometris modern untuk menghormati Hari Kartini, Hari Guru, dan Hari Ibu.',
      shapes: [
        ['Teselasi 8 Modul Batik Kawung Modern', 'Empat kelopak simetris pada setiap kotak menyimbolkan empat penjuru kebaikan dan keteladanan perempuan serta pendidik.'],
        ['Lingkaran Inti Gelap di Setiap Poros', 'Keteguhan prinsip dan karakter yang memancar keluar menjadi cahaya ("Habis Gelap Terbitlah Terang").'],
      ],
      colors: [
        ['#141E36', 'Indigo Tenun', 'Kedalaman kebijaksanaan dan warisan kain tradisional Nusantara.'],
        ['#B56537', 'Sogan Copper', 'Kehangatan batik klasik Jawa dan kasih sayang tulus.'],
        ['#E0B45A', 'Gold Thread', 'Penghormatan tertinggi atas jasa perempuan, guru, dan ibu.'],
        ['#F4EFE4', 'Natural Bone', 'Kejelasan narasi dan keanggunan ruang baca.'],
      ],
      typography: 'Instrument Serif Italic + JetBrains Mono — anggun dan berwibawa.',
      paperRec: 'Fine Linen Paper 260gsm (Ucapan Instansi & Sekolah)',
    },
    PACK_VALENTINE_2027: {
      bg: '#F6EFE6', lineage: 'Sintesis Orisinal — Prinsip Milton Glaser × Paul Rand',
      philosophy: 'Menolak warna pink neon klise dengan pahatan ruang positif-negatif berbentuk hati-mawar dalam merah burgundy pekat — langsung mengangkat harga jual florist dan patisserie.',
      shapes: [
        ['Kelopak Hati-Mawar Silk-Screen Berlapis dalam Mat Gelap', 'Pertemuan kelopak coral dan burgundy pekat yang membentuk spiral mawar bergaya editorial Paris — elegan dan bebas kesan klise.'],
        ['Tangkai Emas & Sepasang Daun Botani', 'Keteguhan komitmen dan pertumbuhan kasih yang matang dan berkelas.'],
      ],
      colors: [
        ['#F6EFE6', 'Silk Alabaster', 'Kelembutan kertas surat cinta dan kemewahan butik bunga.'],
        ['#7A1424', 'Deep Burgundy', 'Gairah dewasa, romantisme mahal, dan kedalaman rasa.'],
        ['#D94E5A', 'Coral Rose', 'Kehangatan manis dan kelembutan kelopak mawar segar.'],
        ['#181314', 'Velvet Ink', 'Ketegasan editorial agar komposisi tetap tajam.'],
      ],
      typography: 'Instrument Serif Italic + Inter Bold — puitis bergaya Paris.',
      paperRec: 'Velvet Matte 300gsm + Blind Emboss',
    },
    PACK_UNDANGAN_NIKAH: {
      bg: '#F5F0E6', lineage: 'Sintesis Orisinal — Prinsip Thinking*Room × Stefan Sagmeister',
      philosophy: 'Dua lingkaran Vesica Piscis yang saling beririsan adalah simbol arsitektural tertua tentang pernikahan: dua pribadi utuh yang bertemu dan melahirkan satu pusat kehidupan baru bersama.',
      shapes: [
        ['Dua Lingkaran Vesica Piscis Beririsan', 'Mempelai tetap utuh sebagai individu sekaligus menyatu harmonis di ruang tengah bersama.'],
        ['Segel Lingkaran Emas & Simbol "&"', 'Ikatan janji sakral yang mengunci kedua lingkaran pada titik temu.'],
        ['Bingkai Garis Tipis Emas', 'Kehormatan tata krama surat undangan cetak kelas kerajaan.'],
      ],
      colors: [
        ['#F5F0E6', 'Handmade Cotton', 'Kesakralan kertas katun letterpress yang abadi disimpan tamu.'],
        ['#1A1816', 'Charcoal Print', 'Ketegasan informasi tanggal & lokasi yang elegan.'],
        ['#9C7A3C', 'Burnished Olive-Gold', 'Kemewahan hangat dan ikatan abadi tanpa kesan mencolok.'],
      ],
      typography: 'Instrument Serif Italic + JetBrains Mono — sakral, bersih, tak lekang waktu.',
      paperRec: 'Cotton Paper 350gsm Deckle Edge + Digital Web /u',
    },
    PACK_AQIQAH_KHITANAN: {
      bg: '#F4EFE4', lineage: 'Sintesis Orisinal — Prinsip Monez × Thinking*Room',
      philosophy: 'Kelahiran dan khitanan adalah doa bagi tumbuhnya generasi bersih. Tunas zaitun simetris yang bangkit dari buaian sabit emas memancarkan keteduhan doa keluarga.',
      shapes: [
        ['Kubah Lengkung Arsitektural & Busur Sabit Emas', 'Ruang lindung doa keluarga dan buaian kasih sayang yang menaungi langkah pertama sang anak.'],
        ['Enam Daun Zaitun Simetris & Bintang 8-Sinar', 'Pertumbuhan jiwa yang sehat, damai, dan penuh berkah (siap diganti foto bayi/anak langsung di Studio).'],
      ],
      colors: [
        ['#F4EFE4', 'Soft Linen', 'Kemurnian awal kehidupan dan kelembutan suasana syukuran.'],
        ['#2A5240', 'Botanical Sage', 'Pertumbuhan yang teduh, sehat, dan penuh keberkahan.'],
        ['#C99742', 'Warm Ochre', 'Kehangatan doa keluarga dan kemuliaan syukuran.'],
      ],
      typography: 'Instrument Serif Italic + Inter — lembut, ramah keluarga, tetap rapi.',
      paperRec: 'Concorde Ivory 220gsm / Sticker Box Nasi Chromo',
    },
    PACK_ULANG_TAHUN_PARTY: {
      bg: '#13141A', lineage: 'Sintesis Orisinal — Prinsip Paul Rand × Paula Scher',
      philosophy: 'Mengubah undangan ulang tahun dari balon kartun menjadi perayaan intimate soirée bergaya Art-Deco Vogue — gelas sampanye coupe geometris, letupan starburst, dan konfeti primer yang meriah sekaligus dewasa.',
      shapes: [
        ['Gelas Champagne Coupe Art-Deco & Bintang Starburst', 'Simbol selebrasi kedewasaan dan malam pesta intim yang ikonik, bersih, dan langsung menaikkan prestise acara.'],
        ['Konfeti Busur, Lingkaran & Segitiga Primer', 'Kegembiraan spontan ala visual wit Paul Rand — meriah tanpa terlihat berantakan.'],
      ],
      colors: [
        ['#13141A', 'Soirée Midnight', 'Atmosfer makan malam pesta malam yang intim dan bergaya.'],
        ['#E03E2D', 'Celebration Vermilion', 'Percikan kegembiraan dan semangat masa muda.'],
        ['#E8C568', 'Champagne Glow', 'Kemeriahan cahaya lilin dan momen spesial sekali setahun.'],
        ['#FAF7F0', 'Ivory Cream', 'Kejelasan detail waktu, tempat & dresscode tamu.'],
      ],
      typography: 'Instrument Serif Italic + JetBrains Mono — perayaan intim bergaya editorial.',
      paperRec: 'Ivory Pearl 260gsm / Digital Vertical Story 9:16',
    },
    PACK_WISUDA_GRAD: {
      bg: '#142A5C', lineage: 'Sintesis Orisinal — Prinsip Massimo Vignelli × Paul Rand',
      philosophy: 'Wisuda adalah puncak disiplin intelektual. Belah ketupat toga raksasa dan satu garis rumbai emas vertikal merayakan kelulusan dengan martabat akademik tingkat universitas dunia.',
      shapes: [
        ['Belah Ketupat Toga Monumental', 'Cakrawala ilmu luas yang membentang ke empat arah setelah kelulusan.'],
        ['Garis Rumbai Emas Vertikal', 'Pemindahan kuncir toga — momen simbolis peralihan dari mahasiswa menjadi sarjana.'],
      ],
      colors: [
        ['#142A5C', 'Academic Cobalt', 'Wibawa institusi pendidikan, kecerdasan, dan masa depan profesional.'],
        ['#F5F0E5', 'Diploma Parchment', 'Kertas ijazah resmi dan lembaran baru kehidupan.'],
        ['#DFAF42', 'Tassel Gold', 'Prestasi, kebanggaan keluarga, dan pencapaian cum laude.'],
      ],
      typography: 'Inter ExtraBold + Instrument Serif Italic — modern dan membanggakan.',
      paperRec: 'Fine Matte 260gsm + Hangtag Buket Wisuda',
    },
    PACK_WORKSHEET_ANAK: {
      bg: '#FAF5E8', lineage: 'Sintesis Orisinal — Prinsip Paul Rand × Milton Glaser',
      philosophy: 'Anak-anak berhak atas estetika buku bergambar terbaik sejak dini. Ilustrasi apel tersenyum dan burung geometris bergaya buku anak klasik abad pertengahan memicu imajinasi sekaligus melatih motorik menulis.',
      shapes: [
        ['Tiga Blok Primer (Apel · Huruf Aa · Burung)', 'Mengajarkan asosiasi objek–huruf–warna melalui bentuk ramah yang merangsang daya kenal visual anak.'],
        ['Jalur Garis Putus-Putus Tracing A–C', 'Panduan motorik nyata berstandar Montessori yang langsung siap dicetak di kertas A4.'],
      ],
      colors: [
        ['#FAF5E8', 'Warm Story Paper', 'Ramah mata anak, bebas silau, nyaman dicoret pensil warna.'],
        ['#D93829', 'Apple Red', 'Merangsang fokus awal dan keceriaan belajar.'],
        ['#1C64A8', 'Storybook Blue', 'Kejelasan batas garis panduan menulis.'],
        ['#F0B418', 'Sunshine Yellow', 'Rasa ingin tahu, tawa, dan energi positif.'],
        ['#237A4B', 'Meadow Green', 'Kesegaran alam dan keseimbangan visual.'],
      ],
      typography: 'Inter ExtraBold + Instrument Serif — huruf bulat terbuka ramah literasi anak.',
      paperRec: 'HVS 100gsm A4 (Lembar Kerja) / Art Carton 230gsm (Flashcard)',
    },
    PACK_STUDENT_PPT_CV: {
      bg: '#F5F4F0', lineage: 'Sintesis Orisinal — Prinsip Massimo Vignelli × Nusae',
      philosophy: 'Slide sidang skripsi yang menang bukan yang penuh animasi melayang, melainkan yang argumennya terbaca dalam 3 detik. Grid 4-kuadran dan diagram batang riset memancarkan kesiapan ilmiah di depan dosen penguji.',
      shapes: [
        ['Blok Judul Kobalt Kiri', 'Menahan fokus audiens pada tesis utama sejak slide pembuka.'],
        ['Empat Batang Progres Riset Bertingkat', 'Visualisasi lugas pertumbuhan data penelitian (+42%) tanpa dekorasi berlebihan.'],
        ['Matriks 4 Kuadran (Bab I – Hasil)', 'Peta jalan metodologi ilmiah yang terstruktur rapi.'],
      ],
      colors: [
        ['#F5F4F0', 'Nordic Paper', 'Kejernihan bacaan maksimal saat diproyeksikan di ruang sidang.'],
        ['#1A46B8', 'Academic Cobalt', 'Logika ilmiah, objektivitas riset, dan rasa percaya diri.'],
        ['#121316', 'Carbon Ink', 'Ketegasan struktur argumen dan data.'],
        ['#E59500', 'Signal Amber', 'Penanda fokus pada temuan utama dan simpulan.'],
      ],
      typography: 'Inter ExtraBold + JetBrains Mono — keterbacaan proyektor 16:9.',
      paperRec: '16:9 Widescreen PPTX + A4 CV Magang',
    },
    PACK_BIMBEL_WEBINAR: {
      bg: '#14161D', lineage: 'Sintesis Orisinal — Prinsip Dieter Rams × Sciencewerk',
      philosophy: 'Kerucut cahaya panggung kuliah Bauhaus yang menyapu ruang gelap menyimbolkan ilmu pengetahuan yang menerangi kebingungan — menaikkan kredibilitas penyelenggara webinar, bimbel & bootcamp.',
      shapes: [
        ['Kerucut Cahaya Oker Diagonal', 'Sorotan lampu kuliah yang mengarahkan mata ke jadwal live & materi utama.'],
        ['Pilar Biru & Segel Lingkaran Konsentris', 'Struktur kurikulum teruji dan sertifikat resmi yang diakui institusi.'],
      ],
      colors: [
        ['#14161D', 'Auditorium Charcoal', 'Suasana panggung seminar profesional dan fokus tinggi.'],
        ['#E3A72F', 'Spotlight Ochre', 'Pencerahan ilmu dan daya tarik pendaftar.'],
        ['#2563EB', 'Institute Blue', 'Kredibilitas akademik dan mutu pengajar.'],
        ['#F4EFE6', 'Chalk White', 'Kejelasan detail materi dan sertifikat.'],
      ],
      typography: 'Inter ExtraBold + JetBrains Mono — tegas untuk poster & Zoom 16:9.',
      paperRec: 'Art Paper 150gsm A3/A4 + 1920×1080 Zoom Virtual Background',
    },
    PACK_YOUTUBE_THUMBNAIL: {
      bg: '#0E0E10', lineage: 'Sintesis Orisinal — Prinsip Paula Scher × Stefan Sagmeister',
      philosophy: 'Di layar HP, thumbnail hanya punya 0,2 detik untuk menang klik. Kontras karbon–chartreuse dan panah tangga raksasa memadukan psikologi CTR tinggi dengan seni poster avant-garde.',
      shapes: [
        ['Pembelahan Diagonal Merah Sinyal', 'Ketegangan visual instan yang memisahkan angka awal (0) dengan lompatan hasil (10 Juta).'],
        ['Panah Tangga Geometris Naik', 'Arah pergerakan mata langsung ke puncak pertumbuhan — simbol hasil nyata bagi penonton.'],
      ],
      colors: [
        ['#0E0E10', 'Studio Carbon', 'Membuat teks raksasa meledak kontras di tema gelap maupun terang YouTube.'],
        ['#C8F526', 'Acid Chartreuse', 'Warna sinyal pertumbuhan dengan daya tangkap retina tercepat di feed video.'],
        ['#E62E2D', 'Broadcast Red', 'Energi urgensi dan karakter kuat ekosistem YouTube.'],
        ['#FAF9F5', 'Crisp White', 'Keterbacaan judul instan dari jarak pandang jauh.'],
      ],
      typography: 'Anton Condensed Extra-Large — 2–3 kata kunci terbaca dalam sekejap.',
      paperRec: '1280×720 / 1920×1080 Digital sRGB High-Contrast',
    },
    PACK_ESPORTS_TOURNEY: {
      bg: '#0E0F13', lineage: 'Sintesis Orisinal — Prinsip Saul Bass × Sciencewerk',
      philosophy: 'Pecahan kertas bersudut tajam (angular shards) dan petir hitam menangkap ketegangan arena turnamen sekelas liga dunia — gagah, agresif, tapi tetap rapi secara tipografi broadcast.',
      shapes: [
        ['Dua Pecahan Arena Bertabrakan (Merah & Kapur)', 'Konfrontasi dua tim finalis yang bertarung memperebutkan tahta juara.'],
        ['Kilatan Petir Hitam & Garis Bagan Bracket', 'Kecepatan refleks pertandingan dan jalur sistem gugur 32 tim.'],
      ],
      colors: [
        ['#0E0F13', 'Arena Obsidian', 'Atmosfer stadion gelap yang memusatkan fokus ke laga utama.'],
        ['#DC1E32', 'Arena Crimson', 'Semangat kompetisi, adrenalin pertandingan, dan jiwa juara.'],
        ['#F5F2EB', 'Chalk Contrast', 'Kejelasan nama tim, hadiah, dan struktur bracket.'],
      ],
      typography: 'Anton Cut-Lettering + Inter Bold — agresif berstandar broadcast MPL/VCT.',
      paperRec: 'Digital 1080p Broadcast HUD & Flexi Banner Turnamen',
    },
    PACK_OTOMOTIF_BENGKEL: {
      bg: '#181A1F', lineage: 'Sintesis Orisinal — Prinsip Dieter Rams × Saul Bass',
      philosophy: 'Pemilik kendaraan mencari mekanik yang presisi dan jujur. Roda gigi 12-gigi dan grafik takometer RPM menghadirkan wibawa rekayasa teknis Jerman pada promosi bengkel & auto detailing.',
      shapes: [
        ['Roda Gigi 12-Gigi Presisi dengan Poros Oranye', 'Simbol ketepatan mekanis, perawatan berkala, dan performa mesin sehat.'],
        ['8 Batang Takometer RPM Bertingkat', 'Akselerasi tenaga kendaraan — dua batang merah/oranye menandai performa puncak (redline).'],
      ],
      colors: [
        ['#181A1F', 'Gunmetal Steel', 'Ketangguhan logam mesin dan atmosfer bengkel modern bersih.'],
        ['#EDEAE2', 'Technical Chalk', 'Kejelasan daftar servis & harga tanpa membingungkan pelanggan.'],
        ['#E85012', 'Racing Orange', 'Energi performa tinggi, akselerasi, dan titik inspeksi penting.'],
      ],
      typography: 'Inter ExtraBold + JetBrains Mono — terasa seperti buku manual pabrikan Jerman.',
      paperRec: 'Satin Metallic Coated 260gsm / Poster Pricelist A3',
    },
    PACK_BARBER_DISTRO: {
      bg: '#141517', lineage: 'Sintesis Orisinal — Prinsip Dieter Rams × Thinking*Room',
      philosophy: 'Menjauh dari garis barber-pole pasaran menuju ketenangan apotek & atelier cukur Tokyo. Ritme gigi sisir paralel dan gunting silang dengan poros kuningan menunjukkan ketelitian tukang cukur artisan.',
      shapes: [
        ['Siluet Sisir Paralel 11-Gigi', 'Ritme ketelitian garis potong rambut yang presisi milimeter demi milimeter.'],
        ['Bilah Gunting Menyilang & Titik Poros Kuningan', 'Keahlian tangan pengrajin (craftsmanship) yang menjadi inti layanan barbershop premium.'],
      ],
      colors: [
        ['#141517', 'Slate Charcoal', 'Maskulinitas tenang, bersih, dan atmosfer atelier cukur modern.'],
        ['#EFEAE0', 'Warm Bone', 'Kejelasan daftar harga dan kontras elegan di cermin salon.'],
        ['#C99D52', 'Atelier Brass', 'Sentuhan baja & kuningan alat cukur kelas profesional.'],
      ],
      typography: 'Instrument Serif Italic + JetBrains Mono — rapi ala katalog Tokyo.',
      paperRec: 'Uncoated Charcoal Stock 300gsm / Frame Pricelist Dinding',
    },
    PACK_PROPERTI_KOS: {
      bg: '#122620', lineage: 'Sintesis Orisinal — Prinsip Massimo Vignelli × Nusae',
      philosophy: 'Brosur hunian & kost eksklusif harus terasa seperti makalah arsitektur, bukan selebaran tempel tiang. Elevasi fasad modernis Bauhaus dengan atap kantilever dan pantulan air langsung mengangkat nilai sewa.',
      shapes: [
        ['Lempeng Atap Kantilever & Blok Ruang Bertingkat', 'Proporsi arsitektur modernis yang memancarkan kenyamanan, sirkulasi cahaya, dan tata ruang lapang.'],
        ['Garis Pantulan Air Horizontal', 'Ketenangan lingkungan hunian tempat penghuni pulang beristirahat.'],
      ],
      colors: [
        ['#122620', 'Pine Slate', 'Keteduhan hunian asri, privasi, dan nilai investasi properti tinggi.'],
        ['#F3EFE6', 'Limestone Cream', 'Kejujuran material beton terang dan kebersihan kamar.'],
        ['#C89B54', 'Architectural Brass', 'Kemewahan detail interior dan fasilitas eksklusif.'],
        ['#528273', 'Pool Sage', 'Kesegaran udara dan ketenangan suasana tempat tinggal.'],
      ],
      typography: 'Instrument Serif Italic + Inter — sekelas majalah Architectural Digest.',
      paperRec: 'Art Paper 190gsm Matte Folded Brochure + Digital WA Catalog',
    },
    PACK_AGENCY_WHITELABEL: {
      bg: '#111215', lineage: 'Sintesis Orisinal — Prinsip Dieter Rams × TableSix',
      philosophy: 'Agensi butuh infrastruktur belakang layar yang tak pernah mencuri panggung kliennya. Tiga lempeng arsitektural bertingkat tanpa logo pihak ketiga mencerminkan otoritas penuh studionya sendiri.',
      shapes: [
        ['Tiga Lempeng Monolit Bertingkat (/u · /m · PDF)', 'Tiga pilar layanan siap jual agensi yang berdiri kokoh bertumpuk — seluruhnya 100% atas nama studio pemegang lisensi.'],
        ['Garis Tajam Atas Emas', 'Batas mutu komersial B2B tanpa kompromi watermark.'],
      ],
      colors: [
        ['#111215', 'Executive Obsidian', 'Kerahasiaan white-label dan kewibawaan agensi profesional.'],
        ['#D8D4CA', 'Matte Titanium', 'Ketahanan sistem kerja dan kejelasan deliverables klien.'],
        ['#D4A94E', 'Signal Gold', 'Margin profit tinggi dan status lisensi komersial penuh.'],
      ],
      typography: 'Inter ExtraBold + Instrument Serif + JetBrains Mono — presisi B2B.',
      paperRec: 'Digital White-Label License · Cross-Device Unlimited Client Delivery',
    },
    PACK_SULTAN_ALL_ACCESS: {
      bg: '#0A241A', lineage: 'Sintesis Orisinal — Prinsip Paul Rand × Massimo Vignelli',
      philosophy: 'Satu kunci tunggal untuk membuka seluruh galeri kreasi tanpa rasa khawatir biaya tersembunyi. Empat pilar angka raksasa disatukan palang kunci horizontal menunjukkan nilai besar dalam sekali pandang.',
      shapes: [
        ['Empat Pilar Angka (42+ · 9 · 4 · 30)', 'Transparansi mutlak seluruh ekosistem yang terbuka — nol janji samar.'],
        ['Palang Kunci Master Horizontal', 'Bentuk kunci geometris ikonik yang menghubungkan keempat pilar menjadi satu akses tunggal.'],
      ],
      colors: [
        ['#0A241A', 'Emerald Vault', 'Kekayaan katalog dan keamanan brankas aset digital.'],
        ['#E6B33D', 'Master Key Gold', 'Nilai eksklusif dan akses penuh lintas perangkat.'],
        ['#D9381E', 'Signal Vermilion', 'Sorotan nilai hemat 94% dibanding pembelian satuan.'],
        ['#F5F1E8', 'Vault Ivory', 'Kejujuran skema tanpa langganan auto-debit.'],
      ],
      typography: 'Anton Numerals + Inter ExtraBold + Instrument Serif — tegas & meyakinkan.',
      paperRec: 'Digital Pro Pass 30 Hari · Aktivasi Instan QRIS',
    },
    PACK_FREE_STARTER: {
      bg: '#F4EFE4', lineage: 'Sintesis Orisinal — Prinsip Paul Rand × Massimo Vignelli',
      philosophy: 'Kepercayaan dibangun dengan bukti nyata, bukan janji. Angka "00" dan triad bentuk dasar (Lingkaran, Segitiga, Persegi) mengajak siapa pun menguji langsung kejujuran standar desain KAZEPLAY secara gratis.',
      shapes: [
        ['Blok Nomor Arsip "00"', 'Titik nol perjalanan kreatif — terbuka untuk semua orang tanpa syarat login maupun bayar.'],
        ['Triad Bentuk Dasar (Lingkaran · Segitiga · Batang)', 'Tiga elemen fundamental seluruh seni rupa dan desain grafis modern (Bauhaus / Rand).'],
      ],
      colors: [
        ['#F4EFE4', 'Open Archive Cream', 'Sambutan hangat, jujur, dan tanpa hambatan.'],
        ['#103A2B', 'Studio Forest', 'Kematangan craft dan komitmen mutu bebas watermark.'],
        ['#C84B28', 'Terracotta Spark', 'Percikan keberanian untuk mulai berkarya sekarang.'],
        ['#E3A82B', 'Compass Ochre', 'Optimisme eksperimen kreatif.'],
      ],
      typography: 'Anton + Inter ExtraBold — ramah, tegas, dan transparan.',
      paperRec: 'Free Open Specimen · Export PNG HD & Canva .PPTX Rp 0',
    },

    // --- 9 TIER A EXISTING MASTERPIECES (COMPLETE SHAPE & COLOR MANIFESTO!) ---
    PACK_UMKM_CAFE: {
      bg: '#F5EFE6', lineage: 'Sintesis Orisinal — Prinsip Thinking*Room × Kyoto Editorial',
      philosophy: 'Kopi artisan dinikmati perlahan; daftar menunya pun harus memberi ruang tenang bagi mata. Foto cangkir dalam jendela lengkung dan daftar harga rapi langsung menaikkan persepsi cita rasa seduhan.',
      shapes: [
        ['Jendela Lengkung Arsitektural (Arch Frame)', 'Membingkai foto kopi hangat layaknya jendela kedai slow-bar Kyoto.'],
        ['Blok Tabel Menu Kontras Gelap', 'Memudahkan pelanggan memindai nama minuman & harga dalam 2 detik di meja kasir.'],
      ],
      colors: [
        ['#F5EFE6', 'Oat Paper', 'Kehangatan susu, kertas menu natural, dan suasana santai kedai.'],
        ['#161311', 'Espresso Roast', 'Kedalaman aroma kopi sangrai dan ketajaman bacaan menu.'],
        ['#9A7640', 'Crema Brass', 'Sentuhan crema espresso dan kualitas biji pilihan.'],
      ],
      typography: 'Instrument Serif Italic + Plus Jakarta Sans — hangat dan artisan.',
      paperRec: 'Uncoated Natural Kraft / Cotton 260gsm (Menu Meja & Stand)',
    },
    PACK_BEAUTY_SKINCARE: {
      bg: '#F6F1EA', lineage: 'Sintesis Orisinal — Prinsip Dieter Rams × Aesop Editorial',
      philosophy: 'Perawatan kulit adalah ritual klinis sekaligus sensorik. Garis botani halus, daftar perawatan bersih, dan jendela botol kaca di atas batu alam memancarkan kemurnian formula.',
      shapes: [
        ['Bingkai Oval Kapsul', 'Menyerupai siluet cermin meja rias dan bentuk organik batu spa alami.'],
        ['Garis Tabel Perawatan Tipis', 'Kejujuran daftar layanan klinis yang rapi dan menenangkan.'],
      ],
      colors: [
        ['#F6F1EA', 'Porcelain Cream', 'Kebersihan kulit sehat, ketenangan klinik, dan kemurnian bahan.'],
        ['#9A6B52', 'Botanical Clay', 'Kehangatan alami ekstrak tumbuhan dan warna kulit manusia.'],
        ['#1C1917', 'Mineral Ink', 'Kepercayaan medis dan ketepatan formulasi.'],
      ],
      typography: 'Instrument Serif + Plus Jakarta Sans — lembut namun presisi.',
      paperRec: 'Textured Matte 300gsm + Blind Emboss (Katalog Klinik & Treatment)',
    },
    PACK_HARBOLNAS_SALE: {
      bg: '#0B0B0D', lineage: 'Sintesis Orisinal — Prinsip Paula Scher × Studio Dumbar',
      philosophy: 'Ritme pengulangan angka 70% bertingkat dan tiket barcode arsip menciptakan urgensi belanja luar biasa tinggi tanpa jatuh ke estetika diskon pasar yang murahan.',
      shapes: [
        ['Pengulangan Vertikal 70% / 70% / 70%', 'Efek gema kinetik yang mengunci perhatian audiens pada besarnya potongan harga.'],
        ['Kartu Tiket Barcode 11.11 / 12.12', 'Rasa edisi terbatas (limited drop) layaknya rilisan merek streetwear dunia.'],
      ],
      colors: [
        ['#0B0B0D', 'Drop Obsidian', 'Kontras ekstrem yang mengangkat prestise promo besar.'],
        ['#E63222', 'Signal Scarlet', 'Pemicu aksi belanja cepat dan penanda potongan harga.'],
        ['#F4F0E6', 'Ticket Ivory', 'Kejelasan kode tanggal kampanye dan barcode.'],
      ],
      typography: 'Plus Jakarta Sans Heavy + Instrument Serif Italic — ritme kinetik modern.',
      paperRec: 'High-Contrast Digital Feed/Story + Gloss Art Paper 190gsm',
    },
    PACK_MERDEKA_82: {
      bg: '#F5F2EB', lineage: 'Sintesis Orisinal — Prinsip Paula Scher × Konstruktivisme Nusantara',
      philosophy: 'Merayakan HUT RI ke-82 dengan bahasa poster museum konstruktivis — garis merah-putih berkibar tegas, kolom vertikal Republik Indonesia, dan angka 82 monumental penuh kebanggaan.',
      shapes: [
        ['Lima Bilah Garis Berkibar Merah-Hitam', 'Simbol lima sila Pancasila dan kibaran bendera yang dinamis.'],
        ['Pita Vertikal Merah Tepi Kiri', 'Tiang bendera tipografis yang menegakkan marwah Republik Indonesia.'],
        ['Blok Angka 82 Kontras Tinggi', 'Penanda usia kemerdekaan yang gagah terlihat dari jarak jauh di baliho & gang RT.'],
      ],
      colors: [
        ['#F5F2EB', 'Kemerdekaan Ivory', 'Kesucian niat perjuangan dan kejelasan poster cetak.'],
        ['#C81E1E', 'Merah Pusaka', 'Keberanian, semangat gotong-royong, dan energi lomba 17 Agustus.'],
        ['#0E0E10', 'Ink Black', 'Ketegasan sejarah dan struktur poster berstandar pameran.'],
      ],
      typography: 'Plus Jakarta Sans Heavy — lantang, gagah, dan membangkitkan semangat.',
      paperRec: 'Poster A3/A4 Art Paper 190gsm & Spanduk Flexi Outdoor',
    },
    PACK_MEDIA_KIT_INFLUENCER: {
      bg: '#0E0E10', lineage: 'Sintesis Orisinal — Prinsip Massimo Vignelli × Editorial Talent Deck',
      philosophy: 'Brand besar membayar mahal kreator yang datang membawa data rapi. Bingkai lingkaran panggung dan tabel metrik bersih langsung memosisikan kreator sebagai mitra kampanye profesional.',
      shapes: [
        ['Bingkai Lingkaran Spotlight Panggung', 'Memusatkan persona kreator layaknya sorotan lensa kamera dokumenter.'],
        ['Bilah Metrik Horizontal (Reach & ER%)', 'Menyajikan performa audiens secara objektif dan cepat dibaca tim marketing brand.'],
      ],
      colors: [
        ['#0E0E10', 'Backstage Black', 'Kemewahan dunia editorial dan panggung hiburan.'],
        ['#D4B886', 'Talent Brass', 'Nilai eksklusif rate card dan standar kolaborasi premium.'],
        ['#FAF9F6', 'Editorial White', 'Kejelasan angka statistik dan paket endorse.'],
      ],
      typography: 'Instrument Serif + JetBrains Mono — berkarisma sekaligus berbasis data.',
      paperRec: 'Interactive PDF A4 & 16:9 Brand Pitch Deck',
    },
    PACK_WEB_UMKM_CAFE: {
      bg: '#FAF9F6', lineage: 'Sintesis Orisinal — Prinsip Dieter Rams × Editorial Commerce Web',
      philosophy: 'Website order WhatsApp tanpa biaya bulanan yang mengedepankan kejujuran foto menu, daftar harga lega, dan tombol pesan 1-klik.',
      shapes: [['Grid Split 2-Kolom Editorial', 'Memisahkan narasi kedai dengan foto menu secara seimbang di layar laptop maupun HP.']],
      colors: [['#FAF9F6', 'Paper White', 'Bersih dan menggugah selera.'], ['#0E0E10', 'Roast Ink', 'Ketegasan tombol order.'], ['#9A7640', 'Warm Gold', 'Aksen artisan.']],
      typography: 'Instrument Serif + Plus Jakarta Sans — ringan dan cepat dimuat.',
      paperRec: 'Responsive HTML/CSS/JS · Gratis Hosting Selamanya',
    },
    PACK_WEB_PORTFOLIO_EVENT: {
      bg: '#FAF9F6', lineage: 'Sintesis Orisinal — Prinsip Thinking*Room × Awwwards Editorial',
      philosophy: 'Dua website utuh (Portofolio Galeri + Undangan RSVP) yang membiarkan karya dan momen berbicara lewat ruang putih lapang.',
      shapes: [['Tiga Kolom Galeri Proporsi 3:4', 'Menampilkan karya visual tanpa terpotong dengan ritme pameran seni.']],
      colors: [['#FAF9F6', 'Gallery Wall', 'Latar museum netral.'], ['#141416', 'Curator Ink', 'Ketajaman judul.'], ['#9A7640', 'Exhibition Gold', 'Penanda interaktif.']],
      typography: 'Instrument Serif + Plus Jakarta Sans — berkelas untuk personal branding.',
      paperRec: 'Responsive HTML/CSS/JS · Gratis Hosting Selamanya',
    },
    PACK_WEB_ESPORTS_HUB: {
      bg: '#09090B', lineage: 'Sintesis Orisinal — Prinsip Sciencewerk × Broadcast Portal',
      philosophy: 'Portal turnamen responsif kontras tinggi dengan struktur jadwal, total hadiah, dan pendaftaran tim yang cepat dipindai gamer.',
      shapes: [['Grid Kartu Hadiah & Slot 3-Kolom', 'Menyoroti informasi paling dicari peserta turnamen di detik pertama.']],
      colors: [['#09090B', 'Stadium Black', 'Fokus tinggi di layar gelap.'], ['#DC2626', 'Match Crimson', 'Energi pertandingan.'], ['#FAF9F6', 'HUD White', 'Kejelasan data bracket.']],
      typography: 'Syne + Plus Jakarta Sans — tegas khas broadcast esports.',
      paperRec: 'Responsive HTML/CSS/JS · Gratis Hosting Selamanya',
    },
    PACK_WEB_LINK_BIO: {
      bg: '#F3EFE6', lineage: 'Sintesis Orisinal — Prinsip Dieter Rams × Swiss Mobile Utility',
      philosophy: 'Pengganti Linktree berbayar yang tampil elegan seperti kartu nama digital arsitektural — kendali penuh atas warna brand dan tombol WA/Shopee.',
      shapes: [['Kartu Monolit Mobile Tunggal', 'Memusatkan perhatian pengunjung media sosial tepat pada daftar tautan aksi utama.']],
      colors: [['#F3EFE6', 'Cotton Ground', 'Bersih dan ramah mata.'], ['#0E0E10', 'Obsidian Card', 'Kontras mewah untuk tautan utama.'], ['#9A7640', 'Monogram Gold', 'Identitas eksklusif pemilik akun.']],
      typography: 'Instrument Serif + JetBrains Mono — instan terasa premium.',
      paperRec: 'Mobile-First HTML · Gratis Hosting Selamanya',
    },
  };

  // Native Architectural Photo Slots (normalized 0..1 of 1080x1080 stage) — matches fine_art_legends_art.js 1-to-1!
  const LEGENDS_PHOTO_SLOTS = {
    PACK_SHOPEE_TIKTOK_FRAME: { x: 554 / 1080, y: 54 / 1080, w: 456 / 1080, h: 504 / 1080, geom: 'rect' },
    PACK_YOUTUBE_THUMBNAIL:   { x: 486 / 1080, y: 34 / 1080, w: 552 / 1080, h: 592 / 1080, geom: 'rect' },
    PACK_UNDANGAN_NIKAH:      { x: 358 / 1080, y: 154 / 1080, w: 364 / 1080, h: 444 / 1080, geom: 'round2SameRect' },
    PACK_AQIQAH_KHITANAN:     { x: 366 / 1080, y: 214 / 1080, w: 348 / 1080, h: 348 / 1080, geom: 'ellipse' },
    PACK_ULANG_TAHUN_PARTY:   { x: 332 / 1080, y: 140 / 1080, w: 416 / 1080, h: 490 / 1080, geom: 'rect' },
    PACK_WISUDA_GRAD:         { x: 84 / 1080,  y: 130 / 1080, w: 472 / 1080, h: 490 / 1080, geom: 'rect' },
    PACK_BIMBEL_WEBINAR:      { x: 694 / 1080, y: 194 / 1080, w: 284 / 1080, h: 284 / 1080, geom: 'ellipse' },
    PACK_PROPERTI_KOS:        { x: 72 / 1080,  y: 160 / 1080, w: 936 / 1080, h: 354 / 1080, geom: 'rect' },
    PACK_BARBER_DISTRO:       { x: 84 / 1080,  y: 84 / 1080,  w: 400 / 1080, h: 554 / 1080, geom: 'rect' },
    PACK_OTOMOTIF_BENGKEL:    { x: 84 / 1080,  y: 84 / 1080,  w: 912 / 1080, h: 496 / 1080, geom: 'rect' },
    PACK_PENSI_PEMUDA:        { x: 568 / 1080, y: 96 / 1080,  w: 430 / 1080, h: 474 / 1080, geom: 'rect' },
    PACK_ESPORTS_TOURNEY:     { x: 40 / 1080,  y: 82 / 1080,  w: 672 / 1080, h: 452 / 1080, geom: 'rect' },
    PACK_BRAND_KIT_UMKM:      { x: 84 / 1080,  y: 84 / 1080,  w: 412 / 1080, h: 422 / 1080, geom: 'rect' },
    PACK_CV_ATS_PRO:          { x: 58 / 1080,  y: 470 / 1080, w: 180 / 1080, h: 220 / 1080, geom: 'rect' },
    PACK_RAMADHAN_2027:       { x: 324 / 1080, y: 286 / 1080, w: 432 / 1080, h: 522 / 1080, geom: 'round2SameRect' },
    PACK_IMLEK_2027:          { x: 226 / 1080, y: 110 / 1080, w: 628 / 1080, h: 628 / 1080, geom: 'ellipse' },
    PACK_FREE_STARTER:        { x: 84 / 1080,  y: 130 / 1080, w: 440 / 1080, h: 388 / 1080, geom: 'rect' },
  };

  // ==================== EXACT 1-TO-1 CANVA EDITABLE LAYERS FOR ALL 33 LEGENDS SKUS ====================
  // Mirrors EVERY SINGLE pixel coordinate, font, size (`px1080`), alignment, color, backing bar & cleared-field behavior
  // of `web/fine_art_legends_art.js` so exporting to Canva .PPTX / .SVG NEVER shifts, loses text, or re-adds deleted text!
  const L_PICK = (v, fb) => (v === undefined || v === null ? fb : String(v).trim());
  const L_HEX = (h, fb) => String(h || fb || '141413').replace('#', '').trim().toUpperCase();
  const L_ACC = (cfg, defHex) => L_HEX((cfg && cfg.accentTouched && cfg.accent) ? cfg.accent : defHex, defHex);
  const L_SPLIT2 = (raw, fb1, fb2) => {
    if (raw === undefined || raw === null) return [fb1, fb2];
    const s = String(raw).trim();
    if (!s) return ['', ''];
    if (s.includes('\n')) {
      const p = s.split(/\n+/).map((x) => x.trim()).filter(Boolean);
      return [p[0] || '', p.slice(1).join(' ') || ''];
    }
    const w = s.split(/\s+/).filter(Boolean);
    if (w.length <= 1) return [s, ''];
    const mid = Math.ceil(w.length / 2);
    return [w.slice(0, mid).join(' '), w.slice(mid).join(' ')];
  };
  const L_LIST = (raw, fb) => {
    if (raw === undefined || raw === null) return fb;
    const t = String(raw).trim();
    if (!t) return [];
    return t.split(/\s*[•\n]\s*/).map((s) => s.trim()).filter(Boolean);
  };
  const L_PRICES = (raw, fb) => {
    if (raw === undefined || raw === null) return fb;
    const t = String(raw).trim();
    if (!t) return [];
    return t.split(/\s*[•\n]\s*/).map((p) => {
      if (p.includes('|')) {
        const [k, v] = p.split('|').map((x) => x.trim());
        return [k.toUpperCase(), (v || '').toUpperCase()];
      }
      return [p.toUpperCase(), ''];
    }).filter(([k]) => Boolean(k));
  };
  const L_EST_FIT = (text, maxW, maxPx, minPx, factor) => {
    const len = Math.max(1, String(text || '').length);
    const est = Math.floor(maxW / (len * (factor || 0.56)));
    return Math.max(minPx, Math.min(maxPx, est));
  };

  function makeLayerBuilder() {
    const out = [];
    const rect = (x, y, w, h, fill, alpha, stroke, strokeW, rotDeg) => {
      out.push({
        kind: 'rect',
        x: x / 1080, y: y / 1080, w: w / 1080, h: Math.max(1.5, h) / 1080,
        fill: fill ? L_HEX(fill) : '', alpha: alpha == null ? 1 : alpha,
        stroke: stroke ? L_HEX(stroke) : '', strokeW: strokeW || 1.2, rotDeg: rotDeg || 0,
      });
    };
    const txt = (x, y, w, h, text, o) => {
      const s = String(text == null ? '' : text).trim();
      if (!s) return;
      const opt = o || {};
      out.push({
        kind: 'text',
        x: x / 1080, y: y / 1080, w: w / 1080, h: h / 1080,
        text: s,
        font: opt.font || 'Inter',
        px1080: opt.px || 24,
        color: L_HEX(opt.color, '141413'),
        bold: Boolean(opt.bold),
        italic: Boolean(opt.italic),
        align: opt.align || 'left',
        valign: opt.valign || 't',
        rotDeg: opt.rotDeg || 0,
      });
    };
    const footer = (y, pad, leftTxt, rightTxt, ruleCol, inkL, inkR, ruleAlpha) => {
      const l = String(leftTxt || '').trim();
      const r = String(rightTxt || '').trim();
      if (!l && !r) return;
      rect(pad, y, 1080 - pad * 2, 2, ruleCol, ruleAlpha == null ? 1 : ruleAlpha);
      if (l) txt(pad, y + 18, 520, 34, l.toUpperCase().slice(0, 44), { font: 'Inter', px: 15, bold: true, color: inkL, align: 'left' });
      if (r) txt(1080 - pad - 440, y + 18, 440, 34, r.toUpperCase().slice(0, 38), { font: 'Inter', px: 15, bold: true, color: inkR, align: 'right' });
    };
    return { out, rect, txt, footer };
  }

  const LEGENDS_TEXT_LAYERS = {
    PACK_BRAND_KIT_UMKM(cfg) {
      const b = makeLayerBuilder(); const acc = L_ACC(cfg, 'B84224');
      b.rect(72, 558, 936, 6, '141413');
      const [t1, t2] = L_SPLIT2(cfg.title, 'Brand Kit', 'UMKM.');
      const s1 = L_EST_FIT(t1, 456, 78, 40, 0.56);
      b.txt(72, 592, 464, Math.round(s1 * 1.25), t1, { font: 'Inter', px: s1, bold: true, color: '141413' });
      if (t2) b.txt(72, 592 + Math.round(s1 * 1.08), 464, Math.round(s1 * 1.25), t2, { font: 'Inter', px: L_EST_FIT(t2, 456, s1, 40, 0.56), bold: true, color: '141413' });
      const items = L_LIST(cfg.sub, ['Monogram & Logo System', 'Kartu Nama & Kop Surat', 'Stiker Kemasan & Nota', 'Panduan Warna CMYK']).slice(0, 4);
      items.forEach((t, i) => {
        const ln = /^\d{2}\s/.test(t) ? t : `0${i + 1}  ${t}`;
        b.txt(548, 606 + i * 48, 464, 38, ln, { font: 'Inter', px: L_EST_FIT(ln, 460, 22, 15, 0.55), bold: true, color: '141413' });
      });
      b.footer(926, 72, L_PICK(cfg.brand, 'KAZEPLAY IDENTITY ARCHIVE'), L_PICK(cfg.cta, 'PRINT · CANVA · CMYK'), '141413', '4E4A42', acc);
      return b.out;
    },

    PACK_CV_ATS_PRO(cfg) {
      const b = makeLayerBuilder(); const acc = L_ACC(cfg, 'C42525');
      b.txt(52, 66, 220, 128, 'CV\nATS.', { font: 'Inter', px: 50, bold: true, color: 'F6F4EE' });
      b.rect(52, 198, 72, 4, acc);
      b.txt(52, 230, 220, 190, 'TRUE-TEXT PDF\n100% PARSABLE\nID & ENGLISH\nCOVER LETTER\nA4 PRINT GRID', { font: 'Inter', px: 16, bold: true, color: 'B8B4AA' });
      b.rect(52, 906, 192, 2, 'F6F4EE');
      b.txt(52, 924, 210, 28, L_PICK(cfg.badge, 'UNIGRID SYSTEM').toUpperCase().slice(0, 20), { font: 'Space Mono', px: 14, bold: true, color: 'D4B886' });
      b.txt(52, 948, 210, 28, L_PICK(cfg.brand, 'HRD & BUMN READY').toUpperCase().slice(0, 22), { font: 'Inter', px: 13, color: '9CA3AF' });
      const rx = 356, rw = 662;
      const cand = L_PICK(cfg.title, 'Rizky Pratama').replace(/\n/g, ' ');
      b.txt(rx, 64, rw, 78, cand, { font: 'Inter', px: L_EST_FIT(cand, rw, 62, 34, 0.56), bold: true, color: '161922' });
      const role = L_PICK(cfg.sub, 'Senior Product & Brand Architect  ·  Jakarta').replace(/\n/g, ' ');
      b.txt(rx, 142, rw, 40, role, { font: 'Inter', px: L_EST_FIT(role, rw, 20, 14, 0.52), color: '57534E' });
      b.rect(rx, 194, rw, 4, '161922');
      const sec = (y, num, hd, rows) => {
        b.rect(rx, y, 42, 32, '161922');
        b.txt(rx, y + 4, 42, 26, num, { font: 'Space Mono', px: 15, bold: true, color: 'F6F4EE', align: 'center', valign: 'ctr' });
        b.txt(rx + 58, y + 4, rw - 58, 30, hd, { font: 'Inter', px: 17, bold: true, color: acc });
        rows.forEach(([bl, sb], i) => {
          const ly = y + 48 + i * 74;
          b.txt(rx, ly, rw, 30, bl, { font: 'Inter', px: 20, bold: true, color: '161922' });
          b.txt(rx, ly + 30, rw, 34, sb, { font: 'Inter', px: 16.5, color: '4A4741' });
        });
      };
      sec(230, '01', 'EXPERIENCE', [
        ['Lead Design Systems — Nusantara Digital (2024–Now)', 'Menaikkan konversi checkout +38% YoY di 1,2 juta pengguna aktif.'],
        ['UI/UX Designer — FinPay Indonesia (2022–2024)', 'Merancang sistem QR merchant untuk 85.000+ pelaku UMKM nasional.'],
      ]);
      b.rect(rx, 456, rw, 1.5, 'CFCBC2');
      sec(486, '02', 'EDUCATION & HONORS', [['S1 Ilmu Komputer — Universitas Indonesia', 'Cum Laude (IPK 3.87 / 4.00) · Fokus Interaksi Manusia & Komputer.']]);
      b.rect(rx, 636, rw, 1.5, 'CFCBC2');
      sec(666, '03', 'CORE DISCIPLINES', [['Design Systems · Product Strategy · SQL · Figma', 'Bebas grafik jebakan ATS — 100% teks terbaca oleh mesin HRD.']]);
      b.rect(rx, 906, rw, 2, '161922');
      b.txt(rx, 924, 380, 32, 'EXECUTIVE CV ATS + SURAT LAMARAN', { font: 'Inter', px: 15, bold: true, color: '161922' });
      b.txt(rx + 360, 924, rw - 360, 32, L_PICK(cfg.cta, 'EDIT BROWSER & CANVA').toUpperCase().slice(0, 28), { font: 'Inter', px: 15, bold: true, color: acc, align: 'right' });
      return b.out;
    },

    PACK_PROPOSAL_SPONSOR(cfg) {
      const b = makeLayerBuilder(); const acc = L_ACC(cfg, '1D4ED8');
      [[72, 272, 210, '01  AUDIENS', '120K+'], [374, 272, 316, '02  EXPOSURE', '3.4×'], [676, 332, 384, '03  SPONSOR ROI', '+284%']].forEach(([x, w, h, lbl, val]) => {
        b.txt(x + 26, 910 - h + 24, w - 40, 26, lbl, { font: 'Space Mono', px: 14, bold: true, color: 'E8E4DA' });
        b.txt(x + 26, 910 - h + 56, w - 40, 74, val, { font: 'Inter', px: 56, bold: true, color: 'FAF8F3' });
      });
      b.txt(72, 62, 936, 32, L_PICK(cfg.badge, 'EXECUTIVE SPONSORSHIP & PITCH DECK · 16:9 WIDESCREEN').toUpperCase().slice(0, 56), { font: 'Space Mono', px: 16, bold: true, color: 'D97706' });
      const [t1, t2] = L_SPLIT2(cfg.title, 'Proposal', 'Sponsor.');
      const ts = L_EST_FIT(t1, 610, 84, 42, 0.56);
      b.txt(72, 116, 620, Math.round(ts * 1.2), t1, { font: 'Inter', px: ts, bold: true, color: 'F4F1EA' });
      if (t2) b.txt(72, 116 + Math.round(ts * 1.05), 620, Math.round(ts * 1.2), t2, { font: 'Inter', px: L_EST_FIT(t2, 610, ts, 42, 0.56), bold: true, color: 'F4F1EA' });
      b.txt(72, 324, 608, 86, L_PICK(cfg.sub, 'Struktur presentasi investor, event & penawaran B2B — lengkap RAB, skema paket & proyeksi dampak.'), { font: 'Inter', px: 21, color: 'B0AEA6' });
      b.rect(720, 126, 288, 2, 'F4F1EA', 0.25);
      b.txt(720, 146, 292, 178, '8 Slide Master 16:9\nSkema Silver · Gold · Platinum\nTabel RAB & Timeline\nPowerPoint & Canva Editable', { font: 'Inter', px: 17, bold: true, color: 'F4F1EA' });
      b.footer(944, 72, L_PICK(cfg.brand, 'KAZEPLAY EDITORIAL DECK'), L_PICK(cfg.cta, 'PPTX 16:9 · PDF · CANVA'), '121419', '121419', acc);
      return b.out;
    },

    PACK_SHOPEE_TIKTOK_FRAME(cfg) {
      const b = makeLayerBuilder(); const acc = L_ACC(cfg, 'DF3C1F');
      const [l1, l2] = L_SPLIT2(cfg.title, 'FLASH', '50%OFF');
      b.txt(36, 56, 472, 200, l1.toUpperCase(), { font: 'Anton', px: L_EST_FIT(l1, 414, 158, 60, 0.52), color: 'F2BD1F', rotDeg: -4.7 });
      if (l2) b.txt(44, 384, 472, 190, l2.toUpperCase(), { font: 'Anton', px: L_EST_FIT(l2, 414, 146, 58, 0.52), color: 'F7F4EC', rotDeg: -4.7 });
      const stripTxt = L_PICK(cfg.badge, 'GRATIS ONGKIR  ·  ORI  ·  COD').toUpperCase();
      if (stripTxt) {
        b.rect(546, 592, 472, 62, '111111');
        b.txt(556, 598, 452, 50, stripTxt, { font: 'Anton', px: L_EST_FIT(stripTxt, 440, 26, 14, 0.48), color: 'F2BD1F', align: 'center', valign: 'ctr' });
      }
      const subTxt = L_PICK(cfg.sub, 'SHOPEE & TIKTOK').replace(/\n/g, ' ').toUpperCase();
      b.txt(56, 788, 960, 142, subTxt, { font: 'Anton', px: L_EST_FIT(subTxt, 950, 118, 46, 0.50), color: '111111', rotDeg: -2.1 });
      b.rect(0, 966, 1080, 114, '111111');
      b.txt(58, 998, 560, 48, L_PICK(cfg.brand, 'COMMERCE FRAME — TYPE AS ARCHITECTURE').toUpperCase().slice(0, 38), { font: 'Inter', px: 22, bold: true, color: 'F2BD1F', valign: 'ctr' });
      b.txt(620, 998, 402, 48, L_PICK(cfg.cta, '1:1 · VOUCHER · CANVA').toUpperCase().slice(0, 26), { font: 'Inter', px: 20, bold: true, color: 'F7F4EC', align: 'right', valign: 'ctr' });
      return b.out;
    },

    PACK_PENSI_PEMUDA(cfg) {
      const b = makeLayerBuilder(); const acc = L_ACC(cfg, 'CC331E');
      b.txt(138, 196, 330, 66, L_PICK(cfg.badge, 'YOUTH MUSIC & ART FESTIVAL 2027').toUpperCase(), { font: 'Inter', px: 20, bold: true, color: '131211' });
      b.txt(138, 270, 330, 36, L_PICK(cfg.cta, 'PRESALE RP 35K · OPEN GATE').toUpperCase().slice(0, 28), { font: 'Inter', px: 17, bold: true, color: acc });
      b.txt(122, 512, 372, 72, L_PICK(cfg.sub, 'GUEST STAR · STAGE PASS · TICKET').toUpperCase(), { font: 'Inter', px: 18, bold: true, color: 'F3ECE0' });
      const [t1, t2] = L_SPLIT2(cfg.title, 'PENSI', 'AKBAR 27');
      b.txt(88, 664, 900, 180, t1.toUpperCase(), { font: 'Anton', px: L_EST_FIT(t1, 880, 166, 62, 0.50), color: '131211' });
      if (t2) b.txt(88, 832, 900, 152, t2.toUpperCase(), { font: 'Anton', px: L_EST_FIT(t2, 880, 134, 54, 0.50), color: 'F3ECE0' });
      b.txt(520, 1004, 492, 34, L_PICK(cfg.brand, 'LINEUP · TICKET · SPONSOR PPTX').toUpperCase().slice(0, 34), { font: 'Inter', px: 18, bold: true, color: '131211', align: 'right' });
      return b.out;
    },

    PACK_BUDGET_PLANNER(cfg) {
      const b = makeLayerBuilder(); const acc = L_ACC(cfg, 'D9480F');
      b.txt(96, 92, 760, 36, L_PICK(cfg.badge, 'kazeplay  /  financial ledger').toLowerCase().slice(0, 44), { font: 'Inter', px: 20, bold: true, color: '191918' });
      b.txt(96, 182, 880, 82, '50 · 30 · 20', { font: 'Inter', px: 68, bold: true, color: '191918' });
      b.txt(96, 264, 880, 38, L_PICK(cfg.brand, 'Proportional Cashflow Architecture & Habit Ledger').slice(0, 58), { font: 'Inter', px: 21, color: '57534E' });
      const vals = String(cfg.sub || '').split('|').map((x) => x.trim()).filter(Boolean);
      [['50%  KEBUTUHAN', vals[0] || 'Rp 4.250.000', 96, '191918'], ['30%  GAYA HIDUP', vals[1] || 'Rp 2.550.000', 488, '57534E'], ['20%  TABUNGAN', vals[2] || 'Rp 1.700.000', 780, acc]].forEach(([k, v, x, c]) => {
        b.txt(x, 468, 260, 26, k, { font: 'Inter', px: 15, bold: true, color: c });
        b.txt(x, 496, 240, 42, v, { font: 'Inter', px: 26, bold: true, color: '191918' });
      });
      b.rect(96, 586, 888, 1.5, 'C2BDB2');
      b.txt(96, 614, 520, 28, '30-DAY CONSISTENCY LEDGER', { font: 'Inter', px: 15, bold: true, color: '191918' });
      b.rect(96, 816, 888, 3, '191918');
      const title = L_PICK(cfg.title, 'Budget Planner.').replace(/\n/g, ' ');
      b.txt(96, 844, 620, 72, title, { font: 'Inter', px: L_EST_FIT(title, 610, 56, 34, 0.56), bold: true, color: '191918' });
      b.txt(96, 920, 760, 34, 'Kejelasan finansial tanpa hiasan berlebih — Printable A4 & Excel CSV', { font: 'Inter', px: 19, color: '57534E' });
      b.txt(720, 864, 264, 38, L_PICK(cfg.cta, 'PDF A4 · CSV FORMULA').toUpperCase().slice(0, 24), { font: 'Inter', px: 17, bold: true, color: acc, align: 'right' });
      return b.out;
    },

    PACK_NYEPI_GALUNGAN(cfg) {
      const b = makeLayerBuilder(); const acc = L_ACC(cfg, 'C8553D');
      b.txt(60, 44, 960, 36, L_PICK(cfg.badge, 'RAHAJENG RAHINA NYEPI 1949 SAKA  ·  GALUNGAN').toUpperCase().slice(0, 56), { font: 'Inter', px: 18, bold: true, color: 'EAB308', align: 'center' });
      b.rect(96, 880, 888, 136, 'F4E8D1');
      const title = L_PICK(cfg.title, 'Harmoni Dalam Hening.').replace(/\n/g, ' ');
      b.txt(128, 906, 568, 86, title, { font: 'Playfair Display', px: L_EST_FIT(title, 560, 58, 32, 0.48), italic: true, color: '14213D', valign: 'ctr' });
      b.txt(680, 916, 272, 32, L_PICK(cfg.brand, 'NUSANTARA PRINT').toUpperCase().slice(0, 22), { font: 'Inter', px: 16, bold: true, color: acc, align: 'right' });
      b.txt(680, 948, 272, 32, L_PICK(cfg.cta, 'FEED · STORY · A4').toUpperCase().slice(0, 24), { font: 'Inter', px: 15, bold: true, color: '14213D', align: 'right' });
      return b.out;
    },

    PACK_RAMADHAN_2027(cfg) {
      const b = makeLayerBuilder(); const acc = L_ACC(cfg, 'D69F4C');
      b.txt(60, 54, 960, 36, L_PICK(cfg.badge, 'RAMADHAN KAREEM  ·  1448 HIJRIAH').toUpperCase().slice(0, 52), { font: 'Inter', px: 17, bold: true, color: acc, align: 'center' });
      const title = L_PICK(cfg.title, 'Marhaban Ya Ramadhan.').replace(/\n/g, ' ');
      b.txt(60, 830, 960, 112, title, { font: 'Playfair Display', px: L_EST_FIT(title, 920, 86, 44, 0.46), italic: true, color: 'F4EFE4', align: 'center' });
      b.txt(60, 952, 960, 36, L_PICK(cfg.sub, 'HAMPERS CATALOG · IMSAKIYAH A4 · BUKBER · CANVA PPTX').toUpperCase().slice(0, 62), { font: 'Inter', px: 17, bold: true, color: acc, align: 'center' });
      return b.out;
    },

    PACK_LEBARAN_2027(cfg) {
      const b = makeLayerBuilder(); const acc = L_ACC(cfg, '0E4D3B');
      b.txt(60, 52, 960, 36, L_PICK(cfg.badge, 'SYAWAL 1448H  ·  TAQABBALALLAHU MINNA WA MINKUM').toUpperCase().slice(0, 56), { font: 'Inter', px: 17, bold: true, color: acc, align: 'center' });
      const title = L_PICK(cfg.title, 'Eid Mubarak 1448H.').replace(/\n/g, ' ');
      b.txt(60, 770, 960, 122, title, { font: 'Playfair Display', px: L_EST_FIT(title, 920, 92, 46, 0.46), italic: true, color: '122920', align: 'center' });
      b.footer(932, 72, L_PICK(cfg.sub, 'KARTU UCAPAN · PARCEL KUE KERING · HANGTAG'), L_PICK(cfg.cta, 'EDITABLE · CANVA PPTX'), '122920', '4A5550', 'C9933B');
      return b.out;
    },

    PACK_IMLEK_2027(cfg) {
      const b = makeLayerBuilder(); const acc = L_ACC(cfg, 'EAB748');
      b.txt(72, 70, 780, 36, L_PICK(cfg.badge, 'GONG XI FA CAI  ·  IMPERIAL LUNAR 2578').toUpperCase().slice(0, 48), { font: 'Inter', px: 18, bold: true, color: acc });
      const title = L_PICK(cfg.title, 'Hongbao Edition.').replace(/\n/g, ' ');
      b.txt(60, 770, 960, 128, title, { font: 'Playfair Display', px: L_EST_FIT(title, 920, 102, 48, 0.46), italic: true, color: 'F6EFE2', align: 'center' });
      b.footer(932, 72, L_PICK(cfg.sub, 'HAMPERS KUE KERANJANG · ANGPAO · RESTORAN'), L_PICK(cfg.cta, 'GOLD FOIL · CANVA PPTX'), acc, 'F6EFE2', acc);
      return b.out;
    },

    PACK_NEWYEAR_2027(cfg) {
      const b = makeLayerBuilder(); const acc = L_ACC(cfg, 'DFB96B');
      b.txt(72, 60, 860, 34, L_PICK(cfg.badge, '01 · 01 · 2027  —  MIDNIGHT THRESHOLD EDITION').toUpperCase().slice(0, 56), { font: 'Space Mono', px: 16, bold: true, color: acc });
      const title = L_PICK(cfg.title, 'Selamat Tahun Baru 2027.').replace(/\n/g, ' ');
      b.txt(72, 738, 936, 104, title, { font: 'Playfair Display', px: L_EST_FIT(title, 936, 84, 42, 0.46), italic: true, color: 'F6F3EC' });
      b.txt(72, 850, 936, 40, L_PICK(cfg.sub, 'Kampanye editorial tahun baru untuk hotel, restoran & brand korporat.'), { font: 'Inter', px: 22, color: 'A8A59E' });
      b.footer(932, 72, L_PICK(cfg.brand, 'KAZEPLAY ARCHIVE'), L_PICK(cfg.cta, 'FEED · STORY · POSTER A4 · PPTX'), 'F6F3EC', 'F6F3EC', acc, 0.25);
      return b.out;
    },

    PACK_NATAL_YEAREND(cfg) {
      const b = makeLayerBuilder(); const acc = L_ACC(cfg, 'D9A74A');
      b.txt(72, 72, 936, 34, L_PICK(cfg.badge, '25 · 12 · 2027  —  NORDIC SOLSTICE EDITION').toUpperCase().slice(0, 56), { font: 'Space Mono', px: 16, bold: true, color: acc, align: 'center' });
      const title = L_PICK(cfg.title, 'Merry Christmas & Year-End.').replace(/\n/g, ' ');
      b.txt(80, 740, 920, 102, title, { font: 'Playfair Display', px: L_EST_FIT(title, 880, 82, 42, 0.46), italic: true, color: 'F5EFE4', align: 'center' });
      b.txt(80, 848, 920, 42, L_PICK(cfg.sub, 'Ucapan resmi korporat, kartu hampers & kampanye akhir tahun.'), { font: 'Inter', px: 21, color: 'B9C7C0', align: 'center' });
      b.footer(932, 78, L_PICK(cfg.brand, 'KAZEPLAY SOLSTICE SERIES'), L_PICK(cfg.cta, 'HAMPERS · FEED · STORY · PPTX'), 'F5EFE4', 'F5EFE4', acc, 0.25);
      return b.out;
    },

    PACK_DEEPAVALI_DIWALI(cfg) {
      const b = makeLayerBuilder(); const acc = L_ACC(cfg, 'F29F05');
      b.txt(60, 46, 960, 36, L_PICK(cfg.badge, 'SHUBH DEEPAVALI  ·  FESTIVAL OF LIGHTS').toUpperCase().slice(0, 56), { font: 'Inter', px: 17, bold: true, color: acc, align: 'center' });
      const title = L_PICK(cfg.title, 'Happy Deepavali.').replace(/\n/g, ' ');
      b.txt(60, 738, 960, 108, title, { font: 'Playfair Display', px: L_EST_FIT(title, 920, 90, 44, 0.46), italic: true, color: 'FAF1DF', align: 'center' });
      b.txt(60, 848, 960, 40, L_PICK(cfg.sub, 'Kemenangan terang atas gelap — ucapan resmi & paket hampers.'), { font: 'Inter', px: 21, color: 'D7C4DB', align: 'center' });
      b.footer(932, 72, L_PICK(cfg.brand, 'FESTIVAL OF LIGHTS EDITION'), L_PICK(cfg.cta, 'FEED · STORY · HAMPERS · PPTX'), 'FAF1DF', 'FAF1DF', acc, 0.25);
      return b.out;
    },

    PACK_WAISAK_VESAK(cfg) {
      const b = makeLayerBuilder(); const acc = L_ACC(cfg, 'E8BC52');
      b.txt(60, 46, 960, 36, L_PICK(cfg.badge, 'TRI SUCI WAISAK  ·  2571 BE  ·  BOROBUDUR').toUpperCase().slice(0, 56), { font: 'Inter', px: 17, bold: true, color: acc, align: 'center' });
      const title = L_PICK(cfg.title, 'Selamat Hari Raya Waisak.').replace(/\n/g, ' ');
      b.txt(60, 732, 960, 106, title, { font: 'Playfair Display', px: L_EST_FIT(title, 920, 84, 42, 0.46), italic: true, color: 'F3EDE0', align: 'center' });
      b.txt(60, 842, 960, 42, L_PICK(cfg.sub, 'Sabbe Satta Bhavantu Sukhitatta — Semoga semua makhluk berbahagia.'), { font: 'Inter', px: 21, color: 'BAC4D6', align: 'center' });
      b.footer(932, 72, L_PICK(cfg.brand, 'BOROBUDUR ARCHIVE EDITION'), L_PICK(cfg.cta, 'UCAPAN · POSTER LAMPION · PPTX'), 'F3EDE0', 'F3EDE0', acc, 0.25);
      return b.out;
    },

    PACK_PASKAH_EASTER(cfg) {
      const b = makeLayerBuilder(); const acc = L_ACC(cfg, 'C96543');
      b.txt(60, 50, 960, 34, L_PICK(cfg.badge, 'HAPPY EASTER  ·  SELAMAT HARI PASKAH 2027').toUpperCase().slice(0, 56), { font: 'Space Mono', px: 16, bold: true, color: acc, align: 'center' });
      b.txt(210, 604, 660, 78, 'Pembaruan & Pengharapan.', { font: 'Playfair Display', px: 56, italic: true, color: 'F7F3EA', align: 'center' });
      const title = L_PICK(cfg.title, 'Hari Raya Paskah.').replace(/\n/g, ' ');
      b.txt(60, 744, 960, 76, title, { font: 'Inter', px: L_EST_FIT(title, 920, 58, 34, 0.56), bold: true, color: '1E2420', align: 'center' });
      b.txt(60, 824, 960, 42, L_PICK(cfg.sub, 'Poster ibadah, kartu ucapan & paket hampers Paskah siap edit.'), { font: 'Inter', px: 20, color: '57534E', align: 'center' });
      b.footer(932, 72, L_PICK(cfg.brand, 'DAWN BOTANICAL EDITION'), L_PICK(cfg.cta, 'POSTER · UCAPAN · SLIDE · PPTX'), '2E4A3B', '2E4A3B', acc);
      return b.out;
    },

    PACK_IDUL_ADHA_SANTRI(cfg) {
      const b = makeLayerBuilder(); const acc = L_ACC(cfg, 'B84323');
      b.txt(60, 50, 960, 34, L_PICK(cfg.badge, '10 DZULHIJJAH 1448H  ·  QURBAN & KAJIAN').toUpperCase().slice(0, 56), { font: 'Space Mono', px: 17, bold: true, color: '0F3829', align: 'center' });
      const title = L_PICK(cfg.title, 'Idul Adha & Santri.').replace(/\n/g, ' ');
      b.txt(60, 718, 960, 108, title, { font: 'Playfair Display', px: L_EST_FIT(title, 920, 88, 44, 0.46), italic: true, color: '0F3829', align: 'center' });
      b.txt(60, 830, 960, 42, L_PICK(cfg.sub, 'Poster panitia qurban A4, kupon daging & slide kajian masjid.'), { font: 'Inter', px: 21, color: '4E5752', align: 'center' });
      b.footer(932, 72, L_PICK(cfg.brand, 'PANITIA QURBAN & KAJIAN'), L_PICK(cfg.cta, 'POSTER A4 · KUPON · PPTX'), '0F3829', '0F3829', acc);
      return b.out;
    },

    PACK_KARTINI_GURU_IBU(cfg) {
      const b = makeLayerBuilder(); const acc = L_ACC(cfg, 'E0B45A');
      b.txt(72, 54, 936, 34, L_PICK(cfg.badge, 'HERITAGE COUTURE  ·  HARI KARTINI · HARI GURU · HARI IBU').toUpperCase().slice(0, 62), { font: 'Space Mono', px: 16, bold: true, color: acc });
      const title = L_PICK(cfg.title, 'Habis Gelap Terbitlah Terang.').replace(/\n/g, ' ');
      b.txt(72, 624, 936, 108, title, { font: 'Playfair Display', px: L_EST_FIT(title, 936, 84, 42, 0.46), italic: true, color: 'F4EFE4' });
      b.txt(72, 742, 936, 80, L_PICK(cfg.sub, 'Tiga momen kehormatan perempuan & pendidik dalam geometri Kawung modern.'), { font: 'Inter', px: 22, color: 'C4C9D4' });
      b.footer(926, 72, L_PICK(cfg.brand, 'KAZEPLAY NUSANTARA 3-IN-1'), L_PICK(cfg.cta, 'INSTANSI · SEKOLAH · BOUTIQUE'), acc, 'F4EFE4', acc);
      return b.out;
    },

    PACK_VALENTINE_2027(cfg) {
      const b = makeLayerBuilder(); const acc = L_ACC(cfg, '7A1424');
      b.txt(60, 52, 960, 34, L_PICK(cfg.badge, '14 · 02 · 2027  —  FLORIST & PATISSERIE EDITION').toUpperCase().slice(0, 56), { font: 'Space Mono', px: 17, bold: true, color: acc, align: 'center' });
      const title = L_PICK(cfg.title, "L'Amour Nocturne.").replace(/\n/g, ' ');
      b.txt(60, 714, 960, 120, title, { font: 'Playfair Display', px: L_EST_FIT(title, 920, 100, 48, 0.46), italic: true, color: '181314', align: 'center' });
      b.txt(60, 836, 960, 42, L_PICK(cfg.sub, 'Buket bunga, cokelat artisan & kampanye pasangan tanpa warna norak.'), { font: 'Inter', px: 21, color: '57504A', align: 'center' });
      b.footer(932, 72, L_PICK(cfg.brand, 'POETIC GRAPHIC SERIES'), L_PICK(cfg.cta, 'FLORIST · PATISSERIE · CANVA'), '181314', '181314', acc);
      return b.out;
    },

    PACK_UNDANGAN_NIKAH(cfg) {
      const b = makeLayerBuilder(); const acc = L_ACC(cfg, '9C7A3C');
      b.txt(80, 90, 920, 34, L_PICK(cfg.badge, 'THE WEDDING INVITATION  ·  MMXXVII').toUpperCase().slice(0, 52), { font: 'Space Mono', px: 16, bold: true, color: acc, align: 'center' });
      const couple = L_PICK(cfg.title, 'Dinda & Raka').replace(/\n/g, ' ');
      b.txt(100, 632, 880, 124, couple, { font: 'Playfair Display', px: L_EST_FIT(couple, 840, 104, 50, 0.46), italic: true, color: '1A1816', align: 'center' });
      b.rect(476, 764, 128, 2, acc);
      b.txt(100, 790, 880, 76, L_PICK(cfg.sub, 'Minggu, 25 Mei 2027 · Ballroom Hotel Nusantara'), { font: 'Inter', px: 22, color: '4A4640', align: 'center' });
      b.txt(80, 952, 920, 34, L_PICK(cfg.cta, 'UNDANGAN CETAK · STORY 9:16 · WEB RSVP /U').toUpperCase().slice(0, 52), { font: 'Space Mono', px: 15, bold: true, color: acc, align: 'center' });
      return b.out;
    },

    PACK_AQIQAH_KHITANAN(cfg) {
      const b = makeLayerBuilder(); const acc = L_ACC(cfg, '2A5240');
      b.txt(80, 82, 920, 34, L_PICK(cfg.badge, 'TASYAKURAN AQIQAH & KHITANAN  ·  1448H').toUpperCase().slice(0, 52), { font: 'Space Mono', px: 16, bold: true, color: acc, align: 'center' });
      const child = L_PICK(cfg.title, 'Muhammad Arkan').replace(/\n/g, ' ');
      b.txt(100, 664, 880, 112, child, { font: 'Playfair Display', px: L_EST_FIT(child, 840, 94, 48, 0.46), italic: true, color: '162920', align: 'center' });
      b.rect(482, 774, 116, 2, 'C99742');
      b.txt(100, 794, 880, 76, L_PICK(cfg.sub, 'Tunas zaitun & sabit doa — kartu box nasi, undangan WA & story.'), { font: 'Inter', px: 21, color: '525754', align: 'center' });
      b.txt(80, 952, 920, 34, L_PICK(cfg.cta, 'KARTU BOX NASI · UNDANGAN WA · CANVA EDITABLE').toUpperCase().slice(0, 52), { font: 'Space Mono', px: 15, bold: true, color: 'C99742', align: 'center' });
      return b.out;
    },

    PACK_ULANG_TAHUN_PARTY(cfg) {
      const b = makeLayerBuilder();
      b.txt(80, 52, 920, 34, L_PICK(cfg.badge, "SOIRÉE D'ANNIVERSAIRE  ·  SWEET SEVENTEEN").toUpperCase().slice(0, 54), { font: 'Space Mono', px: 16, bold: true, color: 'E8C568', align: 'center' });
      const nm = L_PICK(cfg.title, "Alya's Sweet Seventeen").replace(/\n/g, ' ');
      b.txt(80, 700, 920, 112, nm, { font: 'Playfair Display', px: L_EST_FIT(nm, 880, 90, 46, 0.46), italic: true, color: 'FAF7F0', align: 'center' });
      b.txt(80, 820, 920, 42, L_PICK(cfg.sub, 'Sabtu, 18 April 2027 · 19.00 WIB · Rooftop Senja'), { font: 'Inter', px: 21, color: 'B8B5AC', align: 'center' });
      b.footer(932, 72, L_PICK(cfg.brand, 'PRIVATE DINNER · DRESS CODE · RSVP'), L_PICK(cfg.cta, 'STORY 9:16 · CANVA'), 'FAF7F0', 'FAF7F0', 'E8C568', 0.25);
      return b.out;
    },

    PACK_WISUDA_GRAD(cfg) {
      const b = makeLayerBuilder(); const acc = L_ACC(cfg, 'DFAF42');
      b.txt(72, 52, 900, 36, L_PICK(cfg.badge, 'ACADEMIC CONVOCATION  ·  MMXXVII').toUpperCase().slice(0, 54), { font: 'Space Mono', px: 17, bold: true, color: acc });
      const title = L_PICK(cfg.title, 'Class of 2027.').replace(/\n/g, ' ');
      b.txt(72, 672, 936, 130, title, { font: 'Inter', px: L_EST_FIT(title, 936, 106, 46, 0.56), bold: true, color: 'F5F0E5' });
      b.txt(72, 820, 936, 42, L_PICK(cfg.sub, 'Poster ucapan wisuda, katalog buket & slide sidang skripsi.'), { font: 'Inter', px: 22, color: 'C3CDE4' });
      b.footer(932, 72, L_PICK(cfg.brand, 'WISUDA & SIDANG SKRIPSI'), L_PICK(cfg.cta, 'UCAPAN · BUKET · SLIDE PPTX'), 'F5F0E5', 'F5F0E5', acc, 0.25);
      return b.out;
    },

    PACK_WORKSHEET_ANAK(cfg) {
      const b = makeLayerBuilder(); const acc = L_ACC(cfg, 'D93829');
      b.rect(72, 622, 936, 5, '141413');
      const [t1, t2] = L_SPLIT2(cfg.title, 'Worksheet Anak', 'Belajar Huruf & Berhitung.');
      b.txt(72, 650, 936, 90, t1, { font: 'Inter', px: L_EST_FIT(t1, 936, 76, 40, 0.56), bold: true, color: '141413' });
      if (t2) b.txt(72, 738, 936, 92, t2, { font: 'Playfair Display', px: L_EST_FIT(t2, 936, 76, 40, 0.46), italic: true, color: '237A4B' });
      b.txt(72, 840, 936, 42, L_PICK(cfg.sub, '8 Halaman Cetak A4 untuk PAUD, TK & Orang Tua — Tracing A-Z + Flashcard.'), { font: 'Inter', px: 22, color: '57534E' });
      b.footer(932, 72, L_PICK(cfg.brand, 'MONTESSORI PRINT SERIES · A4'), L_PICK(cfg.cta, 'SIAP PRINT PDF · CANVA'), '141413', '141413', acc);
      return b.out;
    },

    PACK_STUDENT_PPT_CV(cfg) {
      const b = makeLayerBuilder(); const acc = L_ACC(cfg, '1A46B8');
      b.txt(108, 108, 400, 30, L_PICK(cfg.badge, 'ACADEMIC KEYNOTE · 16:9').toUpperCase().slice(0, 32), { font: 'Space Mono', px: 15, bold: true, color: 'DFDDD6' });
      b.txt(108, 166, 396, 224, L_PICK(cfg.title, 'Sidang Skripsi & Riset.'), { font: 'Inter', px: 54, bold: true, color: 'F5F4F0' });
      b.rect(108, 404, 96, 6, 'E59500');
      b.txt(108, 432, 396, 36, '8 Slide + CV Magang + PPDB', { font: 'Inter', px: 18, bold: true, color: 'F5F4F0' });
      b.rect(72, 576, 936, 5, '121316');
      const mainH = L_PICK(cfg.title, 'Campus & Student Pack.').replace(/\n/g, ' ');
      b.txt(72, 606, 936, 92, mainH, { font: 'Inter', px: L_EST_FIT(mainH, 936, 76, 40, 0.56), bold: true, color: '121316' });
      b.txt(72, 710, 936, 78, L_PICK(cfg.sub, 'Slide sidang skripsi, tugas kuliah, poster PPDB & CV Magang ATS — rapi tanpa berisik.'), { font: 'Inter', px: 22, color: '4B5563' });
      b.footer(932, 72, L_PICK(cfg.brand, 'KAZEPLAY ACADEMIC MONOGRAPH'), L_PICK(cfg.cta, 'PPTX 16:9 · CV · PPDB · CANVA'), '121316', '121316', acc);
      return b.out;
    },

    PACK_BIMBEL_WEBINAR(cfg) {
      const b = makeLayerBuilder(); const acc = L_ACC(cfg, 'E3A72F');
      b.txt(106, 122, 496, 26, 'CURRICULUM · LIVE INTERACTIVE', { font: 'Space Mono', px: 14, bold: true, color: '2563EB' });
      b.txt(106, 154, 496, 114, 'Masterclass\n2027.', { font: 'Inter', px: 46, bold: true, color: '14161D' });
      b.rect(106, 274, 496, 2.5, '14161D');
      b.txt(106, 292, 496, 30, '01 MODUL PDF   ·   02 STUDI KASUS   ·   03 SERTIFIKAT', { font: 'Space Mono', px: 15, bold: true, color: '14161D' });
      b.txt(106, 402, 420, 36, 'LIVE ZOOM 1080P', { font: 'Inter', px: 26, bold: true, color: '14161D' });
      b.txt(106, 442, 420, 32, '200 Kuota · Rekaman Full HD', { font: 'Inter', px: 20, color: '14161D' });
      b.rect(106, 498, 220, 48, '14161D');
      b.txt(106, 504, 220, 36, 'DAFTAR SEKARANG →', { font: 'Space Mono', px: 16, bold: true, color: 'F4EFE6', align: 'center', valign: 'ctr' });
      b.txt(72, 666, 936, 32, L_PICK(cfg.badge, 'SEMINAR NASIONAL  ·  UTBK  ·  BOOTCAMP').toUpperCase().slice(0, 56), { font: 'Space Mono', px: 16, bold: true, color: acc });
      const title = L_PICK(cfg.title, 'Bimbel & Webinar.').replace(/\n/g, ' ');
      b.txt(72, 700, 936, 98, title, { font: 'Inter', px: L_EST_FIT(title, 936, 78, 42, 0.56), bold: true, color: 'F4EFE6' });
      b.txt(72, 810, 936, 74, L_PICK(cfg.sub, 'Poster pembicara, virtual background Zoom 16:9 & e-sertifikat peserta.'), { font: 'Inter', px: 22, color: 'A8AEB8' });
      b.footer(932, 72, L_PICK(cfg.brand, 'BAUHAUS ACADEMIC EDITION'), L_PICK(cfg.cta, 'POSTER · ZOOM BG · E-SERTIFIKAT'), 'F4EFE6', 'F4EFE6', acc, 0.25);
      return b.out;
    },

    PACK_YOUTUBE_THUMBNAIL(cfg) {
      const b = makeLayerBuilder(); const acc = L_ACC(cfg, 'C8F526');
      b.txt(64, 50, 560, 36, L_PICK(cfg.badge, 'HIGH-CTR CREATOR SYSTEM  ·  16:9 & 9:16').toUpperCase().slice(0, 44), { font: 'Space Mono', px: 18, bold: true, color: acc });
      const [h1, h2] = L_SPLIT2(cfg.title, 'RP 0 →', '10 JUTA');
      const maxTW = cfg && cfg.hasCustomProductPhoto ? 460 : 540;
      const s1 = L_EST_FIT(h1, maxTW, 162, 68, 0.50);
      b.txt(64, 128, maxTW + 20, Math.round(s1 * 1.15), h1.toUpperCase(), { font: 'Anton', px: s1, color: 'FAF9F5' });
      if (h2) b.txt(64, 128 + Math.round(s1 * 1.04), maxTW + 40, 210, h2.toUpperCase(), { font: 'Anton', px: L_EST_FIT(h2, maxTW + 24, 186, 68, 0.50), color: acc });
      const subHead = L_PICK(cfg.sub, 'YouTube & Reels Kit.').replace(/\n/g, ' ');
      b.txt(64, 690, 940, 72, subHead, { font: 'Inter', px: L_EST_FIT(subHead, 940, 52, 28, 0.56), bold: true, color: 'FAF9F5' });
      b.txt(64, 772, 940, 42, 'Komposisi tipografi kontras ekstrem — terbaca dalam 0,2 detik di layar HP.', { font: 'Inter', px: 22, color: 'B8B8C0' });
      b.footer(932, 64, L_PICK(cfg.brand, 'KAZEPLAY CREATOR ARCHIVE'), L_PICK(cfg.cta, 'THUMBNAIL 16:9 · REELS · CANVA'), 'FFFFFF', 'FAF9F5', acc, 0.25);
      return b.out;
    },

    PACK_ESPORTS_TOURNEY(cfg) {
      const b = makeLayerBuilder(); const acc = L_ACC(cfg, 'DC1E32');
      b.txt(68, 592, 940, 36, L_PICK(cfg.badge, '32 SLOTS  ·  PRIZEPOOL 3 JUTA  ·  MLBB / VALO / FF').toUpperCase().slice(0, 58), { font: 'Inter', px: 18, bold: true, color: 'F5F2EB' });
      const [t1, t2] = L_SPLIT2(cfg.title, 'GARUDA', 'MATCHDAY.');
      b.txt(68, 642, 940, 160, t1.toUpperCase(), { font: 'Anton', px: L_EST_FIT(t1, 940, 148, 58, 0.50), color: 'F5F2EB' });
      if (t2) b.txt(68, 786, 940, 148, t2.toUpperCase(), { font: 'Anton', px: L_EST_FIT(t2, 940, 130, 52, 0.50), color: acc });
      b.footer(960, 68, L_PICK(cfg.brand, 'TOURNAMENT BROADCAST SYSTEM'), L_PICK(cfg.cta, 'OPEN REG · BRACKET · HUD'), 'F5F2EB', 'F5F2EB', acc, 0.25);
      return b.out;
    },

    PACK_OTOMOTIF_BENGKEL(cfg) {
      const b = makeLayerBuilder(); const acc = L_ACC(cfg, 'E85012');
      b.txt(72, 634, 936, 34, L_PICK(cfg.badge, 'SPECIFICATION N° 22  ·  AUTO DETAILING & GARAGE').toUpperCase().slice(0, 56), { font: 'Space Mono', px: 17, bold: true, color: acc });
      const [t1, t2] = L_SPLIT2(cfg.title, 'Nano Ceramic', '& Tune-Up.');
      const ts = L_EST_FIT(t1, 936, 84, 44, 0.56);
      b.txt(72, 676, 936, Math.round(ts * 1.2), t1, { font: 'Inter', px: ts, bold: true, color: 'EDEAE2' });
      if (t2) b.txt(72, 676 + Math.round(ts * 1.05), 936, Math.round(ts * 1.2), t2, { font: 'Inter', px: L_EST_FIT(t2, 936, ts, 44, 0.56), bold: true, color: acc });
      b.footer(932, 72, L_PICK(cfg.brand, 'BENGKEL · DETAILING · MODIFIKASI'), L_PICK(cfg.cta, 'PRICELIST · BOOKING WA · IG'), 'EDEAE2', 'EDEAE2', acc, 0.25);
      return b.out;
    },

    PACK_BARBER_DISTRO(cfg) {
      const b = makeLayerBuilder(); const acc = L_ACC(cfg, 'C99D52');
      b.txt(544, 86, 464, 34, L_PICK(cfg.badge, 'GROOMING ATELIER  ·  TOKYO SPEC').toUpperCase().slice(0, 38), { font: 'Space Mono', px: 16, bold: true, color: acc });
      const [t1, t2] = L_SPLIT2(cfg.title, 'Precision Cut', '& Craft.');
      const ts = L_EST_FIT(t1, 464, 82, 42, 0.48);
      b.txt(544, 134, 464, Math.round(ts * 1.2), t1, { font: 'Playfair Display', px: ts, italic: true, color: 'EFEAE0' });
      if (t2) b.txt(544, 134 + Math.round(ts * 1.04), 464, Math.round(ts * 1.2), t2, { font: 'Playfair Display', px: L_EST_FIT(t2, 464, ts, 42, 0.48), italic: true, color: 'EFEAE0' });
      const rows = L_PRICES(cfg.sub, [['SIGNATURE HAIRCUT', '45K'], ['HOT TOWEL SHAVE', '30K'], ['FULL STYLING SET', '65K'], ['POMADE & TONIC', '85K']]).slice(0, 4);
      rows.forEach(([nm, pr], i) => {
        const y = 368 + i * 70;
        b.rect(544, y, 464, 1.5, 'EFEAE0', 0.2);
        b.txt(544, y + 20, 346, 32, nm, { font: 'Inter', px: L_EST_FIT(nm, 340, 19, 13, 0.56), bold: true, color: 'EFEAE0' });
        if (pr) b.txt(880, y + 19, 128, 32, pr, { font: 'Space Mono', px: 20, bold: true, color: acc, align: 'right' });
      });
      b.txt(72, 706, 936, 74, L_PICK(cfg.brand, 'Barber & Distro Kit.').slice(0, 26), { font: 'Inter', px: 56, bold: true, color: 'EFEAE0' });
      b.txt(72, 790, 936, 38, 'Katalog pricelist barbershop, pomade & streetwear siap pakai.', { font: 'Inter', px: 22, color: 'A8A59E' });
      b.footer(932, 72, L_PICK(cfg.brand, 'IRON BLADE ATELIER'), L_PICK(cfg.cta, 'PRICELIST · BOOKING · STORY'), 'EFEAE0', 'EFEAE0', acc, 0.25);
      return b.out;
    },

    PACK_PROPERTI_KOS(cfg) {
      const b = makeLayerBuilder(); const acc = L_ACC(cfg, 'C89B54');
      b.txt(72, 56, 936, 34, L_PICK(cfg.badge, 'ARCHITECTURAL LIVING  ·  RESIDENCE & KOST EKSKLUSIF').toUpperCase().slice(0, 58), { font: 'Space Mono', px: 16, bold: true, color: acc });
      const title = L_PICK(cfg.title, 'Private Suites & Villa.').replace(/\n/g, ' ');
      b.txt(72, 622, 936, 110, title, { font: 'Playfair Display', px: L_EST_FIT(title, 936, 90, 44, 0.46), italic: true, color: 'F3EFE6' });
      b.txt(72, 746, 936, 82, L_PICK(cfg.sub, 'Mulai Rp 1,8 Jt / Bulan · Full Furnished · WiFi Fiber · Akses 24 Jam'), { font: 'Inter', px: 22, color: 'B8C4BE' });
      b.footer(932, 72, L_PICK(cfg.brand, 'KAZEPLAY ARCHITECTURAL SERIES'), L_PICK(cfg.cta, 'BROSUR · DENAH · CHAT WA'), 'F3EFE6', 'F3EFE6', acc, 0.25);
      return b.out;
    },

    PACK_AGENCY_WHITELABEL(cfg) {
      const b = makeLayerBuilder(); const acc = L_ACC(cfg, 'D4A94E');
      [[72, 118, 660, '01  UNDANGAN WEB /U', '0% FOOTER BRANDING', false],
       [192, 260, 680, '02  QR MENU KAFE /M', 'CUSTOM LOGO KLIEN', false],
       [324, 402, 684, '03  EXPORT PDF & PPTX', 'ATAS NAMA STUDIO KAMU', true]].forEach(([x, y, w, k, v, light]) => {
        b.txt(x + 36, y + 34, w - 60, 28, k, { font: 'Space Mono', px: 16, bold: true, color: light ? '111215' : acc });
        b.txt(x + 36, y + 74, w - 60, 52, v, { font: 'Inter', px: 34, bold: true, color: light ? '111215' : 'FAF8F3' });
      });
      b.txt(72, 54, 936, 34, L_PICK(cfg.badge, 'B2B WHITE-LABEL INFRASTRUCTURE  ·  UNLIMITED KLIEN').toUpperCase().slice(0, 56), { font: 'Space Mono', px: 16, bold: true, color: acc });
      const [t1, t2] = L_SPLIT2(cfg.title, 'Studio Kamu.', 'Tanpa Branding.');
      b.txt(72, 676, 568, 86, t1, { font: 'Inter', px: L_EST_FIT(t1, 560, 72, 38, 0.56), bold: true, color: 'FAF8F3' });
      if (t2) b.txt(72, 756, 568, 92, t2, { font: 'Playfair Display', px: L_EST_FIT(t2, 560, 76, 38, 0.46), italic: true, color: acc });
      b.txt(660, 706, 348, 58, L_PICK(cfg.cta, 'Rp 149.000').split('/')[0].trim(), { font: 'Inter', px: 44, bold: true, color: 'FAF8F3', align: 'right' });
      b.txt(640, 768, 368, 32, '/ 30 HARI · 0% BAGI HASIL', { font: 'Space Mono', px: 18, bold: true, color: '9CA3AF', align: 'right' });
      b.footer(932, 72, L_PICK(cfg.brand, 'AGENSI · WEDDING ORGANIZER · PERCETAKAN'), 'LISENSI KOMERSIAL B2B', 'FFFFFF', 'FAF8F3', acc, 0.22);
      return b.out;
    },

    PACK_SULTAN_ALL_ACCESS(cfg) {
      const b = makeLayerBuilder(); const acc = L_ACC(cfg, 'E6B33D');
      [[72, 222, '0A241A', '42+', 'SISTEM\nDESAIN'], [312, 222, '0A241A', '9', 'PRO\nTOOLS'], [552, 222, 'F5F1E8', '4', 'LIVE\nWEBSITE'], [792, 216, 'F5F1E8', '30', 'HARI\nPENUH']].forEach(([x, w, fg, num, lbl]) => {
        b.txt(x + 20, 140, w - 32, 134, num, { font: 'Anton', px: 118, color: fg });
        b.txt(x + 22, 346, w - 32, 68, lbl, { font: 'Inter', px: 22, bold: true, color: fg });
      });
      b.txt(72, 54, 936, 34, L_PICK(cfg.badge, 'KAZEPLAY PRO PASS  ·  ALL-IN-ONE ACCESS KEY').toUpperCase().slice(0, 56), { font: 'Space Mono', px: 16, bold: true, color: acc });
      const [t1, t2] = L_SPLIT2(cfg.title, 'Satu akses.', 'Tiga puluh hari.');
      b.txt(72, 586, 568, 96, t1, { font: 'Inter', px: L_EST_FIT(t1, 560, 82, 42, 0.56), bold: true, color: 'F5F1E8' });
      if (t2) b.txt(72, 678, 568, 108, t2, { font: 'Playfair Display', px: L_EST_FIT(t2, 560, 88, 44, 0.46), italic: true, color: acc });
      b.txt(650, 642, 358, 68, L_PICK(cfg.cta, 'Rp 49.000').split('/')[0].trim(), { font: 'Inter', px: 54, bold: true, color: 'F5F1E8', align: 'right' });
      b.txt(640, 716, 368, 32, 'TANPA AUTO-DEBIT · QRIS', { font: 'Space Mono', px: 18, bold: true, color: 'A7C4B5', align: 'right' });
      b.footer(932, 72, L_PICK(cfg.brand, 'BUKA SEMUA 42+ KARYA · LINTAS HP & LAPTOP'), 'PRO PASS · 30 HARI', 'F5F1E8', 'F5F1E8', acc, 0.25);
      return b.out;
    },

    PACK_FREE_STARTER(cfg) {
      const b = makeLayerBuilder(); const acc = L_ACC(cfg, 'C84B28');
      b.txt(72, 54, 936, 34, L_PICK(cfg.badge, 'OPEN ARCHIVE  ·  GRATIS RP 0  ·  0% WATERMARK').toUpperCase().slice(0, 56), { font: 'Space Mono', px: 17, bold: true, color: '103A2B' });
      b.rect(72, 574, 936, 6, '103A2B');
      const title = L_PICK(cfg.title, 'Starter Specimen.').replace(/\n/g, ' ');
      b.txt(72, 604, 936, 102, title, { font: 'Inter', px: L_EST_FIT(title, 936, 84, 42, 0.56), bold: true, color: '103A2B' });
      b.txt(72, 716, 936, 86, L_PICK(cfg.sub, 'Uji langsung kualitas Studio KAZEPLAY di browser HP & Laptop. Export PNG HD & Canva Editable (.PPTX) gratis tanpa login.'), { font: 'Inter', px: 23, color: '4A524D' });
      b.footer(932, 72, L_PICK(cfg.brand, 'TEST DRIVE STUDIO · TANPA WATERMARK'), L_PICK(cfg.cta, 'GRATIS RP 0 · COBA SEKARANG'), '103A2B', '103A2B', acc);
      return b.out;
    },
  };

  // Register all 33 original 12-Legends print-craft compositions directly into KazeFineArt!
  if (LA && LA.drawers) {
    Object.entries(LA.drawers).forEach(([sku, drawFn]) => {
      const m = MANIFESTO_42[sku] || {};
      FA.register(sku, {
        bgBase: m.bg || '#F4EFE6',
        meaning: m.philosophy || '',
        photoSlot: LEGENDS_PHOTO_SLOTS[sku] || null,
        legendsMeta: m,
        render(ctx, W, H, cfg, bgImg, logoImg, opts) {
          drawFn(ctx, W, H, cfg || {}, bgImg, logoImg, opts || {});
        },
        textLayers: (cfg) => {
          if (LEGENDS_TEXT_LAYERS[sku]) return LEGENDS_TEXT_LAYERS[sku](cfg || {});
          const isDark = (m.bg || '#F4EFE6').startsWith('#0') || (m.bg || '#F4EFE6').startsWith('#1') || (m.bg || '').startsWith('#8F');
          const ink = isDark ? 'FAF8F3' : '141413';
          const acc = String((m.colors && m.colors[2] && m.colors[2][0]) || '#C84B28').replace('#', '');
          const b = makeLayerBuilder();
          b.txt(68, 54, 944, 48, L_PICK(cfg && cfg.badge, m.lineage || '').toUpperCase(), { font: 'Space Mono', px: 16, bold: true, color: acc });
          b.txt(68, 668, 944, 150, L_PICK(cfg && cfg.title, sku).replace(/\n/g, ' '), { font: 'Inter', px: 64, bold: true, color: ink });
          b.txt(68, 840, 944, 72, L_PICK(cfg && cfg.sub, '').slice(0, 120), { font: 'Inter', px: 20, color: isDark ? 'D4D2CA' : '4A4740' });
          return b.out;
        },
      });
    });
  }

  function getCorporateSpec(sku) {
    const k = String(sku || '').toUpperCase();
    const m = MANIFESTO_42[k];
    if (!m) return null;
    return {
      sku: k,
      agencyRef: m.lineage,
      philosophy: m.philosophy,
      shapes: (m.shapes || []).map(([form, meaning]) => ({ form, meaning })),
      palette: (m.colors || []).map(([hex, name, psychology]) => ({
        ...hexToRgbCmyk(hex),
        name,
        psychology,
      })),
      typography: m.typography,
      paperRec: m.paperRec,
      deliverables: [
        'Master Karya Orisinal (1:1 Feed, 9:16 Story, 3:4 Poster A4, 16:9 Slide)',
        'Canva Editable Multi-Layer (.PPTX) + Vector (.SVG) + PNG/PDF Ultra HD',
        'Lembar Filosofi, Makna Shape & Ekosistem Warna Cetak (HEX/RGB/CMYK)',
      ],
    };
  }

  // Downloadable 1600x1160 Swiss Curatorial Manifesto & Print Spec Sheet PNG (Massimo Vignelli x Dieter Rams print layout!)
  function downloadBrandSpecPng(sku, titleOverride) {
    const spec = getCorporateSpec(sku);
    if (!spec || typeof document === 'undefined') return;
    const c = document.createElement('canvas');
    c.width = 1600; c.height = 1160;
    const ctx = c.getContext('2d');

    ctx.fillStyle = '#F5F2EB'; ctx.fillRect(0, 0, 1600, 1160);
    ctx.fillStyle = '#121211'; ctx.fillRect(0, 0, 1600, 134);
    ctx.fillStyle = (spec.palette[1] && spec.palette[1].hex) || '#C84B28';
    ctx.fillRect(0, 134, 1600, 6);

    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillStyle = '#D4B886'; ctx.font = `700 13.5px ${MONO}`;
    ctx.fillText('KAZEPLAY DESIGN HOUSE  ·  CURATORIAL PHILOSOPHY, SHAPE ANATOMY & CMYK SPEC', 64, 30);
    ctx.fillStyle = '#FAF8F3'; ctx.font = `800 44px ${HELV}`;
    ctx.fillText(String(titleOverride || sku).replace(/\n/g, ' ').slice(0, 48), 64, 62);
    ctx.textAlign = 'right'; ctx.fillStyle = '#B8B4AA'; ctx.font = `700 14px ${MONO}`;
    ctx.fillText(spec.agencyRef.toUpperCase(), 1536, 64);

    const wrap = (txt, maxW, maxL) => {
      const ws = String(txt || '').split(/\s+/); const out = []; let ln = '';
      for (const w of ws) { const t = ln ? ln + ' ' + w : w; if (ctx.measureText(t).width > maxW && ln) { out.push(ln); ln = w; } else ln = t; }
      if (ln) out.push(ln); return out.slice(0, maxL);
    };

    // 01 / FILOSOFI UTAMA
    ctx.textAlign = 'left';
    ctx.fillStyle = '#B84224'; ctx.font = `800 14px ${MONO}`; ctx.fillText('01 / FILOSOFI UTAMA KARYA', 64, 174);
    ctx.fillStyle = '#121211'; ctx.fillRect(64, 198, 1472, 2);
    ctx.font = `500 22px ${HELV}`; ctx.fillStyle = '#1E1D1B';
    wrap(spec.philosophy, 1460, 2).forEach((ln, i) => ctx.fillText(ln, 64, 214 + i * 32));

    // 02 / ANATOMI BENTUK & MAKNA SETIAP SHAPE
    ctx.fillStyle = '#B84224'; ctx.font = `800 14px ${MONO}`; ctx.fillText('02 / ANATOMI BENTUK & MAKNA SETIAP SHAPE', 64, 306);
    ctx.fillStyle = '#121211'; ctx.fillRect(64, 330, 1472, 2);
    spec.shapes.slice(0, 3).forEach((sh, i) => {
      const sy = 350 + i * 76;
      ctx.fillStyle = '#121211'; ctx.fillRect(64, sy, 34, 28);
      ctx.fillStyle = '#FAF8F3'; ctx.font = `700 13px ${MONO}`; ctx.textAlign = 'center'; ctx.fillText('0' + (i + 1), 81, sy + 7);
      ctx.textAlign = 'left'; ctx.fillStyle = '#121211'; ctx.font = `800 19px ${HELV}`; ctx.fillText(sh.form, 114, sy + 2);
      ctx.fillStyle = '#4A4741'; ctx.font = `400 17px ${HELV}`;
      wrap(sh.meaning, 1410, 2).forEach((ln, j) => ctx.fillText(ln, 114, sy + 28 + j * 22));
    });

    // 03 / EKOSISTEM WARNA & PSIKOLOGI (HEX / RGB / CMYK)
    ctx.fillStyle = '#B84224'; ctx.font = `800 14px ${MONO}`; ctx.fillText('03 / PALET WARNA & PSIKOLOGI (DIGITAL HEX/RGB + CETAK CMYK)', 64, 606);
    ctx.fillStyle = '#121211'; ctx.fillRect(64, 630, 1472, 2);
    const cols = spec.palette.slice(0, 5);
    const cw = Math.floor((1472 - (cols.length - 1) * 18) / cols.length);
    cols.forEach((sw, i) => {
      const x = 64 + i * (cw + 18);
      ctx.fillStyle = sw.hex; ctx.fillRect(x, 650, cw, 96);
      ctx.strokeStyle = 'rgba(18,18,17,0.22)'; ctx.lineWidth = 1.5; ctx.strokeRect(x, 650, cw, 96);
      ctx.fillStyle = '#FFFFFF'; ctx.fillRect(x, 746, cw, 162); ctx.strokeRect(x, 746, cw, 162);
      ctx.fillStyle = '#121211'; ctx.font = `800 17px ${HELV}`; ctx.fillText(sw.name, x + 14, 760);
      ctx.fillStyle = '#4A4741'; ctx.font = `700 12.5px ${MONO}`;
      ctx.fillText(`HEX  ${sw.hex}`, x + 14, 788);
      ctx.fillText(`RGB  ${sw.rgb}`, x + 14, 808);
      ctx.fillText(`CMYK ${sw.cmyk}`, x + 14, 828);
      ctx.fillStyle = '#57534E'; ctx.font = `400 13.5px ${HELV}`;
      wrap(sw.psychology, cw - 28, 3).forEach((ln, j) => ctx.fillText(ln, x + 14, 852 + j * 17));
    });

    // 04 / TIPOGRAFI, MATERIAL CETAK & DELIVERABLES
    ctx.fillStyle = '#121211'; ctx.fillRect(64, 944, 718, 164);
    ctx.fillStyle = '#D4B886'; ctx.font = `700 13px ${MONO}`; ctx.fillText('04 / TIPOGRAFI & REKOMENDASI KERTAS CETAK', 92, 968);
    ctx.fillStyle = '#FAF8F3'; ctx.font = `700 19px ${HELV}`;
    wrap(spec.typography, 660, 2).forEach((ln, i) => ctx.fillText(ln, 92, 1000 + i * 26));
    ctx.fillStyle = '#C2BEB5'; ctx.font = `500 16px ${HELV}`; ctx.fillText(`Material: ${spec.paperRec}`, 92, 1066);

    ctx.fillStyle = '#FFFFFF'; ctx.strokeStyle = '#121211'; ctx.lineWidth = 1.5; ctx.fillRect(818, 944, 718, 164); ctx.strokeRect(818, 944, 718, 164);
    ctx.fillStyle = '#B84224'; ctx.font = `800 13px ${MONO}`; ctx.fillText('05 / KELENGKAPAN FILE SIAP PAKAI', 846, 968);
    ctx.fillStyle = '#121211'; ctx.font = `500 16px ${HELV}`;
    spec.deliverables.forEach((d, i) => ctx.fillText(`— ${d}`, 846, 1000 + i * 32));

    const a = document.createElement('a');
    a.href = HTMLCanvasElement.prototype.toDataURL.call(c, 'image/png');
    a.download = `KazePlay_Filosofi_Spec_${sku}.png`;
    a.click();
  }

  root.KazeCorporateSpecs = {
    get: getCorporateSpec,
    all: () => Object.keys(MANIFESTO_42).map((k) => getCorporateSpec(k)),
    downloadPng: downloadBrandSpecPng,
    legendsSkus: LA ? LA.listSkus() : [],
  };
})(typeof window !== 'undefined' ? window : globalThis);
