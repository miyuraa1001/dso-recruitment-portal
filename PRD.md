# PRODUCT REQUIREMENTS DOCUMENT (PRD)
# E-PKB Digital Recruitment Portal — PT Astra International Tbk (Daihatsu Sales Operation / DSO Area Lampung)

---

## 1. Metadata Dokumen

| Atribut | Keterangan |
| :--- | :--- |
| **Nama Sistem** | E-PKB Digital Recruitment Portal (`dso-recruitment-portal`) |
| **Unit Kerja** | PT Astra International Tbk – Daihatsu Sales Operation (DSO) Area Lampung (HRD & Administrasi Cabang) |
| **Versi Aplikasi** | v2.3 (Production — Enterprise UI, Security Hardened, Custom Dialog & Wet-Signature Ready) |
| **Platform** | Web Responsive (*Mobile-First* Android/iOS & Desktop `320px–1920px`) + Progressive Web App (PWA) Khusus Admin HRD |
| **Arsitektur** | 3-Tier Serverless Zero-Build (Vercel Static & Serverless Security Proxy + Google Apps Script + Google Sheets + Google Drive) |
| **Status** | Production Ready (Siap Operasional & Serah Terima) |

---

## 2. Ringkasan Eksekutif & Permasalahan Operasional

### 2.1 Latar Belakang Masalah Bisnis
Pada proses Penerimaan Karyawan Baru (PKB) di lingkungan **PT Astra International Tbk – Daihatsu Sales Operation (DSO) Area Lampung**, setiap kandidat yang lolos seleksi wajib melengkapi 9 dokumen administrasi standar perusahaan (`List Kelengkapan`, `FLK`, `No.Rekening`, `Surat Setor Uang`, `DPA`, `PDK`, `BPJS Ketenagakerjaan`, serta `BPJS Kesehatan Hal 1 & 2`) beserta berkas lampiran pribadi (CV, Ijazah + Transkrip, KTP, Akte Nikah, KK, NPWP, Foto Latar Merah 3×4, SKCK Aktif, dan Screenshot Rekening Bank Saqu).

Sebelum adanya sistem E-PKB DSO, operasional HRD menghadapi kendala nyata sebagai berikut:
1. **Pengisian Berulang & Rawan Salah Ketik:** Kandidat harus mengisi biodata yang sama (Nama, NIK, Alamat, Susunan Keluarga, Rekening) hingga 7–8 kali di formulir kertas/Excel terpisah.
2. **Ketidakseragaman Arsip Berkas:** Berkas yang dikirim melalui WhatsApp sering terkompresi, tidak terstruktur, dan harus diganti namanya satu per satu secara manual oleh HRD.
3. **Proses Revisi Lambat:** Ketika terdapat kesalahan input atau kekurangan dokumen (misalnya NPWP belum jadi), HRD harus meminta kandidat mengirim ulang lewat chat sehingga arsip lama mudah tertimpa atau tercecer.
4. **Risiko Privasi & Keamanan Data (PII):** Dokumen sensitif (KTP, KK, NPWP, Rekening) yang tersimpan di galeri ponsel atau chat pribadi rawan bocor.

### 2.2 Visi Produk
Menghadirkan portal administrasi PKB digital satu pintu (*Single-Entry, Multi-Document Output*) yang memungkinkan kandidat mengisi data satu kali melalui ponsel maupun komputer, sementara tim HRD Area Lampung memperoleh seluruh 9 formulir PDF resmi siap cetak (dengan ruang lega khusus tanda tangan basah) beserta arsip lampiran terstandar `NAMA_POSISI_JENISDOKUMEN` dalam satu paket `.ZIP` secara aman dan cepat.

### 2.3 Ruang Lingkup (*In-Scope* vs *Out-of-Scope*)

| Kategori | Ruang Lingkup |
| :--- | :--- |
| **In-Scope (Termasuk dalam Sistem)** | • Portal Kandidat 7 langkah (*mobile-first*) dengan draft opt-in 24 jam.<br>• Validasi & unggah bertahap (*chunked upload*) hingga 11 slot berkas terpisah (maks. 5 MB/file, PDF/JPG/PNG).<br>• Otomatisasi penamaan berkas (`NAMA_POSISI_KODEDOK.ext`) & penyimpanan terstruktur di Google Drive.<br>• Mode Revisi 24 jam (sekali pakai) yang mempertahankan berkas lama tanpa wajib upload ulang.<br>• Portal Admin HRD Enterprise + PWA (`/hrd-portal`) dengan autentikasi PIN, 4 KPI filter, *privacy masking*, Side Drawer 4 tab, pengisian kolom internal HRD + auto-terbilang gaji, pengiriman undangan WhatsApp massal, serta *streaming* unduh `.ZIP` (satuan & massal) berisi 9 PDF resmi + lampiran asli.<br>• Ruang tanda tangan basah lega (~`70–84px`) pada seluruh formulir PDF cetak. |
| **Out-of-Scope (Di Luar Cakupan)** | • Tahapan seleksi awal, psikotes daring, penilaian wawancara, dan *applicant tracking* pra-PKB.<br>• Penggajian (*payroll*), absensi karyawan, dan integrasi langsung ke server eksternal BPJS/DPA.<br>• Tanda tangan digital/elektronik tersertifikasi (HRD DSO mewajibkan **tanda tangan basah** langsung saat verifikasi berkas fisik).<br>• Manajemen akun multi-level (*multi-role* HRD Pusat vs Cabang) — saat ini menggunakan 1 peran Admin HRD terproteksi PIN. |

---

## 3. Aktor Pengguna, User Stories & Matriks Hak Akses (RBAC)

### 3.1 Aktor Pengguna & User Stories

#### A. Kandidat / Pelamar Baru (Akses Publik `/`)
- *Sebagai kandidat*, saya ingin melihat daftar berkas PDF dan berkas fisik asli yang perlu disiapkan sejak Langkah 1 agar saya tidak lupa membawa dokumen saat verifikasi ke kantor DSO.
- *Sebagai kandidat pengguna smartphone*, saya ingin mengisi formulir 7 langkah dengan dropdown dan pemilih tanggal yang seragam, menyimpan draft 24 jam secara opsional, serta mengunggah berkas PDF/foto terpisah dengan indikator progres jelas.
- *Sebagai kandidat yang NPWP-nya belum jadi*, saya ingin tetap bisa menyelesaikan pendaftaran tanpa terblokir oleh kolom/berkas NPWP agar dapat melengkapinya kemudian melalui tautan revisi HRD.

#### B. Kandidat Mode Revisi (Akses Terbatas `/?revisi=<token>`)
- *Sebagai kandidat yang diminta revisi oleh HRD*, saya ingin membuka tautan revisi 24 jam dengan seluruh data lama sudah terisi otomatis dan berkas lama bertanda **`✓ Tersimpan`** sehingga saya cukup memperbaiki bagian yang salah tanpa perlu mengunggah ulang semua berkas.

#### C. Admin HRD DSO Area Lampung (Akses Terautentikasi `/hrd-portal`)
- *Sebagai Admin HRD*, saya ingin masuk ke dashboard menggunakan PIN yang aman (serta bisa menginstal portal sebagai aplikasi PWA di HP/PC) untuk memantau status seluruh pelamar secara *real-time*.
- *Sebagai Admin HRD*, saya ingin menyamarkan NIK & nomor rekening di layar saat berada di ruang publik, memverifikasi berkas kandidat langsung ke Google Drive, melengkapi kolom internal perusahaan (Nama PT, Kode PT, NPK, Status Pegawai, Unit Kerja, TMT Kerja, Gaji + Terbilang otomatis), menerbitkan link revisi 24 jam, mengirim undangan WhatsApp massal, dan mengunduh paket `.ZIP` siap cetak satuan maupun massal.

### 3.2 Matriks Hak Akses (RBAC)
Berdasarkan implementasi autentikasi di `api/proxy.js` (`PUBLIC_ACTIONS`, `PROTECTED_ACTIONS`, `adminLogin`, `verifySession`) dan validasi token di `Code.gs`:

| Fitur / Action API | Kandidat Baru (`/`) | Kandidat Revisi (`/?revisi=token`) | Admin HRD (`/hrd-portal` + `x-admin-token`) |
| :--- | :---: | :---: | :---: |
| Unggah berkas sementara (`beginUpload`, `uploadChunk`) | ✅ | ✅ | ❌ (Tidak perlu) |
| Kirim pendaftaran baru (`submitCandidate` tanpa token) | ✅ (1× per NIK) | ❌ | ❌ |
| Muat data & status berkas lama (`getRevision`) | ❌ | ✅ (Hanya data milik token valid ≤ 24 jam, tanpa `fileId`) | ❌ |
| Kirim perbaikan data/berkas (`submitCandidate` + token) | ❌ | ✅ (1× pakai, merge berkas lama) | ❌ |
| Login PIN & cek sesi (`adminLogin`, `verifySession`) | ❌ | ❌ | ✅ (Rate limit 5×/15m, token HMAC 8 jam) |
| Lihat seluruh daftar pelamar (`listCandidates`) | ❌ | ❌ | ✅ |
| Terbitkan link revisi 24 jam (`createRevisionLink`) | ❌ | ❌ | ✅ |
| Simpan data internal HRD (`updateHrdData`) | ❌ | ❌ | ✅ |
| Ekspor PDF & unduh lampiran (`prepareTemplateExport`, `exportTemplateSheet`, `downloadAttachmentChunk`, `cleanupTemplateExport`) | ❌ | ❌ | ✅ (Validasi `isRegisteredCandidateFileId_`) |
| Akses file Google Drive di luar `DB_KANDIDAT` | ❌ | ❌ | ❌ (Diblokir backend) |

---

## 4. Peta Navigasi & Alur Pengguna (*User Flow*)

### 4.1 Alur Pengguna Portal Kandidat (`/` & Mode Revisi)

```mermaid
flowchart LR
    S0["Langkah 1\nPersiapan & Ceklis\nBerkas Fisik/PDF"] --> S1["Langkah 2\nIdentitas Diri,\nPosisi & NIK/KK"]
    S1 --> S2["Langkah 3\nKeluarga Inti, Asal\n& Ahli Waris"]
    S2 --> S3["Langkah 4\nPendidikan Formal,\nKursus & Bahasa"]
    S3 --> S4["Langkah 5\nPengalaman Kerja &\n3 Prioritas Minat"]
    S4 --> S5["Langkah 6\nHobi, Aktivitas Sosial\n& Gambaran Diri"]
    S5 --> S6["Langkah 7\nBank Saqu, BPJS &\nUnggah Berkas"]
    S6 --> SUB["Validasi 7 Langkah &\nChunked Upload -> Submit"]
    SUB --> DONE["ID Registrasi Terbit &\nPengingat Berkas Fisik"]

    REV["Link Revisi 24 Jam\n(/?revisi=token)"] --> LOAD["getRevision:\nPre-fill Data & Status\nBerkas Tersimpan"]
    LOAD --> S1
```

> **[REMINDER DIAGRAM — PIC: TIM UI/TEKNIS]:** Render kode Mermaid di atas menjadi gambar PNG melalui Mermaid Live Editor untuk dimasukkan sebagai Gambar 4.1.

### 4.2 Alur Kerja Admin HRD (`/hrd-portal`)

```mermaid
flowchart TD
    L["Layar Login PIN HRD\n(Rate Limit 5x/15m)"] --> DASH["Dashboard Monitoring Pelamar\n(4 KPI Filter + Tabel / Mobile Cards)"]
    DASH --> WA["Modal Kirim WA Massal\n(Undangan + Pengingat Berkas)"]
    DASH --> DR["Side Drawer Kandidat (4 Tab)"]
    DR --> T1["Tab 1: Ringkasan\n& Cek Field Wajib"]
    DR --> T2["Tab 2: Verifikasi Berkas\n(Buka File Google Drive)"]
    DR --> T3["Tab 3: Data Internal HRD\n(NPK, PT, Gaji + Terbilang)\n-> Status: Siap Cetak"]
    DR --> T4["Tab 4: Riwayat Aktivitas"]
    DASH --> REV["Konfirmasi Dialog Corporate\n-> Modal Link Revisi 24 Jam\n-> Status: Perlu Revisi"]
    DASH --> ZIP["Streaming ZIP Satuan / Bulk\n(9 PDF + 00_Berkas_Kandidat)\n-> Status: Sudah Diunduh"]
```

> **[REMINDER DIAGRAM — PIC: TIM UI/TEKNIS]:** Render kode Mermaid di atas menjadi gambar PNG melalui Mermaid Live Editor untuk dimasukkan sebagai Gambar 4.2.

---

## 5. Spesifikasi Fungsional Detail per Menu / Modul

### 5.1 Modul Portal Kandidat (`index.html` & `src/candidate/*`)

#### A. Navigasi Global, Kontrol Custom & Dialog Corporate
- **Header Corporate:** Logo resmi Astra International & Daihatsu Sales Operation (DSO), tombol **Bantuan** (membuka `#helpModal`), dan indikator **Portal Kandidat**.
- **Navigasi 7 Langkah:** Sidebar kiri + progress bar persentase (`14%–100%`) & panel **Panduan Pengisian** kontekstual di Desktop; stepper horizontal & *Bottom Navigation* (`Beranda`, `Formulir`, `Bantuan`) di Mobile. Langkah yang sudah dilewati dapat diklik untuk kembali cepat.
- **Draft Otomatis 24 Jam:** Opt-in melalui checkbox `#allowDraft` (tersimpan di `localStorage` dengan TTL 24 jam, tidak menyimpan file PDF), dilengkapi tombol **Hapus Draft** yang memunculkan modal konfirmasi corporate (`showConfirmDialog` dari `src/shared/app-dialog.js`).
- **Kontrol Custom Seragam:** Seluruh `<select>` dan `<input type="date">` diganti oleh `src/shared/custom-controls.js` agar format `DD-MM-YYYY` dan antarmuka seragam di Android, iOS, dan PC.

> **[REMINDER SCREENSHOT — PIC: TIM UI]**
> - **Nomor & Judul:** Gambar 5.1 Tampilan Portal Kandidat Langkah 1 (Persiapan Pengisian & Pengingat Berkas)
> - **Target Screenshot:** Buka aplikasi live -> masuk ke halaman `/` (`index.html` Langkah 1) -> tampilkan kondisi tampilan desktop/mobile dengan daftar ceklis PDF siap unggah dan kotak pengingat berkas fisik asli terlihat jelas.
> - **Catatan:** Pastikan data sensitif asli perusahaan disamarkan jika perlu.

#### B. Rincian Input & Validasi 7 Langkah Formulir
1. **Langkah 1 — Persiapan Pengisian:** Daftar ceklis PDF siap unggah (`NAMA_POSISI`), pengingat berkas fisik & asli (termasuk Foto 3×4 latar merah 1 lembar & Materai 10.000 2 lembar), checkbox izin draft (`#allowDraft`), dan checkbox kesiapan wajib (`#ready`).
2. **Langkah 2 — Identitas Diri & Posisi:**
   - `posisi` (`Sales`, `Admin`, `Mekanik`, `Lainnya` → memunculkan `#posisiLainnya` wajib isi bebas).
   - `gender` (Radio `Laki-laki`/`Perempuan`), `nama` (auto-UPPERCASE), `gelar` (opsional, maks. 16 karakter), `agama`, `panggilan`.
   - `nik` (wajib tepat 16 digit numerik + ikon centang hijau `#nikWrap`) & `noKk` (wajib tepat 16 digit numerik + `#noKkWrap`).
   - `npwp` (opsional 15–20 digit; boleh kosong dulu jika belum jadi), `tempatLahir`, `tanggalLahir` (custom date picker).
   - `hp` (wajib, format `08...`, maks. 13 digit), `email` (wajib), `telp` (opsional, maks. 12 digit).
   - `alamat`, `rt` (3), `rw` (3), `kelurahan`, `kecamatan`, `kota`, `kodePos` (5 digit), `rumah`, `kendaraan`.
3. **Langkah 3 — Lingkungan Keluarga & Ahli Waris:**
   - `nikah` (`Single`, `Tunangan`, `Menikah`, `Bercerai`), `tanggalNikah` (kondisional), `dpa` (6 pilihan status keluarga DPA), `darah` (`A`, `B`, `AB`, `O`, `Tidak tahu`).
   - **Keluarga Inti (`inti_0..4` — Pasangan & Anak 1–4):** Wajib jika `nikah === 'Menikah'`. Memuat Nama, NIK (16 digit), L/P, Tempat Lahir, Tanggal Lahir, Pendidikan, Pekerjaan.
   - **Orang Tua & Saudara (`asal_0..8` — Ayah, Ibu Kandung, Anak 1–7):** Ayah (`asal_0`) & Ibu Kandung (`asal_1`) wajib diisi.
   - **Penunjukan Ahli Waris (`warisNama`, `warisHubungan`, `warisGender`, `warisLahir`, `warisPekerjaan`, `warisAlamat`):** Menjadi fallback otomatis pada `05_DPA.pdf` & `06_PDK.pdf` apabila kandidat tinggal sendiri di KK; jika ada anggota KK lain, sistem otomatis mengisi anggota keluarga KK **tanpa diri kandidat sendiri**.
4. **Langkah 4 — Pendidikan & Bahasa:**
   - **Pendidikan Formal (`formal_0..2`):** SMA/SMK (tanpa Fakultas/Prodi), Diploma & S1 (dengan Fakultas, Jurusan, Prodi, Tempat/Kota, Tahun Masuk–Lulus, Status Kelulusan `Lulus`/`Tidak Lulus`, Nilai/IPK).
   - **Kursus/Sertifikasi (`kursus_i_*`) & Bahasa Asing (`bahasa_i_*`):** Dinamis dengan tombol **+ Tambah** & **Hapus** (mendukung 10+ entri); baris 1 wajib diisi atau ketik `-` jika tidak ada.
5. **Langkah 5 — Riwayat Pekerjaan & Minat:**
   - Pengalaman kerja (`kerja_0..4`, ketik `-` pada baris 1 jika *fresh graduate*), perusahaan paling disenangi (`favorit`) & alasannya (`favoritAlasan`), **3 Prioritas Bidang Pekerjaan** (`prioritas0..2`, divalidasi unik `hasUniqueJobPriorities()`), dan `ekspektasi` gaji.
6. **Langkah 6 — Aktivitas Sosial & Gambaran Diri:**
   - `hobi` (`textarea` multi-hobi dipisahkan koma), `luang`, `organisasi_0..1`, `kenalan_0..1`, `psikotes_0..1` (ketik `-` jika tidak ada), `strong0..2`, `weak0..2`, dan `essay` gambaran diri.
7. **Langkah 7 — Rekening Bank Saqu, BPJS & Unggah Berkas:**
   - Rekening Bank Saqu (`rekening`, `bankAlamat`, `pemegang`).
   - BPJS (`bpjsKes` opsional, `faskes` + `faskesKode` dengan panduan cek di **Mobile JKN**, `gigi` + `gigiKode`, radio `bpjsTkStatus` `Belum`/`Sudah` + input `kpj` kondisional).
   - **11 Slot Unggah Berkas Terpisah (`DOCUMENT_SLOTS`, maks. 5 MB, PDF/JPG/PNG, validasi *magic bytes*):**
     - *Wajib (7 + 1 kondisional):* `cv`, `ijazah`, `ktp`, `akte_nikah` (*wajib jika Menikah*), `kk`, `foto_merah`, `skck`, `bank_saqu`.
     - *Opsional (3):* `npwp` (*boleh kosong dulu jika belum jadi*), `bpjs_kes`, `bpjs_tk`.
   - **Mode Revisi Cerdas:** Berkas lama bertanda **`✓ Tersimpan`** tidak perlu diunggah ulang kecuali ingin diganti.
   - Checkbox pernyataan kebenaran data & kesiapan **tanda tangan basah** langsung saat verifikasi HRD (kanvas TTD digital ditiadakan).

> **[REMINDER SCREENSHOT — PIC: TIM UI]**
> - **Nomor & Judul:** Gambar 5.2 Tampilan Portal Kandidat Langkah 2 (Identitas Diri & Validasi NIK/KK) dan Langkah 7 (Rekening Bank Saqu, BPJS & Unggah Berkas)
> - **Target Screenshot:** Buka aplikasi live -> masuk ke halaman `/` Langkah 2 (tampilkan centang hijau 16 digit NIK & No. KK serta custom date picker) dan Langkah 7 (tampilkan kartu unggah berkas terpisah berstatus `✓ Siap` / `✓ Tersimpan` tanpa kanvas TTD digital).
> - **Catatan:** Pastikan data sensitif asli perusahaan disamarkan jika perlu.

---

### 5.2 Modul Portal Admin HRD Enterprise & PWA (`hrd-portal.html` & `src/hrd/*`)

#### A. Layar Login Admin HRD (`#loginView`)
- Input PIN Admin HRD dengan tombol toggle tampilkan/sembunyikan PIN (`#togglePinBtn`) dan proteksi *rate limit* 5× gagal / 15 menit (HTTP `429`).

#### B. Header, Action Bar & 4 Kartu KPI Interaktif (`#dashboardView`)
- **Header Sticky 1-Baris (Desktop & Mobile):** Logo Astra–Daihatsu, badge E-PKB DSO, tombol **Install App** (PWA), indikator **Admin HRD**, dan tombol **Keluar**.
- **Action Bar:** Tombol **Kirim via WhatsApp** (`#btnOpenWaModal`), **Salin Link Form** (`[data-copy-candidate-link]`, dengan fallback `showCopyDialog`), **Refresh**, dan **Bulk ZIP** (`#btnBulkDownload`).
- **4 Kartu KPI Interaktif (Filter Status Terpadu):** `Total Pelamar`, `Baru Masuk`, `Perlu Revisi`, dan `Siap & Diunduh`. Mengklik kartu langsung memfilter daftar pelamar.
- **Toolbar Filter & Privasi:** Pencarian cepat (`#searchInput`), rentang tanggal (`#dateFrom`/`#dateTo` inline di Desktop, *bottom-sheet* `#dateFilterModal` di Mobile), tombol **Reset**, toggle **Privasi Aktif / Tampilkan Data** (`#btnToggleMask` untuk menyamarkan NIK & Rekening Bank Saqu), dan popover **Kolom** (`#colVisMenu`).

> **[REMINDER SCREENSHOT — PIC: TIM UI]**
> - **Nomor & Judul:** Gambar 5.3 Tampilan Dashboard Enterprise Portal Admin HRD (Desktop & Mobile)
> - **Target Screenshot:** Buka aplikasi live -> masuk ke halaman `/hrd-portal` (`#dashboardView`) -> tampilkan kondisi 4 Kartu KPI aktif, tabel enterprise dengan kolom sticky & toggle `Privasi Aktif` (NIK tersamarkan), serta tangkapan layar tampilan mobile compact cards.
> - **Catatan:** Pastikan data sensitif asli perusahaan disamarkan jika perlu (gunakan mode `Privasi Aktif`).

#### C. Tabel Enterprise, Side Drawer 4 Tab & Modal Aksi HRD
- **Enterprise Data Table (Desktop) / Compact Expandable Cards (Mobile):** Sorting multi-kolom (`Intl.Collator`), pagination (`10/25/50/100`), seleksi massal, progres kelengkapan berkas, dan 4 tombol aksi (**Berkas**, **HRD**, **Revisi**, **⬇ .ZIP**).
- **Side Drawer 4 Tab (`#candidateDrawer`):**
  1. **Tab Ringkasan (`#drawerPane-overview`):** Progress bar berkas wajib, banner kuning peringatan `missingFields` (jika tombol `.ZIP` nonaktif), ringkasan identitas tersamarkan, tautan WhatsApp kandidat, dan ringkasan data HRD.
  2. **Tab Verifikasi Berkas (`#drawerPane-docs`):** Daftar seluruh 11 slot dokumen, ukuran file, badge `✓ Ada`/`✕ Kosong`/`Opsional`, dan tombol **Buka** ke Google Drive.
  3. **Tab Data Internal HRD (`#drawerPane-hrd`):** Form pengisian **Nama Perusahaan/Instansi (`f_namaPt`)**, **Kode PT 3 Kotak (`f_kodePt`)**, **Nomor Pegawai/NPK (`f_npk`)**, **Status Pegawai (`f_statusPegawai`: Tetap/Kontrak/Paruh Waktu)**, **No. Form PDK (`f_noFormPdk`)**, **Nama & Kode Unit Kerja (`f_unitKerja`, `f_kodeUnit`)**, **No. Tes (`f_noTes`)**, **TMT Kerja (`f_tglMasuk`)**, **Tgl Kepesertaan DPA (`f_tglDpa`)**, **Gaji Pokok (`f_gajiDpa`)**, dan **Ejaan / Terbilang Gaji Pokok (`f_gajiTerbilang`, terisi otomatis saat mengetik nominal)**. Menyimpan form otomatis mengubah status → **`Siap Cetak`**.
  4. **Tab Riwayat Aktivitas (`#drawerPane-activity`):** Linimasa pendaftaran, status berkas, data HRD, dan log aksi sesi admin.

> **[REMINDER SCREENSHOT — PIC: TIM UI]**
> - **Nomor & Judul:** Gambar 5.4 Tampilan Side Drawer Kandidat (Tab Verifikasi Berkas & Tab Data Internal HRD)
> - **Target Screenshot:** Buka aplikasi live -> masuk ke `/hrd-portal` -> klik tombol `HRD` atau `Berkas` pada salah satu kandidat untuk membuka `#candidateDrawer` -> tampilkan Tab `Data HRD` dengan nominal gaji dan kolom `Ejaan / Terbilang` terisi otomatis.
> - **Catatan:** Pastikan data sensitif asli perusahaan disamarkan jika perlu.

- **Modal Penerbitan Link Revisi (`#revModal`):** Diawali dialog konfirmasi corporate (`showConfirmDialog`), lalu menampilkan tautan revisi 24 jam, tombol **Salin**, dan tombol **Kirim via WhatsApp**.
- **Modal Kirim Undangan WhatsApp Massal (`#waBroadcastModal`):** Input massal daftar nomor kandidat, templat pesan undangan otomatis berisi tautan form + pengingat daftar scan PDF & berkas fisik asli, serta tombol **Kosongkan Antrean** (dengan `showConfirmDialog`).
- **Streaming ZIP Exporter (`#queueBox`):** Progress bar real-time (dengan tombol Batalkan untuk *Bulk ZIP*) menghasilkan file `NAMA_POSISI.zip` berisi `01..08b_*.pdf` (seluruhnya dengan ruang lega TTD basah) dan folder `00_Berkas_Kandidat/*`.

> **[REMINDER SCREENSHOT — PIC: TIM UI]**
> - **Nomor & Judul:** Gambar 5.5 Tampilan Dialog Konfirmasi Corporate, Modal Link Revisi 24 Jam & Modal Kirim WA Massal
> - **Target Screenshot:** Buka aplikasi live -> masuk ke `/hrd-portal` -> klik tombol `Revisi` untuk menampilkan modal konfirmasi corporate (`dialog.app-dialog`) dan modal `#revModal`, serta klik `Kirim via WhatsApp` untuk menampilkan `#waBroadcastModal` dengan antrean nomor terisi.
> - **Catatan:** Pastikan data sensitif asli perusahaan disamarkan jika perlu.

---

## 6. Ringkasan Arsitektur Database

Seluruh penyimpanan data operasional berada pada **Google Spreadsheet Master** dan **Google Drive** milik akun resmi HRD DSO Area Lampung:

| Nama Sheet / Repositori | Tipe | Jumlah Kolom / Struktur | Fungsi Utama |
| :--- | :---: | :---: | :--- |
| `DB_KANDIDAT` | Google Sheet | 13 Kolom (`A`–`M`) | Tabel utama penyimpanan biodata pelamar, status siklus hidup (`Baru Masuk` → `Perlu Revisi` → `Siap Cetak` → `Sudah Diunduh`), NIK unik, peta berkas Drive (`Drive_Files_JSON`), payload formulir lengkap (`JSON_Payload`), dan data internal HRD (`HRD_JSON`). |
| `REVISION_TOKENS` | Google Sheet | 6 Kolom (`A`–`F`) | Menyimpan token revisi kriptografis 32 karakter (UUIDv4 + SHA-256), referensi `Candidate_ID`, waktu kedaluwarsa (`+24 jam`), dan penanda sekali pakai (`Used`). |
| 9 Sheet Templat PKB (`List Kelengkapan`, `FLK`, `No.Rekening`, `S Setor Uang`, `DPA`, `PDK`, `BPJS Ketenagakerjaan`, `BPJS Kesehatan Hal 1 & 2`) | Google Sheet | 9 Templat Cetak A4 | Templat resmi perusahaan yang disalin sementara (`TEMP_PKB_*`), diisi otomatis oleh backend, diekspor menjadi PDF A4 siap cetak dengan ruang TTD basah, lalu dihapus otomatis. |
| `E-PKB_Lampiran_Kandidat/` | Google Drive | `YYYY-MM/NAMA_POSISI_XXXX/` + `_TEMP_UPLOADS/` | Arsip permanen privat seluruh berkas PDF/JPG/PNG kandidat yang sudah dinamai otomatis, ditambah folder penampung chunk sementara yang dibersihkan otomatis setiap > 2 jam. |

---

## 7. Kebutuhan Non-Fungsional (NFR), Acceptance Criteria & Edge Cases

### 7.1 Kebutuhan Non-Fungsional (NFR)
1. **Keamanan & Privasi:**
   - Kredensial backend (`GAS_WEBAPP_URL`, `API_SECRET_KEY`, `ADMIN_PIN`, `SESSION_SIGNING_SECRET`) 100% terisolasi di server Vercel & Apps Script *Script Properties* (*fail-closed*).
   - Autentikasi Admin HRD menggunakan HMAC-SHA256 (masa berlaku 8 jam, `sessionStorage`), perbandingan `timingSafeEqual`, dan *rate limit* 5× gagal / 15 menit per IP.
   - Proteksi *Arbitrary Drive File Read* (`isRegisteredCandidateFileId_`), validasi *magic bytes* file, sanitasi *Formula Injection* (`safeSheetValue_`), *HTML escaping* anti-XSS, serta header keamanan global di `vercel.json` (`X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, `HSTS`, `nosniff`).
2. **Performa & Offline/Cache (PWA):**
   - Portal Admin HRD (`/hrd-portal`) mendukung instalasi PWA (`sw-hrd.js`, `epkb-hrd-shell-v2.26`) dengan *Network-First* untuk *app shell* dan **strict *Network-Only*** untuk `/api/*` agar data sensitif tidak pernah tersimpan di cache browser.
   - *Chunked upload* (~1,5 MB/potongan) dan *per-sheet streaming ZIP* menjaga setiap request jauh di bawah batas 4,5 MB dan timeout 60 detik Vercel.
3. **Responsivitas & Aksesibilitas:**
   - Bebas *horizontal overflow* pada resolusi `360px`, `390px`, `768px`, `1024px`, `1280px`, `1366px`, `1440px`, dan `1920px`.
   - Dialog corporate menggunakan native `<dialog>` dengan fokus aman, dukungan `Esc` & *back gesture*, serta pencegahan *background scroll*.

### 7.2 Penanganan Konflik Sinkronisasi & Edge Cases

| Skenario Edge Case / Konflik | Penanganan Sistem |
| :--- | :--- |
| **2 Kandidat Submit Bersamaan (Race Condition)** | `LockService.getScriptLock().waitLock(25000)` mengantrekan penulisan ke `DB_KANDIDAT` secara atomik sehingga tidak ada baris saling menimpa. |
| **Duplikasi NIK / Revisi Membajak NIK Orang Lain** | `findCandidateRowByNik()` menolak pendaftaran baru atau perubahan NIK saat revisi jika NIK sudah terdaftar pada baris kandidat lain dengan pesan error generik. |
| **Link Revisi Kedaluwarsa (> 24 Jam) atau Dipakai Ulang** | Ditolak oleh pengecekan `used` & `Date.now() <= expiresAt`; kandidat diarahkan menghubungi HRD untuk menerbitkan tautan baru. |
| **Upload Gagal / Putus Sinyal di Tengah Jalan** | Potongan sementara di `_TEMP_UPLOADS` otomatis dibersihkan oleh `pruneStaleTempUploads_()` setelah 2 jam; data kandidat belum dinyatakan terkirim hingga seluruh berkas berhasil dirakit. |
| **Gangguan Sesaat Google (HTTP 429 / 5xx)** | `api/proxy.js` dan `zip-exporter.js` melakukan *auto-retry* bertahap (`800ms`, `1600ms`, dst.) sebelum menampilkan dialog error kepada pengguna. |
| **Kandidat Tinggal Sendiri di KK vs Punya Anggota KK** | Pada `05_DPA.pdf` & `06_PDK.pdf` (Ahli Waris), sistem otomatis menyaring diri kandidat dari anggota KK; bila kosong (tinggal sendiri), otomatis memakai data Ahli Waris / Wali. |
| **Email Panjang (> 28 char) & No. HP 12–13 Digit di BPJS** | Backend otomatis menggambar kotak border tambahan di `BPJS Ketenagakerjaan` (email hingga 45 kotak) dan `BPJS Kesehatan Hal 1` (`AG33`/`AH33` untuk HP 12–13 digit). |

### 7.3 Acceptance Criteria & KPI Keberhasilan

| Kriteria / KPI | Target Keberhasilan |
| :--- | :--- |
| **Kelengkapan Output Dokumen** | 100% dari 9 formulir PDF PKB terisi otomatis dengan huruf cetak KAPITAL, margin rapi, tanpa teks terpotong, dan ruang TTD basah lega (~`70–84px`). |
| **Efisiensi Pengisian Kandidat** | Waktu pengisian kandidat turun dari ±45–60 menit (manual) menjadi **≤ 15 menit** (1× isi untuk semua dokumen). |
| **Efisiensi Administrasi HRD** | Waktu verifikasi & penyiapan berkas cetak per kandidat turun dari ±30 menit menjadi **≤ 3 menit** (1 klik unduh `.ZIP`). |
| **Tingkat Kegagalan Unduh ZIP** | **0%** timeout 504 maupun error payload 413 berkat mekanisme *per-sheet streaming*. |
| **Kepatuhan Keamanan Serah Terima** | 0 pop-up bawaan browser tersisa, 0 file `.gs`/kredensial di GitHub, `ADMIN_PIN` produksi ≥ 12 karakter (bukan NPK polos), dan `API_SECRET_KEY` aktif di *Script Properties*. |
