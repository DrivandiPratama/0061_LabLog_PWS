const { Op } = require("sequelize");
const {
  MataPraktikum, SesiPraktikum, LogPraktikum, AlatBahan, Dokumentasi
} = require("../models");

// Hanya kolom di bawah ini yang dapat ditulis. FK induk ditambahkan saat POST.
const note = { type: "text", max: 10000, optional: true };
const text = max => ({ type: "text", max });
const number = { type: "integer" };

const mata = {
  path: "mata-praktikum",
  label: "Mata praktikum",
  model: MataPraktikum,
  fields: {
    nama_mata_praktikum: text(100),
    deskripsi: note
  }
};

const sesi = {
  path: "sesi-praktikum",
  label: "Sesi praktikum",
  model: SesiPraktikum,
  parent: mata,
  parentPath: "mata-praktikum",
  fields: {
    judul_sesi: text(150),
    tanggal: { type: "date" },
    pertemuan: number,
    deskripsi: note
  }
};

const log = {
  path: "log-praktikum",
  label: "Log praktikum",
  model: LogPraktikum,
  parent: sesi,
  parentPath: "sesi",
  fields: {
    judul_kegiatan: text(150),
    tujuan: note,
    langkah_kerja: note,
    hasil_pengamatan: note,
    kesimpulan: note
  }
};

const alat = {
  path: "alat-bahan",
  label: "Alat dan bahan",
  model: AlatBahan,
  parent: sesi,
  parentPath: "sesi",
  fields: {
    nama: text(150),
    jenis: text(50),
    jumlah: number,
    keterangan: note
  }
};

const dokumentasi = {
  path: "dokumentasi",
  label: "Dokumentasi",
  model: Dokumentasi,
  parent: log,
  parentPath: "log",
  fields: {
    judul: text(150),
    nama_file: text(255),
    lokasi_file: { type: "url", max: 2048 }
  }
};

const resources = [mata, sesi, log, alat, dokumentasi];

// Setiap JOIN harus INNER JOIN agar data anak milik akun lain tidak ikut terbaca.
function ownedBy(resource, userId, where = {}) {
  if (!resource.parent) return { where: { ...where, id_user: userId } };
  return {
    where,
    include: [{
      model: resource.parent.model,
      required: true,
      attributes: [],
      ...ownedBy(resource.parent, userId)
    }]
  };
}

function textSearch(resource, query) {
  // Cari karakter literal, termasuk wildcard PostgreSQL seperti % dan _.
  const pattern = "%" + query.replace(/[\\%_]/g, "\\$&") + "%";
  return {
    [Op.or]: Object.entries(resource.fields)
      .filter(([, rule]) => rule.type === "text" || rule.type === "url")
      .map(([field]) => ({ [field]: { [Op.iLike]: pattern } }))
  };
}

module.exports = { resources, ownedBy, textSearch };
