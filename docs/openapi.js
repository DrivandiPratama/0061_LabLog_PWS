// Kontrak HTTP untuk Swagger UI dan klien OpenAPI. Tidak memerlukan koneksi basis data.
const ref = (name) => ({ $ref: "#/components/schemas/" + name });
const json = (schema) => ({ "application/json": { schema } });
const object = (properties, required = Object.keys(properties)) => ({
  type: "object", properties, additionalProperties: false,
  ...(required.length ? { required } : {}),
});
const text = (example, maxLength) => ({
  type: "string", example, minLength: 1, ...(maxLength && { maxLength }),
});
const note = (example) => ({ type: "string", nullable: true, maxLength: 10000, example });
const number = (example = 1) => ({
  type: "integer", format: "int32", minimum: 1, maximum: 2147483647, example,
});
const timestamp = { type: "string", format: "date-time", example: "2026-11-04T03:00:00.000Z" };
const nama = text("Nadia Putri", 100);
const email = { ...text("nadia@example.com", 100), format: "email" };
const password = {
  ...text("ContohPraktikum!42", 72), minLength: 8, format: "password", writeOnly: true,
  description: "Minimal 8 karakter dan maksimal 72 byte dalam UTF-8.",
};
const profile = { id_user: number(), nama, email, role: text("Mahasiswa", 30) };
const tokens = {
  accessToken: text("eyJ...access..."),
  refreshToken: text("eyJ...refresh..."),
};
const schemas = {
  Galat: object({ status: { type: "string", enum: ["error"] }, message: text("Permintaan tidak valid") }),
  Registrasi: object({
    nama, email, password, confirmPassword: { ...password, description: "Ulangi kata sandi yang sama." },
  }),
  Login: object({ email, password }),
  Refresh: object({ refreshToken: tokens.refreshToken }),
  Profil: object(profile),
  UbahProfil: object({ nama }),
  SesiLogin: object({ ...profile, ...tokens }),
  Token: object(tokens),
  Pesan: object({
    message: text("Jadwal berikutnya", 500),
    mode: { type: "string", enum: ["lablog", "groq"], default: "lablog" },
  }, ["message"]),
  Jawaban: object({
    reply: text("Belum ada sesi hari ini atau setelahnya. Tambahkan sesi melalui menu Sesi Praktikum di dokumentasi API."),
    intent: {
      type: "string", example: "jadwal",
      enum: ["bantuan", "ringkasan", "mata", "jadwal", "sesi", "log", "alat", "dokumentasi", "cari", "tidak_dikenal", "groq", "di_luar_konteks", "arahan_data"],
    },
  }),
};

const errorMessages = {
  400: "Isian, parameter, atau JSON tidak valid.",
  401: "Kredensial salah atau token tidak berlaku.",
  403: "Peran pengguna tidak memiliki akses.",
  404: "Data atau induknya tidak ditemukan pada akun ini.",
  409: "Email sudah terdaftar.",
  413: "Ukuran permintaan terlalu besar.",
  429: "Batas permintaan AI tercapai.",
  500: "Terjadi kesalahan pada server.",
  503: "Layanan yang diperlukan tidak tersedia.",
};

// Setiap operasi menyatakan bentuk respons sukses, kesalahan dan kebutuhan autentikasi.
function operation(tag, operationId, summary, options = {}) {
  const {
    description, body, data, code = 200, parameters, errors = [],
    auth = true, message = "Permintaan berhasil",
  } = options;
  const success = object({
    status: { type: "string", enum: ["success"] },
    message: text(message),
    ...(data && { data }),
  });
  const responses = { [code]: { description: message, content: json(success) } };
  const codes = [...errors, ...(auth ? [401, 403] : []), ...(body ? [400, 413] : []), 500];
  for (const status of codes) {
    const reason = errorMessages[status];
    responses[status] = {
      description: reason,
      content: { "application/json": { schema: ref("Galat"), example: { status: "error", message: reason } } },
    };
  }
  return {
    tags: [tag], operationId, summary, responses,
    ...(description && { description }),
    ...(!auth && { security: [] }),
    ...(parameters && { parameters }),
    ...(body && { requestBody: { required: true, content: json(ref(body)) } }),
  };
}

const account = "Autentikasi";
const paths = {
  "/api/health": {
    get: operation("Status", "health", "Periksa layanan dan koneksi PostgreSQL", {
      auth: false, errors: [503], message: "API LabLog dan database berjalan dengan baik",
    }),
  },
  "/api/auth/register": {
    post: operation(account, "register", "Daftarkan akun mahasiswa", {
      auth: false, code: 201, body: "Registrasi", data: ref("Profil"), errors: [409],
      message: "Registrasi berhasil", description: "Server menetapkan peran Mahasiswa.",
    }),
  },
  "/api/auth/login": {
    post: operation(account, "login", "Masuk dan dapatkan dua token", {
      auth: false, body: "Login", data: ref("SesiLogin"), errors: [401], message: "Login berhasil",
      description: "Salin data.accessToken ke Authorize. Simpan data.refreshToken untuk memperbarui sesi atau keluar.",
    }),
  },
  "/api/auth/refresh": {
    post: operation(account, "refresh", "Tukar refresh token dengan pasangan token baru", {
      auth: false, body: "Refresh", data: ref("Token"), errors: [401], message: "Token berhasil diperbarui",
      description: "Token penyegaran hanya berlaku sekali. Gunakan kedua token baru untuk permintaan berikutnya.",
    }),
  },
  "/api/auth/logout": {
    post: operation(account, "logout", "Cabut refresh token", {
      auth: false, body: "Refresh", errors: [401], message: "Logout berhasil",
      description: "Hapus kedua token dari klien setelah keluar. Access token yang diterbitkan sebelumnya memiliki masa berlaku sendiri.",
    }),
  },
  "/api/auth/profile": {
    get: operation(account, "getProfile", "Lihat profil sendiri", {
      data: ref("Profil"), errors: [404], message: "Profil berhasil ditampilkan",
    }),
    put: operation(account, "updateProfile", "Ubah nama pada profil", {
      body: "UbahProfil", data: ref("Profil"), errors: [404], message: "Profil berhasil diperbarui",
    }),
  },
  "/api/chatbot": {
    post: operation("Chatbot", "askChatbot", "Baca jurnal sendiri atau tanyakan materi ke Groq", {
      body: "Pesan", data: ref("Jawaban"), message: "Pesan diproses", errors: [429, 503],
      description: 'Mode **lablog** (bawaan) membaca data akun sendiri. Coba “Jadwal berikutnya” atau “Cari titrasi”. Jadwal memakai WIB. Daftar maksimal 5 baris, pencarian maksimal 3 per kategori.\n\nMode **groq** membahas LabLog serta materi praktikum lintas jurusan, termasuk TI. Contoh `{"mode":"groq","message":"Apa itu Kotlin?"}`. Groq menilai konteks pesan yang lolos filter awal tanpa menerima riwayat atau data jurnal. Pertanyaan campuran dengan topik di luar praktikum ditolak. Hindari informasi pribadi. Respons HTTP 200 berisi intent **groq** untuk jawaban materi, **bantuan** untuk panduan LabLog, **di_luar_konteks** untuk penolakan topik atau **arahan_data** untuk beralih ke Data saya.',
    }),
  },
};

// Contoh data mengikuti satu sesi kimia dari persiapan hingga pelaporan.
const resources = [
  {
    name: "MataPraktikum", tag: "Mata Praktikum", path: "mata-praktikum",
    key: "id_mata_praktikum", serverFields: { id_user: number() }, keyword: "kimia",
    fields: {
      nama_mata_praktikum: text("Kimia Analitik", 100),
      deskripsi: note("Penentuan kadar zat dalam sampel."),
    },
    deletion: "Semua sesi, log, alat, bahan, dan dokumentasi di bawah mata praktikum ini ikut terhapus.",
  },
  {
    name: "SesiPraktikum", tag: "Sesi Praktikum", path: "sesi-praktikum",
    key: "id_sesi", parent: ["mata-praktikum", "id_mata_praktikum", "mata praktikum"], keyword: "titrasi",
    fields: {
      judul_sesi: text("Titrasi asam basa", 150),
      tanggal: { type: "string", format: "date", example: "2026-11-04", description: "Gunakan format YYYY-MM-DD." },
      pertemuan: number(3),
      deskripsi: note("Penetapan kadar asam asetat dalam cuka."),
    },
    deletion: "Log, alat, bahan, dan dokumentasi pada sesi ini ikut terhapus.",
  },
  {
    name: "LogPraktikum", tag: "Log Praktikum", path: "log-praktikum",
    key: "id_log", parent: ["sesi", "id_sesi", "sesi"], keyword: "cuka",
    serverFields: { created_at: timestamp, updated_at: timestamp },
    fields: {
      judul_kegiatan: text("Pengamatan titrasi cuka", 150),
      tujuan: note("Menentukan volume larutan pada titik akhir."),
      langkah_kerja: note("Catat posisi awal dan akhir cairan pada buret."),
      hasil_pengamatan: note("Volume awal 0,0 mL dan volume akhir 12,4 mL."),
      kesimpulan: note("Diperlukan 12,4 mL larutan untuk mencapai titik akhir."),
    },
    deletion: "Semua tautan dokumentasi log ini ikut terhapus.",
  },
  {
    name: "AlatBahan", tag: "Alat dan Bahan", path: "alat-bahan",
    key: "id_alat_bahan", parent: ["sesi", "id_sesi", "sesi"], keyword: "buret",
    fields: {
      nama: text("Buret", 150), jenis: text("Alat", 50), jumlah: number(2),
      keterangan: note("Kapasitas 25 mL."),
    },
  },
  {
    name: "Dokumentasi", tag: "Dokumentasi", path: "dokumentasi",
    key: "id_dokumentasi", parent: ["log", "id_log", "log"], keyword: "titrasi",
    serverFields: { tanggal_upload: timestamp },
    fields: {
      judul: text("Hasil titrasi", 150), nama_file: text("titrasi.jpg", 255),
      lokasi_file: {
        ...text("https://example.org/foto/titrasi.jpg", 2048), format: "uri",
        description: "Tautan HTTP atau HTTPS tanpa kredensial. Simpan berkas terlebih dahulu di penyimpanan pilihan Anda.",
      },
    },
    deletion: "Penghapusan tautan di LabLog tidak menghapus berkas pada layanan penyimpanannya.",
  },
];

const pathId = (name) => ({ name, in: "path", required: true, schema: number() });
for (const resource of resources) {
  const { name, tag, path, key, parent, keyword, fields, serverFields, deletion } = resource;
  const [parentPath, foreignKey, parentLabel] = parent || [];
  const label = tag.toLowerCase();
  const success = (action) => tag[0] + label.slice(1) + " berhasil " + action + ".";
  const create = { ...(parent && { [foreignKey]: number() }), ...fields };
  const required = Object.keys(create).filter((field) => !create[field].nullable);
  schemas["Buat" + name] = object(create, required);
  schemas["Ubah" + name] = { ...object(fields, []), minProperties: 1 };
  schemas[name] = object({ [key]: number(), ...create, ...serverFields });

  const endpoint = "/api/" + path;
  const item = ref(name);
  const list = { type: "array", items: item };
  const query = {
    name: "q", in: "query", schema: text(keyword, 100),
    description: "Cari potongan teks tanpa membedakan huruf besar dan kecil. Kolom yang dicari meliputi " +
      Object.keys(fields).filter((field) => fields[field].type === "string" && fields[field].format !== "date").join(", ") + ".",
  };
  const search = [{ ...query, required: name !== "Dokumentasi" }];
  if (name === "Dokumentasi") {
    search.push({
      name: "judul", in: "query", schema: text(keyword, 100),
      description: "Nama parameter lama. Isi q atau judul. Jika keduanya ada, q diutamakan.",
    });
  }
  paths[endpoint] = {
    post: operation(tag, "create" + name, "Tambah " + label, {
      code: 201, body: "Buat" + name, data: item, errors: parent ? [404] : [],
      message: success("ditambahkan"),
      description: parent
        ? "Isi " + foreignKey + " dengan ID dari hasil pembuatan " + parentLabel + " milik Anda."
        : "API mengambil ID pengguna dari sesi login.",
    }),
    get: operation(tag, "list" + name, "Lihat daftar " + label, {
      parameters: [query], data: list, errors: [400], message: success("ditampilkan"),
      description: "Daftar milik akun aktif diurutkan dari ID terbesar. Kosongkan q untuk melihat semuanya.",
    }),
  };
  paths[endpoint + "/search"] = {
    get: operation(tag, "search" + name, "Cari " + label, {
      parameters: search, data: list, errors: [400], message: success("ditampilkan"),
      description: "Hasil berupa daftar kosong jika tidak ada kecocokan.",
    }),
  };
  if (parent) {
    paths[endpoint + "/" + parentPath + "/{" + foreignKey + "}"] = {
      get: operation(tag, "list" + name + "ByParent", "Lihat " + label + " berdasarkan " + parentLabel, {
        parameters: [pathId(foreignKey), query], data: list, errors: [400, 404],
        message: success("ditampilkan"),
      }),
    };
  }
  paths[endpoint + "/{id}"] = {
    parameters: [pathId("id")],
    get: operation(tag, "get" + name, "Lihat detail " + label, {
      data: item, errors: [400, 404], message: success("ditampilkan"),
    }),
    put: operation(tag, "update" + name, "Ubah " + label, {
      body: "Ubah" + name, data: item, errors: [404], message: success("diperbarui"),
      description: "Kirim minimal satu kolom yang ingin diubah. ID dan relasi induk tidak dapat diubah.",
    }),
    delete: operation(tag, "delete" + name, "Hapus " + label, {
      data: { type: "object", nullable: true, enum: [null], example: null },
      errors: [400, 404], message: success("dihapus"), description: deletion,
    }),
  };
}

module.exports = {
  openapi: "3.0.3",
  info: {
    title: "LabLog API", version: "1.0.0",
    description: [
      "Catatan praktikum pribadi untuk mahasiswa.",
      "1. Buka **Autentikasi**. Jalankan register dan login dengan **Try it out**, lalu **Execute**.",
      "2. Klik **Authorize** dan tempel nilai **data.accessToken** saja. Swagger UI menambahkan awalan Bearer.",
      "3. Buat mata praktikum, sesi, lalu log. Ganti ID pada contoh dengan ID yang diterima. Tambahkan alat pada sesi dan tautkan dokumentasi pada log.",
      "4. Coba pencarian atau tanyakan ringkasan kepada **Chatbot**.",
    ].join("\n\n"),
  },
  servers: [{ url: "/", description: "Server yang menyajikan dokumentasi ini" }],
  tags: ["Status", account, ...resources.map(({ tag }) => tag), "Chatbot"].map((name) => ({ name })),
  security: [{ bearerAuth: [] }],
  components: {
    securitySchemes: { bearerAuth: { type: "http", scheme: "bearer", bearerFormat: "JWT" } },
    schemas,
  },
  paths,
};
