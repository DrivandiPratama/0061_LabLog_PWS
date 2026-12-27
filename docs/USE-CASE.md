# Diagram use case LabLog

Pengunjung dapat membuat akun dan masuk. Setelah masuk, mahasiswa mengelola catatan praktikum miliknya dan dapat bertanya kepada chatbot tentang data tersebut.

[Sumber PlantUML](Use-Case.puml) · [Buka gambar ukuran penuh](../Pengumpulan/Use-Case.png)

![Use case LabLog untuk pengunjung, mahasiswa, dan layanan Groq AI](../Pengumpulan/Use-Case.png)

Garis penuh menghubungkan aktor dengan tindakan yang dapat dilakukan. Panah putus-putus `«include»` menunjukkan pemeriksaan wajib. LabLog memeriksa akses mahasiswa dan menyaring topik sebelum meneruskan pertanyaan yang lolos ke Groq. Pembaruan token dan logout memakai refresh token di badan permintaan.

## Skenario praktikum

Setiap tindakan **kelola** mencakup tambah, lihat daftar dan detail, ubah, hapus, serta cari (CRUDS).

| Tindakan | Prasyarat | Hasil yang diharapkan |
| --- | --- | --- |
| Membuat akun dan masuk | Email belum terdaftar dan kata sandi sesuai konfirmasi | Pengguna mendapat peran Mahasiswa. Login menghasilkan access token dan refresh token. |
| Mencatat mata praktikum | Sudah masuk | Mata praktikum tersimpan dengan ID pengguna dari sesi login. |
| Menjadwalkan sesi | Mata praktikum milik sendiri | Tanggal dan nomor pertemuan tersimpan pada mata praktikum tersebut. |
| Menyiapkan alat dan bahan | Sesi sudah dibuat | Nama, jenis, dan jumlah terhubung ke sesi. |
| Menulis log kegiatan | Sesi sudah dibuat | Mahasiswa dapat melengkapi hasil dan kesimpulan setelah praktikum. |
| Menautkan dokumentasi | Log sudah dibuat dan berkas memiliki URL | Judul, nama berkas, dan URL terhubung ke log. |
| Mencari catatan lewat Data saya | Sudah masuk | Chatbot menampilkan data milik mahasiswa yang aktif atau memberi petunjuk jika data kosong. |
| Bertanya melalui Tanya AI | Sudah masuk dan pertanyaan sesuai topik | Mahasiswa mendapat panduan LabLog atau penjelasan materi praktikum. Groq tidak menerima riwayat jurnal. |
| Mengakhiri sesi | Refresh token masih aktif | Refresh token tersebut tidak bisa dipakai lagi. |

## Skenario alternatif

- Pertanyaan di luar topik ditolak. Permintaan jadwal atau catatan pribadi diarahkan ke **Data saya**.
- Jika access token kedaluwarsa, mahasiswa dapat menukarkan refresh token aktif untuk memperoleh pasangan token baru. Jika penukaran gagal karena token tidak berlaku, mahasiswa perlu masuk kembali.
- Permintaan detail menggunakan ID yang tidak ada atau dimiliki pengguna lain menghasilkan HTTP 404. Daftar dan pencarian hanya memuat catatan sendiri.
- Jika jumlah alat bernilai negatif atau tanggal sesi tidak valid, API mengembalikan HTTP 400 agar mahasiswa dapat memperbaiki isian.
