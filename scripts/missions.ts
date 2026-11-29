// Starter missions: original content so the kid can try every question type, with lessons.
import type { NewQuestion } from "../src/content";

export const SUBJECTS: [id: string, name: string, language: "ms" | "zh" | "en"][] = [
  ["bm", "Bahasa Malaysia", "ms"],
  ["english", "English", "en"],
  ["bc", "Bahasa Cina", "zh"],
  ["math", "Matematik", "zh"],
  ["sains", "Sains", "zh"],
  ["sejarah", "Sejarah", "zh"],
];

export interface Mission {
  key: string; code: string; subject: string; year: number; title: string; skill: string;
  lesson: string; worked: string[]; questions: NewQuestion[];
}

const KEBUN = "Pada pagi Sabtu, Kirby ternampak Waddle Dee duduk bersedih di tepi kebunnya. Semua pokok sayur kelihatan layu kerana sudah seminggu hujan tidak turun. Sungai pula terletak jauh dari kebun itu.\n\nKirby mendapat satu idea. Dia mengajak kawan-kawannya membawa baldi dan berbaris dari sungai ke kebun. Mereka menghantar baldi berisi air daripada seorang kepada seorang. Menjelang tengah hari, semua pokok sudah disiram. Waddle Dee tersenyum lebar dan berjanji akan berkongsi hasil kebunnya dengan mereka.";

export const MISSIONS: Mission[] = [
  {
    key: "m1", code: "mission-kirby-kata-hubung", subject: "bm", year: 4, title: "Misi Kirby: Kata Hubung", skill: "Kata Hubung",
    lesson: `Kata hubung menyambung dua idea.

dan = tambah. Contoh: Kirby makan epal dan pisang.
tetapi = berlawanan. Contoh: Kirby kecil tetapi berani.
kerana = sebab. Contoh: Kirby gembira kerana dia menang.
atau = pilihan. Contoh: Kamu mahu pedang atau perisai?`,
    worked: ["Kirby lapar ___ dia belum makan. Fikir: bahagian kedua memberi SEBAB. Jawapan: kerana."],
    questions: [
      { type: "mcq", level: 1, stem: "Kirby lapar ___ dia belum makan.", hint: "Bahagian kedua memberi sebab.", options: ["dan", "kerana", "atau", "tetapi"], answer: 1, explanation: "“kerana” memberi sebab (because)." },
      { type: "mcq", level: 1, stem: "Waddle Dee membawa roti ___ susu untuk Kirby.", hint: "Dua benda dibawa bersama.", options: ["tetapi", "kerana", "dan", "supaya"], answer: 2, explanation: "“dan” menambah satu lagi benda (and)." },
      { type: "mcq", level: 2, stem: "Pedang Kirby kecil ___ sangat tajam.", options: ["atau", "tetapi", "kerana", "supaya"], answer: 1, explanation: "“kecil” dan “tajam” dibandingkan secara berlawanan: tetapi (but)." },
      { type: "mcq", level: 2, stem: "Kamu mahu jadi Kirby Pedang ___ Kirby Api? Pilih satu sahaja.", options: ["dan", "atau", "kerana", "tetapi"], answer: 1, explanation: "“atau” untuk pilihan (or)." },
      { type: "cloze_typed", level: 2, stem: "Kirby tidak takut ___ dia berani. (Pilih: kerana, tetapi, atau)", accepted: ["kerana"], explanation: "Dia berani ialah sebabnya: kerana." },
      { type: "cloze_typed", level: 3, stem: "King Dedede besar dan kuat, ___ Kirby tetap menang. (Pilih: tetapi, kerana, atau)", accepted: ["tetapi"], explanation: "Hasilnya berlawanan dengan jangkaan: tetapi." },
      { type: "order_words", level: 2, stem: "Susun perkataan menjadi ayat yang betul.", options: ["Kirby", "gembira", "kerana", "dia", "menang"], accepted: ["Kirby gembira kerana dia menang", "Dia gembira kerana Kirby menang", "Kirby menang kerana dia gembira", "Dia menang kerana Kirby gembira"], explanation: "Contoh: Kirby gembira kerana dia menang." },
      { type: "write_sentence", level: 3, stem: "Tulis satu ayat tentang Kirby menggunakan perkataan “kerana”.", explanation: "Contoh: Kirby menyedut musuh kerana mahu menolong kawannya." },
    ],
  },
  {
    key: "m2", code: "mission-terraria-kata-sendi", subject: "bm", year: 4, title: "Misi Terraria: Kata Sendi Nama", skill: "Kata Sendi Nama",
    lesson: `Kata sendi nama menunjukkan tempat, arah atau orang.

di = berada di tempat itu. Contoh: Peti harta ada di dalam gua.
ke = pergi menuju tempat. Contoh: Saya pergi ke hutan.
dari = datang daripada tempat. Contoh: Saya balik dari gua.
kepada = untuk seseorang. Contoh: Beri obor kepada kawan.`,
    worked: ["Saya pergi ___ sungai. Fikir: saya MENUJU sungai. Jawapan: ke."],
    questions: [
      { type: "mcq", level: 1, stem: "Pemain itu tidur ___ dalam rumah kayu.", hint: "Dia berada di tempat itu.", options: ["ke", "di", "dari", "kepada"], answer: 1, explanation: "Berada di tempat: di (in/at)." },
      { type: "mcq", level: 1, stem: "Dia berjalan dari rumah ___ gua untuk mencari emas.", hint: "Dia menuju gua.", options: ["ke", "di", "kepada", "pada"], answer: 0, explanation: "Menuju tempat: ke (to)." },
      { type: "mcq", level: 2, stem: "Guide memberikan peta ___ pemain.", options: ["ke", "di", "kepada", "dari"], answer: 2, explanation: "Untuk seseorang: kepada." },
      { type: "mcq", level: 2, stem: "Dia baru balik ___ gua yang gelap.", options: ["di", "dari", "kepada", "pada"], answer: 1, explanation: "Datang daripada tempat: dari (from)." },
      { type: "cloze_typed", level: 2, stem: "Slime melompat dari bukit ___ sungai. (Pilih: ke, di, kepada)", accepted: ["ke"], explanation: "Dari bukit menuju sungai: ke." },
      { type: "cloze_typed", level: 3, stem: "Pedagang itu menjual obor ___ kedainya. (Pilih: di, ke, kepada)", accepted: ["di"], explanation: "Tempat dia menjual: di." },
      { type: "order_words", level: 2, stem: "Susun perkataan menjadi ayat yang betul.", options: ["Dia", "menyimpan", "emas", "di", "dalam", "peti"], accepted: ["Dia menyimpan emas di dalam peti"], explanation: "Dia menyimpan emas di dalam peti." },
      { type: "write_sentence", level: 3, stem: "Tulis satu ayat tentang rumah kamu dalam Terraria menggunakan perkataan “di”.", explanation: "Contoh: Saya meletakkan obor di dalam rumah saya." },
    ],
  },
  {
    key: "m3", code: "mission-kirby-bacaan-kebun", subject: "bm", year: 4, title: "Misi Bacaan: Kebun Waddle Dee", skill: "Kefahaman",
    lesson: `Cara menjawab soalan kefahaman:

1. Baca petikan sampai habis.
2. Baca soalan dan cari kata penting.
3. Cari ayat dalam petikan yang menjawabnya.
4. Jawab dalam ayat penuh. Mula dengan huruf besar dan tamat dengan noktah.`,
    worked: ["Soalan: Di manakah Waddle Dee duduk? Jawapan penuh: Waddle Dee duduk di tepi kebunnya."],
    questions: [
      { type: "mcq", level: 1, passage: KEBUN, stem: "Mengapakah pokok sayur menjadi layu?", hint: "Cari ayat kedua.", options: ["Hujan tidak turun selama seminggu", "Kirby memijak pokok itu", "Sungai melimpah ke kebun", "Waddle Dee menjual pokok itu"], answer: 0, explanation: "Petikan: sudah seminggu hujan tidak turun." },
      { type: "write_sentence", level: 2, passage: KEBUN, stem: "Apakah idea Kirby untuk menyelamatkan kebun itu? Jawab dalam ayat penuh.", hint: "Cari ayat yang bermula dengan “Dia mengajak”.", explanation: "Contoh: Kirby mengajak kawan-kawannya menghantar air dari sungai ke kebun dengan baldi." },
      { type: "write_sentence", level: 2, passage: KEBUN, stem: "Bagaimanakah perasaan Waddle Dee pada akhir cerita? Mengapa?", hint: "Lihat ayat terakhir.", explanation: "Contoh: Waddle Dee gembira kerana semua pokok sayurnya sudah disiram." },
      { type: "write_sentence", level: 3, passage: KEBUN, stem: "Apakah nilai baik yang ditunjukkan oleh Kirby dan kawan-kawannya? Beri satu sebab.", explanation: "Contoh: Mereka bekerjasama kerana mereka menghantar baldi daripada seorang kepada seorang." },
      { type: "write_sentence", level: 4, passage: KEBUN, stem: "Jika kamu berada di situ, apakah yang akan kamu lakukan? Tulis dua ayat.", explanation: "Contoh: Saya akan membantu mengangkat air. Saya juga akan mengajak jiran saya membantu." },
    ],
  },
];
