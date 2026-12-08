/**
 * HRD Portal Main Controller
 * Mengelola autentikasi, monitoring pelamar, KPI summary, filter status/tanggal,
 * penerbitan link revisi 24 jam, input kolom internal HRD, dan antrean ZIP.
 */

import { getSessionToken, setSessionToken, clearSessionToken, callHrdApi } from './auth.js';
import { exportSingleCandidateZip, exportBulkCandidatesZip } from './zip-exporter.js';
import { initHrdPwa } from './pwa.js';
import { initWaSender } from './wa-sender.js';
import { escapeHtml, formatWhatsAppPhone } from '../shared/utils.js';
import {
  enhanceAllCustomControls,
  syncAllCustomControls,
  closeActiveCustomOverlay,
  formatDateIdDisplay
} from '../shared/custom-controls.js';

const $ = (id) => document.getElementById(id);

const MONITORED_DOCS = [
  { key: 'cv',         short: 'CV',       label: 'CV (Curriculum Vitae)',                                  required: true },
  { key: 'ijazah',     short: 'Ijazah',   label: 'Ijazah + Nilai (Transkrip)',                             required: true },
  { key: 'ktp',        short: 'KTP',      label: 'Fotocopy KTP',                                           required: true },
  { key: 'akte_nikah', short: 'Nikah',    label: 'Fotocopy Akte Nikah (jika sudah menikah)',               required: false, conditionalMarried: true },
  { key: 'kk',         short: 'KK',       label: 'Fotocopy Kartu Keluarga (KK)',                           required: true },
  { key: 'npwp',       short: 'NPWP',     label: 'Fotocopy NPWP',                                          required: true },
  { key: 'foto_merah', short: 'Foto 3×4', label: 'Foto Latar Merah 3×4',                                   required: true },
  { key: 'skck',       short: 'SKCK',     label: 'SKCK Aktif',                                             required: true },
  { key: 'bank_saqu',  short: 'Saqu',     label: 'SS Pembukaan Rekening Bank Saqu (tampak No. Rekening)',  required: true },
  { key: 'bpjs_kes',   short: 'BPJS K',   label: 'Kartu BPJS Kesehatan (opsional)',                        required: false },
  { key: 'bpjs_tk',    short: 'BPJS TK',  label: 'Kartu BPJS Ketenagakerjaan (opsional)',                  required: false }
];

function isDocRequiredForCandidate(doc, candidate) {
  if (doc.required) return true;
  if (doc.conditionalMarried) {
    return /menikah/i.test(String(candidate?.nikah || ''));
  }
  return false;
}

const state = {
  allCandidates: [],
  filteredCandidates: [],
  selectedIds: new Set(),
  expandedIds: new Set(),
  activeStatus: 'ALL',
  queueCancelled: false,
  isDownloading: false
};

// =========================================================================
// AUTHENTICATION & VIEW TOGGLING
// =========================================================================

function showAuthView(loggedIn) {
  $('loginView').hidden = loggedIn;
  $('dashboardView').hidden = !loggedIn;
  $('btnLogout').hidden = !loggedIn;
}

function logout() {
  clearSessionToken();
  state.allCandidates = [];
  state.filteredCandidates = [];
  state.selectedIds.clear();
  showAuthView(false);
}

// =========================================================================
// DATA LOADING, KPI COUNTERS & FILTERING
// =========================================================================

async function loadCandidates() {
  $('tableBody').innerHTML =
    '<tr><td colspan="8" class="p-10 text-center text-slate-500">Memuat data kandidat dari Spreadsheet...</td></tr>';
  $('mobileCardList').innerHTML =
    '<div class="mobile-empty-card">Memuat data kandidat dari Spreadsheet...</div>';

  try {
    const res = await callHrdApi('listCandidates', {}, { onUnauthorized: logout });
    state.allCandidates = Array.isArray(res.data) ? res.data : [];
    const validIds = new Set(state.allCandidates.map((c) => c.id));
    for (const id of [...state.selectedIds]) {
      if (!validIds.has(id)) state.selectedIds.delete(id);
    }
    for (const id of [...state.expandedIds]) {
      if (!validIds.has(id)) state.expandedIds.delete(id);
    }
    const nowTime = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
    $('lastSynced').textContent = `· Diperbarui ${nowTime}`;
    $('lastSyncedMobile').textContent = `Sync ${nowTime}`;
    updateStatusCounts();
    applyFilters();
  } catch (err) {
    const safeMsg = escapeHtml(err.message);
    $('tableBody').innerHTML = `<tr><td colspan="8" class="p-10 text-center text-red-600">${safeMsg}</td></tr>`;
    $('mobileCardList').innerHTML = `<div class="mobile-empty-card text-red-600">${safeMsg}</div>`;
  }
}

function updateStatusCounts() {
  const counts = {
    ALL: state.allCandidates.length,
    'Baru Masuk': 0,
    'Perlu Revisi': 0,
    'Siap Cetak': 0,
    'Sudah Diunduh': 0
  };

  for (const candidate of state.allCandidates) {
    const status = candidate.status || 'Baru Masuk';
    if (counts[status] !== undefined) {
      counts[status] += 1;
    }
  }

  for (const [status, count] of Object.entries(counts)) {
    const el = $(`cnt-${status}`);
    if (el) el.textContent = count;
  }

  $('kpiTotal').textContent = counts.ALL;
  $('kpiBaru').textContent = counts['Baru Masuk'];
  $('kpiRevisi').textContent = counts['Perlu Revisi'];
  $('kpiSelesai').textContent = counts['Siap Cetak'] + counts['Sudah Diunduh'];
}

function setActiveStatus(status) {
  state.activeStatus = status;
  $('statusTabs')
    .querySelectorAll('.tab-btn')
    .forEach((btn) => btn.classList.toggle('active', btn.dataset.status === status));
  document.querySelectorAll('.kpi-card[data-kpi-status]').forEach((card) => {
    card.classList.toggle('is-active', card.dataset.kpiStatus === status);
  });
  applyFilters();
}

function updateMobileDateUI() {
  const fromVal = $('dateFrom').value;
  const toVal = $('dateTo').value;
  const hasDate = Boolean(fromVal || toVal);

  $('mobileDateDot').hidden = !hasDate;
  $('btnOpenDateFilter').classList.toggle('has-filter', hasDate);
  $('mobileDateActiveBar').hidden = !hasDate;

  if (hasDate) {
    const fromLabel = fromVal ? formatDateIdDisplay(fromVal) : 'Awal';
    const toLabel = toVal ? formatDateIdDisplay(toVal) : 'Sekarang';
    $('mobileDateActiveText').textContent = `Tanggal: ${fromLabel} – ${toLabel}`;
  } else {
    $('mobileDateActiveText').textContent = '';
  }
}

function applyFilters() {
  const query = $('searchInput').value.trim().toLowerCase();
  const fromVal = $('dateFrom').value;
  const toVal = $('dateTo').value;
  const fromMs = fromVal ? new Date(`${fromVal}T00:00:00`).getTime() : null;
  const toMs = toVal ? new Date(`${toVal}T23:59:59.999`).getTime() : null;

  state.filteredCandidates = state.allCandidates.filter((candidate) => {
    const status = candidate.status || 'Baru Masuk';
    if (state.activeStatus === 'SELESAI') {
      if (status !== 'Siap Cetak' && status !== 'Sudah Diunduh') return false;
    } else if (state.activeStatus !== 'ALL' && status !== state.activeStatus) {
      return false;
    }

    if (query) {
      const searchable = `${candidate.nama || ''} ${candidate.nik || ''} ${candidate.posisi || ''}`.toLowerCase();
      if (!searchable.includes(query)) return false;
    }

    if (fromMs || toMs) {
      const ts = candidate.isoTimestamp ? new Date(candidate.isoTimestamp).getTime() : NaN;
      if (!Number.isNaN(ts)) {
        if (fromMs && ts < fromMs) return false;
        if (toMs && ts > toMs) return false;
      }
    }

    return true;
  });

  updateMobileDateUI();
  renderTable();
}

// =========================================================================
// TABLE RENDERING & SELECTION STATE
// =========================================================================

function getInitials(name) {
  const parts = String(name || '?').trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return String(parts[0] || '?').slice(0, 2).toUpperCase();
}

function formatCandidateTimestamp(candidate) {
  const raw = candidate.isoTimestamp || candidate.timestamp;
  if (!raw) return '-';
  const dt = new Date(raw);
  if (Number.isNaN(dt.getTime())) {
    return String(candidate.timestamp || '-').slice(0, 22);
  }
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  }).format(dt);
}

function renderStatusBadge(status) {
  const label = status || 'Baru Masuk';
  const variant =
    label === 'Perlu Revisi'
      ? 'st-revisi'
      : label === 'Siap Cetak'
        ? 'st-siap'
        : label === 'Sudah Diunduh'
          ? 'st-unduh'
          : 'st-baru';
  return `<span class="status-badge ${variant}">${escapeHtml(label)}</span>`;
}

function syncSelectionUI() {
  const visibleIds = state.filteredCandidates.map((c) => c.id);
  const checkedVisible = visibleIds.filter((id) => state.selectedIds.has(id)).length;
  const allChecked = visibleIds.length > 0 && checkedVisible === visibleIds.length;
  $('checkAll').checked = allChecked;
  $('mobileCheckAll').checked = allChecked;
  $('mobileResultCount').textContent = `${visibleIds.length} kandidat`;
  $('selectedCount').textContent = state.selectedIds.size;
  $('btnBulkZip').disabled = state.selectedIds.size === 0 || state.isDownloading;
}

function getCandidateDocStats(candidate) {
  const files = candidate.files || {};
  const visibleDocs = MONITORED_DOCS.filter(
    (d) => d.required || (d.conditionalMarried && (isDocRequiredForCandidate(d, candidate) || Boolean(files[d.key]?.fileId)))
  );
  let okCount = 0;
  for (const d of visibleDocs) {
    if (files[d.key] && files[d.key].fileId) okCount += 1;
  }
  return {
    visibleDocs,
    okCount,
    total: visibleDocs.length,
    missing: Math.max(0, visibleDocs.length - okCount)
  };
}

function renderDocPills(candidate) {
  const files = candidate.files || {};
  const { visibleDocs } = getCandidateDocStats(candidate);
  const pills = visibleDocs
    .map((d) => {
      const hasFile = Boolean(files[d.key] && files[d.key].fileId);
      return `<span class="doc-pill ${hasFile ? 'ok' : 'miss'}" title="${escapeHtml(d.label)}: ${hasFile ? 'Terunggah' : 'Belum ada'}">${hasFile ? '✓' : '✕'} ${d.short}</span>`;
    })
    .join('');

  return `<div class="doc-pill-group" data-action="open-docs" data-id="${escapeHtml(candidate.id)}" title="Klik untuk melihat detail & buka berkas">${pills}</div>`;
}

function renderMobileCards() {
  const container = $('mobileCardList');

  if (!state.filteredCandidates.length) {
    container.innerHTML = `
      <div class="mobile-empty-card">
        <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" class="text-slate-300 mx-auto mb-1.5" aria-hidden="true"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>
        <div class="text-xs font-bold text-slate-600">Belum ada kandidat yang cocok</div>
        <div class="text-[11px] text-slate-400 mt-0.5">Ubah filter pencarian/status atau ketuk <strong>Refresh</strong>.</div>
      </div>
    `;
    return;
  }

  container.innerHTML = state.filteredCandidates
    .map((candidate) => {
      const id = escapeHtml(candidate.id);
      const checked = state.selectedIds.has(candidate.id) ? 'checked' : '';
      const isExpanded = state.expandedIds.has(candidate.id);
      const disabledAttr = state.isDownloading ? 'disabled' : '';
      const initials = escapeHtml(getInitials(candidate.nama));
      const formattedTime = escapeHtml(formatCandidateTimestamp(candidate));
      const stats = getCandidateDocStats(candidate);
      const docSummaryPill =
        stats.missing === 0
          ? `<span class="doc-pill ok">✓ ${stats.okCount}/${stats.total} Berkas Lengkap</span>`
          : `<span class="doc-pill miss">✕ ${stats.okCount}/${stats.total} · Kurang ${stats.missing}</span>`;

      const hrd = candidate.hrd || {};
      const hrdSummary = [hrd.npk ? `NPK ${hrd.npk}` : '', hrd.noTes ? `Tes ${hrd.noTes}` : '']
        .filter(Boolean)
        .join(' · ');

      return `
        <article class="cand-card${checked ? ' is-selected' : ''}">
          <div class="cand-card-top">
            <div class="cand-identity">
              <label class="cand-check-wrap" aria-label="Pilih ${escapeHtml(candidate.nama || 'kandidat')}">
                <input type="checkbox" class="row-check cand-check" data-id="${id}" ${checked}>
              </label>
              <div class="avatar-circle cand-avatar">${initials}</div>
              <div class="min-w-0 flex-1">
                <div class="cand-name">${escapeHtml(candidate.nama || '-')}</div>
                <div class="cand-sub-meta">
                  <span class="pos-chip">${escapeHtml(candidate.posisi || '-')}</span>
                  <span class="cand-time">${formattedTime}</span>
                </div>
              </div>
            </div>
            <div class="cand-status-wrap">${renderStatusBadge(candidate.status)}</div>
          </div>

          <details class="cand-expand" data-id="${id}" ${isExpanded ? 'open' : ''}>
            <summary class="cand-summary">
              <span class="cand-summary-doc">${docSummaryPill}</span>
              <span class="cand-summary-toggle">
                <span class="cand-toggle-text">Detail</span>
                <svg class="cand-chevron" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>
              </span>
            </summary>
            <div class="cand-detail-body">
              <div class="cand-meta-grid">
                <div class="cand-meta-item">
                  <span class="cand-meta-label">NIK</span>
                  <span class="cand-meta-val font-mono">${escapeHtml(candidate.nik || '-')}</span>
                </div>
                <div class="cand-meta-item">
                  <span class="cand-meta-label">No. HP / WA</span>
                  <span class="cand-meta-val">${escapeHtml(candidate.hp || '-')}</span>
                </div>
                <div class="cand-meta-item">
                  <span class="cand-meta-label">Bank Saqu</span>
                  <span class="cand-meta-val font-mono">${escapeHtml(candidate.rekening || '-')}</span>
                </div>
                ${
                  hrdSummary
                    ? `<div class="cand-meta-item"><span class="cand-meta-label">Data HRD</span><span class="cand-meta-val">${escapeHtml(hrdSummary)}</span></div>`
                    : ''
                }
              </div>
              <div class="cand-docs-block">
                <div class="cand-meta-label mb-1">Kelengkapan Dokumen (ketuk untuk membuka)</div>
                ${renderDocPills(candidate)}
              </div>
            </div>
          </details>

          <div class="cand-actions">
            <button type="button" class="btn btn-secondary cand-act-btn" data-action="open-docs" data-id="${id}">Berkas</button>
            <button type="button" class="btn btn-secondary cand-act-btn" data-action="open-hrd" data-id="${id}">HRD</button>
            <button type="button" class="btn btn-icon-amber cand-act-btn" data-action="create-revision" data-id="${id}">Revisi</button>
            <button type="button" class="btn btn-primary cand-act-btn" data-action="download-zip" data-id="${id}" ${disabledAttr}>⬇ ZIP</button>
          </div>
        </article>
      `;
    })
    .join('');
}

function renderTable() {
  const tbody = $('tableBody');

  if (!state.filteredCandidates.length) {
    tbody.innerHTML = `
      <tr>
        <td colspan="8" class="py-12 px-6 text-center">
          <div class="inline-flex flex-col items-center gap-2 text-slate-400">
            <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" class="text-slate-300" aria-hidden="true"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>
            <span class="text-sm font-semibold text-slate-500">Belum ada kandidat yang cocok</span>
            <span class="text-xs text-slate-400">Ubah filter pencarian/status atau klik <strong>Refresh Data</strong> untuk memuat ulang.</span>
          </div>
        </td>
      </tr>
    `;
    renderMobileCards();
    syncSelectionUI();
    return;
  }

  tbody.innerHTML = state.filteredCandidates
    .map((candidate) => {
      const id = escapeHtml(candidate.id);
      const checked = state.selectedIds.has(candidate.id) ? 'checked' : '';
      const disabledAttr = state.isDownloading ? 'disabled' : '';
      const initials = escapeHtml(getInitials(candidate.nama));
      const formattedTime = escapeHtml(formatCandidateTimestamp(candidate));

      return `
        <tr>
          <td class="text-center">
            <input type="checkbox" class="row-check" data-id="${id}" ${checked}>
          </td>
          <td>
            <div class="flex items-center gap-2.5">
              <div class="avatar-circle">${initials}</div>
              <div class="min-w-0">
                <div class="font-bold text-[#10254b] truncate">${escapeHtml(candidate.nama || '-')}</div>
                <div class="text-[11px] text-slate-400 whitespace-nowrap">${formattedTime}</div>
              </div>
            </div>
          </td>
          <td data-label="NIK">
            <span class="font-mono text-[11px] text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded whitespace-nowrap">
              ${escapeHtml(candidate.nik || '-')}
            </span>
          </td>
          <td data-label="Posisi"><span class="pos-chip">${escapeHtml(candidate.posisi || '-')}</span></td>
          <td data-label="Kontak">
            <div class="text-right md:text-left">
              <div class="font-medium text-slate-700 whitespace-nowrap">${escapeHtml(candidate.hp || '-')}</div>
              <div class="text-[11px] text-slate-400 font-mono whitespace-nowrap">Saqu: ${escapeHtml(candidate.rekening || '-')}</div>
            </div>
          </td>
          <td data-label="Dokumen">${renderDocPills(candidate)}</td>
          <td data-label="Status">${renderStatusBadge(candidate.status)}</td>
          <td class="text-right whitespace-nowrap">
            <div class="inline-flex items-center gap-1">
              <button type="button" class="btn btn-secondary btn-xs" data-action="open-docs" data-id="${id}" title="Lihat & monitor 7 berkas terpisah">Berkas</button>
              <button type="button" class="btn btn-secondary btn-xs" data-action="open-hrd" data-id="${id}" title="Lengkapi data internal HRD">HRD</button>
              <button type="button" class="btn btn-icon-amber btn-xs" data-action="create-revision" data-id="${id}" title="Terbitkan link revisi 24 jam">Revisi</button>
              <button type="button" class="btn btn-primary btn-xs" data-action="download-zip" data-id="${id}" ${disabledAttr}>⬇ .ZIP</button>
            </div>
          </td>
        </tr>
      `;
    })
    .join('');

  renderMobileCards();
  syncSelectionUI();
}

// =========================================================================
// MODALS: DATA INTERNAL HRD & LINK REVISI
// =========================================================================

function openHrdModal(candidateId) {
  const candidate = state.allCandidates.find((c) => c.id === candidateId);
  if (!candidate) return;

  const hrd = candidate.hrd || {};
  $('hrdCandidateId').value = candidate.id;
  $('hrdModalSub').textContent = `${candidate.nama} — ${candidate.posisi} (NIK: ${candidate.nik})`;
  $('f_noTes').value = hrd.noTes || '';
  $('f_npk').value = hrd.npk || '';
  $('f_kodePt').value = hrd.kodePt || '';
  $('f_noFormPdk').value = hrd.noFormPdk || '';
  $('f_tglMasuk').value = hrd.tglMasuk || '';
  $('f_tglDpa').value = hrd.tglDpa || '';
  $('f_gajiDpa').value = hrd.gajiDpa || '';
  syncAllCustomControls($('hrdModal'));
  $('hrdFormMsg').classList.add('hidden');
  $('hrdModal').hidden = false;
}

function closeHrdModal() {
  $('hrdModal').hidden = true;
}

function closeRevModal() {
  $('revModal').hidden = true;
}

function openDocsModal(candidateId) {
  const candidate = state.allCandidates.find((c) => c.id === candidateId);
  if (!candidate) return;

  const files = candidate.files || {};
  $('docsModalSub').textContent = `${candidate.nama} — ${candidate.posisi} (NIK: ${candidate.nik})`;

  $('docsModalList').innerHTML = MONITORED_DOCS.map((doc) => {
    const f = files[doc.key];
    const hasFile = Boolean(f && f.fileId);
    const reqForCand = isDocRequiredForCandidate(doc, candidate);
    const sizeText = hasFile && f.size ? `${(f.size / 1048576).toFixed(2)} MB` : '';
    const viewUrl = hasFile ? `https://drive.google.com/file/d/${encodeURIComponent(f.fileId)}/view` : '';
    const rowCls = hasFile ? 'is-ok' : reqForCand ? 'is-missing' : '';
    const missingLabel = doc.conditionalMarried
      ? reqForCand
        ? 'Belum diunggah (Wajib - Menikah)'
        : 'Tidak diperlukan (Belum Menikah)'
      : reqForCand
        ? 'Belum diunggah (Wajib)'
        : 'Tidak diunggah (Opsional)';
    const badgeLabel = hasFile
      ? '✓ Ada'
      : reqForCand
        ? '✕ Kosong'
        : doc.conditionalMarried
          ? 'Jika Menikah'
          : 'Opsional';

    return `
      <div class="doc-monitor-row ${rowCls}">
        <div class="min-w-0 flex-1">
          <div class="text-xs font-bold text-[#10254b]">${escapeHtml(doc.label)}</div>
          <div class="text-[11px] text-slate-500 truncate">
            ${hasFile ? `${escapeHtml(f.fileName || doc.short)}${sizeText ? ` · ${sizeText}` : ''}` : missingLabel}
          </div>
        </div>
        <div class="flex items-center gap-2 shrink-0">
          <span class="doc-pill ${hasFile ? 'ok' : reqForCand ? 'miss' : ''}">
            ${badgeLabel}
          </span>
          ${hasFile ? `<a href="${viewUrl}" target="_blank" rel="noopener" class="btn btn-primary btn-xs">Buka Berkas</a>` : ''}
        </div>
      </div>
    `;
  }).join('');

  $('docsModal').hidden = false;
}

function closeDocsModal() {
  $('docsModal').hidden = true;
}

function closeDateFilterModal() {
  $('dateFilterModal').hidden = true;
}

function openDateFilterModal() {
  $('mDateFrom').value = $('dateFrom').value;
  $('mDateTo').value = $('dateTo').value;
  syncAllCustomControls($('dateFilterModal'));
  $('dateFilterModal').hidden = false;
}

function closeAllModals() {
  closeActiveCustomOverlay();
  $('docsModal').hidden = true;
  $('hrdModal').hidden = true;
  $('revModal').hidden = true;
  $('dateFilterModal').hidden = true;
  $('waBroadcastModal').hidden = true;
  $('iosInstallModal').hidden = true;
}

async function handleCreateRevision(candidateId) {
  const candidate = state.allCandidates.find((c) => c.id === candidateId);
  if (!candidate) return;

  const ok = confirm(
    `Terbitkan link revisi 24 jam untuk ${candidate.nama}? Status kandidat akan berubah menjadi "Perlu Revisi".`
  );
  if (!ok) return;

  try {
    const res = await callHrdApi('createRevisionLink', { candidateId }, { onUnauthorized: logout });
    const revisionUrl = `${location.origin}/?revisi=${encodeURIComponent(res.token)}`;
    candidate.status = 'Perlu Revisi';
    updateStatusCounts();
    applyFilters();

    $('revModalSub').textContent = `${candidate.nama} — Berlaku hingga ${res.expiresAtDisplay || '24 jam ke depan'}`;
    $('revUrlInput').value = revisionUrl;
    $('revCopyNotice').classList.add('hidden');

    const waPhone = formatWhatsAppPhone(candidate.hp);
    const waText = encodeURIComponent(
      `Halo ${candidate.nama}, terdapat data/berkas E-PKB DSO yang perlu diperbaiki. Silakan buka tautan revisi berikut (berlaku 24 jam):\n${revisionUrl}`
    );
    $('btnWaRev').href = waPhone ? `https://wa.me/${waPhone}?text=${waText}` : `https://wa.me/?text=${waText}`;
    $('revModal').hidden = false;
  } catch (err) {
    alert(`Gagal menerbitkan link revisi: ${err.message}`);
  }
}

// =========================================================================
// QUEUE PROGRESS & ZIP DOWNLOAD HANDLERS
// =========================================================================

function setQueueProgress(visible, text = '', pct = 0, allowCancel = false) {
  $('queueBox').classList.toggle('hidden', !visible);
  $('queueText').textContent = text;
  $('queuePercent').textContent = `${Math.round(pct)}%`;
  $('queueBar').style.width = `${Math.min(100, Math.max(0, pct))}%`;
  $('btnCancelQueue').classList.toggle('hidden', !allowCancel);
}

async function handleDownloadSingle(candidateId) {
  if (state.isDownloading) return;
  const candidate = state.allCandidates.find((c) => c.id === candidateId);
  if (!candidate) return;

  state.isDownloading = true;
  renderTable();
  setQueueProgress(true, `Menyiapkan paket ZIP untuk ${candidate.nama}...`, 15, false);

  try {
    const filename = await exportSingleCandidateZip(candidate, {
      onProgress: (text, pct) => setQueueProgress(true, text, pct, false),
      onUnauthorized: logout
    });

    candidate.status = 'Sudah Diunduh';
    updateStatusCounts();
    applyFilters();
    setQueueProgress(true, `Selesai! Paket ${filename} berhasil diunduh.`, 100, false);
    setTimeout(() => setQueueProgress(false), 2500);
  } catch (err) {
    alert(`Gagal mengunduh ZIP: ${err.message}`);
    setQueueProgress(false);
  } finally {
    state.isDownloading = false;
    applyFilters();
  }
}

async function handleBulkDownload() {
  if (state.isDownloading || state.selectedIds.size === 0) return;
  const queue = state.allCandidates.filter((c) => state.selectedIds.has(c.id));
  if (!queue.length) return;

  state.isDownloading = true;
  state.queueCancelled = false;
  renderTable();

  try {
    const { successCount, errors } = await exportBulkCandidatesZip(queue, {
      isCancelled: () => state.queueCancelled,
      onProgress: (text, pct, allowCancel) => setQueueProgress(true, text, pct, allowCancel),
      onItemDone: (candidate) => {
        candidate.status = 'Sudah Diunduh';
      },
      onUnauthorized: logout
    });

    if (successCount > 0) {
      updateStatusCounts();
      state.selectedIds.clear();
      setQueueProgress(true, `Selesai! ${successCount} paket kandidat berhasil diunduh.`, 100, false);
      setTimeout(() => setQueueProgress(false), 3000);
    } else {
      setQueueProgress(false);
    }

    if (errors.length) {
      alert(`Sebagian kandidat gagal diproses:\n- ${errors.join('\n- ')}`);
    }
  } finally {
    state.isDownloading = false;
    state.queueCancelled = false;
    applyFilters();
  }
}

// =========================================================================
// EVENT BINDINGS & BOOTSTRAP
// =========================================================================

function bindEvents() {
  // Show/Hide PIN toggle
  $('btnTogglePin').addEventListener('click', () => {
    const input = $('pinInput');
    input.type = input.type === 'password' ? 'text' : 'password';
    input.focus();
  });

  // Login Form
  $('loginForm').addEventListener('submit', async (event) => {
    event.preventDefault();
    const errEl = $('loginError');
    const btn = $('btnLogin');
    errEl.classList.add('hidden');
    btn.disabled = true;
    btn.textContent = 'Memverifikasi...';

    try {
      const res = await callHrdApi('adminLogin', { pin: $('pinInput').value.trim() });
      setSessionToken(res.token);
      $('pinInput').value = '';
      $('pinInput').type = 'password';
      showAuthView(true);
      await loadCandidates();
    } catch (err) {
      errEl.textContent = err.message;
      errEl.classList.remove('hidden');
    } finally {
      btn.disabled = false;
      btn.textContent = 'Masuk ke Dashboard';
    }
  });

  $('btnLogout').addEventListener('click', logout);
  $('btnRefresh').addEventListener('click', loadCandidates);
  $('btnBulkZip').addEventListener('click', handleBulkDownload);
  $('btnCancelQueue').addEventListener('click', () => {
    state.queueCancelled = true;
  });

  // Copy public candidate form URL in 1 click (Desktop Sidebar & Mobile Toolbar)
  document.querySelectorAll('[data-copy-candidate-link]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const candidateUrl = `${location.origin}/`;
      const label = btn.querySelector('[data-copy-candidate-label]') || $('copyCandidateText');
      const prevText = label ? label.textContent : '';
      try {
        await navigator.clipboard.writeText(candidateUrl);
      } catch {
        prompt('Salin tautan formulir kandidat:', candidateUrl);
      }
      if (label) {
        label.textContent = '✓ Tersalin!';
        setTimeout(() => {
          label.textContent = prevText;
        }, 2000);
      }
    });
  });

  // Reset Filter
  $('btnResetFilter').addEventListener('click', () => {
    $('searchInput').value = '';
    $('dateFrom').value = '';
    $('dateTo').value = '';
    $('mDateFrom').value = '';
    $('mDateTo').value = '';
    syncAllCustomControls(document);
    setActiveStatus('ALL');
  });

  // Mobile Date Filter Pop-up
  $('btnOpenDateFilter').addEventListener('click', openDateFilterModal);
  document.querySelectorAll('[data-close-date-filter]').forEach((el) => el.addEventListener('click', closeDateFilterModal));

  $('btnMobileDateApply').addEventListener('click', () => {
    $('dateFrom').value = $('mDateFrom').value;
    $('dateTo').value = $('mDateTo').value;
    syncAllCustomControls(document);
    closeDateFilterModal();
    applyFilters();
  });

  $('btnMobileDateReset').addEventListener('click', () => {
    $('dateFrom').value = '';
    $('dateTo').value = '';
    $('mDateFrom').value = '';
    $('mDateTo').value = '';
    syncAllCustomControls(document);
    closeDateFilterModal();
    applyFilters();
  });

  $('btnClearMobileDate').addEventListener('click', () => {
    $('dateFrom').value = '';
    $('dateTo').value = '';
    $('mDateFrom').value = '';
    $('mDateTo').value = '';
    syncAllCustomControls(document);
    applyFilters();
  });

  // Checkbox Select All (Desktop & Mobile)
  const handleSelectAllChange = (checked) => {
    for (const candidate of state.filteredCandidates) {
      if (checked) state.selectedIds.add(candidate.id);
      else state.selectedIds.delete(candidate.id);
    }
    renderTable();
  };
  $('checkAll').addEventListener('change', (event) => handleSelectAllChange(event.target.checked));
  $('mobileCheckAll').addEventListener('change', (event) => handleSelectAllChange(event.target.checked));

  // Delegated events untuk checkbox & tombol aksi pada tabel desktop & kartu mobile
  const handleRowCheckChange = (event) => {
    const checkbox = event.target.closest('.row-check');
    if (!checkbox) return;
    if (checkbox.checked) state.selectedIds.add(checkbox.dataset.id);
    else state.selectedIds.delete(checkbox.dataset.id);
    const card = checkbox.closest('.cand-card');
    if (card) card.classList.toggle('is-selected', checkbox.checked);
    syncSelectionUI();
  };

  const handleRowActionClick = (event) => {
    const trigger = event.target.closest('[data-action]');
    if (!trigger) return;
    const { action, id } = trigger.dataset;
    if (action === 'open-docs') openDocsModal(id);
    else if (action === 'open-hrd') openHrdModal(id);
    else if (action === 'create-revision') handleCreateRevision(id);
    else if (action === 'download-zip') handleDownloadSingle(id);
  };

  $('tableBody').addEventListener('change', handleRowCheckChange);
  $('tableBody').addEventListener('click', handleRowActionClick);
  $('mobileCardList').addEventListener('change', handleRowCheckChange);
  $('mobileCardList').addEventListener('click', handleRowActionClick);
  $('mobileCardList').addEventListener(
    'toggle',
    (event) => {
      const details = event.target;
      if (!details || !details.matches || !details.matches('details.cand-expand')) return;
      const id = details.dataset.id;
      if (!id) return;
      if (details.open) state.expandedIds.add(id);
      else state.expandedIds.delete(id);
    },
    true
  );

  // Sidebar status tabs & KPI cards quick-filter
  $('statusTabs').querySelectorAll('.tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => setActiveStatus(btn.dataset.status));
  });

  document.querySelectorAll('.kpi-card[data-kpi-status]').forEach((card) => {
    card.addEventListener('click', () => setActiveStatus(card.dataset.kpiStatus));
  });

  $('searchInput').addEventListener('input', applyFilters);
  $('dateFrom').addEventListener('change', applyFilters);
  $('dateTo').addEventListener('change', applyFilters);

  // Modal close handlers (button, backdrop click, Escape key)
  document.querySelectorAll('[data-close-docs]').forEach((el) => el.addEventListener('click', closeDocsModal));
  document.querySelectorAll('[data-close-hrd]').forEach((el) => el.addEventListener('click', closeHrdModal));
  document.querySelectorAll('[data-close-rev]').forEach((el) => el.addEventListener('click', closeRevModal));

  ['docsModal', 'hrdModal', 'revModal', 'dateFilterModal', 'iosInstallModal'].forEach((id) => {
    $(id).addEventListener('click', (event) => {
      if (event.target === $(id)) $(id).hidden = true;
    });
  });

  window.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') closeAllModals();
  });

  // HRD Internal Data Save
  $('hrdForm').addEventListener('submit', async (event) => {
    event.preventDefault();
    const btn = $('btnSaveHrd');
    const msgEl = $('hrdFormMsg');
    btn.disabled = true;
    btn.textContent = 'Menyimpan...';
    msgEl.classList.add('hidden');

    try {
      const candidateId = $('hrdCandidateId').value;
      const hrd = {
        noTes: $('f_noTes').value.trim(),
        npk: $('f_npk').value.trim(),
        kodePt: $('f_kodePt').value.trim(),
        noFormPdk: $('f_noFormPdk').value.trim(),
        tglMasuk: $('f_tglMasuk').value,
        tglDpa: $('f_tglDpa').value,
        gajiDpa: $('f_gajiDpa').value.trim()
      };

      await callHrdApi('updateHrdData', { candidateId, hrd }, { onUnauthorized: logout });

      const target = state.allCandidates.find((c) => c.id === candidateId);
      if (target) {
        target.hrd = hrd;
        target.status = 'Siap Cetak';
      }

      updateStatusCounts();
      applyFilters();
      closeHrdModal();
    } catch (err) {
      msgEl.textContent = err.message;
      msgEl.className = 'text-xs text-red-700 bg-red-50 border border-red-200 rounded p-2';
    } finally {
      btn.disabled = false;
      btn.textContent = 'Simpan & Tandai Siap Cetak';
    }
  });

  $('btnCopyRev').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText($('revUrlInput').value);
    } catch {
      $('revUrlInput').select();
      document.execCommand('copy');
    }
    $('revCopyNotice').classList.remove('hidden');
  });
}

async function bootstrap() {
  initHrdPwa({
    installButton: $('btnInstallApp'),
    iosModal: $('iosInstallModal')
  });
  initWaSender();
  enhanceAllCustomControls(document);
  bindEvents();

  if (getSessionToken()) {
    try {
      await callHrdApi('verifySession');
      showAuthView(true);
      await loadCandidates();
      return;
    } catch {
      clearSessionToken();
    }
  }

  showAuthView(false);
}

bootstrap();
