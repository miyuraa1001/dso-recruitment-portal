/**
 * Candidate Form Schema, Step Guides & Template Builders
 * Selaras dengan PRD v2.1 dan Mockup Referensi E-PKB DSO (Desktop & Mobile).
 */

export const REQUIRED_DOCS = [
  'KTP',
  'Kartu Keluarga (KK)',
  'NPWP',
  'Ijazah terakhir',
  'SKCK aktif',
  'Rekening Bank Saqu',
  'Kartu BPJS Kesehatan (jika ada)',
  'Kartu BPJS Ketenagakerjaan (jika ada)'
];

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
  'Rekening, BPJS & Tanda Tangan'
];

export const STEP_SUBTITLES = [
  'Sebelum mulai, pastikan Anda menyiapkan dokumen berikut.',
  'Lengkapi informasi pribadi dan posisi yang Anda lamar.',
  'Lengkapi informasi susunan keluarga dan data ahli waris.',
  'Lengkapi riwayat pendidikan formal, kursus, dan bahasa asing.',
  'Ceritakan pengalaman kerja dan 3 prioritas bidang pekerjaan Anda.',
  'Ceritakan aktivitas sosial, kelebihan, kekurangan, dan gambaran diri Anda.',
  'Lengkapi rekening Bank Saqu, BPJS, lampiran PDF, dan tanda tangan digital.'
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
    'Gabungkan seluruh berkas fisik menjadi 1 file PDF (maks. 10 MB).',
    'Pastikan hasil pindai jelas, tidak buram, dan tegak lurus.',
    'Centang opsi draft jika menggunakan perangkat pribadi.',
    'Siapkan nomor rekening Bank Saqu aktif Anda.'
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
    'Cantumkan kursus atau pelatihan relevan jika pernah mengikuti.',
    'Pilih tingkat penguasaan bahasa lisan dan tulisan secara jujur.',
    'Gunakan format tahun 4 digit (contoh: 2022).'
  ],
  [
    'Isi pengalaman kerja mulai dari perusahaan terbaru (maks. 5).',
    'Pilih 3 prioritas bidang pekerjaan yang berbeda satu sama lain.',
    'Tulis ekspektasi gaji dalam angka penuh tanpa titik/koma.',
    'Kosongkan pengalaman kerja jika Anda lulusan baru (fresh graduate).'
  ],
  [
    'Sebutkan minimal 3 kelebihan (strong point) dan 3 kekurangan (weak point).',
    'Tulis gambaran diri secara jujur mengenai prinsip & target karier.',
    'Cantumkan kenalan di Astra/DSO bila ada (kosongkan bila tidak ada).',
    'Periksa kembali ejaan sebelum ke langkah terakhir.'
  ],
  [
    'Pastikan nomor rekening Bank Saqu & nama pemegang sudah benar.',
    'Unggah 1 file PDF gabungan (maks. 10 MB) yang terbaca jelas.',
    'Bubuhkan tanda tangan digital rapi pada kotak kanvas.',
    'Centang pernyataan kebenaran data sebelum menekan Simpan & Kirim.'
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
  ['nama', 'Nama'],
  ['lahir', 'Tanggal lahir', 'date'],
  ['pekerjaan', 'Pekerjaan'],
  ['alamat', 'Alamat']
];

// =========================================================================
// TEMPLATE HELPER BUILDERS
// =========================================================================

function reqStar(required) {
  return required ? '<span class="req-star">*</span>' : '';
}

const UPPERCASE_FIELDS = new Set(['nama', 'panggilan', 'pemegang']);

function buildField(key, label, type = 'text', options = [], required = false, placeholder = '') {
  const upperCls = UPPERCASE_FIELDS.has(key) ? 'class="input-upper"' : '';
  const baseAttrs = `id="${key}" name="${key}" ${upperCls} ${required ? 'required' : ''} ${placeholder ? `placeholder="${placeholder}"` : ''}`;

  if (key === 'nik') {
    return `
      <label for="${key}">
        ${label}${reqStar(required)}
        <div class="nik-wrap" id="nikWrap">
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

function buildAccordionGroup(prefix, labels, fields) {
  return labels
    .map((label, idx) => {
      const inputs = fields.map(([k, title, type, opts]) =>
        buildField(`${prefix}_${idx}_${k}`, title, type, opts)
      );
      return `
        <article>
          <details ${idx === 0 ? 'open' : ''}>
            <summary>${label}</summary>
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
  const docsHtml = REQUIRED_DOCS.map(
    (doc) => `
      <div class="prep-doc-item">
        <span class="prep-box-icon" aria-hidden="true"></span>
        <span>${doc}</span>
      </div>
    `
  ).join('');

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
      <p class="prep-doc-title">1 file PDF gabungan (maks. 10 MB)</p>
      <p class="prep-doc-sub">berisi dokumen:</p>
      <div class="prep-doc-list">${docsHtml}</div>
    </div>

    <div class="prep-info-banner">
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#1055c4" stroke-width="2.2" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>
      <span>Pastikan dokumen terbaca jelas dan dalam format PDF.</span>
    </div>

    <div class="consent-stack">
      <label class="consent-card">
        <input id="allowDraft" type="checkbox">
        <span>Izinkan penyimpanan draft otomatis pada perangkat ini (24 jam). Jangan gunakan pada perangkat bersama.</span>
      </label>
      <label class="consent-card">
        <input id="ready" type="checkbox" required>
        <span>Saya siap mengisi formulir dan memahami penggunaan data untuk proses rekrutmen.</span>
      </label>
    </div>
  `;
}

function buildPage1Identity() {
  return buildGrid(
    buildSelect(
      'posisi',
      'Posisi yang dilamar',
      [
        'Sales Executive',
        'Counter Sales',
        'Kasir / Cashier',
        'Administrasi',
        'Accounting',
        'Service / Mekanik',
        'Partman / Gudang',
        'Lainnya'
      ],
      true
    ),
    buildRadioField('gender', 'Jenis kelamin', ['Laki-laki', 'Perempuan'], true),
    buildField('nama', 'Nama lengkap (huruf cetak)', 'text', [], true, 'NAMA SESUAI KTP'),
    buildSelect('agama', 'Agama', ['Islam', 'Kristen', 'Katolik', 'Hindu', 'Buddha', 'Konghucu', 'Lainnya']),
    buildField('panggilan', 'Nama panggilan', 'text', [], false, 'NAMA PANGGILAN'),
    buildField('nik', 'NIK (16 digit)', 'text', [], true, '16 digit nomor KTP'),
    buildField('tempatLahir', 'Tempat lahir', 'text', [], true, 'Kota tempat lahir'),
    buildField('npwp', 'NPWP', 'text', [], false, 'Nomor NPWP (jika ada)'),
    buildField('tanggalLahir', 'Tanggal lahir', 'date', [], true),
    buildField('hp', 'No. HP / WhatsApp', 'tel', [], true, '08xxxxxxxxxx'),
    buildField('email', 'Email aktif', 'email', [], true, 'nama@email.com'),
    buildField('telp', 'Telepon rumah', 'tel'),
    buildField('alamat', 'Alamat KTP', 'textarea', [], true, 'Jalan, nomor rumah, blok'),
    buildField('rt', 'RT'),
    buildField('rw', 'RW'),
    buildField('kelurahan', 'Kelurahan / Desa'),
    buildField('kecamatan', 'Kecamatan'),
    buildField('kota', 'Kota / Kabupaten', 'text', [], false),
    buildField('kodePos', 'Kode pos'),
    buildSelect('rumah', 'Status rumah', ['Milik sendiri', 'Orang tua', 'Sewa', 'Lainnya']),
    buildField('kendaraan', 'Kendaraan yang digunakan')
  );
}

function buildPage2Family() {
  return [
    buildGrid(
      buildSelect('nikah', 'Status pernikahan', ['Single', 'Tunangan', 'Menikah', 'Bercerai'], true),
      buildField('tanggalNikah', 'Tanggal pernikahan', 'date'),
      buildSelect('dpa', 'Status keluarga DPA', [
        'Tidak kawin',
        'Kawin tanpa anak',
        'Kawin - 1 anak',
        'Kawin - 2 anak',
        'Kawin - 3 anak',
        'Kawin - > 3 anak'
      ]),
      buildSelect('darah', 'Golongan darah', ['A', 'B', 'AB', 'O', 'Tidak tahu'])
    ),
    '<h3>Keluarga inti</h3>',
    buildAccordionGroup('inti', ['Pasangan', ...buildRowLabels(4, 'Anak')], FAMILY_ROW_FIELDS),
    '<h3>Orang tua &amp; saudara kandung</h3>',
    buildAccordionGroup('asal', ['Ayah', 'Ibu', ...buildRowLabels(7, 'Anak')], FAMILY_ROW_FIELDS),
    '<h3>Penunjukan Ahli Waris</h3>',
    buildGrid(
      buildField('warisNama', 'Nama ahli waris'),
      buildField('warisHubungan', 'Hubungan keluarga'),
      buildField('warisAlamat', 'Alamat ahli waris', 'textarea')
    )
  ].join('');
}

function buildPage3Education() {
  return [
    '<h3>Pendidikan Formal</h3>',
    buildAccordionGroup('formal', ['SMA', 'Dipl.', 'S1'], [
      ['sekolah', 'Institusi'],
      ['jurusan', 'Jurusan'],
      ['masuk', 'Tahun masuk'],
      ['lulus', 'Tahun lulus'],
      ['nilai', 'Nilai / IPK']
    ]),
    '<h3>Pendidikan Non-Formal (Kursus)</h3>',
    buildAccordionGroup('kursus', buildRowLabels(2, 'Kursus'), [
      ['nama', 'Nama kursus'],
      ['institusi', 'Institusi'],
      ['tahun', 'Tahun']
    ]),
    '<h3>Kemampuan Bahasa Asing</h3>',
    buildAccordionGroup('bahasa', buildRowLabels(2, 'Bahasa asing'), [
      ['nama', 'Bahasa'],
      ['lisan', 'Lisan', 'select', ['Kurang', 'Cukup', 'Baik']],
      ['tulisan', 'Tulisan', 'select', ['Kurang', 'Cukup', 'Baik']]
    ])
  ].join('');
}

function buildPage4Experience() {
  const priorityFields = buildRowLabels(3, 'Prioritas').map((label, idx) =>
    buildSelect(`prioritas${idx}`, label, FLK_JOB_FIELDS, true)
  );

  return [
    '<h3>Pengalaman Kerja</h3>',
    buildAccordionGroup('kerja', buildRowLabels(5, 'Pengalaman kerja'), [
      ['perusahaan', 'Perusahaan'],
      ['jabatan', 'Jabatan'],
      ['mulai', 'Mulai', 'date'],
      ['akhir', 'Akhir', 'date'],
      ['gaji', 'Gaji', 'number'],
      ['alasan', 'Alasan keluar', 'textarea']
    ]),
    '<h3>Minat Pekerjaan &amp; Ekspektasi</h3>',
    buildGrid(
      buildField('favorit', 'Perusahaan paling disenangi'),
      buildField('favoritAlasan', 'Alasan', 'textarea'),
      ...priorityFields,
      buildField('ekspektasi', 'Ekspektasi gaji (Rp)', 'number', [], true)
    )
  ].join('');
}

function buildPage5SocialAndProfile() {
  const strongFields = buildRowLabels(3, 'Strong point').map((label, idx) =>
    buildField(`strong${idx}`, label, 'text', [], true)
  );
  const weakFields = buildRowLabels(3, 'Weak point').map((label, idx) =>
    buildField(`weak${idx}`, label, 'text', [], true)
  );

  return [
    buildGrid(buildField('hobi', 'Hobi'), buildField('luang', 'Pengisi waktu luang')),
    '<h3>Organisasi</h3>',
    buildAccordionGroup('organisasi', buildRowLabels(2, 'Organisasi'), [
      ['nama', 'Nama'],
      ['jabatan', 'Jabatan'],
      ['periode', 'Periode']
    ]),
    '<h3>Kenalan di Perusahaan</h3>',
    buildAccordionGroup('kenalan', buildRowLabels(2, 'Kenalan'), [
      ['nama', 'Nama'],
      ['hubungan', 'Hubungan'],
      ['jabatan', 'Jabatan']
    ]),
    '<h3>Riwayat Psikotes</h3>',
    buildAccordionGroup('psikotes', buildRowLabels(2, 'Psikotes'), [
      ['tempat', 'Tempat'],
      ['tahun', 'Tahun'],
      ['tujuan', 'Tujuan']
    ]),
    '<h3>Gambaran Diri</h3>',
    buildGrid(...strongFields, ...weakFields, buildField('essay', 'Esai gambaran diri', 'textarea', [], true))
  ].join('');
}

function buildPage6BankAndSignature() {
  const checklistHtml = REQUIRED_DOCS.map(
    (doc, idx) => `<label><input type="checkbox" name="doc${idx}" ${idx < 6 ? 'required' : ''}><span>${doc}</span></label>`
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
      buildField('rekening', 'No. rekening Bank Saqu', 'text', [], true),
      buildField('bankAlamat', 'Cabang / alamat bank'),
      buildField('pemegang', 'Nama pemegang rekening', 'text', [], true),
      buildField('bpjsKes', 'No. kartu BPJS Kesehatan'),
      buildField('faskes', 'Faskes Tk. I'),
      buildField('gigi', 'Faskes dokter gigi'),
      buildField('kpj', 'No. KPJ BPJS Ketenagakerjaan')
    )}
    <article>
      <h3>Lampiran PDF Gabungan</h3>
      <div class="upload-zone">
        <input type="file" id="pdf" accept="application/pdf,.pdf">
        <small id="pdfInfo">Format PDF · Maksimal 10 MB</small>
      </div>
      <div class="doc-checks">${checklistHtml}</div>
    </article>
    <article>
      <h3>Tanda tangan kandidat ${reqStar(true)}</h3>
      <canvas id="signature" width="1000" height="360" aria-label="Area tanda tangan"></canvas>
      <button type="button" class="btn-secondary" id="erase">Hapus / Ulangi</button>
    </article>
    <label class="consent-card">
      <input type="checkbox" name="declare" required>
      <span>Saya menyatakan data yang diberikan benar dan dapat dipertanggungjawabkan.</span>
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
