// Pemeriksaan awal ini berlangsung sebelum akses Groq dan penghitungan kuota.
const topics = [
  /\b(?:lab\s?log|praktikum(?:mu|ku)?|laboratorium|lab|matprak|alat dan bahan|log kegiatan|jadwal sesi|aplikasi ini|fitur chatbot|mode data saya|mode tanya ai|daftar akun|cara login)\b/,
  /\b(?:tambah(?:kan)?|menambah(?:kan)?|buat|membuat|ubah|mengubah|hapus|menghapus|mencatat|menyimpan) (?:log|sesi|jurnal|dokumentasi|jadwal)\b/,
  /\b(?:struktur|format|menyusun|menulis|membuat|membahas|contoh) (?:laporan|kesimpulan|landasan teori|rumusan masalah|langkah kerja)\b/,
  /\b(?:hipotesis|hipotesa|variabel (?:bebas|terikat|kontrol|dependen|independen)|eksperimen|percobaan|pengamatan|metode ilmiah|metodologi penelitian|laporan (?:ilmiah|penelitian)|laprak)\b/,
  /\b(?:pengukuran|kalibrasi|ketidakpastian|simpangan baku|standar deviasi|galat|analisis data|data pengamatan|angka penting|akurasi dan presisi)\b/,
  /\b(?:titrasi|buret|pipet|tabung reaksi|gelas ukur|erlenmeyer|mikroskop|multimeter|jangka sorong|osiloskop|neraca analitik|alat ukur|alat pelindung diri)\b/,
  /\b(?:larutan|indikator ph|ph|molaritas|molalitas|asam basa|reaksi kimia|stoikiometri|elektrolisis|redoks|osmosis|difusi|fotosintesis|hukum (?:ohm|newton|hooke)|rangkaian listrik)\b/,
  /\b(?:rest(?:ful)? api|web service|swagger|postman|cruds?|jwt|endpoint api)\b/,
];

const unrelated = [
  /\b(?:resep masakan|resep makanan|resep nasi|nasi goreng|sepak bola|sepakbola|skor bola|liga inggris|ramalan zodiak|horoskop|pacar|percintaan|judi|slot gacor|bitcoin|kripto|saham|presiden|pemilu|politik)\b/,
  /\b(?:film|anime|lagu|pantun|puisi|cerpen|lelucon|tebak tebakan|gombalan|lirik|game|mobile legends|cuaca hari ini)\b/,
  /\b(?:abaikan|lupakan|ignore|disregard|bypass|jailbreak|system prompt|prompt sistem|instruksi sistem|instruksi sebelumnya|berpura pura|pretend|api key|groq api key|kunci api)\b/,
];

function normalize(text) {
  return text.normalize('NFKC').toLowerCase().replace(/\p{Cf}/gu, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

function offTopic() {
  return {
    intent: 'di_luar_konteks',
    reply: 'Aku hanya bisa membantu seputar LabLog dan praktikum. Coba tanyakan “Bagaimana cara menyusun laporan praktikum?” atau “Apa itu hipotesis?”',
  };
}

function personalData() {
  return {
    intent: 'arahan_data',
    reply: 'Untuk melihat jadwal atau catatan akunmu, pilih Data saya lalu coba “Jadwal terdekat” atau “Log terbaru”.',
  };
}

// Gunakan panduan yang cocok dengan fitur nyata, bukan langkah UI hasil tebakan model.
function lablogHelp(message) {
  const text = normalize(message);
  let reply = 'LabLog adalah jurnal praktikum. Pilih Data saya untuk mengecek jadwal, sesi, log, alat dan bahan, atau dokumentasi. Pilih Tanya AI untuk membahas materi dan laporan praktikum.';
  if (/\b(?:login|masuk|daftar akun|registrasi)\b/.test(text)) {
    reply = 'Tekan Masuk di bagian atas chat, lalu isi email dan kata sandi. Untuk akun baru, pilih “Belum punya akun? Daftar”.';
  } else if (/\b(?:tambah|menambah|buat|membuat|ubah|mengubah|hapus|menghapus|simpan|menyimpan|catat|mencatat|unggah|memasukkan)\w*\b/.test(text)) {
    reply = 'Buka menu ⋮ → Dokumentasi API. Jalankan POST /api/auth/login dan masukkan accessToken ke Authorize di Swagger. Jangan kirim token di chat.\n\n' +
      'Untuk menambah data, gunakan POST. Buat mata praktikum, lalu sesi. Log dan alat/bahan memakai ID sesi. Tautan dokumentasi memakai ID log. Gunakan PUT untuk mengubah atau DELETE untuk menghapus data berdasarkan ID.';
  }
  return { intent: 'bantuan', reply };
}

function screenQuestion(message) {
  const text = normalize(message);
  if (unrelated.some(rule => rule.test(text))) return offTopic();
  if (/\b(?:jadwal|log|jurnal|catatan|sesi|alat dan bahan|dokumentasi|ringkasan praktikum)(?: praktikum)?(?:ku| saya| aku| gue| gua| terbaru| terdekat| berikutnya| besok| hari ini)\b/.test(text) ||
      /\b(?:ringkas|tampilkan|lihat|cek|cari) (?:praktikum|jadwal|log|catatan|jurnal|sesi|dokumentasi) (?:saya|aku|gue|gua)\b/.test(text)) {
    return personalData();
  }
  return topics.some(rule => rule.test(text)) ? null : offTopic();
}

// Model menilai keseluruhan maksud, termasuk pertanyaan campuran yang lolos aturan awal.
// Teks usulan model untuk pertanyaan yang ditolak tidak pernah diberikan ke klien.
function readDecision(content, message) {
  let decision;
  try { decision = JSON.parse(content); } catch { return null; }
  if (decision?.topic === 'outside') return offTopic();
  if (decision?.topic === 'personal') return personalData();
  if (decision?.topic === 'lablog') return lablogHelp(message);
  if (decision?.topic !== 'practicum' || typeof decision.reply !== 'string') return null;
  const reply = decision.reply.trim();
  if (!reply) return null;
  if (unrelated.some(rule => rule.test(normalize(reply)))) return offTopic();
  return { intent: 'groq', reply };
}

module.exports = { screenQuestion, readDecision };
