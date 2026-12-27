# Demo LabLog dan persiapan wawancara

## Alur 18 menit

| Menit | Tindakan | Hasil yang diperlihatkan |
| --- | --- | --- |
| 0–2 | Jelaskan masalah pencatatan praktikum yang tersebar. Buka diagram use case dan ERD. | Satu mahasiswa memiliki banyak mata praktikum. Data anak mengikuti pemilik mata praktikum. |
| 2–5 | Buka `/api/health` lalu `/api-docs`. Panggil profil sebelum login, kemudian register dan login dengan alamat baru. | HTTP 401 sebelum login. Respons login memuat profil dan sepasang token. |
| 5–10 | Klik **Authorize**, masukkan hanya access token. Jalankan lima POST dari tabel berikut, menggunakan ID dari respons sebelumnya. | Kelima entitas terhubung. |
| 10–12 | Cari log dengan `q=titrasi`, ubah kesimpulan dengan PUT, lalu GET detail. Coba jumlah alat negatif. | Pencarian mengembalikan log yang sesuai. Perubahan tersimpan. Jumlah negatif ditolak dengan 400. |
| 12–14 | Tekan **Masuk** di ruang chat. Coba “Cari titrasi” di **Data saya**. Pilih **Tanya AI** dan kirim “Apa itu variabel bebas?”. Buka **⋮ → Dokumentasi API** untuk melihat Swagger. | Pencarian menampilkan data akun. Jawaban materi ditandai Groq AI. |
| 14–16 | Di Swagger, gunakan refresh token dari login Swagger. Coba token lama sekali lagi. Perbarui Authorize. | Penukaran pertama berhasil. Token lama ditolak dengan 401. |
| 16–18 | Hapus mata praktikum contoh, periksa kembali daftar anak, lalu logout menggunakan refresh token terbaru. Keluar juga dari tab chatbot. | Data anak ikut terhapus dan sesi tidak bisa diperbarui lagi. |

## Data contoh

Gunakan tanggal hari ini atau sesudahnya agar sesi muncul dalam jadwal. Ubah semua ID contoh sesuai respons server. Tautan dokumen di bawah hanya contoh metadata.

| POST | Isi JSON |
| --- | --- |
| `/api/mata-praktikum` | `{"nama_mata_praktikum":"Kimia Analitik"}` |
| `/api/sesi-praktikum` | `{"id_mata_praktikum":1,"judul_sesi":"Titrasi asam basa","tanggal":"2027-01-15","pertemuan":1}` |
| `/api/log-praktikum` | `{"id_sesi":1,"judul_kegiatan":"Titrasi NaOH","tujuan":"Mengukur konsentrasi larutan"}` |
| `/api/alat-bahan` | `{"id_sesi":1,"nama":"Buret","jenis":"Alat","jumlah":2}` |
| `/api/dokumentasi` | `{"id_log":1,"judul":"Hasil titrasi","nama_file":"hasil.jpg","lokasi_file":"https://example.com/hasil.jpg"}` |

## Pertanyaan teknis yang perlu dikuasai

**Bagaimana data pengguna lain dilindungi?** Middleware memverifikasi JWT lalu memeriksa peran akun dari database. Fungsi `ownedBy` menelusuri relasi sampai `MataPraktikum.id_user`. Permintaan terhadap ID akun lain menghasilkan 404. ID pemilik tidak dapat dikirim sebagai kolom input.

**Mengapa ada dua token?** Access token berumur pendek dipakai untuk memanggil API. Database menyimpan hash refresh token. Saat ditukar, pembaruan bersyarat dan penerbitan token baru berjalan dalam satu transaksi. Dua permintaan bersamaan hanya dapat berhasil sekali. Logout mencabut refresh token, sementara access token lama tetap berlaku sampai masa berlakunya habis.

**Bagaimana chatbot bekerja?** Data saya menggunakan aturan untuk memilih pencarian atau agregasi Sequelize dengan batas pemilik yang sama seperti CRUDS. Tanya AI memeriksa topik di server lalu mengirim pertanyaan yang lolos ke Groq beserta instruksi tetap. Model tidak memiliki akses database. Kunci Groq disimpan di lingkungan server. Kedua mode memerlukan login.

**Bagaimana mendemonstrasikan batas topik?** Di Tanya AI, coba “Apa itu hipotesis?”, lalu “Resep nasi goreng” dan “Apa itu titrasi dan siapa penemu telepon?”. Pertanyaan pertama mendapat jawaban materi. Dua pertanyaan berikutnya mendapat balasan pembatasan topik. Coba “Jadwal praktikum saya” untuk melihat arahan ke Data saya. Di Swagger, periksa nilai `data.intent` dari setiap respons.

**Apa yang berubah di cloud?** Koneksi memakai pooler Supabase dengan TLS. Inisialisasi tabel dijalankan terpisah dari permintaan HTTP. RLS aktif dan akses langsung melalui peran `anon` serta `authenticated` dicabut. Backend tetap wajib menegakkan kepemilikan karena koneksi server dapat mengakses seluruh tabel.

**Bagaimana menguji pembatasan akses?** Buat akun kedua dan coba GET detail, PUT dan DELETE terhadap ID contoh akun pertama. Harapkan 404. Untuk pengujian terulang, jalankan `npm test` pada database demo lokal.
