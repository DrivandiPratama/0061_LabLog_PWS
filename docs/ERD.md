# Diagram relasi entitas LabLog

Satu mahasiswa dapat mengikuti beberapa mata praktikum. Setiap sesi berada di satu mata praktikum. Alat dan bahan dicatat untuk sesi tersebut, sedangkan setiap berkas dokumentasi merujuk pada satu log kegiatan.

[Sumber PlantUML](ERD.puml) · [Buka gambar ukuran penuh](../Pengumpulan/ERD.png)

![ERD LabLog dengan tujuh tabel dan enam relasi satu ke banyak](../Pengumpulan/ERD.png)

## Cara membaca diagram

- Dua garis sejajar menandai tepat satu induk. Lingkaran dan kaki gagak menandai nol atau banyak catatan anak. PK menandai kunci utama, FK menandai kunci asing, dan UK menandai nilai unik.
- API menentukan pemilik catatan dari `MataPraktikum.id_user`. Untuk memeriksa akses ke dokumentasi, API menelusuri log, sesi, lalu mata praktikum terkait.
- Semua relasi menggunakan `ON DELETE CASCADE`. Jika satu sesi dihapus, log, dokumentasi log, dan daftar alat bahan sesi itu ikut terhapus. Berkas yang disimpan di luar LabLog tetap ada.
- Mode **Data saya** membaca catatan melalui relasi yang sama. **Tanya AI** tidak membaca database jurnal. Percakapan hanya ada di memori tab.

Definisi tabel berada di [models](../models/). Relasi Sequelize tercantum di [models/index.js](../models/index.js).
