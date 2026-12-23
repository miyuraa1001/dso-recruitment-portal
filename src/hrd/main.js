/**
 * HRD Portal Main Controller (Enterprise UI/UX v2.2)
 * Mengelola autentikasi, monitoring pelamar, KPI summary, collapsible sidebar,
 * sorting, pagination, column visibility, privacy masking, side drawer (Ringkasan,
 * Verifikasi Berkas, Data HRD, Riwayat), penerbitan link revisi, dan antrean ZIP.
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
import { showConfirmDialog, showAlertDialog, showCopyDialog } from '../shared/app-dialog.js';

const $ = (id) => document.getElementById(id);

const COLVIS_STORAGE_KEY = 'epkb_hrd_hidden_cols';
const MASK_STORAGE_KEY = 'epkb_hrd_mask_sensitive';

const textCollator = new Intl.Collator('id', { numeric: true, sensitivity: 'base' });

const MONITORED_DOCS = [
  { key: 'cv',         short: 'CV',       label: 'CV (Curriculum Vitae)',                                  required: true },
  { key: 'ijazah',     short: 'Ijazah',   label: 'Ijazah + Nilai (Transkrip)',                             required: true },
  { key: 'ktp',        short: 'KTP',      label: 'Fotocopy KTP',                                           required: true },
  { key: 'akte_nikah', short: 'Nikah',    label: 'Fotocopy Akte Nikah (jika sudah menikah)',               required: false, conditionalMarried: true },
  { key: 'kk',         short: 'KK',       label: 'Fotocopy Kartu Keluarga (KK)',                           required: true },
  { key: 'npwp',       short: 'NPWP',     label: 'Fotocopy NPWP (opsional jika belum jadi)',                required: false },
  { key: 'foto_merah', short: 'Pas Foto', label: 'Pas Foto Formal (Latar Putih, Jas, Setengah Badan)',      required: true },
  { key: 'skck',       short: 'SKCK',     label: 'SKCK Aktif (opsional jika belum jadi)',                  required: false },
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
  sortKey: '',
  sortDir: 'ascending',
  page: 1,
  pageSize: 25,
  maskSensitive: sessionStorage.getItem(MASK_STORAGE_KEY) !== 'false',
  hiddenCols: new Set(),
  activeDrawerId: null,
  activeDrawerTab: 'overview',
  sessionActivities: new Map(), // candidateId -> Array<{ title, meta, tone }>
  queueCancelled: false,
  isDownloading: false
};

// =========================================================================
// UTILITIES: TOAST, PRIVACY MASKING, TIMESTAMPS
// =========================================================================

function showToast(message, type = 'info', durationMs = 3200) {
  const container = $('toastContainer');
  if (!container) return;
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.textContent = message;
  container.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transition = 'opacity 0.2s ease';
    setTimeout(() => toast.remove(), 220);
  }, durationMs);
}

function maskNik(raw) {
  const val = String(raw || '').trim();
  if (!val || val === '-') return '-';
  if (!state.maskSensitive) return val;
  if (val.length <= 8) return '••••' + val.slice(-3);
  return `${val.slice(0, 4)}••••••••${val.slice(-4)}`;
}

function maskAccount(raw) {
  const val = String(raw || '').trim();
  if (!val || val === '-') return '-';
  if (!state.maskSensitive) return val;
  if (val.length <= 4) return '••••';
  return `••••${val.slice(-4)}`;
}

function recordSessionActivity(candidateId, title, tone = 'info') {
  if (!candidateId) return;
  const nowStr = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
  const list = state.sessionActivities.get(candidateId) || [];
  list.unshift({ title, meta: `Sesi ini · ${nowStr} WIB`, tone });
  state.sessionActivities.set(candidateId, list.slice(0, 12));
}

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

// =========================================================================
// AUTHENTICATION, SIDEBAR COLLAPSE, MASKING & COLUMN VISIBILITY
// =========================================================================

function showAuthView(loggedIn) {
  $('loginView').hidden = loggedIn;
  $('dashboardView').hidden = !loggedIn;
  $('btnLogout').hidden = !loggedIn;
}

function logout() {
  clearSessionToken();
  closeCandidateDrawer();
  state.allCandidates = [];
  state.filteredCandidates = [];
  state.selectedIds.clear();
  state.expandedIds.clear();
  showAuthView(false);
}

function syncMaskUI() {
  const masked = state.maskSensitive;
  const desktopBtn = $('btnToggleMask');
  const mobileBtn = $('btnToggleMaskMobile');
  const drawerBtn = $('drawerBtnMask');

  desktopBtn.setAttribute('aria-pressed', String(masked));
  desktopBtn.classList.toggle('is-active-toggle', masked);
  $('maskToggleLabel').textContent = masked ? 'Privasi Aktif' : 'Data Terbuka';

  mobileBtn.setAttribute('aria-pressed', String(masked));
  mobileBtn.classList.toggle('is-active-toggle', masked);
  $('maskToggleLabelMobile').textContent = masked ? 'NIK Disamarkan' : 'NIK Terbuka';

  drawerBtn.setAttribute('aria-pressed', String(masked));
  drawerBtn.textContent = masked ? 'Tampilkan Data Sensitif' : 'Samarkan Data Sensitif';
}

function toggleSensitiveMask() {
  state.maskSensitive = !state.maskSensitive;
  try {
    sessionStorage.setItem(MASK_STORAGE_KEY, String(state.maskSensitive));
  } catch {
    // Abaikan
  }
  syncMaskUI();
  renderTable();
  if (state.activeDrawerId) {
    renderDrawerOverview(state.activeDrawerId);
  }
  showToast(
    state.maskSensitive ? 'Data sensitif (NIK & Rekening) disamarkan.' : 'Data sensitif ditampilkan penuh.',
    'info',
    2200
  );
}

function loadColumnVisibility() {
  try {
    const saved = JSON.parse(localStorage.getItem(COLVIS_STORAGE_KEY) || '[]');
    if (Array.isArray(saved)) {
      state.hiddenCols = new Set(saved);
    }
  } catch {
    state.hiddenCols = new Set();
  }
  applyColumnVisibility();
}

function applyColumnVisibility() {
  const table = $('candidateTable');
  const allKeys = ['nik', 'posisi', 'kontak', 'dokumen', 'status'];
  for (const key of allKeys) {
    const hidden = state.hiddenCols.has(key);
    table.classList.toggle(`hide-col-${key}`, hidden);
    const cb = document.querySelector(`[data-col-toggle="${key}"]`);
    if (cb) cb.checked = !hidden;
  }
}

// =========================================================================
// SKELETON, LOADING, ERROR & DATA FETCHING
// =========================================================================

function renderSkeleton() {
  const rows = Array.from({ length: 6 })
    .map(
      () => `
      <tr>
        <td class="sticky-col-check text-center"><span class="skeleton-bar" style="width:16px;height:16px;margin:auto"></span></td>
        <td class="sticky-col-cand">
          <div class="flex items-center gap-2.5">
            <span class="skeleton-bar" style="width:32px;height:32px;border-radius:8px;flex-shrink:0"></span>
            <div class="flex-1 space-y-1.5">
              <span class="skeleton-bar" style="width:72%"></span>
              <span class="skeleton-bar" style="width:45%;height:9px"></span>
            </div>
          </div>
        </td>
        <td data-col-key="nik"><span class="skeleton-bar" style="width:110px"></span></td>
        <td data-col-key="posisi"><span class="skeleton-bar" style="width:70px"></span></td>
        <td data-col-key="kontak"><span class="skeleton-bar" style="width:115px"></span></td>
        <td data-col-key="dokumen"><span class="skeleton-bar" style="width:130px"></span></td>
        <td data-col-key="status"><span class="skeleton-bar" style="width:82px;height:20px;border-radius:99px"></span></td>
        <td class="sticky-col-actions text-right"><span class="skeleton-bar" style="width:185px;height:26px;margin-left:auto"></span></td>
      </tr>`
    )
    .join('');

  $('tableBody').innerHTML = rows;

  $('mobileCardList').innerHTML = Array.from({ length: 4 })
    .map(
      () => `
      <div class="cand-card">
        <div class="flex items-center gap-2.5 mb-3">
          <span class="skeleton-bar" style="width:32px;height:32px;border-radius:8px;flex-shrink:0"></span>
          <div class="flex-1 space-y-1.5">
            <span class="skeleton-bar" style="width:65%"></span>
            <span class="skeleton-bar" style="width:42%;height:9px"></span>
          </div>
        </div>
        <span class="skeleton-bar" style="width:100%;height:34px;border-radius:8px"></span>
      </div>`
    )
    .join('');
}

async function loadCandidates(showSuccessToast = false) {
  renderSkeleton();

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
    $('lastSynced').textContent = `Diperbarui ${nowTime} WIB`;
    $('lastSyncedMobile').textContent = `Sync ${nowTime}`;
    updateStatusCounts();
    applyFilters();
    if (state.activeDrawerId && validIds.has(state.activeDrawerId)) {
      refreshActiveDrawer();
    }
    if (showSuccessToast) {
      showToast(`Data diperbarui (${state.allCandidates.length} kandidat).`, 'success', 2400);
    }
  } catch (err) {
    const safeMsg = escapeHtml(err.message);
    $('tableBody').innerHTML = `
      <tr>
        <td colspan="8" class="p-8 text-center">
          <div class="state-box state-box-error">
            <div class="text-sm font-bold">Gagal memuat data kandidat</div>
            <div class="text-xs text-slate-600 max-w-md">${safeMsg}</div>
            <button type="button" class="btn btn-secondary btn-xs mt-2" data-action="retry-load">Coba Lagi</button>
          </div>
        </td>
      </tr>`;
    $('mobileCardList').innerHTML = `
      <div class="mobile-empty-card">
        <div class="text-xs font-bold text-red-700 mb-1">Gagal memuat data kandidat</div>
        <div class="text-[11px] text-slate-600 mb-2.5">${safeMsg}</div>
        <button type="button" class="btn btn-secondary btn-xs" data-action="retry-load">Coba Lagi</button>
      </div>`;
    showToast(`Gagal memuat data: ${err.message}`, 'error', 4200);
  }
}

// =========================================================================
// KPI COUNTERS, FILTERING, SORTING & PAGINATION
// =========================================================================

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

  $('kpiTotal').textContent = counts.ALL;
  $('kpiBaru').textContent = counts['Baru Masuk'];
  $('kpiRevisi').textContent = counts['Perlu Revisi'];
  $('kpiSelesai').textContent = counts['Siap Cetak'] + counts['Sudah Diunduh'];
}

function setActiveStatus(status) {
  state.activeStatus = status;
  state.page = 1;
  document.querySelectorAll('.kpi-card[data-kpi-status]').forEach((card) => {
    const active = card.dataset.kpiStatus === status;
    card.classList.toggle('is-active', active);
    card.setAttribute('aria-pressed', String(active));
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

function getCandidateDocStats(candidate) {
  const files = candidate.files || {};
  const visibleDocs = MONITORED_DOCS.filter(
    (d) =>
      d.required ||
      (d.conditionalMarried && (isDocRequiredForCandidate(d, candidate) || Boolean(files[d.key]?.fileId)))
  );
  let okCount = 0;
  for (const d of visibleDocs) {
    if (files[d.key] && files[d.key].fileId) okCount += 1;
  }
  const total = visibleDocs.length;
  const pct = total > 0 ? Math.round((okCount / total) * 100) : 0;
  return {
    visibleDocs,
    okCount,
    total,
    missing: Math.max(0, total - okCount),
    pct
  };
}

function getCandidateZipReadiness(candidate) {
  const docStats = getCandidateDocStats(candidate);
  const missingFields = Array.isArray(candidate?.missingFields) ? candidate.missingFields : [];
  const reasons = [];
  if (docStats.missing > 0) reasons.push(`${docStats.missing} berkas wajib belum lengkap`);
  if (missingFields.length > 0) reasons.push(`field wajib kosong: ${missingFields.slice(0, 4).join(', ')}${missingFields.length > 4 ? ` (+${missingFields.length - 4})` : ''}`);
  return {
    ready: docStats.missing === 0 && missingFields.length === 0,
    missingDocs: docStats.missing,
    missingFields,
    reason: reasons.length ? `Belum siap unduh ZIP (${reasons.join('; ')}). Terbitkan link Revisi agar kandidat melengkapi.` : 'Unduh paket lengkap .ZIP kandidat'
  };
}

function sortCandidateList(list) {
  if (!state.sortKey) return list;
  const factor = state.sortDir === 'ascending' ? 1 : -1;
  return [...list].sort((a, b) => {
    if (state.sortKey === 'dokumen') {
      const sa = getCandidateDocStats(a);
      const sb = getCandidateDocStats(b);
      return factor * (sa.pct - sb.pct || sa.okCount - sb.okCount);
    }
    const va = String(a[state.sortKey] || '');
    const vb = String(b[state.sortKey] || '');
    return factor * textCollator.compare(va, vb);
  });
}

function handleSortBy(key) {
  if (state.sortKey === key) {
    state.sortDir = state.sortDir === 'ascending' ? 'descending' : 'ascending';
  } else {
    state.sortKey = key;
    state.sortDir = 'ascending';
  }
  state.page = 1;

  document.querySelectorAll('#candidateTable thead th[data-sort-col]').forEach((th) => {
    if (th.dataset.sortCol === state.sortKey) {
      th.setAttribute('aria-sort', state.sortDir);
    } else {
      th.removeAttribute('aria-sort');
    }
  });

  applyFilters();
  const labelMap = { nama: 'Kandidat', posisi: 'Posisi', dokumen: 'Kelengkapan Dokumen', status: 'Status' };
  $('tableSortStatus').textContent = `Tabel diurutkan berdasarkan ${labelMap[key] || key}, ${state.sortDir === 'ascending' ? 'menaik' : 'menurun'}.`;
}

function applyFilters() {
  const query = $('searchInput').value.trim().toLowerCase();
  const fromVal = $('dateFrom').value;
  const toVal = $('dateTo').value;
  const fromMs = fromVal ? new Date(`${fromVal}T00:00:00`).getTime() : null;
  const toMs = toVal ? new Date(`${toVal}T23:59:59.999`).getTime() : null;

  const filtered = state.allCandidates.filter((candidate) => {
    const status = candidate.status || 'Baru Masuk';
    if (state.activeStatus === 'SELESAI') {
      if (status !== 'Siap Cetak' && status !== 'Sudah Diunduh') return false;
    } else if (state.activeStatus !== 'ALL' && status !== state.activeStatus) {
      return false;
    }

    if (query) {
      const searchable = `${candidate.nama || ''} ${candidate.nik || ''} ${candidate.posisi || ''} ${candidate.hp || ''}`.toLowerCase();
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

  state.filteredCandidates = sortCandidateList(filtered);

  const totalPages = Math.max(1, Math.ceil(state.filteredCandidates.length / state.pageSize));
  if (state.page > totalPages) state.page = totalPages;

  updateMobileDateUI();
  renderTable();
}

// =========================================================================
// TABLE & MOBILE CARD RENDERING
// =========================================================================

function getPagedCandidates() {
  const start = (state.page - 1) * state.pageSize;
  return state.filteredCandidates.slice(start, start + state.pageSize);
}

function syncSelectionUI() {
  const visibleIds = state.filteredCandidates.map((c) => c.id);
  const pagedIds = getPagedCandidates().map((c) => c.id);
  const checkedPaged = pagedIds.filter((id) => state.selectedIds.has(id)).length;
  const checkedAll = visibleIds.filter((id) => state.selectedIds.has(id)).length;

  $('checkAll').checked = pagedIds.length > 0 && checkedPaged === pagedIds.length;
  $('mobileCheckAll').checked = visibleIds.length > 0 && checkedAll === visibleIds.length;
  $('mobileResultCount').textContent = `${visibleIds.length} kandidat`;
  $('selectedCount').textContent = state.selectedIds.size;
  $('selectedCountMobile').textContent = state.selectedIds.size;

  const bulkDisabled = state.selectedIds.size === 0 || state.isDownloading;
  $('btnBulkZip').disabled = bulkDisabled;
  $('btnBulkZipMobile').disabled = bulkDisabled;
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

  return `<div class="doc-pill-group" data-action="open-docs" data-id="${escapeHtml(candidate.id)}" title="Klik untuk membuka verifikasi berkas">${pills}</div>`;
}

function renderDesktopDocProgress(candidate) {
  const stats = getCandidateDocStats(candidate);
  const isOk = stats.missing === 0;
  const stateCls = isOk ? 'is-ok' : 'is-miss';
  const summaryText = isOk
    ? `✓ ${stats.okCount}/${stats.total} Lengkap`
    : `${stats.okCount}/${stats.total} · Kurang ${stats.missing}`;

  return `
    <div class="doc-progress-cell">
      <details class="doc-inline-expand">
        <summary>
          <div class="doc-prog-head">
            <span class="doc-prog-label ${stateCls}">${summaryText}</span>
            <span class="doc-prog-toggle">
              <span>Cek</span>
              <svg class="doc-prog-caret" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>
            </span>
          </div>
          <div class="doc-prog-track" role="progressbar" aria-valuenow="${stats.pct}" aria-valuemin="0" aria-valuemax="100">
            <div class="doc-prog-fill ${stateCls}" style="width:${stats.pct}%"></div>
          </div>
        </summary>
        <div class="doc-inline-pills">
          ${renderDocPills(candidate)}
        </div>
      </details>
    </div>
  `;
}

function renderPaginationFooter() {
  const total = state.filteredCandidates.length;
  const totalPages = Math.max(1, Math.ceil(total / state.pageSize));
  const startIdx = total === 0 ? 0 : (state.page - 1) * state.pageSize + 1;
  const endIdx = Math.min(total, state.page * state.pageSize);

  $('tableRangeInfo').textContent =
    total === 0 ? '0 kandidat ditemukan' : `Menampilkan ${startIdx}–${endIdx} dari ${total} kandidat`;
  $('pageIndicator').textContent = `Hal ${state.page} / ${totalPages}`;
  $('btnPrevPage').disabled = state.page <= 1;
  $('btnNextPage').disabled = state.page >= totalPages;
}

function renderMobileCards() {
  const container = $('mobileCardList');

  if (!state.filteredCandidates.length) {
    container.innerHTML = `
      <div class="mobile-empty-card">
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" class="text-slate-300 mx-auto mb-1.5" aria-hidden="true"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>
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
      const readiness = getCandidateZipReadiness(candidate);
      const zipDisabledAttr = state.isDownloading || !readiness.ready ? 'disabled' : '';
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
                <button type="button" class="cand-name text-left bg-transparent border-0 p-0 cursor-pointer" data-action="open-overview" data-id="${id}">
                  ${escapeHtml(candidate.nama || '-')}
                </button>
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
                <span>Detail</span>
                <svg class="cand-chevron" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>
              </span>
            </summary>
            <div class="cand-detail-body">
              <div class="cand-meta-grid">
                <div class="cand-meta-item">
                  <span class="cand-meta-label">NIK</span>
                  <span class="cand-meta-val font-mono">${escapeHtml(maskNik(candidate.nik))}</span>
                </div>
                <div class="cand-meta-item">
                  <span class="cand-meta-label">No. HP / WA</span>
                  <span class="cand-meta-val">${escapeHtml(candidate.hp || '-')}</span>
                </div>
                <div class="cand-meta-item">
                  <span class="cand-meta-label">Bank Saqu</span>
                  <span class="cand-meta-val font-mono">${escapeHtml(maskAccount(candidate.rekening))}</span>
                </div>
                ${
                  hrdSummary
                    ? `<div class="cand-meta-item"><span class="cand-meta-label">Data HRD</span><span class="cand-meta-val">${escapeHtml(hrdSummary)}</span></div>`
                    : ''
                }
              </div>
              <div class="cand-docs-block">
                <div class="cand-meta-label mb-1">Kelengkapan Dokumen (ketuk untuk verifikasi)</div>
                ${renderDocPills(candidate)}
              </div>
            </div>
          </details>

          <div class="cand-actions">
            <button type="button" class="btn btn-secondary cand-act-btn" data-action="open-docs" data-id="${id}">Berkas</button>
            <button type="button" class="btn btn-secondary cand-act-btn" data-action="open-hrd" data-id="${id}">HRD</button>
            <button type="button" class="btn btn-icon-amber cand-act-btn" data-action="create-revision" data-id="${id}">Revisi</button>
            <button type="button" class="btn btn-primary cand-act-btn" data-action="download-zip" data-id="${id}" ${zipDisabledAttr} title="${escapeHtml(readiness.reason)}">⬇ ZIP</button>
          </div>
        </article>
      `;
    })
    .join('');
}

function renderTable() {
  const tbody = $('tableBody');
  const paged = getPagedCandidates();

  if (!paged.length) {
    tbody.innerHTML = `
      <tr>
        <td colspan="8" class="py-10 px-6 text-center">
          <div class="state-box">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" class="text-slate-300" aria-hidden="true"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>
            <span class="text-sm font-bold text-slate-600">Belum ada kandidat yang cocok</span>
            <span class="text-xs text-slate-400">Ubah filter pencarian/status atau klik <strong>Refresh</strong> untuk memuat data terbaru.</span>
          </div>
        </td>
      </tr>
    `;
    renderPaginationFooter();
    renderMobileCards();
    syncSelectionUI();
    return;
  }

  tbody.innerHTML = paged
    .map((candidate) => {
      const id = escapeHtml(candidate.id);
      const isSelected = state.selectedIds.has(candidate.id);
      const checked = isSelected ? 'checked' : '';
      const readiness = getCandidateZipReadiness(candidate);
      const zipDisabledAttr = state.isDownloading || !readiness.ready ? 'disabled' : '';
      const initials = escapeHtml(getInitials(candidate.nama));
      const formattedTime = escapeHtml(formatCandidateTimestamp(candidate));

      return `
        <tr class="${isSelected ? 'is-row-selected' : ''}">
          <td class="sticky-col-check text-center">
            <input type="checkbox" class="row-check" data-id="${id}" ${checked} aria-label="Pilih ${escapeHtml(candidate.nama || 'kandidat')}">
          </td>
          <td class="sticky-col-cand">
            <button type="button" class="cand-name-btn" data-action="open-overview" data-id="${id}" title="Buka panel detail kandidat">
              <div class="avatar-circle">${initials}</div>
              <div class="min-w-0">
                <div class="cand-name-text">${escapeHtml(candidate.nama || '-')}</div>
                <div class="text-[11px] text-slate-400 whitespace-nowrap">${formattedTime}</div>
              </div>
            </button>
          </td>
          <td data-col-key="nik">
            <span class="font-mono text-[11px] text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded whitespace-nowrap">
              ${escapeHtml(maskNik(candidate.nik))}
            </span>
          </td>
          <td data-col-key="posisi"><span class="pos-chip">${escapeHtml(candidate.posisi || '-')}</span></td>
          <td data-col-key="kontak">
            <div class="font-medium text-slate-700 whitespace-nowrap">${escapeHtml(candidate.hp || '-')}</div>
            <div class="text-[11px] text-slate-400 font-mono whitespace-nowrap">Saqu: ${escapeHtml(maskAccount(candidate.rekening))}</div>
          </td>
          <td data-col-key="dokumen">${renderDesktopDocProgress(candidate)}</td>
          <td data-col-key="status">${renderStatusBadge(candidate.status)}</td>
          <td class="sticky-col-actions text-right whitespace-nowrap">
            <div class="inline-flex items-center gap-1">
              <button type="button" class="btn btn-secondary btn-xs" data-action="open-docs" data-id="${id}" title="Verifikasi kelengkapan berkas">Berkas</button>
              <button type="button" class="btn btn-secondary btn-xs" data-action="open-hrd" data-id="${id}" title="Lengkapi data internal HRD">HRD</button>
              <button type="button" class="btn btn-icon-amber btn-xs" data-action="create-revision" data-id="${id}" title="Terbitkan link revisi 24 jam">Revisi</button>
              <button type="button" class="btn btn-primary btn-xs" data-action="download-zip" data-id="${id}" ${zipDisabledAttr} title="${escapeHtml(readiness.reason)}">⬇ .ZIP</button>
            </div>
          </td>
        </tr>
      `;
    })
    .join('');

  renderPaginationFooter();
  renderMobileCards();
  syncSelectionUI();
}

// =========================================================================
// CANDIDATE SIDE DRAWER (OVERVIEW, VERIFIKASI BERKAS, DATA HRD, RIWAYAT)
// =========================================================================

function setDrawerTab(tabName) {
  state.activeDrawerTab = tabName;
  document.querySelectorAll('.drawer-tab[data-drawer-tab]').forEach((tab) => {
    const active = tab.dataset.drawerTab === tabName;
    tab.classList.toggle('active', active);
    tab.setAttribute('aria-selected', String(active));
  });
  ['overview', 'docs', 'hrd', 'activity'].forEach((pane) => {
    const el = $(`drawerPane-${pane}`);
    if (el) el.hidden = pane !== tabName;
  });
}

function renderDrawerOverview(candidateId) {
  const candidate = state.allCandidates.find((c) => c.id === candidateId);
  if (!candidate) return;

  const stats = getCandidateDocStats(candidate);
  const readiness = getCandidateZipReadiness(candidate);
  const waPhone = formatWhatsAppPhone(candidate.hp);
  const hrd = candidate.hrd || {};
  const isOk = stats.missing === 0;
  const missingFieldsBanner =
    readiness.missingFields.length > 0
      ? `
      <div class="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-lg p-3">
        <div class="font-bold mb-1">Field Wajib Belum Lengkap (${readiness.missingFields.length})</div>
        <div class="text-[11px] leading-relaxed">${escapeHtml(readiness.missingFields.join(', '))}</div>
        <div class="text-[11px] text-amber-700 mt-1">Tombol Unduh .ZIP dinonaktifkan hingga seluruh data &amp; berkas wajib lengkap (gunakan tombol <strong>Revisi</strong>).</div>
      </div>`
      : '';

  $('drawerOverviewContent').innerHTML = `
    ${missingFieldsBanner}
    <div class="drawer-info-card">
      <div class="flex items-center justify-between gap-2 mb-2">
        <span class="text-xs font-bold text-[#10254b]">Kelengkapan Berkas Wajib</span>
        <span class="doc-pill ${isOk ? 'ok' : 'miss'}">${isOk ? `✓ ${stats.okCount}/${stats.total} Lengkap` : `✕ Kurang ${stats.missing} dari ${stats.total}`}</span>
      </div>
      <div class="doc-prog-track" role="progressbar" aria-valuenow="${stats.pct}" aria-valuemin="0" aria-valuemax="100">
        <div class="doc-prog-fill ${isOk ? 'is-ok' : 'is-miss'}" style="width:${stats.pct}%"></div>
      </div>
      <div class="mt-2.5">
        ${renderDocPills(candidate)}
      </div>
    </div>

    <div class="drawer-info-card">
      <div class="text-xs font-bold text-[#10254b] mb-2.5">Ringkasan Identitas &amp; Kontak</div>
      <div class="drawer-info-grid">
        <div>
          <div class="drawer-field-label">NIK (16 Digit)</div>
          <div class="drawer-field-val font-mono">${escapeHtml(maskNik(candidate.nik))}</div>
        </div>
        <div>
          <div class="drawer-field-label">Posisi Dilamar</div>
          <div class="drawer-field-val">${escapeHtml(candidate.posisi || '-')}</div>
        </div>
        <div>
          <div class="drawer-field-label">No. HP / WhatsApp</div>
          <div class="drawer-field-val">
            ${escapeHtml(candidate.hp || '-')}
            ${waPhone ? ` <a href="https://wa.me/${waPhone}" target="_blank" rel="noopener" class="text-[11px] font-bold text-emerald-700 hover:underline ml-1">Chat WA ↗</a>` : ''}
          </div>
        </div>
        <div>
          <div class="drawer-field-label">Rekening Bank Saqu</div>
          <div class="drawer-field-val font-mono">${escapeHtml(maskAccount(candidate.rekening))}</div>
        </div>
        <div>
          <div class="drawer-field-label">Status Pernikahan</div>
          <div class="drawer-field-val">${escapeHtml(candidate.nikah || '-')}</div>
        </div>
        <div>
          <div class="drawer-field-label">ID Registrasi</div>
          <div class="drawer-field-val font-mono text-[11px]">${escapeHtml(candidate.id || '-')}</div>
        </div>
      </div>
    </div>

    <div class="drawer-info-card">
      <div class="flex items-center justify-between mb-2">
        <span class="text-xs font-bold text-[#10254b]">Status Data Internal HRD</span>
        <button type="button" class="text-[11px] font-bold text-[#0754c7] bg-transparent border-0 cursor-pointer hover:underline" data-switch-drawer-tab="hrd">Lengkapi / Edit →</button>
      </div>
      <div class="drawer-info-grid">
        <div>
          <div class="drawer-field-label">No. Tes / NPK</div>
          <div class="drawer-field-val">${escapeHtml([hrd.noTes, hrd.npk].filter(Boolean).join(' / ') || 'Belum diisi')}</div>
        </div>
        <div>
          <div class="drawer-field-label">Kode PT / Tgl Masuk</div>
          <div class="drawer-field-val">${escapeHtml([hrd.kodePt, hrd.tglMasuk ? formatDateIdDisplay(hrd.tglMasuk) : ''].filter(Boolean).join(' · ') || 'Belum diisi')}</div>
        </div>
      </div>
    </div>
  `;
}

function renderDrawerDocs(candidateId) {
  const candidate = state.allCandidates.find((c) => c.id === candidateId);
  if (!candidate) return;

  const files = candidate.files || {};
  const stats = getCandidateDocStats(candidate);
  const isOk = stats.missing === 0;

  $('drawerDocsBadge').textContent = `${stats.okCount}/${stats.total}`;
  $('drawerDocsSummary').innerHTML = `
    <div class="drawer-info-card flex items-center justify-between gap-3">
      <div>
        <div class="text-xs font-bold text-[#10254b]">Progres Kelengkapan Dokumen Wajib</div>
        <div class="text-[11px] text-slate-500 mt-0.5">${stats.okCount} dari ${stats.total} dokumen wajib telah terunggah (${stats.pct}%).</div>
      </div>
      <span class="doc-pill ${isOk ? 'ok' : 'miss'}">${isOk ? '✓ Lengkap' : `✕ Kurang ${stats.missing}`}</span>
    </div>
  `;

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
        <div class="flex items-center gap-1.5 shrink-0">
          <span class="doc-pill ${hasFile ? 'ok' : reqForCand ? 'miss' : ''}">
            ${badgeLabel}
          </span>
          ${hasFile ? `<a href="${viewUrl}" target="_blank" rel="noopener" class="btn btn-primary btn-xs">Buka</a>` : ''}
          ${hasFile ? `<button type="button" class="btn btn-secondary btn-xs text-red-600 border-red-200 hover:bg-red-50" data-delete-doc="${escapeHtml(doc.key)}" data-id="${escapeHtml(candidate.id)}" title="Hapus berkas dari Drive & kosongkan slot">Hapus</button>` : ''}
        </div>
      </div>
    `;
  }).join('');
}

function terbilangInteger(n) {
  const satuan = ['', 'SATU', 'DUA', 'TIGA', 'EMPAT', 'LIMA', 'ENAM', 'TUJUH', 'DELAPAN', 'SEMBILAN', 'SEPULUH', 'SEBELAS'];
  if (!Number.isFinite(n) || n <= 0) return '';
  if (n < 12) return satuan[n];
  if (n < 20) return `${terbilangInteger(n - 10)} BELAS`;
  if (n < 100) return `${terbilangInteger(Math.floor(n / 10))} PULUH${n % 10 ? ` ${terbilangInteger(n % 10)}` : ''}`;
  if (n < 200) return `SERATUS${n % 100 ? ` ${terbilangInteger(n - 100)}` : ''}`;
  if (n < 1000) return `${terbilangInteger(Math.floor(n / 100))} RATUS${n % 100 ? ` ${terbilangInteger(n % 100)}` : ''}`;
  if (n < 2000) return `SERIBU${n % 1000 ? ` ${terbilangInteger(n - 1000)}` : ''}`;
  if (n < 1000000) return `${terbilangInteger(Math.floor(n / 1000))} RIBU${n % 1000 ? ` ${terbilangInteger(n % 1000)}` : ''}`;
  if (n < 1000000000) return `${terbilangInteger(Math.floor(n / 1000000))} JUTA${n % 1000000 ? ` ${terbilangInteger(n % 1000000)}` : ''}`;
  if (n < 1000000000000) return `${terbilangInteger(Math.floor(n / 1000000000))} MILIAR${n % 1000000000 ? ` ${terbilangInteger(n % 1000000000)}` : ''}`;
  return '';
}

function terbilangRupiah(rawValue) {
  const digits = String(rawValue || '').replace(/[^\d]/g, '');
  if (!digits) return '';
  const num = Number(digits);
  if (!Number.isFinite(num) || num <= 0) return '';
  return `${terbilangInteger(num)} RUPIAH`;
}

function populateDrawerHrdForm(candidateId) {
  const candidate = state.allCandidates.find((c) => c.id === candidateId);
  if (!candidate) return;

  const hrd = candidate.hrd || {};
  $('hrdCandidateId').value = candidate.id;
  $('f_namaPt').value = hrd.namaPt || '';
  $('f_statusPegawai').value = hrd.statusPegawai || '';
  $('f_unitKerja').value = hrd.unitKerja || '';
  $('f_kodeUnit').value = hrd.kodeUnit || '';
  $('f_noTes').value = hrd.noTes || '';
  $('f_npk').value = hrd.npk || '';
  $('f_kodePt').value = hrd.kodePt || '';
  $('f_noFormPdk').value = hrd.noFormPdk || '';
  $('f_tglMasuk').value = hrd.tglMasuk || '';
  $('f_tglDpa').value = hrd.tglDpa || '';
  $('f_gajiDpa').value = hrd.gajiDpa || '';
  $('f_gajiTerbilang').value = hrd.gajiTerbilang || (hrd.gajiDpa ? terbilangRupiah(hrd.gajiDpa) : '');
  syncAllCustomControls($('drawerPane-hrd'));
  $('hrdFormMsg').classList.add('hidden');
}

function renderDrawerActivity(candidateId) {
  const candidate = state.allCandidates.find((c) => c.id === candidateId);
  if (!candidate) return;

  const events = [];
  const sessionLogs = state.sessionActivities.get(candidateId) || [];
  for (const log of sessionLogs) {
    events.push(log);
  }

  const status = candidate.status || 'Baru Masuk';
  const statusTone =
    status === 'Sudah Diunduh' || status === 'Siap Cetak'
      ? 'is-ok'
      : status === 'Perlu Revisi'
        ? 'is-warn'
        : '';

  events.push({
    title: `Status Terkini: ${status}`,
    meta: candidate.updatedAt ? `Pembaruan terakhir: ${candidate.updatedAt}` : 'Tersinkronisasi dari Google Spreadsheet',
    tone: statusTone
  });

  const hrd = candidate.hrd || {};
  const filledHrdKeys = Object.values(hrd).filter((v) => String(v || '').trim() !== '').length;
  if (filledHrdKeys > 0) {
    events.push({
      title: `Data Internal HRD Terisi (${filledHrdKeys} kolom)`,
      meta: [hrd.npk ? `NPK: ${hrd.npk}` : '', hrd.kodePt ? `Cabang: ${hrd.kodePt}` : ''].filter(Boolean).join(' · ') || 'Siap dicetak pada form PDF',
      tone: 'is-ok'
    });
  }

  const stats = getCandidateDocStats(candidate);
  events.push({
    title: `Unggahan Berkas Kandidat (${stats.okCount}/${stats.total} berkas wajib)`,
    meta: stats.missing === 0 ? 'Seluruh dokumen wajib telah diterima di Google Drive' : `${stats.missing} dokumen wajib belum terunggah`,
    tone: stats.missing === 0 ? 'is-ok' : 'is-warn'
  });

  events.push({
    title: 'Formulir E-PKB Diterima',
    meta: formatCandidateTimestamp(candidate),
    tone: 'is-muted'
  });

  $('drawerActivityList').innerHTML = events
    .map(
      (ev) => `
      <div class="activity-item">
        <span class="activity-dot ${ev.tone || ''}" aria-hidden="true"></span>
        <div class="activity-title">${escapeHtml(ev.title)}</div>
        <div class="activity-meta">${escapeHtml(ev.meta)}</div>
      </div>`
    )
    .join('');
}

function openCandidateDrawer(candidateId, initialTab = 'overview') {
  const candidate = state.allCandidates.find((c) => c.id === candidateId);
  if (!candidate) return;

  state.activeDrawerId = candidateId;
  $('drawerAvatar').textContent = getInitials(candidate.nama);
  $('drawerCandName').textContent = candidate.nama || '-';
  $('drawerStatusSlot').innerHTML = renderStatusBadge(candidate.status);
  $('drawerCandSub').textContent = `${candidate.posisi || '-'} · ${formatCandidateTimestamp(candidate)}`;
  const readiness = getCandidateZipReadiness(candidate);
  $('drawerBtnZip').disabled = state.isDownloading || !readiness.ready;
  $('drawerBtnZip').title = readiness.reason;

  renderDrawerOverview(candidateId);
  renderDrawerDocs(candidateId);
  populateDrawerHrdForm(candidateId);
  renderDrawerActivity(candidateId);
  setDrawerTab(initialTab);
  syncMaskUI();

  $('candidateDrawer').hidden = false;
}

function refreshActiveDrawer() {
  if (!state.activeDrawerId) return;
  openCandidateDrawer(state.activeDrawerId, state.activeDrawerTab);
}

function closeCandidateDrawer() {
  $('candidateDrawer').hidden = true;
  state.activeDrawerId = null;
}

// =========================================================================
// MODALS: DATE FILTER, LINK REVISI
// =========================================================================

function closeRevModal() {
  $('revModal').hidden = true;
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

function closeColVisMenu() {
  $('colVisMenu').hidden = true;
  $('btnColVis').setAttribute('aria-expanded', 'false');
}

function closeAllModals() {
  closeActiveCustomOverlay();
  closeColVisMenu();
  closeCandidateDrawer();
  $('revModal').hidden = true;
  $('dateFilterModal').hidden = true;
  $('waBroadcastModal').hidden = true;
  $('iosInstallModal').hidden = true;
}

function buildRevisionWaMessage(candidate, revisionUrl) {
  const files = candidate.files || {};
  const isMarried = /menikah/i.test(String(candidate?.nikah || ''));
  const checklistForWa = [
    { key: 'cv',         label: 'CV (Curriculum Vitae)' },
    { key: 'ijazah',     label: 'Ijazah + Nilai (Transkrip)' },
    { key: 'ktp',        label: 'Fotocopy KTP' },
    ...(isMarried ? [{ key: 'akte_nikah', label: 'Fotocopy Akte Nikah' }] : []),
    { key: 'kk',         label: 'Fotocopy Kartu Keluarga (KK)' },
    { key: 'npwp',       label: 'Fotocopy NPWP' },
    { key: 'foto_merah', label: 'Pas Foto Formal (Latar Putih, Mengenakan Jas, Setengah Badan)' },
    { key: 'skck',       label: 'SKCK Aktif' },
    { key: 'bank_saqu',  label: 'SS Pembukaan Rekening Bank Saqu' }
  ];

  const missingDocs = checklistForWa.filter((d) => !(files[d.key] && files[d.key].fileId)).map((d) => d.label);
  const missingFields = Array.isArray(candidate.missingFields) ? candidate.missingFields : [];

  const lines = [
    `Halo ${candidate.nama},`,
    'Terima kasih telah mengisi formulir E-PKB PT Astra International Tbk - Daihatsu Sales Operation (DSO).',
    ''
  ];

  if (missingDocs.length > 0 || missingFields.length > 0) {
    lines.push('Berdasarkan pengecekan HRD, masih terdapat data/berkas berikut yang perlu dilengkapi:');
    if (missingDocs.length > 0) {
      lines.push('');
      lines.push('*Berkas yang belum diunggah:*');
      missingDocs.forEach((docLabel) => lines.push(`• ${docLabel}`));
    }
    if (missingFields.length > 0) {
      lines.push('');
      lines.push('*Data formulir yang belum lengkap:*');
      missingFields.forEach((fieldLabel) => lines.push(`• ${fieldLabel}`));
    }
  } else {
    lines.push('Berdasarkan pengecekan HRD, terdapat data/berkas E-PKB DSO yang perlu diperbaiki.');
  }

  lines.push('');
  lines.push('Berkas yang sudah tersimpan tidak perlu diunggah ulang — cukup lengkapi bagian yang kurang melalui tautan revisi berikut (berlaku 24 jam):');
  lines.push(revisionUrl);
  lines.push('');
  lines.push('Terima kasih.');
  lines.push('Tim HRD — Astra Daihatsu DSO');

  return lines.join('\n');
}

function syncRevWaLink(phoneRaw, messageText) {
  const waPhone = formatWhatsAppPhone(phoneRaw);
  const encoded = encodeURIComponent(messageText || '');
  $('btnWaRev').href = waPhone ? `https://wa.me/${waPhone}?text=${encoded}` : `https://wa.me/?text=${encoded}`;
}

async function handleDeleteCandidateDoc(candidateId, docKey, triggerBtn) {
  const candidate = state.allCandidates.find((c) => c.id === candidateId);
  const docMeta = MONITORED_DOCS.find((d) => d.key === docKey);
  if (!candidate) return;

  const docLabel = docMeta ? docMeta.label : docKey.toUpperCase();
  const confirmed = await showConfirmDialog({
    title: 'Hapus Dokumen Kandidat?',
    message: `Hapus berkas "${docLabel}" milik ${candidate.nama}?\nFile akan dipindahkan ke Trash Google Drive dan slot dokumen akan dikosongkan agar kandidat dapat mengunggah ulang lewat link revisi.`,
    confirmText: 'Ya, Hapus Dokumen',
    cancelText: 'Batal',
    tone: 'danger'
  });
  if (!confirmed) return;

  if (triggerBtn) {
    triggerBtn.disabled = true;
    triggerBtn.textContent = 'Menghapus...';
  }

  try {
    const res = await callHrdApi('deleteCandidateFile', { candidateId, docKey }, { onUnauthorized: logout });
    candidate.files = res.files || {};
    if (res.updatedAt) candidate.updatedAt = res.updatedAt;
    recordSessionActivity(candidateId, `Berkas "${docMeta?.short || docKey}" dihapus oleh Admin HRD`, 'is-warn');
    applyFilters();
    if (state.activeDrawerId === candidateId) refreshActiveDrawer();
    showToast(`Berkas "${docMeta?.short || docKey}" berhasil dihapus dan dikosongkan.`, 'success', 3200);
  } catch (err) {
    if (triggerBtn) {
      triggerBtn.disabled = false;
      triggerBtn.textContent = 'Hapus';
    }
    showToast(`Gagal menghapus berkas: ${err.message}`, 'error', 4500);
  }
}

async function handleCreateRevision(candidateId) {
  const candidate = state.allCandidates.find((c) => c.id === candidateId);
  if (!candidate) return;

  const ok = await showConfirmDialog({
    title: 'Terbitkan Link Revisi 24 Jam?',
    message: `Terbitkan tautan revisi untuk ${candidate.nama}?\nStatus kandidat akan berubah menjadi "Perlu Revisi" hingga kandidat mengirim pembaruan.`,
    confirmText: 'Terbitkan Link',
    cancelText: 'Batal',
    tone: 'warning'
  });
  if (!ok) return;

  try {
    const res = await callHrdApi('createRevisionLink', { candidateId }, { onUnauthorized: logout });
    const revisionUrl = `${location.origin}/?revisi=${encodeURIComponent(res.token)}`;
    candidate.status = 'Perlu Revisi';
    recordSessionActivity(candidateId, 'Link revisi 24 jam diterbitkan oleh Admin HRD', 'is-warn');
    updateStatusCounts();
    applyFilters();
    if (state.activeDrawerId === candidateId) refreshActiveDrawer();

    $('revModalSub').textContent = `${candidate.nama} — Berlaku hingga ${res.expiresAtDisplay || '24 jam ke depan'}`;
    $('revUrlInput').value = revisionUrl;
    $('revCopyNotice').classList.add('hidden');

    const waMessage = buildRevisionWaMessage(candidate, revisionUrl);
    const msgInput = $('revWaMessage');
    if (msgInput) {
      msgInput.value = waMessage;
      msgInput.dataset.phone = candidate.hp || '';
    }
    syncRevWaLink(candidate.hp, waMessage);
    $('revModal').hidden = false;
    showToast(`Link revisi untuk ${candidate.nama} berhasil diterbitkan.`, 'success');
  } catch (err) {
    showToast(`Gagal menerbitkan link revisi: ${err.message}`, 'error', 4500);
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
  const readiness = getCandidateZipReadiness(candidate);
  if (!readiness.ready) {
    showToast(readiness.reason, 'error', 4500);
    return;
  }

  state.isDownloading = true;
  renderTable();
  if (state.activeDrawerId) $('drawerBtnZip').disabled = true;
  setQueueProgress(true, `Menyiapkan paket ZIP untuk ${candidate.nama}...`, 12, false);

  try {
    const filename = await exportSingleCandidateZip(candidate, {
      onProgress: (text, pct) => setQueueProgress(true, text, pct, false),
      onUnauthorized: logout
    });

    candidate.status = 'Sudah Diunduh';
    recordSessionActivity(candidateId, `Paket ZIP (${filename}) diunduh oleh Admin HRD`, 'is-ok');
    updateStatusCounts();
    applyFilters();
    if (state.activeDrawerId === candidateId) refreshActiveDrawer();

    setQueueProgress(true, `Selesai! Paket ${filename} berhasil diunduh.`, 100, false);
    showToast(`Paket ${filename} berhasil diunduh.`, 'success', 3500);
    setTimeout(() => setQueueProgress(false), 2400);
  } catch (err) {
    showToast(`Gagal mengunduh ZIP: ${err.message}`, 'error', 5200);
    setQueueProgress(false);
    await showAlertDialog({
      title: 'Gagal Mengunduh Paket ZIP',
      message: err.message || 'Terjadi kendala saat menyiapkan berkas ZIP kandidat.',
      okText: 'Mengerti',
      tone: 'error'
    });
  } finally {
    state.isDownloading = false;
    if (state.activeDrawerId) $('drawerBtnZip').disabled = false;
    applyFilters();
  }
}

async function handleBulkDownload() {
  if (state.isDownloading || state.selectedIds.size === 0) return;
  const selectedList = state.allCandidates.filter((c) => state.selectedIds.has(c.id));
  if (!selectedList.length) return;
  const queue = selectedList.filter((c) => getCandidateZipReadiness(c).ready);
  const incomplete = selectedList.filter((c) => !getCandidateZipReadiness(c).ready);
  if (!queue.length) {
    showToast('Seluruh kandidat terpilih belum melengkapi field/berkas wajib untuk unduh ZIP.', 'error', 4500);
    return;
  }
  if (incomplete.length) {
    showToast(`${incomplete.length} kandidat belum lengkap dilewati dari antrean Bulk ZIP.`, 'info', 4000);
  }

  state.isDownloading = true;
  state.queueCancelled = false;
  renderTable();

  try {
    const { successCount, errors } = await exportBulkCandidatesZip(queue, {
      isCancelled: () => state.queueCancelled,
      onProgress: (text, pct, allowCancel) => setQueueProgress(true, text, pct, allowCancel),
      onItemDone: (candidate) => {
        candidate.status = 'Sudah Diunduh';
        recordSessionActivity(candidate.id, 'Diunduh melalui Bulk Download ZIP', 'is-ok');
      },
      onUnauthorized: logout
    });

    if (successCount > 0) {
      updateStatusCounts();
      state.selectedIds.clear();
      setQueueProgress(true, `Selesai! ${successCount} paket kandidat berhasil diunduh.`, 100, false);
      showToast(`${successCount} paket kandidat berhasil digabung ke Bulk ZIP.`, 'success', 3600);
      setTimeout(() => setQueueProgress(false), 3000);
    } else {
      setQueueProgress(false);
    }

    if (errors.length) {
      await showAlertDialog({
        title: 'Sebagian Kandidat Gagal Diproses',
        message: `Daftar kendala saat unduh Bulk ZIP:\n• ${errors.join('\n• ')}`,
        okText: 'Tutup',
        tone: 'warning'
      });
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
  $('btnRefresh').addEventListener('click', () => loadCandidates(true));
  $('btnRefreshMobile').addEventListener('click', () => loadCandidates(true));
  $('btnBulkZip').addEventListener('click', handleBulkDownload);
  $('btnBulkZipMobile').addEventListener('click', handleBulkDownload);
  $('btnCancelQueue').addEventListener('click', () => {
    state.queueCancelled = true;
  });

  // Privacy Masking toggles
  $('btnToggleMask').addEventListener('click', toggleSensitiveMask);
  $('btnToggleMaskMobile').addEventListener('click', toggleSensitiveMask);
  $('drawerBtnMask').addEventListener('click', toggleSensitiveMask);

  // Column Visibility Popover
  $('btnColVis').addEventListener('click', (event) => {
    event.stopPropagation();
    const menu = $('colVisMenu');
    const willOpen = menu.hidden;
    menu.hidden = !willOpen;
    $('btnColVis').setAttribute('aria-expanded', String(willOpen));
  });

  $('colVisMenu').addEventListener('change', (event) => {
    const cb = event.target.closest('input[data-col-toggle]');
    if (!cb) return;
    const key = cb.dataset.colToggle;
    if (cb.checked) state.hiddenCols.delete(key);
    else state.hiddenCols.add(key);
    applyColumnVisibility();
    try {
      localStorage.setItem(COLVIS_STORAGE_KEY, JSON.stringify([...state.hiddenCols]));
    } catch {
      // Abaikan
    }
  });

  document.addEventListener('click', (event) => {
    if (!$('colVisMenu').hidden && !event.target.closest('.colvis-wrap')) {
      closeColVisMenu();
    }
  });

  // Sortable Table Headers
  $('candidateTable').tHead.addEventListener('click', (event) => {
    const btn = event.target.closest('.th-sort-btn[data-sort-key]');
    if (!btn) return;
    handleSortBy(btn.dataset.sortKey);
  });

  // Pagination Controls
  $('pageSizeSelect').addEventListener('change', (event) => {
    state.pageSize = Number(event.target.value) || 25;
    state.page = 1;
    renderTable();
  });

  $('btnPrevPage').addEventListener('click', () => {
    if (state.page > 1) {
      state.page -= 1;
      renderTable();
    }
  });

  $('btnNextPage').addEventListener('click', () => {
    const totalPages = Math.max(1, Math.ceil(state.filteredCandidates.length / state.pageSize));
    if (state.page < totalPages) {
      state.page += 1;
      renderTable();
    }
  });

  // Copy public candidate form URL in 1 click
  document.querySelectorAll('[data-copy-candidate-link]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const candidateUrl = `${location.origin}/`;
      const label = btn.querySelector('[data-copy-candidate-label]') || $('copyCandidateText');
      const prevText = label ? label.textContent : '';
      try {
        await navigator.clipboard.writeText(candidateUrl);
        showToast('Tautan formulir kandidat disalin ke clipboard.', 'success', 2400);
      } catch {
        await showCopyDialog({
          title: 'Salin Tautan Formulir Kandidat',
          message: 'Salin tautan formulir E-PKB berikut untuk dibagikan kepada kandidat:',
          value: candidateUrl,
          closeText: 'Tutup'
        });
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
    state.sortKey = '';
    document.querySelectorAll('#candidateTable thead th[data-sort-col]').forEach((th) => th.removeAttribute('aria-sort'));
    syncAllCustomControls(document);
    setActiveStatus('ALL');
  });

  // Mobile Date Filter Bottom Sheet
  $('btnOpenDateFilter').addEventListener('click', openDateFilterModal);
  document.querySelectorAll('[data-close-date-filter]').forEach((el) => el.addEventListener('click', closeDateFilterModal));

  $('btnMobileDateApply').addEventListener('click', () => {
    $('dateFrom').value = $('mDateFrom').value;
    $('dateTo').value = $('mDateTo').value;
    state.page = 1;
    syncAllCustomControls(document);
    closeDateFilterModal();
    applyFilters();
  });

  const clearMobileDate = () => {
    $('dateFrom').value = '';
    $('dateTo').value = '';
    $('mDateFrom').value = '';
    $('mDateTo').value = '';
    state.page = 1;
    syncAllCustomControls(document);
    closeDateFilterModal();
    applyFilters();
  };
  $('btnMobileDateReset').addEventListener('click', clearMobileDate);
  $('btnClearMobileDate').addEventListener('click', clearMobileDate);

  // Select All (Desktop current page / Mobile full filtered list)
  $('checkAll').addEventListener('change', (event) => {
    for (const candidate of getPagedCandidates()) {
      if (event.target.checked) state.selectedIds.add(candidate.id);
      else state.selectedIds.delete(candidate.id);
    }
    renderTable();
  });

  $('mobileCheckAll').addEventListener('change', (event) => {
    for (const candidate of state.filteredCandidates) {
      if (event.target.checked) state.selectedIds.add(candidate.id);
      else state.selectedIds.delete(candidate.id);
    }
    renderTable();
  });

  // Delegated Row Checkboxes & Actions (Desktop Table + Mobile Cards)
  const handleRowCheckChange = (event) => {
    const checkbox = event.target.closest('.row-check');
    if (!checkbox) return;
    if (checkbox.checked) state.selectedIds.add(checkbox.dataset.id);
    else state.selectedIds.delete(checkbox.dataset.id);
    const tr = checkbox.closest('tr');
    if (tr) tr.classList.toggle('is-row-selected', checkbox.checked);
    const card = checkbox.closest('.cand-card');
    if (card) card.classList.toggle('is-selected', checkbox.checked);
    syncSelectionUI();
  };

  const handleRowActionClick = (event) => {
    const trigger = event.target.closest('[data-action]');
    if (!trigger) return;
    const { action, id } = trigger.dataset;
    if (action === 'retry-load') loadCandidates();
    else if (action === 'open-overview') openCandidateDrawer(id, 'overview');
    else if (action === 'open-docs') openCandidateDrawer(id, 'docs');
    else if (action === 'open-hrd') openCandidateDrawer(id, 'hrd');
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

  // Side Drawer Events (Tabs, Quick Actions, Close)
  document.querySelectorAll('.drawer-tab[data-drawer-tab]').forEach((tab) => {
    tab.addEventListener('click', () => setDrawerTab(tab.dataset.drawerTab));
  });

  $('drawerOverviewContent').addEventListener('click', (event) => {
    const switcher = event.target.closest('[data-switch-drawer-tab]');
    if (switcher) {
      setDrawerTab(switcher.dataset.switchDrawerTab);
      return;
    }
    const docsTrigger = event.target.closest('[data-action="open-docs"]');
    if (docsTrigger) {
      setDrawerTab('docs');
    }
  });

  $('docsModalList').addEventListener('click', (event) => {
    const delBtn = event.target.closest('button[data-delete-doc]');
    if (!delBtn) return;
    handleDeleteCandidateDoc(delBtn.dataset.id, delBtn.dataset.deleteDoc, delBtn);
  });

  $('drawerBtnRevision').addEventListener('click', () => {
    if (state.activeDrawerId) handleCreateRevision(state.activeDrawerId);
  });

  $('drawerBtnZip').addEventListener('click', () => {
    if (state.activeDrawerId) handleDownloadSingle(state.activeDrawerId);
  });

  document.querySelectorAll('[data-close-drawer]').forEach((el) => el.addEventListener('click', closeCandidateDrawer));
  $('candidateDrawer').addEventListener('click', (event) => {
    if (event.target === $('candidateDrawer')) closeCandidateDrawer();
  });

  // KPI Cards Status Filter
  document.querySelectorAll('.kpi-card[data-kpi-status]').forEach((card) => {
    card.addEventListener('click', () => setActiveStatus(card.dataset.kpiStatus));
  });

  $('searchInput').addEventListener('input', () => {
    state.page = 1;
    applyFilters();
  });
  $('dateFrom').addEventListener('change', () => {
    state.page = 1;
    applyFilters();
  });
  $('dateTo').addEventListener('change', () => {
    state.page = 1;
    applyFilters();
  });

  // Modal Close Handlers
  document.querySelectorAll('[data-close-rev]').forEach((el) => el.addEventListener('click', closeRevModal));

  ['revModal', 'dateFilterModal', 'iosInstallModal'].forEach((id) => {
    $(id).addEventListener('click', (event) => {
      if (event.target === $(id)) $(id).hidden = true;
    });
  });

  window.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') closeAllModals();
  });

  // Auto-generate Ejaan / Terbilang Gaji Pokok saat HRD mengetik nominal
  $('f_gajiDpa').addEventListener('input', () => {
    const val = $('f_gajiDpa').value;
    $('f_gajiTerbilang').value = terbilangRupiah(val);
  });

  // HRD Internal Data Save (Inside Side Drawer Tab)
  $('hrdForm').addEventListener('submit', async (event) => {
    event.preventDefault();
    const btn = $('btnSaveHrd');
    const msgEl = $('hrdFormMsg');
    btn.disabled = true;
    btn.textContent = 'Menyimpan...';
    msgEl.classList.add('hidden');

    try {
      const candidateId = $('hrdCandidateId').value;
      const gajiDpaVal = $('f_gajiDpa').value.trim();
      const hrd = {
        namaPt: $('f_namaPt').value.trim(),
        statusPegawai: $('f_statusPegawai').value,
        unitKerja: $('f_unitKerja').value.trim(),
        kodeUnit: $('f_kodeUnit').value.trim(),
        noTes: $('f_noTes').value.trim(),
        npk: $('f_npk').value.trim(),
        kodePt: $('f_kodePt').value.trim(),
        noFormPdk: $('f_noFormPdk').value.trim(),
        tglMasuk: $('f_tglMasuk').value,
        tglDpa: $('f_tglDpa').value,
        gajiDpa: gajiDpaVal,
        gajiTerbilang: $('f_gajiTerbilang').value.trim() || terbilangRupiah(gajiDpaVal)
      };

      await callHrdApi('updateHrdData', { candidateId, hrd }, { onUnauthorized: logout });

      const target = state.allCandidates.find((c) => c.id === candidateId);
      if (target) {
        target.hrd = hrd;
        target.status = 'Siap Cetak';
      }

      recordSessionActivity(candidateId, 'Data internal HRD disimpan (Status: Siap Cetak)', 'is-ok');
      updateStatusCounts();
      applyFilters();
      if (state.activeDrawerId === candidateId) refreshActiveDrawer();
      showToast('Data internal HRD tersimpan & ditandai Siap Cetak.', 'success', 3200);
    } catch (err) {
      msgEl.textContent = err.message;
      msgEl.className = 'text-xs text-red-700 bg-red-50 border border-red-200 rounded p-2';
      showToast(`Gagal menyimpan data HRD: ${err.message}`, 'error', 4200);
    } finally {
      btn.disabled = false;
      btn.textContent = 'Simpan & Tandai Siap Cetak';
    }
  });

  $('btnCopyRev').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText($('revUrlInput').value);
      showToast('Tautan revisi disalin ke clipboard.', 'success', 2400);
    } catch {
      $('revUrlInput').select();
      document.execCommand('copy');
    }
    $('revCopyNotice').classList.remove('hidden');
  });

  $('revWaMessage').addEventListener('input', () => {
    const el = $('revWaMessage');
    syncRevWaLink(el.dataset.phone || '', el.value);
  });

  $('btnCopyRevMsg').addEventListener('click', async () => {
    const el = $('revWaMessage');
    try {
      await navigator.clipboard.writeText(el.value);
      showToast('Pesan revisi WhatsApp disalin ke clipboard.', 'success', 2400);
    } catch {
      el.select();
      document.execCommand('copy');
      showToast('Pesan revisi WhatsApp disalin.', 'success', 2400);
    }
  });
}

async function bootstrap() {
  initHrdPwa({
    installButton: $('btnInstallApp'),
    iosModal: $('iosInstallModal')
  });
  initWaSender();
  enhanceAllCustomControls(document);
  loadColumnVisibility();
  syncMaskUI();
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
