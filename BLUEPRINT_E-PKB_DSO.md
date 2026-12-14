# Blueprint Teknis & Panduan Pembuatan Proyek (End-to-End)
# E-PKB Digital Recruitment Portal — PT Astra International Tbk (DSO)

Dokumen ini merupakan cetak biru (*blueprint*) arsitektur dan panduan teknis langkah demi langkah untuk membangun, mengonfigurasi, mengamankan, dan men-deploy sistem **E-PKB Digital Recruitment Portal** dari awal hingga siap digunakan di lingkungan produksi.

---

## 1. Gambaran Arsitektur Sistem (*System Architecture*)

Sistem menggunakan arsitektur **3-Tier Serverless Zero-Cost Enterprise**:
1. **Presentation Layer (Frontend — Vercel Static Hosting):** HTML5 + Vanilla ES Modules + CSS Design Tokens (`index.html` untuk Kandidat, `hrd-portal.html` + `sw-hrd.js` PWA untuk Admin HRD). Tanpa *bundler* rumit sehingga cepat dimuat di jaringan seluler 4G/3G.
2. **Security Gateway Layer (Vercel Serverless Function — `/api/proxy.js`):** Menyembunyikan URL Google Apps Script dan `API_SECRET_KEY` dari browser publik, menangani login PIN Admin HRD, menerbitkan & memvalidasi token sesi HMAC-SHA256, menerapkan rate limiting login, serta melakukan *auto-retry* jika Google mengalami gangguan sesaat.
3. **Application & Storage Layer (Google Apps Script + Google Spreadsheet + Google Drive):** Menyimpan data terstruktur di sheet `DB_KANDIDAT`, token revisi di `REVISION_TOKENS`, lampiran PDF/foto asli di Google Drive, serta mengisi templat Excel perusahaan (`Kelengkapan PKB DSO`) dan mengekspornya menjadi PDF siap cetak.

```mermaid
flowchart LR
    subgraph Browser["Browser Kandidat & Admin HRD"]
        C["Portal Kandidat\n(index.html)"]
        H["Portal Admin HRD PWA\n(hrd-portal.html + sw-hrd.js)"]
    end

    subgraph Vercel["Vercel Edge & Serverless"]
        P["Security Proxy\n(/api/proxy.js)\n- Rate Limit Login\n- HMAC-SHA256 Auth\n- Action Allowlist\n- Secret Injection"]
    end

    subgraph Google["Google Workspace Backend"]
        GAS["Google Apps Script\n(Code.gs Web App)\n- Fail-Closed Secret\n- LockService\n- Magic Bytes Check\n- PDF Generator"]
        SS["Google Spreadsheet\n- DB_KANDIDAT\n- REVISION_TOKENS\n- 9 Sheet Templat PKB"]
        GD["Google Drive\n- E-PKB_Lampiran_Kandidat\n- YYYY-MM/NAMA_POSISI_XXXX\n- _TEMP_UPLOADS (TTL 2h)"]
    end

    C -- "HTTPS POST (Public Actions)" --> P
    H -- "HTTPS POST + x-admin-token" --> P
    P -- "HTTPS POST + API_SECRET_KEY" --> GAS
    GAS <--> SS
    GAS <--> GD
```

---

## 2. Alur Kerja Utama (*Sequence Flows*)

### 2.1 Alur Unggah Berkas Bertahap (*Chunked Upload*) & Submit Kandidat
Karena Vercel Serverless memiliki batas ukuran *request body* ~4,5 MB, setiap berkas PDF/foto kandidat (maks. 5 MB) dipotong menjadi *chunk* kecil di browser lalu dirakit kembali secara atomik di Google Drive.

```mermaid
sequenceDiagram
    participant K as Browser Kandidat
    participant P as Vercel /api/proxy
    participant G as Google Apps Script
    participant D as Google Drive & Sheet

    K->>K: Validasi Form 7 Langkah & Magic Bytes (PDF/JPG/PNG)
    loop Untuk setiap berkas baru
        K->>P: beginUpload (size <= 5MB)
        P->>G: Forward + API_SECRET_KEY
        G->>D: Bersihkan _TEMP_UPLOADS > 2 jam & buat folder UP_xxx
        G-->>K: { uploadId }
        loop Per potongan chunk (~1.5 MB)
            K->>P: uploadChunk (uploadId, offset, base64)
            P->>G: Forward + API_SECRET_KEY
            G->>D: Cek batas chunk & simpan chunk_xxx.b64
        end
    end
    K->>P: submitCandidate (data, uploads, revisionToken?)
    P->>G: Forward + API_SECRET_KEY
    G->>G: LockService + Validasi NIK + Cek Token Revisi
    G->>D: Rakit chunk -> Validasi Magic Bytes -> Simpan NAMA_POSISI_DOC.ext
    G->>D: Sanitasi Formula Injection & Simpan/Update DB_KANDIDAT
    G-->>K: { ok: true, id: "PKB_..." }
```

### 2.2 Alur Unduh Paket `.ZIP` Streaming (Bebas Timeout)
Ekspor 9 sheet PDF sekaligus dalam satu *request* berisiko melewati batas timeout 60 detik atau payload 4,5 MB Vercel. Oleh karena itu, Portal HRD menggunakan pola **Per-Sheet Streaming Export** lalu mengemas seluruh PDF + lampiran asli menggunakan **JSZip** di browser admin.

```mermaid
sequenceDiagram
    participant H as Portal Admin HRD
    participant P as Vercel /api/proxy
    participant G as Google Apps Script

    H->>P: prepareTemplateExport (candidateId) + x-admin-token
    P->>G: Salin Master Sheet -> Isi 9 Templat -> Flush
    G-->>H: { tempSpreadsheetId, sheets[], attachmentFiles[] }
    loop Untuk setiap sheet (01 s/d 08b)
        H->>P: exportTemplateSheet (tempSpreadsheetId, gid, sheetName)
        P->>G: Export A4 PDF (margin & scale khusus per sheet)
        G-->>H: { name, base64 }
        H->>H: Tambahkan PDF ke JSZip + Update Progress Bar
    end
    loop Untuk setiap lampiran asli kandidat
        H->>P: downloadAttachmentChunk (fileId, offset, length)
        P->>G: Verifikasi kepemilikan fileId di DB_KANDIDAT -> Baca byte
        G-->>H: { chunk }
        H->>H: Gabungkan chunk -> Tambahkan ke JSZip
    end
    H->>P: cleanupTemplateExport (tempSpreadsheetId, markDownloaded=true)
    P->>G: Hapus temp spreadsheet & ubah status -> "Sudah Diunduh"
    H->>H: Trigger unduhan NAMA_POSISI.zip ke perangkat HRD
```

---

## 3. Struktur Direktori Proyek

```text
dso-recruitment-portal/
├── index.html                        # Halaman utama Portal Kandidat (7 Langkah)
├── hrd-portal.html                   # Halaman utama Portal Admin HRD (Enterprise + PWA)
├── hrd-manifest.webmanifest          # Manifest PWA khusus Admin HRD
├── sw-hrd.js                         # Service Worker PWA (scope /hrd-portal, no API cache)
├── vercel.json                       # Konfigurasi timeout 60s & Security Headers global
├── package.json                      # Metadata proyek
├── .env.example                      # Contoh variabel lingkungan Vercel
├── .gitignore                        # Wajib mengecualikan *.gs, .env*, dan file lokal
├── Code.gs                           # [LOKAL ONLY - TIDAK DI-PUSH] Backend Google Apps Script
├── api/
│   └── proxy.js                      # Vercel Serverless Security Proxy & Auth Gateway
├── assets/
│   └── icons/                        # Ikon PWA (favicon-32, apple-touch, 192, 512, maskable)
└── src/
    ├── candidate/
    │   ├── schema.js                 # Definisi 7 langkah, field, validasi, & slot dokumen
    │   ├── main.js                   # Controller wizard, mode revisi, repeatable groups, submit
    │   ├── draft-storage.js          # Penyimpanan draft opt-in localStorage (TTL 24 jam)
    │   └── pdf-uploader.js           # Validasi magic bytes & chunked uploader
    ├── hrd/
    │   ├── auth.js                   # Manajemen sessionStorage token & header x-admin-token
    │   ├── main.js                   # Dashboard, KPI, tabel sticky, side drawer 4 tab, revisi
    │   ├── zip-exporter.js           # Orkestrator streaming PDF + chunk download + JSZip
    │   ├── wa-sender.js              # Pengirim undangan WhatsApp massal + templat pengingat
    │   └── pwa.js                    # Handler instalasi PWA Android/Desktop & panduan iOS
    ├── shared/
    │   ├── api-client.js             # Fetch wrapper /api/proxy dengan error handling terstruktur
    │   ├── app-dialog.js             # Komponen modal <dialog> corporate pengganti alert/confirm/prompt
    │   ├── custom-controls.js        # Custom Dropdown & Date Picker seragam lintas OS
    │   └── utils.js                  # escapeHtml, format nomor WhatsApp, utilitas umum
    └── styles/
        ├── tokens.css                # Design tokens warna corporate Astra-Daihatsu & spacing
        ├── candidate.css             # Styling responsif Portal Kandidat
        ├── hrd-portal.css            # Styling Enterprise Portal HRD (Desktop, Tablet, Mobile)
        └── custom-controls.css       # Styling komponen dropdown & kalender custom
```

---

## 4. Desain Database & Penyimpanan

### 4.1 Sheet `DB_KANDIDAT` (13 Kolom)
| Kol | Nama Kolom | Tipe & Fungsi |
| :---: | :--- | :--- |
| 1 | `ID` | Primary key unik (`PKB_<timestamp>_<8char>`) |
| 2 | `Timestamp_Display` | Waktu daftar format `dd/MM/yyyy HH:mm` (WIB) |
| 3 | `ISO_Timestamp` | Waktu ISO-8601 untuk sorting & filter rentang tanggal |
| 4 | `Updated_At` | Waktu pembaruan terakhir (revisi / update HRD) |
| 5 | `Status` | `Baru Masuk` / `Perlu Revisi` / `Siap Cetak` / `Sudah Diunduh` |
| 6 | `NIK` | 16 digit KTP (disimpan sebagai teks dengan prefiks `'`) |
| 7 | `Nama` | Nama lengkap KAPITAL (disanitasi anti formula injection) |
| 8 | `Posisi` | Posisi dilamar (disanitasi anti formula injection) |
| 9 | `No_HP` | Nomor HP/WhatsApp (disimpan sebagai teks) |
| 10 | `Rekening_Saqu` | Nomor rekening Bank Saqu (disimpan sebagai teks) |
| 11 | `Drive_Files_JSON` | JSON peta berkas `{ cv: { fileId, fileName, mimeType, size }, ... }` |
| 12 | `JSON_Payload` | JSON lengkap seluruh jawaban 7 langkah kandidat |
| 13 | `HRD_JSON` | JSON data internal HRD (`namaPt`, `kodePt`, `npk`, `statusPegawai`, `unitKerja`, `kodeUnit`, `noTes`, `noFormPdk`, `tglMasuk`, `tglDpa`, `gajiDpa`, `gajiTerbilang`) |

### 4.2 Sheet `REVISION_TOKENS` (6 Kolom)
| Kol | Nama Kolom | Keterangan |
| :---: | :--- | :--- |
| 1 | `Token` | Token kriptografis 32 karakter (UUIDv4 + SHA-256) |
| 2 | `Candidate_ID` | Referensi ke `DB_KANDIDAT.ID` |
| 3 | `NIK` | NIK kandidat pemilik token |
| 4 | `Created_At` | Waktu penerbitan link revisi (WIB) |
| 5 | `Expires_At` | Epoch millisecond kedaluwarsa (`Created + 24 jam`) |
| 6 | `Used` | Boolean (`false` → berubah `true` setelah kandidat berhasil submit revisi) |

### 4.3 Struktur Folder Google Drive
```text
My Drive/
└── E-PKB_Lampiran_Kandidat/
    ├── _TEMP_UPLOADS/                 # Folder chunk sementara (auto-cleanup > 2 jam)
    │   └── UP_<ts>_<token>/
    └── 2026-12/                       # Pengelompokan otomatis per bulan (YYYY-MM)
        └── SYAFIRA_DANIELA_NAHUWAY_SALES_EXECUTIVE_0822/
            ├── SYAFIRA_DANIELA_NAHUWAY_SALES_EXECUTIVE_CV.pdf
            ├── SYAFIRA_DANIELA_NAHUWAY_SALES_EXECUTIVE_IJAZAH_NILAI.pdf
            ├── SYAFIRA_DANIELA_NAHUWAY_SALES_EXECUTIVE_KTP.pdf
            ├── SYAFIRA_DANIELA_NAHUWAY_SALES_EXECUTIVE_KK.pdf
            ├── SYAFIRA_DANIELA_NAHUWAY_SALES_EXECUTIVE_FOTO_LATAR_MERAH.jpg
            ├── SYAFIRA_DANIELA_NAHUWAY_SALES_EXECUTIVE_SKCK.pdf
            └── SYAFIRA_DANIELA_NAHUWAY_SALES_EXECUTIVE_SS_BANK_SAQU.png
```

---

## 5. Panduan Pembuatan Proyek dari Awal hingga Produksi

### Tahap 1 — Persiapan Master Template Google Spreadsheet
1. Unggah file Excel resmi perusahaan (`Kelengkapan PKB DSO.xlsx`) ke Google Drive, lalu klik **Open with Google Sheets** → **File → Save as Google Sheets**.
2. Pastikan 9 sheet templat tersedia dengan nama persis:
   - `List Kelengkapan`, `FLK`, `No.Rekening`, `S Setor Uang (SLS,CASHIER)`, `DPA`, `PDK`, `BPJS Ketenagakerjaan`, `BPJS Kesehatan Hal 1`, `BPJS Kesehatan Hal 2`.
3. Sheet `DB_KANDIDAT` dan `REVISION_TOKENS` akan dibuat otomatis oleh backend saat transaksi pertama.

### Tahap 2 — Pembuatan & Deployment Backend Google Apps Script
1. Dari Google Spreadsheet master, buka menu **Extensions → Apps Script**.
2. Salin isi file lokal `Code.gs` ke editor Apps Script, lalu klik **Save**.
3. Buka **Project Settings (ikon roda gigi) → Script Properties → Add script property**:
   - Property: `API_SECRET_KEY` *(wajib huruf besar semua, tanpa spasi)*
   - Value: kunci rahasia acak (minimal 6 karakter secara teknis, **sangat disarankan 32 karakter acak penuh**, contoh hasil `openssl rand -hex 32`) yang **100% sama** dengan `API_SECRET_KEY` di Vercel.
   - *Penting:* `Code.gs` menerapkan pola **fail-closed** — seluruh permintaan akan ditolak dengan pesan *"API_SECRET_KEY belum diatur di Script Properties"* jika property ini kosong atau belum disimpan di Script Properties.
4. Klik **Deploy → New deployment**:
   - Type: **Web app**
   - Execute as: **Me**
   - Who has access: **Anyone** *(keamanan dikunci oleh `API_SECRET_KEY` fail-closed di `doPost`)*
5. Klik **Authorize access** untuk memberi izin Spreadsheet & Drive, lalu salin **Web App URL (`/exec`)**.
6. *Catatan pembaruan rutin:* Setiap kali `Code.gs` diubah, lakukan **Deploy → Manage deployments → Edit → Version: New version → Deploy** agar URL `/exec` tetap sama namun memakai kode terbaru.

### Tahap 3 — Pengembangan Frontend & Security Proxy di Repositori Git
1. Inisialisasi repositori Git dengan `.gitignore` yang **wajib** mengecualikan `*.gs`, `.env`, `.env.local`, dan file sementara.
2. Bangun Security Proxy di `api/proxy.js`:
   - Definisikan `PUBLIC_ACTIONS` dan `PROTECTED_ACTIONS`.
   - Implementasikan `adminLogin` (verifikasi `ADMIN_PIN` dengan `crypto.timingSafeEqual` + rate-limit 5x/15 menit), penerbitan & verifikasi token sesi HMAC-SHA256 (8 jam), dan penerusan request ke `GAS_WEBAPP_URL` dengan penyisipan `API_SECRET_KEY`.
3. Konfigurasikan `vercel.json`:
   - Atur `functions["api/proxy.js"].maxDuration = 60`.
   - Pasang Security Headers global (`X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `Strict-Transport-Security`).
4. Bangun **Portal Kandidat** (`index.html` + `src/candidate/*` + `src/shared/custom-controls.js` + `src/shared/app-dialog.js`):
   - Desain 7 langkah di `schema.js`, kontrol dropdown/kalender custom, dialog corporate pengganti `alert`/`confirm`/`prompt`, validasi 16 digit NIK/KK, *repeatable* kursus & bahasa asing, chunked uploader, mode revisi cerdas (`existingDocs`), dan ruang kosong lega pada seluruh PDF untuk **tanda tangan basah** saat verifikasi di kantor HRD.
5. Bangun **Portal Admin HRD Enterprise & PWA** (`hrd-portal.html` + `src/hrd/*` + `sw-hrd.js` + `hrd-manifest.webmanifest`):
   - Desain layar login PIN, 4 KPI filter card, enterprise data table (*sticky header/name/actions*), mobile compact cards, side drawer 4 tab, form internal HRD (dengan auto-terbilang gaji), WhatsApp massal, dan streaming ZIP exporter.

### Tahap 4 — Deployment & Konfigurasi Vercel Production
1. Hubungkan repositori GitHub ke proyek baru di **Vercel Dashboard** (Framework Preset: **Other** / Static + Serverless Functions).
2. Buka **Settings → Environment Variables** di Vercel, lalu tambahkan:
   - `GAS_WEBAPP_URL` = URL `/exec` dari Tahap 2.
   - `API_SECRET_KEY` = nilai yang **100% sama** dengan Script Properties di Apps Script.
   - `ADMIN_PIN` = PIN/kata sandi Admin HRD (disarankan ≥ 12 karakter kombinasi huruf & angka).
   - `SESSION_SIGNING_SECRET` *(opsional, direkomendasikan)* = kunci acak 32 karakter khusus tanda tangan token sesi.
3. Klik **Deploy**. Setiap `git push origin main` selanjutnya akan otomatis memicu deployment produksi di Vercel.

### Tahap 5 — Pengujian End-to-End & Checklist Go-Live
- [ ] Uji submit kandidat baru dari perangkat mobile (Android/iOS) dan desktop (termasuk posisi `Lainnya`, status `Menikah` & `Single`, multi-kursus, multi-bahasa, tanpa NPWP).
- [ ] Uji login Admin HRD (termasuk verifikasi rate-limit setelah 5x salah PIN).
- [ ] Uji fitur **Data HRD** (Nama Perusahaan, Kode PT, NPK, Status Pegawai, Unit Kerja, Gaji + Terbilang) dan pastikan status berubah menjadi `Siap Cetak`.
- [ ] Uji fitur **Revisi** (pastikan berkas lama tampil `✓ Tersimpan`, tidak perlu upload ulang, dan token menjadi tidak berlaku setelah submit).
- [ ] Uji unduh **`.ZIP`** satuan & massal, lalu periksa seluruh 9 file PDF hasil generate dan seluruh lampiran asli di dalamnya.
- [ ] Verifikasi `git ls-files "*.gs"` kosong (tidak ada kode backend/rahasia di GitHub).

---

## 6. Panduan Serah Terima (Handover) & Operasional HRD

Bagian ini disiapkan khusus sebagai panduan resmi saat sistem diserahterimakan kepada tim **HRD / IT Cabang PT Astra International Tbk — DSO**.

### 6.1 Kebijakan Kata Sandi / PIN Admin HRD (`ADMIN_PIN`)
> [!IMPORTANT]
> **Jangan menggunakan NPK polos saja sebagai `ADMIN_PIN`.** Meskipun portal ini digunakan secara internal oleh HRD, halaman `/hrd-portal` tetap dapat diakses dari internet publik dan NPK karyawan umumnya bersifat semi-publik di lingkungan cabang (tertera di ID Card, surat tugas, atau absensi).

- **Pola yang Direkomendasikan (Mudah Diingat HRD & Kuat):** Gabungkan unsur NPK dengan kode rahasia + simbol, minimal 12 karakter (kombinasi huruf besar, huruf kecil, angka, dan simbol), misalnya pola `[KodeRahasia][Simbol][NPK]` seperti `HrdDso@123456!` atau `123456#DsoHr26`.
- **`API_SECRET_KEY`:** Karena tidak perlu dihafal manusia (hanya disalin sekali ke Vercel & Apps Script), gunakan **32 karakter acak penuh** dan pastikan nilainya identik di kedua tempat.
- **Rotasi Berkala:** Ganti `ADMIN_PIN` setiap 3–6 bulan atau segera setelah terjadi pergantian petugas Admin HRD.

### 6.2 Cara Mengganti PIN Admin HRD atau Secret Key
1. **Mengganti `ADMIN_PIN` (Hanya di Vercel):**
   - Masuk ke **Vercel Dashboard → Project `dso-recruitment-portal` → Settings → Environment Variables**.
   - Edit `ADMIN_PIN` → simpan → lakukan **Redeploy** (Deployments → titik tiga pada deployment terakhir → **Redeploy**).
   - Perubahan langsung berlaku; sesi lama otomatis tidak valid sehingga admin login ulang dengan PIN baru.
2. **Mengganti `API_SECRET_KEY` (Wajib Sama di Vercel & Apps Script):**
   - Perbarui `API_SECRET_KEY` di **Apps Script → Project Settings → Script Properties → Save**.
   - Perbarui `API_SECRET_KEY` dengan nilai persis sama di **Vercel → Settings → Environment Variables**, lalu **Redeploy**.

### 6.3 Mekanisme Pembersihan Otomatis Google Drive (`_TEMP_UPLOADS`)
- Potongan file sementara (*chunk*) selama proses upload disimpan di folder `E-PKB_Lampiran_Kandidat/_TEMP_UPLOADS`.
- Sistem otomatis memindahkan folder sementara yang terbengkalai lebih dari **2 jam** (`TEMP_UPLOAD_TTL_MS`) ke Trash agar kuota Drive tidak penuh akibat upload gagal atau spam.
- **Catatan Penting:** Mekanisme ini **tidak pernah menyentuh** berkas resmi kandidat yang sudah berhasil terkirim di folder bulanan (`YYYY-MM/NAMA_POSISI_XXXX/`).

### 6.4 Panduan Troubleshooting Cepat untuk Admin HRD / IT

| Gejala / Pesan Error | Penyebab Umum | Langkah Penyelesaian |
| :--- | :--- | :--- |
| `Konfigurasi server belum aman: API_SECRET_KEY belum diatur di Script Properties` | `API_SECRET_KEY` belum tersimpan di **Script Properties** Apps Script, salah ketik nama property, atau panjangnya < 6 karakter. | Buka **Apps Script → Project Settings (ikon roda gigi) → Script Properties**, pastikan Property = `API_SECRET_KEY` dan Value = sama persis dengan Vercel → Save → **Deploy New version**. |
| `Akses ditolak: API Secret Key tidak valid` | Nilai `API_SECRET_KEY` di Vercel dan di Apps Script berbeda (atau ada spasi berlebih). | Samakan nilai keduanya tanpa spasi, lalu **Redeploy** Vercel. |
| `Terlalu banyak percobaan login gagal (HTTP 429)` | Salah memasukkan `ADMIN_PIN` 5× berturut-turut dari IP yang sama. | Tunggu 15 menit hingga jendela *rate-limit* reset otomatis, lalu login ulang dengan PIN yang benar. |
| `Akses Web App Google Apps Script ditolak (memerlukan login Google)` | Deployment Web App belum disetel `Execute as: Me` & `Who has access: Anyone`, atau izin OAuth belum di-authorize. | Di Apps Script klik **Deploy → Manage deployments → Edit**, pastikan `Execute as: Me` dan `Who has access: Anyone`, lalu klik **Authorize access**. |
| Perubahan `Code.gs` tidak muncul di web | Lupa membuat versi deployment baru setelah klik Save di Apps Script. | Klik **Deploy → Manage deployments → Edit → Version: New version → Deploy** (URL `/exec` tidak berubah). |
| Tombol `⬇ .ZIP` di tabel HRD tidak aktif (*disabled*) | Masih ada berkas wajib atau kolom wajib kandidat yang kosong (lihat banner peringatan di Tab Ringkasan). | Klik tombol **Revisi** untuk mengirim tautan perbaikan 24 jam ke kandidat (berkas lama tidak perlu diunggah ulang). |
