/**
 * Candidate Form Schema & Template Builders
 * Mendefinisikan seluruh pertanyaan 7 layar (Layar 0 Persiapan + Step 1–6)
 * sesuai spesifikasi E-PKB DSO v2.1.
 */

export const REQUIRED_DOCS = [
  'KTP',
  'KK',
  'NPWP',
  'Ijazah terakhir',
  'SKCK aktif',
  'Rekening Bank Saqu',
  'BPJS Kesehatan (jika ada)',
  'BPJS Ketenagakerjaan (jika ada)'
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
  'Persiapan dokumen',
  'Identitas diri & posisi',
  'Keluarga & ahli waris',
  'Pendidikan & bahasa',
  'Pekerjaan & minat',
  'Aktivitas sosial & gambaran diri',
  'Rekening, BPJS & tanda tangan'
];

export const STEP_SUBTITLES = [
  'Siapkan dokumen sebelum memulai pengisian.',
  'Lengkapi informasi pribadi dan posisi yang Anda lamar.',
  'Lengkapi informasi keluarga dan ahli waris.',
  'Lengkapi riwayat pendidikan dan kemampuan bahasa.',
  'Ceritakan pengalaman dan minat pekerjaan Anda.',
  'Ceritakan aktivitas, kekuatan dan gambaran diri Anda.',
  'Lengkapi rekening, BPJS, lampiran dan tanda tangan.'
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

function buildField(key, label, type = 'text', options = [], required = false) {
  const baseAttrs = `id="${key}" name="${key}" ${required ? 'required' : ''}`;

  let controlHtml = '';
  if (type === 'select') {
    const optionsHtml = options.map((opt) => `<option>${opt}</option>`).join('');
    controlHtml = `<select ${baseAttrs}><option value="">Pilih</option>${optionsHtml}</select>`;
  } else if (type === 'textarea') {
    controlHtml = `<textarea ${baseAttrs} rows="4"></textarea>`;
  } else {
    const nikAttrs = key === 'nik' ? 'pattern="[0-9]{16}" maxlength="16" inputmode="numeric"' : '';
    const numberAttrs = type === 'number' ? 'min="0"' : '';
    controlHtml = `<input ${baseAttrs} type="${type}" ${nikAttrs} ${numberAttrs}>`;
  }

  return `<label for="${key}">${label}${required ? ' *' : ''}${controlHtml}</label>`;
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
// PAGE CONTENT DEFINITIONS (LAYAR 0 S/D STEP 6)
// =========================================================================

function buildPage0Welcome() {
  const docsHtml = REQUIRED_DOCS.map((doc) => `<p>• ${doc}</p>`).join('');
  return `
    <div class="welcome">
      <strong>E-PKB</strong>
      <b>Digital Recruitment Portal</b>
      <p>Penerimaan Karyawan Baru</p>
      <svg viewBox="0 0 160 105" aria-hidden="true">
        <rect x="26" y="12" width="83" height="88" rx="8" fill="#fff" stroke="#6194e7" stroke-width="4"/>
        <rect x="48" y="5" width="40" height="15" rx="5" fill="#064bc4"/>
        <g stroke="#064bc4" stroke-width="3" fill="none">
          <path d="M39 36l5 5 9-10M39 57l5 5 9-10M39 78l5 5 9-10"/>
          <path stroke="#b2c9ec" d="M60 36h35M60 57h35M60 78h35"/>
        </g>
        <rect x="94" y="61" width="55" height="36" rx="4" fill="#092352"/>
        <circle cx="121" cy="79" r="4" fill="#fff"/>
      </svg>
    </div>
    <p>Estimasi pengisian ±10–15 menit. Siapkan satu PDF gabungan maksimal 10 MB.</p>
    <article>${docsHtml}</article>
    <p>Draft disimpan pada browser ini jika Anda mengizinkannya. Jangan gunakan perangkat bersama. File PDF dan tanda tangan tidak disimpan sebagai draft.</p>
    <label><input id="allowDraft" type="checkbox">Izinkan penyimpanan draft pada perangkat ini</label>
    <label><input id="ready" type="checkbox" required>Saya siap mengisi formulir dan memahami penggunaan data untuk proses rekrutmen.</label>
  `;
}

function buildPage1Identity() {
  return buildGrid(
    buildSelect('posisi', 'Posisi dilamar', ['Administrasi', 'Sales', 'Teknisi', 'Customer Service', 'Lainnya'], true),
    buildField('nama', 'Nama lengkap (huruf cetak)', 'text', [], true),
    buildField('panggilan', 'Nama panggilan'),
    buildField('tempatLahir', 'Tempat lahir', 'text', [], true),
    buildField('tanggalLahir', 'Tanggal lahir', 'date', [], true),
    buildSelect('gender', 'Jenis kelamin', ['Laki-laki', 'Perempuan'], true),
    buildSelect('agama', 'Agama', ['Islam', 'Kristen', 'Katolik', 'Hindu', 'Buddha', 'Konghucu', 'Lainnya']),
    buildField('nik', 'NIK (16 digit)', 'text', [], true),
    buildField('npwp', 'NPWP'),
    buildField('alamat', 'Alamat KTP', 'textarea', [], true),
    buildField('rt', 'RT'),
    buildField('rw', 'RW'),
    buildField('kelurahan', 'Kelurahan'),
    buildField('kecamatan', 'Kecamatan'),
    buildField('kota', 'Kota'),
    buildField('kodePos', 'Kode pos'),
    buildField('hp', 'No. HP', 'tel', [], true),
    buildField('telp', 'Telepon rumah', 'tel'),
    buildField('email', 'Email', 'email', [], true),
    buildSelect('rumah', 'Status rumah', ['Milik sendiri', 'Orang tua', 'Sewa', 'Lainnya']),
    buildField('kendaraan', 'Kendaraan')
  );
}

function buildPage2Family() {
  return [
    buildGrid(
      buildSelect('nikah', 'Status pernikahan', ['Belum menikah', 'Menikah', 'Cerai'], true),
      buildField('tanggalNikah', 'Tanggal pernikahan', 'date'),
      buildField('dpa', 'Status keluarga DPA'),
      buildSelect('darah', 'Golongan darah', ['A', 'B', 'AB', 'O', 'Tidak tahu'])
    ),
    '<h3>Keluarga inti</h3>',
    buildAccordionGroup('inti', ['Pasangan', ...buildRowLabels(4, 'Anak')], FAMILY_ROW_FIELDS),
    '<h3>Orang tua & saudara kandung</h3>',
    buildAccordionGroup('asal', ['Ayah', 'Ibu', ...buildRowLabels(7, 'Anak')], FAMILY_ROW_FIELDS),
    buildGrid(
      buildField('warisNama', 'Nama ahli waris'),
      buildField('warisHubungan', 'Hubungan'),
      buildField('warisAlamat', 'Alamat ahli waris', 'textarea')
    )
  ].join('');
}

function buildPage3Education() {
  return [
    buildAccordionGroup('formal', ['SMA', 'Dipl.', 'S1'], [
      ['sekolah', 'Institusi'],
      ['jurusan', 'Jurusan'],
      ['masuk', 'Tahun masuk'],
      ['lulus', 'Tahun lulus'],
      ['nilai', 'Nilai/IPK']
    ]),
    buildAccordionGroup('kursus', buildRowLabels(2, 'Kursus'), [
      ['nama', 'Nama kursus'],
      ['institusi', 'Institusi'],
      ['tahun', 'Tahun']
    ]),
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
    buildAccordionGroup('kerja', buildRowLabels(5, 'Pengalaman kerja'), [
      ['perusahaan', 'Perusahaan'],
      ['jabatan', 'Jabatan'],
      ['mulai', 'Mulai', 'date'],
      ['akhir', 'Akhir', 'date'],
      ['gaji', 'Gaji', 'number'],
      ['alasan', 'Alasan keluar', 'textarea']
    ]),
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
    buildAccordionGroup('organisasi', buildRowLabels(2, 'Organisasi'), [
      ['nama', 'Nama'],
      ['jabatan', 'Jabatan'],
      ['periode', 'Periode']
    ]),
    buildAccordionGroup('kenalan', buildRowLabels(2, 'Kenalan'), [
      ['nama', 'Nama'],
      ['hubungan', 'Hubungan'],
      ['jabatan', 'Jabatan']
    ]),
    buildAccordionGroup('psikotes', buildRowLabels(2, 'Psikotes'), [
      ['tempat', 'Tempat'],
      ['tahun', 'Tahun'],
      ['tujuan', 'Tujuan']
    ]),
    buildGrid(...strongFields, ...weakFields, buildField('essay', 'Esai gambaran diri', 'textarea', [], true))
  ].join('');
}

function buildPage6BankAndSignature() {
  const checklistHtml = REQUIRED_DOCS.map(
    (doc, idx) => `<label><input type="checkbox" name="doc${idx}" ${idx < 6 ? 'required' : ''}>${doc}</label>`
  ).join('');

  return `
    <div class="bankhead"><span>◈</span> <b>Bank Saqu</b><br><small>Rekening penggajian</small></div>
    ${buildGrid(
      buildField('rekening', 'No. rekening Bank Saqu', 'text', [], true),
      buildField('bankAlamat', 'Cabang/alamat bank'),
      buildField('pemegang', 'Nama pemegang rekening', 'text', [], true),
      buildField('bpjsKes', 'No. kartu BPJS Kesehatan'),
      buildField('faskes', 'Faskes Tk. I'),
      buildField('gigi', 'Faskes dokter gigi'),
      buildField('kpj', 'No. KPJ BPJS Ketenagakerjaan')
    )}
    <article>
      <h3>Lampiran PDF</h3>
      <input type="file" id="pdf" accept="application/pdf,.pdf">
      <small id="pdfInfo">Maksimal 10 MB</small>
      ${checklistHtml}
    </article>
    <article>
      <h3>Tanda tangan kandidat *</h3>
      <canvas id="signature" width="1000" height="360" aria-label="Area tanda tangan"></canvas>
      <button type="button" class="secondary" id="erase">Hapus / Ulangi</button>
    </article>
    <label><input type="checkbox" name="declare" required>Saya menyatakan data yang diberikan benar.</label>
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
