# LAPORAN PRAKTIK KERJA LAPANGAN (PKL)

## RANCANG BANGUN SISTEM INFORMASI PENERIMAAN KARYAWAN BARU DIGITAL (E-PKB DSO) BERBASIS WEB DAN SERVERLESS PADA PT ASTRA INTERNATIONAL TBK — DAIHATSU SALES OPERATION (DSO)

---

**Disusun oleh:**
- **Nama** : `[Nama Lengkap Mahasiswa / Siswa]`
- **NIM / NIS** : `[Nomor Induk Mahasiswa / Siswa]`
- **Program Studi / Jurusan** : `[Nama Program Studi / Jurusan]`
- **Institusi** : `[Nama Universitas / Politeknik / SMK]`

**Lokasi Praktik Kerja Lapangan:**
**PT Astra International Tbk — Daihatsu Sales Operation (DSO)**
`[Alamat Lengkap Cabang DSO]`
**Periode PKL:** `[Tanggal Mulai] s.d. [Tanggal Selesai]`

---

## LEMBAR PENGESAHAN

Laporan Praktik Kerja Lapangan (PKL) dengan judul **"Rancang Bangun Sistem Informasi Penerimaan Karyawan Baru Digital (E-PKB DSO) Berbasis Web dan Serverless pada PT Astra International Tbk — Daihatsu Sales Operation (DSO)"** telah diperiksa, disetujui, dan disahkan pada:

- **Hari / Tanggal** : `[Hari, Tanggal Bulan Tahun]`
- **Tempat** : `[Kota / Cabang DSO]`

| Menyetujui, Pembimbing Lapangan (HRD / DSO) | Menyetujui, Dosen / Guru Pembimbing |
| :---: | :---: |
| <br><br><br> | <br><br><br> |
| **`[Nama Pembimbing Lapangan]`** | **`[Nama Dosen / Guru Pembimbing]`** |
| NIP / NPK: `[NPK Pembimbing]` | NIDN / NIP: `[NIDN / NIP]` |

---

## KATA PENGANTAR

Puji syukur ke hadirat Tuhan Yang Maha Esa atas rahmat dan karunia-Nya sehingga penulis dapat menyelesaikan pelaksanaan Praktik Kerja Lapangan (PKL) serta menyusun laporan ini dengan judul **"Rancang Bangun Sistem Informasi Penerimaan Karyawan Baru Digital (E-PKB DSO) Berbasis Web dan Serverless pada PT Astra International Tbk — Daihatsu Sales Operation (DSO)"** tepat pada waktunya.

Laporan ini disusun berdasarkan hasil observasi, analisis kebutuhan, perancangan, implementasi, pengujian, serta audit keamanan sistem yang dilakukan penulis selama menjalani PKL di bagian Human Resources / Administrasi PT Astra International Tbk — Daihatsu Sales Operation (DSO).

Pada kesempatan ini, penulis menyampaikan ucapan terima kasih yang sebesar-besarnya kepada:
1. `[Nama Pimpinan Cabang / Kepala Cabang]` selaku pimpinan PT Astra International Tbk — Daihatsu Sales Operation (DSO) yang telah memberikan izin dan kesempatan pelaksanaan PKL.
2. `[Nama Pembimbing Lapangan]` selaku Pembimbing Lapangan yang telah membimbing, memberi masukan proses bisnis rekrutmen, serta menguji hasil pengembangan aplikasi.
3. `[Nama Dosen / Guru Pembimbing]` selaku Pembimbing Akademik atas arahan dan bimbingan dalam penyusunan laporan ini.
4. Seluruh staf dan karyawan PT Astra International Tbk — DSO serta keluarga dan rekan-rekan yang telah memberikan dukungan moral maupun teknis.

Penulis menyadari bahwa laporan ini masih memiliki keterbatasan. Oleh karena itu, kritik dan saran yang membangun sangat diharapkan demi penyempurnaan di masa mendatang. Semoga laporan ini dapat memberikan manfaat bagi perusahaan, institusi pendidikan, maupun pembaca lainnya.

`[Kota]`, `[Tanggal Bulan Tahun]`

Penulis

---

## DAFTAR ISI

- **LEMBAR PENGESAHAN**
- **KATA PENGANTAR**
- **BAB I — PENDAHULUAN**
  - 1.1 Latar Belakang
  - 1.2 Rumusan Masalah
  - 1.3 Batasan Masalah
  - 1.4 Tujuan dan Manfaat
  - 1.5 Metode Pelaksanaan
- **BAB II — GAMBARAN UMUM PERUSAHAAN**
  - 2.1 Profil PT Astra International Tbk — Daihatsu Sales Operation (DSO)
  - 2.2 Visi, Misi, dan Nilai Budaya Perusahaan (Catur Dharma)
  - 2.3 Proses Bisnis Administrasi Penerimaan Karyawan Baru (PKB)
- **BAB III — LANDASAN TEORI**
  - 3.1 Sistem Informasi Rekrutmen Digital (E-Recruitment)
  - 3.2 Arsitektur Serverless & Security Proxy
  - 3.3 Progressive Web Application (PWA)
  - 3.4 Google Workspace API (Google Apps Script, Spreadsheet, Drive)
  - 3.5 Keamanan Aplikasi Web (HMAC-SHA256, Rate Limiting, Validasi File, Anti-Injection)
- **BAB IV — PERANCANGAN, IMPLEMENTASI, DAN PENGUJIAN SISTEM**
  - 4.1 Analisis Sistem Berjalan dan Kebutuhan Sistem Baru
  - 4.2 Perancangan Arsitektur dan Alur Data
  - 4.3 Perancangan Basis Data (Spreadsheet & Google Drive)
  - 4.4 Implementasi Antarmuka dan Fitur Utama
  - 4.5 Implementasi Otomatisasi 9 Dokumen PDF PKB
  - 4.6 Pengujian Sistem (*Black-Box Testing* & Responsivitas)
  - 4.7 Audit dan Penguatan Keamanan (*Security Hardening*)
- **BAB V — PENUTUP**
  - 5.1 Kesimpulan
  - 5.2 Saran
- **DAFTAR PUSTAKA**
- **LAMPIRAN**

---

## BAB I — PENDAHULUAN

### 1.1 Latar Belakang
Transformasi digital di bidang manajemen sumber daya manusia (*Human Resource Management*) menuntut perusahaan untuk mempercepat proses administrasi sekaligus meningkatkan akurasi dan keamanan data karyawan. Pada **PT Astra International Tbk — Daihatsu Sales Operation (DSO)**, setiap kandidat yang dinyatakan lolos seleksi diwajibkan melengkapi paket administrasi Penerimaan Karyawan Baru (PKB) yang terdiri atas 9 dokumen formulir standar perusahaan (Daftar Kelengkapan, Formulir Lamaran Kerja/FLK, Surat Pernyataan Nomor Rekening Bank Saqu, Surat Pernyataan Setor Uang, Formulir Dana Pensiun Astra/DPA, Formulir Pembaruan Data Karyawan/PDK, Formulir BPJS Ketenagakerjaan 1a, serta Formulir BPJS Kesehatan Halaman 1 & 2) beserta berkas lampiran pribadi (CV, Ijazah + Transkrip, KTP, Akte Nikah, Kartu Keluarga, NPWP, Pas Foto Latar Merah 3×4, SKCK Aktif, dan Screenshot Rekening Bank Saqu).

Berdasarkan observasi selama pelaksanaan PKL, proses pengumpulan data tersebut sebelumnya masih dilakukan secara manual menggunakan kertas dan file Excel terpisah serta pengiriman berkas melalui aplikasi pesan singkat. Hal ini menyebabkan pengisian data yang berulang oleh kandidat, ketidakseragaman format huruf dan penamaan berkas, waktu verifikasi HRD yang lama, serta risiko tercecernya dokumen penting yang mengandung data pribadi sensitif (*Personally Identifiable Information* / PII).

Untuk mengatasi permasalahan tersebut, penulis merancang dan membangun aplikasi **E-PKB Digital Recruitment Portal (E-PKB DSO)** berbasis web responsif (*mobile-first*) dengan arsitektur *serverless* (Vercel + Google Apps Script + Google Spreadsheet + Google Drive) yang memungkinkan kandidat mengisi data satu kali melalui ponsel maupun komputer, mengunggah berkas terpisah secara tervalidasi, dan menghasilkan seluruh 9 formulir PDF siap cetak beserta paket arsip `.ZIP` secara otomatis bagi tim Admin HRD.

### 1.2 Rumusan Masalah
1. Bagaimana merancang formulir digital yang mudah diisi oleh kandidat melalui perangkat mobile (Android/iOS) maupun desktop sehingga data cukup diisi satu kali?
2. Bagaimana mengotomatisasi pemetaan data kandidat dan data internal HRD ke dalam 9 templat formulir PDF perusahaan (`Kelengkapan PKB DSO`) secara rapi, presisi, dan bebas kesalahan format?
3. Bagaimana menyediakan dashboard monitoring Admin HRD yang efisien untuk verifikasi berkas, penerbitan tautan revisi, pengiriman undangan WhatsApp, dan pengunduhan paket `.ZIP`?
4. Bagaimana menjamin keamanan data sensitif pelamar (NIK, No. KK, NPWP, No. Rekening, dan berkas KTP/KK) yang tersimpan di Google Spreadsheet dan Google Drive dari akses tidak sah?

### 1.3 Batasan Masalah
1. Sistem difokuskan pada tahapan administrasi Penerimaan Karyawan Baru (PKB) pasca-seleksi hingga pencetakan berkas HRD, bukan tahapan psikotes daring atau *payroll*.
2. Penyimpanan data terstruktur menggunakan Google Spreadsheet (`DB_KANDIDAT` & `REVISION_TOKENS`) dan penyimpanan lampiran menggunakan Google Drive milik akun resmi HRD.
3. Format berkas unggahan dibatasi pada `PDF`, `JPG`, dan `PNG` dengan ukuran maksimal `5 MB` per berkas dan validasi *magic bytes*.
4. Akses Portal Admin HRD (`/hrd-portal`) dibatasi bagi petugas HRD menggunakan autentikasi PIN terverifikasi server dengan token sesi HMAC-SHA256 berdurasi 8 jam.

### 1.4 Tujuan dan Manfaat
**Tujuan:**
- Menghasilkan aplikasi web **Portal Kandidat** 7 langkah yang responsif, tervalidasi, dan ramah pengguna mobile.
- Menghasilkan **Portal Admin HRD** bergaya *enterprise* (termasuk dukungan instalasi PWA) untuk memantau kelengkapan berkas, mengisi data internal HRD, menerbitkan link revisi 24 jam, dan mengunduh paket `.ZIP` berisi 9 PDF otomatis + lampiran asli.
- Menerapkan lapisan keamanan berlapis (*defense-in-depth*) untuk melindungi database Spreadsheet dan Google Drive.

**Manfaat:**
- **Bagi Perusahaan (PT Astra International Tbk — DSO):** Memangkas waktu administrasi PKB, menyeragamkan penamaan arsip (`NAMA_POSISI_JENISDOKUMEN`), mengurangi kesalahan input manual, serta meningkatkan keamanan data pelamar.
- **Bagi Kandidat:** Mempermudah pengisian formulir dari rumah melalui smartphone tanpa perlu menulis ulang data yang sama berulang kali.
- **Bagi Penulis:** Mengaplikasikan ilmu rekayasa perangkat lunak, desain UI/UX, integrasi API, dan keamanan aplikasi web pada kasus nyata dunia industri.

### 1.5 Metode Pelaksanaan
Pengembangan sistem menerapkan metode **Waterfall Iteratif / Prototyping** yang terdiri dari 5 tahapan:
1. **Observasi & Analisis Kebutuhan:** Mempelajari templat Excel `Kelengkapan PKB DSO` (9 sheet), alur verifikasi berkas fisik & digital HRD, serta kendala pengisian kandidat.
2. **Perancangan Sistem & UI/UX:** Merancang arsitektur 3-tier serverless, skema database, *wireframe* mobile-first, dan identitas visual corporate Astra–Daihatsu.
3. **Implementasi (Coding):** Membangun Portal Kandidat, Portal Admin HRD PWA, Vercel Security Proxy, dan Google Apps Script PDF Generator.
4. **Pengujian & Penyempurnaan Per Formulir:** Menguji responsivitas di berbagai resolusi layar (`360px`–`1920px`), pengujian *Black-Box*, serta audit visual tiap output PDF satu per satu.
5. **Audit Keamanan & Deployment Produksi:** Mengidentifikasi celah keamanan (akses Drive, *brute-force* login, *formula injection*, *storage exhaustion*), menerapkan perbaikan, dan men-deploy ke Vercel & Google Apps Script.

---

## BAB II — GAMBARAN UMUM PERUSAHAAN

### 2.1 Profil PT Astra International Tbk — Daihatsu Sales Operation (DSO)
**PT Astra International Tbk** merupakan salah satu perusahaan konglomerasi terkemuka di Indonesia yang didirikan pada tahun 1957 dengan lini bisnis utama di bidang otomotif, jasa keuangan, alat berat, agribisnis, infrastruktur, teknologi informasi, dan properti.

**Daihatsu Sales Operation (DSO)** atau dikenal juga sebagai **Astra Daihatsu** adalah unit bisnis penjualan dan layanan purna jual resmi kendaraan merek Daihatsu di bawah naungan PT Astra International Tbk yang mengelola jaringan cabang (*outlet*) penjualan (*Sales*), bengkel perawatan (*Service*), dan suku cadang (*Sparepart*) di berbagai wilayah Indonesia.

### 2.2 Visi, Misi, dan Nilai Budaya Perusahaan (Catur Dharma)
Dalam menjalankan operasional dan pengelolaan SDM, PT Astra International Tbk — DSO berpedoman pada filosofi **Catur Dharma**:
1. Menjadi milik yang bermanfaat bagi bangsa dan negara.
2. Memberikan pelayanan terbaik kepada pelanggan.
3. Menghargai individu dan membina kerja sama.
4. Senantiasa berusaha mencapai yang terbaik.

### 2.3 Proses Bisnis Administrasi Penerimaan Karyawan Baru (PKB)
Alur administrasi PKB di cabang DSO meliputi:
1. Tim HRD mengundang kandidat yang lolos seleksi melalui WhatsApp untuk mengisi formulir PKB dan menyiapkan berkas scan PDF serta berkas fisik asli.
2. Kandidat melengkapi biodata, susunan keluarga, riwayat pendidikan & pekerjaan, nomor rekening penggajian (Bank Saqu), data faskes BPJS, dan mengunggah dokumen persyaratan.
3. HRD memeriksa kelengkapan data & berkas; jika ada kekurangan (misalnya NPWP belum jadi atau salah ketik), HRD menerbitkan tautan revisi ke kandidat.
4. HRD melengkapi data internal perusahaan (Nama Perusahaan, Kode PT, NPK, Status Pegawai, Unit Kerja, TMT Kerja, Gaji Pokok & Terbilang).
5. HRD mengunduh seluruh paket berkas `.ZIP` untuk dicetak dan diverifikasi bersama berkas fisik asli kandidat (termasuk pas foto 3×4 latar merah 1 lembar dan materai 10.000 2 lembar).

---

## BAB III — LANDASAN TEORI

### 3.1 Sistem Informasi Rekrutmen Digital (*E-Recruitment*)
*E-Recruitment* adalah pemanfaatan teknologi informasi berbasis web untuk mengelola tahapan penerimaan karyawan secara elektronik guna meningkatkan kecepatan proses, ketepatan pencatatan data, serta keterlacakan dokumen administrasi.

### 3.2 Arsitektur *Serverless* & *Security Proxy*
Arsitektur *Serverless* (seperti **Vercel Serverless Functions**) memungkinkan eksekusi logika backend sesuai permintaan tanpa mengelola server fisik secara permanen. Pola **Security Proxy** (`/api/proxy.js`) berperan sebagai gerbang perantara yang menyimpan kredensial rahasia (*Environment Variables*) di sisi server agar tidak pernah terekspos ke kode JavaScript di browser pengguna.

### 3.3 *Progressive Web Application* (PWA)
PWA adalah aplikasi web modern yang memanfaatkan `Web App Manifest` dan `Service Worker` sehingga dapat diinstal langsung ke layar utama (*Home Screen*) smartphone atau desktop layaknya aplikasi native, dengan tetap menjaga keamanan data sensitif melalui strategi *Network-Only* untuk endpoint API.

### 3.4 Google Workspace Platform (Apps Script, Spreadsheet, Drive)
- **Google Apps Script (GAS):** Platform skrip berbasis JavaScript yang berjalan di infrastruktur Google Cloud untuk mengotomasi Google Sheets dan Google Drive, termasuk merender sheet templat menjadi dokumen PDF berukuran A4.
- **Google Spreadsheet & Google Drive:** Digunakan sebagai penyimpanan data tabular (`DB_KANDIDAT`, `REVISION_TOKENS`), mesin templat formulir perusahaan, dan repositori arsip berkas terstruktur.

### 3.5 Keamanan Aplikasi Web
- **HMAC-SHA256 & Constant-Time Comparison:** Menjamin integritas token sesi autentikasi dan mencegah serangan *timing attack*.
- **Rate Limiting:** Membatasi jumlah percobaan login gagal per alamat IP dalam rentang waktu tertentu guna mencegah serangan *brute-force*.
- **Magic Bytes Validation:** Memeriksa tanda tangan biner awal file (`%PDF-`, `FFD8FF`, `89504E47`) untuk mencegah pengunggahan file berbahaya yang hanya mengganti ekstensi.
- **Anti-XSS & Anti-Formula Injection:** Melakukan *escaping* karakter HTML saat merender DOM dan menambahkan prefiks petik tunggal pada karakter awalan rumus (`=`, `+`, `-`, `@`) sebelum menulis ke Spreadsheet.

---

## BAB IV — PERANCANGAN, IMPLEMENTASI, DAN PENGUJIAN SISTEM

### 4.1 Analisis Sistem Berjalan dan Kebutuhan Sistem Baru
| Aspek | Sistem Manual Sebelumnya | Sistem E-PKB DSO (Baru) |
| :--- | :--- | :--- |
| **Pengisian Formulir** | Tulis tangan / isi 7–8 file terpisah berulang kali | Isi 1 kali via web 7 langkah (*mobile-first*) |
| **Penamaan Berkas** | Tidak seragam, dikirim via chat WA | Otomatis `NAMA_POSISI_JENISDOKUMEN.ext` di Drive |
| **Pembuatan PDF PKB** | Ketik ulang manual di Excel oleh HRD | Otomatis terpetakan ke 9 PDF A4 siap cetak |
| **Proses Revisi** | Minta kirim ulang via WA, rawan tertimpa | Link revisi 24 jam (1× pakai); berkas lama tetap aman |
| **Keamanan Data PII** | Tersebar di galeri HP / chat WA | Proxy terenkripsi, PIN + HMAC, privasi tersamar |

### 4.2 Perancangan Arsitektur dan Alur Data
Sistem terdiri atas 3 lapisan utama:
1. **Frontend:** Portal Kandidat (`index.html`, `src/candidate/*`) dan Portal Admin HRD (`hrd-portal.html`, `src/hrd/*`, `sw-hrd.js`).
2. **Middleware / Security Proxy:** Vercel Serverless Function (`api/proxy.js`) dengan pemisahan ketat `PUBLIC_ACTIONS` dan `PROTECTED_ACTIONS`, verifikasi token HMAC-SHA256, dan *rate limiting* login.
3. **Backend & Storage:** Google Apps Script (`Code.gs`, tersimpan lokal/private di Google dan dikecualikan di `.gitignore`), Google Spreadsheet (9 templat + `DB_KANDIDAT` + `REVISION_TOKENS`), serta Google Drive (`E-PKB_Lampiran_Kandidat`).

```mermaid
flowchart TD
    A["HRD Kirim Undangan WA\n(Tautan Form + Pengingat Berkas)"] --> B["Kandidat Isi Form 7 Langkah\n(Mobile / Desktop)"]
    B --> C["Validasi Form & Upload Chunked\n(PDF/JPG/PNG <= 5MB)"]
    C --> D["Simpan DB_KANDIDAT &\nArsip Google Drive Terstruktur"]
    D --> E{"Verifikasi Berkas\ndi Portal Admin HRD"}
    E -- "Ada Kekurangan / NPWP Menyusul" --> F["Terbitkan Link Revisi 24 Jam"]
    F --> B
    E -- "Lengkap" --> G["HRD Isi Data Internal\n(NPK, PT, Unit Kerja, Gaji + Terbilang)"]
    G --> H["Unduh Paket .ZIP Streaming\n(9 PDF Otomatis + Lampiran Asli)"]
```

### 4.3 Perancangan Basis Data
- **`DB_KANDIDAT` (13 Kolom):** `ID`, `Timestamp_Display`, `ISO_Timestamp`, `Updated_At`, `Status`, `NIK`, `Nama`, `Posisi`, `No_HP`, `Rekening_Saqu`, `Drive_Files_JSON`, `JSON_Payload`, dan `HRD_JSON`.
- **`REVISION_TOKENS` (6 Kolom):** `Token` (32 karakter SHA-256), `Candidate_ID`, `NIK`, `Created_At`, `Expires_At` (+24 jam), dan `Used` (boolean).
- **Google Drive:** Dikelompokkan otomatis per bulan `YYYY-MM/NAMA_POSISI_4DIGITNIK/` dengan penamaan berkas seragam, serta folder sementara `_TEMP_UPLOADS` yang dibersihkan otomatis setiap melewati 2 jam.

### 4.4 Implementasi Antarmuka dan Fitur Utama
1. **Portal Kandidat (`/`):**
   - Wizard 7 langkah (Persiapan, Identitas & Posisi, Keluarga & Ahli Waris, Pendidikan & Bahasa, Pekerjaan & Minat, Aktivitas Sosial & Gambaran Diri, serta Rekening Bank Saqu, BPJS & Unggah Berkas).
   - Kontrol *dropdown*, *date picker*, dan dialog konfirmasi/peringatan corporate buatan sendiri (`custom-controls.js` & `app-dialog.js` berbasis native `<dialog>`) sehingga tidak ada pop-up bawaan sistem yang berbeda-beda di Android, iOS, maupun PC.
   - Input dinamis tak terbatas untuk Kursus/Sertifikasi & Bahasa Asing, input bebas untuk Posisi `Lainnya`, input multi-hobi, panduan Faskes Mobile JKN, opsi simpan draft lokal 24 jam, serta penandatanganan formulir secara langsung (**tanda tangan basah**) di kantor HRD.
2. **Portal Admin HRD (`/hrd-portal` — PWA):**
   - Header 1 baris ringkas tanpa *overflow* di layar `320px–1920px`.
   - 4 Kartu KPI interaktif sekaligus filter status (**Total Pelamar**, **Baru Masuk**, **Perlu Revisi**, **Siap & Diunduh**).
   - *Enterprise Data Table* (Desktop) dengan *sticky header*, *sticky candidate column*, *sticky action column*, sorting, pagination, column visibility, dan toggle penyamaran NIK/Rekening; serta *Compact Expandable Cards* & pop-up filter tanggal (*bottom sheet*) di Mobile.
   - **Side Drawer 4 Tab:** Ringkasan, Verifikasi Berkas (tautan langsung Drive), Form Data Internal HRD (dengan generator **Terbilang Gaji Pokok** otomatis), dan Riwayat Aktivitas.
   - **Pengirim Undangan WhatsApp Massal** & **Streaming ZIP Exporter** (satuan & massal) dengan indikator kelengkapan otomatis.

### 4.5 Implementasi Otomatisasi 9 Dokumen PDF PKB
Seluruh data kandidat dan HRD dipetakan secara presisi ke templat Excel perusahaan dengan penyeragaman tipografi (Huruf Cetak KAPITAL), margin A4 proporsional, dan penyediaan **ruang kosong lega (~70–84 px) khusus tanda tangan basah (TTD langsung)** pada setiap blok tanda tangan:
1. `01_List_Kelengkapan.pdf` — Daftar ceklis berkas fisik & digital.
2. `02_FLK.pdf` — 3 halaman; seluruh ceklis (`✓`) tepat di dalam kotak border solid, pendidikan SMA/Diploma/S1 terpisah, hobi & alasan kerja di dalam kotak, tanpa artefak teks `201..`.
3. `03_No_Rekening.pdf` — Pernyataan rekening penggajian Bank Saqu, margin & blok TTD rapi.
4. `04_Surat_Setor_Uang.pdf` — Khusus posisi Sales/Kasir/Cashier; layout A4 simetris (`A:C`), font seragam Times New Roman `12pt`.
5. `05_DPA.pdf` — 1 halaman utuh; kotak tanggal 2-kolom presisi (`DD/MM/YYYY`), Kode PT 3 kotak, Gaji + Terbilang dari HRD, serta tabel Keluarga/Ahli Waris otomatis dari anggota KK tanpa diri kandidat.
6. `06_PDK.pdf` — 1 halaman utuh; bebas kotak catatan pensiun, NPK dari HRD, tabel Ahli Waris otomatis (anggota KK tanpa diri sendiri, atau fallback Wali jika tinggal sendiri di KK).
7. `07_BPJS_Ketenagakerjaan.pdf` — 1 halaman utuh; Nama Perusahaan/NPK/Unit Kerja dari HRD, kolom Gelar, simbol lingkaran (`○`) utuh, pemisah spasi telepon rumah terjaga, dan kotak email adaptif hingga 45 karakter.
8. `08a_BPJS_Kesehatan_Hal_1.pdf` — 1 halaman utuh; No. KK & NIK terpisah, kotak No. HP adaptif 12–13 digit, serta kolom instansi/status pegawai/TMT/gaji khusus dari HRD.
9. `08b_BPJS_Kesehatan_Hal_2.pdf` — 1 halaman utuh; Faskes Tk. I & Gigi, pemetaan presisi Tempat & `DD-MM-YYYY` pasangan & anak 1–3 tanpa menabrak pemisah `-`, serta blok ruang TTD basah simetris.

### 4.6 Pengujian Sistem (*Black-Box Testing*)

| No | Skenario Pengujian | Input / Aksi | Hasil yang Diharapkan | Status |
| :---: | :--- | :--- | :--- | :---: |
| 1 | Validasi NIK & No. KK | Memasukkan < 16 digit atau huruf | Form menolak lanjut & menampilkan pesan validasi | **Berhasil** |
| 2 | Posisi Kustom (`Lainnya`) | Memilih `Lainnya` lalu mengetik `Cashier` | Posisi tersimpan `Cashier` & `04_Surat_Setor_Uang.pdf` ikut ter-generate | **Berhasil** |
| 3 | Upload File Tidak Valid | Mengunggah file `.exe` yang diubah jadi `.pdf` | Ditolak oleh validasi *magic bytes* di browser & server | **Berhasil** |
| 4 | Submit Tanpa NPWP | Mengosongkan nomor & file NPWP | Kandidat tetap bisa submit dan dapat dilengkapi nanti via revisi | **Berhasil** |
| 5 | Login HRD & Rate Limit | Memasukkan PIN salah 5× berturut-turut | Percobaan ke-6 diblokir HTTP `429` selama 15 menit | **Berhasil** |
| 6 | Mode Revisi 24 Jam | Buka `?revisi=<token>`, ubah 1 data tanpa upload ulang | Berkas lama tampil `✓ Tersimpan` & tidak hilang saat submit ulang | **Berhasil** |
| 7 | Pengisian Data HRD | Input Gaji `4.500.000`, NPK, Nama PT, Status Pegawai | Terbilang otomatis `EMPAT JUTA LIMA RATUS RIBU RUPIAH`, status `Siap Cetak` | **Berhasil** |
| 8 | Unduh Paket `.ZIP` | Klik `⬇ .ZIP` pada kandidat lengkap | Unduh `NAMA_POSISI.zip` berisi seluruh PDF A4 rapi + lampiran asli | **Berhasil** |
| 9 | Uji Responsivitas | Uji di lebar `360px`, `390px`, `768px`, `1280px`, `1920px` | Tidak ada *horizontal overflow*, tombol nyaman dipakai satu tangan | **Berhasil** |

### 4.7 Audit dan Penguatan Keamanan (*Security Hardening*)
Selama fase akhir pengembangan, dilakukan audit keamanan menyeluruh dan seluruh temuan telah dituntaskan:
1. **Proteksi Arbitrary Drive File Read:** Pembatasan unduh file hanya untuk `fileId` yang terverifikasi terdaftar di `DB_KANDIDAT`.
2. **Fail-Closed `API_SECRET_KEY`:** Backend otomatis menolak seluruh permintaan bila kunci rahasia belum tersimpan di Apps Script **Script Properties** (minimal 6 karakter secara teknis, disarankan 32 karakter acak penuh).
3. **Anti Brute-Force Login:** Penambahan rate-limit (5×/15 menit/IP) dan jeda 350 ms pada gagal login Admin HRD.
4. **Anti Storage Exhaustion:** Pembatasan ukuran & jumlah chunk upload serta pembersihan otomatis `_TEMP_UPLOADS` > 2 jam.
5. **Token Revisi Kriptografis:** Penggantian `Math.random()` dengan UUIDv4 + SHA-256.
6. **Sanitasi Formula Injection & Security Headers:** Sanitasi awalan rumus pada Spreadsheet serta pemasangan `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, `X-Content-Type-Options: nosniff`, dan `HSTS` di `vercel.json`.

---

## BAB V — PENUTUP

### 5.1 Kesimpulan
1. Aplikasi **E-PKB Digital Recruitment Portal (E-PKB DSO)** berhasil dirancang, dibangun, dan di-deploy ke lingkungan produksi untuk mendigitalisasi seluruh alur administrasi Penerimaan Karyawan Baru pada PT Astra International Tbk — Daihatsu Sales Operation (DSO).
2. Kandidat cukup mengisi formulir satu kali melalui smartphone maupun komputer, lalu sistem secara otomatis menghasilkan 9 dokumen PDF resmi siap cetak dengan tata letak rapi serta menyimpan lampiran terstandar (`NAMA_POSISI_JENISDOKUMEN`) di Google Drive.
3. Portal Admin HRD berbasis web & PWA memudahkan verifikasi berkas, pengisian kolom internal HRD, penerbitan link revisi 24 jam tanpa menghapus berkas lama, pengiriman undangan WhatsApp massal, serta pengunduhan paket `.ZIP` satuan maupun massal secara cepat dan bebas timeout.
4. Seluruh celah keamanan kritis hingga sedang yang ditemukan dalam audit sistem telah diperbaiki sehingga data pribadi pelamar di Google Spreadsheet dan Google Drive terlindungi secara berlapis.

### 5.2 Saran
1. Mengganti kata sandi percobaan (`ADMIN_PIN`) dengan kata sandi produksi minimal 12 karakter kombinasi huruf, angka/NPK, dan simbol (**tidak menggunakan NPK polos saja** karena halaman login dapat diakses dari internet publik), serta melakukan rotasi berkala terhadap `ADMIN_PIN` dan `API_SECRET_KEY` setiap 3–6 bulan sesuai kebijakan keamanan TI perusahaan.
2. Membuat jadwal arsip/pencadangan (*backup*) berkala terhadap Google Spreadsheet `DB_KANDIDAT` dan folder `E-PKB_Lampiran_Kandidat` per kuartal atau per tahun.
3. Untuk pengembangan jangka panjang skala multi-cabang nasional, sistem dapat diperluas dengan autentikasi *Single Sign-On* (SSO) korporat Astra serta dukungan multi-role admin (HRD Cabang vs. HRD Pusat).

---

## DAFTAR PUSTAKA

1. Google Developers. (2025). *Google Apps Script Documentation — SpreadsheetApp & DriveApp Reference*. Diakses dari `https://developers.google.com/apps-script`
2. Mozilla Developer Network (MDN). (2025). *Progressive Web Apps (PWA) & Web Security Guidelines*. Diakses dari `https://developer.mozilla.org`
3. OWASP Foundation. (2025). *OWASP Top Ten Web Application Security Risks & API Security Top 10*. Diakses dari `https://owasp.org`
4. Vercel Documentation. (2025). *Serverless Functions & Security Headers Configuration*. Diakses dari `https://vercel.com/docs`
5. PT Astra International Tbk — Daihatsu Sales Operation. (2025). *Standar Kelengkapan Administrasi Penerimaan Karyawan Baru (PKB DSO)*. Dokumen Internal Perusahaan.

---

## LAMPIRAN

- **Lampiran 1:** Tangkapan Layar Portal Kandidat E-PKB DSO (Tampilan Mobile & Desktop Langkah 1–7).
- **Lampiran 2:** Tangkapan Layar Portal Admin HRD Enterprise (Login, Dashboard KPI, Tabel & Side Drawer 4 Tab, Modal Kirim WA, dan Modal Link Revisi).
- **Lampiran 3:** Contoh Hasil Output 9 Dokumen PDF Otomatis (`01_List_Kelengkapan.pdf` s.d. `08b_BPJS_Kesehatan_Hal_2.pdf`).
- **Lampiran 4:** Daftar *Environment Variables* Produksi (tanpa mencantumkan nilai rahasia) & Struktur Folder Google Drive Arsip Kandidat.
