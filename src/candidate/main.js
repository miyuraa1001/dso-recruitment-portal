/**
 * Candidate Portal Main Controller
 * Mengatur alur wizard 7 layar, validasi, auto-save draft, mode revisi, dan pengiriman form.
 */

import { callProxy } from '../shared/api-client.js';
import { SIDEBAR_LABELS, buildPagesMarkup } from './schema.js';
import { createDraftStorage } from './draft-storage.js';
import { createSignaturePad } from './signature-pad.js';
import { validatePdfFile, uploadPdfInChunks } from './pdf-uploader.js';

const $ = (id) => document.getElementById(id);

const revisionToken = new URLSearchParams(location.search).get('revisi');
const draftStorage = createDraftStorage(`epkb-dso-v21${revisionToken ? ':revision' : ''}`);

const formEl = $('form');
const pagesContainer = $('pages');
const noticeEl = $('notice');
const savedEl = $('saved');
const backBtn = $('back');
const clearBtn = $('clear');
const nextBtn = $('next');

const state = {
  step: 0,
  busy: false,
  blocked: false,
  pdfFile: null,
  saveTimer: null
};

// 1. Render seluruh 7 layar formulir
pagesContainer.innerHTML = buildPagesMarkup();

const allowDraftCheckbox = $('allowDraft');
const readyCheckbox = $('ready');
const pdfInput = $('pdf');
const pdfInfoEl = $('pdfInfo');
const signaturePad = createSignaturePad($('signature'));

// =========================================================================
// FORM SERIALIZATION & RESTORATION
// =========================================================================

function serializeForm() {
  const entries = [...formEl.elements]
    .filter((el) => el.name && el.type !== 'file')
    .map((el) => [el.name, el.type === 'checkbox' ? el.checked : el.value]);
  return Object.fromEntries(entries);
}

function restoreForm(values) {
  for (const [key, value] of Object.entries(values || {})) {
    const field = formEl.elements.namedItem(key);
    if (!field) continue;
    if (field.type === 'checkbox') {
      field.checked = value === true;
    } else {
      field.value = String(value ?? '');
    }
  }
}

function persistDraft() {
  if (!allowDraftCheckbox.checked || revisionToken) return;
  const saved = draftStorage.save(serializeForm(), state.step);
  savedEl.textContent = saved
    ? 'Draft tersimpan di perangkat (24 jam).'
    : 'Draft tidak dapat disimpan.';
}

// =========================================================================
// UI RENDERING & VALIDATION
// =========================================================================

function setNotice(text) {
  noticeEl.textContent = text;
}

function renderStep() {
  $('sideSteps').innerHTML = SIDEBAR_LABELS.map((label, idx) => {
    const cls = idx === state.step ? 'current' : idx < state.step ? 'done' : '';
    const aria = idx === state.step ? 'aria-current="step"' : '';
    const marker = idx < state.step ? '✓' : idx;
    return `<div class="sideitem ${cls}" ${aria}><span>${marker}</span>${label}</div>`;
  }).join('');

  $('sideText').textContent = `${state.step} dari 7 layar selesai (${Math.round((state.step / 7) * 100)}%)`;
  $('sideBar').style.width = `${(state.step / 7) * 100}%`;

  for (let i = 0; i < 7; i++) {
    $(`page${i}`).hidden = i !== state.step;
  }

  $('progress').value = state.step;
  $('dots').innerHTML =
    state.step === 0
      ? ''
      : Array.from(
          { length: 6 },
          (_, idx) =>
            (idx ? `<i class="${idx < state.step ? 'active' : ''}"></i>` : '') +
            `<span class="${idx < state.step ? 'active' : ''}">${idx + 1}</span>`
        ).join('');

  backBtn.style.display = state.step === 0 ? 'none' : '';
  $('progressText').textContent = state.step ? `Langkah ${state.step} dari 6` : 'Persiapan';
  backBtn.disabled = state.step === 0 || state.busy;
  nextBtn.disabled = state.busy || state.blocked;
  nextBtn.textContent =
    state.step === 0 ? 'Mulai Pengisian →' : state.step === 6 ? 'Simpan & Kirim ✓' : 'Lanjut →';

  window.scrollTo(0, 0);
}

function validateStep(stepIndex) {
  const inputs = $(`page${stepIndex}`).querySelectorAll('input, select, textarea');
  for (const el of inputs) {
    if (!el.checkValidity()) {
      const parentDetails = el.closest('details');
      if (parentDetails) parentDetails.open = true;
      el.reportValidity();
      return false;
    }
  }
  return true;
}

function hasUniqueJobPriorities() {
  const picks = [0, 1, 2].map((i) => $(`prioritas${i}`).value);
  return new Set(picks).size === 3;
}

// =========================================================================
// EVENT LISTENERS
// =========================================================================

formEl.addEventListener('input', () => {
  clearTimeout(state.saveTimer);
  state.saveTimer = setTimeout(persistDraft, 300);
});

allowDraftCheckbox.addEventListener('change', () => {
  if (allowDraftCheckbox.checked) {
    persistDraft();
  } else {
    draftStorage.clear();
  }
});

$('erase').addEventListener('click', () => signaturePad.clear());

clearBtn.addEventListener('click', () => {
  if (!confirm('Hapus semua isian pada perangkat?')) return;
  clearTimeout(state.saveTimer);
  draftStorage.clear();
  formEl.reset();
  state.pdfFile = null;
  signaturePad.clear();
  pdfInfoEl.textContent = 'Maksimal 10 MB';
  state.step = 0;
  renderStep();
});

backBtn.addEventListener('click', () => {
  state.step -= 1;
  renderStep();
  persistDraft();
});

pdfInput.addEventListener('change', async () => {
  state.pdfFile = null;
  const file = pdfInput.files[0];
  if (!file) return;

  const isValid = await validatePdfFile(file);
  if (pdfInput.files[0] !== file) return;

  if (!isValid) {
    pdfInput.value = '';
    pdfInfoEl.textContent = 'PDF tidak valid atau melebihi 10 MB.';
    return;
  }

  state.pdfFile = file;
  pdfInfoEl.textContent = `${file.name} · ${(file.size / 1048576).toFixed(2)} MB`;
});

nextBtn.addEventListener('click', async () => {
  setNotice('');
  if (!validateStep(state.step)) return;

  if (state.step === 4 && !hasUniqueJobPriorities()) {
    setNotice('Tiga prioritas pekerjaan harus berbeda.');
    return;
  }

  if (state.step < 6) {
    state.step += 1;
    renderStep();
    persistDraft();
    return;
  }

  // Validasi menyeluruh sebelum submit final
  for (let i = 0; i < 7; i++) {
    const invalidExists = [...$(`page${i}`).querySelectorAll('input, select, textarea')].some(
      (el) => !el.checkValidity()
    );
    if (invalidExists) {
      state.step = i;
      renderStep();
      validateStep(i);
      return;
    }
  }

  if (!hasUniqueJobPriorities()) {
    setNotice('Tiga prioritas pekerjaan harus berbeda.');
    state.step = 4;
    renderStep();
    return;
  }

  if (!state.pdfFile || !signaturePad.hasInk()) {
    setNotice('PDF dan tanda tangan wajib dilengkapi.');
    return;
  }

  state.busy = true;
  renderStep();

  try {
    const uploadId = await uploadPdfInChunks(state.pdfFile, revisionToken);
    await callProxy(
      'submitCandidate',
      {
        data: serializeForm(),
        revisionToken: revisionToken || null,
        signature: signaturePad.toDataURL(),
        uploadId
      },
      { genericErrorMessage: 'Permintaan tidak dapat diproses. Hubungi petugas rekrutmen.' }
    );

    clearTimeout(state.saveTimer);
    draftStorage.clear();
    formEl.reset();
    signaturePad.clear();
    state.pdfFile = null;
    formEl.hidden = true;
    $('sideText').textContent = '7 dari 7 layar selesai (100%)';
    setNotice('Formulir berhasil dikirim. Terima kasih.');
  } catch (err) {
    setNotice(`${err.message} Data belum dinyatakan terkirim.`);
  } finally {
    state.busy = false;
    if (formEl.hidden) {
      $('sideBar').style.width = '100%';
    } else {
      renderStep();
    }
  }
});

// =========================================================================
// BOOTSTRAP: MODE REVISI ATAU PEMULIHAN DRAFT LOKAL
// =========================================================================

async function init() {
  if (revisionToken) {
    state.blocked = true;
    allowDraftCheckbox.disabled = true;
    renderStep();

    try {
      const res = await callProxy('getRevision', { token: revisionToken });
      restoreForm(res.data);
      state.blocked = false;
      setNotice('Mode revisi. Unggah ulang PDF dan tanda tangan.');
    } catch {
      setNotice('Link revisi tidak tersedia atau tidak valid.');
    }

    renderStep();
    return;
  }

  const savedDraft = draftStorage.load();
  if (savedDraft) {
    restoreForm(savedDraft.data);
    allowDraftCheckbox.checked = true;
    readyCheckbox.checked = true;
    state.step = savedDraft.step;
    savedEl.textContent = 'Draft dipulihkan. PDF dan tanda tangan perlu diisi ulang.';
  }

  renderStep();
}

init();
