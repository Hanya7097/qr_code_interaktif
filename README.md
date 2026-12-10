# Senyum Ibu

Website edukasi kesehatan gigi dan mulut bagi ibu hamil di Puskesmas Bingin Teluk.

## Admin

1. Unduh dan buka `admin/Senyum-Ibu-Admin.html` sebagai file lokal. Pilih kata sandi, lalu klik **Buat akses**. Unduh cadangan admin dan simpan bersama informasi yang diperlukan untuk membukanya. Akses admin dan kunci untuk membaca hasil dibuat di browser admin.
2. Klik **Buat QR** untuk situs peserta. Bagikan hanya QR atau tautan pendaftaran yang dihasilkan. QR versi lama tanpa kunci publik admin tidak dapat digunakan untuk pendaftaran.
3. Setelah peserta mengirimkan kode pengiriman, tempel kode pada **Terima kode peserta**, lalu klik **Buka dan Simpan Hasil**. Panel menampilkan hasil yang dapat dibuka dengan akses admin tersebut. Impor ulang kode yang sama tidak menambah baris baru.
4. Pilih **Unduh Hasil (CSV)** untuk rekap. Simpan CSV hasil di tempat terbatas karena berisi nama dan usia kandungan. Unduh cadangan admin secara berkala untuk memindahkan kunci dan rekap terenkripsi ke perangkat lain.

Browser admin menyimpan cadangan kunci yang dilindungi kata sandi dan respons terenkripsi. Panel berjalan sebagai file lokal tanpa layanan penyimpanan pusat. Peserta menggunakan fungsi salin atau bagikan dan memilih sendiri cara menyerahkan kode ke admin. Tanpa akses admin dan kata sandinya, kode peserta tidak dapat dibuka.

## Peserta

1. Pindai QR admin untuk membuka **Pendaftaran**. Isi nama dan usia kandungan dalam minggu, lalu konfirmasi kesediaan setelah memperoleh penjelasan penelitian.
2. Jawab 10 soal pretest, baca materi bergambar dan penutup, lalu ikuti video dan latihan.
3. Jawab 10 soal posttest, salin kode pengiriman, dan serahkan kepada admin.

Nama dan usia kandungan dienkripsi di browser peserta. Kelanjutan sesi menggunakan browser yang sama. Jika perangkat dipakai bergantian, mulai sesi peserta baru setelah kode pertama diserahkan. Konfirmasi di situs tetap mengikuti prosedur persetujuan penelitian yang disetujui. Soal di situs masih berupa draf berdasarkan proposal.

## Pengembangan

Jalankan `python3 -m http.server 3000 --bind 127.0.0.1 --directory public` dari repositori. Gunakan alamat HTTPS untuk situs peserta atau alamat loopback pada pengujian lokal. GitHub Pages hanya menerbitkan isi `public`. Untuk membangun ulang file admin mandiri setelah perubahan, jalankan `python3 admin/build.py` dan distribusikan `admin/Senyum-Ibu-Admin.html`.

Kunci jawaban ada di kode alat admin dan tidak dikirim dalam deployment website peserta. Jika soal diubah, sesuaikan kunci admin dan gunakan prosedur versi penelitian yang disepakati.
