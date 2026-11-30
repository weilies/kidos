// BM Tahun 3-5 grammar missions. Original questions written from the KSSR Semakan 2017 DSKP standards
// (5.1 golongan kata, 5.2 bentuk kata, 5.3 ayat) as listed in public RPTs. No text copied from books.
import type { NewQuestion } from "../src/content";

export interface BmMission { year: number; slug: string; title: string; skill: string; standard: string; lesson: string; worked: string[]; questions: NewQuestion[] }

/** mcq built from the correct text, so the key can never point at the wrong option. `pos` = where the correct option sits. */
const mcq = (level: number, stem: string, correct: string, wrong: [string, string, string], pos: number, explanation: string, hint?: string): NewQuestion => {
  const options = [...wrong]; options.splice(pos, 0, correct);
  return { type: "mcq", level, stem, options, answer: pos, explanation, ...(hint ? { hint } : {}) };
};
const cloze = (level: number, stem: string, accepted: string[], explanation: string, hint?: string): NewQuestion =>
  ({ type: "cloze_typed", level, stem, accepted, explanation, ...(hint ? { hint } : {}) });
const order = (level: number, stem: string, options: string[], accepted: string[], explanation: string): NewQuestion =>
  ({ type: "order_words", level, stem, options, accepted, explanation });
const write = (level: number, stem: string, explanation: string): NewQuestion => ({ type: "write_sentence", level, stem, explanation });

export const BM_MISSIONS: BmMission[] = [
  // ───────────── TAHUN 3 ─────────────
  {
    year: 3, slug: "penjodoh-bilangan", title: "Misi Penjodoh Bilangan", skill: "Penjodoh Bilangan", standard: "Tahun 3 · 5.1 Golongan kata (kata nama, penjodoh bilangan)",
    lesson: `Penjodoh bilangan ialah perkataan yang diletakkan sebelum kata nama untuk mengira benda.

seorang = manusia. Contoh: seorang murid.
seekor = haiwan. Contoh: seekor kucing.
sebuah = benda besar. Contoh: sebuah rumah, sebuah buku.
sebiji = benda bulat atau kecil. Contoh: sebiji epal, sebiji bola.
sehelai = benda nipis dan lebar. Contoh: sehelai baju, sehelai kertas.
sebatang = benda panjang. Contoh: sebatang pensel, sebatang pokok.`,
    worked: ["Kirby makan ___ epal. Fikir: epal bulat dan kecil. Jawapan: sebiji."],
    questions: [
      mcq(1, "Kirby melihat ___ burung di atas pokok.", "seekor", ["seorang", "sebiji", "sehelai"], 0, "Burung ialah haiwan, jadi: seekor (a bird).", "Burung ialah haiwan."),
      mcq(1, "Ibu membeli ___ baju baharu untuk Hari Raya.", "sehelai", ["sebatang", "seekor", "seorang"], 1, "Baju nipis dan lebar: sehelai (a piece of clothing).", "Baju nipis dan lebar."),
      mcq(2, "Adik makan ___ epal merah selepas makan malam.", "sebiji", ["sehelai", "seekor", "sebatang"], 2, "Epal bulat dan kecil: sebiji (an apple)."),
      mcq(2, "Dalam permainan Terraria, Ali menebang ___ pokok yang tinggi.", "sebatang", ["seekor", "sebiji", "seorang"], 3, "Pokok panjang dan tegak: sebatang (a tree)."),
      cloze(2, "Ayah memandu ___ kereta ke pasar malam. (Pilih: sebuah, seekor, sebiji)", ["sebuah"], "Kereta ialah benda besar: sebuah (a car)."),
      cloze(3, "Di padang ada ___ lembu yang sedang makan rumput. (Pilih: seorang, seekor, sebuah)", ["seekor"], "Lembu ialah haiwan: seekor (a cow)."),
      order(2, "Susun perkataan menjadi ayat yang betul.", ["Ali", "menyimpan", "sebiji", "bola", "di", "bawah", "katil"],
        ["Ali menyimpan sebiji bola di bawah katil", "Di bawah katil Ali menyimpan sebiji bola"], "Contoh: Ali menyimpan sebiji bola di bawah katil."),
      write(3, "Tulis satu ayat tentang haiwan menggunakan penjodoh bilangan “seekor”.", "Contoh: Seekor kucing tidur di atas kerusi."),
    ],
  },
  {
    year: 3, slug: "kata-tanya-lawan-kata", title: "Misi Kata Tanya dan Lawan Kata", skill: "Kata Tanya & Lawan Kata", standard: "Tahun 3 · 5.1/5.3 Kata tanya, ayat tanya; kosa kata (antonim, sinonim)",
    lesson: `Kata tanya digunakan untuk bertanya.

apa = benda. siapa = orang. bila = masa. di mana = tempat.
mengapa = sebab. bagaimana = cara. berapa = bilangan.

Lawan kata ialah perkataan yang bertentangan makna.
besar - kecil, panjang - pendek, rajin - malas, terang - gelap.
Seerti pula ialah perkataan yang sama makna, contohnya cantik = indah.`,
    worked: ["___ Kirby tiba di sekolah? Dia tiba pukul tujuh pagi. Fikir: jawapan ialah MASA. Jawapan: Bila."],
    questions: [
      mcq(1, "___ Kirby tiba di sekolah? Dia tiba pukul tujuh pagi.", "Bila", ["Di mana", "Siapa", "Berapa"], 0, "Jawapan ialah masa, jadi guna “bila” (when).", "Jawapannya ialah masa."),
      mcq(1, "___ orang murid ada dalam kelas itu? Ada tiga puluh orang.", "Berapa", ["Siapa", "Mengapa", "Bagaimana"], 1, "Jawapan ialah bilangan: berapa (how many).", "Jawapannya ialah bilangan."),
      mcq(2, "Lawan kata bagi “rajin” ialah ...", "malas", ["pandai", "tinggi", "lambat"], 2, "Rajin lawannya malas (diligent vs lazy)."),
      mcq(2, "Perkataan yang seerti dengan “cantik” ialah ...", "indah", ["buruk", "kotor", "jauh"], 3, "Cantik dan indah sama maknanya (beautiful)."),
      cloze(2, "Tali itu tidak pendek, tetapi ___. (lawan kata pendek)", ["panjang"], "Lawan kata pendek ialah panjang (long)."),
      cloze(3, "___ Adik menangis? Adik menangis kerana jatuh dari basikal. (Pilih: Mengapa, Bila, Berapa)", ["mengapa"], "Jawapan memberi sebab, jadi: mengapa (why)."),
      order(2, "Susun perkataan menjadi ayat tanya yang betul.", ["Mengapa", "kamu", "lambat", "tiba", "di", "sekolah"],
        ["Mengapa kamu lambat tiba di sekolah", "Mengapa kamu tiba lambat di sekolah"], "Contoh: Mengapa kamu lambat tiba di sekolah?"),
      write(3, "Tulis satu soalan menggunakan kata tanya “siapa”.", "Contoh: Siapa yang menolong Kirby di taman?"),
    ],
  },

  // ───────────── TAHUN 4 ─────────────
  {
    year: 4, slug: "kata-sendi-nama", title: "Misi Kata Sendi Nama", skill: "Kata Sendi Nama", standard: "Tahun 4 · 5.1.4(ii) Kata sendi nama",
    lesson: `Kata sendi nama ialah perkataan yang diletakkan di hadapan kata nama.

di = menunjukkan tempat. Contoh: di rumah, di dalam tin.
ke = menunjukkan arah tempat. Contoh: ke pasar, ke sekolah.
kepada = untuk orang. Contoh: memberi hadiah kepada adik.
daripada = asal orang atau bahan. Contoh: surat daripada nenek, diperbuat daripada kayu.

Ingat: di dan ke ditulis berasingan daripada kata yang mengikutinya.`,
    worked: ["Hadiah ini diberikan ___ Kirby. Fikir: Kirby ialah ORANG yang menerima. Jawapan: kepada."],
    questions: [
      mcq(1, "Kami pergi ___ perpustakaan untuk meminjam buku.", "ke", ["di", "daripada", "kepada"], 1, "Pergi menunjukkan arah tempat: ke (to).", "Pergi ke mana?"),
      mcq(1, "Hadiah ini diberikan ___ Kirby oleh Waddle Dee.", "kepada", ["di", "ke", "dari"], 2, "Kirby ialah orang yang menerima: kepada (to a person)."),
      mcq(2, "Surat itu datang ___ nenek di Kedah.", "daripada", ["kepada", "di", "ke"], 3, "Nenek ialah orang yang menghantar: daripada (from a person)."),
      mcq(2, "Kereta mainan Ali diperbuat ___ plastik.", "daripada", ["di", "ke", "kepada"], 0, "Bahan asal ditunjukkan dengan daripada (made from)."),
      cloze(2, "Ibu menyimpan beras ___ dalam tin. (Pilih: di, ke, kepada)", ["di"], "Menunjukkan tempat: di dalam tin (inside the tin)."),
      cloze(3, "Sila serahkan borang ini ___ guru kelas. (Pilih: di, ke, kepada)", ["kepada"], "Guru ialah orang: kepada (to the teacher)."),
      order(2, "Susun perkataan menjadi ayat yang betul.", ["Kirby", "memberi", "epal", "kepada", "Waddle", "Dee"],
        ["Kirby memberi epal kepada Waddle Dee"], "Contoh: Kirby memberi epal kepada Waddle Dee."),
      write(3, "Tulis satu ayat menggunakan kata sendi nama “kepada”.", "Contoh: Saya menyerahkan buku kepada cikgu."),
    ],
  },
  {
    year: 4, slug: "imbuhan-awalan-akhiran-apitan", title: "Misi Imbuhan", skill: "Kata Berimbuhan", standard: "Tahun 4 · 5.2.1 Kata berimbuhan (awalan, akhiran, apitan)",
    lesson: `Imbuhan ialah huruf atau suku kata yang ditambah pada kata dasar.

Awalan (di depan): ber- + lari = berlari; meN- + tulis = menulis.
Akhiran (di belakang): makan + -an = makanan.
Apitan (depan dan belakang): ke- + gembira + -an = kegembiraan.

Kata dasar ialah kata sebelum diberi imbuhan, contohnya lari, tulis, makan.`,
    worked: ["Kata dasar bagi “berlari” ialah? Buang imbuhan ber-. Jawapan: lari."],
    questions: [
      mcq(1, "Kata dasar bagi “berlari” ialah ...", "lari", ["berlar", "belari", "ari"], 0, "Buang awalan ber-, tinggal lari.", "Buang imbuhan di depan."),
      mcq(1, "Perkataan manakah menggunakan awalan ber-?", "berlari", ["makanan", "kegembiraan", "tulisan"], 1, "Berlari bermula dengan ber- (awalan). Makanan dan tulisan ada akhiran -an."),
      mcq(2, "Perkataan “kegembiraan” ialah kata berimbuhan ...", "apitan", ["awalan", "akhiran", "sisipan"], 2, "Ada ke- di depan dan -an di belakang: apitan."),
      mcq(2, "Kata dasar “tulis” + awalan meN- menjadi ...", "menulis", ["mentulis", "memulis", "menulisan"], 3, "Awalan men- + tulis = menulis (huruf t luluh)."),
      cloze(2, "Kata dasar “makan” + akhiran -an = ___", ["makanan"], "makan + -an = makanan (food)."),
      cloze(3, "Ali suka ___ di padang. (ber + main)", ["bermain"], "ber + main = bermain (to play)."),
      order(2, "Susun perkataan menjadi ayat yang betul.", ["Kirby", "bermain", "di", "taman", "bersama", "kawannya"],
        ["Kirby bermain di taman bersama kawannya", "Bersama kawannya Kirby bermain di taman", "Kirby bermain bersama kawannya di taman"], "Contoh: Kirby bermain di taman bersama kawannya."),
      write(3, "Tulis satu ayat menggunakan perkataan “makanan”.", "Contoh: Makanan kegemaran saya ialah nasi lemak."),
    ],
  },
  {
    year: 4, slug: "adjektif-kata-ganda", title: "Misi Adjektif dan Kata Ganda", skill: "Adjektif & Kata Ganda", standard: "Tahun 4 · 5.1.3 Kata adjektif; 5.2.3 Kata ganda",
    lesson: `Kata adjektif menerangkan sifat. Ada adjektif perasaan (gembira, sedih), cara (laju, perlahan) dan pancaindera (manis, pahit, harum, bising).

Kata ganda ialah perkataan yang diulang.
Ganda penuh: buku-buku, kereta-kereta.
Ganda berentak (bunyi hampir sama): sayur-mayur, lauk-pauk, kuih-muih.`,
    worked: ["Kuih itu sangat ___ kerana banyak gula. Fikir: rasa gula. Jawapan: manis."],
    questions: [
      mcq(1, "Kuih itu sangat ___ kerana terlalu banyak gula.", "manis", ["pahit", "masin", "masam"], 2, "Gula memberi rasa manis (sweet).", "Gula rasanya bagaimana?"),
      mcq(1, "Perkataan manakah ialah kata adjektif perasaan?", "sedih", ["berlari", "meja", "di"], 0, "Sedih menerangkan perasaan (sad)."),
      mcq(2, "Bentuk kata ganda penuh bagi “kereta” ialah ...", "kereta-kereta", ["kekereta", "kereta-mereta", "kerekereta"], 1, "Ganda penuh mengulang seluruh perkataan."),
      mcq(2, "Antara berikut, yang manakah kata ganda berentak?", "sayur-mayur", ["buku-buku", "makan-makan", "kecil-kecil"], 3, "Sayur-mayur: bunyi hampir sama, bukan ulang penuh."),
      cloze(2, "Pasar malam itu sangat ___ dengan suara peniaga. (Pilih: bising, harum, manis)", ["bising"], "Suara didengar dengan telinga: bising (noisy).", "Suara didengar dengan telinga."),
      cloze(3, "Ibu membeli lauk-___ untuk kenduri. (kata ganda berentak)", ["pauk", "lauk-pauk"], "Lauk-pauk ialah kata ganda berentak (side dishes)."),
      order(2, "Susun perkataan menjadi ayat yang betul.", ["Kanak-kanak", "itu", "berlari", "dengan", "laju"],
        ["Kanak-kanak itu berlari dengan laju", "Dengan laju kanak-kanak itu berlari"], "Contoh: Kanak-kanak itu berlari dengan laju."),
      write(3, "Tulis satu ayat menggunakan kata adjektif perasaan, contohnya gembira atau sedih.", "Contoh: Kirby gembira kerana menang."),
    ],
  },
  {
    year: 4, slug: "kata-kerja-aktif-pasif", title: "Misi Kata Kerja Aktif dan Pasif", skill: "Kata Kerja Aktif & Pasif", standard: "Tahun 4 · 5.1.2 Kata kerja (transitif, tak transitif, aktif, pasif)",
    lesson: `Ayat aktif: subjek melakukan kerja. Contoh: Ali menendang bola.
Ayat pasif: subjek menerima kerja, kata kerja berawalan di-. Contoh: Bola ditendang oleh Ali.

Kata kerja transitif perlukan objek: membaca buku.
Kata kerja tak transitif tidak perlukan objek: tidur, berlari.`,
    worked: ["Aktif: Kirby memakan epal. Pasif: Epal dimakan oleh Kirby. Objek (epal) pindah ke depan, kata kerja berawalan di-."],
    questions: [
      mcq(1, "Antara berikut, yang manakah ayat aktif?", "Ali menendang bola.", ["Bola ditendang oleh Ali.", "Kek dimakan oleh adik.", "Surat dihantar oleh ayah."], 1, "Ali melakukan kerja: ayat aktif."),
      mcq(1, "Ayat pasif bagi “Kirby memakan epal” ialah ...", "Epal dimakan oleh Kirby.", ["Kirby dimakan oleh epal.", "Epal memakan oleh Kirby.", "Memakan epal oleh Kirby."], 0, "Objek ke depan dan kata kerja di-: epal dimakan."),
      mcq(2, "Kata kerja manakah ialah kata kerja tak transitif?", "tidur", ["membaca", "menendang", "memakan"], 2, "Tidur tidak perlukan objek (to sleep)."),
      mcq(2, "Pilih ayat pasif yang betul.", "Rumah itu dicat oleh ayah.", ["Rumah itu mencat oleh ayah.", "Ayah dicat rumah itu.", "Dicat ayah oleh rumah itu."], 3, "Rumah menerima kerja, kata kerja dicat."),
      cloze(2, "Aktif: Ibu memasak nasi. Pasif: Nasi ___ oleh ibu.", ["dimasak"], "di + masak = dimasak.", "Awalan di- + masak."),
      cloze(3, "Aktif: Ali menulis surat. Pasif: Surat ___ oleh Ali.", ["ditulis"], "di + tulis = ditulis."),
      order(2, "Susun perkataan menjadi ayat pasif yang betul.", ["Buku", "itu", "dibaca", "oleh", "Kirby"],
        ["Buku itu dibaca oleh Kirby"], "Contoh: Buku itu dibaca oleh Kirby."),
      write(3, "Tukarkan ayat ini kepada ayat pasif dan tulis jawapanmu: “Ayah membasuh kereta.”", "Kereta dibasuh oleh ayah."),
    ],
  },

  // ───────────── TAHUN 5 ─────────────
  {
    year: 5, slug: "kata-majmuk", title: "Misi Kata Majmuk", skill: "Kata Majmuk", standard: "Tahun 5 · 5.2.2 Kata majmuk (bebas, mantap, kiasan)",
    lesson: `Kata majmuk ialah gabungan dua kata yang membawa satu makna.

Kata majmuk bebas ditulis berasingan: kereta api, kapal terbang, meja tulis.
Kata majmuk mantap ditulis bercantum: matahari, tanggungjawab, jawatankuasa.
Kata majmuk kiasan ialah simpulan bahasa, maknanya bukan makna sebenar: kepala batu = degil, ringan tulang = rajin, buah hati = orang tersayang.`,
    worked: ["“Kepala batu” bermaksud? Bukan kepala daripada batu, tetapi orang yang degil."],
    questions: [
      mcq(1, "Antara berikut, yang manakah kata majmuk bebas?", "kereta api", ["tanggungjawab", "kaki bangku", "matahari"], 0, "Kereta api ditulis berasingan: majmuk bebas."),
      mcq(1, "Kata majmuk mantap ditulis ...", "bercantum", ["berasingan", "dengan sempang", "dengan tanda koma"], 1, "Majmuk mantap ditulis bercantum, contohnya matahari."),
      mcq(2, "Pilih kata majmuk mantap yang dieja dengan betul.", "tanggungjawab", ["tanggung jawab", "tanggung-jawab", "tanggungjawap"], 2, "Tanggungjawab ditulis bercantum (responsibility)."),
      mcq(2, "“Kepala batu” bermaksud ...", "degil", ["pandai", "kuat", "rajin"], 3, "Kepala batu ialah simpulan bahasa: degil (stubborn)."),
      cloze(2, "Adik tidak mahu mendengar nasihat; dia memang ___ batu. (Pilih: kepala, kaki, tangan)", ["kepala"], "Kepala batu = degil.", "Orang yang degil."),
      cloze(3, "Kirby suka berjemur di bawah cahaya ___ pagi. (Pilih: mata hari, matahari)", ["matahari"], "Matahari ialah kata majmuk mantap, ditulis bercantum (sun)."),
      order(2, "Susun perkataan menjadi ayat yang betul.", ["Ali", "naik", "kapal", "terbang", "ke", "Sabah"],
        ["Ali naik kapal terbang ke Sabah", "Ke Sabah Ali naik kapal terbang", "Ali ke Sabah naik kapal terbang"], "Contoh: Ali naik kapal terbang ke Sabah."),
      write(3, "Tulis satu ayat menggunakan simpulan bahasa “ringan tulang”.", "Contoh: Kakak ringan tulang kerana suka membantu ibu di dapur."),
    ],
  },
  {
    year: 5, slug: "pemeri-penguat-bantu", title: "Misi Kata Pemeri, Penguat dan Bantu", skill: "Kata Pemeri, Penguat & Bantu", standard: "Tahun 5 · 5.1.4(i-iii) Kata pemeri, kata penguat, kata bantu",
    lesson: `Kata pemeri: ialah. Digunakan sebelum kata nama. Contoh: Ibu saya ialah guru.
Kata penguat menguatkan kata adjektif: sangat, amat, terlalu, paling. Contoh: sangat sedap.
Kata bantu membantu kata kerja menunjukkan masa: sedang (sekarang), sudah (lampau), akan (akan datang).`,
    worked: ["Esok kami ___ melawat nenek. Fikir: ESOK = masa akan datang. Jawapan: akan."],
    questions: [
      mcq(1, "Ibu kota Malaysia ___ Kuala Lumpur.", "ialah", ["sedang", "amat", "belum"], 0, "Ialah digunakan sebelum kata nama (is).", "Kuala Lumpur ialah kata nama."),
      mcq(1, "Kek buatan nenek ___ sedap.", "sangat", ["ialah", "di", "dan"], 1, "Sangat ialah kata penguat untuk sedap (very).", "Perkataan yang menguatkan."),
      mcq(2, "Kata bantu dalam ayat “Kirby sedang makan.” ialah ...", "sedang", ["Kirby", "makan", "sangat"], 1, "Sedang membantu kata kerja makan (currently)."),
      mcq(2, "Pilih ayat yang menggunakan kata bantu dengan betul.", "Adik sudah makan nasi.", ["Adik ialah makan nasi.", "Adik sangat makan nasi.", "Adik di makan nasi."], 2, "Sudah ialah kata bantu masa lampau (already)."),
      cloze(2, "Esok kami ___ melawat nenek di Ipoh. (Pilih: akan, sudah, sedang)", ["akan"], "Esok ialah masa akan datang: akan (will).", "Esok = akan datang."),
      cloze(3, "Hari ini cuaca ___ panas. Matahari memancar terik. (Pilih: amat, akan, ialah)", ["amat"], "Amat menguatkan panas: amat panas (very hot)."),
      order(2, "Susun perkataan menjadi ayat yang betul.", ["Datuk", "saya", "ialah", "seorang", "petani"],
        ["Datuk saya ialah seorang petani"], "Contoh: Datuk saya ialah seorang petani."),
      write(3, "Tulis satu ayat menggunakan kata penguat “sangat”, “amat” atau “paling”.", "Contoh: Gunung Kinabalu paling tinggi di Malaysia."),
    ],
  },
  {
    year: 5, slug: "ayat-aktif-pasif-songsang", title: "Misi Ayat Aktif, Pasif dan Songsang", skill: "Ayat Aktif, Pasif & Songsang", standard: "Tahun 5 · 5.3.3 Ayat aktif dan pasif; 5.3.4 Susunan biasa dan songsang",
    lesson: `Susunan biasa: subjek dahulu, kemudian predikat. Contoh: Adik sedang membaca buku cerita.
Susunan songsang: predikat dahulu, kemudian subjek. Contoh: Sedang membaca buku cerita adik itu.

Ayat aktif: Cikgu memuji murid itu.
Ayat pasif: Murid itu dipuji oleh cikgu.`,
    worked: ["Biasa: Kakak sedang menyiram bunga. Songsang: Sedang menyiram bunga kakak. Predikat (sedang menyiram bunga) pindah ke depan."],
    questions: [
      mcq(1, "Antara berikut, yang manakah ayat susunan biasa?", "Ibu sedang memasak di dapur.", ["Sedang memasak di dapur ibu.", "Di dapur sedang memasak ibu.", "Memasak ibu di dapur."], 0, "Subjek (ibu) dahulu: susunan biasa."),
      mcq(1, "Ayat manakah ialah ayat songsang?", "Sedang tidur nyenyak bayi itu.", ["Murid itu menjawab soalan.", "Pak Cik Ali ialah nelayan.", "Kirby memakan epal."], 2, "Predikat (sedang tidur nyenyak) di depan: songsang."),
      mcq(2, "Ayat pasif bagi “Cikgu memuji murid itu” ialah ...", "Murid itu dipuji oleh cikgu.", ["Murid itu memuji cikgu.", "Cikgu dipuji oleh murid itu.", "Dipuji cikgu murid memuji."], 1, "Murid menerima pujian: dipuji oleh cikgu."),
      mcq(2, "Ayat songsang bagi “Ayah sedang membasuh kereta di garaj.” ialah ...", "Sedang membasuh kereta di garaj, ayah.", ["Ayah di garaj kereta sedang membasuh.", "Kereta sedang ayah di garaj membasuh.", "Garaj sedang kereta ayah membasuh."], 2, "Predikat dahulu, subjek (ayah) di akhir."),
      cloze(2, "Ayat pasif: Bakul itu ___ oleh ibu ke pasar. (bawa)", ["dibawa"], "di + bawa = dibawa.", "Awalan di- + bawa."),
      cloze(3, "Ayat songsang: Sedang menyiram bunga ___. (Susunan biasa: Kakak sedang menyiram bunga.)", ["kakak"], "Subjek ialah kakak, diletakkan di akhir ayat songsang."),
      order(2, "Susun perkataan menjadi ayat songsang (predikat dahulu).", ["Sedang", "berlari", "laju", "kanak-kanak", "itu"],
        ["Sedang berlari laju kanak-kanak itu"], "Ayat songsang: Sedang berlari laju kanak-kanak itu."),
      write(3, "Tukarkan ayat ini kepada ayat pasif dan tulis jawapanmu: “Kakak menyapu lantai.”", "Lantai disapu oleh kakak."),
    ],
  },
];
