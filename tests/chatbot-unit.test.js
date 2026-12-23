const test = require('node:test');
const assert = require('node:assert/strict');
const { Op } = require('sequelize');
const { understand, answer } = require('../services/chatbot');

test('Asisten memahami saran, pencarian dan pesan tak dikenali', () => {
  const pairs = [
    ['Ringkas praktikum saya', 'ringkasan'],
    ['Kapan sesi berikutnya?', 'jadwal'],
    ['Log terbaru', 'log'],
    ['Alat dan Bahan', 'alat'],
    ['Daftar mata praktikum', 'mata'],
    ['Riwayat sesi', 'sesi'],
    ['Dokumentasi terbaru', 'dokumentasi'],
    ['Bantuan', 'bantuan'],
    ['Biologi', 'tidak_dikenal'],
  ];
  for (const [question, intent] of pairs) {
    assert.equal(understand(question).intent, intent, question);
  }
  assert.deepEqual(understand('Tolong carikan  Alat   UKUR!'), { intent: 'cari', query: 'alat ukur' });
});

test('Ringkasan dan pencarian selalu menerapkan cakupan pengguna ke kelima fitur', async () => {
  const paths = ['mata-praktikum', 'sesi-praktikum', 'log-praktikum', 'alat-bahan', 'dokumentasi'];
  const counted = [];
  const searched = [];
  const resources = paths.map(path => ({
    path,
    model: {
      primaryKeyAttribute: 'id',
      count(options) {
        assert.equal(options.owner, 25);
        counted.push(path);
        return 2;
      },
      findAll(options) {
        assert.equal(options.owner, 25);
        assert.equal(options.where.term, 'titrasi');
        assert.equal(options.limit, 3);
        searched.push(path);
        return path === 'log-praktikum' ? [{ judul_kegiatan: 'Titrasi 1' }] : [];
      },
    },
  }));
  const repo = {
    resources,
    ownedBy: (resource, owner, where) => ({ owner, where }),
    textSearch: (resource, term) => ({ term }),
  };
  const summary = await answer('Ringkasan', 25, repo, Op);
  assert.match(summary.reply, /Mata praktikum — 2/);
  assert.deepEqual(counted, paths);
  const result = await answer('Cari titrasi', 25, repo, Op);
  assert.match(result.reply, /Titrasi 1/);
  assert.deepEqual(searched, paths);
});

test('Jadwal mulai dari tanggal WIB dan diurutkan dari sesi paling dekat', async () => {
  const repo = {
    resources: [{
      path: 'sesi-praktikum',
      model: {
        primaryKeyAttribute: 'id_sesi',
        findAll(options) {
          assert.equal(options.owner, 25);
          assert.match(options.where.tanggal[Op.gte], /^\d{4}-\d{2}-\d{2}$/);
          assert.deepEqual(options.order[0], ['tanggal', 'ASC']);
          assert.equal(options.limit, 5);
          return [{ tanggal: '2031-07-15', judul_sesi: 'Mikroskop', pertemuan: 3 }];
        },
      },
    }],
    ownedBy: (resource, owner, where) => ({ owner, where }),
  };
  const result = await answer('Jadwal berikutnya', 25, repo, Op);
  assert.match(result.reply, /15 Jul 2031 · Mikroskop \(pertemuan 3\)/);
});
