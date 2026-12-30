# Referensi Teknis

Paket bahasa Jepang menyediakan konten bahasa, pengayaan kamus, pola tulisan, dan rekaman melalui penyedia Study publik.

## Antarmuka

`bootstrapModule(ctx)` memerlukan `study:library:provider` dengan `transformationModel: "generated"`, `ingestContentPack`, `registerLookupProvider`, dan `deleteContentPack`, serta `study:audio:provider`. Bootstrap mendaftarkan pencarian konten/media, mengingesti `data/library/`, dan menerbitkan `study:language:ja`. Deskripsi bahasa memuat paket serta dek awal; Cognis memiliki navigasi, otorisasi, dan antarmuka belajar.

Rute khusus administrator `GET`, `PUT`, dan `DELETE /api/v1/modules/study-language-ja/config` menjalankan alur baca, simpan, dan hapus modul. PUT menerima string `voiceId`: kosong menghapus penggantian suara; nilai tidak kosong berisi 1–128 huruf, angka, garis bawah, atau tanda hubung. Badan permintaan dibatasi 2048 byte. Modul tidak mendeklarasikan titik masuk API saat nonaktif.

Saat dimulai, modul menerbitkan objek bawaan `study-language-ja:gamePack` (versi kontrak 1) melalui `system:contracts` untuk katalog Permainan opsional dan pencarian global. Dalam `data/games.json`, `source.layer` memilih karakter atau kata, `source.starterDeck` mengikuti dek awal yang ada, dan `source.script: "Han"` memilih kosakata terlihat yang mengandung kanji. Selektor di `data/library-games.json` juga mendukung definisi bahasa Inggris tertulis, bacaan kalimat, dan pemulihan unsur tepat melalui rujukan kata serta partikel yang berurutan. Dek publik hanya memakai konten bawaan; mode urutan kata dikhususkan untuk latihan pustaka. Judul permainan dan format cakupan menggunakan kunci di bawah `module.study.language.ja.games` dalam empat sumber daya XML modul. Modul menyelesaikan setiap judul ke peta bahasa yang ada dengan teks bahasa Inggris wajib, cadangan apabila terjemahan lokal tidak tersedia, serta dekode entitas dan interpolasi satu kali. Permainan dideklarasikan sebagai dependensi modul opsional. Jika modul tidak tersedia atau dinonaktifkan, pendaftaran bahasa Jepang, pengisian pustaka, pelafalan, kamus, menggambar, dan panduan tetap berjalan. Modul bahasa memiliki penyedia data; Permainan menemukannya ketika tersedia dan memiliki kontrol ruang, panduan, serta penerimaan kursi.

Jika penyedia Library host menyediakan `readPracticeContent`, modul juga menerbitkan objek terkait akun `study-language-ja:gameSource` (versi kontrak 1). Fungsi asinkron `read(actor)` memanggil `readPracticeContent(actor, "japanese-core")` pada setiap permintaan dan mengembalikan `{ games }`. Host mengautentikasi pelaku, mengotorisasi rekaman global, pribadi, dan kelas yang dapat dibaca, serta menyelesaikan transformasi secara kanonis; modul tidak menerapkan kebijakan akses atau konjugasi tersendiri. Rekaman definisi tersembunyi dapat menyediakan makna bahasa Inggris tertulis melalui rujukan yang diotorisasi, tetapi tidak menjadi soal. Rujukan yang ditransformasikan harus cocok dengan himpunan dan jalur hasil yang tepat, dan komposisi rumpang harus membangun kembali kalimat aslinya. Soal yang bertentangan, makna yang tidak tersedia, dan unsur yang belum diselesaikan dikecualikan.

Dek `library-*` menggabungkan rekaman yang diotorisasi dengan mengutamakan sumber nonglobal; `library-my-*` membatasi soal pada kartu pribadi dan kelas sambil menggunakan rujukan definisi serta unsur yang diotorisasi. Penyedia hanya mengembalikan metadata dek yang dilokalkan, mode yang sesuai, dan semua pasangan soal-jawaban unik yang memenuhi syarat tanpa selektor sumber, ID akun, ID kelas, atau lokasi. Dek dengan kurang dari dua pasangan tidak ditampilkan. Jawaban berulang menggunakan satu perwakilan dalam latihan langsung; contoh rumpang dipilih kembali setiap pembacaan. Urutan kata memerlukan 2–24 segmen mirip kata dan jawaban maksimum 200 unit UTF-16; kepingan karakter memerlukan 2–32 unit serta sedikitnya dua grafem. Permainan mengelola tampilan solo, kemajuan, dan akses saat peluncuran; dek ini bukan untuk ruang multipemain publik atau hadiah. Klien tanpa latihan pustaka langsung tetap memiliki katalog bawaan. Penonaktifan modul menghapus kedua kapabilitas beserta registrasi sesuai siklus hidupnya. Pembacaan penyedia berjalan melalui alur sesuai siklus hidup `study-language-ja:readLibraryGames` dengan tahap `readContent` dan `buildGames`. Pegangan pembacaan dan operasi yang masih berjalan ditolak setelah modul dinonaktifkan. Sumber privat yang memenuhi syarat diselang-seling berdasarkan lokasi sebelum konten global agar pustaka pribadi yang besar tidak menyingkirkan kartu kelas.

Lengkapi kata benda dan kata sifat, baca kata dalam kurung pada kalimat, temukan bentuk kamusnya, dan susun kalimat tertulis dari kana serta makna bahasa Inggris yang ditulis pada kartu. Latihan diperbarui dari kartu Studi yang dapat diakses. Bentuk kata yang ditransformasi memakai ejaan dan pelafalan dari host; referensi yang tidak lengkap atau bertentangan dikeluarkan. Latihan verba tingkat lanjut mencakup bentuk lampau sopan, pasif, kausatif, kondisional positif dan negatif, serta menemukan bentuk kamus dari konjugasi yang dipilih.

## Konfigurasi

`voiceId` opsional memilih suara yang dihasilkan tanpa mengubah asal rekaman bawaan. Konfigurasi disimpan melalui `db:executor` dalam tabel milik modul `module_study_language_ja_config`, bertahan saat nonaktif/dimulai ulang, dan dibersihkan saat pencopotan. Skema Pustaka, manifes konten, dek awal, serta inventaris referensi berada di `data/`; ketersediaan berasal dari inventaris tersebut, bukan jumlah tetap dalam manual.

## Perilaku

### Konten dan hubungan

`data/library/schema.json` mendeklarasikan `characters`, `alt-characters`, `definitions`, `words`, `particles`, `sentences`. Rekaman memakai ID lokal paket yang stabil dan makna empat bahasa. Referensi berurutan menunjuk rekaman nyata dan mempertahankan urutan komposisi. Study memiliki resolusi UUID, validasi skema, ACL, impor, penulisan, dan antarmuka yang dihasilkan. Kode bahasa, UUID modul tetap, serta ID penyelesaian tutorial bukan kunci terjemahan.

Bentuk yang dihasilkan memerlukan flag kartu dasar yang sesuai dan diresolusikan melalui model transformasi host. Bentuk tersebut adalah tampilan berdasarkan identitas dasar dan jalur transformasi, bukan kartu terpisah dalam paket. Transformasi tidak dikenal atau tidak berlaku ditolak, bukan diganti diam-diam dengan bentuk dasar.

### Rekaman dan tulisan

`data/audio/recordings.json` mendeklarasikan format inventaris 2. Indeks tujuan dalam `data/audio/indexes/` menunjuk shard ber-checksum di `data/audio/inventories/`; pemuat memverifikasi digest serta jumlah sebelum menyediakan audio. `data/audio/unavailable.json` mencatat audio bawaan yang tidak tersedia. Pencocokan memakai bacaan dan jalur transformasi yang ditulis; audio transformasi yang tidak tersedia tidak diganti rekaman bentuk dasar. Komposisi kalimat memakai audio unsur penyusun. `elevenlabs-tts:synthesis` opsional dipakai hanya jika dikonfigurasi; otorisasi Study tetap tanggung jawab pemanggil.

Pola tulisan mempertahankan urutan goresan serta kelompok per karakter. Media bawaan dilayani melalui aset paket berizin milik host. Penonaktifan melepaskan penyedia pencarian/audio dan kontribusi statis; kegagalan bootstrap membatalkan pendaftaran parsial. Pencopotan mempertahankan konten belajar kecuali `deleteContent` bernilai benar, lalu memanggil kontrak Pustaka `deleteContentPack`.

### Kamus dan data referensi

Jisho memperkaya kata dan Kanji Jepang melalui validasi permintaan milik modul. Permintaan memiliki tenggat 15 detik dan badan respons yang ditolak dibatalkan. Shard KANJIDIC2 mempertahankan atribusi EDRDG serta bacaan/makna berlisensi. Bacaan Kana lengkap dan komposisi leksikal berurutan tetap menjadi acuan; nilai sumber yang tidak ada tidak direka. Cognis memiliki cache kueri dan publikasi.

### Siklus hidup tutorial

Panduan bahasa memerlukan pendaftaran belajar secara tegas dan memakai `study:libraryTutorials`. Host memiliki target serta siklus hidup editor. Penemuan tidak menavigasi; peluncuran eksplisit boleh membuka konten bahasa. Penyelesaian disimpan host per akun dan ID tutorial tetap; Back, Restart, serta pelepasan penyedia menutup permukaan milik panduan tanpa mengirim kartu.

### Hubungan bacaan

Kanji mencapai Kana atomik melalui catatan bacaan lengkap, bukan referensi Kana langsung. Penggunaan terbalik menampilkan bacaan langsung sebelum Kanji, misalnya `あ` → `あめ` → `雨`. Ini mempertahankan identitas bacaan dan tidak menganggap setiap Kanji yang memuat suatu bunyi sebagai pengguna langsung satu Kana.

## Keamanan

Izin Pustaka tetap berlaku meskipun paket memiliki hak istimewa. Kueri dan media harus berada dalam lingkup penyedia yang dideklarasikan. Atribusi kamus serta lisensi sumber melekat pada hasil; bacaan atau makna tak lengkap tetap tidak diketahui, bukan direka. Log memuat metadata aman, bukan kredensial, muatan lengkap, atau konten belajar pribadi.

## Referensi

Sumber implementasi dan data berikut mendefinisikan kontrak runtime yang didukung. Manual host menjelaskan batas rendering dan persistensi bersama.

- [bootstrap.js](https://github.com/Cognis-Labs-HQ/cognis-module-japanese-learning/blob/HEAD/bootstrap.js)
- [api/routes/config/index.js](https://github.com/Cognis-Labs-HQ/cognis-module-japanese-learning/blob/HEAD/api/routes/config/index.js)
- [api/dictionary/index.js](https://github.com/Cognis-Labs-HQ/cognis-module-japanese-learning/blob/HEAD/api/dictionary/index.js)
- [data/library/schema.json](https://github.com/Cognis-Labs-HQ/cognis-module-japanese-learning/blob/HEAD/data/library/schema.json)
- [data/audio/recordings.json](https://github.com/Cognis-Labs-HQ/cognis-module-japanese-learning/blob/HEAD/data/audio/recordings.json)
- [data/reference/manifest.json](https://github.com/Cognis-Labs-HQ/cognis-module-japanese-learning/blob/HEAD/data/reference/manifest.json)

- [Standar modul dan dokumentasi host](https://github.com/Cognis-Labs-HQ/Cognis/blob/HEAD/src/docs/standard/TECHNICAL.id.md)
