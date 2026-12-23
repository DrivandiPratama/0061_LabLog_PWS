# Diagram relasi entitas LabLog

Satu mahasiswa dapat mengikuti beberapa mata praktikum. Setiap sesi berada di satu mata praktikum. Alat dan bahan dicatat untuk sesi tersebut, sedangkan setiap berkas dokumentasi merujuk pada satu log kegiatan.

```mermaid
erDiagram
    Users ||--o{ MataPraktikum : memiliki
    Users ||--o{ RefreshTokens : menggunakan
    MataPraktikum ||--o{ SesiPraktikum : mencakup
    SesiPraktikum ||--o{ LogPraktikum : menghasilkan
    SesiPraktikum ||--o{ AlatBahan : membutuhkan
    LogPraktikum ||--o{ Dokumentasi : dilengkapi

    Users {
        int id_user PK
        varchar nama
        varchar email UK
        varchar password "Hash bcrypt"
        varchar role
        timestamptz created_at
    }
    RefreshTokens {
        int id_refresh_token PK
        int id_user FK
        varchar token_hash UK
        timestamptz expires_at
        timestamptz revoked_at "Opsional"
        timestamptz createdAt
        timestamptz updatedAt
    }
    MataPraktikum {
        int id_mata_praktikum PK
        int id_user FK
        varchar nama_mata_praktikum
        text deskripsi "Opsional"
    }
    SesiPraktikum {
        int id_sesi PK
        int id_mata_praktikum FK
        varchar judul_sesi
        date tanggal
        int pertemuan
        text deskripsi "Opsional"
    }
    LogPraktikum {
        int id_log PK
        int id_sesi FK
        varchar judul_kegiatan
        text tujuan "Opsional"
        text langkah_kerja "Opsional"
        text hasil_pengamatan "Opsional"
        text kesimpulan "Opsional"
        timestamptz created_at
        timestamptz updated_at
    }
    AlatBahan {
        int id_alat_bahan PK
        int id_sesi FK
        varchar nama
        varchar jenis
        int jumlah
        text keterangan "Opsional"
    }
    Dokumentasi {
        int id_dokumentasi PK
        int id_log FK
        varchar judul
        varchar nama_file
        text lokasi_file "URL HTTP atau HTTPS"
        timestamptz tanggal_upload
    }
```

## Cara membaca diagram

- `||` menandai tepat satu induk. `o{` menandai nol atau banyak catatan anak. PK menandai kunci utama, FK menandai kunci asing, dan UK menandai nilai unik.
- API menentukan pemilik catatan dari `MataPraktikum.id_user`. Untuk memeriksa akses ke dokumentasi, API menelusuri log, sesi, lalu mata praktikum terkait.
- Semua relasi menggunakan `ON DELETE CASCADE`. Jika satu sesi dihapus, log, dokumentasi log, dan daftar alat bahan sesi itu ikut terhapus. Berkas yang disimpan di luar LabLog tetap ada.
- Chatbot membaca catatan pengguna melalui relasi yang sama. Pertanyaan dan jawaban tidak memerlukan tabel tambahan.

Definisi tabel berada di [models](../models/). Relasi Sequelize tercantum di [models/index.js](../models/index.js).
