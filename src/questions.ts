export const QUIZ_ID = "bm-d4-baseline-v1";

export const SKILLS = ["Kosa Kata", "Tatabahasa", "Imbuhan", "Peribahasa", "Kefahaman"] as const;
export type Skill = (typeof SKILLS)[number];

export interface Question {
  id: string;
  skill: Skill;
  q: string;
  passage?: string;
  options: string[];
  answer: number; // index into options
  why: string; // shown after submit
}

const PASSAGE =
  "Hari Sabtu lalu, Kai Xuan dan keluarganya pergi ke Pasar Malam Seri Alam. Dia membeli sebungkus kuih keria untuk adiknya. Ibunya membeli sayur dan ikan. Walaupun hari hujan, pasar malam itu masih ramai pengunjung. Kai Xuan sangat gembira kerana dapat makan murtabak kegemarannya.";

export const QUESTIONS: Question[] = [
  // Kosa Kata
  { id: "k1", skill: "Kosa Kata", q: "Apakah maksud \"gembira\"?", options: ["sedih", "riang", "marah", "penat"], answer: 1, why: "Gembira = riang = happy." },
  { id: "k2", skill: "Kosa Kata", q: "Lawan kata bagi \"rajin\" ialah ...", options: ["malas", "cerdik", "kuat", "cepat"], answer: 0, why: "Rajin (hardworking) lawannya malas (lazy)." },
  { id: "k3", skill: "Kosa Kata", q: "Persamaan kata bagi \"cantik\" ialah ...", options: ["buruk", "indah", "kotor", "lama"], answer: 1, why: "Cantik = indah = beautiful." },
  { id: "k4", skill: "Kosa Kata", q: "Doktor bekerja di ...", options: ["bengkel", "pasar", "hospital", "stesen minyak"], answer: 2, why: "Doktor bekerja di hospital." },

  // Tatabahasa
  { id: "t1", skill: "Tatabahasa", q: "Yang manakah kata kerja?", options: ["Kirby", "menyedut", "merah jambu", "bulat"], answer: 1, why: "Menyedut ialah perbuatan (kata kerja)." },
  { id: "t2", skill: "Tatabahasa", q: "Yang manakah kata adjektif (kata sifat)?", options: ["berlari", "pedang", "kuat", "makan"], answer: 2, why: "Kuat menerangkan sifat." },
  { id: "t3", skill: "Tatabahasa", q: "Optimus Prime dan Bumblebee ialah Autobot. ___ melawan Decepticon.", options: ["Dia", "Kami", "Mereka", "Kamu"], answer: 2, why: "Dua orang/watak yang diceritakan = mereka (they)." },
  { id: "t4", skill: "Tatabahasa", q: "Saya suka nasi ___ ibu suka mi.", options: ["dan", "tetapi", "atau", "supaya"], answer: 1, why: "Tetapi menunjukkan perbezaan (but)." },

  // Imbuhan
  { id: "i1", skill: "Imbuhan", q: "Kirby ___ musuh dengan mulutnya. (sedut)", options: ["menyedut", "mensedut", "mengsedut", "menyedutan"], answer: 0, why: "me- + sedut = menyedut (s luluh jadi ny)." },
  { id: "i2", skill: "Imbuhan", q: "Adik ___ di taman. (lari)", options: ["melari", "berlari", "terlari", "larian"], answer: 1, why: "ber- + lari = berlari." },
  { id: "i3", skill: "Imbuhan", q: "Orang yang bermain bola ialah ___ bola.", options: ["permain", "pemain", "memain", "mainan"], answer: 1, why: "pe- + main = pemain (orang yang melakukan)." },
  { id: "i4", skill: "Imbuhan", q: "Terraria ialah ___ kegemaran saya.", options: ["bermain", "pemain", "permainan", "memain"], answer: 2, why: "per- + main + -an = permainan (game)." },

  // Peribahasa & simpulan bahasa
  { id: "p1", skill: "Peribahasa", q: "\"Bagai aur dengan tebing\" bermaksud ...", options: ["saling bergantung dan hidup rukun", "sangat marah", "sangat kaya", "sangat pandai"], answer: 0, why: "Aur dan tebing saling menyokong: hubungan erat, saling membantu." },
  { id: "p2", skill: "Peribahasa", q: "\"Rajin pangkal pandai\" bermaksud ...", options: ["orang rajin belajar akan menjadi pandai", "orang pandai tidak perlu belajar", "orang malas akan kaya", "rajin makan akan sihat"], answer: 0, why: "Kerajinan membawa kepada kepandaian." },
  { id: "p3", skill: "Peribahasa", q: "\"Ringan tulang\" bermaksud ...", options: ["sakit tulang", "kurus", "rajin bekerja", "malas"], answer: 2, why: "Ringan tulang (simpulan bahasa) = rajin bekerja." },
  { id: "p4", skill: "Peribahasa", q: "\"Berat sama dipikul, ringan sama dijinjing\" bermaksud ...", options: ["bergaduh", "bekerjasama", "bersaing", "berebut"], answer: 1, why: "Susah senang dikongsi bersama = bekerjasama." },

  // Kefahaman
  { id: "r1", skill: "Kefahaman", passage: PASSAGE, q: "Ke manakah Kai Xuan pergi pada hari Sabtu?", options: ["Sekolah", "Pasar Malam Seri Alam", "Hospital", "Kedai buku"], answer: 1, why: "Ayat pertama: pergi ke Pasar Malam Seri Alam." },
  { id: "r2", skill: "Kefahaman", passage: PASSAGE, q: "Apakah yang dibeli oleh Kai Xuan untuk adiknya?", options: ["murtabak", "sayur", "kuih keria", "ikan"], answer: 2, why: "Dia membeli sebungkus kuih keria untuk adiknya." },
  { id: "r3", skill: "Kefahaman", passage: PASSAGE, q: "Mengapakah Kai Xuan sangat gembira?", options: ["Dia dapat makan murtabak kegemarannya", "Hari tidak hujan", "Dia membeli ikan", "Dia bertemu kawan"], answer: 0, why: "Dia gembira kerana dapat makan murtabak." },
  { id: "r4", skill: "Kefahaman", passage: PASSAGE, q: "Bagaimanakah keadaan cuaca pada hari itu?", options: ["panas", "cerah", "hujan", "berangin kuat"], answer: 2, why: "\"Walaupun hari hujan ...\"" },
];
