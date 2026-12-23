/**
 * Candidate Form Schema, Step Guides & Template Builders
 * Selaras dengan PRD v2.1 dan Mockup Referensi E-PKB DSO (Desktop & Mobile).
 */

export const DOCUMENT_SLOTS = [
  { key: 'cv',         code: 'CV',                   shortLabel: 'CV',         label: 'CV (Curriculum Vitae)',                                    required: false, hint: 'Scan PDF Daftar Riwayat Hidup terbaru (boleh menyusul via revisi HRD jika belum siap)' },
  { key: 'ijazah',     code: 'IJAZAH_NILAI',         shortLabel: 'Ijazah',     label: 'Ijazah + Nilai (Transkrip)',                               required: false, hint: 'Scan PDF Ijazah & Daftar Nilai/Transkrip pendidikan terakhir (boleh menyusul jika belum siap)' },
  { key: 'ktp',        code: 'KTP',                  shortLabel: 'KTP',        label: 'Fotocopy KTP',                                             required: false, hint: 'Scan PDF/foto e-KTP yang terbaca jelas (boleh menyusul jika KTP sedang dalam perbaikan/hilang)' },
  { key: 'akte_nikah', code: 'AKTE_NIKAH',           shortLabel: 'Akte Nikah', label: 'Fotocopy Akte Nikah (jika sudah menikah)',                 required: false, conditionalMarried: true, hint: 'Khusus status Menikah — boleh menyusul via revisi HRD jika belum siap' },
  { key: 'kk',         code: 'KK',                   shortLabel: 'KK',         label: 'Fotocopy Kartu Keluarga (KK)',                             required: false, hint: 'Scan PDF Kartu Keluarga lengkap (boleh menyusul jika KK sedang dalam perbaikan)' },
  { key: 'npwp',       code: 'NPWP',                 shortLabel: 'NPWP',       label: 'Fotocopy NPWP (opsional jika belum jadi)',                 required: false, hint: 'Scan PDF kartu/e-NPWP jika sudah ada (boleh kosong dulu jika belum jadi, dilengkapi via revisi HRD)' },
  { key: 'foto_merah', code: 'PAS_FOTO_FORMAL',      shortLabel: 'Pas Foto',   label: 'Pas Foto Formal (Latar Putih, Jas, Setengah Badan)',        required: false, hint: 'Pas foto terbaru latar belakang putih, berpakaian formal mengenakan jas, tampak setengah badan dari atas kepala hingga pinggang (PDF / JPG / PNG — boleh menyusul)' },
  { key: 'skck',       code: 'SKCK',                 shortLabel: 'SKCK',       label: 'SKCK Aktif (opsional jika belum jadi)',                    required: false, hint: 'Scan PDF SKCK aktif jika sudah ada (boleh kosong dulu jika SKCK belum jadi, dilengkapi via revisi HRD)' },
  { key: 'bank_saqu',  code: 'SS_BANK_SAQU',         shortLabel: 'Saqu',       label: 'SS Pembukaan Rekening Bank Saqu (tampak No. Rekening)',    required: false, hint: 'Screenshot/PDF aplikasi Bank Saqu yang menampilkan Nomor Rekening & Nama Anda (boleh menyusul)' },
  { key: 'bpjs_kes',   code: 'BPJS_KESEHATAN',       shortLabel: 'BPJS K',     label: 'Kartu BPJS Kesehatan (jika ada)',                          required: false, hint: 'Opsional — unggah jika sudah memiliki kartu BPJS Kesehatan' },
  { key: 'bpjs_tk',    code: 'BPJS_KETENAGAKERJAAN', shortLabel: 'BPJS TK',    label: 'Kartu BPJS Ketenagakerjaan / KPJ (jika ada)',              required: false, hint: 'Opsional — unggah jika sudah memiliki kartu BPJS TK/KPJ' }
];

export const PHYSICAL_DOCS_LIST = [
  'CV (Curriculum Vitae)',
  'Ijazah + Nilai (Transkrip Nilai)',
  'Fotocopy KTP',
  'Fotocopy Akte Nikah (jika sudah menikah)',
  'Fotocopy Kartu Keluarga (KK)',
  'Fotocopy NPWP (jika sudah ada)',
  'Pas Foto Formal (Latar Belakang Putih, Mengenakan Jas, Tampak Setengah Badan dari Atas Kepala hingga Pinggang)',
  'SKCK Aktif (jika sudah ada)'
];

export const REQUIRED_DOCS = DOCUMENT_SLOTS.map((d) => d.label);

export const SIDEBAR_LABELS = [
  'Persiapan',
  'Identitas diri',
  'Keluarga',
  'Pendidikan',
  'Pekerjaan',
  'Gambaran diri',
  'Dokumen'
];

export const STEP_TITLES = [
  'Persiapan Pengisian',
  'Identitas Diri & Posisi',
  'Lingkungan Keluarga & Ahli Waris',
  'Pendidikan & Bahasa',
  'Riwayat Pekerjaan & Minat',
  'Aktivitas Sosial & Gambaran Diri',
  'Rekening, BPJS & Dokumen'
];

export const STEP_SUBTITLES = [
  'Sebelum mulai, pastikan Anda menyiapkan berkas terpisah berikut.',
  'Lengkapi informasi pribadi dan posisi yang Anda lamar.',
  'Lengkapi informasi susunan keluarga dan data ahli waris.',
  'Lengkapi riwayat pendidikan formal, kursus, dan bahasa asing.',
  'Ceritakan pengalaman kerja dan 3 prioritas bidang pekerjaan Anda.',
  'Ceritakan aktivitas sosial, kelebihan, kekurangan, dan gambaran diri Anda.',
  'Lengkapi rekening Bank Saqu, BPJS, dan unggah masing-masing dokumen persyaratan terpisah.'
];

export const NEXT_BUTTON_LABELS = [
  'Mulai Pengisian →',
  'Lanjut ke Keluarga →',
  'Lanjut ke Pendidikan →',
  'Lanjut ke Pekerjaan →',
  'Lanjut ke Gambaran Diri →',
  'Lanjut ke Dokumen →',
  'Simpan & Kirim ✓'
];

export const STEP_GUIDES = [
  [
    'Scan terlebih dahulu berkas yang sudah siap ke format PDF/JPG/PNG sebelum mulai mengisi (berkas yang belum jadi boleh menyusul via revisi HRD).',
    'Siapkan: CV, Ijazah + Nilai, KTP, Akte Nikah (jika menikah), KK, NPWP, Pas Foto Formal (Latar Putih, Jas, Setengah Badan), SKCK Aktif, & SS Rekening Bank Saqu.',
    'Centang opsi draft jika menggunakan perangkat pribadi.',
    'Jangan lupa siapkan berkas fisik + berkas asli (termasuk Pas Foto Formal latar putih mengenakan jas setengah badan) untuk dibawa saat verifikasi.'
  ],
  [
    'Isi data sesuai KTP dan dokumen resmi.',
    'Pastikan NIK terdiri dari 16 digit angka.',
    'Gunakan huruf cetak (HURUF BESAR).',
    'Periksa kembali sebelum melanjutkan.'
  ],
  [
    'Isi data pasangan & anak jika sudah menikah (kosongkan jika belum).',
    'Lengkapi susunan orang tua & saudara kandung termasuk Anda.',
    'Tentukan ahli waris yang sah untuk form DPA & PDK.',
    'Pastikan tanggal lahir sesuai kartu keluarga.'
  ],
  [
    'Isi riwayat pendidikan terakhir (SMA/Dipl./S1) secara akurat.',
    'Kursus/sertifikasi & bahasa asing wajib dikonfirmasi: isi nama jika ada, atau ketik "-" pada baris 1 jika tidak ada.',
    'Klik tombol "+ Tambah" jika memiliki banyak sertifikasi kursus atau menguasai lebih dari 1 bahasa asing (10+ entri).',
    'Gunakan format tahun 4 digit (contoh: 2022).'
  ],
  [
    'Isi pengalaman kerja mulai dari perusahaan terbaru (maks. 5).',
    'Pilih 3 prioritas bidang pekerjaan yang berbeda satu sama lain.',
    'Tulis ekspektasi gaji dalam angka penuh tanpa titik/koma.',
    'Jika lulusan baru (fresh graduate), isi "-" pada kolom Perusahaan & Jabatan.'
  ],
  [
    'Sebutkan minimal 3 kelebihan (strong point) dan 3 kekurangan (weak point).',
    'Tulis gambaran diri secara jujur mengenai prinsip & target karier.',
    'Cantumkan organisasi, kenalan di Astra/DSO, & psikotes bila ada (isi "-" jika tidak ada).',
    'Periksa kembali ejaan sebelum ke langkah terakhir.'
  ],
  [
    'Pastikan nomor rekening Bank Saqu & nama pemegang sudah benar.',
    'Unggah berkas PDF/JPG/PNG yang sudah siap saat ini (maks. 5 MB/berkas).',
    'Jika ada berkas yang belum jadi atau sedang dalam perbaikan (misal SKCK, KTP, KK, NPWP), boleh dikosongkan dulu dan dilengkapi kemudian melalui link revisi dari HRD.',
    'Tanda tangan dilakukan secara langsung (tanda tangan basah) saat verifikasi berkas di kantor HRD Astra DSO.'
  ]
];

export const FLK_JOB_FIELDS = [
  'Administrasi',
  'Keuangan',
  'Penjualan',
  'Pemasaran',
  'Layanan pelanggan',
  'Teknik',
  'Logistik',
  'SDM',
  'Teknologi informasi',
  'Operasional'
];

const FAMILY_ROW_FIELDS = [
  ['nama', 'Nama lengkap', 'text', [], 'Contoh: BUDI SANTOSO (HURUF KAPITAL)'],
  ['nik', 'NIK (16 digit, untuk BPJS)', 'text', [], 'Contoh: 1871011505980001 (opsional)'],
  ['gender', 'Jenis kelamin (L/P)', 'select', ['L', 'P']],
  ['tempatLahir', 'Tempat lahir', 'text', [], 'Contoh: BANDAR LAMPUNG'],
  ['lahir', 'Tanggal lahir', 'date'],
  ['pendidikan', 'Pendidikan terakhir', 'select', ['SD', 'SMP', 'SMA/SMK', 'D1/D2/D3', 'D4/S1', 'S2/S3', 'Belum Sekolah', 'Tidak Sekolah']],
  ['pekerjaan', 'Pekerjaan', 'text', [], 'Contoh: KARYAWAN SWASTA / IRT / PELAJAR / WIRASWASTA'],
  ['alamat', 'Alamat', 'text', [], 'Contoh: JL. RADEN INTAN NO. 12, BANDAR LAMPUNG']
];

// =========================================================================
// TEMPLATE HELPER BUILDERS
// =========================================================================

function reqStar(required) {
  return required ? '<span class="req-star">*</span>' : '';
}

const UPPERCASE_FIELDS = new Set(['nama', 'panggilan', 'pemegang']);
const AUTOCOMPLETE_MAP = {
  nama: 'name',
  panggilan: 'nickname',
  email: 'email',
  hp: 'tel',
  telp: 'tel',
  alamat: 'street-address',
  kota: 'address-level2',
  kodePos: 'postal-code',
  tanggalLahir: 'bday'
};

const FIELD_EXTRA_ATTRS = {
  gelar: 'maxlength="16"',
  npwp: 'maxlength="20" inputmode="numeric"',
  hp: 'maxlength="13" inputmode="tel"',
  telp: 'maxlength="12" inputmode="tel"',
  kodePos: 'maxlength="5" inputmode="numeric"',
  rt: 'maxlength="3" inputmode="numeric"',
  rw: 'maxlength="3" inputmode="numeric"'
};

function buildField(key, label, type = 'text', options = [], required = false, placeholder = '') {
  const upperCls = UPPERCASE_FIELDS.has(key) ? 'class="input-upper"' : '';
  const autoAttr = `autocomplete="${AUTOCOMPLETE_MAP[key] || 'off'}"`;
  const extraAttr = FIELD_EXTRA_ATTRS[key] || '';
  const baseAttrs = `id="${key}" name="${key}" ${autoAttr} ${upperCls} ${extraAttr} ${required ? 'required' : ''} ${placeholder ? `placeholder="${placeholder}"` : ''}`;

  if (key === 'nik' || key === 'noKk') {
    const wrapId = key === 'nik' ? 'nikWrap' : 'noKkWrap';
    return `
      <label for="${key}">
        ${label}${reqStar(required)}
        <div class="nik-wrap" id="${wrapId}">
          <input ${baseAttrs} type="text" pattern="[0-9]{16}" maxlength="16" inputmode="numeric">
          <span class="nik-valid-icon" aria-hidden="true">✓</span>
        </div>
      </label>
    `;
  }

  let controlHtml = '';
  if (type === 'select') {
    const optionsHtml = options.map((opt) => `<option>${opt}</option>`).join('');
    controlHtml = `<select ${baseAttrs}><option value="">Pilih</option>${optionsHtml}</select>`;
  } else if (type === 'textarea') {
    controlHtml = `<textarea ${baseAttrs} rows="3"></textarea>`;
  } else {
    const numberAttrs = type === 'number' ? 'min="0"' : '';
    controlHtml = `<input ${baseAttrs} type="${type}" ${numberAttrs}>`;
  }

  const labelCls = type === 'textarea' ? 'class="field-full"' : '';
  return `<label for="${key}" ${labelCls}>${label}${reqStar(required)}${controlHtml}</label>`;
}

function buildRadioField(key, label, options, required = false) {
  const radios = options
    .map(
      (opt, idx) => `
        <label class="radio-opt">
          <input type="radio" name="${key}" value="${opt}" ${idx === 0 && required ? 'required' : ''}>
          <span>${opt}</span>
        </label>
      `
    )
    .join('');

  return `
    <div class="field-group">
      <span>${label}${reqStar(required)}</span>
      <div class="radio-row">${radios}</div>
    </div>
  `;
}

function buildSelect(key, label, options, required = false) {
  return buildField(key, label, 'select', options, required);
}

function buildGrid(...items) {
  return `<div class="fields">${items.join('')}</div>`;
}

function buildRowLabels(count, labelPrefix) {
  return Array.from({ length: count }, (_, idx) => `${labelPrefix} ${idx + 1}`);
}

function buildAccordionGroup(prefix, labels, fields, requiredRowIndexes = [], requiredKeySet = new Set()) {
  const reqSet = new Set(requiredRowIndexes);
  return labels
    .map((label, idx) => {
      const isRowReq = reqSet.has(idx);
      let hasAnyFieldReq = isRowReq;
      const inputs = fields.map(([k, title, type, opts, placeholder]) => {
        const fieldKey = `${prefix}_${idx}_${k}`;
        const isFieldReq = isRowReq || requiredKeySet.has(fieldKey);
        if (isFieldReq) hasAnyFieldReq = true;
        return buildField(fieldKey, title, type, opts, isFieldReq, isFieldReq ? (placeholder || '') : '');
      });
      const badge = hasAnyFieldReq ? '<span class="req-star">*</span>' : '';
      return `
        <article>
          <details ${idx === 0 || hasAnyFieldReq ? 'open' : ''}>
            <summary><span>${label}${badge}</span></summary>
            ${buildGrid(...inputs)}
          </details>
        </article>
      `;
    })
    .join('');
}

// =========================================================================
// PAGE CONTENT DEFINITIONS (STEP 1 PERSIAPAN S/D STEP 7 DOKUMEN)
// =========================================================================

function buildPage0Welcome() {
  const docsHtml = DOCUMENT_SLOTS.map(
    (doc) => {
      const tagLabel = doc.conditionalMarried ? 'Jika Menikah' : 'Boleh Menyusul';
      const tagCls = doc.conditionalMarried ? 'cond' : 'opt';
      return `
      <label class="prep-doc-item">
        <input type="checkbox" class="prep-check">
        <span class="prep-doc-label">${doc.label}</span>
        <span class="prep-doc-tag ${tagCls}">${tagLabel}</span>
      </label>
    `;
    }
  ).join('');

  const physicalHtml = PHYSICAL_DOCS_LIST.map((item) => `<li>${item}</li>`).join('');

  return `
    <div class="prep-cards">
      <div class="prep-chip">
        <span class="prep-chip-icon" aria-hidden="true">
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
        </span>
        <div>
          <strong>Estimasi waktu</strong>
          <span>± 10 – 15 menit</span>
        </div>
      </div>
      <div class="prep-chip">
        <span class="prep-chip-icon" aria-hidden="true">
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>
        </span>
        <div>
          <strong>Data tersimpan</strong>
          <span>otomatis (draft)</span>
        </div>
      </div>
    </div>

    <div class="prep-doc-box">
      <p class="prep-doc-title">Checklist Persiapan Berkas Unggah (Maks. 5 MB/berkas · Bisa Dicentang)</p>
      <p class="prep-doc-sub">Centang berkas yang sudah Anda siapkan (format PDF/JPG/PNG). Berkas yang belum jadi tetap boleh menyusul lewat link revisi HRD:</p>
      <div class="prep-doc-list">${docsHtml}</div>
    </div>

    <div class="prep-info-banner">
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#1055c4" stroke-width="2.2" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>
      <span>Setiap berkas diunggah terpisah di Langkah 7 dan <strong>nama file otomatis dirapikan sistem</strong> menjadi format <code>NAMA_POSISI_JENISDOKUMEN</code> (contoh: <code>BUDI_SALES_KTP.pdf</code>).</span>
    </div>

    <div class="prep-physical-box">
      <p class="prep-physical-title">Pengingat Berkas Fisik &amp; Asli (Wajib Dibawa Saat Verifikasi HRD)</p>
      <p class="prep-physical-sub">Selain unggah PDF di formulir ini, harap siapkan berkas fisik berikut beserta <strong>berkas aslinya</strong> untuk dibawa nanti:</p>
      <ul class="prep-physical-list">${physicalHtml}</ul>
    </div>

    <div class="consent-stack">
      <label class="consent-card">
        <input id="allowDraft" type="checkbox">
        <span>Izinkan penyimpanan draft otomatis pada perangkat ini (24 jam). Jangan gunakan pada perangkat bersama.</span>
      </label>
      <label class="consent-card">
        <input id="ready" type="checkbox" required>
        <span>Saya telah menyiapkan scan PDF berkas persyaratan, siap mengisi formulir, dan memahami penggunaan data untuk proses rekrutmen.</span>
      </label>
    </div>
  `;
}

export const POSISI_OPTIONS = ['Sales', 'Admin', 'Mekanik', 'Lainnya'];

function buildPage1Identity() {
  return buildGrid(
    buildSelect('posisi', 'Posisi yang dilamar', POSISI_OPTIONS, true),
    `<label for="posisiLainnya" id="posisiLainnyaWrap" hidden>Sebutkan posisi lainnya${reqStar(true)}<input id="posisiLainnya" name="posisiLainnya" autocomplete="off" type="text" placeholder="Ketik posisi yang dilamar (contoh: Kasir, Partman, Accounting)"></label>`,
    buildRadioField('gender', 'Jenis kelamin', ['Laki-laki', 'Perempuan'], true),
    buildField('nama', 'Nama lengkap (huruf cetak)', 'text', [], true, 'NAMA SESUAI KTP'),
    buildField('gelar', 'Gelar (opsional)', 'text', [], false, 'Contoh: S.E., A.Md., S.Kom (kosongkan jika tidak ada)'),
    buildSelect('agama', 'Agama', ['Islam', 'Kristen', 'Katolik', 'Hindu', 'Buddha', 'Konghucu', 'Lainnya'], true),
    buildField('panggilan', 'Nama panggilan', 'text', [], true, 'NAMA PANGGILAN'),
    buildField('nik', 'NIK (tepat 16 digit)', 'text', [], true, '16 digit KTP (contoh: 1871012304980001)'),
    buildField('noKk', 'No. Kartu Keluarga / KK (tepat 16 digit)', 'text', [], true, '16 digit KK (contoh: 1871010101010001)'),
    buildField('tempatLahir', 'Tempat lahir', 'text', [], true, 'Kota tempat lahir'),
    buildField('npwp', 'NPWP (opsional jika belum jadi)', 'text', [], false, '15-16 digit NPWP (boleh kosong dulu jika belum ada)'),
    buildField('tanggalLahir', 'Tanggal lahir', 'date', [], true),
    buildField('hp', 'No. HP / WhatsApp (format 08..., jangan +62)', 'tel', [], true, 'Contoh: 081234567890 (10-13 digit, awali 08)'),
    buildField('email', 'Email aktif', 'email', [], true, 'nama@email.com'),
    buildField('telp', 'No. Telepon Rumah (opsional, maks. 12 digit)', 'tel', [], false, 'Contoh: 0721701234 (kosongkan jika tidak ada)'),
    buildField('alamat', 'Alamat KTP', 'textarea', [], true, 'Jalan, nomor rumah, blok sesuai KTP'),
    buildField('rt', 'RT', 'text', [], true, 'Contoh: 001'),
    buildField('rw', 'RW', 'text', [], true, 'Contoh: 002'),
    buildField('kelurahan', 'Kelurahan / Desa', 'text', [], true, 'Nama kelurahan/desa'),
    buildField('kecamatan', 'Kecamatan', 'text', [], true, 'Nama kecamatan'),
    buildField('kota', 'Kota / Kabupaten', 'text', [], true, 'Nama kota/kabupaten'),
    buildField('kodePos', 'Kode pos (5 digit)', 'text', [], true, 'Contoh: 35141'),
    buildSelect('rumah', 'Status rumah yang ditempati', ['Rumah Pribadi', 'Rumah Orang Tua', 'Kontrak', 'Sewa', 'Kost', 'Lain-lain'], true),
    buildSelect('kendaraan', 'Kendaraan yang digunakan', ['Motor', 'Mobil', 'Kendaraan Umum'], true)
  );
}

function buildPage2Family() {
  return [
    buildGrid(
      buildSelect('nikah', 'Status pernikahan', ['Single', 'Tunangan', 'Menikah', 'Bercerai'], true),
      buildField('tanggalNikah', 'Tanggal pernikahan / tunangan / cerai', 'date', [], false),
      buildSelect(
        'dpa',
        'Status keluarga DPA',
        [
          'Tidak kawin',
          'Kawin tanpa anak',
          'Kawin - 1 anak',
          'Kawin - 2 anak',
          'Kawin - 3 anak',
          'Kawin - > 3 anak'
        ],
        true
      ),
      buildSelect('darah', 'Golongan darah', ['A', 'B', 'AB', 'O', 'Tidak tahu'], true)
    ),
    '<h3>Keluarga inti (Wajib jika Menikah)</h3>',
    buildAccordionGroup('inti', ['Pasangan', ...buildRowLabels(4, 'Anak')], FAMILY_ROW_FIELDS),
    '<h3>Orang tua &amp; saudara kandung</h3>',
    buildAccordionGroup(
      'asal',
      ['Ayah', 'Ibu Kandung', ...buildRowLabels(7, 'Anak')],
      FAMILY_ROW_FIELDS,
      [],
      new Set([
        'asal_0_nama', 'asal_0_gender', 'asal_0_lahir', 'asal_0_pekerjaan',
        'asal_1_nama', 'asal_1_gender', 'asal_1_lahir', 'asal_1_pekerjaan'
      ])
    ),
    '<h3>Penunjukan Ahli Waris</h3>',
    buildGrid(
      buildField('warisNama', 'Nama ahli waris', 'text', [], true, 'Nama lengkap ahli waris'),
      buildField('warisHubungan', 'Hubungan keluarga', 'text', [], true, 'Contoh: Ibu / Ayah / Suami / Istri'),
      buildSelect('warisGender', 'Jenis kelamin ahli waris (L/P)', ['L', 'P'], true),
      buildField('warisLahir', 'Tanggal lahir ahli waris', 'date', [], false),
      buildField('warisPekerjaan', 'Pekerjaan ahli waris', 'text', [], false, 'Contoh: Ibu Rumah Tangga / Wiraswasta'),
      buildField('warisAlamat', 'Alamat ahli waris', 'textarea', [], true, 'Alamat lengkap ahli waris')
    )
  ].join('');
}

export const REPEATABLE_GROUPS = {
  kursus: {
    labelPrefix: 'Kursus / Sertifikasi',
    fields: [
      ['nama', 'Nama kursus / sertifikasi', 'text', [], "Nama kursus (ketik '-' jika tidak ada)"],
      ['institusi', 'Penyelenggara / institusi', 'text', [], 'Nama lembaga penyelenggara'],
      ['tahun', 'Tahun', 'text', [], 'Contoh: 2024']
    ]
  },
  bahasa: {
    labelPrefix: 'Bahasa asing',
    fields: [
      ['nama', 'Bahasa', 'text', [], "Contoh: Bahasa Inggris (ketik '-' jika tidak ada)"],
      ['lisan', 'Lisan', 'select', ['Kurang', 'Cukup', 'Baik']],
      ['tulisan', 'Tulisan', 'select', ['Kurang', 'Cukup', 'Baik']]
    ]
  }
};

export function buildRepeatableItem(groupKey, idx, openByDefault = false) {
  const cfg = REPEATABLE_GROUPS[groupKey];
  if (!cfg) return '';
  const inputs = cfg.fields.map(([k, title, type, opts, placeholder]) => {
    const isPrimaryFirst = idx === 0 && k === 'nama';
    return buildField(`${groupKey}_${idx}_${k}`, title, type, opts, isPrimaryFirst, placeholder || '');
  });
  const starBadge = idx === 0 ? reqStar(true) : '';
  const removeBtn =
    idx > 0
      ? `<button type="button" class="row-remove-btn" data-remove-row="${groupKey}" data-row-index="${idx}" title="Hapus baris ini">✕ Hapus</button>`
      : '';
  return `
    <article data-repeat-item="${groupKey}" data-row-index="${idx}">
      <details ${idx === 0 || openByDefault ? 'open' : ''}>
        <summary>
          <span class="repeat-title">${cfg.labelPrefix} ${idx + 1}${starBadge}</span>
          ${removeBtn}
        </summary>
        ${buildGrid(...inputs)}
      </details>
    </article>
  `;
}

function buildPage3Education() {
  const smaBlock = buildAccordionGroup(
    'formal',
    ['SMA / SMK / MA'],
    [
      ['sekolah', 'Nama sekolah', 'text', [], 'Contoh: SMKN 1 BANDAR LAMPUNG'],
      ['jurusan', 'Jurusan', 'text', [], 'Contoh: IPA / IPS / AKUNTANSI / TKJ'],
      ['tempat', 'Kota / alamat sekolah', 'text', [], 'Contoh: BANDAR LAMPUNG'],
      ['masuk', 'Tahun masuk', 'text', [], 'Contoh: 2018'],
      ['lulus', 'Tahun lulus', 'text', [], 'Contoh: 2021'],
      ['status', 'Status kelulusan', 'select', ['Lulus', 'Tidak Lulus']],
      ['nilai', 'Nilai rata-rata', 'text', [], 'Contoh: 85.5']
    ],
    [0]
  );

  const buildCollegeBlock = (idx, title, schoolPh, fakPh, jurPh, prodiPh) => {
    const fields = [
      ['sekolah', 'Nama kampus / universitas', 'text', [], schoolPh],
      ['fakultas', 'Jenjang / Fakultas (isi jenjang jika tanpa fakultas)', 'text', [], fakPh],
      ['jurusan', 'Jurusan', 'text', [], jurPh],
      ['prodi', 'Program Studi (Prodi)', 'text', [], prodiPh],
      ['tempat', 'Kota / alamat kampus', 'text', [], 'Contoh: BANDAR LAMPUNG'],
      ['masuk', 'Tahun masuk', 'text', [], 'Contoh: 2021'],
      ['lulus', 'Tahun lulus', 'text', [], 'Contoh: 2024'],
      ['status', 'Status kelulusan', 'select', ['Lulus', 'Tidak Lulus']],
      ['nilai', 'IPK', 'text', [], 'Contoh: 3.55']
    ];
    const inputs = fields.map(([k, label, type, opts, ph]) =>
      buildField(`formal_${idx}_${k}`, label, type, opts, false, ph)
    );
    return `
      <article>
        <details>
          <summary><span>${title}</span></summary>
          ${buildGrid(...inputs)}
        </details>
      </article>
    `;
  };

  return [
    '<h3>Pendidikan Formal (Wajib isi SMA/SMK; Diploma &amp; S1 sesuai jenjang Anda)</h3>',
    smaBlock,
    buildCollegeBlock(
      1,
      'Diploma (D1 / D2 / D3 / D4) — Opsional',
      'Contoh: POLITEKNIK NEGERI LAMPUNG',
      'Contoh: D3 / FAKULTAS EKONOMI & BISNIS',
      'Contoh: EKONOMI & BISNIS',
      'Contoh: AKUNTANSI PERPAJAKAN'
    ),
    buildCollegeBlock(
      2,
      'Sarjana (S1 / S2) — Opsional',
      'Contoh: UNIVERSITAS LAMPUNG',
      'Contoh: FAKULTAS EKONOMI & BISNIS (S1)',
      'Contoh: MANAJEMEN / AKUNTANSI',
      'Contoh: MANAJEMEN PEMASARAN'
    ),
    '<h3>Pendidikan Non-Formal / Kursus &amp; Sertifikasi <span class="opt-tag">(Ketik "-" jika tidak ada)</span></h3>',
    `<div id="kursusList" data-repeat-list="kursus">${buildRepeatableItem('kursus', 0, true)}</div>`,
    '<button type="button" class="btn-add-row" data-add-row="kursus">+ Tambah Kursus / Sertifikasi</button>',
    '<h3>Kemampuan Bahasa Asing <span class="opt-tag">(Ketik "-" jika tidak ada)</span></h3>',
    `<div id="bahasaList" data-repeat-list="bahasa">${buildRepeatableItem('bahasa', 0, true)}</div>`,
    '<button type="button" class="btn-add-row" data-add-row="bahasa">+ Tambah Bahasa Asing</button>'
  ].join('');
}

function buildPage4Experience() {
  const priorityFields = buildRowLabels(3, 'Prioritas').map((label, idx) =>
    buildSelect(`prioritas${idx}`, label, FLK_JOB_FIELDS, true)
  );

  return [
    '<h3>Pengalaman Kerja (Isi "-" pada Perusahaan &amp; Jabatan jika Fresh Graduate)</h3>',
    buildAccordionGroup(
      'kerja',
      buildRowLabels(5, 'Pengalaman kerja'),
      [
        ['perusahaan', 'Perusahaan', 'text', [], "Nama perusahaan (isi '-' jika belum pernah bekerja)"],
        ['jabatan', 'Jabatan', 'text', [], "Jabatan terakhir (isi '-' jika belum pernah)"],
        ['mulai', 'Mulai', 'date'],
        ['akhir', 'Akhir', 'date'],
        ['gaji', 'Gaji', 'number', [], '0'],
        ['alasan', 'Alasan keluar', 'textarea', [], "Alasan pindah (isi '-' jika belum pernah)"]
      ],
      [],
      new Set(['kerja_0_perusahaan'])
    ),
    '<h3>Minat Pekerjaan &amp; Ekspektasi</h3>',
    buildGrid(
      buildField('favorit', 'Perusahaan paling disenangi', 'text', [], true, "Nama perusahaan (isi '-' jika belum pernah)"),
      buildField('favoritAlasan', 'Alasan', 'textarea', [], true, "Jelaskan alasan (isi '-' jika belum pernah)"),
      ...priorityFields,
      buildField('ekspektasi', 'Ekspektasi gaji (Rp)', 'number', [], true, 'Contoh: 4500000')
    )
  ].join('');
}

function buildPage5SocialAndProfile() {
  const strongFields = buildRowLabels(3, 'Strong point').map((label, idx) =>
    buildField(`strong${idx}`, label, 'text', [], true, `Kelebihan diri ke-${idx + 1}`)
  );
  const weakFields = buildRowLabels(3, 'Weak point').map((label, idx) =>
    buildField(`weak${idx}`, label, 'text', [], true, `Kekurangan diri ke-${idx + 1}`)
  );

  return [
    buildGrid(
      buildField('hobi', 'Hobi / kegemaran (boleh lebih dari satu, pisahkan dengan koma)', 'textarea', [], true, 'Contoh: Olahraga, Membaca, Memasak, Fotografi, Traveling (tulis semua hobi Anda)'),
      buildField('luang', 'Pengisi waktu luang', 'text', [], true, 'Cara Anda mengisi waktu luang')
    ),
    '<h3>Organisasi</h3>',
    buildAccordionGroup(
      'organisasi',
      buildRowLabels(2, 'Organisasi'),
      [
        ['nama', 'Nama organisasi', 'text', [], "Nama organisasi (isi '-' jika tidak ada)"],
        ['jabatan', 'Jabatan', 'text', [], "Jabatan (isi '-' jika tidak ada)"],
        ['periode', 'Periode', 'text', [], "Periode tahun (isi '-' jika tidak ada)"]
      ],
      [0]
    ),
    '<h3>Kenalan di Perusahaan</h3>',
    buildAccordionGroup(
      'kenalan',
      buildRowLabels(2, 'Kenalan'),
      [
        ['nama', 'Nama kenalan', 'text', [], "Nama kenalan di Astra/DSO (isi '-' jika tidak ada)"],
        ['hubungan', 'Hubungan', 'text', [], "Hubungan (isi '-' jika tidak ada)"],
        ['jabatan', 'Jabatan', 'text', [], "Jabatan (isi '-' jika tidak ada)"]
      ],
      [0]
    ),
    '<h3>Riwayat Psikotes</h3>',
    buildAccordionGroup(
      'psikotes',
      buildRowLabels(2, 'Psikotes'),
      [
        ['tempat', 'Tempat psikotes', 'text', [], "Tempat (isi '-' jika belum pernah)"],
        ['tahun', 'Tahun', 'text', [], "Tahun (isi '-' jika belum pernah)"],
        ['tujuan', 'Tujuan', 'text', [], "Tujuan (isi '-' jika belum pernah)"]
      ],
      [0]
    ),
    '<h3>Gambaran Diri</h3>',
    buildGrid(
      ...strongFields,
      ...weakFields,
      buildField('essay', 'Esai gambaran diri', 'textarea', [], true, 'Ceritakan prinsip hidup, ambisi, dan gambaran diri Anda')
    )
  ].join('');
}

function buildPage6BankAndSignature() {
  const uploadCardsHtml = DOCUMENT_SLOTS.map(
    (slot) => `
      <div class="doc-upload-card" id="docCard_${slot.key}" data-doc-key="${slot.key}">
        <div class="doc-upload-head">
          <div>
            <strong class="doc-upload-title">${slot.label}<span id="docStar_${slot.key}">${slot.required ? reqStar(true) : ''}</span></strong>
            <span class="doc-upload-hint">${slot.hint}</span>
          </div>
          <span class="doc-upload-badge opt" id="docBadge_${slot.key}">
            ${slot.conditionalMarried ? 'Jika Menikah' : 'Boleh Menyusul'}
          </span>
        </div>
        <div class="doc-upload-input-row">
          <input
            type="file"
            id="docFile_${slot.key}"
            data-doc-input="${slot.key}"
            accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
          >
          <button type="button" class="doc-remove-btn" id="docRemove_${slot.key}" data-doc-remove="${slot.key}" hidden title="Hapus berkas">✕</button>
        </div>
        <small class="doc-upload-info" id="docInfo_${slot.key}">Format PDF (NAMA_POSISI) / JPG / PNG · Maks. 5 MB</small>
      </div>
    `
  ).join('');

  return `
    <div class="bankhead">
      <span>◈</span>
      <div>
        <b>Bank Saqu</b>
        <small>Rekening penggajian resmi</small>
      </div>
    </div>
    ${buildGrid(
      buildField('rekening', 'No. rekening Bank Saqu', 'text', [], true, 'Nomor rekening Bank Saqu aktif'),
      buildField('bankAlamat', 'Cabang / Alamat Bank Saqu', 'text', [], true, 'Contoh: KCP Bandar Lampung / Digital'),
      buildField('pemegang', 'Nama pemegang rekening', 'text', [], true, 'NAMA SESUAI REKENING'),
      buildField('bpjsKes', 'No. kartu BPJS Kesehatan (opsional)', 'text', [], false, '13 digit (kosongkan jika belum ada)'),
      buildField('faskes', 'Nama Faskes Tingkat 1 / Puskesmas Terdekat (cek di Mobile JKN)', 'text', [], true, 'Contoh: Puskesmas Panjang / Klinik Pratama (tertera di aplikasi Mobile JKN)'),
      buildField('faskesKode', 'Kode Faskes Tk. I (opsional, ada di Mobile JKN)', 'text', [], false, 'Kode faskes jika diketahui'),
      buildField('gigi', 'Nama Faskes Dokter Gigi (cek di Mobile JKN)', 'text', [], true, "Nama klinik/dokter gigi di JKN (ketik '-' jika tidak ada)"),
      buildField('gigiKode', 'Kode Faskes Dokter Gigi (opsional)', 'text', [], false, 'Kode faskes gigi jika diketahui'),
      buildRadioField('bpjsTkStatus', 'Pernah terdaftar BPJS Ketenagakerjaan?', ['Belum', 'Sudah'], true),
      `<label for="kpj" id="kpjWrap" hidden>Nomor KPJ BPJS Ketenagakerjaan${reqStar(true)}<input id="kpj" name="kpj" autocomplete="off" type="text" placeholder="Masukkan Nomor KPJ Anda"></label>`
    )}
    <article>
      <div class="doc-section-head">
        <h3>Unggah Berkas Persyaratan (Opsional / Boleh Menyusul via Revisi HRD)</h3>
        <span class="doc-counter-pill" id="docUploadedCounter">0 / 11 Berkas Diunggah</span>
      </div>
      <p style="margin:0 0 12px;font-size:12.5px;color:#475569;line-height:1.5;">
        Unggah berkas yang sudah Anda miliki sekarang. Apabila ada berkas yang belum jadi atau sedang dalam perbaikan (misalnya SKCK, KTP, KK, atau NPWP), Anda tetap bisa mengirim formulir dan melengkapinya kemudian melalui tautan revisi dari HRD.
      </p>
      <div class="doc-upload-grid">${uploadCardsHtml}</div>
    </article>
    <label class="consent-card">
      <input type="checkbox" name="declare" required>
      <span>Saya menyatakan seluruh data dan berkas dokumen yang diunggah adalah benar serta siap menandatangani formulir secara langsung (tanda tangan basah) saat verifikasi HRD.</span>
    </label>
  `;
}

/**
 * Menghasilkan markup HTML lengkap untuk 7 layar formulir kandidat.
 * @returns {string}
 */
export function buildPagesMarkup() {
  const pages = [
    buildPage0Welcome(),
    buildPage1Identity(),
    buildPage2Family(),
    buildPage3Education(),
    buildPage4Experience(),
    buildPage5SocialAndProfile(),
    buildPage6BankAndSignature()
  ];

  return pages
    .map(
      (body, idx) => `
        <section id="page${idx}" ${idx ? 'hidden' : ''}>
          <h2>${STEP_TITLES[idx]}</h2>
          <p class="subtitle">${STEP_SUBTITLES[idx]}</p>
          ${body}
        </section>
      `
    )
    .join('');
}
