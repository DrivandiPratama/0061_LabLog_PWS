# Diagram use case LabLog

Pengunjung dapat membuat akun dan masuk. Setelah masuk, mahasiswa mengelola catatan praktikum miliknya dan dapat bertanya kepada chatbot tentang data tersebut.

```mermaid
flowchart LR
    V["Pengunjung"]
    M["Mahasiswa"]
    subgraph API["LabLog Web Service"]
        direction TB
        Daftar(["Daftar akun"])
        Masuk(["Masuk"])
        Profil(["Lihat profil dan ubah nama"])
        Token(["Perbarui token"])
        Keluar(["Keluar"])
        Mata(["Kelola mata praktikum"])
        Sesi(["Kelola sesi praktikum"])
        Log(["Kelola log praktikum"])
        Alat(["Kelola alat dan bahan"])
        Dok(["Kelola tautan dokumentasi"])
        Chat(["Tanya chatbot"])
        Akses(["Verifikasi akses mahasiswa"])
    end
    V --- Daftar
    V --- Masuk
    M --- Profil
    M --- Token
    M --- Keluar
    M --- Mata
    M --- Sesi
    M --- Log
    M --- Alat
    M --- Dok
    M --- Chat
    Profil -.->|«include»| Akses
    Mata -.->|«include»| Akses
    Sesi -.->|«include»| Akses
    Log -.->|«include»| Akses
    Alat -.->|«include»| Akses
    Dok -.->|«include»| Akses
    Chat -.->|«include»| Akses
```

Garis penuh menghubungkan aktor dengan tindakan yang dapat dilakukan. Panah putus-putus menunjukkan pemeriksaan wajib untuk tindakan yang menggunakan access token. Pembaruan token dan logout memakai refresh token di badan permintaan.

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
| Bertanya kepada chatbot | Sudah masuk | Chatbot memberi jawaban dari data pengguna atau petunjuk jika data belum tersedia. |
| Mengakhiri sesi | Refresh token masih aktif | Refresh token tersebut tidak bisa dipakai lagi. |

## Skenario alternatif

- Jika access token kedaluwarsa, mahasiswa dapat menukarkan refresh token aktif untuk memperoleh pasangan token baru. Jika penukaran gagal karena token tidak berlaku, mahasiswa perlu masuk kembali.
- Permintaan detail menggunakan ID yang tidak ada atau dimiliki pengguna lain menghasilkan HTTP 404. Daftar dan pencarian hanya memuat catatan sendiri.
- Jika jumlah alat bernilai negatif atau tanggal sesi tidak valid, API mengembalikan HTTP 400 agar mahasiswa dapat memperbaiki isian.
