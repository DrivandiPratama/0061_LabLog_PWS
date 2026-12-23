// Pertanyaan dipetakan ke operasi baca yang tetap. Teks pengguna tidak pernah
// menjadi nama kolom, nama tabel, maupun perintah SQL.
function understand(message) {
  const text = message.toLowerCase().replace(/\s+/g, ' ').replace(/[?.!]+$/, '').trim();
  const search = text.match(/\b(?:cari(?:kan)?|temukan)\b[: ]*(.*)/);
  if (search) {
    const query = search[1].trim();
    return query ? { intent: 'cari', query } : { intent: 'bantuan' };
  }

  const rules = [
    ['ringkasan', /\b(ringkas(an|kan)?|rekap|statistik|total|berapa|jumlah|rangkuman|progres)\b/],
    ['dokumentasi', /\b(dokumentasi|dokumen|berkas|lampiran|file|foto)\b/],
    ['alat', /\b(alat|peralatan|bahan|perlengkapan|inventaris)\b/],
    ['log', /\b(log|catatan|jurnal|laporan|pengamatan|kegiatan)\b/],
    ['jadwal', /\b(jadwal|kapan|berikutnya|terdekat|mendatang|selanjutnya|besok|hari ini)\b/],
    ['sesi', /\b(sesi|pertemuan|riwayat)\b/],
    ['mata', /\b(mata|matkul|matprak|daftar praktikum)\b/],
    ['bantuan', /\b(halo|hai|hi|bantu(an)?|help|cara|panduan|fitur|bisa apa)\b/],
  ];
  return { intent: rules.find(([, pattern]) => pattern.test(text))?.[0] || 'tidak_dikenal' };
}

const help = [
  'Aku bisa membaca data praktikum milikmu. Coba salah satu pertanyaan ini.',
  '• Ringkas praktikum saya',
  '• Daftar mata praktikum',
  '• Jadwal berikutnya',
  '• Daftar sesi',
  '• Log terbaru',
  '• Alat dan bahan',
  '• Dokumentasi terbaru',
  '• Cari titrasi',
  '',
  'Untuk menambah atau mengubah data, buka dokumentasi API.',
].join('\n');

const dateWIB = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Jakarta' });
const dateLabel = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Jakarta',
});

const views = {
  mata: {
    path: 'mata-praktikum', label: 'Mata praktikum',
    format: row => row.nama_mata_praktikum,
  },
  sesi: {
    path: 'sesi-praktikum', label: 'Sesi', orderBy: 'tanggal',
    format: row => `${dateLabel.format(new Date(row.tanggal))} · ${row.judul_sesi} (pertemuan ${row.pertemuan})`,
  },
  log: {
    path: 'log-praktikum', label: 'Log', orderBy: 'created_at',
    format: row => row.judul_kegiatan,
  },
  alat: {
    path: 'alat-bahan', label: 'Alat dan bahan',
    format: row => `${row.nama} × ${row.jumlah} (${row.jenis})`,
  },
  dokumentasi: {
    path: 'dokumentasi', label: 'Dokumentasi', orderBy: 'tanggal_upload',
    format: row => `${row.judul} · ${row.nama_file}`,
  },
};

async function answer(message, userId, { resources, ownedBy, textSearch }, Op) {
  const { intent, query } = understand(message);
  if (intent === 'bantuan') return { intent, reply: help };
  if (intent === 'tidak_dikenal') {
    return { intent, reply: 'Aku belum memahami pertanyaan itu.\n\n' + help };
  }

  const resourceFor = view => resources.find(resource => resource.path === view.path);
  if (intent === 'ringkasan') {
    const lines = await Promise.all(Object.values(views).map(async view => {
      const resource = resourceFor(view);
      const count = await resource.model.count(ownedBy(resource, userId));
      return `• ${view.label} — ${count}`;
    }));
    return { intent, reply: ['Ringkasan praktikum kamu', ...lines].join('\n') };
  }

  const upcoming = intent === 'jadwal';
  const day = upcoming && message.match(/\b(hari\s+ini|besok)\b/i)?.[0].toLowerCase();
  // WIB tidak menggunakan perubahan jam musiman.
  const date = dateWIB.format(new Date(Date.now() + (day === 'besok' ? 86400000 : 0)));
  async function list(view, limit) {
    const resource = resourceFor(view);
    let where = {};
    if (query) where = textSearch(resource, query);
    if (upcoming) where.tanggal = day ? date : { [Op.gte]: date };

    const order = [[resource.model.primaryKeyAttribute, 'DESC']];
    if (view.orderBy) order.unshift([view.orderBy, upcoming ? 'ASC' : 'DESC']);
    const rows = await resource.model.findAll({ ...ownedBy(resource, userId, where), order, limit });
    return rows.map(row => '• ' + view.format(row).replace(/\s+/g, ' '));
  }

  if (intent === 'cari') {
    const sections = await Promise.all(Object.values(views).map(async view => {
      const lines = await list(view, 3);
      return lines.length ? [view.label, ...lines].join('\n') : '';
    }));
    const results = sections.filter(Boolean).join('\n\n');
    return { intent, reply: results ? 'Hasil pencarian (maksimal 3 per kategori)\n\n' + results
      : 'Tidak ada hasil yang cocok. Coba kata kunci yang lebih singkat.' };
  }

  const view = upcoming ? views.sesi : views[intent];
  const rows = await list(view, 5);
  if (day) {
    const label = dateLabel.format(new Date(date)) + ' (WIB)';
    const reply = rows.length ? [`Jadwal ${label}`, ...rows].join('\n') : `Tidak ada sesi pada ${label}.`;
    return { intent, reply };
  }
  const title = upcoming ? 'Jadwal terdekat mulai hari ini (WIB)' : view.label + ' terbaru';
  const empty = upcoming
    ? 'Belum ada sesi hari ini atau setelahnya. Tambahkan sesi melalui menu Sesi Praktikum di dokumentasi API.'
    : `Belum ada data ${view.label.toLowerCase()}. Kamu bisa menambahkannya melalui dokumentasi API.`;
  return { intent, reply: rows.length ? [title, ...rows].join('\n') : empty };
}

module.exports = { understand, answer };
