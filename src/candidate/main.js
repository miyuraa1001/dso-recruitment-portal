/**
 * Candidate Portal Main Controller
 * Mengatur alur wizard 7 langkah (1–7), radio & NIK validation check,
 * Panduan Pengisian kontekstual, auto-save timestamp, mode revisi, dan submit PDF chunked.
 */

import { callProxy } from '../shared/api-client.js';
import {
  DOCUMENT_SLOTS,
  POSISI_OPTIONS,
  REPEATABLE_GROUPS,
  SIDEBAR_LABELS,
  NEXT_BUTTON_LABELS,
  STEP_GUIDES,
  buildPagesMarkup,
  buildRepeatableItem
} from './schema.js';
import { createDraftStorage } from './draft-storage.js';
import { validateDocumentFile, uploadAllDocuments } from './pdf-uploader.js';
import {
  enhanceAllCustomControls,
  syncAllCustomControls,
  focusInvalidCustomControl,
  closeActiveCustomOverlay
} from '../shared/custom-controls.js';
import { showConfirmDialog } from '../shared/app-dialog.js';

const $ = (id) => document.getElementById(id);

const revisionToken = new URLSearchParams(location.search).get('revisi');
const draftStorage = createDraftStorage(`epkb-dso-v21${revisionToken ? ':revision' : ''}`);

const formEl = $('form');
const pagesContainer = $('pages');
const noticeEl = $('notice');
const savedEl = $('saved');
const autosaveBox = $('autosaveBox');
const draftSep = $('draftSep');
const draftCluster = document.querySelector('.draft-cluster');
const backBtn = $('back');
const clearBtn = $('clear');
const nextBtn = $('next');

const state = {
  step: 0,
  lastFormStep: 1,
  busy: false,
  blocked: false,
  docFiles: new Map(),     // docKey -> { file, mimeType }
  existingDocs: new Map(), // docKey -> { fileName, size, mimeType } (khusus mode revisi)
  removedDocs: new Set(),  // docKey yang dihapus kandidat saat mode revisi
  saveTimer: null
};

// 1. Render seluruh 7 layar formulir & ubah semua dropdown/kalender menjadi komponen custom seragam
pagesContainer.innerHTML = buildPagesMarkup();
enhanceAllCustomControls(pagesContainer);

const allowDraftCheckbox = $('allowDraft');
const readyCheckbox = $('ready');
const nikInput = $('nik');
const nikWrap = $('nikWrap');
const noKkInput = $('noKk');
const noKkWrap = $('noKkWrap');

function isSlotRequired() {
  // Seluruh slot unggah berkas bersifat opsional/boleh menyusul agar kandidat yang dokumennya
  // sedang dalam proses (SKCK, KTP, KK, NPWP, dll.) tetap dapat submit & melengkapi via link revisi HRD.
  return false;
}

function getRequiredDocSlots() {
  return [];
}

function syncDynamicDocBadges() {
  for (const slot of DOCUMENT_SLOTS) {
    if (!slot.conditionalMarried) continue;
    const isMarriedNow = ($('nikah')?.value || '') === 'Menikah';
    const star = $(`docStar_${slot.key}`);
    if (star) star.innerHTML = '';
    if (!state.docFiles.has(slot.key) && !state.existingDocs.has(slot.key)) {
      const badge = $(`docBadge_${slot.key}`);
      if (badge) {
        badge.textContent = isMarriedNow ? 'Menikah (Boleh Menyusul)' : 'Jika Menikah';
        badge.className = 'doc-upload-badge opt';
      }
    }
  }
  updateDocUploadSummary();
}

function updateDocUploadSummary() {
  const uploadedCount = DOCUMENT_SLOTS.filter((s) => state.docFiles.has(s.key) || state.existingDocs.has(s.key)).length;
  const counterEl = $('docUploadedCounter');
  if (counterEl) {
    counterEl.textContent = `${uploadedCount} / ${DOCUMENT_SLOTS.length} Berkas Diunggah`;
    counterEl.classList.toggle('is-complete', uploadedCount >= 7);
  }
}

function applyExistingDocSlotUI(docKey, meta) {
  const card = $(`docCard_${docKey}`);
  const badge = $(`docBadge_${docKey}`);
  const info = $(`docInfo_${docKey}`);
  const removeBtn = $(`docRemove_${docKey}`);
  if (card) {
    card.classList.remove('is-error');
    card.classList.add('is-uploaded');
  }
  if (badge) {
    badge.textContent = '✓ Tersimpan';
    badge.className = 'doc-upload-badge ok';
  }
  if (info) {
    const sizeText = meta?.size ? ` (${(meta.size / 1048576).toFixed(2)} MB)` : '';
    info.textContent = `Sudah tersimpan: ${meta?.fileName || docKey}${sizeText} — klik ✕ untuk menghapus/kosongkan, atau pilih file baru untuk mengganti.`;
  }
  if (removeBtn) removeBtn.hidden = false;
}

function resetDocSlotUI(docKey) {
  const slot = DOCUMENT_SLOTS.find((s) => s.key === docKey);
  state.docFiles.delete(docKey);
  const input = $(`docFile_${docKey}`);
  const card = $(`docCard_${docKey}`);
  const badge = $(`docBadge_${docKey}`);
  const info = $(`docInfo_${docKey}`);
  const removeBtn = $(`docRemove_${docKey}`);
  if (input) input.value = '';
  if (removeBtn) removeBtn.hidden = true;
  if (state.existingDocs.has(docKey)) {
    applyExistingDocSlotUI(docKey, state.existingDocs.get(docKey));
    updateDocUploadSummary();
    return;
  }
  if (card) card.classList.remove('is-uploaded', 'is-error');
  if (badge && slot) {
    badge.textContent = slot.conditionalMarried ? 'Jika Menikah' : 'Boleh Menyusul';
    badge.className = 'doc-upload-badge opt';
  }
  if (info) info.textContent = 'Format PDF (NAMA_POSISI) / JPG / PNG · Maks. 5 MB';
  updateDocUploadSummary();
}

function resetAllDocSlots() {
  for (const slot of DOCUMENT_SLOTS) {
    resetDocSlotUI(slot.key);
  }
}

// =========================================================================
// FORM SERIALIZATION & RESTORATION (TERMASUK RADIO & CHECKBOX)
// =========================================================================

const UPPERCASE_KEYS = new Set(['nama', 'panggilan', 'pemegang']);

function serializeForm({ resolveCustomPosisi = false } = {}) {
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
  if (resolveCustomPosisi && result.posisi === 'Lainnya' && result.posisiLainnya) {
    result.posisi = result.posisiLainnya.trim();
  }
  return result;
}

function getRepeatableContainer(groupKey) {
  return pagesContainer.querySelector(`[data-repeat-list="${groupKey}"]`);
}

function appendRepeatableRow(groupKey, openByDefault = true) {
  const listEl = getRepeatableContainer(groupKey);
  if (!listEl) return null;
  const nextIdx = listEl.querySelectorAll(`[data-repeat-item="${groupKey}"]`).length;
  const temp = document.createElement('div');
  temp.innerHTML = buildRepeatableItem(groupKey, nextIdx, openByDefault).trim();
  const article = temp.firstElementChild;
  if (!article) return null;
  listEl.appendChild(article);
  enhanceAllCustomControls(article);
  return article;
}

function resetRepeatableGroups() {
  Object.keys(REPEATABLE_GROUPS).forEach((groupKey) => {
    const listEl = getRepeatableContainer(groupKey);
    if (!listEl) return;
    listEl.innerHTML = buildRepeatableItem(groupKey, 0, true);
    enhanceAllCustomControls(listEl);
  });
}

function ensureRepeatableRowsForValues(values) {
  Object.keys(REPEATABLE_GROUPS).forEach((groupKey) => {
    const listEl = getRepeatableContainer(groupKey);
    if (!listEl) return;
    const pattern = new RegExp(`^${groupKey}_(\\d+)_`);
    let maxIdx = 0;
    for (const [k, v] of Object.entries(values || {})) {
      const m = pattern.exec(k);
      if (m && String(v ?? '').trim() !== '') {
        maxIdx = Math.max(maxIdx, Number(m[1]));
      }
    }
    const currentCount = listEl.querySelectorAll(`[data-repeat-item="${groupKey}"]`).length;
    for (let i = currentCount; i <= maxIdx; i++) {
      appendRepeatableRow(groupKey, true);
    }
  });
}

function removeRepeatableRow(groupKey, removeIdx) {
  const cfg = REPEATABLE_GROUPS[groupKey];
  const listEl = getRepeatableContainer(groupKey);
  if (!cfg || !listEl) return;
  const items = [...listEl.querySelectorAll(`[data-repeat-item="${groupKey}"]`)];
  if (items.length <= 1 || removeIdx <= 0 || removeIdx >= items.length) return;

  // Kumpulkan nilai baris yang tersisa sebelum re-index agar tidak ada data yang hilang
  const remainingValues = [];
  items.forEach((item, idx) => {
    if (idx === removeIdx) return;
    const rowData = {};
    cfg.fields.forEach(([fieldKey]) => {
      const el = item.querySelector(`[name="${groupKey}_${idx}_${fieldKey}"]`);
      rowData[fieldKey] = el ? el.value : '';
    });
    const isOpen = Boolean(item.querySelector('details')?.open);
    remainingValues.push({ rowData, isOpen });
  });

  listEl.innerHTML = remainingValues
    .map((entry, newIdx) => buildRepeatableItem(groupKey, newIdx, entry.isOpen))
    .join('');
  enhanceAllCustomControls(listEl);

  remainingValues.forEach((entry, newIdx) => {
    cfg.fields.forEach(([fieldKey]) => {
      const el = listEl.querySelector(`[name="${groupKey}_${newIdx}_${fieldKey}"]`);
      if (el) el.value = entry.rowData[fieldKey];
    });
  });

  syncAllCustomControls(listEl);
  persistDraft();
}

function restoreForm(values) {
  const normalized = { ...(values || {}) };
  // Jika mode revisi/draft memuat posisi kustom di luar daftar standar, pilih "Lainnya" + isi kolom ketik sendiri
  if (normalized.posisi && !POSISI_OPTIONS.includes(normalized.posisi)) {
    normalized.posisiLainnya = normalized.posisiLainnya || normalized.posisi;
    normalized.posisi = 'Lainnya';
  }
  if (!normalized.bpjsTkStatus && normalized.kpj) {
    normalized.bpjsTkStatus = String(normalized.kpj).trim() && String(normalized.kpj).trim() !== '-' ? 'Sudah' : 'Belum';
  }
  if (normalized.rumah === 'Milik sendiri') normalized.rumah = 'Rumah Pribadi';
  else if (normalized.rumah === 'Orang tua') normalized.rumah = 'Rumah Orang Tua';
  else if (normalized.rumah === 'Lainnya') normalized.rumah = 'Lain-lain';
  ensureRepeatableRowsForValues(normalized);
  for (const [key, value] of Object.entries(normalized)) {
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
  syncConditionalRequired();
  syncAllCustomControls(formEl);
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

function syncDraftClusterMobile() {
  if (!draftCluster) return;
  const hasDraftBanner = autosaveBox && !autosaveBox.hidden;
  draftCluster.classList.toggle('mobile-clean', state.step === 0 && !hasDraftBanner);
}

function setAutosaveVisible(visible) {
  if (autosaveBox) autosaveBox.hidden = !visible;
  if (draftSep) draftSep.hidden = !visible;
  syncDraftClusterMobile();
}

function persistDraft() {
  if (!allowDraftCheckbox.checked || revisionToken) return;
  const saved = draftStorage.save(serializeForm(), state.step);
  setAutosaveVisible(true);
  savedEl.textContent = saved ? formatSavedTime() : 'Draft tidak dapat disimpan.';
}

function syncNikCheck() {
  if (nikInput && nikWrap) {
    const digits = nikInput.value.replace(/\D/g, '');
    if (nikInput.value !== digits) nikInput.value = digits;
    nikWrap.classList.toggle('is-valid', digits.length === 16);
  }
  if (noKkInput && noKkWrap) {
    const kkDigits = noKkInput.value.replace(/\D/g, '');
    if (noKkInput.value !== kkDigits) noKkInput.value = kkDigits;
    noKkWrap.classList.toggle('is-valid', kkDigits.length === 16);
  }
}

/**
 * Menyesuaikan atribut required dinamis agar seluruh pertanyaan wajib terisi
 * tanpa menjebak kandidat (misal tanggal nikah & pasangan wajib jika Menikah,
 * detail kerja 1 wajib jika mengisi nama perusahaan selain '-').
 */
function syncConditionalRequired() {
  const posisiVal = $('posisi')?.value || '';
  const isOtherPosisi = posisiVal === 'Lainnya';
  const posisiLainWrap = $('posisiLainnyaWrap');
  const posisiLainInput = $('posisiLainnya');
  if (posisiLainWrap) posisiLainWrap.hidden = !isOtherPosisi;
  if (posisiLainInput) {
    posisiLainInput.required = isOtherPosisi;
    if (!isOtherPosisi) posisiLainInput.value = '';
  }

  const nikahVal = $('nikah')?.value || '';
  const tglNikah = $('tanggalNikah');
  if (tglNikah) {
    tglNikah.required = Boolean(nikahVal && nikahVal !== 'Single');
  }

  const isMarried = nikahVal === 'Menikah';
  ['nama', 'gender', 'lahir', 'pekerjaan', 'alamat'].forEach((field) => {
    const el = $(`inti_0_${field}`);
    if (el) el.required = isMarried;
  });

  const bpjsTkChecked = formEl.querySelector('input[name="bpjsTkStatus"]:checked')?.value || '';
  const hasBpjsTk = bpjsTkChecked === 'Sudah';
  const kpjWrap = $('kpjWrap');
  const kpjInput = $('kpj');
  if (kpjWrap) kpjWrap.hidden = !hasBpjsTk;
  if (kpjInput) {
    kpjInput.required = hasBpjsTk;
    if (!hasBpjsTk) kpjInput.value = '';
  }

  const kursus0Nama = $('kursus_0_nama');
  if (kursus0Nama) {
    kursus0Nama.required = true;
    const hasKursus = Boolean(kursus0Nama.value.trim() && kursus0Nama.value.trim() !== '-');
    ['institusi', 'tahun'].forEach((field) => {
      const el = $(`kursus_0_${field}`);
      if (el) el.required = hasKursus;
    });
  }

  const bahasa0Nama = $('bahasa_0_nama');
  if (bahasa0Nama) {
    bahasa0Nama.required = true;
    const hasBahasa = Boolean(bahasa0Nama.value.trim() && bahasa0Nama.value.trim() !== '-');
    ['lisan', 'tulisan'].forEach((field) => {
      const el = $(`bahasa_0_${field}`);
      if (el) el.required = hasBahasa;
    });
  }

  const kerjaPt = $('kerja_0_perusahaan');
  if (kerjaPt) {
    kerjaPt.required = true;
    const hasWork = Boolean(kerjaPt.value.trim() && kerjaPt.value.trim() !== '-');
    ['jabatan', 'mulai', 'akhir', 'gaji', 'alasan'].forEach((field) => {
      const el = $(`kerja_0_${field}`);
      if (el) el.required = hasWork;
    });
  }

  syncDynamicDocBadges();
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
  closeActiveCustomOverlay();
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
  syncDraftClusterMobile();
  window.scrollTo(0, 0);
}

function validateStep(stepIndex) {
  syncConditionalRequired();
  const inputs = $(`page${stepIndex}`).querySelectorAll('input, select, textarea');
  for (const el of inputs) {
    // Tolak isian yang hanya berisi spasi kosong pada kolom wajib
    if (el.required && (el.type === 'text' || el.type === 'tel' || el.tagName === 'TEXTAREA')) {
      if (el.value.length > 0 && el.value.trim().length === 0) {
        el.value = '';
      }
    }
    if (!el.checkValidity()) {
      const parentDetails = el.closest('details');
      if (parentDetails) parentDetails.open = true;
      if (!focusInvalidCustomControl(el)) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        el.reportValidity();
      }
      setNotice('Harap lengkapi seluruh kolom pertanyaan wajib bertanda (*) terlebih dahulu.');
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
if (noKkInput) {
  noKkInput.addEventListener('input', syncNikCheck);
}

formEl.querySelectorAll('input[name="bpjsTkStatus"]').forEach((radio) => {
  radio.addEventListener('change', syncConditionalRequired);
});

const posisiSelect = $('posisi');
if (posisiSelect) {
  posisiSelect.addEventListener('change', () => {
    syncConditionalRequired();
    if (posisiSelect.value === 'Lainnya') {
      $('posisiLainnya')?.focus();
    }
  });
}

const nikahSelect = $('nikah');
if (nikahSelect) {
  nikahSelect.addEventListener('change', syncConditionalRequired);
}

const kerja0Pt = $('kerja_0_perusahaan');
if (kerja0Pt) {
  kerja0Pt.addEventListener('input', syncConditionalRequired);
}

formEl.addEventListener('input', (event) => {
  if (event.target && (event.target.id === 'kursus_0_nama' || event.target.id === 'bahasa_0_nama')) {
    syncConditionalRequired();
  }
  clearTimeout(state.saveTimer);
  state.saveTimer = setTimeout(persistDraft, 300);
});

// Klik atau Enter/Space pada langkah sebelumnya untuk kembali cepat
[$('sideSteps'), $('dots')].forEach((container) => {
  if (!container) return;
  const jumpHandler = (target) => {
    if (state.busy || !target) return;
    const idx = Number(target.dataset.jumpStep);
    if (!Number.isNaN(idx) && idx >= 0 && idx < state.step) {
      state.step = idx;
      renderStep();
    }
  };
  container.addEventListener('click', (event) => jumpHandler(event.target.closest('[data-jump-step]')));
  container.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      const target = event.target.closest('[data-jump-step]');
      if (target) {
        event.preventDefault();
        jumpHandler(target);
      }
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

clearBtn.addEventListener('click', async () => {
  const confirmed = await showConfirmDialog({
    title: 'Hapus Draft Formulir?',
    message: 'Seluruh isian draft yang tersimpan pada perangkat ini akan dihapus dan formulir kembali ke awal.',
    confirmText: 'Ya, Hapus Draft',
    cancelText: 'Batal',
    tone: 'danger'
  });
  if (!confirmed) return;
  clearTimeout(state.saveTimer);
  draftStorage.clear();
  formEl.reset();
  resetRepeatableGroups();
  syncNikCheck();
  syncConditionalRequired();
  syncAllCustomControls(formEl);
  resetAllDocSlots();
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

// Handler upload terpisah per jenis dokumen (KTP, KK, NPWP, Bank Saqu, SKCK, Ijazah, CV, BPJS)
pagesContainer.addEventListener('change', async (event) => {
  const input = event.target.closest('input[data-doc-input]');
  if (!input) return;

  const docKey = input.dataset.docInput;
  const file = input.files[0];
  if (!file) {
    resetDocSlotUI(docKey);
    return;
  }

  const card = $(`docCard_${docKey}`);
  const badge = $(`docBadge_${docKey}`);
  const info = $(`docInfo_${docKey}`);
  const removeBtn = $(`docRemove_${docKey}`);

  const check = await validateDocumentFile(file);
  if (input.files[0] !== file) return;

  if (!check.valid) {
    state.docFiles.delete(docKey);
    input.value = '';
    if (card) {
      card.classList.remove('is-uploaded');
      card.classList.add('is-error');
    }
    if (info) info.textContent = check.reason || 'File tidak valid.';
    if (removeBtn) removeBtn.hidden = true;
    updateDocUploadSummary();
    return;
  }

  state.docFiles.set(docKey, { file, mimeType: check.mimeType });
  state.removedDocs.delete(docKey);
  if (card) {
    card.classList.remove('is-error');
    card.classList.add('is-uploaded');
  }
  if (badge) {
    badge.textContent = '✓ Siap';
    badge.className = 'doc-upload-badge done';
  }
  if (info) {
    const slot = DOCUMENT_SLOTS.find((s) => s.key === docKey);
    const rawNama = ($('nama')?.value || 'NAMA').trim().toUpperCase().replace(/[^A-Z0-9]+/g, '_').replace(/^_+|_+$/g, '') || 'NAMA';
    const rawPosisiVal = $('posisi')?.value === 'Lainnya' ? ($('posisiLainnya')?.value || 'POSISI') : ($('posisi')?.value || 'POSISI');
    const rawPosisi = rawPosisiVal.trim().toUpperCase().replace(/[^A-Z0-9]+/g, '_').replace(/^_+|_+$/g, '') || 'POSISI';
    const ext = check.mimeType === 'image/jpeg' ? '.jpg' : check.mimeType === 'image/png' ? '.png' : '.pdf';
    const autoName = `${rawNama}_${rawPosisi}_${slot?.code || docKey.toUpperCase()}${ext}`;
    info.textContent = `Otomatis disimpan: ${autoName} · ${(file.size / 1048576).toFixed(2)} MB`;
  }
  if (removeBtn) removeBtn.hidden = false;
  updateDocUploadSummary();
});

pagesContainer.addEventListener('click', (event) => {
  const addRowBtn = event.target.closest('button[data-add-row]');
  if (addRowBtn) {
    const groupKey = addRowBtn.dataset.addRow;
    const added = appendRepeatableRow(groupKey, true);
    if (added) {
      const firstInput = added.querySelector('input:not(.cc-native-hidden), .cc-trigger');
      if (firstInput) firstInput.focus();
      persistDraft();
    }
    return;
  }

  const removeRowBtn = event.target.closest('button[data-remove-row]');
  if (removeRowBtn) {
    event.preventDefault();
    event.stopPropagation();
    removeRepeatableRow(removeRowBtn.dataset.removeRow, Number(removeRowBtn.dataset.rowIndex));
    return;
  }

  const removeBtn = event.target.closest('button[data-doc-remove]');
  if (!removeBtn) return;
  const docKey = removeBtn.dataset.docRemove;
  if (state.docFiles.has(docKey)) {
    resetDocSlotUI(docKey);
    return;
  }
  if (state.existingDocs.has(docKey)) {
    const slot = DOCUMENT_SLOTS.find((s) => s.key === docKey);
    showConfirmDialog({
      title: 'Hapus Berkas Tersimpan?',
      message: `Hapus berkas "${slot?.label || docKey}" yang sudah tersimpan? Berkas akan dikosongkan setelah Anda klik Simpan & Kirim.`,
      confirmText: 'Ya, Hapus Berkas',
      cancelText: 'Batal',
      tone: 'danger'
    }).then((confirmed) => {
      if (!confirmed) return;
      state.existingDocs.delete(docKey);
      state.removedDocs.add(docKey);
      resetDocSlotUI(docKey);
    });
  }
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

  // Validasi seluruh 7 langkah (termasuk aturan dinamis & anti-spasi kosong) sebelum kirim
  syncConditionalRequired();
  for (let i = 0; i < 7; i++) {
    const inputs = [...$(`page${i}`).querySelectorAll('input, select, textarea')];
    const invalidExists = inputs.some((el) => {
      if (el.required && (el.type === 'text' || el.type === 'tel' || el.tagName === 'TEXTAREA')) {
        if (el.value.length > 0 && el.value.trim().length === 0) el.value = '';
      }
      return !el.checkValidity();
    });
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

  const reqDocSlots = getRequiredDocSlots();
  const missingDocs = reqDocSlots.filter((slot) => !state.docFiles.has(slot.key) && !state.existingDocs.has(slot.key));
  if (missingDocs.length > 0) {
    for (const slot of missingDocs) {
      const card = $(`docCard_${slot.key}`);
      if (card) card.classList.add('is-error');
    }
    const missingNames = missingDocs.map((s) => s.shortLabel).join(', ');
    setNotice(`Dokumen wajib belum lengkap: ${missingNames}. Harap unggah semua ${reqDocSlots.length} dokumen wajib terlebih dahulu.`);
    const firstMissingCard = $(`docCard_${missingDocs[0].key}`);
    if (firstMissingCard) firstMissingCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
    return;
  }

  state.busy = true;
  renderStep();
  const hasNewUploads = state.docFiles.size > 0;
  nextBtn.textContent = hasNewUploads ? 'Mengunggah berkas 0%...' : 'Menyimpan formulir...';
  setNotice(
    hasNewUploads
      ? `Sedang mengunggah ${state.docFiles.size} berkas dokumen ke server HRD Astra DSO... Mohon tunggu dan jangan tutup halaman ini.`
      : 'Menyimpan perubahan data formulir ke server HRD Astra DSO...',
    'info'
  );

  try {
    const uploads = hasNewUploads
      ? await uploadAllDocuments(state.docFiles, revisionToken, ({ currentIndex, total, docKey, overallPct }) => {
          const slot = DOCUMENT_SLOTS.find((s) => s.key === docKey);
          const docName = slot ? slot.shortLabel : docKey;
          nextBtn.textContent = `Mengunggah ${docName} (${currentIndex}/${total}) · ${overallPct}%`;
          setNotice(
            `Mengunggah berkas ${currentIndex} dari ${total} (${docName}) · ${overallPct}% — Mohon jangan tutup halaman ini.`,
            'info'
          );
        })
      : {};
    nextBtn.textContent = 'Menyimpan formulir...';
    setNotice('Seluruh berkas terunggah. Menyimpan data formulir ke server HRD Astra DSO...', 'info');
    const submitRes = await callProxy(
      'submitCandidate',
      {
        data: serializeForm({ resolveCustomPosisi: true }),
        revisionToken: revisionToken || null,
        signature: '',
        uploads,
        removedDocs: [...state.removedDocs]
      },
      { genericErrorMessage: 'Permintaan tidak dapat diproses. Hubungi petugas rekrutmen.' }
    );

    clearTimeout(state.saveTimer);
    draftStorage.clear();
    formEl.reset();
    resetRepeatableGroups();
    syncNikCheck();
    syncAllCustomControls(formEl);
    resetAllDocSlots();
    formEl.hidden = true;
    setAutosaveVisible(false);
    const clearDraftBtn = $('clear');
    if (clearDraftBtn) clearDraftBtn.hidden = true;
    $('sideText').textContent = '7 dari 7 langkah (100%)';
    $('sideBar').style.width = '100%';
    const regIdLine = submitRes?.id ? `\nID Registrasi: ${submitRes.id}` : '';
    setNotice(
      `✓ Formulir berhasil dikirim.${regIdLine}\nTerima kasih, data dan dokumen E-PKB Anda telah tersimpan untuk proses verifikasi tim HRD Astra DSO.\n\nPengingat: Harap membawa berkas fisik (CV, Ijazah + Nilai, FC KTP, FC Akte Nikah jika menikah, FC KK, FC NPWP, Pas Foto Formal latar putih mengenakan jas setengah badan, SKCK Aktif) beserta berkas aslinya saat verifikasi HRD.`,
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
      state.existingDocs.clear();
      state.removedDocs.clear();
      if (res.existingFiles && typeof res.existingFiles === 'object') {
        for (const [docKey, meta] of Object.entries(res.existingFiles)) {
          state.existingDocs.set(docKey, meta);
          applyExistingDocSlotUI(docKey, meta);
        }
      }
      updateDocUploadSummary();
      readyCheckbox.checked = true;
      state.step = 1;
      state.blocked = false;
      setNotice(
        'Mode revisi aktif. Perbaiki data yang diperlukan. Berkas yang bertanda "✓ Tersimpan" tidak perlu diunggah ulang kecuali ingin diganti, lalu klik Simpan & Kirim di Langkah 7.',
        'info'
      );
    } catch {
      setNotice('Link revisi tidak tersedia atau tidak valid.', 'error');
    }

    syncConditionalRequired();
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

  syncConditionalRequired();
  renderStep();
}

init();
