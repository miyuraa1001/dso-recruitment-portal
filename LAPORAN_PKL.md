# LAPORAN PRAKTIK KERJA LAPANGAN (PKL)

## RANCANG BANGUN SISTEM INFORMASI PENERIMAAN KARYAWAN BARU DIGITAL (E-PKB DSO) BERBASIS WEB SERVERLESS DAN PROGRESSIVE WEB APP PADA PT ASTRA INTERNATIONAL TBK – DAIHATSU SALES OPERATION (DSO) AREA LAMPUNG

---

**Disusun sebagai Salah Satu Syarat Menyelesaikan Mata Kuliah Praktik Kerja Lapangan (PKL)**

**Oleh:**
- **Nama** : Syafira Daniela Nahuway
- **Program Studi** : D4 Akuntansi Perpajakan
- **Jurusan** : Ekonomi dan Bisnis
- **Institusi** : Politeknik Negeri Lampung (Polinela)
- **Tahun Akademik** : 2026/2027

**PROGRAM STUDI D4 AKUNTANSI PERPAJAKAN**
**JURUSAN EKONOMI DAN BISNIS**
**POLITEKNIK NEGERI LAMPUNG**
**BANDAR LAMPUNG**
**2026**

---

## LEMBAR PENGESAHAN

Laporan Praktik Kerja Lapangan (PKL) dengan judul **"Rancang Bangun Sistem Informasi Penerimaan Karyawan Baru Digital (E-PKB DSO) Berbasis Web Serverless dan Progressive Web App pada PT Astra International Tbk – Daihatsu Sales Operation (DSO) Area Lampung"** yang disusun oleh:

- **Nama** : Syafira Daniela Nahuway
- **Program Studi** : D4 Akuntansi Perpajakan
- **Jurusan** : Ekonomi dan Bisnis, Politeknik Negeri Lampung
- **Lokasi PKL** : PT Astra International Tbk – Daihatsu Sales Operation (DSO) Area Lampung
- **Tahun Akademik** : 2026/2027

telah diperiksa, disetujui, dan disahkan sebagai bagian dari pemenuhan persyaratan akademik Praktik Kerja Lapangan (PKL) Program Studi D4 Akuntansi Perpajakan Politeknik Negeri Lampung.

| Menyetujui, Pembimbing Lapangan (HRD DSO Area Lampung) | Menyetujui, Dosen Pembimbing PKL |
| :---: | :---: |
| <br><br><br> | <br><br><br> |
| **Pembimbing Lapangan PT Astra International Tbk – DSO** | **Dosen Pembimbing Polinela** |

Mengetahui,
**Ketua Jurusan Ekonomi dan Bisnis / Koordinator Program Studi D4 Akuntansi Perpajakan**
**Politeknik Negeri Lampung**

---

## KATA PENGANTAR

Puji syukur ke hadirat Tuhan Yang Maha Esa atas limpahan rahmat, karunia, dan kesehatan sehingga penulis, **Syafira Daniela Nahuway**, dapat menyelesaikan kegiatan Praktik Kerja Lapangan (PKL) sekaligus menyusun laporan akhir dengan judul **"Rancang Bangun Sistem Informasi Penerimaan Karyawan Baru Digital (E-PKB DSO) Berbasis Web Serverless dan Progressive Web App pada PT Astra International Tbk – Daihatsu Sales Operation (DSO) Area Lampung"** pada Tahun Akademik 2026/2027.

Kegiatan PKL ini memberikan kesempatan bagi penulis untuk memahami secara langsung alur administrasi kepegawaian, kelengkapan data perpajakan (NIK/NPWP dan status tanggungan keluarga/PTKP), kepesertaan jaminan sosial (BPJS Ketenagakerjaan, BPJS Kesehatan, dan Dana Pensiun Astra), serta pengendalian internal dokumen karyawan baru di PT Astra International Tbk – Daihatsu Sales Operation (DSO) Area Lampung. Berangkat dari kebutuhan efisiensi dan akurasi data tersebut, penulis merancang serta membangun sistem **E-PKB Digital Recruitment Portal** yang memadukan kemudahan pengisian satu pintu (*single-entry*) bagi kandidat dengan otomatisasi 9 dokumen PDF resmi serta penguatan keamanan data pribadi bagi tim HRD.

Penulis menyampaikan terima kasih yang sebesar-besarnya kepada:
1. Direktur Politeknik Negeri Lampung beserta Ketua Jurusan Ekonomi dan Bisnis dan Koordinator Program Studi D4 Akuntansi Perpajakan atas kesempatan dan dukungan akademik selama pelaksanaan PKL.
2. Dosen Pembimbing PKL Politeknik Negeri Lampung atas arahan metodologis dan bimbingan penyusunan karya ilmiah ini.
3. Pimpinan Cabang dan Pembimbing Lapangan beserta seluruh tim HRD dan administrasi **PT Astra International Tbk – Daihatsu Sales Operation (DSO) Area Lampung** yang telah memberikan kepercayaan, data kebutuhan operasional, dan pengujian langsung terhadap sistem yang dikembangkan.
4. Keluarga dan seluruh rekan yang senantiasa memberikan dukungan moral maupun teknis hingga laporan ini terselesaikan.

Penulis menyadari bahwa laporan ini masih memiliki ruang untuk penyempurnaan. Oleh karena itu, kritik dan saran yang membangun sangat penulis harapkan demi pengembangan sistem maupun penelitian di masa mendatang.

Bandar Lampung, Desember 2026

**Syafira Daniela Nahuway**

---

## DAFTAR ISI

- **HALAMAN JUDUL**
- **LEMBAR PENGESAHAN**
- **KATA PENGANTAR**
- **DAFTAR ISI**
- **DAFTAR TABEL**
- **DAFTAR GAMBAR**
- **BAB I PENDAHULUAN**
  - 1.1 Latar Belakang
  - 1.2 Rumusan Masalah
  - 1.3 Batasan Masalah
  - 1.4 Tujuan Kegiatan PKL
  - 1.5 Manfaat Kegiatan PKL
  - 1.6 Sistematika Penulisan
- **BAB II GAMBARAN UMUM INSTANSI DAN LANDASAN TEORI**
  - 2.1 Profil dan Struktur Operasional PT Astra International Tbk – DSO Area Lampung
  - 2.2 Alur Bisnis Unit Terkait (HRD, Administrasi Kepegawaian, Payroll & Perpajakan)
  - 2.3 Landasan Teori Teknologi, Akuntansi Perpajakan, dan Pengendalian Internal
- **BAB III ANALISIS DAN PERANCANGAN SISTEM**
  - 3.1 Perbandingan Sistem Berjalan dan Sistem Usulan
  - 3.2 Pemodelan Sistem (Use Case, Activity, dan Sequence Diagram)
  - 3.3 Perancangan Basis Data (Spreadsheet & Google Drive)
  - 3.4 Perancangan Keamanan dan Hak Akses (RBAC)
  - 3.5 Perancangan Antarmuka (UI/UX)
- **BAB IV IMPLEMENTASI DAN PENGUJIAN SISTEM**
  - 4.1 Lingkungan Pengembangan
  - 4.2 Implementasi Backend, Security Proxy, dan Basis Data
  - 4.3 Implementasi Antarmuka dan Fitur Utama
  - 4.4 Pengujian Sistem (*Black-Box Testing*)
  - 4.5 Evaluasi Perbandingan Kinerja Sebelum dan Sesudah Implementasi
- **BAB V PENUTUP**
  - 5.1 Kesimpulan
  - 5.2 Saran Pengembangan Lanjutan
- **DAFTAR PUSTAKA**
- **LAMPIRAN**

---

## DAFTAR TABEL

- **Tabel 3.1** Perbandingan Proses Administrasi PKB Sistem Berjalan vs Sistem Usulan
- **Tabel 3.2** Spesifikasi Kolom Sheet `DB_KANDIDAT` (13 Kolom)
- **Tabel 3.3** Spesifikasi Kolom Sheet `REVISION_TOKENS` (6 Kolom)
- **Tabel 3.4** Pemetaan 9 Sheet Templat Master PKB DSO dan Ruang Tanda Tangan Basah
- **Tabel 3.5** Matriks Hak Akses (RBAC) Berdasarkan Endpoint `/api/proxy.js`
- **Tabel 4.1** Hasil Pengujian Fungsional dan Keamanan (*Black-Box Testing*)
- **Tabel 4.2** Evaluasi Perbandingan Kinerja Sebelum dan Sesudah Implementasi E-PKB DSO
- **Tabel L.1** Rekap Checklist Gambar & Screenshot Laporan PKL

---

## DAFTAR GAMBAR

- **Gambar 3.1** Use Case Diagram Sistem E-PKB DSO Area Lampung
- **Gambar 3.2** Activity Diagram Alur Administrasi Penerimaan Karyawan Baru Digital
- **Gambar 3.3** Sequence Diagram Unggah Berkas Chunked dan Ekspor Paket ZIP Streaming
- **Gambar 4.1** Implementasi Kode Validasi Login Admin HRD, Rate Limiting & HMAC-SHA256 (`api/proxy.js`)
- **Gambar 4.2** Implementasi Kode Penguncian Konkurensi (`LockService`), Anti-Duplikat NIK & Merge Revisi (`Code.gs`)
- **Gambar 4.3** Implementasi Kode Proteksi Arbitrary Google Drive File Read (`Code.gs`)
- **Gambar 4.4** Implementasi Kode Orkestrator Streaming PDF & Perakitan ZIP Sisi Klien (`src/hrd/zip-exporter.js`)
- **Gambar 4.5** Tampilan Portal Kandidat Langkah 1 (Persiapan Pengisian & Pengingat Berkas Fisik/PDF)
- **Gambar 4.6** Tampilan Portal Kandidat Langkah 2 & Langkah 7 (Identitas NIK/KK & Unggah Berkas Terpisah)
- **Gambar 4.7** Tampilan Dashboard Enterprise Portal Admin HRD (KPI, Tabel Sticky & Mode Privasi Aktif)
- **Gambar 4.8** Tampilan Side Drawer Data Internal HRD (Auto-Terbilang Gaji) & Dialog Corporate Native `<dialog>`

---

## BAB I PENDAHULUAN

### 1.1 Latar Belakang
Pengelolaan administrasi sumber daya manusia pada perusahaan berskala nasional memiliki keterkaitan erat dengan akurasi data penggajian (*payroll*), kepatuhan pelaporan perpajakan (PPh Pasal 21), serta pendaftaran jaminan sosial ketenagakerjaan dan kesehatan. Pada **PT Astra International Tbk – Daihatsu Sales Operation (DSO) Area Lampung**, setiap calon karyawan yang lolos tahapan seleksi wajib melengkapi berkas Penerimaan Karyawan Baru (PKB) yang terdiri atas 9 formulir resmi perusahaan (*List Kelengkapan*, *Formulir Lamaran Kerja/FLK*, *Surat Pernyataan Nomor Rekening Bank Saqu*, *Surat Pernyataan Setor Uang*, *Formulir Dana Pensiun Astra/DPA*, *Formulir Pembaruan Data Karyawan/PDK*, *Formulir BPJS Ketenagakerjaan 1a*, serta *BPJS Kesehatan Halaman 1 & 2*) dan berbagai lampiran legal (CV, Ijazah + Transkrip, KTP, Akte Nikah, Kartu Keluarga, NPWP, Foto Latar Merah 3×4, SKCK Aktif, dan Screenshot Rekening Bank Saqu).

Hasil observasi selama pelaksanaan Praktik Kerja Lapangan (PKL) menunjukkan bahwa pengumpulan data PKB secara konvensional (formulir kertas/Excel terpisah dan pengiriman foto melalui pesan singkat WhatsApp) menimbulkan sejumlah permasalahan operasional dan risiko pengendalian internal:
1. **Redundansi Input Data:** Kandidat mengisi biodata yang sama berulang kali di berbagai dokumen, sehingga kerap terjadi ketidaksinkronan antara NIK, No. KK, status pernikahan/tanggungan keluarga (yang berdampak langsung pada penetapan PTKP PPh 21 dan status kepesertaan DPA/BPJS), serta nomor rekening penggajian.
2. **Beban Administrasi HRD yang Tinggi:** Staf HRD harus memeriksa kelengkapan berkas secara manual, mengganti nama file satu per satu, serta mengetik ulang data pelamar ke dalam templat Excel sebelum dicetak.
3. **Risiko Kebocoran Data Pribadi (PII) & Ketiadaan Jejak Audit:** Dokumen sensitif seperti KTP, KK, NPWP, dan nomor rekening yang dikirim melalui aplikasi pesan pribadi rawan tercecer, tertimpa saat revisi, serta tidak terdokumentasi dalam arsip terpusat yang terkendali.

Berdasarkan permasalahan tersebut, penulis merancang dan mengimplementasikan **Sistem Informasi Penerimaan Karyawan Baru Digital (E-PKB DSO)** berbasis web responsif (*mobile-first*) dengan arsitektur *3-tier serverless* (Vercel + Google Apps Script + Google Spreadsheet + Google Drive) dan dukungan *Progressive Web App* (PWA) khusus Admin HRD. Sistem ini mengotomatisasi pengisian 9 formulir PDF siap cetak (dengan ruang lega khusus tanda tangan basah) sekaligus memperkuat pengendalian internal dan keamanan data pelamar di PT Astra International Tbk – DSO Area Lampung.

### 1.2 Rumusan Masalah
1. Bagaimana merancang formulir web *mobile-first* 7 langkah yang seragam lintas sistem operasi (Android, iOS, Desktop) sehingga kandidat cukup mengisi data satu kali untuk menghasilkan 9 dokumen resmi PKB?
2. Bagaimana mengotomatisasi pengarsipan berkas lampiran terpisah di Google Drive dengan penamaan terstandar (`NAMA_POSISI_JENISDOKUMEN`) serta mendukung mekanisme revisi 24 jam tanpa menghapus berkas yang sudah tersimpan?
3. Bagaimana membangun Portal Admin HRD berbasis web & PWA yang mendukung pemantauan status pelamar, pengisian data internal perusahaan (termasuk Gaji Pokok dan Terbilang otomatis), pengiriman undangan WhatsApp massal, serta unduh paket `.ZIP` secara *streaming* bebas *timeout*?
4. Bagaimana menerapkan kontrol keamanan berlapis (*defense-in-depth*) untuk melindungi database Google Spreadsheet dan arsip Google Drive dari akses tidak sah, *brute-force*, *formula injection*, dan kebocoran data sensitif?

### 1.3 Batasan Masalah
1. Cakupan sistem terbatas pada tahapan administrasi Penerimaan Karyawan Baru (PKB) pasca-seleksi hingga pencetakan berkas HRD, tidak mencakup tes psikologi daring maupun sistem *payroll* bulanan.
2. Penyimpanan data terstruktur menggunakan Google Spreadsheet (`DB_KANDIDAT`, `REVISION_TOKENS`, dan 9 sheet templat master) serta penyimpanan berkas menggunakan Google Drive resmi HRD dengan batas 5 MB per file (`PDF`, `JPG`, `PNG`).
3. Penandatanganan formulir cetak dilakukan secara **tanda tangan basah (langsung)** oleh kandidat saat verifikasi fisik di kantor HRD DSO Area Lampung, sehingga kanvas tanda tangan digital ditiadakan dan seluruh PDF disiapkan dengan ruang tanda tangan kosong yang lega.
4. Akses Portal Admin HRD (`/hrd-portal`) menggunakan autentikasi PIN terverifikasi server dengan token sesi HMAC-SHA256 berdurasi 8 jam.

### 1.4 Tujuan Kegiatan PKL
1. Menganalisis alur administrasi PKB, kelengkapan data kepegawaian, perpajakan (NPWP/NIK & status tanggungan), serta pengendalian internal dokumen pada PT Astra International Tbk – DSO Area Lampung.
2. Membangun dan mengimplementasikan aplikasi **E-PKB Digital Recruitment Portal** (Portal Kandidat & Portal Admin HRD PWA) yang terintegrasi otomatis dengan 9 templat formulir PDF perusahaan.
3. Melakukan pengujian fungsional (*Black-Box Testing*), pengujian responsivitas lintas perangkat, serta audit dan penguatan keamanan (*security hardening*) sebelum serah terima operasional ke tim HRD.

### 1.5 Manfaat Kegiatan PKL
- **Bagi PT Astra International Tbk – DSO Area Lampung:** Mempercepat proses administrasi PKB, menyeragamkan arsip digital kandidat, meminimalkan kesalahan input data *payroll*/pajak/BPJS, serta meningkatkan keamanan dan kerahasiaan data pribadi pelamar.
- **Bagi Politeknik Negeri Lampung (Polinela):** Memperkuat sinergi pendidikan vokasi D4 Akuntansi Perpajakan dengan dunia industri dalam penerapan digitalisasi sistem informasi akuntansi, administrasi perpajakan karyawan, dan pengendalian internal.
- **Bagi Penulis:** Memperoleh pengalaman praktis dalam menganalisis proses bisnis korporasi, merancang sistem informasi *end-to-end*, menerapkan prinsip pengendalian internal/audit data, serta menyusun dokumentasi teknis dan serah terima profesional.

### 1.6 Sistematika Penulisan
Laporan PKL ini disusun dalam lima bab: **BAB I Pendahuluan** (latar belakang, rumusan, batasan, tujuan, manfaat, sistematika); **BAB II Gambaran Umum Instansi dan Landasan Teori** (profil DSO Area Lampung, alur bisnis HRD/Payroll/Perpajakan, serta teori teknologi & akuntansi perpajakan); **BAB III Analisis dan Perancangan Sistem** (sistem berjalan vs usulan, pemodelan UML/Mermaid, skema basis data, keamanan & RBAC, desain UI/UX); **BAB IV Implementasi dan Pengujian Sistem** (lingkungan pengembangan, kode inti, tampilan aplikasi, pengujian *Black-Box*, evaluasi kinerja); serta **BAB V Penutup** (kesimpulan dan saran), diikuti **Daftar Pustaka** dan **Lampiran**.

---

## BAB II GAMBARAN UMUM INSTANSI DAN LANDASAN TEORI

### 2.1 Profil dan Struktur Operasional PT Astra International Tbk – DSO Area Lampung
**PT Astra International Tbk** merupakan perusahaan nasional terkemuka di Indonesia yang berdiri sejak tahun 1957 dengan pilar bisnis utama pada sektor otomotif, jasa keuangan, alat berat dan pertambangan, agribisnis, infrastruktur dan logistik, teknologi informasi, serta properti.

**Daihatsu Sales Operation (DSO)** adalah unit operasi resmi distribusi, penjualan, dan layanan purna jual kendaraan merek Daihatsu di bawah PT Astra International Tbk. Pada **Area Lampung**, operasional cabang mencakup fungsi terpadu **3S (*Sales, Service, Sparepart*)** yang didukung oleh divisi administrasi cabang (*Administration / ADH*), keuangan & akuntansi (*Finance & Accounting*), *General Affairs* (GA), serta *Human Resources* (HRD) yang menangani penerimaan karyawan baru, pemeliharaan data kepegawaian, dan kepatuhan administrasi ketenagakerjaan. Seluruh karyawan menjalankan nilai budaya perusahaan **Catur Dharma Astra**.

### 2.2 Alur Bisnis Unit Terkait (HRD, Administrasi Kepegawaian, Payroll & Perpajakan)
Proses Penerimaan Karyawan Baru (PKB) di unit HRD & Administrasi DSO Area Lampung merupakan titik hulu (*upstream*) yang langsung memengaruhi keakuratan data unit **Finance, Payroll, dan Perpajakan**:
1. **Validasi Identitas & Perpajakan Karyawan Baru:** Pengumpulan NIK (16 digit, yang kini terintegrasi sebagai NPWP format baru sesuai PMK 112/PMK.03/2022), NPWP (jika sudah diterbitkan), serta Kartu Keluarga (status pernikahan dan jumlah tanggungan anak) menjadi dasar penentuan status **Penghasilan Tidak Kena Pajak (PTKP)** dalam pemotongan **PPh Pasal 21**.
2. **Pendaftaran Rekening Penggajian & Akuntabilitas Kas:** Pengumpulan nomor rekening penggajian **Bank Saqu** beserta *Surat Pernyataan Nomor Rekening* memastikan transfer gaji tepat sasaran, sementara *Surat Pernyataan Setor Uang* (khusus posisi *Sales* dan *Kasir/Cashier*) berfungsi sebagai instrumen pengendalian internal penerimaan kas perusahaan.
3. **Kepesertaan Jaminan Sosial & Pensiun:** Data keluarga, golongan darah, faskes Mobile JKN, TMT kerja, status pegawai, serta Gaji Pokok (beserta ejaan terbilang) digunakan untuk mendaftarkan karyawan pada **Dana Pensiun Astra (DPA)**, **BPJS Ketenagakerjaan**, dan **BPJS Kesehatan** yang iurannya menjadi komponen pengurang/penambah dalam perhitungan *payroll* dan PPh Pasal 21.

### 2.3 Landasan Teori Teknologi, Akuntansi Perpajakan, dan Pengendalian Internal
1. **Sistem Informasi Rekrutmen Digital (*E-Recruitment*):** Pemanfaatan aplikasi web untuk mengotomatisasi pengumpulan data kandidat, verifikasi kelengkapan dokumen, dan pembuatan formulir administrasi kepegawaian secara terpusat.
2. **Arsitektur 3-Tier Serverless & Security Proxy:** Pemisahan *Presentation Layer* (browser), *Security Gateway* (Vercel Serverless Function `api/proxy.js`), dan *Backend/Storage Layer* (Google Apps Script, Google Sheets, Google Drive). Pola *Security Proxy* memastikan kredensial rahasia (`GAS_WEBAPP_URL`, `API_SECRET_KEY`, `ADMIN_PIN`) tidak pernah terekspos ke klien publik.
3. **Progressive Web Application (PWA):** Aplikasi web yang dilengkapi `hrd-manifest.webmanifest` dan Service Worker (`sw-hrd.js`) agar Portal Admin HRD dapat diinstal layaknya aplikasi native di desktop maupun smartphone, dengan kebijakan *Network-Only* pada endpoint `/api/*` demi keamanan data PII.
4. **Kepatuhan Perpajakan PPh Pasal 21 & Pengendalian Internal (COSO Framework):** Dalam perspektif akuntansi perpajakan dan sistem informasi akuntansi, validasi masukan (*input control*) seperti format NIK 16 digit, No. KK 16 digit, normalisasi nomor rekening, pencegahan duplikasi data (*LockService*), serta jejak audit (*audit trail* berupa `Timestamp_Display`, `Updated_At`, status siklus hidup, dan *single-use revision token*) merupakan bagian esensial dari aktivitas pengendalian (*control activities*) untuk menjamin integritas data *master* karyawan sebelum masuk ke siklus *payroll* dan pelaporan pajak.
5. **Keamanan Aplikasi Web (OWASP):** Meliputi autentikasi berbasis token **HMAC-SHA256** dengan `crypto.timingSafeEqual()`, *rate limiting* anti *brute-force*, validasi *magic bytes* file, proteksi *Arbitrary File Read*, sanitasi *Spreadsheet Formula Injection*, *HTML escaping* anti-XSS, serta *HTTP Security Headers* (`X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, `HSTS`).

---

## BAB III ANALISIS DAN PERANCANGAN SISTEM

### 3.1 Perbandingan Sistem Berjalan dan Sistem Usulan

**Tabel 3.1** Perbandingan Proses Administrasi PKB Sistem Berjalan vs Sistem Usulan

| Dimensi Evaluasi | Sistem Berjalan (Manual) | Sistem Usulan (E-PKB DSO v2.3) |
| :--- | :--- | :--- |
| **Pengisian Formulir Kandidat** | Mengisi 7–8 formulir kertas/Excel secara berulang (±45–60 menit). | Mengisi 1× melalui wizard web 7 langkah (*mobile-first*, ±10–15 menit). |
| **Keseragaman Data Pajak & Keluarga** | Rawan beda penulisan NIK, status tanggungan/PTKP, dan ejaan antar-dokumen. | Validasi otomatis 16 digit NIK/KK, huruf cetak KAPITAL, sinkron ke seluruh 9 PDF. |
| **Pengumpulan & Penamaan Berkas** | Dikirim via chat WhatsApp, terkompresi, dan dinamai manual satu per satu. | Unggah terpisah *chunked* (≤ 5 MB), cek *magic bytes*, auto-rename `NAMA_POSISI_DOC`. |
| **Penanganan Revisi & NPWP Menyusul** | Kirim ulang manual via chat, berisiko menimpa berkas lama. | Link revisi 24 jam (1× pakai); berkas lama tetap tersimpan (`✓ Tersimpan`); NPWP fleksibel opsional. |
| **Pengisian Data Internal HRD** | HRD mengetik ulang NPK, PT, Unit Kerja, Gaji & Terbilang di tiap sheet Excel. | Input 1× di Side Drawer HRD (Terbilang otomatis), langsung terpetakan ke DPA/PDK/BPJS. |
| **Pencetakan & Tanda Tangan** | Cetak manual per sheet, kerap terpotong halaman. | 1 klik *Streaming* `.ZIP` berisi 9 PDF A4 rapi dengan ruang lega khusus **TTD basah**. |
| **Keamanan & Privasi Data PII** | Tersebar di perangkat pribadi tanpa kontrol akses. | Proxy HMAC-SHA256, rate limit, *privacy masking* di layar HRD, dan arsip Drive privat. |

### 3.2 Pemodelan Sistem

#### A. Use Case Diagram

```mermaid
flowchart LR
    K(["Kandidat Baru"])
    KR(["Kandidat Revisi\n(Token 24 Jam)"])
    HR(["Admin HRD\n(PIN + HMAC)"])

    subgraph Sys["Sistem E-PKB Digital Recruitment Portal DSO"]
        UC1(("Isi Formulir 7 Langkah\n& Simpan Draft 24 Jam"))
        UC2(("Unggah Berkas Terpisah\n(Chunked + Magic Bytes)"))
        UC3(("Buka Link Revisi &\nPerbaiki Data/Berkas"))
        UC4(("Login PIN HRD\n(Rate Limit 5x/15m)"))
        UC5(("Monitor KPI, Cari, Filter\n& Privacy Masking"))
        UC6(("Verifikasi Berkas Drive &\nIsi Data Internal HRD"))
        UC7(("Terbitkan Link Revisi 24 Jam\n& Kirim WA Massal"))
        UC8(("Unduh Paket .ZIP Streaming\n(9 PDF + Lampiran Asli)"))
    end

    K --> UC1
    K --> UC2
    KR --> UC3
    KR --> UC2
    HR --> UC4
    HR --> UC5
    HR --> UC6
    HR --> UC7
    HR --> UC8
```

> **[REMINDER DIAGRAM — PIC: TIM UI/TEKNIS]**
> - **Nomor & Judul:** Gambar 3.1 Use Case Diagram Sistem E-PKB DSO Area Lampung
> - **Instruksi:** Render kode Mermaid di atas menjadi gambar PNG menggunakan Mermaid Live Editor.

#### B. Activity Diagram (Alur Administrasi PKB Digital)

```mermaid
flowchart TD
    A["HRD Kirim Undangan WA\n(Link Form + Pengingat PDF & Berkas Fisik)"] --> B["Kandidat Buka Portal (/)\n& Baca Daftar Persiapan Langkah 1"]
    B --> C["Kandidat Isi Langkah 2–7\n(Identitas, Keluarga, Pendidikan, Kerja, Bank Saqu, BPJS)"]
    C --> D["Unggah Berkas Terpisah (<= 5 MB)\n& Centang Pernyataan TTD Basah"]
    D --> E{"Validasi Server:\nNIK Unik & Magic Bytes Sah?"}
    E -- "Tidak" --> F["Tolak Request & Tampilkan\nPesan Error yang Jelas"]
    F --> C
    E -- "Ya" --> G["Simpan DB_KANDIDAT (Status: Baru Masuk)\n& Arsip Drive NAMA_POSISI_DOC"]
    G --> H{"Verifikasi Admin HRD\ndi /hrd-portal"}
    H -- "Perlu Perbaikan / NPWP Menyusul" --> I["Terbitkan Link Revisi 24 Jam\n(Status: Perlu Revisi)"]
    I --> C
    H -- "Berkas Lengkap" --> J["HRD Lengkapi Data Internal\n(NPK, PT, Unit Kerja, Gaji + Terbilang)\nStatus: Siap Cetak"]
    J --> K["Unduh Paket .ZIP Streaming\n(Status: Sudah Diunduh)"]
    K --> L["Cetak 9 PDF & Tanda Tangan Basah\nSaat Verifikasi Berkas Fisik"]
```

> **[REMINDER DIAGRAM — PIC: TIM UI/TEKNIS]**
> - **Nomor & Judul:** Gambar 3.2 Activity Diagram Alur Administrasi Penerimaan Karyawan Baru Digital
> - **Instruksi:** Render kode Mermaid di atas menjadi gambar PNG menggunakan Mermaid Live Editor.

#### C. Sequence Diagram (Chunked Upload, Submit & Streaming ZIP)

```mermaid
sequenceDiagram
    participant K as Portal Kandidat
    participant H as Portal Admin HRD
    participant P as Vercel /api/proxy.js
    participant G as Apps Script (Code.gs)
    participant D as Sheet & Drive

    Note over K,D: Alur 1 — Chunked Upload & Submit Kandidat
    K->>P: beginUpload & uploadChunk (<= 1.5 MB/chunk)
    P->>G: Forward + API_SECRET_KEY
    G->>D: Simpan sementara di _TEMP_UPLOADS (TTL 2 jam)
    K->>P: submitCandidate (data, uploads, revisionToken?)
    P->>G: Forward + API_SECRET_KEY
    G->>G: LockService + Cek Duplikat NIK + Cek Magic Bytes
    G->>D: Simpan/Merge DB_KANDIDAT & Arsip Permanen Drive
    G-->>K: { ok: true, id: "PKB_..." }

    Note over H,D: Alur 2 — Streaming ZIP Export oleh Admin HRD
    H->>P: prepareTemplateExport (candidateId) + x-admin-token
    P->>G: Validasi HMAC -> Forward + API_SECRET_KEY
    G->>D: Salin Master -> Isi 9 Sheet -> Flush
    G-->>H: { tempSpreadsheetId, sheets[], attachmentFiles[] }
    loop Setiap Sheet (01 s/d 08b)
        H->>P: exportTemplateSheet (gid, sheetName)
        P->>G: Export PDF A4 (Margin & Ruang TTD Basah)
        G-->>H: { name, base64 }
    end
    loop Setiap Lampiran Asli
        H->>P: downloadAttachmentChunk (fileId, offset)
        P->>G: Verifikasi isRegisteredCandidateFileId_ -> Baca Byte
        G-->>H: { chunk }
    end
    H->>P: cleanupTemplateExport (tempSpreadsheetId, markDownloaded=true)
    P->>G: Hapus temp spreadsheet & Status -> "Sudah Diunduh"
```

> **[REMINDER DIAGRAM — PIC: TIM UI/TEKNIS]**
> - **Nomor & Judul:** Gambar 3.3 Sequence Diagram Unggah Berkas Chunked dan Ekspor Paket ZIP Streaming
> - **Instruksi:** Render kode Mermaid di atas menjadi gambar PNG menggunakan Mermaid Live Editor.

### 3.3 Perancangan Basis Data

**Tabel 3.2** Spesifikasi Kolom Sheet `DB_KANDIDAT` (13 Kolom)

| Kol | Nama Kolom | Tipe Data | Constraint / Format | Fungsi |
| :---: | :--- | :--- | :--- | :--- |
| 1 | `ID` | String | Primary Key, `PKB_<ts>_<8char>` | Identitas unik pelamar berbasis SHA-256. |
| 2 | `Timestamp_Display` | String | Prefiks `'`, `dd/MM/yyyy HH:mm` WIB | Waktu pendaftaran untuk tampilan cepat. |
| 3 | `ISO_Timestamp` | String | ISO-8601 | Acuan sorting & filter tanggal HRD. |
| 4 | `Updated_At` | String | Prefiks `'`, `dd/MM/yyyy HH:mm` WIB | Jejak audit waktu pembaruan terakhir. |
| 5 | `Status` | Enum | `Baru Masuk` \| `Perlu Revisi` \| `Siap Cetak` \| `Sudah Diunduh` | Status proses administrasi PKB. |
| 6 | `NIK` | String | Unique, 16 digit, Prefiks `'` | Identitas kependudukan & basis validasi anti-duplikat. |
| 7 | `Nama` | String | UPPERCASE, `safeSheetValue_()` | Nama lengkap pelamar (aman dari *formula injection*). |
| 8 | `Posisi` | String | NOT NULL, `safeSheetValue_()` | Posisi dilamar (standar atau bebas). |
| 9 | `No_HP` | String | Prefiks `'`, maks. 13 digit | Kontak WhatsApp pelamar. |
| 10 | `Rekening_Saqu` | String | Prefiks `'` | Nomor rekening penggajian Bank Saqu. |
| 11 | `Drive_Files_JSON` | JSON | `{ [docKey]: { fileId, fileName, mimeType, size } }` | Peta lampiran resmi & *allowlist* keamanan unduh Drive. |
| 12 | `JSON_Payload` | JSON | Objek seluruh jawaban 7 langkah | Sumber pemetaan 9 PDF & pre-fill revisi. |
| 13 | `HRD_JSON` | JSON | Default `'{}'` | Data internal HRD (`namaPt`, `kodePt`, `npk`, `statusPegawai`, `unitKerja`, `kodeUnit`, `noTes`, `noFormPdk`, `tglMasuk`, `tglDpa`, `gajiDpa`, `gajiTerbilang`). |

**Tabel 3.3** Spesifikasi Kolom Sheet `REVISION_TOKENS` (6 Kolom)

| Kol | Nama Kolom | Tipe Data | Constraint / Format | Fungsi |
| :---: | :--- | :--- | :--- | :--- |
| 1 | `Token` | String | Primary Key, 32 karakter (UUIDv4 + SHA-256) | Kunci unik tautan revisi `/?revisi=<Token>`. |
| 2 | `Candidate_ID` | String | Foreign Key → `DB_KANDIDAT.ID` | Relasi ke baris kandidat. |
| 3 | `NIK` | String | Prefiks `'`, 16 digit | Jejak audit NIK saat token dibuat. |
| 4 | `Created_At` | String | `dd/MM/yyyy HH:mm` WIB | Waktu penerbitan token. |
| 5 | `Expires_At` | Number | Epoch ms (`Created + 24 jam`) | Validasi kedaluwarsa 24 jam. |
| 6 | `Used` | Boolean | `FALSE` → `TRUE` | Penanda sekali pakai (*single-use*). |

**Tabel 3.4** Pemetaan 9 Sheet Templat Master PKB DSO dan Ruang Tanda Tangan Basah

| No | Sheet Templat Master | Nama Output PDF | Ruang TTD Basah & Karakteristik Utama |
| :---: | :--- | :--- | :--- |
| 1 | `List Kelengkapan` | `01_List_Kelengkapan.pdf` | Ceklis berkas fisik & digital cabang. |
| 2 | `FLK` | `02_FLK.pdf` | 3 halaman; ceklis `✓` di dalam kotak; hobi di `A94:AD95`; ruang TTD baris `136–139` (`84px`). |
| 3 | `No.Rekening` | `03_No_Rekening.pdf` | Rekening Bank Saqu; ruang TTD baris `45–48` (`84px`). |
| 4 | `S Setor Uang (SLS,CASHIER)` | `04_Surat_Setor_Uang.pdf` | Khusus Sales/Kasir/Cashier; layout A4 simetris (`A:C`), Times New Roman `12pt`; ruang TTD `76px`. |
| 5 | `DPA` | `05_DPA.pdf` | 1 halaman; kotak tanggal 2-kolom; Gaji + Terbilang HRD; Ahli Waris KK tanpa diri sendiri; ruang TTD `82px`. |
| 6 | `PDK` | `06_PDK.pdf` | 1 halaman; bersih dari kotak pensiun kanan; NPK HRD; Ahli Waris KK tanpa diri sendiri; ruang TTD `70px`. |
| 7 | `BPJS Ketenagakerjaan` | `07_BPJS_Ketenagakerjaan.pdf` | 1 halaman; Unit Kerja HRD; Gelar; lingkaran `○` utuh; email auto-kotak hingga 45 char; kotak TTD bersih. |
| 8 | `BPJS Kesehatan Hal 1` | `08a_BPJS_Kesehatan_Hal_1.pdf` | 1 halaman; No. KK & NIK terpisah; No. HP 12–13 digit auto-kotak; Instansi/Status/TMT/Gaji dari HRD. |
| 9 | `BPJS Kesehatan Hal 2` | `08b_BPJS_Kesehatan_Hal_2.pdf` | 1 halaman; Faskes JKN; TTL Pasangan & Anak 1–3 presisi melewati `-`; ruang TTD `74px`. |

### 3.4 Perancangan Keamanan dan Hak Akses (RBAC)

**Tabel 3.5** Matriks Hak Akses (RBAC) Berdasarkan Endpoint `/api/proxy.js`

| Kategori Aksi | Daftar Action API | Kandidat | Admin HRD | Kontrol Keamanan |
| :--- | :--- | :---: | :---: | :--- |
| **Autentikasi HRD** | `adminLogin`, `verifySession` | ❌ | ✅ | `timingSafeEqual`, Rate Limit 5× gagal / 15 menit (HTTP `429`), jeda 350 ms, token HMAC-SHA256 8 jam di `sessionStorage`. |
| **Publik Kandidat** | `beginUpload`, `uploadChunk`, `submitCandidate`, `getRevision` | ✅ | ❌ | Batas 5 MB & 8 chunk, validasi *magic bytes*, auto-cleanup temp > 2 jam, `LockService`, token revisi SHA-256 24 jam (1× pakai). |
| **Terproteksi HRD** | `listCandidates`, `createRevisionLink`, `updateHrdData`, `prepareTemplateExport`, `exportTemplateSheet`, `cleanupTemplateExport`, `generateSingleZip`, `downloadAttachmentChunk` | ❌ | ✅ | Wajib header `x-admin-token` valid + `API_SECRET_KEY` fail-closed di Apps Script + validasi `isRegisteredCandidateFileId_()` anti *Arbitrary Drive File Read*. |

Selain itu, `vercel.json` menerapkan header keamanan global (`X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, `Permissions-Policy`, dan `Strict-Transport-Security`), sementara seluruh output HTML di frontend disanitasi dengan `escapeHtml()` dan input Spreadsheet disanitasi dengan `safeSheetValue_()`.

### 3.5 Perancangan Antarmuka (UI/UX)
- **Identitas Corporate Konsisten:** Mempertahankan warna biru Astra (`#0754c7` / `#10254b`), aksen merah Daihatsu, logo resmi **Astra International** dan **Daihatsu Sales Operation (DSO)**, serta tipografi bersih.
- **Komponen Lintas OS Seragam:** Mengganti seluruh `<select>` dan `<input type="date">` bawaan perangkat dengan `custom-controls.js` serta mengganti 100% pop-up `alert`/`confirm`/`prompt` dengan komponen native `<dialog class="app-dialog">` (`app-dialog.js`).
- **Responsivitas Mobile-First & Enterprise Desktop:** Portal Kandidat optimal di smartphone (`320px–480px`), sementara Portal HRD menyajikan *Enterprise Data Table* (*sticky header/candidate/actions*) di Desktop dan *Compact Expandable Cards* + *bottom-sheet filter* di Mobile, dilengkapi tombol **Privasi Aktif** (*masking* NIK & Rekening Bank Saqu).

---

## BAB IV IMPLEMENTASI DAN PENGUJIAN SISTEM

### 4.1 Lingkungan Pengembangan
- **Editor & Version Control:** Visual Studio Code, Git, dan GitHub (file backend `Code.gs` dan `.env*` dikecualikan secara ketat pada `.gitignore`).
- **Frontend & PWA:** HTML5, CSS3 (*Design Tokens*), Vanilla JavaScript ES Modules, JSZip, `hrd-manifest.webmanifest`, dan Service Worker `sw-hrd.js` (`epkb-hrd-shell-v2.26`).
- **Middleware & Hosting:** Vercel Static Hosting + Vercel Serverless Function Node.js (`api/proxy.js`, `maxDuration: 60s`).
- **Backend & Penyimpanan:** Google Apps Script (`Code.gs`), Google Spreadsheet Master (`Kelengkapan PKB DSO`), dan Google Drive (`E-PKB_Lampiran_Kandidat`).

### 4.2 Implementasi Backend, Security Proxy, dan Basis Data
Lapisan keamanan dan logika inti sistem diimplementasikan pada tiga komponen utama:
1. **Gerbang Autentikasi & Rate Limiting (`api/proxy.js`):** Menangani `adminLogin` dengan *sliding-window rate limiter* per IP (5× salah/15 menit → HTTP `429`), penandatanganan token sesi HMAC-SHA256 berdurasi 8 jam, pemisahan whitelist `PUBLIC_ACTIONS` vs `PROTECTED_ACTIONS`, serta penyisipan `API_SECRET_KEY` saat meneruskan request ke Google Apps Script.

> **[REMINDER SCREENSHOT KODE — PIC: TIM HARDCODE]**
> - **Nomor & Judul:** Gambar 4.1 Implementasi Kode Validasi Login Admin HRD, Rate Limiting & HMAC-SHA256
> - **File & Fungsi Target:** Buka file `api/proxy.js`, cari fungsi `checkLoginRateLimit()`, `signSessionToken()`, dan blok `if (action === 'adminLogin')` (pada bagian komentar `1. Login Admin HRD`), lalu ambil screenshot rapi menggunakan CodeSnap.

2. **Penguncian Konkurensi, Anti-Duplikat NIK & Merge Revisi (`Code.gs`):** Fungsi `handleSubmitCandidate()` menggunakan `LockService.getScriptLock()` untuk mencegah *race condition*, mengecek `findCandidateRowByNik()` agar tidak terjadi duplikasi NIK maupun pembajakan NIK saat revisi, menyatukan berkas lama dengan berkas baru pada mode revisi, dan menuliskan nilai ter-sanitasi (`safeSheetValue_()`) ke `DB_KANDIDAT`.

> **[REMINDER SCREENSHOT KODE — PIC: TIM HARDCODE]**
> - **Nomor & Judul:** Gambar 4.2 Implementasi Kode Penguncian Konkurensi (`LockService`), Anti-Duplikat NIK & Merge Revisi
> - **File & Fungsi Target:** Buka file `Code.gs`, cari fungsi `handleSubmitCandidate(body)` (pada bagian komentar `2. SUBMIT CANDIDATE`), lalu ambil screenshot rapi menggunakan CodeSnap.

3. **Proteksi *Arbitrary Google Drive File Read* (`Code.gs`):** Fungsi `isRegisteredCandidateFileId_()` memvalidasi format regex `fileId` dan mencocokkannya dengan seluruh catatan kolom 11 (`Drive_Files_JSON`) pada `DB_KANDIDAT` sebelum `handleDownloadAttachmentChunk()` diizinkan membaca biner berkas.

> **[REMINDER SCREENSHOT KODE — PIC: TIM HARDCODE]**
> - **Nomor & Judul:** Gambar 4.3 Implementasi Kode Proteksi Arbitrary Google Drive File Read
> - **File & Fungsi Target:** Buka file `Code.gs`, cari fungsi `isRegisteredCandidateFileId_(fileId)` dan `handleDownloadAttachmentChunk(body)` (pada bagian akhir file `Code.gs`), lalu ambil screenshot rapi menggunakan CodeSnap.

4. **Orkestrator *Streaming* Export PDF & ZIP (`src/hrd/zip-exporter.js`):** Menjalankan rangkaian `prepareTemplateExport` → loop `exportTemplateSheet` → `downloadAttachmentChunk` (1,5 MB/potongan) → `cleanupTemplateExport` lengkap dengan *auto-retry* error transient dan perakitan JSZip di sisi browser admin.

> **[REMINDER SCREENSHOT KODE — PIC: TIM HARDCODE]**
> - **Nomor & Judul:** Gambar 4.4 Implementasi Kode Orkestrator Streaming PDF & Perakitan ZIP Sisi Klien
> - **File & Fungsi Target:** Buka file `src/hrd/zip-exporter.js`, cari fungsi `downloadFileByChunks()` dan `fetchCandidateArchiveFiles()` (pada bagian komentar `Mengambil seluruh file milik 1 kandidat`), lalu ambil screenshot rapi menggunakan CodeSnap.

### 4.3 Implementasi Antarmuka dan Fitur Utama
1. **Portal Kandidat (`/`):** Menampilkan 7 langkah terstruktur mulai dari daftar persiapan scan PDF & pengingat berkas fisik asli, pengisian biodata dengan validasi 16 digit NIK/No. KK dan pemilih tanggal custom, pengisian keluarga & pendidikan dinamis, hingga unggah berkas terpisah (NPWP opsional, mode revisi `✓ Tersimpan`, tanpa kanvas TTD digital demi TTD basah).

> **[REMINDER SCREENSHOT UI — PIC: TIM UI]**
> - **Nomor & Judul:** Gambar 4.5 Tampilan Portal Kandidat Langkah 1 (Persiapan Pengisian & Pengingat Berkas Fisik/PDF)
> - **Instruksi:** Buka aplikasi live -> navigasi ke halaman `/` (Langkah 1 Persiapan Pengisian) -> ambil tangkapan layar penuh halaman tersebut.

> **[REMINDER SCREENSHOT UI — PIC: TIM UI]**
> - **Nomor & Judul:** Gambar 4.6 Tampilan Portal Kandidat Langkah 2 & Langkah 7 (Identitas NIK/KK & Unggah Berkas Terpisah)
> - **Instruksi:** Buka aplikasi live -> navigasi ke halaman `/` Langkah 2 (tampilkan validasi 16 digit NIK/KK) dan Langkah 7 (tampilkan kartu unggah berkas terpisah tanpa TTD digital) -> ambil tangkapan layar penuh halaman tersebut.

2. **Portal Admin HRD Enterprise & PWA (`/hrd-portal`):** Menyajikan 4 kartu KPI filter status, tabel enterprise dengan kolom *sticky*, mode **Privasi Aktif** (*masking* NIK & Bank Saqu), Side Drawer 4 tab (termasuk form Data Internal HRD dengan generator **Terbilang Rupiah** otomatis), modal WhatsApp massal, serta dialog konfirmasi corporate berbasis native `<dialog>`.

> **[REMINDER SCREENSHOT UI — PIC: TIM UI]**
> - **Nomor & Judul:** Gambar 4.7 Tampilan Dashboard Enterprise Portal Admin HRD (KPI, Tabel Sticky & Mode Privasi Aktif)
> - **Instruksi:** Buka aplikasi live -> navigasi ke halaman `/hrd-portal` (setelah login PIN HRD dengan toggle `Privasi Aktif` menyala) -> ambil tangkapan layar penuh halaman tersebut.

> **[REMINDER SCREENSHOT UI — PIC: TIM UI]**
> - **Nomor & Judul:** Gambar 4.8 Tampilan Side Drawer Data Internal HRD (Auto-Terbilang Gaji) & Dialog Corporate Native `<dialog>`
> - **Instruksi:** Buka aplikasi live -> navigasi ke `/hrd-portal` -> buka Side Drawer tab `HRD` (dengan Gaji & Terbilang terisi) dan uji dialog konfirmasi `Revisi` (`dialog.app-dialog`) -> ambil tangkapan layar penuh halaman tersebut.

### 4.4 Pengujian Sistem (*Black-Box Testing*)

**Tabel 4.1** Hasil Pengujian Fungsional dan Keamanan (*Black-Box Testing*)

| No | Skenario Uji | Masukan / Aksi | Hasil yang Diharapkan | Status |
| :---: | :--- | :--- | :--- | :---: |
| 1 | Validasi NIK & No. KK 16 Digit | Input < 16 digit atau huruf pada NIK/No. KK | Form menolak lanjut & menampilkan pesan kesalahan | **Lulus** |
| 2 | Posisi Bebas (`Lainnya`) | Pilih `Lainnya`, isi `Cashier`, submit | Tersimpan `Cashier` & `04_Surat_Setor_Uang.pdf` ikut tercetak | **Lulus** |
| 3 | Validasi *Magic Bytes* File | Upload file non-PDF yang diubah ekstensi `.pdf` | Ditolak di browser (`pdf-uploader.js`) & backend (`Code.gs`) | **Lulus** |
| 4 | Daftar Tanpa NPWP & TTD Digital | Kosongkan nomor/file NPWP, klik Simpan & Kirim | Berhasil submit; seluruh PDF menyisakan ruang lega TTD basah | **Lulus** |
| 5 | Pencegahan Duplikasi NIK | Submit dua kali menggunakan NIK yang sama | Ditolak dengan pesan generik tanpa membocorkan data lama | **Lulus** |
| 6 | Rate Limit Login HRD | Input `ADMIN_PIN` salah 5× berturut-turut | Percobaan ke-6 ditolak HTTP `429` selama 15 menit | **Lulus** |
| 7 | Proteksi Arbitrary Drive Read | Panggil `downloadAttachmentChunk` dengan `fileId` asing | Ditolak oleh `isRegisteredCandidateFileId_()` | **Lulus** |
| 8 | Mode Revisi 24 Jam (Cerdas) | Buka `/?revisi=...`, ubah 1 data tanpa upload ulang | Berkas lama tampil `✓ Tersimpan` & tetap utuh setelah submit | **Lulus** |
| 9 | Data HRD & Auto-Terbilang | Input Gaji `4.500.000`, NPK, PT, Status Pegawai | Terbilang otomatis `EMPAT JUTA LIMA RATUS RIBU RUPIAH`, status `Siap Cetak` | **Lulus** |
| 10 | Streaming ZIP Satuan & Bulk | Klik `⬇ .ZIP` & `Bulk ZIP` pada kandidat lengkap | Unduh `NAMA_POSISI.zip` berisi 9 PDF rapi + `00_Berkas_Kandidat/` | **Lulus** |
| 11 | Dialog Corporate & Responsivitas | Uji Hapus Draft, Revisi, & layar `360px`–`1920px` | Seluruh pop-up memakai `<dialog>` corporate, 0 *horizontal overflow* | **Lulus** |

### 4.5 Evaluasi Perbandingan Kinerja Sebelum dan Sesudah Implementasi

**Tabel 4.2** Evaluasi Perbandingan Kinerja Sebelum dan Sesudah Implementasi E-PKB DSO

| Indikator Kinerja | Sebelum Implementasi (Manual) | Sesudah Implementasi (E-PKB DSO) | Dampak Peningkatan |
| :--- | :--- | :--- | :--- |
| **Waktu Pengisian Kandidat** | ±45–60 menit (tulis ulang di 7–8 formulir) | ±10–15 menit (isi 1× via smartphone/PC) | **~75% lebih cepat** |
| **Waktu Penyiapan Berkas HRD** | ±25–35 menit/kandidat (cek, rename, ketik Excel) | ±2–3 menit/kandidat (verifikasi + 1 klik `.ZIP`) | **~90% lebih efisien** |
| **Konsistensi Data Pajak & BPJS** | Sering terjadi *typo* NIK/status antar-formulir | 100% sinkron dari *single source of truth* | **Nol inkonsistensi** |
| **Kerapihan Arsip & Penamaan File** | File tercecer di chat WA, nama acak | Terstruktur `YYYY-MM/NAMA_POSISI_DOC` di Drive | **100% terstandar** |
| **Keamanan & Kontrol Akses PII** | Terbuka di galeri/chat tanpa audit | Proxy HMAC, rate limit, *privacy masking*, allowlist Drive | **Pengendalian internal kuat** |

---

## BAB V PENUTUP

### 5.1 Kesimpulan
1. Sistem **E-PKB Digital Recruitment Portal (E-PKB DSO)** telah berhasil dirancang, dibangun, diuji, dan diimplementasikan secara penuh untuk mendukung digitalisasi administrasi Penerimaan Karyawan Baru di **PT Astra International Tbk – Daihatsu Sales Operation (DSO) Area Lampung**.
2. Melalui pendekatan *single-entry* 7 langkah yang ramah perangkat mobile, data kandidat (termasuk identitas kependudukan/perpajakan NIK & No. KK, susunan keluarga/ahli waris, rekening Bank Saqu, dan Faskes JKN) otomatis terpetakan secara presisi ke seluruh 9 formulir PDF resmi perusahaan dengan ruang kosong lega khusus tanda tangan basah.
3. Portal Admin HRD berbasis enterprise & PWA mempercepat verifikasi berkas, pengisian kolom internal HRD (dengan generator terbilang gaji otomatis), penerbitan tautan revisi 24 jam tanpa menghapus berkas lama, pengiriman undangan WhatsApp massal, serta pengunduhan paket `.ZIP` secara *streaming* bebas *timeout*.
4. Seluruh aspek keamanan data pribadi (PII) telah diperkuat secara berlapis melalui Vercel Security Proxy (HMAC-SHA256 & *rate limiting*), *fail-closed secret*, *LockService*, validasi *magic bytes*, proteksi *Arbitrary Drive File Read*, sanitasi *Formula Injection*, dan *HTTP Security Headers*.

### 5.2 Saran Pengembangan Lanjutan
1. **Manajemen Kredensial & Rotasi Berkala:** Pada tahap operasional penuh, tim HRD disarankan mengganti `ADMIN_PIN` percobaan menggunakan kombinasi minimal 12 karakter (huruf besar, kecil, angka/NPK, dan simbol — tidak menggunakan NPK polos saja) serta melakukan rotasi PIN & `API_SECRET_KEY` setiap 3–6 bulan.
2. **Pencadangan Berkala (*Periodic Backup*):** Melakukan ekspor cadangan *database* `DB_KANDIDAT` dan arsip Google Drive `E-PKB_Lampiran_Kandidat` secara berkala per kuartal untuk keperluan audit kepegawaian dan perpajakan tahunan.
3. **Integrasi Lanjutan Skala Regional/Nasional:** Di masa mendatang, sistem dapat dikembangkan dengan autentikasi *Single Sign-On* (SSO) korporat Astra, pemisahan peran *multi-branch* (HRD Cabang vs HRD Area/Pusat), serta ekspor data tabular siap impor ke sistem *payroll* dan pelaporan PPh Pasal 21 (Coretax/e-Bupot).

---

## DAFTAR PUSTAKA

1. Committee of Sponsoring Organizations of the Treadway Commission (COSO). (2013). *Internal Control — Integrated Framework*. AICPA.
2. Google Developers. (2025). *Google Apps Script Documentation — SpreadsheetApp, DriveApp, and LockService Reference*. Diakses dari `https://developers.google.com/apps-script`
3. Kementerian Keuangan Republik Indonesia. (2022). *Peraturan Menteri Keuangan Nomor 112/PMK.03/2022 tentang Nomor Pokok Wajib Pajak bagi Wajib Pajak Orang Pribadi, Wajib Pajak Badan, dan Wajib Pajak Instansi Pemerintah*. Jakarta.
4. Mozilla Developer Network (MDN). (2025). *HTML Dialog Element, Progressive Web Apps (PWA), and Web Security Guidelines*. Diakses dari `https://developer.mozilla.org`
5. OWASP Foundation. (2025). *OWASP Top Ten Web Application Security Risks & API Security Top 10*. Diakses dari `https://owasp.org`
6. PT Astra International Tbk – Daihatsu Sales Operation. (2025). *Standar Kelengkapan Administrasi Penerimaan Karyawan Baru (PKB DSO)*. Dokumen Internal Perusahaan.
7. Romney, M. B., & Steinbart, P. J. (2021). *Accounting Information Systems* (15th ed.). Pearson Education.
8. Vercel Documentation. (2025). *Serverless Functions, Environment Variables, and HTTP Security Headers*. Diakses dari `https://vercel.com/docs`

---

## LAMPIRAN

### Lampiran 1 — Tabel Rekap Checklist Gambar & Screenshot Laporan PKL

**Tabel L.1** Rekap Checklist Gambar & Screenshot Laporan PKL

| No Gambar | Judul Gambar | PIC | Target File / Halaman / Fungsi yang Di-SS |
| :---: | :--- | :---: | :--- |
| Gambar 3.1 | Use Case Diagram Sistem E-PKB DSO Area Lampung | TIM UI/TEKNIS | Render kode Mermaid Bab 3.2 (Use Case) via Mermaid Live Editor |
| Gambar 3.2 | Activity Diagram Alur Administrasi Penerimaan Karyawan Baru Digital | TIM UI/TEKNIS | Render kode Mermaid Bab 3.2 (Activity) via Mermaid Live Editor |
| Gambar 3.3 | Sequence Diagram Unggah Berkas Chunked dan Ekspor Paket ZIP Streaming | TIM UI/TEKNIS | Render kode Mermaid Bab 3.2 (Sequence) via Mermaid Live Editor |
| Gambar 4.1 | Implementasi Kode Validasi Login Admin HRD, Rate Limiting & HMAC-SHA256 | TIM HARDCODE | `api/proxy.js` — `checkLoginRateLimit()`, `signSessionToken()`, blok `action === 'adminLogin'` |
| Gambar 4.2 | Implementasi Kode Penguncian Konkurensi (`LockService`), Anti-Duplikat NIK & Merge Revisi | TIM HARDCODE | `Code.gs` — `handleSubmitCandidate(body)` |
| Gambar 4.3 | Implementasi Kode Proteksi Arbitrary Google Drive File Read | TIM HARDCODE | `Code.gs` — `isRegisteredCandidateFileId_(fileId)` & `handleDownloadAttachmentChunk(body)` |
| Gambar 4.4 | Implementasi Kode Orkestrator Streaming PDF & Perakitan ZIP Sisi Klien | TIM HARDCODE | `src/hrd/zip-exporter.js` — `downloadFileByChunks()` & `fetchCandidateArchiveFiles()` |
| Gambar 4.5 | Tampilan Portal Kandidat Langkah 1 (Persiapan Pengisian & Pengingat Berkas Fisik/PDF) | TIM UI | Aplikasi live `/` — Langkah 1 Persiapan Pengisian |
| Gambar 4.6 | Tampilan Portal Kandidat Langkah 2 & Langkah 7 (Identitas NIK/KK & Unggah Berkas Terpisah) | TIM UI | Aplikasi live `/` — Langkah 2 (validasi 16 digit) & Langkah 7 (kartu unggah berkas) |
| Gambar 4.7 | Tampilan Dashboard Enterprise Portal Admin HRD (KPI, Tabel Sticky & Mode Privasi Aktif) | TIM UI | Aplikasi live `/hrd-portal` — Dashboard utama dengan `Privasi Aktif` |
| Gambar 4.8 | Tampilan Side Drawer Data Internal HRD (Auto-Terbilang Gaji) & Dialog Corporate Native `<dialog>` | TIM UI | Aplikasi live `/hrd-portal` — Side Drawer tab `HRD` & dialog konfirmasi `Revisi` |
