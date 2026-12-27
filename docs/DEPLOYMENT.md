# Konfigurasi PostgreSQL dan deployment

Versi demo menggunakan Express.js di Vercel dan PostgreSQL dari integrasi Supabase Free di Singapura. Berkas `app.js` mengekspor aplikasi Express. `server.js` menjalankan listener lokal. UI dan aset Swagger dilayani dari domain yang sama.

## Konfigurasi manual

1. Buat database PostgreSQL khusus LabLog. Untuk Supabase gunakan koneksi session pooler saat membuat tabel dan transaction pooler untuk runtime.
2. Buat `.env` berdasarkan `.env.example` pada salinan proyek yang belum terikat ke demo lokal. Isi `DATABASE_URL`. Di Vercel Marketplace aplikasi juga mengenali `POSTGRES_URL` secara otomatis. Jangan memakai kedua nilai untuk database berbeda karena `DATABASE_URL` memiliki prioritas.
3. Untuk koneksi cloud, server selalu memverifikasi TLS. Ambil sertifikat CA dari pengaturan database Supabase bila diperlukan. Simpan dalam `DB_CA` sebagai PEM dengan baris baru atau karakter literal `\n`. Lihat [panduan koneksi Supabase](https://supabase.com/docs/guides/database/psql).
4. Buat dua nilai acak berbeda untuk `JWT_ACCESS_SECRET` dan `JWT_REFRESH_SECRET`. Jalankan `node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"` dua kali di terminal pribadi. Jangan menaruh rahasia pada Git, log demo, atau kode klien.
5. Jalankan `npm ci`, lalu `npm run db:supabase` khusus untuk Supabase baru. Untuk PostgreSQL biasa gunakan `npm run db:init`. Skrip membuat tabel yang belum ada tanpa force atau alter. Perubahan skema lama memerlukan migrasi tersendiri.
6. Jalankan `npm start`. Untuk klien web dari domain lain, isi `CORS_ORIGINS` dengan daftar origin yang diizinkan, dipisahkan koma.

## Vercel

Untuk mengaktifkan **Tanya AI**, isi `GROQ_API_KEY` di `.env` lokal dan tambahkan nama yang sama sebagai Secret di Vercel Production. Setelah perubahan, buat deployment baru. Gunakan huruf G di awal. Kunci tidak boleh masuk ke kode browser. Rujukan [Groq](https://console.groq.com/docs/quickstart) dan [Vercel](https://vercel.com/docs/environment-variables/managing-environment-variables).

Untuk menguji integrasi, masuk ke halaman chatbot dan pilih **Tanya AI**. Kirim pertanyaan pendek tentang konsep praktikum. Label **Groq AI** menunjukkan bahwa server menerima jawaban. Gunakan **Data saya** untuk memeriksa akses terhadap catatan. Jika Groq gagal, cek status HTTP di log Vercel, ketersediaan model `openai/gpt-oss-20b`, dan kuota di akun Groq. Jangan mencetak kredensial saat memeriksa log.

- Hubungkan proyek Express ke Vercel melalui CLI atau impor repo dari GitHub. Pilih root yang berisi package.json. Versi demo diterbitkan dari CLI sehingga perubahan GitHub tidak otomatis memperbarui server.
- Pasang variabel database, `DB_CA` dan dua rahasia JWT pada lingkungan tujuan. Pisahkan database pengembangan dari data produksi saat melanjutkan pengembangan.
- Inisialisasi database sekali dari terminal tepercaya, lalu jalankan `vercel deploy --prod` setelah pengujian. Fungsi tidak menjalankan sinkronisasi skema pada tiap permintaan.
- Periksa `/api/health`, `/api-docs`, `/openapi.json` dan halaman utama. Ikuti [skenario demo](DEMO.md) untuk memeriksa alur akun dan data.
- Jika PostgreSQL tidak bisa terhubung, periksa status proyek, nama host pooler, sertifikat CA dan konfigurasi Vercel. Jangan mematikan verifikasi TLS.
