# LabLog • Jurnal praktikum mahasiswa

Proyek akhir Pengembangan Web Service 2026 oleh Drivandi Pratama. LabLog mengembangkan tema dan model data proyek PAM menjadi layanan REST. Mahasiswa bisa menyusun jadwal, mencatat pengamatan, menyiapkan alat, menyimpan tautan dokumentasi, lalu mencari catatan melalui chatbot.

[Chatbot](https://0061-lablog-pws.vercel.app/) · [Swagger UI](https://0061-lablog-pws.vercel.app/api-docs) · [Status database](https://0061-lablog-pws.vercel.app/api/health) · [OpenAPI JSON](https://0061-lablog-pws.vercel.app/openapi.json) · [GitHub](https://github.com/DrivandiPratama/0061_LabLog_PWS)

## Coba tanpa instalasi

1. Buka **Swagger UI** dan pilih **Autentikasi**. Jalankan `POST /api/auth/register` lewat **Try it out** dan **Execute** dengan nama, email unik, kata sandi, serta konfirmasi yang sama. Gunakan data latihan saja saat demo.
2. Jalankan `POST /api/auth/login` dengan email dan kata sandi tadi. Salin `data.accessToken` ke **Authorize**. Swagger menambahkan awalan Bearer.
3. Buat mata praktikum, sesi, dan log sesuai urutan di [panduan demo](docs/DEMO.md). Salin ID dari respons untuk membuat data anak. Tambahkan alat pada sesi dan dokumentasi pada log.
4. Buka **Chatbot** dan masuk dengan akun yang sama. Coba “Ringkas praktikum saya”, “Jadwal berikutnya”, “Log terbaru”, atau “Cari titrasi”. Akun baru masih kosong sampai data dibuat melalui API.
5. Pilih **Tanya AI** dan coba “Apa bedanya variabel bebas dan variabel terikat?”. Respons yang berasal dari Groq ditandai **Groq AI**. Pilih **Data saya** untuk kembali mencari jurnal.

Halaman utama langsung membuka ruang chat. Tekan **Masuk** atau coba salah satu pertanyaan untuk masuk atau mendaftar. Draf **Data saya** dan **Tanya AI** disimpan terpisah selama tab terbuka. Tekan Enter untuk mengirim pesan atau Shift+Enter untuk membuat baris baru. Menu **⋮** menyediakan **Dokumentasi API** dan **Chat baru**. Memulai chat baru membersihkan percakapan dan kedua draf tanpa mengubah jurnal praktikum.

## Fitur dan endpoint

Setiap jalur dasar di tabel mendukung POST dan GET. Tambahkan `/{id}` untuk GET detail, PUT sebagian kolom, atau DELETE. Pencarian dengan `/search?q=kata` atau `?q=kata` mencocokkan teks tanpa membedakan huruf besar dan kecil. Semua endpoint ini memerlukan header `Authorization: Bearer <accessToken>`.

| Fitur | Jalur dasar | Data induk ketika dibuat |
| --- | --- | --- |
| Mata praktikum | `/api/mata-praktikum` | Pengguna dari JWT |
| Sesi praktikum | `/api/sesi-praktikum` | `id_mata_praktikum` |
| Log kegiatan | `/api/log-praktikum` | `id_sesi` |
| Alat dan bahan | `/api/alat-bahan` | `id_sesi` |
| Dokumentasi | `/api/dokumentasi` | `id_log` |

Dokumentasi menyimpan judul, nama berkas, dan tautan HTTP atau HTTPS. Berkas tetap disimpan di layanan asal. Penghapusan induk ikut menghapus data anak. ID pengguna dan ID induk tidak bisa diubah lewat PUT.

| Keperluan | Metode dan jalur | Data |
| --- | --- | --- |
| Daftar | `POST /api/auth/register` | `nama`, `email`, `password`, `confirmPassword` |
| Masuk | `POST /api/auth/login` | `email`, `password` |
| Perbarui sesi atau keluar | `POST /api/auth/refresh`, `POST /api/auth/logout` | `refreshToken` |
| Profil | `GET /api/auth/profile`, `PUT /api/auth/profile` | Bearer, PUT menerima `nama` |
| Chatbot | `POST /api/chatbot` | Bearer dan `{"message":"Log terbaru"}` |

### Dua mode chatbot

- **Data saya** memakai aturan bahasa Indonesia dan kueri milik akun yang aktif. Mode ini digunakan saat `mode` tidak diisi atau bernilai `lablog`. Jadwal memakai WIB dan pencarian menampilkan hingga tiga catatan per kategori. Mode ini tetap berfungsi tanpa koneksi ke Groq.
- **Tanya AI** memakai Groq untuk pertanyaan materi. Coba `POST /api/chatbot` dengan Bearer token dan `{"mode":"groq","message":"Apa itu hipotesis?"}`. Jika berhasil, respons berisi `data.intent` bernilai `groq` dan jawaban ada di `data.reply`. Backend hanya meneruskan instruksi tetap dan satu pertanyaan. Riwayat chat, profil, JWT, dan isi database tidak disertakan. Hindari informasi pribadi saat mengetik pertanyaan. Periksa jawaban sebelum dipakai dalam laporan.

#### Batas topik Tanya AI

Server memeriksa topik sebelum memakai kuota Groq. Pesan yang lolos dinilai lagi oleh model dalam satu permintaan dengan [format terstruktur Groq](https://console.groq.com/docs/structured-outputs). Server hanya menampilkan teks buatan model untuk kategori materi praktikum. Untuk kategori lain, server memilih pesan bawaan. Jika format respons tidak valid, teks mentah dari model tidak ditampilkan.

| Contoh pertanyaan | `data.intent` | Hasil |
| --- | --- | --- |
| Apa itu hipotesis? | `groq` | Penjelasan materi praktikum |
| Bagaimana cara menambah log di LabLog? | `bantuan` | Petunjuk penggunaan aplikasi |
| Jadwal praktikum saya? | `arahan_data` | Arahan ke mode Data saya |
| Apa resep nasi goreng? | `di_luar_konteks` | Penolakan dan contoh pertanyaan yang sesuai |
| Apa itu titrasi dan siapa penemu telepon? | `di_luar_konteks` | Penolakan seluruh pertanyaan campuran |

Semua hasil di tabel dikembalikan sebagai balasan chat HTTP 200. Filter topik dapat keliru. Jika pertanyaan yang relevan ditolak, sebutkan konteks praktikum dan tanyakan satu hal dalam satu pesan.

Pesan maksimal 500 karakter. Setiap proses server membatasi permintaan Groq hingga 5 per akun dan 30 secara keseluruhan dalam 60 detik. Batas ini berlaku per proses, sehingga beberapa instans Vercel dapat memiliki penghitung berbeda. HTTP 429 berarti batas permintaan tercapai. Jika muncul HTTP 503 pada mode AI, coba lagi atau gunakan Data saya. Halaman chat menyimpan token di memori tab dan meminta login lagi setelah halaman dimuat ulang.

## Jalankan di Windows

Gunakan Node.js 22 atau lebih baru serta PostgreSQL dengan alat server `initdb` dan `pg_ctl`. Dari folder proyek jalankan perintah berikut di PowerShell.

```powershell
npm.cmd ci
npm.cmd run local
```

Buka [chatbot lokal](http://127.0.0.1:3000) atau [Swagger lokal](http://127.0.0.1:3000/api-docs). Skrip membuat `.env` berisi rahasia acak jika belum ada, menyiapkan PostgreSQL terpisah di `.local/postgres` pada port 55461, lalu membuat tabel yang belum ada. Bila lokasi instalasi PostgreSQL berbeda, isi variabel `PG_BIN` dengan direktori bin. Simpan `.env` bersama database lokal karena kata sandinya dibuat sekali.

Di terminal kedua jalankan `npm.cmd test` untuk menguji CRUDS, akses lintas akun, chatbot, skema Swagger, dan penukaran token serentak. Tes integrasi hanya berjalan pada cluster lokal tersebut. Tekan Ctrl+C untuk menutup API. Hentikan PostgreSQL demo dengan `npm.cmd run local:stop`.

Buka folder `LabLog_PWS` langsung di VS Code. Pengaturan [Explorer](.vscode/settings.json) menyembunyikan folder database lokal (`.local`), konfigurasi proyek Vercel (`.vercel`), dan dependensi (`node_modules`). Ketiganya tetap berada di lokasi yang digunakan aplikasi dan alat pengembangan.

## Arsitektur

Express 5 mengarahkan permintaan ke middleware, routes, controller, dan model Sequelize. PostgreSQL menyimpan tujuh tabel. Lihat [ERD](docs/ERD.md), [diagram use case](docs/USE-CASE.md) dan [panduan deployment](docs/DEPLOYMENT.md).

Kedua diagram dibuat dengan PlantUML. Unduh [dokumen dua halaman](Pengumpulan/LabLog-Diagram.docx) atau buka gambar dan sumbernya di bawah ini.

| ERD | Use case |
| :---: | :---: |
| [![Tujuh tabel PostgreSQL LabLog](Pengumpulan/ERD.png)](Pengumpulan/ERD.png) | [![Pengunjung, mahasiswa dan Groq AI](Pengumpulan/Use-Case.png)](Pengumpulan/Use-Case.png) |
| [Sumber ERD.puml](docs/ERD.puml) | [Sumber Use-Case.puml](docs/Use-Case.puml) |

Untuk membuat ulang gambar dengan PlantUML, jalankan `plantuml -charset UTF-8 -tpng -o ../Pengumpulan docs/ERD.puml docs/Use-Case.puml` dari folder proyek.

- Server menetapkan peran **Mahasiswa**. Middleware memeriksa token dan peran akun, lalu setiap operasi menyaring data berdasarkan pemilik mata praktikum.
- bcrypt menyimpan hash kata sandi. JWT akses berlaku 15 menit secara default. Refresh token berlaku 7 hari dan hanya dapat ditukar sekali. Logout mencabut refresh token aktif. Access token lama berlaku sampai kedaluwarsa.
- Respons JSON memakai `status`, `message` dan bila relevan `data`. Input yang salah menghasilkan 400, token tidak sah 401, peran dilarang 403, data tidak ditemukan 404, dan email duplikat 409.

## Progres mingguan

| Minggu | Hasil yang dapat diperiksa |
| --- | --- |
| 21–27 Desember 2026, **Progres 1** pada 23 Desember | Adaptasi LabLog PAM, 5 fitur CRUDS, rotasi JWT, chatbot, diagram, Swagger dengan 42 operasi, 12 tes lokal lulus, dan demo Vercel terhubung ke Supabase. Registrasi hingga logout telah dicoba pada URL publik. |
| 21–27 Desember 2026, **Progres 2** pada 27 Desember | Menambahkan mode Tanya AI melalui Groq di samping mode Data saya. Memperbarui skema Swagger, membatasi permintaan AI dan menguji pemisahan data. Semua 16 tes lokal lulus. Groq berhasil menjawab pertanyaan uji tentang variabel bebas. |
| 21–27 Desember 2026, **Progres 3** pada 27 Desember | Mengubah tampilan chatbot menjadi [ruang chat responsif](https://github.com/DrivandiPratama/0061_LabLog_PWS/commit/a5fe4f13408b38ddf2d4b759c0a59d3066893e88) dengan indikator mengetik, waktu kirim, emoji, dan tanda pesan terkirim. Menambahkan [validasi topik di backend](https://github.com/DrivandiPratama/0061_LabLog_PWS/commit/c0ee99b56352e2d3182a55fc1ae7f30277db2532) agar Tanya AI hanya membahas LabLog dan praktikum. Permintaan jadwal atau jurnal pribadi diarahkan ke Data saya. Semua 19 tes lokal lulus. |

### Tangkapan layar perkembangan LabLog

Tangkapan layar dibuat ulang dari tampilan di tiap commit menggunakan server lokal dan akun contoh. Klik gambar untuk melihat ukuran penuh.

#### Progres 1 — Asisten jurnal praktikum

[Pada versi pertama](https://github.com/DrivandiPratama/0061_LabLog_PWS/tree/b30ccb9), mahasiswa dapat memilih ringkasan, jadwal terdekat, log terbaru, atau daftar alat dan bahan.

[![Halaman awal LabLog dengan empat pilihan untuk melihat jurnal](docs/progres/progres-1.jpg)](docs/progres/progres-1.jpg)

#### Progres 2 — Integrasi Groq

[Versi kedua](https://github.com/DrivandiPratama/0061_LabLog_PWS/tree/71751b6) memisahkan **Data saya** dan **Tanya AI**. Pada contoh ini, Groq menjelaskan perbedaan variabel bebas dan variabel terikat.

[<img src="docs/progres/progres-2.jpg" alt="Groq menjawab pertanyaan variabel bebas dan variabel terikat" width="590">](docs/progres/progres-2.jpg)

#### Progres 3 — Ruang chat dan validasi topik

[Versi ketiga](https://github.com/DrivandiPratama/0061_LabLog_PWS/tree/c0ee99b) menampilkan percakapan dalam gelembung pesan. LabLog menjawab pertanyaan tentang hipotesis dan menolak permintaan rekomendasi film.

[![Percakapan yang memperlihatkan jawaban materi dan penolakan topik di luar praktikum](docs/progres/progres-3.jpg)](docs/progres/progres-3.jpg)
