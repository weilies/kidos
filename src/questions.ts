export const SUBJECT = "bm";

export const SKILLS = ["Kosa Kata", "Tatabahasa", "Imbuhan", "Peribahasa", "Kefahaman"] as const;
export type Skill = (typeof SKILLS)[number];
type L = 1 | 2 | 3;

export interface Question {
  id: string;
  skill: Skill;
  level: L;
  q: string;
  passage?: string;
  options: string[];
  answer: number; // index into options
  why: string; // shown after answering
  core?: boolean; // part of the fixed monthly assessment
}

const P1 =
  "Hari Sabtu lalu, Kai Xuan dan keluarganya pergi ke Pasar Malam Seri Alam. Dia membeli sebungkus kuih keria untuk adiknya. Ibunya membeli sayur dan ikan. Walaupun hari hujan, pasar malam itu masih ramai pengunjung. Kai Xuan sangat gembira kerana dapat makan murtabak kegemarannya.";
const P2 =
  "Kirby ialah makhluk bulat berwarna merah jambu. Dia tinggal di Dream Land. Kirby suka makan dan boleh menyedut musuh dengan mulutnya. Dia sering membantu kawan-kawannya yang dalam bahaya.";
const P3 =
  "Pada hujung minggu, Adam membantu ayahnya menanam pokok di kebun. Mereka menanam sepuluh batang pokok cili dan lima batang pokok terung. Adam menyiram pokok itu setiap pagi sebelum ke sekolah. Selepas dua bulan, pokok-pokok itu berbuah dan Adam sangat bangga.";

// core = the original 20 baseline/assessment questions (ids k1-4, t1-4, i1-4, p1-4, r1-4)
const q = (
  id: string, skill: Skill, level: L, text: string, options: string[], answer: number, why: string, passage?: string,
): Question => ({ id, skill, level, q: text, options, answer, why, passage, core: /^[ktipr][1-4]$/.test(id) });

export const QUESTIONS: Question[] = [
  // ---- Kosa Kata
  q("k1", "Kosa Kata", 1, "Apakah maksud “gembira”?", ["sedih", "riang", "marah", "penat"], 1, "Gembira = riang = happy."),
  q("k2", "Kosa Kata", 1, "Lawan kata bagi “rajin” ialah ...", ["malas", "cerdik", "kuat", "cepat"], 0, "Rajin (hardworking) lawannya malas (lazy)."),
  q("k3", "Kosa Kata", 1, "Persamaan kata bagi “cantik” ialah ...", ["buruk", "indah", "kotor", "lama"], 1, "Cantik = indah = beautiful."),
  q("k4", "Kosa Kata", 1, "Doktor bekerja di ...", ["bengkel", "pasar", "hospital", "stesen minyak"], 2, "Doktor bekerja di hospital."),
  q("k5", "Kosa Kata", 1, "Haiwan yang menghasilkan susu ialah ...", ["ayam", "lembu", "ikan", "burung"], 1, "Lembu menghasilkan susu."),
  q("k6", "Kosa Kata", 1, "Lawan kata bagi “besar” ialah ...", ["kecil", "tinggi", "panjang", "luas"], 0, "Besar >< kecil."),
  q("k7", "Kosa Kata", 2, "Persamaan kata bagi “pandai” ialah ...", ["bodoh", "pintar", "lemah", "lambat"], 1, "Pandai = pintar = clever."),
  q("k8", "Kosa Kata", 2, "Tempat untuk meminjam buku ialah ...", ["perpustakaan", "padang", "kantin", "makmal"], 0, "Buku dipinjam di perpustakaan (library)."),
  q("k9", "Kosa Kata", 3, "“Berjimat-cermat” bermaksud ...", ["berbelanja dengan berhati-hati", "membazir wang", "menyimpan makanan", "bekerja keras"], 0, "Berjimat-cermat = tidak membazir, berbelanja dengan bijak."),
  q("k10", "Kosa Kata", 3, "Persamaan kata bagi “termenung” ialah ...", ["menjerit", "melompat", "mengelamun", "menyanyi"], 2, "Termenung = mengelamun (daydreaming)."),

  // ---- Tatabahasa
  q("t1", "Tatabahasa", 1, "Yang manakah kata kerja?", ["Kirby", "menyedut", "merah jambu", "bulat"], 1, "Menyedut ialah perbuatan (kata kerja)."),
  q("t2", "Tatabahasa", 1, "Yang manakah kata adjektif (kata sifat)?", ["berlari", "pedang", "kuat", "makan"], 2, "Kuat menerangkan sifat."),
  q("t3", "Tatabahasa", 2, "Optimus Prime dan Bumblebee ialah Autobot. ___ melawan Decepticon.", ["Dia", "Kami", "Mereka", "Kamu"], 2, "Dua watak yang diceritakan = mereka (they)."),
  q("t4", "Tatabahasa", 2, "Saya suka nasi ___ ibu suka mi.", ["dan", "tetapi", "atau", "supaya"], 1, "Tetapi menunjukkan perbezaan (but)."),
  q("t5", "Tatabahasa", 1, "Yang manakah kata nama?", ["berlari", "meja", "cantik", "membaca"], 1, "Meja ialah nama benda (kata nama)."),
  q("t6", "Tatabahasa", 1, "Kirby suka makan ___ yang manis.", ["kek", "berlari", "cantik", "tinggi"], 0, "Selepas “makan” perlu kata nama benda: kek."),
  q("t7", "Tatabahasa", 2, "Pilih ayat yang betul.", ["Mereka sedang bermain bola di padang.", "Mereka sedang bola bermain di padang.", "Bermain mereka sedang bola di padang.", "Padang di bola bermain sedang mereka."], 0, "Susunan: siapa + buat apa + apa + di mana."),
  q("t8", "Tatabahasa", 2, "Dalam ayat “Optimus Prime sangat berani”, kata penguat ialah ...", ["Optimus", "sangat", "berani", "Prime"], 1, "Sangat menguatkan makna sifat “berani”."),
  q("t9", "Tatabahasa", 2, "Kami pergi ___ sekolah dengan basikal.", ["ke", "di", "daripada", "pada"], 0, "Ke = menuju ke tempat."),
  q("t10", "Tatabahasa", 3, "Hadiah itu diberikan ___ guru besar.", ["di", "ke", "kepada", "dari"], 2, "Kepada digunakan untuk orang."),

  // ---- Imbuhan
  q("i1", "Imbuhan", 2, "Kirby ___ musuh dengan mulutnya. (sedut)", ["menyedut", "mensedut", "mengsedut", "menyedutan"], 0, "me- + sedut = menyedut (s luluh jadi ny)."),
  q("i2", "Imbuhan", 1, "Adik ___ di taman. (lari)", ["melari", "berlari", "terlari", "larian"], 1, "ber- + lari = berlari."),
  q("i3", "Imbuhan", 2, "Orang yang bermain bola ialah ___ bola.", ["permain", "pemain", "memain", "mainan"], 1, "pe- + main = pemain (orang yang melakukan)."),
  q("i4", "Imbuhan", 2, "Terraria ialah ___ kegemaran saya.", ["bermain", "pemain", "permainan", "memain"], 2, "per- + main + -an = permainan (game)."),
  q("i5", "Imbuhan", 1, "Ali ___ buku di perpustakaan. (baca)", ["membaca", "mebaca", "mengbaca", "berbaca"], 0, "me- + baca = membaca."),
  q("i6", "Imbuhan", 2, "Gelas itu ___ dari meja. (jatuh)", ["berjatuh", "terjatuh", "menjatuh", "jatuhan"], 1, "ter- + jatuh = terjatuh (tidak sengaja)."),
  q("i7", "Imbuhan", 2, "Orang yang menjual sayur ialah ___ sayur. (jual)", ["pejual", "penjual", "menjual", "jualan"], 1, "pe- + jual = penjual."),
  q("i8", "Imbuhan", 1, "Ibu ___ nasi di dapur. (masak)", ["bermasak", "memasak", "masakan", "pemasak"], 1, "me- + masak = memasak."),
  q("i9", "Imbuhan", 3, "Ayah ___ pagar itu dengan cat. (cat)", ["mencat", "memcat", "mengecat", "mengcat"], 2, "Kata dasar satu suku kata: me- jadi menge- → mengecat."),
  q("i10", "Imbuhan", 3, "Murid itu ___ tugasan kepada guru. (hantar)", ["menhantar", "menghantar", "membantar", "mengantar"], 1, "meng- + hantar = menghantar (h kekal)."),

  // ---- Peribahasa & simpulan bahasa
  q("p1", "Peribahasa", 3, "“Bagai aur dengan tebing” bermaksud ...", ["saling bergantung dan hidup rukun", "sangat marah", "sangat kaya", "sangat pandai"], 0, "Aur dan tebing saling menyokong: hubungan erat."),
  q("p2", "Peribahasa", 2, "“Rajin pangkal pandai” bermaksud ...", ["orang rajin belajar akan menjadi pandai", "orang pandai tidak perlu belajar", "orang malas akan kaya", "rajin makan akan sihat"], 0, "Kerajinan membawa kepada kepandaian."),
  q("p3", "Peribahasa", 2, "“Ringan tulang” bermaksud ...", ["sakit tulang", "kurus", "rajin bekerja", "malas"], 2, "Ringan tulang (simpulan bahasa) = rajin bekerja."),
  q("p4", "Peribahasa", 2, "“Berat sama dipikul, ringan sama dijinjing” bermaksud ...", ["bergaduh", "bekerjasama", "bersaing", "berebut"], 1, "Susah senang dikongsi bersama = bekerjasama."),
  q("p5", "Peribahasa", 1, "“Panjang tangan” bermaksud ...", ["suka mencuri", "tangan yang panjang", "pandai melukis", "suka membantu"], 0, "Panjang tangan (simpulan bahasa) = suka mencuri."),
  q("p6", "Peribahasa", 1, "“Murah hati” bermaksud ...", ["harga murah", "suka memberi dan baik hati", "mudah marah", "sedih"], 1, "Murah hati = pemurah, suka memberi."),
  q("p7", "Peribahasa", 2, "“Ada udang di sebalik batu” bermaksud ...", ["ada maksud tersembunyi", "ada udang besar", "ada batu besar", "ada makanan enak"], 0, "Ada niat atau maksud yang tidak diberitahu."),
  q("p8", "Peribahasa", 2, "“Bagai kucing dengan anjing” bermaksud ...", ["sentiasa bergaduh", "berkawan baik", "suka makan", "berlari laju"], 0, "Dua pihak yang selalu bertengkar."),
  q("p9", "Peribahasa", 3, "“Harapkan pagar, pagar makan padi” bermaksud ...", ["orang yang dipercayai mengkhianati kita", "pagar rosak", "padi banyak", "petani rajin"], 0, "Orang yang kita harap menjaga, dia pula yang merosakkan."),
  q("p10", "Peribahasa", 3, "“Sedikit demi sedikit, lama-lama menjadi bukit” mengajar kita supaya ...", ["menyimpan wang sedikit demi sedikit", "membazir", "tidur awal", "berlari pantas"], 0, "Usaha atau simpanan kecil yang berterusan akan menjadi banyak."),

  // ---- Kefahaman
  q("r1", "Kefahaman", 1, "Ke manakah Kai Xuan pergi pada hari Sabtu?", ["Sekolah", "Pasar Malam Seri Alam", "Hospital", "Kedai buku"], 1, "Ayat pertama: pergi ke Pasar Malam Seri Alam.", P1),
  q("r2", "Kefahaman", 1, "Apakah yang dibeli oleh Kai Xuan untuk adiknya?", ["murtabak", "sayur", "kuih keria", "ikan"], 2, "Dia membeli sebungkus kuih keria untuk adiknya.", P1),
  q("r3", "Kefahaman", 2, "Mengapakah Kai Xuan sangat gembira?", ["Dia dapat makan murtabak kegemarannya", "Hari tidak hujan", "Dia membeli ikan", "Dia bertemu kawan"], 0, "Dia gembira kerana dapat makan murtabak.", P1),
  q("r4", "Kefahaman", 1, "Bagaimanakah keadaan cuaca pada hari itu?", ["panas", "cerah", "hujan", "berangin kuat"], 2, "“Walaupun hari hujan ...”", P1),
  q("r5", "Kefahaman", 1, "Di manakah Kirby tinggal?", ["Dream Land", "Pasar Malam", "Sekolah", "Hospital"], 0, "Dia tinggal di Dream Land.", P2),
  q("r6", "Kefahaman", 2, "Apakah yang boleh Kirby lakukan dengan mulutnya?", ["menyanyi", "menyedut musuh", "memasak", "menulis"], 1, "Kirby boleh menyedut musuh dengan mulutnya.", P2),
  q("r7", "Kefahaman", 3, "Mengapakah Kirby dianggap baik hati?", ["Dia sering membantu kawan yang dalam bahaya", "Dia berwarna merah jambu", "Dia suka makan", "Dia tinggal di Dream Land"], 0, "Sifat baik hati dilihat daripada perbuatannya membantu kawan.", P2),
  q("r8", "Kefahaman", 1, "Berapakah batang pokok cili yang ditanam?", ["lima", "sepuluh", "dua", "lima belas"], 1, "Mereka menanam sepuluh batang pokok cili.", P3),
  q("r9", "Kefahaman", 2, "Bilakah Adam menyiram pokok?", ["setiap petang", "setiap pagi sebelum ke sekolah", "waktu malam", "hari Ahad sahaja"], 1, "Adam menyiram pokok setiap pagi sebelum ke sekolah.", P3),
  q("r10", "Kefahaman", 3, "Berapakah jumlah semua pokok yang ditanam?", ["lima belas", "sepuluh", "lima", "dua puluh"], 0, "10 pokok cili + 5 pokok terung = 15.", P3),
];
