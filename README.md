# Senyum Ibu

Website edukasi kesehatan gigi dan mulut bagi ibu hamil di Puskesmas Bingin Teluk. Seluruh alur peserta berjalan di website.

## Alur peserta

1. Pindai QR untuk langsung membuka **Pretest**. Setelah peneliti menjelaskan kegiatan dan memperoleh persetujuan sesuai prosedur penelitian, peserta mengonfirmasi kesediaan dan menjawab 10 soal.
2. Baca empat topik edukasi. Materi mencakup perubahan mulut dan penyakit yang umum, cara menyikat dan membersihkan sela gigi, cara menjaga kebersihan mulut saat mual, serta pemeriksaan gigi. Gambar cara menyikat gigi berasal dari Gambar 2.2 dalam proposal.
3. Baca penutup, tonton video edukasi yang disajikan dengan teks di layar atau baca transkrip, lalu selesaikan latihan. Video pendamping di YouTube bisa dibuka secara terpisah dan memerlukan internet.
4. Jawab 10 soal **Posttest**, lihat kedua skor, dan unduh **CSV**. Skor pretest baru ditampilkan setelah posttest selesai.

## Menjalankan dan menerbitkan website

Jalankan dari direktori repositori:

```sh
python3 -m http.server 3000 --bind 0.0.0.0 --directory public
```

Pada komputer yang menjalankan server, buka `http://localhost:3000/` untuk melihat beranda atau `http://localhost:3000/#pretest` untuk membuka alur peserta. Materi, gambar, font, pustaka QR, dan video utama tersedia di folder `public`.

Untuk akses peserta, terbitkan isi `public` ke hosting statis dengan URL HTTPS yang dapat mereka buka. Dari beranda, pilih **QR Code**, masukkan alamat hosting, lalu pilih **Buat QR → Unduh QR**. URL di dalam QR otomatis diakhiri `#pretest`. Uji dengan ponsel pada jaringan peserta dan gunakan sesi browser baru. Untuk uji di Wi-Fi yang sama, alamat IP komputer yang menjalankan server dapat digunakan jika port 3000 dapat dijangkau.

## Data penelitian

- Soal pada `public/content.js` masih draf. Ganti dengan 10 butir dan kunci dari instrumen resmi sebelum pengambilan data. Laksanakan persetujuan sesuai prosedur penelitian yang disetujui. Konfirmasi singkat di situs tidak menggantikan lembar persetujuan tersebut.
- Jawaban benar diberi 1 poin dan jawaban salah 0. Batas kategori pada 10 soal adalah **Kurang** (0–5), **Cukup** (6–7), dan **Baik** (8–10). Latihan tidak dihitung.
- CSV memuat kode sesi, skor pretest, skor posttest, selisih, kategori, dan nilai tiap butir. Jawaban tersimpan di browser peserta. Kumpulkan file CSV dengan prosedur yang disepakati agar dapat direkap sebagai satu pasangan skor per kode sesi. Situs tidak meminta nama, email, atau data rekam medis, dan tidak mengirim respons ke Google Forms atau server.
- Kolom `versi_alur` bernilai `2` untuk sesi yang dimulai pada rancangan website ini. Nilai `1` menandai sesi yang sudah memiliki jawaban di website versi sebelumnya. Setelah mengunduh hasil, pilih **Mulai Sesi Baru** sebelum berpindah peserta pada perangkat yang sama.
- Jika website digunakan sebagai intervensi, samakan uraian Bab III dengan pelaksanaannya, termasuk kuesioner di website dan penggunaan penutup, video, serta latihan.
