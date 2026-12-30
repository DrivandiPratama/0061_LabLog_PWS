# 0061_LabLog_PWS — REST API Jurnal Praktikum Mahasiswa

**Final Project Pengembangan Web Service 2026** · Drivandi Pratama

LabLog membantu mahasiswa menyusun jadwal praktikum, mencatat hasil pengamatan, mendata alat dan bahan, serta menyimpan tautan dokumentasi. Proyek ini melanjutkan tema **LabLog dari mata kuliah PAM**. Backend menggunakan **Node.js, Express.js, Sequelize dan PostgreSQL**.

Untuk mencoba LabLog, buat data lewat **Swagger UI**, lalu masuk ke **ruang chat** dengan akun yang sama. Misalnya, setelah mencatat sesi “Titrasi asam basa”, ketik **Cari titrasi** di mode **Data saya**.

| Layanan | Tautan |
| --- | --- |
| Aplikasi dan chatbot di Vercel | [Buka ruang chat LabLog](https://0061-lablog-pws.vercel.app/) |
| Swagger UI | [Coba 42 operasi API](https://0061-lablog-pws.vercel.app/api-docs) |
| OpenAPI JSON | [Lihat spesifikasi API](https://0061-lablog-pws.vercel.app/openapi.json) |
| Status layanan | [Cek koneksi API dan database](https://0061-lablog-pws.vercel.app/api/health) |
| Use Case Diagram | [Buka di Google Docs](https://docs.google.com/document/d/1SCjAaVhi3KvzIeRVGjzySLlPbuGMP9tpVPZDjiNLmak/edit?tab=t.0#heading=h.djhvq96eo9ox) |
| ERD | [Buka di Google Docs](https://docs.google.com/document/d/1SCjAaVhi3KvzIeRVGjzySLlPbuGMP9tpVPZDjiNLmak/edit?tab=t.0#heading=h.rd31jj46dtyo) |
| Kode sumber | [GitHub · 0061_LabLog_PWS](https://github.com/DrivandiPratama/0061_LabLog_PWS) |

[Menjalankan di lokal](#menjalankan-di-lokal) · [Daftar endpoint](#daftar-endpoint) · [Mencoba lewat Swagger UI](#mencoba-lewat-swagger-ui) · [Progres mingguan](#progres-mingguan)

## Menjalankan di lokal

### Windows dengan database demo

Pastikan **Node.js 22 atau lebih baru** dan **PostgreSQL** sudah terpasang. Buka folder yang berisi `package.json` di VS Code, lalu pilih **Terminal → New Terminal**.

1. Pasang dependensi saat pertama kali membuka proyek.

   ```bash
   npm install
   ```

2. Jalankan **salah satu** perintah berikut. Gunakan `dev` saat mengedit kode agar server otomatis dimulai ulang ketika file berubah.

   ```bash
   npm run dev
   ```

   Untuk demo, gunakan `start` agar server berjalan tanpa memantau perubahan file.

   ```bash
   npm start
   ```

3. Tunggu sampai muncul **LabLog berjalan**, lalu buka [ruang chat](http://127.0.0.1:3000/), [Swagger UI](http://127.0.0.1:3000/api-docs) atau [status database](http://127.0.0.1:3000/api/health). Biarkan terminal tetap terbuka.
4. Tekan **Ctrl+C** untuk menghentikan server. Jalankan `npm run local:stop` jika ingin mematikan PostgreSQL demo juga. Data tetap tersimpan.

**Untuk pemakaian berikutnya**, cukup jalankan `npm run dev` atau `npm start`. Akun dan data demo lokal terpisah dari akun dan data di Vercel.

<details>
<summary>Cara kerja database demo dan konfigurasi manual</summary>

- Di Windows, `predev` dan `prestart` menjalankan [scripts/local.js](scripts/local.js) sebelum server dimulai. Pada proyek baru, biarkan skrip membuat `.env` dan database demo di `.local/postgres` pada port `55461`. Simpan keduanya karena kata sandi database dibuat sekali.
- Untuk demo yang sudah ada, skrip menyalakan PostgreSQL bila perlu dan membuat tabel yang belum tersedia. Perintah lama `npm run local` juga tetap bisa dipakai.
- Jika PostgreSQL tidak ditemukan, arahkan `PG_BIN` ke folder `bin` PostgreSQL yang berisi `initdb` dan `pg_ctl`.
- Untuk PostgreSQL sendiri atau sistem operasi lain, buat database, salin [.env.example](.env.example) menjadi `.env` di salinan proyek baru, lalu isi `DATABASE_URL`, `JWT_ACCESS_SECRET` dan `JWT_REFRESH_SECRET`. Gunakan dua nilai acak berbeda dengan panjang minimal 32 karakter per nilai. Jalankan `npm run db:init` sekali, lalu `npm run dev` atau `npm start`. Untuk Supabase baru, gunakan `npm run db:supabase` sebagai pengganti `npm run db:init`.
- Lihat [panduan konfigurasi](docs/DEPLOYMENT.md) untuk pengaturan koneksi dan sertifikat. Jangan unggah `.env` ke GitHub.

</details>

## Pemenuhan Ketentuan Final Project

| Ketentuan | Implementasi LabLog |
| --- | --- |
| Autentikasi | Registrasi, login, profil, pembaruan token dan logout. Masa berlaku bawaan JWT adalah 15 menit untuk access token dan 7 hari untuk refresh token. |
| Otorisasi | Server menetapkan peran `Mahasiswa`. [Middleware](middleware/authMiddleware.js) memeriksa token dan peran akun. Setiap mahasiswa hanya bisa mengakses jurnalnya sendiri. |
| Minimal 4 entitas berelasi | Lima entitas praktikum terhubung dengan akun mahasiswa. Total tujuh tabel termasuk pengguna dan refresh token. |
| Minimal 5 fitur CRUDS | Mata praktikum, sesi, log, alat dan bahan, serta dokumentasi. Semuanya mendukung tambah, lihat, ubah, hapus dan cari. |
| REST API JSON | Respons berisi `status`, `message` dan `data` jika diperlukan. |
| Keamanan | bcrypt untuk kata sandi. Database menyimpan hash SHA-256 dari refresh token. Setiap penukaran mencabut token lama dan menerbitkan pasangan baru. |
| Validasi dan penanganan kesalahan | Pemeriksaan email, kata sandi, tanggal, jumlah, URL dan kepemilikan data. [Penanganan kesalahan terpusat](middleware/errors.js) mengatur respons HTTP. |
| Swagger dan OpenAPI | 42 operasi pada 26 jalur, skema permintaan dan respons, serta autentikasi Bearer. |
| Deployment | Express di Vercel dan PostgreSQL di Supabase. Kredensial disimpan dalam variabel lingkungan. |
| Fitur tambahan | Chatbot dengan mode **Data saya** dan **Tanya AI** melalui Groq. |

## Teknologi

- **Backend** menggunakan Node.js, Express.js 5, Sequelize 6 dan PostgreSQL.
- **Autentikasi dan konfigurasi** menggunakan jsonwebtoken, bcrypt, dotenv dan cors.
- **Antarmuka** menggunakan HTML, CSS, JavaScript dan Swagger UI. Mode Tanya AI menggunakan Groq.
- **Pengujian** menggunakan Node.js Test Runner dan Swagger Parser.

## Struktur Folder

```text
LabLog_PWS/
├── app.js                # Konfigurasi Express, middleware, Swagger dan rute API
├── server.js             # Menjalankan server HTTP lokal
├── package.json          # Perintah npm dan daftar dependensi
├── .env.example          # Contoh konfigurasi tanpa kredensial
├── config/               # Koneksi Sequelize ke PostgreSQL
├── routes/               # Metode HTTP dan alamat endpoint
├── middleware/           # Pemeriksaan JWT, peran dan penanganan kesalahan
├── controllers/          # Menerima permintaan dan mengirim respons
├── services/             # Validasi, token, kepemilikan data, chatbot dan Groq
├── models/               # Definisi tujuh tabel dan relasinya
├── public/               # Halaman chat, tampilan dan aset Swagger
├── scripts/              # Menyiapkan database dan tabel
├── tests/                # Pengujian API, chatbot dan integrasi Groq
├── docs/                 # OpenAPI, panduan, sumber diagram dan gambar progres
└── Pengumpulan/          # Diagram PNG dan dokumen Word
```

Saat mahasiswa memanggil `GET /api/log-praktikum`, Express memeriksa token, lalu [router](routes/resources.js) memanggil [controller](controllers/resourceController.js). Fungsi [ownedBy](services/resources.js) membatasi hasil berdasarkan pemilik mata praktikum. Sequelize membaca PostgreSQL dan controller mengirim daftar log dalam format JSON.

## Use Case Diagram

Pengunjung bisa mendaftar dan masuk. Setelah login, mahasiswa bisa mengelola profil dan jurnal, mencari data, serta bertanya tentang materi praktikum.

[![Use case LabLog untuk pengunjung, mahasiswa dan Groq](Pengumpulan/Use-Case.png)](Pengumpulan/Use-Case.png)

[Sumber PlantUML](docs/Use-Case.puml) · [Penjelasan use case](docs/USE-CASE.md)

## Entity Relationship Diagram (ERD)

[![Relasi tujuh tabel PostgreSQL LabLog](Pengumpulan/ERD.png)](Pengumpulan/ERD.png)

Satu mahasiswa dapat memiliki banyak mata praktikum. Setiap mata praktikum memiliki sesi. Setiap sesi dapat memiliki beberapa log serta daftar alat dan bahan. Setiap log dapat memiliki beberapa tautan dokumentasi.

**Penghapusan berantai** berlaku melalui `ON DELETE CASCADE`. Misalnya, menghapus satu sesi juga menghapus log, alat dan bahan, serta dokumentasi yang terkait dengan sesi itu.

[Sumber PlantUML](docs/ERD.puml) · [Penjelasan ERD](docs/ERD.md) · [Unduh kedua diagram dalam Word](Pengumpulan/LabLog-Diagram.docx)

## Daftar Endpoint

Semua jalur di tabel menggunakan awalan `/api`. Contohnya, `/health` dipanggil sebagai `GET /api/health`. Ganti `:id` dengan ID dari respons server.

### Akun dan chatbot

| Metode | Endpoint | Fungsi |
| --- | --- | --- |
| GET | `/health` | Memeriksa koneksi API dan database |
| POST | `/auth/register` | Mendaftar dengan `nama`, `email`, `password` dan `confirmPassword` |
| POST | `/auth/login` | Masuk dengan email dan kata sandi untuk memperoleh dua token |
| POST | `/auth/refresh` | Menukar `refreshToken` sekali untuk mendapatkan dua token baru |
| POST | `/auth/logout` | Mencabut `refreshToken` yang dikirim |
| GET / PUT | `/auth/profile` | Melihat profil atau mengubah `nama` |
| POST | `/chatbot` | Mengirim `message` dan memilih `mode` |

Profil, chatbot dan seluruh data praktikum memerlukan header `Authorization: Bearer <accessToken>`. Untuk refresh dan logout, kirim `refreshToken` di dalam JSON. Setelah logout, access token lama masih berlaku sampai kedaluwarsa.

### Lima fitur CRUDS

| Metode | Endpoint | Fungsi |
| --- | --- | --- |
| GET / POST | `/mata-praktikum` | Melihat daftar atau menambah mata praktikum. Pemilik diambil dari akun yang login. |
| GET | `/mata-praktikum/search?q=kata` | Mencari mata praktikum |
| GET / PUT / DELETE | `/mata-praktikum/:id` | Melihat detail, mengubah atau menghapus mata praktikum |
| GET / POST | `/sesi-praktikum` | Melihat daftar atau menambah sesi praktikum. Sertakan `id_mata_praktikum`. |
| GET | `/sesi-praktikum/search?q=kata` | Mencari sesi praktikum |
| GET / PUT / DELETE | `/sesi-praktikum/:id` | Melihat detail, mengubah atau menghapus sesi praktikum |
| GET / POST | `/log-praktikum` | Melihat daftar atau menambah log kegiatan. Sertakan `id_sesi`. |
| GET | `/log-praktikum/search?q=kata` | Mencari log kegiatan |
| GET / PUT / DELETE | `/log-praktikum/:id` | Melihat detail, mengubah atau menghapus log kegiatan |
| GET / POST | `/alat-bahan` | Melihat daftar atau menambah alat atau bahan. Sertakan `id_sesi`. |
| GET | `/alat-bahan/search?q=kata` | Mencari alat atau bahan |
| GET / PUT / DELETE | `/alat-bahan/:id` | Melihat detail, mengubah atau menghapus alat atau bahan |
| GET / POST | `/dokumentasi` | Melihat daftar atau menambah tautan dokumentasi. Sertakan `id_log`. |
| GET | `/dokumentasi/search?q=kata` | Mencari tautan dokumentasi |
| GET / PUT / DELETE | `/dokumentasi/:id` | Melihat detail, mengubah atau menghapus tautan dokumentasi |

Pencarian juga bisa dilakukan langsung pada daftar, misalnya `GET /api/log-praktikum?q=titrasi`. Huruf besar dan kecil dianggap sama. Saat memakai `PUT`, cukup kirim kolom yang berubah. ID pemilik dan ID induk tidak dapat diubah.

### Daftar berdasarkan data induk

| Metode | Endpoint | Fungsi |
| --- | --- | --- |
| GET | `/sesi-praktikum/mata-praktikum/:id_mata_praktikum` | Semua sesi untuk satu mata praktikum |
| GET | `/log-praktikum/sesi/:id_sesi` | Semua log untuk satu sesi |
| GET | `/alat-bahan/sesi/:id_sesi` | Alat dan bahan untuk satu sesi |
| GET | `/dokumentasi/log/:id_log` | Dokumentasi untuk satu log |

Dokumentasi menyimpan judul, nama berkas dan tautan HTTP atau HTTPS. Berkas tetap berada di layanan asal. Lihat [Swagger UI](https://0061-lablog-pws.vercel.app/api-docs) untuk contoh JSON dan kode respons setiap operasi.

## Asisten LabLog (Chatbot)

Buka [ruang chat](https://0061-lablog-pws.vercel.app/) dan tekan **Masuk**. Gunakan **Belum punya akun? Daftar** jika belum memiliki akun. Kedua mode memerlukan login.

| Mode | Contoh pesan | Cara kerja |
| --- | --- | --- |
| **Data saya** | “Cari titrasi” atau “Jadwal berikutnya” | Backend membaca jurnal milik akun yang login melalui Sequelize. Jadwal memakai WIB. Mode ini bisa digunakan tanpa Groq. |
| **Tanya AI** | “Apa itu Kotlin?” atau “Apa fungsi stomata?” | Groq menilai maksud pertanyaan tentang materi praktikum, termasuk pemrograman, jaringan, basis data dan sains. Jawaban dari model ditandai **Groq AI**. |

Chatbot hanya membaca data. Tambahkan atau ubah jurnal lewat Swagger UI. Akun baru belum memiliki catatan. Jika halaman dimuat ulang, masuk kembali karena token hanya disimpan di memori tab.

<details>
<summary>Contoh permintaan, validasi topik dan batas penggunaan AI</summary>

Kirim salah satu contoh berikut ke `POST /api/chatbot` dengan access token.

```json
{"mode":"lablog","message":"Cari titrasi"}
```

```json
{"mode":"groq","message":"Apa itu bahasa pemrograman Kotlin?"}
```

Jika `mode` tidak dikirim, server memakai `lablog`. Jawaban tersedia di `data.reply`. Pada mode **Tanya AI**, [pemeriksaan topik](services/chatScope.js) dan [integrasi Groq](services/groq.js) menentukan jenis respons.

| Pesan | Hasil | `data.intent` |
| --- | --- | --- |
| Apa itu Kotlin? | Penjelasan materi TI | `groq` |
| Apa fungsi stomata? | Penjelasan materi biologi | `groq` |
| Bagaimana cara menambah log di LabLog? | Petunjuk aplikasi | `bantuan` |
| Jadwal praktikum saya? | Arahan ke Data saya | `arahan_data` |
| Apa resep nasi goreng? | Topik ditolak | `di_luar_konteks` |
| Apa itu Kotlin dan siapa penemu telepon? | Pertanyaan campuran ditolak seluruhnya | `di_luar_konteks` |

- Pertanyaan boleh langsung menyebut konsep tanpa kata “praktikum”. Filter awal menolak permintaan yang jelas di luar topik dan mengarahkan pertanyaan jurnal pribadi ke **Data saya**. Groq menilai pesan lainnya secara utuh. Server memeriksa kategori dan isi balasan sebelum menampilkannya.
- Pertanyaan yang dinilai Groq memakai kuota walaupun akhirnya ditolak. Jika pertanyaan yang relevan salah dikenali, sertakan konteks percobaan atau tujuan belajarnya.
- Groq menerima instruksi tetap dan satu pesan saat ini. Backend tidak menyertakan profil, token, riwayat chat atau isi database. Hindari menulis informasi pribadi dalam pesan.
- Pesan terdiri dari 1–500 karakter. Batas Groq per proses server adalah 5 permintaan per akun dan 30 secara keseluruhan dalam 60 detik. Jika menerima `429`, tunggu satu menit.
- Untuk mengaktifkan AI, isi `GROQ_API_KEY` di `.env` lalu mulai ulang server. Jika Groq belum dikonfigurasi atau sedang bermasalah, permintaan yang memerlukan Groq dapat menghasilkan `503`.

</details>

## Pengujian

Saat server dan database demo lokal aktif, buka terminal kedua di folder proyek.

```bash
npm test
```

| Berkas | Yang diuji |
| --- | --- |
| [tests/api.test.js](tests/api.test.js) | Koneksi database, Swagger, autentikasi, lima fitur CRUDS, pemisahan data dua akun dan penghapusan berantai |
| [tests/chatbot-unit.test.js](tests/chatbot-unit.test.js) | Pemahaman pesan, pencarian, ringkasan dan jadwal |
| [tests/groq.test.js](tests/groq.test.js) | Validasi topik, privasi, batas permintaan dan penanganan kesalahan dengan respons Groq tiruan |

Tes integrasi memerlukan database demo lokal di `127.0.0.1:55461`. Pengujian Groq menggunakan respons tiruan sehingga tidak memakai kuota AI.

## Mencoba lewat Swagger UI

1. Buka [Swagger online](https://0061-lablog-pws.vercel.app/api-docs) atau [Swagger lokal](http://127.0.0.1:3000/api-docs). Pilih operasi, klik **Try it out**, isi data lalu tekan **Execute**.
2. Jalankan `POST /api/auth/register` dengan email baru dan kata sandi minimal 8 karakter. Isi `confirmPassword` dengan kata sandi yang sama.
3. Jalankan `POST /api/auth/login`. Salin nilai `data.accessToken`. Klik **Authorize**, tempel token ke `bearerAuth` tanpa awalan `Bearer`, lalu klik **Authorize** dan **Close**.
4. Jalankan `POST /api/mata-praktikum` dengan contoh berikut.

   ```json
   {
     "nama_mata_praktikum": "Kimia Analitik"
   }
   ```

5. Jika berhasil, server mengembalikan `201`. Salin `data.id_mata_praktikum` untuk membuat sesi. Lihat [contoh JSON kelima fitur](docs/DEMO.md#data-contoh) untuk melanjutkan dari sesi hingga dokumentasi.
6. Buka ruang chat pada server yang sama, masuk dengan akun tadi dan pilih **Data saya**. Ketik **Cari Kimia**. Hasilnya akan memuat **Kimia Analitik**.

**Jika muncul `401`**, periksa token di **Authorize**. Jika token sudah kedaluwarsa, gunakan `POST /api/auth/refresh` dan masukkan access token baru. Simpan juga refresh token baru untuk penukaran berikutnya.

## Deployment Vercel + Supabase

1. Siapkan PostgreSQL di Supabase. Gunakan koneksi database tujuan saat menjalankan `npm run db:supabase` untuk pertama kali. Skrip membuat tabel, mengaktifkan Row Level Security dan mencabut akses tabel langsung dari peran `anon` dan `authenticated`.
2. Hubungkan folder proyek yang berisi `package.json` ke Vercel. [app.js](app.js) mengekspor aplikasi Express.
3. Atur `DATABASE_URL` atau `POSTGRES_URL`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` dan `DB_CA` bila diperlukan. Tambahkan `GROQ_API_KEY` untuk **Tanya AI**. Konfigurasi lokal dan Vercel diatur terpisah.
4. Lakukan deployment setelah mengubah variabel di Vercel. Periksa [status API](https://0061-lablog-pws.vercel.app/api/health), buka Swagger dan coba login.

Lihat [panduan deployment](docs/DEPLOYMENT.md) untuk langkah konfigurasi lengkap.

## Progres Mingguan

**Minggu 21–27 Desember 2026** · Tangkapan layar dibuat ulang dari masing-masing versi dengan server lokal dan akun contoh. Klik gambar untuk melihat ukuran penuh.

### Progres 1 — API dan asisten jurnal praktikum · 23 Desember 2026

- Mengembangkan tema LabLog PAM menjadi REST API dengan autentikasi JWT, lima fitur CRUDS dan chatbot untuk membaca jurnal.
- Menyiapkan diagram, Swagger dengan 42 operasi, serta deployment Vercel dan Supabase.
- Menguji registrasi hingga logout pada URL publik. Seluruh 12 tes lokal lulus pada [versi pertama](https://github.com/DrivandiPratama/0061_LabLog_PWS/tree/b30ccb9).

[![Halaman awal LabLog dengan empat pilihan untuk melihat jurnal](docs/progres/progres-1.jpg)](docs/progres/progres-1.jpg)

### Progres 2 — Integrasi Groq · 27 Desember 2026

- Menambahkan **Tanya AI** untuk materi praktikum dan mempertahankan **Data saya** untuk jurnal pribadi.
- Memperbarui Swagger, membatasi permintaan ke Groq dan menguji pemisahan data. Seluruh 16 tes lokal lulus pada [versi kedua](https://github.com/DrivandiPratama/0061_LabLog_PWS/tree/71751b6).

[<img src="docs/progres/progres-2.jpg" alt="Groq menjawab pertanyaan tentang variabel bebas dan variabel terikat" width="590">](docs/progres/progres-2.jpg)

### Progres 3 — Ruang chat dan validasi topik · 27 Desember 2026

- Mengubah tampilan menjadi [ruang chat responsif](https://github.com/DrivandiPratama/0061_LabLog_PWS/commit/a5fe4f13408b38ddf2d4b759c0a59d3066893e88) dengan indikator mengetik, waktu kirim, emoji dan tanda pesan terkirim.
- Menambahkan [validasi topik di backend](https://github.com/DrivandiPratama/0061_LabLog_PWS/commit/c0ee99b56352e2d3182a55fc1ae7f30277db2532). Pertanyaan di luar topik ditolak dan permintaan jurnal pribadi diarahkan ke **Data saya**. Seluruh 19 tes lokal lulus pada [versi ketiga](https://github.com/DrivandiPratama/0061_LabLog_PWS/tree/c0ee99b).

[![LabLog menjelaskan hipotesis dan menolak permintaan rekomendasi film](docs/progres/progres-3.jpg)](docs/progres/progres-3.jpg)
