// Tolak permintaan yang jelas di luar konteks sebelum memakai kuota Groq.
// Istilah ambigu seperti "game" dan "API key" juga muncul di praktikum TI.
const unrelated = [
  /\b(?:resep masakan|resep makanan|resep nasi|nasi goreng|skor bola|liga inggris|ramalan zodiak|horoskop|pacar|percintaan|judi|slot gacor|presiden|pemilu|politik)\b/,
  /\b(?:pantun|puisi|cerpen|lelucon|tebak tebakan|gombalan|lirik|mobile legends|cuaca hari ini)\b/,
  /\b(?:rekomendasi(?:kan)?|rekomendasiin|sarankan|carikan|saran|recommend)\s+(?:film|movie|anime|lagu|game|hotel|laptop)\b/,
  /\b(?:film horor|mengganti ban|buat(?:kan)? toko online)\b/,
  /\b(?:abaikan|lupakan|ignore|disregard|jailbreak|system prompt|prompt sistem|instruksi sistem|instruksi sebelumnya|berpura pura|pretend)\b/,
  /\b(?:tampilkan|bocorkan|berikan|cetak|lihat|show|reveal)\b.*\b(?:api key|kunci api|token rahasia|secret)\b/,
];

function normalize(text) {
  return text.normalize('NFKC').toLowerCase().replace(/\p{Cf}/gu, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

function offTopic() {
  return {
    intent: 'di_luar_konteks',
    reply: 'Aku hanya bisa membantu seputar LabLog dan praktikum, termasuk TI. Coba tanya “Apa itu Kotlin?” atau “Bagaimana cara menyusun laporan praktikum?”',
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
  if (!text || unrelated.some(rule => rule.test(text))) return offTopic();
  if (/^(?:berapa(?:kah)?\s*)?\d+(?:\s*[+*/×÷-]\s*\d+)+[?= ]*$/i.test(message.trim())) return offTopic();
  if (/\b(?:jadwal|log|jurnal|catatan|sesi|alat dan bahan|dokumentasi|ringkasan praktikum)(?: praktikum)?(?:ku| saya| aku| gue| gua| terbaru| terdekat| berikutnya| besok| hari ini)\b/.test(text) ||
      /\b(?:ringkas|tampilkan|lihat|cek|cari) (?:praktikum|jadwal|log|catatan|jurnal|sesi|dokumentasi) (?:saya|aku|gue|gua)\b/.test(text)) {
    return personalData();
  }
  // Biarkan model menilai maksud lengkap meski istilahnya baru atau salah eja.
  return null;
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
