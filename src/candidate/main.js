/**
 * Candidate Portal Main Controller
 * Mengatur alur wizard 7 langkah (1–7), radio & NIK validation check,
 * Panduan Pengisian kontekstual, auto-save timestamp, mode revisi, dan submit PDF chunked.
 */

import { callProxy } from '../shared/api-client.js';
import {
  SIDEBAR_LABELS,
  NEXT_BUTTON_LABELS,
  STEP_GUIDES,
  buildPagesMarkup
} from './schema.js';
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
const autosaveBox = $('autosaveBox');
const draftSep = $('draftSep');
const backBtn = $('back');
const clearBtn = $('clear');
const nextBtn = $('next');

const state = {
  step: 0,
  lastFormStep: 1,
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
const nikInput = $('nik');
const nikWrap = $('nikWrap');
const signaturePad = createSignaturePad($('signature'));

// =========================================================================
// FORM SERIALIZATION & RESTORATION (TERMASUK RADIO & CHECKBOX)
// =========================================================================

const UPPERCASE_KEYS = new Set(['nama', 'panggilan', 'pemegang']);

function serializeForm() {
  const result = {};
  for (const el of formEl.elements) {
    if (!el.name || el.type === 'file') continue;
    if (el.type === 'radio') {
      if (el.checked) result[el.name] = el.value;
      else if (!(el.name in result)) result[el.name] = '';
    } else if (el.type === 'checkbox') {
      result[el.name] = el.checked;
    } else {
      result[el.name] = UPPERCASE_KEYS.has(el.name) ? el.value.trim().toUpperCase() : el.value;
    }
  }
  return result;
}

function restoreForm(values) {
  for (const [key, value] of Object.entries(values || {})) {
    const field = formEl.elements.namedItem(key);
    if (!field) continue;
    if (field instanceof RadioNodeList) {
      field.value = String(value ?? '');
    } else if (field.type === 'checkbox') {
      field.checked = value === true;
    } else {
      field.value = String(value ?? '');
    }
  }
  syncNikCheck();
}

function formatSavedTime(date = new Date()) {
  const formatted = date.toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
  return `Terakhir: ${formatted.replace('.', ':')} WIB`;
}

function setAutosaveVisible(visible) {
  if (autosaveBox) autosaveBox.hidden = !visible;
  if (draftSep) draftSep.hidden = !visible;
}

function persistDraft() {
  if (!allowDraftCheckbox.checked || revisionToken) return;
  const saved = draftStorage.save(serializeForm(), state.step);
  setAutosaveVisible(true);
  savedEl.textContent = saved ? formatSavedTime() : 'Draft tidak dapat disimpan.';
}

function syncNikCheck() {
  if (!nikInput || !nikWrap) return;
  const digits = nikInput.value.replace(/\D/g, '');
  if (nikInput.value !== digits) nikInput.value = digits;
  nikWrap.classList.toggle('is-valid', digits.length === 16);
}

// =========================================================================
// UI RENDERING, PANDUAN KONTEKSTUAL & VALIDASI
// =========================================================================

function setNotice(text, tone = 'error') {
  noticeEl.className = tone === 'success' ? 'notice-success' : tone === 'info' ? 'notice-info' : '';
  noticeEl.textContent = text;
}

function renderGuides() {
  const guideList = $('guideList');
  if (!guideList) return;
  const tips = STEP_GUIDES[state.step] || [];
  guideList.innerHTML = tips
    .map((tip) => `<li><span class="guide-check" aria-hidden="true">✓</span><span>${tip}</span></li>`)
    .join('');
}

function renderMobileTabs() {
  const tabHome = $('mobTabHome');
  const tabForm = $('mobTabForm');
  if (tabHome) tabHome.classList.toggle('active', state.step === 0);
  if (tabForm) tabForm.classList.toggle('active', state.step > 0);
}

function renderStep() {
  if (state.step > 0) state.lastFormStep = state.step;
  const currentNum = state.step + 1; // 1..7
  const pct = Math.round((currentNum / 7) * 100);

  // Left Sidebar (1..7) — langkah yang sudah dilewati bisa diklik untuk kembali
  $('sideSteps').innerHTML = SIDEBAR_LABELS.map((label, idx) => {
    const cls = idx === state.step ? 'current' : idx < state.step ? 'done' : '';
    const aria = idx === state.step ? 'aria-current="step"' : '';
    const marker = idx < state.step ? '✓' : idx + 1;
    const jumpAttr = idx < state.step ? `data-jump-step="${idx}" role="button" tabindex="0"` : '';
    return `<div class="sideitem ${cls}" ${aria} ${jumpAttr}><span>${marker}</span>${label}</div>`;
  }).join('');

  $('sideText').textContent = `${currentNum} dari 7 langkah (${pct}%)`;
  $('sideBar').style.width = `${pct}%`;

  // Show active page
  for (let i = 0; i < 7; i++) {
    $(`page${i}`).hidden = i !== state.step;
  }

  // Top Horizontal 7-Step Circle Stepper (1..7)
  $('progress').value = currentNum;
  $('progressText').textContent = `Langkah ${currentNum} dari 7`;
  $('dots').innerHTML = Array.from({ length: 7 }, (_, idx) => {
    const line = idx ? `<i class="${idx <= state.step ? 'active' : ''}"></i>` : '';
    const cls = idx < state.step ? 'done' : idx === state.step ? 'active' : '';
    const content = idx < state.step ? '✓' : idx + 1;
    const jumpAttr = idx < state.step ? `data-jump-step="${idx}"` : '';
    return `${line}<span class="${cls}" ${jumpAttr}>${content}</span>`;
  }).join('');

  // Bottom Navigation Buttons
  backBtn.hidden = state.step === 0;
  backBtn.disabled = state.step === 0 || state.busy;
  nextBtn.disabled = state.busy || state.blocked;
  nextBtn.textContent = NEXT_BUTTON_LABELS[state.step] || 'Lanjut →';

  renderGuides();
  renderMobileTabs();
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

if (nikInput) {
  nikInput.addEventListener('input', syncNikCheck);
}

formEl.addEventListener('input', () => {
  clearTimeout(state.saveTimer);
  state.saveTimer = setTimeout(persistDraft, 300);
});

// Klik langkah sebelumnya pada sidebar atau horizontal stepper untuk kembali cepat
[$('sideSteps'), $('dots')].forEach((container) => {
  if (!container) return;
  container.addEventListener('click', (event) => {
    if (state.busy) return;
    const target = event.target.closest('[data-jump-step]');
    if (!target) return;
    const idx = Number(target.dataset.jumpStep);
    if (!Number.isNaN(idx) && idx >= 0 && idx < state.step) {
      state.step = idx;
      renderStep();
    }
  });
});

allowDraftCheckbox.addEventListener('change', () => {
  if (allowDraftCheckbox.checked) {
    persistDraft();
  } else {
    draftStorage.clear();
    setAutosaveVisible(false);
  }
});

$('erase').addEventListener('click', () => signaturePad.clear());

clearBtn.addEventListener('click', () => {
  if (!confirm('Hapus semua isian draft pada perangkat ini?')) return;
  clearTimeout(state.saveTimer);
  draftStorage.clear();
  formEl.reset();
  syncNikCheck();
  state.pdfFile = null;
  signaturePad.clear();
  pdfInfoEl.textContent = 'Format PDF · Maksimal 10 MB';
  setAutosaveVisible(false);
  state.step = 0;
  state.lastFormStep = 1;
  renderStep();
});

backBtn.addEventListener('click', () => {
  if (state.step === 0) return;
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

// Help Modal & Mobile Bottom Tabs
function openHelpModal() {
  const modal = $('helpModal');
  if (modal) modal.hidden = false;
}

function closeHelpModal() {
  const modal = $('helpModal');
  if (modal) modal.hidden = true;
}

document.querySelectorAll('[data-open-help]').forEach((el) => el.addEventListener('click', openHelpModal));
document.querySelectorAll('[data-close-help]').forEach((el) => el.addEventListener('click', closeHelpModal));

const helpModalEl = $('helpModal');
if (helpModalEl) {
  helpModalEl.addEventListener('click', (event) => {
    if (event.target === helpModalEl) closeHelpModal();
  });
}

window.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') closeHelpModal();
});

const mobTabHome = $('mobTabHome');
if (mobTabHome) {
  mobTabHome.addEventListener('click', () => {
    state.step = 0;
    renderStep();
  });
}

const mobTabForm = $('mobTabForm');
if (mobTabForm) {
  mobTabForm.addEventListener('click', () => {
    if (state.step === 0) {
      if (!validateStep(0)) return;
      state.step = state.lastFormStep || 1;
      renderStep();
    }
  });
}

// Next / Submit Button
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

  // Validasi seluruh 7 langkah sebelum kirim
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
  nextBtn.textContent = 'Mengunggah PDF 0%...';

  try {
    const uploadId = await uploadPdfInChunks(state.pdfFile, revisionToken, (pct) => {
      nextBtn.textContent = `Mengunggah PDF ${pct}%...`;
    });
    nextBtn.textContent = 'Menyimpan formulir...';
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
    syncNikCheck();
    signaturePad.clear();
    state.pdfFile = null;
    formEl.hidden = true;
    $('sideText').textContent = '7 dari 7 langkah (100%)';
    $('sideBar').style.width = '100%';
    setNotice(
      '✓ Formulir berhasil dikirim.\nTerima kasih, data dan dokumen E-PKB Anda telah tersimpan untuk proses verifikasi tim HRD Astra DSO.',
      'success'
    );
  } catch (err) {
    setNotice(`${err.message} Data belum dinyatakan terkirim.`, 'error');
  } finally {
    state.busy = false;
    if (!formEl.hidden) renderStep();
  }
});

// =========================================================================
// BOOTSTRAP: MODE REVISI ATAU PEMULIHAN DRAFT LOKAL
// =========================================================================

async function init() {
  if (revisionToken) {
    state.blocked = true;
    allowDraftCheckbox.disabled = true;
    setAutosaveVisible(false);
    renderStep();

    try {
      const res = await callProxy('getRevision', { token: revisionToken });
      restoreForm(res.data);
      state.blocked = false;
      setNotice(
        'Mode revisi aktif. Perbaiki data yang diperlukan lalu unggah ulang file PDF dan tanda tangan Anda.',
        'info'
      );
    } catch {
      setNotice('Link revisi tidak tersedia atau tidak valid.', 'error');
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
    setAutosaveVisible(true);
    savedEl.textContent = 'Draft dipulihkan (24 jam)';
  } else {
    setAutosaveVisible(false);
  }

  renderStep();
}

init();
