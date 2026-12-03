# PRODUCT REQUIREMENTS DOCUMENT (PRD v2.1 — FINAL)
## Sistem Digitalisasi Formulir Penerimaan Karyawan Baru (E-PKB)
**PT Astra International Tbk — Daihatsu Sales Operation (DSO)**

---

### 1. Ringkasan Proyek (Project Overview)
* **Nama Produk:** E-PKB Digital Recruitment Portal (`e-pkb-dso`)
* **Tujuan Utama:** Menggantikan proses pengisian formulir Penerimaan Karyawan Baru (PKB) yang sebelumnya dicetak satu per satu oleh HRD dan diisi tulis tangan oleh kandidat menjadi **100% digital berbasis web**, rapi, dan terstandarisasi.
* **Prinsip Utama (*"Single Input, Complete Archive & Multi-Sheet PDF Output"*):**
  1. Kandidat mengisi satu rangkaian formulir web 6 langkah dari HP/laptop (tanpa perlu membuat akun) dan mengunggah **1 file PDF gabungan** dokumen fisik pendukung (maksimal 10 MB).
  2. Sistem memvalidasi keunikan NIK, menyimpan data ke Google Spreadsheet (`DB_KANDIDAT`), serta mengarsipkan PDF lampiran ke Google Drive.
  3. Admin HRD mengakses portal terpisah, memverifikasi kelengkapan, melengkapi kolom internal kepegawaian (opsional), dan mengunduh paket **`.ZIP`** (satuan maupun *Bulk Download* antrean berurutan) berisi berkas scan kandidat ditambah cetakan resmi seluruh *sheet* template perusahaan dalam format PDF A4.

---

### 2. Arsitektur Teknologi & Keamanan (Tech Stack & Security)
1. **Frontend:** HTML5, Tailwind CSS, Vanilla JavaScript (*Mobile-First Responsive UI*).
2. **Libraries Frontend:**
   * `HTML5 Canvas (Pointer Events)` — Tanda tangan digital PNG transparan presisi sel.
   * `JSZip` — Penggabungan paket `.ZIP` di sisi browser saat *Single* maupun *Bulk Download*.
3. **Hosting, Isolasi Rute & Security Proxy (Vercel):**
   * **Pemisahan Pintu Akses (*Isolated Routes*):**
     * `index.html` (`https://e-pkb-dso.vercel.app/`) $\rightarrow$ Khusus **Kandidat** (100% bersih tanpa tombol/tautan masuk portal admin).
     * `hrd-portal.html` (`https://e-pkb-dso.vercel.app/hrd-portal`) $\rightarrow$ Khusus **Admin HRD** (terproteksi autentikasi & *Session Token*).
   * **Vercel Serverless Proxy (`/api/proxy.js`):** Menyembunyikan URL Web App Google Apps Script dan *API Secret Key* dari kode sumber browser publik, serta memvalidasi *Session Token* Admin HRD sebelum meneruskan permintaan sensitif.
4. **Backend & PDF Engine:** **Google Apps Script (`Code.gs`)** dengan pemrosesan *chunked upload* PDF (512 KB per potongan) dan mesin pengisi sel otomatis (*Cell & Character-Grid Mapper*).
5. **Database & Penyimpanan Berkas:**
   * **Google Spreadsheet:** Konversi langsung dari master perusahaan (`Kelengkapan PKB DSO.xlsx`) ditambah tab `DB_KANDIDAT` dan `REVISION_TOKENS`.
   * **Google Drive:** Folder terstruktur `E-PKB_Lampiran_Kandidat/[YYYY-MM]/` untuk menyimpan PDF scan dokumen kandidat.

---

### 3. Peran Pengguna & Hak Akses (User Roles & Permissions)

#### A. Peserta Rekrutmen / Kandidat (`/` — Public Access Tanpa Login)
* **Persiapan Dokumen (*Pre-Flight Screen*):** Menampilkan estimasi pengisian (±10–15 menit), persetujuan eksplisit *auto-save* lokal (`localStorage` 24 jam, nonaktif pada perangkat bersama), serta daftar berkas fisik wajib yang harus di-scan menjadi **1 file PDF gabungan (maks. 10 MB)**.
* **Perlindungan Data & Anti-Duplikasi NIK (*Anti-Enumeration*):**
  * Saat tombol **Kirim Formulir** ditekan, backend memeriksa keunikan **NIK (16 digit)** di `DB_KANDIDAT`.
  * Jika NIK sudah pernah terdaftar dan tidak berstatus `Perlu Revisi`, sistem **menolak pengisian ganda tanpa membocorkan data lama sedikit pun**, serta mengarahkan kandidat menghubungi HRD bila memerlukan perbaikan data.
* **Alur Revisi Mandiri Berbasis Token:**
  * Apabila HRD menemukan kesalahan penulisan, kandidat membuka **Link Revisi Unik** (`/?revisi=TOKEN_ACAK_32_KARAKTER`, masa berlaku 24 jam) yang diterbitkan HRD.
  * Sistem memuat data kandidat terkait agar diperbaiki, mengunggah ulang PDF & tanda tangan, lalu menghanguskan token secara otomatis setelah tersimpan.

#### B. Admin HRD (`/hrd-portal` — Protected Access)
* **Autentikasi Terisolasi:** Wajib login menggunakan kredensial/PIN HRD untuk mendapatkan *Session Token* berbatas waktu.
* **Manajemen Status & Filter *Batch*:**
  * Status dokumen berjenjang: `Baru Masuk` $\rightarrow$ `Perlu Revisi` $\rightarrow$ `Siap Cetak` $\rightarrow$ `Sudah Diunduh`.
  * Pencarian cepat (Nama, NIK, Posisi), filter tab status, dan filter rentang tanggal.
* **Penerbitan Link Revisi:** Tombol **"Link Revisi"** pada tiap baris kandidat untuk menyalin tautan revisi sekali pakai dan mengirimkannya ke kandidat via WhatsApp.
* **Panel Input Data Internal HRD (Opsional / Fleksibel):**
  * Admin HRD dapat melengkapi kolom internal (`No. Tes`, `NPK/NRP`, `Kode PT`, `No. Form PDK`, `Tanggal Masuk Perusahaan`, `Tanggal Kepesertaan DPA`, dan `Gaji Pokok DPA`) sebelum mencetak PDF, atau membiarkannya kosong sesuai kebijakan cabang.
* **Unduhan `.ZIP` Satuan & Antrean *Bulk Download*:**
  * **Download `.ZIP` Satuan:** Mengunduh `PKB_DSO_[Nama_Kandidat].zip` berisi file PDF lampiran kandidat + seluruh PDF cetakan *sheet* template perusahaan.
  * **Bulk Download (*Sequential Queue*):** Memproses seluruh kandidat terpilih satu per satu secara berurutan dengan *Progress Bar* di browser untuk menghindari batas *timeout* 6 menit Google Apps Script, lalu menggabungkannya menggunakan `JSZip`.

---

### 4. Alur Pengguna End-to-End (User Flow)

```text
[ PINTU 1: HALAMAN PUBLIK KANDIDAT (/) — Tanpa Tombol Login HRD ]
   ├─► Layar Persiapan (Checklist 8 berkas fisik wajib scan 1 PDF maks. 10 MB)
   ├─► Pengisian Wizard 6 Step (Card UI Mobile-First + Auto-save opsional 24 jam)
   ├─► Validasi PDF (%PDF- header & <= 10 MB) + Canvas Tanda Tangan Digital
   ├─► Chunked Upload PDF (512 KB/chunk) via /api/proxy ──► Simpan ke Google Drive
   ├─► Validasi NIK Unik ──► Jika Ganda: Tolak (Anti-Enumeration)
   └─► Simpan Data ke DB_KANDIDAT (Status: Baru Masuk) ──► Layar Konfirmasi Sukses

[ PINTU 2: PORTAL INTERNAL ADMIN HRD (/hrd-portal) — Rute Terpisah ]
   ├─► Login Admin HRD ──► Terbitkan Session Token via /api/proxy
   ├─► Monitoring Tabel Pelamar (Tab Status, Search Nama/NIK/Posisi, Filter Tanggal)
   ├─► Cabang Alur A (Data Salah): Klik "Link Revisi" ──► Kirim URL Token 24 Jam ke Kandidat
   ├─► Cabang Alur B (Data Valid): (Opsional) Isi NPK, No. Tes, Gaji DPA, Tgl Masuk
   └─► Download .ZIP (Satuan / Sequential Bulk Queue) ──► Status: Sudah Diunduh
```

---

### 5. Spesifikasi Modul & Rincian Pertanyaan Formulir

#### Modul 1: Formulir Kandidat (Wizard 6 Langkah)
1. **Layar 0 — Persiapan & Checklist Dokumen:**
   * Panduan scan 1 file PDF gabungan (maks. 10 MB): e-KTP, Kartu Keluarga (KK), NPWP, Ijazah Terakhir & Transkrip, SKCK Aktif, Bukti Rekening **Bank Saqu**, Kartu BPJS Kesehatan (jika ada), dan Kartu BPJS Ketenagakerjaan/KPJ (jika ada).
2. **Step 1 — Identitas Diri & Posisi Dilamar:**
   * Posisi dilamar (`Sales Executive`, `Counter Sales`, `Kasir / Cashier`, `Administrasi`, `Accounting`, `Service / Mekanik`, `Partman / Gudang`, `Lainnya`).
   * Nama Lengkap (Huruf Cetak sesuai KTP/Ijazah), Nama Panggilan, Tempat & Tanggal Lahir, Jenis Kelamin, Agama, NIK (16 digit), NPWP.
   * Alamat Lengkap (Sesuai KTP), RT, RW, Kelurahan/Desa, Kecamatan, Kabupaten/Kota, Kode Pos, No. HP/WA, No. Telepon Rumah, Email Aktif, Status Rumah, Kendaraan yang digunakan.
3. **Step 2 — Lingkungan Keluarga & Ahli Waris:**
   * Status Pernikahan (`Single`, `Tunangan`, `Menikah`, `Bercerai`), Tanggal Pernikahan/Perceraian, Status Keluarga DPA (`Tidak kawin`, `Kawin tanpa anak`, `Kawin - 1 anak`, `Kawin - 2 anak`, `Kawin - 3 anak`, `Kawin - > 3 anak`), dan Golongan Darah (`A`, `B`, `AB`, `O`, `Tidak tahu`).
   * Susunan Keluarga Inti (Suami/Istri & Anak 1 s/d 4: Nama, L/P, TTL, Pendidikan, Pekerjaan).
   * Susunan Keluarga Orang Tua & Saudara Kandung (Ayah, Ibu Kandung, Anak ke-1 s/d 7 termasuk kandidat).
   * Penunjukan Ahli Waris (Nama, L/P, TTL, Hubungan Keluarga, Pekerjaan).
4. **Step 3 — Pendidikan & Bahasa:**
   * Pendidikan Formal (`SMA/SMK`, `Diploma`, `S1`: Nama Sekolah/PT, Fakultas, Jurusan/Prodi, Kota, Periode `...s/d...`, Keterangan Lulus).
   * Pendidikan Non-Formal / Kursus / Training (2 baris).
   * Bahasa Asing yang Dikuasai (2 baris: Bahasa, Kemampuan Lisan & Tulisan — `Kurang / Cukup / Baik`).
5. **Step 4 — Riwayat Pekerjaan & Minat:**
   * Pengalaman Kerja (hingga 5 baris: Nama Perusahaan, Jabatan, Periode `...s/d...`, Gaji Terakhir, Alasan Pindah).
   * Perusahaan paling disenangi & Alasannya.
   * 3 Prioritas Bidang Pekerjaan dari 10 opsi FLK (`Sales`, `Front Office`, `Teknologi Informasi (IT)`, `Accounting / Pembukuan`, `Production / Manufaktur`, `General Affairs`, `Service / Maintenance`, `Administrasi`, `Engineering / Design`, `HRD`) & Ekspektasi Gaji.
6. **Step 5 — Aktivitas Sosial & Gambaran Diri:**
   * Hobi/Kegemaran & Cara Mengisi Waktu Luang.
   * Organisasi (2 baris), Kenalan di Perusahaan (2 baris), Riwayat Psikotes di luar perusahaan (2 baris).
   * *Strong Point* (min. 3 sifat), *Weak Point* (min. 3 sifat), dan Essay Gambaran Diri Pribadi.
7. **Step 6 — Rekening Bank Saqu, BPJS, Upload PDF & Tanda Tangan:**
   * **Rekening Penggajian Bank Saqu:** Nomor Rekening Bank Saqu, Cabang/Kota Pembukaan, Nama Pemegang Rekening.
   * **Data BPJS (jika sudah memiliki):** No. Kartu BPJS Kesehatan, Faskes Tingkat I, Faskes Dokter Gigi, No. KPJ BPJS Ketenagakerjaan.
   * **Upload 1 File PDF Gabungan Berkas (Maks. 10 MB)** dengan validasi *header* `%PDF-` + Checklist kelengkapan dokumen.
   * **Canvas Tanda Tangan Digital** (PNG transparan) + Pernyataan Kebenaran Data.

---

### 6. Struktur Google Spreadsheet, Mesin Kotak BPJS & Isi Paket `.ZIP`

#### A. Engine Pengisian Sel & Kotak-Kotak Karakter (`Code.gs`)
1. **Standard Cell Mapper:** Mengisi sel teks langsung pada template perusahaan (`FLK`, `No.Rekening`, `S Setor Uang`, `DPA`, `PDK`, `List Kelengkapan`).
2. **Character-Grid Mapper (`fillCharGrid`):** Fungsi khusus untuk formulir resmi **BPJS Kesehatan** dan **BPJS Ketenagakerjaan** yang menggunakan kotak-kotak terpisah (1 huruf/angka per kotak untuk NIK, No. KK, Nama, Tanggal Lahir `DD-MM-YYYY`, Alamat, dan No. HP). Konfigurasi koordinat disimpan terpusat di objek `TEMPLATE_MAP` agar mudah disesuaikan saat template BPJS ditambahkan ke Spreadsheet.
3. **Signature Image Injector:** Menyisipkan gambar PNG tanda tangan kandidat ke titik koordinat tanda tangan di setiap *sheet* dengan ukuran presisi agar tidak terpotong saat di-export ke PDF A4.

#### B. Susunan File di Dalam `PKB_DSO_[Nama_Kandidat].zip`

| No | Nama File dalam `.ZIP` | Sumber Data | Keterangan |
| :--- | :--- | :--- | :--- |
| 1 | **`00_Lampiran_Berkas_Kandidat.pdf`** | Google Drive | File PDF gabungan scan KTP, KK, NPWP, Ijazah, SKCK, Bank Saqu, dll. |
| 2 | **`01_List_Kelengkapan.pdf`** | Sheet `List Kelengkapan` | Checklist 20 dokumen kelengkapan PKB |
| 3 | **`02_FLK.pdf`** | Sheet `FLK` | Formulir Lamaran Kerja (2 Halaman A4) |
| 4 | **`03_No_Rekening.pdf`** | Sheet `No.Rekening` | Form Karyawan Baru — Rekening Bank Saqu |
| 5 | **`04_Surat_Setor_Uang.pdf`** | Sheet `S Setor Uang (SLS,CASHIER)` | Khusus posisi Sales Executive, Counter Sales, dan Kasir |
| 6 | **`05_DPA.pdf`** | Sheet `DPA` | Form 2 — Pendaftaran Peserta Baru Dana Pensiun Astra Dua |
| 7 | **`06_PDK.pdf`** | Sheet `PDK` | Form Pembaruan Data Karyawan (`/HR/AI-DSO`) |
| 8 | **`07_BPJS_Kesehatan.pdf`** | Sheet `BPJS_Kesehatan` | Formulir Daftar Isian Peserta BPJS Kesehatan (Grid Kotak) |
| 9 | **`08_BPJS_Ketenagakerjaan.pdf`** | Sheet `BPJS_Ketenagakerjaan` | Formulir Pendaftaran Tenaga Kerja Jamsostek 1a (Grid Kotak) |

---

### 7. Spesifikasi API (`Vercel /api/proxy.js` $\leftrightarrow$ `Apps Script Code.gs`)

| Endpoint Action | Akses | Fungsi Utama |
| :--- | :--- | :--- |
| `beginUpload` | Publik | Menginisialisasi sesi unggah PDF *chunked* dan mengembalikan `uploadId` sementara. |
| `uploadChunk` | Publik | Menerima potongan Base64 PDF berukuran `512 KB` dan menyimpannya sementara. |
| `submitCandidate` | Publik / Token Revisi | Memvalidasi NIK unik, menggabungkan potongan PDF ke Google Drive, menyimpan baris kandidat ke `DB_KANDIDAT`, dan menghanguskan token jika mode revisi. |
| `getRevision` | Publik Bertoken | Memvalidasi token revisi 24 jam dan mengembalikan data lama kandidat untuk diperbaiki. |
| `adminLogin` | Portal HRD | Memverifikasi kredensial HRD dan menerbitkan *Session Token*. |
| `listCandidates` | Protected (`Admin Token`) | Mengambil daftar pelamar beserta status dan kolom internal HRD. |
| `createRevisionLink` | Protected (`Admin Token`) | Menerbitkan token acak 32 karakter (berlaku 24 jam) dan mengubah status kandidat menjadi `Perlu Revisi`. |
| `updateHrdData` | Protected (`Admin Token`) | Menyimpan kolom internal HRD (`NPK`, `No. Tes`, `Kode PT`, `Tgl Masuk`, `Gaji DPA`) dan mengubah status menjadi `Siap Cetak`. |
| `generateSingleZip` | Protected (`Admin Token`) | Mengisi salinan sementara template Spreadsheet, merender seluruh sheet ke PDF A4, menggabungkannya dengan `00_Lampiran_Berkas_Kandidat.pdf` dari Drive ke dalam `.ZIP`, lalu memperbarui status menjadi `Sudah Diunduh`. |

---

### 8. Roadmap Implementasi & Deployment
1. **Tahap 1 — Finalisasi Template Spreadsheet:** Memasukkan sheet template BPJS Kesehatan & BPJS Ketenagakerjaan ke file Google Spreadsheet master serta mencatat koordinat sel pada `TEMPLATE_MAP`.
2. **Tahap 2 — Backend `Code.gs` & Vercel Proxy (`/api/proxy.js`):** Membangun logika *chunked upload*, validasi NIK anti-duplikasi, generator token revisi, `fillCharGrid()`, dan generator arsip `.ZIP`.
3. **Tahap 3 — Deployment Frontend Terpisah di Vercel:** Memisahkan `index.html` (Kandidat) dan `hrd-portal.html` (Admin HRD) pada repositori GitHub (`miyuraa1001/e-pkb-dso`), mengatur *Environment Variables* di Vercel, dan melakukan uji coba *End-to-End*.