# BLUEPRINT REKAYASA TEKNIS END-TO-END
# E-PKB Digital Recruitment Portal — PT Astra International Tbk (Daihatsu Sales Operation / DSO)

| Atribut Dokumen | Keterangan |
| :--- | :--- |
| **Nama Proyek** | E-PKB Digital Recruitment Portal (`dso-recruitment-portal`) |
| **Instansi** | PT Astra International Tbk — Daihatsu Sales Operation (DSO) |
| **Versi Sistem** | v2.3 (Production — Post-Security Hardening, Custom Dialog & Wet-Signature Ready) |
| **Stack Utama** | HTML5, Vanilla ES Modules, CSS3 Design Tokens, Node.js (Vercel Serverless), Google Apps Script, Google Sheets, Google Drive, PWA |
| **Target Pembaca** | Tim Developer, Tim QA, Tim IT/HRD Cabang DSO (Handover Produksi) |

---

## 1. Gambaran Umum Arsitektur Sistem

Sistem **E-PKB Digital Recruitment Portal** mengadopsi arsitektur **3-Tier Serverless Zero-Build** yang memisahkan lapisan antarmuka publik, gerbang keamanan server (*Serverless Security Proxy*), dan lapisan pengolahan data/dokumen Google Workspace.

```mermaid
flowchart TB
    subgraph Tier1["Tier 1 — Presentation Layer (Browser & PWA)"]
        K["Portal Kandidat (/)\nindex.html + ES Modules\n- Wizard 7 Langkah (Mobile-First)\n- Draft localStorage (Opt-in 24 Jam)\n- Chunked Uploader (<= 5 MB)\n- Custom Controls & Native <dialog>"]
        H["Portal Admin HRD (/hrd-portal)\nhrd-portal.html + sw-hrd.js (PWA)\n- Login PIN & Session Token (sessionStorage)\n- Enterprise Table, Side Drawer 4 Tab\n- WhatsApp Massal & JSZip Streaming"]
    end

    subgraph Tier2["Tier 2 — Security Gateway (Vercel Edge & Serverless)"]
        V["Vercel Static Hosting & Headers\n(vercel.json: HSTS, X-Frame-Options: DENY,\nReferrer-Policy: no-referrer, nosniff)"]
        P["Serverless Security Proxy\n(/api/proxy.js — maxDuration 60s)\n- Rate Limit Login (5x/15m per IP)\n- HMAC-SHA256 Session Auth (8 Jam)\n- Whitelist Action & fileId Regex\n- Injeksi API_SECRET_KEY + Auto-Retry"]
    end

    subgraph Tier3["Tier 3 — Backend & Storage (Google Workspace)"]
        GAS["Google Apps Script Web App\n(Code.gs — Lokal/Private)\n- Fail-Closed API_SECRET_KEY (Constant-Time)\n- LockService (Anti Race-Condition)\n- Validasi Magic Bytes & Sanitasi Rumus\n- Template Filler & A4 PDF Exporter"]
        SS[("Google Spreadsheet Master\n- DB_KANDIDAT (13 Kolom)\n- REVISION_TOKENS (6 Kolom)\n- 9 Sheet Templat PKB DSO")]
        GD[("Google Drive Archive\n- E-PKB_Lampiran_Kandidat/\n  - _TEMP_UPLOADS/ (Auto-Clean > 2 Jam)\n  - YYYY-MM/NAMA_POSISI_XXXX/")]
    end

    K -- "HTTPS POST /api/proxy\n(PUBLIC_ACTIONS)" --> P
    H -- "HTTPS POST /api/proxy\n+ Header x-admin-token\n(PROTECTED_ACTIONS)" --> P
    V -. "Menyajikan Aset Statis" .-> K
    V -. "Menyajikan App Shell PWA" .-> H
    P -- "HTTPS POST + secret\n(GAS_WEBAPP_URL)" --> GAS
    GAS <--> SS
    GAS <--> GD
```

### Alasan Pemilihan Arsitektur
1. **Zero-Cost Enterprise & Integrasi Langsung Templat HRD:** Tim HRD DSO telah memiliki 9 templat Excel resmi (`Kelengkapan PKB DSO`). Memanfaatkan Google Sheets + Google Apps Script memungkinkan pengisian sel & ekspor PDF A4 dengan presisi tata letak 100% sesuai dokumen legal perusahaan tanpa biaya lisensi server atau layanan PDF pihak ketiga.
2. **Isolasi Kredensial via Vercel Security Proxy (`/api/proxy.js`):** Browser publik tidak pernah mengetahui `GAS_WEBAPP_URL` maupun `API_SECRET_KEY`. Seluruh autentikasi Admin HRD (`ADMIN_PIN`, *rate limiting*, dan tanda tangan HMAC-SHA256) terisolasi di sisi server Node.js Vercel.
3. **Zero-Build ES Modules (`type="module"`):** Frontend ditulis memakai Vanilla JavaScript ES Modules tanpa *bundler* berat sehingga ukuran *payload* ringan, cepat dibuka di jaringan seluler kandidat (Android/iOS), dan sangat mudah dipelihara oleh tim IT cabang pasca-serah terima.
4. **Chunked Upload & Per-Sheet Streaming ZIP:** Mengatasi batas *request/response payload* Vercel (~4,5 MB) dan batas *timeout* 60 detik dengan memecah unggahan lampiran per ~1,5 MB dan mengekspor PDF satu per satu secara *streaming* lalu dirakit dengan JSZip di browser admin.
5. **PWA Terisolasi Khusus HRD:** Service Worker (`sw-hrd.js`) dibatasi ketat pada *scope* `/hrd-portal` dengan kebijakan *Network-Only* untuk `/api/*` agar data pribadi kandidat tidak pernah tersimpan di *Cache Storage*.

---

## 2. Struktur Direktori & Tanggung Jawab Modul

```text
dso-recruitment-portal/
├── index.html                        # Entry point Portal Kandidat (7 langkah)
├── hrd-portal.html                   # Entry point Portal Admin HRD (Enterprise + PWA)
├── hrd-manifest.webmanifest          # Web App Manifest PWA khusus /hrd-portal
├── sw-hrd.js                         # Service Worker PWA (epkb-hrd-shell-v2.26)
├── vercel.json                       # Konfigurasi timeout 60s & Security Headers global
├── package.json                      # Metadata repositori proyek
├── .env.example                      # Templat variabel lingkungan Vercel
├── .gitignore                        # Pengecualian wajib (*.gs, .env*, file lokal)
├── Code.gs                           # [LOKAL ONLY - TIDAK DI-COMMIT] Backend Apps Script
├── api/
│   └── proxy.js                      # Vercel Serverless Security Proxy & Auth Gateway
├── assets/
│   └── icons/                        # Ikon aplikasi & PWA (32, 192, 512, maskable, apple)
└── src/
    ├── candidate/
    │   ├── schema.js                 # Definisi 7 layar, validasi field, & 11 slot dokumen
    │   ├── main.js                   # Controller wizard, draft, mode revisi, & submit
    │   ├── draft-storage.js          # Persistensi draft opt-in localStorage (TTL 24 jam)
    │   └── pdf-uploader.js           # Validasi magic bytes (PDF/JPG/PNG) & chunked upload
    ├── hrd/
    │   ├── auth.js                   # Pengelolaan sessionStorage token & header x-admin-token
    │   ├── main.js                   # Controller dashboard, KPI, tabel, side drawer, revisi
    │   ├── zip-exporter.js           # Orkestrator streaming PDF + chunk attachment + JSZip
    │   ├── wa-sender.js              # Generator & antrean undangan WhatsApp massal
    │   └── pwa.js                    # Manajemen beforeinstallprompt & panduan instalasi iOS
    ├── shared/
    │   ├── api-client.js             # HTTP POST wrapper /api/proxy & kelas ApiError
    │   ├── app-dialog.js             # Komponen native <dialog> pengganti alert/confirm/prompt
    │   ├── custom-controls.js        # Custom dropdown & date picker seragam lintas OS
    │   └── utils.js                  # escapeHtml, base64ToUint8Array, formatWhatsAppPhone
    └── styles/
        ├── tokens.css                # Design tokens warna corporate Astra-Daihatsu & spacing
        ├── candidate.css             # Layout mobile-first & desktop Portal Kandidat
        ├── hrd-portal.css            # Layout enterprise tabel sticky, drawer & mobile cards
        └── custom-controls.css       # Styling custom dropdown, kalender & corporate <dialog>
```

### Tabel Tanggung Jawab Modul

| Path File | Layer | Tanggung Jawab Utama |
| :--- | :---: | :--- |
| `index.html` | Frontend | Kerangka halaman Portal Kandidat (header Astra–Daihatsu, sidebar 7 langkah, stepper, modal bantuan, bottom nav mobile). |
| `hrd-portal.html` | Frontend | Kerangka Portal Admin HRD (layar login PIN, 4 KPI filter card, enterprise table, mobile cards, side drawer 4 tab, modal WA/Revisi/Tanggal/iOS). |
| `api/proxy.js` | Middleware | Gerbang keamanan Vercel: verifikasi `ADMIN_PIN` + rate limit, sign/verify HMAC-SHA256 token, whitelist action, validasi `fileId`, injeksi `API_SECRET_KEY`, dan auto-retry GAS. |
| `Code.gs` | Backend (Lokal) | Logika bisnis Apps Script: CRUD `DB_KANDIDAT`, manajemen `REVISION_TOKENS`, perakitan chunk Drive, validasi *magic bytes*, pengisian 9 sheet templat, dan ekspor PDF A4. |
| `vercel.json` | Infra | Menetapkan `maxDuration: 60` untuk `api/proxy.js`, `cleanUrls: true`, cache header PWA, serta 5 header keamanan global (`X-Frame-Options`, `HSTS`, `Referrer-Policy`, dll.). |
| `hrd-manifest.webmanifest` | PWA | Identitas aplikasi installable khusus `/hrd-portal` (`display: standalone`, `scope: /hrd-portal`, ikon 192/512/maskable). |
| `sw-hrd.js` | PWA | Caching *App Shell* `/hrd-portal` dengan strategi *Network-First*; mem-bypass total seluruh `/api/*` (*Network-Only*). |
| `src/candidate/schema.js` | Candidate | Skema 7 langkah, daftar 11 slot dokumen (`DOCUMENT_SLOTS`), aturan *repeatable* kursus & bahasa asing, dan builder markup HTML. |
| `src/candidate/main.js` | Candidate | State wizard 7 langkah, validasi kondisional (posisi `Lainnya`, status `Menikah`, `bpjsTkStatus`), pemulihan draft 24 jam, mode revisi (`existingDocs`), dan submit tanpa TTD digital (TTD basah). |
| `src/candidate/draft-storage.js` | Candidate | Wrapper `localStorage` dengan TTL 24 jam (tidak pernah menyimpan file biner). |
| `src/candidate/pdf-uploader.js` | Candidate | Membaca *magic bytes* file di browser, memotong file ≤ 5 MB menjadi potongan Base64, dan mengunggahnya ke `beginUpload` / `uploadChunk`. |
| `src/hrd/auth.js` | HRD | Menyimpan/menghapus token sesi di `sessionStorage` (`epkb_hrd_session_token`) dan menangani auto-logout saat HTTP `401`. |
| `src/hrd/main.js` | HRD | Mengelola KPI filter, pencarian, filter tanggal, sorting (`Intl.Collator`), pagination, *privacy masking* NIK/Rekening, Side Drawer 4 tab, generator terbilang gaji, dan validasi kesiapan ZIP. |
| `src/hrd/zip-exporter.js` | HRD | Orkestrasi *streaming* per-sheet (`prepareTemplateExport` → `exportTemplateSheet` × N → `downloadAttachmentChunk` → `cleanupTemplateExport`) untuk satuan & *bulk queue* via JSZip. |
| `src/hrd/wa-sender.js` | HRD | Parsing daftar nomor massal, antrean pengiriman WhatsApp berisi tautan form + pengingat scan PDF & berkas fisik asli. |
| `src/hrd/pwa.js` | HRD | Registrasi `/sw-hrd.js`, menangkap event `beforeinstallprompt`, dan membuka modal panduan *Add to Home Screen* khusus iOS Safari. |
| `src/shared/api-client.js` | Shared | Fungsi `callProxy()` untuk seluruh komunikasi POST JSON ke `/api/proxy` dengan `cache: 'no-store'` dan normalisasi error HTTP (`413`, `504`, dll.). |
| `src/shared/app-dialog.js` | Shared | Pengganti 100% `window.alert`, `confirm`, `prompt` menggunakan native `<dialog>` (`showConfirmDialog`, `showAlertDialog`, `showCopyDialog`) + *light-dismiss fallback* Safari. |
| `src/shared/custom-controls.js` | Shared | Menggantikan `<select>` & `<input type="date">` native OS dengan dropdown & kalender custom seragam (`DD-MM-YYYY`). |
| `src/shared/utils.js` | Shared | Fungsi utilitas murni: `escapeHtml()`, `formatWhatsAppPhone()`, `base64ToUint8Array()`, dan `triggerBlobDownload()`. |

---

## 3. Perancangan & Skema Database Lengkap

Database utama menggunakan **Google Spreadsheet** yang dibagi menjadi 2 sheet transaksional (`DB_KANDIDAT` dan `REVISION_TOKENS`) serta 9 sheet templat formulir, dipadukan dengan **Google Drive** sebagai penyimpanan biner lampiran.

### 3.1 Sheet `DB_KANDIDAT` (13 Kolom)
Dibuat otomatis oleh `getOrCreateDbSheet()` pada transaksi pertama.

| Kol | Nama Kolom | Tipe Data | Constraint / Rumus / Format | Keterangan |
| :---: | :--- | :--- | :--- | :--- |
| A (1) | `ID` | String | **PK**, Unique, Format `PKB_<epoch>_<8char>` | Pengenal unik kandidat dari `randomToken(8)` berbasis SHA-256. |
| B (2) | `Timestamp_Display` | String | Prefiks `'`, Format `dd/MM/yyyy HH:mm` (WIB) | Waktu pendaftaran perdana untuk tampilan cepat. |
| C (3) | `ISO_Timestamp` | String | ISO-8601 (`YYYY-MM-DDTHH:mm:ss.sssZ`) | Acuan sorting kronologis & filter rentang tanggal di Portal HRD. |
| D (4) | `Updated_At` | String | Prefiks `'`, Format `dd/MM/yyyy HH:mm` (WIB) | Waktu pembaruan terakhir (submit revisi / pembaruan data). |
| E (5) | `Status` | Enum String | `Baru Masuk` \| `Perlu Revisi` \| `Siap Cetak` \| `Sudah Diunduh` | Siklus hidup administrasi kandidat yang ditampilkan pada 4 KPI Card HRD. |
| F (6) | `NIK` | String | **Unique**, Regex `^[0-9]{16}$`, Prefiks `'` | 16 digit NIK KTP; divalidasi anti-duplikat melalui `findCandidateRowByNik()`. |
| G (7) | `Nama` | String | UPPERCASE, `safeSheetValue_()` | Nama lengkap kandidat (disanitasi dari awalan rumus `=`, `+`, `-`, `@`). |
| H (8) | `Posisi` | String | NOT NULL, `safeSheetValue_()` | Posisi dilamar (`Sales`, `Admin`, `Mekanik`, atau teks bebas dari `posisiLainnya`). |
| I (9) | `No_HP` | String | Prefiks `'`, Maks. 13 digit | Nomor HP / WhatsApp kandidat. |
| J (10) | `Rekening_Saqu` | String | Prefiks `'` | Nomor rekening penggajian Bank Saqu kandidat. |
| K (11) | `Drive_Files_JSON` | JSON String | Objek `{ [docKey]: { fileId, fileName, mimeType, size } }` | Peta seluruh lampiran kandidat di Google Drive; menjadi *allowlist* bagi `isRegisteredCandidateFileId_()`. |
| L (12) | `JSON_Payload` | JSON String | Objek seluruh field Langkah 1–7 | Sumber data utama untuk pemetaan 9 templat PDF dan pre-fill mode revisi. |
| M (13) | `HRD_JSON` | JSON String | Default `'{}'`; objek kolom internal HRD | Menyimpan `namaPt`, `kodePt`, `npk`, `statusPegawai`, `unitKerja`, `kodeUnit`, `noTes`, `noFormPdk`, `tglMasuk`, `tglDpa`, `gajiDpa`, `gajiTerbilang`. |

### 3.2 Sheet `REVISION_TOKENS` (6 Kolom)
Dibuat otomatis oleh `getOrCreateTokenSheet()` saat HRD menerbitkan tautan revisi pertama.

| Kol | Nama Kolom | Tipe Data | Constraint / Rumus / Format | Keterangan |
| :---: | :--- | :--- | :--- | :--- |
| A (1) | `Token` | String | **PK**, 32 karakter alfanumerik (UUIDv4 + SHA-256) | Token kriptografis pada URL `/?revisi=<Token>`, dicocokkan via `constantTimeEquals_()`. |
| B (2) | `Candidate_ID` | String | **FK** → `DB_KANDIDAT.ID` | ID kandidat pemilik tautan revisi. |
| C (3) | `NIK` | String | Prefiks `'`, 16 digit | NIK kandidat saat token diterbitkan (untuk jejak audit). |
| D (4) | `Created_At` | String | Format `dd/MM/yyyy HH:mm` (WIB) | Waktu penerbitan token oleh Admin HRD. |
| E (5) | `Expires_At` | Number (Epoch ms) | `Created + 86.400.000` (24 jam) | Batas kedaluwarsa token; ditolak jika `Date.now() > Expires_At`. |
| F (6) | `Used` | Boolean | `FALSE` → `TRUE` setelah submit revisi | Memastikan token bersifat **sekali pakai** (*single-use*). |

### 3.3 Spesifikasi 9 Sheet Templat Master (`Kelengkapan PKB DSO`)
Setiap ekspor menyalin Spreadsheet Master menjadi file sementara `TEMP_PKB_<NAMA>_<POSISI>_<ts>` (lalu dihapus via `cleanupTemplateExport`).

| No | Nama Sheet di Master | Output PDF | Aturan Pemetaan & Tata Letak Khusus |
| :---: | :--- | :--- | :--- |
| 1 | `List Kelengkapan` | `01_List_Kelengkapan.pdf` | Daftar ceklis berkas fisik & digital standar cabang DSO. |
| 2 | `FLK` | `02_FLK.pdf` | 3 halaman; Arial KAPITAL; hapus shape mengambang baris ≥ 15; ceklis `✓` di dalam kotak border solid; pendidikan SMA/Dipl./S1 terpisah; hobi di `A94:AD95`; ruang TTD basah baris `136–139` (`84px`). |
| 3 | `No.Rekening` | `03_No_Rekening.pdf` | Merge `D14:F14`, `D16:F16`, `D18:F18`; tabel `C24:F24` Bank Saqu; bersihkan sel `G54`; ruang TTD basah baris `45–48` (`84px`). |
| 4 | `S Setor Uang (SLS,CASHIER)` | `04_Surat_Setor_Uang.pdf` | Kondisional (`sales\|kasir\|cashier`); hapus kolom > `C`; lebar `A=32, B=135, C=485`; margin `0.75"/0.85"`; Times New Roman `12pt`; ruang TTD basah baris `23–24` (`76px`). |
| 5 | `DPA` | `05_DPA.pdf` | 1 halaman (`margin=0.45"`); kolom HRD (`E9`, `AQ9/AS9/AU9`, `E11`, `row 36/38`, `G40`, `W40:AU41`); kotak tanggal 2-kolom (`E,G/K,M/Q,S,U,W`); Ahli Waris baris `47–52` otomatis dari KK tanpa diri sendiri (fallback Wali); ruang TTD basah baris `66–69` (`82px`). |
| 6 | `PDK` | `06_PDK.pdf` | 1 halaman (`margin=0.45"`); hapus kotak catatan pensiun `anchorCol >= 42` & kolom > `42`; NPK dari HRD; Susunan Keluarga baris `31–35`; Ahli Waris baris `40–44` (KK tanpa diri sendiri / fallback Wali); ruang TTD basah baris `51` (`70px`). |
| 7 | `BPJS Ketenagakerjaan` | `07_BPJS_Ketenagakerjaan.pdf` | 1 halaman (`margin=0.35"`); HRD isi `K11`, `K13`, `K14`, `AJ14`; Gelar di `AB17`; lingkaran `○` seragam; pemisah telepon `O36`/`O37` dijaga kosong; email > 28 char auto-border hingga 45 kotak; kotak TTD basah `L57:AF63` bersih. |
| 8 | `BPJS Kesehatan Hal 1` | `08a_BPJS_Kesehatan_Hal_1.pdf` | 1 halaman (`margin=0.40"`); No. KK (`I23`) & NIK (`I24`) terpisah; No. HP 12–13 digit auto-border di `AG33`/`AH33`; Instansi (`I35`), NPK (`I49`), Status Pegawai (`I51`), TMT (`I52`), Gaji (`Y52`) khusus dari HRD. |
| 9 | `BPJS Kesehatan Hal 2` | `08b_BPJS_Kesehatan_Hal_2.pdf` | 1 halaman (`margin=0.40"`); Faskes & Kode Faskes (maks. 8 kotak); TTL Pasangan & Anak 1–3 dipisah presisi melewati `-` (`Z` & `AC`); ruang TTD basah baris `55–57` (`74px`). |

### 3.4 Struktur Penyimpanan Google Drive
- **Root Folder:** `E-PKB_Lampiran_Kandidat/`
  - `_TEMP_UPLOADS/UP_<epoch>_<16char>/` — menyimpan `chunk_0000000000.b64` dst. selama proses unggah; dibersihkan otomatis oleh `pruneStaleTempUploads_()` bila usianya > **2 jam** (`TEMP_UPLOAD_TTL_MS`).
  - `YYYY-MM/<NAMA>_<POSISI>_<4DIGIT_NIK>/` — arsip permanen privat berisi berkas terstandar `<NAMA>_<POSISI>_<KODE_DOK>.<ext>` (contoh: `BUDI_SALES_KTP.pdf`).

---

## 4. Spesifikasi Backend & Kontrak API

### 4.1 Model Endpoint (`doPost` Tunggal, Tanpa `doGet` Publik)
Demi meminimalkan permukaan serangan (*zero-GET attack surface*), seluruh komunikasi frontend menuju `/api/proxy` (dan diteruskan ke `doPost(e)` di `Code.gs`) **wajib menggunakan HTTP `POST`** dengan payload JSON `{ "action": "...", ... }`. Permintaan `GET`, `PUT`, atau `DELETE` langsung ditolak oleh `api/proxy.js` dengan **`HTTP 405 Method Not Allowed`**.

### 4.2 Daftar Lengkap Action API (14 Action)

| No | `action` | Otorisasi | Ditangani Oleh | Fungsi |
| :---: | :--- | :---: | :---: | :--- |
| 1 | `adminLogin` | Publik (Rate-Limited) | `api/proxy.js` | Verifikasi `ADMIN_PIN` & terbitkan token sesi HMAC-SHA256 (8 jam). |
| 2 | `verifySession` | Header `x-admin-token` | `api/proxy.js` | Validasi status sesi aktif saat membuka `/hrd-portal`. |
| 3 | `beginUpload` | Publik | `Code.gs` | Memulai sesi unggah 1 berkas (≤ 5 MB), membersihkan temp > 2 jam, mengembalikan `uploadId`. |
| 4 | `uploadChunk` | Publik | `Code.gs` | Menyimpan potongan Base64 (maks. 8 chunk, total ≤ 5 MB) ke `_TEMP_UPLOADS`. |
| 5 | `submitCandidate` | Publik / `revisionToken` | `Code.gs` | Mengunci skrip (`LockService`), merakit berkas + cek *magic bytes*, cek duplikat NIK, simpan/update `DB_KANDIDAT`. |
| 6 | `getRevision` | Publik (`token` 32 char) | `Code.gs` | Mengambil `data` formulir & `existingFiles` (tanpa `fileId`) untuk mode revisi 24 jam. |
| 7 | `listCandidates` | Admin (`x-admin-token`) | `Code.gs` | Mengambil daftar seluruh kandidat, status, kelengkapan field wajib, berkas, dan `hrd`. |
| 8 | `createRevisionLink` | Admin (`x-admin-token`) | `Code.gs` | Menerbitkan token revisi 24 jam di `REVISION_TOKENS` & mengubah status → `Perlu Revisi`. |
| 9 | `updateHrdData` | Admin (`x-admin-token`) | `Code.gs` | Menyimpan objek `HRD_JSON` ke kolom 13 & mengubah status → `Siap Cetak`. |
| 10 | `prepareTemplateExport` | Admin (`x-admin-token`) | `Code.gs` | Menyalin Master Spreadsheet, mengisi seluruh 9 sheet templat, mengembalikan `tempSpreadsheetId`, daftar `sheets`, & `attachmentFiles`. |
| 11 | `exportTemplateSheet` | Admin (`x-admin-token`) | `Code.gs` | Mengekspor 1 sheet (`gid`) dari `TEMP_PKB_*` menjadi PDF A4 Base64. |
| 12 | `cleanupTemplateExport` | Admin (`x-admin-token`) | `Code.gs` | Memindahkan file `TEMP_PKB_*` ke Trash & menandai status → `Sudah Diunduh`. |
| 13 | `generateSingleZip` | Admin (`x-admin-token`) | `Code.gs` | Endpoint *fallback* ekspor seluruh PDF dalam satu panggilan (dipertahankan untuk kompatibilitas). |
| 14 | `downloadAttachmentChunk` | Admin (`x-admin-token`) | `Code.gs` | Mengunduh potongan biner lampiran asli kandidat (maks. 2 MB/chunk) setelah memverifikasi kepemilikan `fileId`. |

### 4.3 Contoh Skema JSON Request, Response Sukses, & Kode Error

#### A. Login Admin HRD (`POST /api/proxy`)
```json
// Request
{
  "action": "adminLogin",
  "pin": "<ADMIN_PIN>"
}

// Response 200 OK
{
  "ok": true,
  "token": "eyJyb2xlIjoiaHJkIiwiaWF0IjoxNzY1MjQwMDAwMDAwLCJleHAiOjE3NjUyNjg4MDAwMDB9.<hmac_sha256_b64url>",
  "expiresAt": 1765268800000
}
```

#### B. Submit Kandidat / Mode Revisi (`POST /api/proxy`)
```json
// Request
{
  "action": "submitCandidate",
  "revisionToken": null,
  "signature": "",
  "data": {
    "posisi": "Sales",
    "nama": "BUDI SANTOSO",
    "nik": "1871012304980001",
    "noKk": "1871010101010001",
    "hp": "081234567890",
    "email": "budi@example.com"
  },
  "uploads": {
    "cv": { "uploadId": "UP_1765240100000_AbCdEf1234567890", "mimeType": "application/pdf" },
    "ktp": { "uploadId": "UP_1765240102000_ZyXwVu0987654321", "mimeType": "image/jpeg" }
  }
}

// Response 200 OK
{
  "ok": true,
  "id": "PKB_1765240115000_a1B2c3D4"
}
```

#### C. Matriks Kode Error HTTP & Konflik Data

| Kode HTTP | Skenario Error | Contoh Payload Response |
| :---: | :--- | :--- |
| `400` | Action tidak dikenal / JSON rusak / format `fileId` tidak valid | `{ "ok": false, "error": "Format fileId tidak valid." }` |
| `401` | PIN Admin salah / `x-admin-token` kosong, palsu, atau kedaluwarsa | `{ "ok": false, "error": "Akses ditolak. Silakan login sebagai Admin HRD." }` |
| `405` | Request bukan metode `POST` | `{ "ok": false, "error": "Method Not Allowed" }` |
| `413` | Payload melebihi batas Vercel (ditangani di `api-client.js`) | `ApiError("Ukuran respon melebihi batas server (HTTP 413).", 413)` |
| `429` | Brute-force login (> 5 kali gagal per IP dalam 15 menit; header `Retry-After`) | `{ "ok": false, "error": "Terlalu banyak percobaan login gagal. Coba lagi dalam 14 menit." }` |
| `500` | Environment variable Vercel (`ADMIN_PIN` / `API_SECRET_KEY` / `GAS_WEBAPP_URL`) belum disetel | `{ "ok": false, "error": "GAS_WEBAPP_URL atau API_SECRET_KEY belum diatur di Vercel." }` |
| `502` | GAS Web App belum `Anyone`, 404, atau mengembalikan HTML non-JSON | `{ "ok": false, "error": "Akses Web App Google Apps Script ditolak (memerlukan login Google)..." }` |
| `200` (`ok: false`) | **Konflik Data:** Duplikat NIK saat daftar baru atau revisi menabrak NIK pelamar lain | `{ "ok": false, "error": "Permintaan tidak dapat diproses. Jika Anda sudah pernah mengirim formulir atau perlu revisi data, silakan hubungi HRD." }` |
| `200` (`ok: false`) | **Konflik Token:** Link revisi tidak valid, sudah terpakai (`Used = TRUE`), atau > 24 jam | `{ "ok": false, "error": "Link revisi tidak valid atau sudah kedaluwarsa." }` |

### 4.4 Mekanisme Keamanan, RBAC, & Konkurensi Anti-Duplikat
1. **Autentikasi & RBAC (`api/proxy.js`):**
   - Pemisahan ketat `PUBLIC_ACTIONS` (4 action kandidat) vs `PROTECTED_ACTIONS` (8 action HRD).
   - Login diverifikasi dengan `crypto.timingSafeEqual()` + *sliding-window rate limiter* (`LOGIN_MAX_FAILS = 5`, `LOGIN_WINDOW_MS = 15 menit`) + jeda `350 ms` saat PIN salah.
   - Token sesi ditandatangani HMAC-SHA256 dengan `role: 'hrd'` dan `exp` +8 jam (mendukung kunci terpisah `SESSION_SIGNING_SECRET`).
2. **Pertahanan Berlapis Backend (`Code.gs`):**
   - **Fail-Closed Secret:** `doPost` menolak seluruh request bila `API_SECRET_KEY` di *Script Properties* kosong, < 6 karakter, atau masih placeholder default, menggunakan `constantTimeEquals_()`.
   - **Konkurensi & Anti-Duplikat NIK:** `handleSubmitCandidate()` memperoleh *mutex* global melalui `LockService.getScriptLock().waitLock(25000)` sebelum mengecek `findCandidateRowByNik()`, merakit file, dan menulis baris baru sehingga 2 klik/request bersamaan tidak dapat menciptakan baris ganda.
   - **Anti Arbitrary Drive File Read:** `handleDownloadAttachmentChunk()` memanggil `isRegisteredCandidateFileId_(fileId)` untuk memastikan hanya lampiran milik kandidat terdaftar di `DB_KANDIDAT` yang boleh dibaca.
   - **Anti Storage Exhaustion & Malware:** `handleUploadChunk()` membatasi maksimal 8 chunk & ~5 MB kumulatif, `assembleSingleUploadedFile()` memeriksa *magic bytes* (`%PDF-`, `FF D8 FF`, `89 50 4E 47`), dan `pruneStaleTempUploads_()` membuang folder terbengkalai > 2 jam.
   - **Anti Formula Injection:** `safeSheetValue_()` membubuhkan petik tunggal `'` pada input teks yang diawali `=`, `+`, `-`, `@`, `\t`, atau `\r`.

> **[REMINDER SCREENSHOT KODE — PIC: TIM HARDCODE]**
> - **Nomor & Judul:** Gambar 4.1 Potongan Kode Validasi Login Admin HRD, Rate Limiting & Penandatanganan Session Token
> - **File Target:** `api/proxy.js`
> - **Fungsi / Blok Kode yang Di-SS:** Cari fungsi `checkLoginRateLimit()`, `signSessionToken()`, dan `verifySessionToken()` (sekitar bagian komentar `// 1. Login Admin HRD (Terisolasi di Serverless Proxy + Rate Limiting Anti Brute-Force)`), blok dari baris deklarasi fungsi/blok `if (action === 'adminLogin')` hingga penutup kurung kurawal fungsinya, lalu screenshot menggunakan CodeSnap di VS Code.
> - **Bagian yang Harus Terlihat:** Pastikan baris kode `crypto.createHmac('sha256', ...)`, `safeEqual(inputPin, ...)`, pengecekan `rate.blocked` (HTTP `429`), dan `setTimeout(r, 350)` terlihat utuh.

> **[REMINDER SCREENSHOT KODE — PIC: TIM HARDCODE]**
> - **Nomor & Judul:** Gambar 4.2 Potongan Kode Whitelist Action, Otorisasi Token & Injeksi Secret Serverless Proxy
> - **File Target:** `api/proxy.js`
> - **Fungsi / Blok Kode yang Di-SS:** Cari blok komentar `// 3. Validasi Whitelist Action & Otorisasi` hingga akhir bagian `// 4. Teruskan Permintaan ke Google Apps Script` di dalam `module.exports`, blok dari pengecekan `PUBLIC_ACTIONS.has(action)` hingga pemanggilan `fetch(gasUrl, ...)`, lalu screenshot menggunakan CodeSnap di VS Code.
> - **Bagian yang Harus Terlihat:** Pastikan baris kode `verifySessionToken(token)`, validasi regex `fileId` untuk `downloadAttachmentChunk`, `const forwardPayload = { ...body, secret: apiSecret }`, dan mekanisme `retryDelays` terlihat utuh.

> **[REMINDER SCREENSHOT KODE — PIC: TIM HARDCODE]**
> - **Nomor & Judul:** Gambar 4.3 Potongan Kode Penguncian Konkurensi (LockService), Anti-Duplikat NIK & Merge Berkas Revisi
> - **File Target:** `Code.gs`
> - **Fungsi / Blok Kode yang Di-SS:** Cari fungsi `handleSubmitCandidate(body)` (sekitar komentar `// 2. SUBMIT CANDIDATE`), blok dari baris `LockService.getScriptLock()` hingga pengecekan `conflictNikRow`, `findCandidateRowByNik(db, nik)`, dan `const savedFilesMap = Object.assign({}, existingFilesMap)`, lalu screenshot menggunakan CodeSnap di VS Code.
> - **Bagian yang Harus Terlihat:** Pastikan baris kode `lock.waitLock(25000)`, validasi `constantTimeEquals_` untuk `revisionToken`, pencegahan duplikasi NIK, `safeSheetValue_()`, dan `finally { lock.releaseLock(); }` terlihat utuh.

> **[REMINDER SCREENSHOT KODE — PIC: TIM HARDCODE]**
> - **Nomor & Judul:** Gambar 4.4 Potongan Kode Proteksi Arbitrary Google Drive File Read
> - **File Target:** `Code.gs`
> - **Fungsi / Blok Kode yang Di-SS:** Cari fungsi `isRegisteredCandidateFileId_(fileId)` dan fungsi `handleDownloadAttachmentChunk(body)` (bagian akhir file `Code.gs`), blok dari baris deklarasi masing-masing fungsi hingga penutup kurung kurawalnya, lalu screenshot menggunakan CodeSnap di VS Code.
> - **Bagian yang Harus Terlihat:** Pastikan baris kode validasi regex `fileId`, pencocokan terhadap kolom 11 `DB_KANDIDAT` (`parseDriveFilesColumn`), dan penolakan `if (!isRegisteredCandidateFileId_(fileId))` terlihat utuh.

---

## 5. Arsitektur Frontend, State Management & Konfigurasi PWA

### 5.1 State Management Portal Kandidat (`src/candidate/main.js`)
State terpusat dalam objek `state` ringan tanpa framework eksternal:
- `step` (`0..6`) & `lastFormStep`: navigasi wizard 7 langkah + *jump-back* ke langkah yang sudah dilewati.
- `docFiles` (`Map<docKey, { file, mimeType }>`): menyimpan berkas baru yang lolos validasi *magic bytes* di browser.
- `existingDocs` (`Map<docKey, { fileName, size, mimeType }>`): khusus mode revisi (`/?revisi=<token>`), menandai berkas lama dengan badge **`✓ Tersimpan`** agar kandidat cukup mengunggah ulang berkas yang ingin diganti/ditambah saja.
- `draftStorage` (`src/candidate/draft-storage.js`): *opt-in* di `localStorage` dengan kunci `epkb-dso-v21` dan `expires: Date.now() + 86400000` (24 jam), *debounced* `300 ms`.
- **Komponen UI Seragam:** `src/shared/custom-controls.js` mengganti seluruh `<select>` dan `<input type="date">` bawaan OS, sementara `src/shared/app-dialog.js` mengganti seluruh `alert`/`confirm`/`prompt` menggunakan elemen native `<dialog>` dengan `overscroll-behavior: contain` dan *light-dismiss fallback*.

### 5.2 State Management Portal Admin HRD (`src/hrd/main.js`)
Objek `state` mengelola seluruh tampilan enterprise secara reaktif:
- `allCandidates` & `filteredCandidates`: dataset dari `listCandidates` yang disaring oleh 4 KPI Card (`activeStatus`), pencarian teks, dan rentang tanggal.
- `selectedIds` & `expandedIds` (`Set`): seleksi massal *Bulk ZIP* dan status kartu *expandable* mobile.
- `sortKey`, `sortDir`, `page`, `pageSize`: pengurutan lokal Bahasa Indonesia (`Intl.Collator('id', { numeric: true })`) & pagination (`10/25/50/100`).
- `maskSensitive` (`sessionStorage: epkb_hrd_mask_sensitive`) & `hiddenCols` (`localStorage: epkb_hrd_hidden_cols`): penyamaran NIK/Rekening Bank Saqu secara *default* dan pengaturan visibilitas kolom.
- `activeDrawerId`, `activeDrawerTab` (`overview` \| `docs` \| `hrd` \| `activity`), `sessionActivities` (`Map`): Side Drawer 4 tab dengan generator **Terbilang Rupiah** otomatis saat HRD mengetik `f_gajiDpa`.
- **Streaming ZIP Exporter (`src/hrd/zip-exporter.js`):** Menjalankan orkestrasi per-sheet dengan `callHrdApiWithRetry()` (maks. 2× retry pada error transient, langsung berhenti pada `400/401/403/404`) dan mengemas `00_Berkas_Kandidat/*` + `01..08b_*.pdf` via JSZip.

> **[REMINDER SCREENSHOT KODE — PIC: TIM HARDCODE]**
> - **Nomor & Judul:** Gambar 4.5 Potongan Kode Orkestrator Streaming PDF & Perakitan ZIP Sisi Klien
> - **File Target:** `src/hrd/zip-exporter.js`
> - **Fungsi / Blok Kode yang Di-SS:** Cari fungsi `callHrdApiWithRetry()`, `downloadFileByChunks()`, dan `fetchCandidateArchiveFiles()` (bagian komentar `Mengambil seluruh file milik 1 kandidat`), blok dari baris deklarasi fungsi hingga penutup kurung kurawal fungsinya, lalu screenshot menggunakan CodeSnap di VS Code.
> - **Bagian yang Harus Terlihat:** Pastikan baris kode alur berurutan `prepareTemplateExport`, loop `exportTemplateSheet`, `downloadAttachmentChunk` (`ATTACHMENT_CHUNK_BYTES = 1500000`), dan `finally` `cleanupTemplateExport` terlihat utuh.

### 5.3 Konfigurasi PWA (`hrd-manifest.webmanifest` & `sw-hrd.js`)
- **Isolasi Scope:** `hrd-manifest.webmanifest` menetapkan `"start_url": "/hrd-portal"`, `"scope": "/hrd-portal"`, `"display": "standalone"`, dan `"theme_color": "#0754c7"`. Halaman publik kandidat (`/`) tidak pernah mendaftarkan Service Worker.
- **Strategi Cache (`sw-hrd.js` — `CACHE_NAME = 'epkb-hrd-shell-v2.26'`):**
  - *Install:* Pre-cache 18 aset *App Shell* (termasuk `/src/shared/app-dialog.js` dan seluruh modul HRD).
  - *Activate:* Menghapus otomatis seluruh cache lama berawalan `epkb-hrd-*`.
  - *Fetch:* Melewati metode non-`GET`, lintas-origin, dan **wajib *Network-Only*** untuk `url.pathname.startsWith('/api/')` demi privasi data pelamar; menggunakan *Network-First with Cache Fallback* untuk shell UI.

---

## 6. Panduan Deployment & Environment Variables

### 6.1 Setup Google Workspace (Master Spreadsheet & Apps Script)
1. Unggah templat Excel resmi perusahaan (`Kelengkapan PKB DSO.xlsx`) ke Google Drive, lalu simpan sebagai **Google Sheets** dengan 9 nama sheet persis sesuai Bab 3.3.
2. Buka **Extensions → Apps Script**, tempel isi file lokal `Code.gs`, lalu klik **Save**.
3. Buka **Project Settings (ikon roda gigi) → Script Properties → Add script property**:
   - **Property:** `API_SECRET_KEY` *(huruf besar semua, tanpa spasi)*
   - **Value:** kunci acak panjang (minimal 6 karakter secara teknis, **sangat disarankan 32 karakter acak penuh**).
4. Klik **Deploy → New deployment** → Type: **Web app** → Execute as: **Me** → Who has access: **Anyone** → **Authorize access** → salin URL `/exec`.
5. *Setiap ada pembaruan `Code.gs`:* klik **Deploy → Manage deployments → Edit → Version: New version → Deploy** (URL `/exec` tidak berubah).

### 6.2 Setup Repositori GitHub
1. Pastikan `.gitignore` memuat `*.gs`, `.env`, `.env.local`, dan `.vercel`.
2. Verifikasi sebelum push: `git ls-files "*.gs"` harus **kosong** (kode backend `Code.gs` tidak boleh masuk repositori publik/GitHub).

### 6.3 Setup Vercel & Environment Variables
1. Import repositori GitHub ke **Vercel Dashboard** (Framework Preset: **Other**).
2. Konfigurasikan **Settings → Environment Variables** (Environment: *Production* & *Preview*):

| Variabel | Wajib | Deskripsi & Standar Keamanan |
| :--- | :---: | :--- |
| `GAS_WEBAPP_URL` | Ya | URL Web App Google Apps Script berakhiran `/exec`. |
| `API_SECRET_KEY` | Ya | Harus **100% identik** dengan `API_SECRET_KEY` di Script Properties Apps Script (disarankan 32 karakter acak). |
| `ADMIN_PIN` | Ya | PIN/kata sandi login `/hrd-portal`. **Jangan gunakan NPK polos saja**; gunakan kombinasi ≥ 12 karakter (mis. pola `HrdDso@123456!`). |
| `SESSION_SIGNING_SECRET` | Opsional (Disarankan) | Kunci acak 32 karakter khusus penandatanganan HMAC-SHA256 sesi HRD (fallback ke hash `API_SECRET_KEY:ADMIN_PIN` bila tidak disetel). |

3. `vercel.json` secara otomatis menerapkan `maxDuration: 60` untuk `api/proxy.js` serta header keamanan global (`X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, `Permissions-Policy`, dan `Strict-Transport-Security`).
4. Setelah mengubah *Environment Variable*, lakukan **Deployments → Redeploy** agar nilai baru aktif di fungsi serverless.

---

## 7. Matriks Pengujian (Test Case QA) & Panduan Troubleshooting Teknis

### 7.1 Matriks Pengujian QA

| ID | Modul | Skenario Pengujian | Langkah Uji | Hasil yang Diharapkan |
| :---: | :--- | :--- | :--- | :--- |
| QA-01 | Kandidat | Validasi 16 Digit NIK & No. KK | Masukkan 15 digit atau huruf pada NIK/No. KK lalu klik Lanjut. | Form menolak lanjut, fokus otomatis ke input tidak valid, ikon centang hijau belum muncul. |
| QA-02 | Kandidat | Posisi Kustom & Surat Setor Uang | Pilih `Lainnya`, ketik `Cashier`, lengkapi seluruh langkah & submit. | Tersimpan `Cashier` di `DB_KANDIDAT`; saat unduh ZIP, `04_Surat_Setor_Uang.pdf` otomatis ikut ter-generate. |
| QA-03 | Upload | Validasi *Magic Bytes* & Batas 5 MB | Unggah file `.txt` yang diubah ekstensi menjadi `.pdf`, atau file > 5 MB. | Ditolak di browser (`pdf-uploader.js`) dan ditolak ulang di backend (`assembleSingleUploadedFile`). |
| QA-04 | Kandidat | Submit Tanpa NPWP & Tanpa TTD Digital | Kosongkan nomor & file NPWP di Langkah 2 & 7, lalu klik Simpan & Kirim. | Berhasil submit tanpa error, tidak ada kanvas TTD digital, dan seluruh PDF menyisakan ruang lega untuk TTD basah. |
| QA-05 | Keamanan | Anti-Duplikat NIK & Konkurensi | Daftar dua kali memakai NIK yang sama. | Request kedua ditolak dengan pesan generik tanpa membocorkan data pelamar pertama. |
| QA-06 | Keamanan | Rate Limit Brute-Force Login HRD | Masukkan `ADMIN_PIN` salah 5× berturut-turut di `/hrd-portal`. | Percobaan ke-6 diblokir HTTP `429` selama 15 menit dengan pesan waktu tunggu. |
| QA-07 | Keamanan | Proteksi Arbitrary Drive File Read | Kirim `downloadAttachmentChunk` dengan `fileId` Drive di luar `DB_KANDIDAT`. | Ditolak oleh `isRegisteredCandidateFileId_()` dengan pesan akses ditolak. |
| QA-08 | Revisi | Mode Revisi Cerdas (Tanpa Upload Ulang) | Terbitkan link revisi 24 jam, buka `/?revisi=...`, ubah 1 field lalu submit tanpa upload ulang berkas lama. | Berkas lama tampil `✓ Tersimpan`, tidak hilang setelah submit, dan token menjadi `Used = TRUE` (tidak bisa dipakai ulang). |
| QA-09 | HRD | Form Internal HRD & Auto-Terbilang | Isi Gaji `4.500.000`, Nama PT, Kode PT, NPK, Status Pegawai, Unit Kerja → Simpan. | Terbilang otomatis `EMPAT JUTA LIMA RATUS RIBU RUPIAH`, status menjadi `Siap Cetak`, nilai masuk presisi ke DPA/PDK/BPJS. |
| QA-10 | HRD | Streaming ZIP Satuan & Bulk | Unduh `.ZIP` untuk 1 kandidat dan 2+ kandidat sekaligus. | Progress bar berjalan mulus tanpa HTTP 504; file `.zip` berisi `01..08b_*.pdf` rapi + folder `00_Berkas_Kandidat/*`. |
| QA-11 | UI/UX | Dialog Corporate & Zero Native Pop-up | Uji Hapus Draft, Terbitkan Revisi, Kosongkan Antrean WA, & Salin Link fallback. | Muncul modal `<dialog class="app-dialog">` corporate Astra–Daihatsu (tidak ada pop-up bawaan browser). |
| QA-12 | Responsif | Uji Multi-Resolusi & PWA | Buka `/` & `/hrd-portal` di `360px`, `390px`, `768px`, `1280px`, `1920px`. | Zero *horizontal overflow*, custom dropdown/kalender seragam, dan `/hrd-portal` dapat diinstal sebagai PWA. |

### 7.2 Panduan Troubleshooting Teknis

| Gejala / Kode Error | Akar Masalah | Solusi Teknis |
| :--- | :--- | :--- |
| `Konfigurasi server belum aman: API_SECRET_KEY belum diatur di Script Properties` | `API_SECRET_KEY` belum disimpan di **Apps Script → Project Settings → Script Properties**, salah ketik nama property, atau panjangnya < 6 karakter. | Tambahkan/perbaiki property `API_SECRET_KEY` di Script Properties (samakan persis dengan Vercel), lalu **Deploy → Manage deployments → Edit → New version → Deploy**. |
| `Akses ditolak: API Secret Key tidak valid` | Nilai `API_SECRET_KEY` di Vercel berbeda dengan di Apps Script (atau mengandung spasi). | Samakan nilai keduanya tanpa spasi, lalu **Redeploy** di Vercel. |
| `Akses Web App Google Apps Script ditolak (HTTP 502)` | Deployment Web App belum diatur `Execute as: Me` & `Who has access: Anyone`, atau izin Drive/Sheets belum di-authorize. | Edit deployment aktif di Apps Script, pastikan akses `Anyone`, jalankan satu fungsi di editor untuk memicu dialog *Authorize access*, lalu deploy ulang. |
| Perubahan `Code.gs` tidak berefek di produksi | Hanya menekan **Save** tanpa membuat versi deployment baru. | Wajib klik **Deploy → Manage deployments → Edit → Version: New version → Deploy**. |
| Tombol `⬇ .ZIP` di Portal HRD *disabled* | Masih ada berkas wajib atau field wajib kandidat yang kosong (daftar field tampil pada banner kuning di Tab Ringkasan). | Klik tombol **Revisi** untuk mengirim tautan perbaikan 24 jam ke kandidat. |
| Error HTTP `429` saat login HRD | Terkena *rate limit* 5× salah PIN dalam 15 menit pada IP yang sama. | Tunggu hingga jendela 15 menit berakhir atau pastikan `ADMIN_PIN` yang dimasukkan sesuai dengan Vercel Environment Variables. |
| Folder `_TEMP_UPLOADS` menumpuk di Drive | Banyak sesi upload yang dibatalkan sebelum submit. | Sistem membersihkan otomatis folder > 2 jam setiap kali ada `beginUpload` baru; jika ingin langsung bersih, pindahkan isi `_TEMP_UPLOADS` ke Trash secara manual tanpa menyentuh folder bulanan `YYYY-MM/`. |

---

## Daftar Checklist Screenshot Blueprint

| No Gambar | Judul Gambar | PIC (Hardcode/UI) | Target File/Fungsi yang Di-SS |
| :---: | :--- | :---: | :--- |
| Gambar 1.1 | Tampilan Antarmuka Portal Kandidat (Desktop & Mobile) | UI | `/` (`index.html` — Langkah 1 & Langkah 2) |
| Gambar 1.2 | Tampilan Dashboard Enterprise Portal Admin HRD & Side Drawer 4 Tab | UI | `/hrd-portal` (`hrd-portal.html` — KPI, Tabel Sticky, Drawer) |
| Gambar 4.1 | Potongan Kode Validasi Login Admin HRD, Rate Limiting & Penandatanganan Session Token | Hardcode | `api/proxy.js` — `checkLoginRateLimit()`, `signSessionToken()`, `verifySessionToken()`, blok `action === 'adminLogin'` |
| Gambar 4.2 | Potongan Kode Whitelist Action, Otorisasi Token & Injeksi Secret Serverless Proxy | Hardcode | `api/proxy.js` — `module.exports` bagian Validasi Whitelist Action & Forward ke GAS |
| Gambar 4.3 | Potongan Kode Penguncian Konkurensi (LockService), Anti-Duplikat NIK & Merge Berkas Revisi | Hardcode | `Code.gs` — `handleSubmitCandidate(body)` |
| Gambar 4.4 | Potongan Kode Proteksi Arbitrary Google Drive File Read | Hardcode | `Code.gs` — `isRegisteredCandidateFileId_(fileId)` & `handleDownloadAttachmentChunk(body)` |
| Gambar 4.5 | Potongan Kode Orkestrator Streaming PDF & Perakitan ZIP Sisi Klien | Hardcode | `src/hrd/zip-exporter.js` — `callHrdApiWithRetry()`, `downloadFileByChunks()`, `fetchCandidateArchiveFiles()` |
| Gambar 5.1 | Tampilan Komponen Dialog Corporate (`<dialog>`) & Custom Date Picker | UI | `/` & `/hrd-portal` (`src/shared/app-dialog.js` & `src/shared/custom-controls.js`) |
