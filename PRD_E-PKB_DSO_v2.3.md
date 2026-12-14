# Product Requirements Document (PRD) v2.3
# E-PKB Digital Recruitment Portal — PT Astra International Tbk (Daihatsu Sales Operation / DSO)

| Atribut Dokumen | Keterangan |
| :--- | :--- |
| **Nama Produk** | E-PKB Digital Recruitment Portal (Penerimaan Karyawan Baru Digital) |
| **Instansi** | PT Astra International Tbk — Daihatsu Sales Operation (DSO) |
| **Versi Dokumen** | v2.3 (Production Final — Post-Security Audit & PDF Layout Polish) |
| **Platform** | Web Responsive (Mobile-First Android/iOS & Desktop) + PWA Khusus Admin HRD |
| **URL Produksi** | `https://dso-recruitment-portal.vercel.app` (Kandidat) & `/hrd-portal` (Admin HRD) |
| **Status** | Production Ready |

---

## 1. Latar Belakang & Tujuan Produk

### 1.1 Masalah yang Diselesaikan
Proses administrasi Penerimaan Karyawan Baru (PKB) di lingkungan cabang Daihatsu Sales Operation (DSO) sebelumnya dilakukan secara manual menggunakan formulir kertas dan file Excel terpisah (FLK, Surat Pernyataan Rekening, Surat Setor Uang, DPA, PDK, BPJS Ketenagakerjaan, serta BPJS Kesehatan Halaman 1 & 2). Pendekatan manual ini menimbulkan beberapa kendala utama:
- Kandidat harus mengisi ulang data yang sama (Nama, NIK, Alamat, Susunan Keluarga, Rekening) hingga **7–8 kali** pada formulir berbeda.
- Risiko kesalahan penulisan (*typo*), tulisan tangan sulit dibaca, dan data tidak sinkron antar-formulir.
- Tim HRD harus mengecek kelengkapan berkas fisik satu per satu, menamai ulang file secara manual, serta mengetik ulang data ke templat Excel sebelum dicetak.
- Pengumpulan berkas melalui chat WhatsApp membuat file tercecer, terkompresi, dan rawan hilang.

### 1.2 Tujuan Utama Produk
1. **Single-Entry, Multi-Document Output:** Kandidat mengisi data diri cukup **satu kali** melalui formulir web 7 langkah yang ramah ponsel (*mobile-first*), lalu sistem otomatis memetakan seluruh data ke **9 formulir PDF resmi** sesuai templat Excel perusahaan (`Kelengkapan PKB DSO`).
2. **Standarisasi & Otomatisasi Arsip:** Setiap berkas PDF/foto kandidat divalidasi format & ukurannya, lalu dinamai ulang secara otomatis menjadi format seragam `NAMA_POSISI_JENISDOKUMEN.ext` di Google Drive.
3. **Efisiensi Kerja Tim HRD:** Menyediakan Portal Admin HRD berbasis enterprise dengan monitoring real-time, verifikasi berkas, pengisian kolom internal HRD, penerbitan link revisi 24 jam, pengiriman undangan WhatsApp massal, serta unduh paket `.ZIP` per kandidat maupun massal (*bulk*).
4. **Keamanan Data Pribadi (PII):** Melindungi data sensitif pelamar (NIK, No. KK, NPWP, No. Rekening, KTP, KK) melalui arsitektur Serverless Security Proxy, autentikasi HMAC-SHA256, rate limiting, validasi kepemilikan file Drive, dan penyamaran data (*privacy masking*) di antarmuka admin.

---

## 2. Pengguna & Hak Akses (*User Roles*)

| Peran | Akses Halaman | Hak & Kemampuan |
| :--- | :--- | :--- |
| **Kandidat / Pelamar** | `/` (`index.html`) | Mengisi formulir 7 langkah, menyimpan draft lokal (opsional 24 jam), mengunggah berkas persyaratan, dan membuka link revisi satu kali pakai (`/?revisi=<token>`). Penandatanganan formulir dilakukan secara langsung (**tanda tangan basah**) saat verifikasi di kantor HRD. Tidak dapat melihat data kandidat lain. |
| **Admin HRD** | `/hrd-portal` (`hrd-portal.html`) | Login menggunakan PIN Admin HRD (sesi 8 jam), melihat seluruh daftar pelamar, menyaring/mencari/mengurutkan data, memeriksa berkas Drive, mengisi kolom internal HRD, menerbitkan link revisi 24 jam, mengirim undangan WhatsApp, dan mengunduh paket `.ZIP` (satuan & massal). |

---

## 3. Arsitektur Menu & Fitur — Portal Kandidat (`/`)

Portal Kandidat dirancang *mobile-first* (optimal di layar Android & iOS `320px–480px` serta Desktop hingga `1920px`) dengan identitas visual resmi **Astra International** dan **Daihatsu Sales Operation (DSO)**.

### 3.1 Komponen Navigasi & Utilitas Global
- **Header Corporate:** Menampilkan logo resmi Astra International, logo Daihatsu Sales Operation (DSO), identitas E-PKB DSO, tombol **Bantuan** (modal panduan cepat), dan indikator **Portal Kandidat**.
- **Stepper 7 Langkah:**
  - Desktop: Sidebar kiri berisi 7 langkah + progress bar persentase (`14%`–`100%`) dan panel kanan **Panduan Pengisian** kontekstual yang berubah sesuai langkah aktif.
  - Mobile: Stepper horizontal ringkas + bilah navigasi bawah (*Bottom Navigation*: Beranda, Formulir, Bantuan).
  - Langkah yang sudah dilewati dapat diklik untuk kembali cepat (*jump-back*).
- **Kontrol & Dialog Custom Seragam (Cross-OS):** Seluruh komponen *dropdown* (`<select>`), kalender (`<input type="date">`), serta seluruh pop-up konfirmasi/peringatan/salin tautan (`alert`, `confirm`, `prompt`) digantikan oleh komponen custom buatan sendiri (`src/shared/custom-controls.js` & `src/shared/app-dialog.js` berbasis native `<dialog>`) agar tampilan dan perilaku seragam di Android, iOS, Windows, dan macOS.
- **Draft Otomatis (Opt-in 24 Jam):** Disimpan di `localStorage` perangkat hanya jika kandidat mencentang izin penyimpanan draft (tidak menyimpan file PDF demi privasi), dilengkapi tombol **Hapus Draft**.

### 3.2 Rincian 7 Langkah Formulir Kandidat

#### Langkah 1 — Persiapan Pengisian
- Estimasi waktu pengisian (± 10–15 menit) & info penyimpanan draft.
- Daftar ceklis persiapan **Scan PDF Siap Unggah** (format nama `NAMA_POSISI`, maks. 5 MB/berkas).
- Kotak **Pengingat Berkas Fisik & Asli** yang wajib dibawa saat verifikasi HRD (CV, Ijazah + Nilai, FC KTP, FC Akte Nikah jika menikah, FC KK, FC NPWP, Foto Latar Merah 3×4 1 lembar, Materai 10.000 2 lembar, SKCK Aktif).
- Checkbox persetujuan draft otomatis (opsional) dan checkbox kesiapan + persetujuan penggunaan data rekrutmen (wajib).

#### Langkah 2 — Identitas Diri & Posisi
| Field | Tipe & Aturan | Keterangan & Pemetaan |
| :--- | :--- | :--- |
| Posisi yang Dilamar | Select (`Sales`, `Admin`, `Mekanik`, `Lainnya`) + input bebas kondisional | Jika memilih `Lainnya`, muncul kolom ketik posisi bebas (mis. Kasir, Partman, Accounting). |
| Jenis Kelamin | Radio (`Laki-laki` / `Perempuan`) | Wajib; dipetakan ke seluruh formulir termasuk kode `1`/`2` BPJS Kesehatan. |
| Nama Lengkap & Panggilan | Text (auto-UPPERCASE) | Nama cetak sesuai KTP/Ijazah + Nama Panggilan. |
| Gelar | Text (opsional, maks. 16 karakter) | Contoh: `S.E.`, `A.Md.`, `S.Kom` → dipetakan ke kotak Gelar `07_BPJS_Ketenagakerjaan.pdf`. |
| Agama | Select | Islam, Kristen, Katolik, Hindu, Buddha, Konghucu, Lainnya. |
| NIK & No. KK | Numeric tepat 16 digit + indikator centang hijau real-time | Dipisah tegas: NIK ke seluruh form, No. KK ke baris 1 `08a_BPJS_Kesehatan_Hal_1.pdf`. |
| NPWP | Numeric opsional (15–20 digit) | Boleh dikosongkan jika belum jadi; dapat dilengkapi kemudian via link revisi HRD. |
| Tempat & Tanggal Lahir | Text + Custom Date Picker | Format tampil seragam `DD-MM-YYYY`, otomatis dipecah per kotak untuk DPA & BPJS. |
| No. HP / WhatsApp | Tel (maks. 13 digit, format `08...`, bukan `+62`) | Dinormalisasi otomatis ke `08...` di backend agar muat rapi di kotak BPJS. |
| Email Aktif & Telp Rumah | Email (wajib) & Tel (opsional, maks. 12 digit) | Telp rumah tidak pernah diduplikasi dari No. HP jika kosong. |
| Alamat KTP Lengkap | Textarea + RT (3), RW (3), Kelurahan, Kecamatan, Kota/Kab, Kode Pos (5) | Terpecah rapi untuk kolom jalan, RT/RW, kota, dan kode pos di FLK, DPA, PDK, BPJS. |
| Status Rumah & Kendaraan | Select | Rumah Pribadi/Orang Tua/Kontrak/Sewa/Kost/Lain-lain; Motor/Mobil/Kendaraan Umum. |

#### Langkah 3 — Lingkungan Keluarga & Ahli Waris
- **Status Pernikahan** (`Single`, `Tunangan`, `Menikah`, `Bercerai`), Tanggal Pernikahan/Cerai (kondisional), **Status Keluarga DPA** (`Tidak kawin` s/d `Kawin - > 3 anak`), dan **Golongan Darah** (`A`, `B`, `AB`, `O`, `Tidak tahu`).
- **Keluarga Inti (Pasangan + Anak 1–4):** Wajib jika status `Menikah`. Setiap entri memuat Nama, NIK (untuk BPJS Kes Hal. 2), Jenis Kelamin (`L`/`P`), Tempat Lahir, Tanggal Lahir, Pendidikan, dan Pekerjaan.
- **Orang Tua & Saudara Kandung (Ayah, Ibu Kandung, Anak 1–7):** Ayah & Ibu Kandung wajib diisi; Nama Ibu Kandung otomatis tersinkronisasi ke `07_BPJS_Ketenagakerjaan.pdf`.
- **Penunjukan Ahli Waris / Wali:** Nama, Hubungan, Jenis Kelamin (`L`/`P`), Tanggal Lahir, Pekerjaan, Alamat.
  - *Aturan Bisnis Otomatis:* Pada `05_DPA.pdf` dan `06_PDK.pdf` (Bagian Ahli Waris), jika kandidat memiliki anggota keluarga lain di KK, sistem otomatis mengisi anggota keluarga KK **tanpa diri kandidat sendiri**; jika kandidat tinggal sendiri di KK, otomatis memakai data **Ahli Waris / Wali**.

#### Langkah 4 — Pendidikan & Bahasa
- **Pendidikan Formal (SMA/SMK, Diploma, S1):**
  - SMA/SMK: Nama Sekolah, Jurusan, Tempat/Kota, Tahun Masuk–Lulus, Status Kelulusan (`Lulus`/`Tidak Lulus`), Nilai/Rata-rata (tanpa Fakultas & Prodi).
  - Diploma (D1–D4) & Sarjana (S1): dilengkapi kolom Fakultas, Jurusan, Program Studi, Tempat/Kota, Tahun, Status Kelulusan, dan IPK.
- **Pendidikan Non-Formal / Kursus (Dinamis 1 hingga 10+ entri):** Tombol **+ Tambah Kursus** & **Hapus**; baris 1 wajib diisi atau diketik `-` jika tidak ada agar kandidat tidak terlewat.
- **Kemampuan Bahasa Asing (Dinamis 1 hingga 10+ entri):** Bahasa, Lisan (`Kurang`/`Cukup`/`Baik`), Tulisan (`Kurang`/`Cukup`/`Baik`); mendukung tombol **+ Tambah Bahasa** atau ketik `-` jika tidak ada.

#### Langkah 5 — Riwayat Pekerjaan & Minat
- **Pengalaman Kerja (hingga 5 perusahaan):** Perusahaan, Jabatan, Tanggal Mulai–Akhir, Gaji Terakhir, Alasan Pindah. Jika *fresh graduate*, ketik `-` pada baris 1.
- **Perusahaan Paling Disenangi & Alasannya:** Dipetakan ke FLK bagian D.2 & D.3.
- **3 Prioritas Bidang Pekerjaan:** Validasi unik (ketiga prioritas tidak boleh sama) → dipetakan sebagai angka `1`, `2`, `3` pada tabel Minat Pekerjaan FLK.
- **Ekspektasi Gaji:** Angka penuh, otomatis diformat dengan pemisah ribuan (mis. `5.000.000`).

#### Langkah 6 — Aktivitas Sosial & Gambaran Diri
- **Hobi / Kegemaran:** Kotak teks luas (*textarea*) mendukung banyak hobi sekaligus (dipisahkan koma).
- **Pengisi Waktu Luang**, **Organisasi** (hingga 2 entri), **Kenalan di Astra/DSO** (hingga 2 entri), **Riwayat Psikotes** (hingga 2 entri) — ketik `-` jika tidak ada.
- **Gambaran Diri:** 3 *Strong Points* (kelebihan), 3 *Weak Points* (kekurangan), dan Esai Gambaran Diri.

#### Langkah 7 — Rekening Bank Saqu, BPJS & Unggah Berkas
- **Rekening Penggajian Bank Saqu:** No. Rekening, Cabang/Alamat Bank, Nama Pemegang Rekening.
- **Data BPJS:** No. Kartu BPJS Kesehatan (opsional), **Nama Faskes Tingkat 1 / Puskesmas Terdekat** (dengan panduan cek di aplikasi Mobile JKN), Kode Faskes (opsional), Faskes Dokter Gigi + Kode (opsional), serta Riwayat BPJS Ketenagakerjaan (`Belum`/`Sudah` + input `Nomor KPJ` kondisional).
- **Unggah Berkas Terpisah (Maks. 5 MB/file, PDF/JPG/PNG):**
  - **Wajib (7 berkas + 1 kondisional):** CV, Ijazah + Nilai, Fotocopy KTP, Fotocopy Akte Nikah (*wajib jika Menikah*), Fotocopy KK, Foto Latar Merah 3×4, SKCK Aktif, SS Pembukaan Rekening Bank Saqu.
  - **Opsional (3 berkas):** Fotocopy NPWP (*boleh kosong dulu jika belum jadi, dilengkapi via link revisi*), Kartu BPJS Kesehatan, Kartu BPJS Ketenagakerjaan.
  - Validasi *magic bytes* di sisi browser & server; unggah bertahap (*chunked upload*) dengan indikator progres persentase real-time.
- **Mode Revisi Cerdas:** Berkas yang sudah pernah diunggah sebelumnya ditandai **`✓ Tersimpan`** sehingga kandidat **tidak perlu mengunggah ulang** berkas yang tidak berubah.
- **Pernyataan & Tanda Tangan Basah:** Checkbox Pernyataan Kebenaran Data dan kesiapan melakukan **tanda tangan basah (tanda tangan langsung)** saat verifikasi berkas fisik di kantor HRD Astra DSO (fitur TTD digital sengaja ditiadakan atas kebutuhan legalitas HRD, dan seluruh PDF output menyediakan ruang kosong lega ~`70–84px` khusus TTD basah).

---

## 4. Arsitektur Menu & Fitur — Portal Admin HRD (`/hrd-portal`)

Portal Admin HRD dibangun dengan standar *Enterprise Recruitment Dashboard*, dapat diinstal sebagai aplikasi mandiri (**PWA**) di Desktop maupun Smartphone HRD.

### 4.1 Layar Autentikasi Admin HRD
- Login menggunakan **PIN Admin HRD** yang diverifikasi di Vercel Serverless Proxy (`/api/proxy`).
- Proteksi anti *brute-force*: maksimal 5 kali percobaan gagal per IP dalam 15 menit (HTTP `429`) + jeda 350 ms.
- Token sesi berformat `payload.signature` (HMAC-SHA256, masa berlaku 8 jam) disimpan pada `sessionStorage` (otomatis berakhir saat browser ditutup).

### 4.2 Struktur Menu & Toolbar Dashboard HRD
| Komponen | Fungsi Utama |
| :--- | :--- |
| **Header Sticky (Desktop & Mobile 1-Baris)** | Logo Astra–Daihatsu, badge E-PKB DSO, tombol **Install App (PWA)**, status **Admin HRD**, dan tombol **Keluar**. |
| **Action Bar Utama** | Tombol **Kirim WA** (modal undangan WhatsApp ke 1 atau banyak kandidat sekaligus), **Salin Link Form**, **Refresh Data**, dan **Bulk ZIP** (unduh paket ZIP untuk beberapa kandidat terpilih sekaligus). |
| **4 Kartu KPI Interaktif (Filter Status Terpadu)** | **Total Pelamar**, **Baru Masuk**, **Perlu Revisi**, dan **Siap & Diunduh**. Mengklik kartu langsung menyaring daftar kandidat (menghilangkan duplikasi menu sidebar/pill). |
| **Toolbar Pencarian & Filter** | Pencarian cepat (Nama, 16 digit NIK, Posisi, No. HP), filter rentang tanggal (*inline* di Desktop, *bottom-sheet pop-up* di Mobile), tombol **Reset**, toggle **Samarkan NIK & Rekening** (*Privacy Masking*), dan popover **Visibilitas Kolom** (Desktop). |
| **Enterprise Data Table (Desktop) / Compact Cards (Mobile)** | Desktop: *sticky header*, *sticky candidate column*, *sticky action column*, sorting multi-kolom (`Intl.Collator`), pagination (`10/25/50/100`), dan checkbox *select all*. Mobile: kartu ringkas ramah satu tangan dengan *expandable detail*. |

### 4.3 Aksi Per Kandidat & Side Drawer 4 Tab
Setiap baris/kartu kandidat memiliki 4 tombol aksi utama: **Berkas**, **HRD**, **Revisi**, dan **⬇ .ZIP**, serta **Side Drawer** dengan 4 tab:
1. **Tab Ringkasan (`Overview`):** Progress bar kelengkapan berkas, peringatan field wajib yang belum lengkap (jika ada), identitas ringkas (NIK & Bank Saqu tersamarkan sesuai toggle), tautan cepat chat WhatsApp kandidat, dan ringkasan isian HRD.
2. **Tab Verifikasi Berkas (`Docs`):** Daftar lengkap seluruh 11 slot dokumen (wajib & opsional), ukuran file, status (`✓ Ada` / `✕ Kosong` / `Opsional`), dan tombol **Buka** langsung ke file Google Drive.
3. **Tab Data Internal HRD (`HRD`):** Formulir pengisian kolom khusus perusahaan/HRD:
   - Nama Perusahaan / Instansi (`DPA`, `BPJS TK`, `BPJS Kes`)
   - Kode PT 3 Kotak (`DPA`)
   - Nomor Pegawai / NPK (`DPA`, `PDK`, `BPJS TK`, `BPJS Kes`)
   - Status Pegawai (`1 - Tetap`, `2 - Kontrak`, `3 - Paruh Waktu` untuk `BPJS Kes`)
   - Nama Unit Kerja & Kode Unit Kerja (`BPJS TK`)
   - No. Tes (`FLK`) & No. Form PDK (`PDK`)
   - TMT Kerja / Tanggal Masuk Perusahaan & Tanggal Kepesertaan DPA
   - Gaji Pokok DPA (Rp) & **Ejaan / Terbilang Gaji Pokok** (otomatis terisi dalam Bahasa Indonesia saat nominal diketik, tetap dapat diedit manual).
   - Menyimpan data ini otomatis memperbarui status kandidat menjadi **`Siap Cetak`**.
4. **Tab Riwayat Aktivitas (`Activity`):** Linimasa aktivitas kandidat (pendaftaran diterima, kelengkapan berkas, pembaruan data HRD, dan log aksi sesi admin).

### 4.4 Fitur Penerbitan Link Revisi (24 Jam)
- Admin klik **Revisi** → sistem menerbitkan token kriptografis 32 karakter (masa berlaku 24 jam, sekali pakai) dan mengubah status kandidat menjadi **`Perlu Revisi`**.
- Modal menampilkan tautan revisi siap salin + tombol kirim langsung via WhatsApp beserta templat pesan sopan.

### 4.5 Fitur Unduh Paket `.ZIP` (Streaming Per-Sheet)
- Validasi kelengkapan otomatis: tombol **`.ZIP`** aktif hanya apabila seluruh berkas wajib dan field wajib kandidat telah lengkap.
- Mekanisme *streaming export* per sheet (`prepareTemplateExport` → `exportTemplateSheet` × N sheet → `downloadAttachmentChunk` → `cleanupTemplateExport`) dengan progress bar real-time agar bebas dari batas timeout 60 detik maupun batas payload 4,5 MB Vercel.
- Isi paket `.ZIP` (`NAMA_POSISI.zip`):
  - `01_List_Kelengkapan.pdf`
  - `02_FLK.pdf` (3 halaman, huruf cetak KAPITAL, ceklis di dalam kotak)
  - `03_No_Rekening.pdf`
  - `04_Surat_Setor_Uang.pdf` *(otomatis disertakan untuk posisi Sales/Kasir/Cashier)*
  - `05_DPA.pdf` (1 halaman utuh, kotak tanggal presisi, anggota KK otomatis)
  - `06_PDK.pdf` (1 halaman utuh, bersih dari catatan pensiun, ahli waris otomatis)
  - `07_BPJS_Ketenagakerjaan.pdf` (1 halaman utuh, lingkaran rapi, email panjang auto-kotak)
  - `08a_BPJS_Kesehatan_Hal_1.pdf` (1 halaman utuh, kotak No. HP 12–13 digit adaptif)
  - `08b_BPJS_Kesehatan_Hal_2.pdf` (1 halaman utuh, TTL pasangan & anak 1–3 presisi)
  - Seluruh lampiran PDF/foto asli kandidat yang sudah dinamai otomatis (`NAMA_POSISI_CV.pdf`, `NAMA_POSISI_KTP.pdf`, dst.).

### 4.6 Fitur Kirim Undangan WhatsApp Massal
- Modal **Kirim WA** mendukung input daftar nomor banyak kandidat sekaligus (1 nomor per baris atau format `Nama, Nomor`), otomatis menyusun pesan undangan berisi tautan formulir, daftar **Scan PDF yang harus disiapkan** (`NAMA_POSISI`), dan pengingat **Berkas Fisik + Asli** yang harus dibawa saat verifikasi.

---

## 5. Kebutuhan Non-Fungsional & Keamanan (*Non-Functional Requirements*)

| Aspek | Standar & Implementasi |
| :--- | :--- |
| **Keamanan Autentikasi** | PIN Admin diverifikasi server-side di Vercel Proxy + HMAC-SHA256 Session Token (8 jam) + `timingSafeEqual` + Rate Limit 5× gagal / 15 menit. Disarankan `ADMIN_PIN` ≥ 12 karakter kombinasi (mis. `[KodeRahasia][Simbol][NPK]`, **bukan NPK polos saja**). |
| **Keamanan Backend GAS** | `API_SECRET_KEY` fail-closed di Apps Script **Script Properties** (min. 6 karakter teknis, disarankan 32 karakter acak penuh), perbandingan constant-time, `LockService` anti race-condition saat submit. |
| **Keamanan Google Drive** | Validasi *magic bytes* file, batas 5 MB aktual per berkas & maks. 8 chunk, auto-cleanup `_TEMP_UPLOADS` > 2 jam, dan validasi kepemilikan `fileId` (`isRegisteredCandidateFileId_`) pada download lampiran. |
| **Keamanan Spreadsheet** | Sanitasi Formula Injection (`safeSheetValue_`) pada input teks sebelum ditulis ke sel `DB_KANDIDAT`. |
| **Keamanan Web & Browser** | Header keamanan global di `vercel.json` (`X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, `HSTS`, `Permissions-Policy`), escaping HTML anti-XSS, dan isolasi PWA Service Worker (tidak men-cache `/api/*`). |
| **Responsivitas & Kompatibilitas** | Teruji tanpa *horizontal overflow* pada resolusi `360px`, `390px`, `768px`, `1024px`, `1280px`, `1366px`, `1440px`, dan `1920px`. |
| **Kinerja & Keandalan** | Auto-retry transient error (HTTP 429/5xx) pada proxy & PDF export, batch grid writing (`fillCharGrid`), dan arsitektur tanpa build-step berat (*Zero-Build ES Modules*). |

---

## 6. Kriteria Serah Terima Produksi (*Handover Acceptance Criteria*)

Sebelum sistem resmi digunakan penuh oleh tim HRD cabang DSO pasca-PKL, hal berikut wajib dipastikan telah selesai diserahterimakan:
1. **Penggantian Kredensial Produksi:** `ADMIN_PIN` percobaan diganti menjadi kata sandi produksi oleh HRD (menggunakan kombinasi huruf, angka/NPK, dan simbol minimal 12 karakter — tidak menggunakan NPK polos saja), dan `API_SECRET_KEY` disamakan antara Vercel Environment Variables dan Apps Script **Script Properties**.
2. **Kepemilikan Akun:** Akun Google (pemilik Master Spreadsheet, Apps Script, dan Google Drive `E-PKB_Lampiran_Kandidat`) serta proyek Vercel berada di bawah kendali resmi tim HRD / IT PT Astra International Tbk — DSO.
3. **Dokumentasi Pendamping:** Dokumen **PRD (`PRD_E-PKB_DSO_v2.3.md`)** dan **Blueprint Teknis & SOP Handover (`BLUEPRINT_E-PKB_DSO.md`)** telah diserahkan sebagai rujukan operasional dan pemeliharaan jangka panjang.
