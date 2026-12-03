/**
 * HRD Portal Main Controller
 * Mengelola autentikasi, monitoring pelamar, filter status/tanggal,
 * penerbitan link revisi 24 jam, input kolom internal HRD, dan antrean ZIP.
 */

import { getSessionToken, setSessionToken, clearSessionToken, callHrdApi } from './auth.js';
import { exportSingleCandidateZip, exportBulkCandidatesZip } from './zip-exporter.js';
import { initHrdPwa } from './pwa.js';
import { escapeHtml, formatWhatsAppPhone } from '../shared/utils.js';

const $ = (id) => document.getElementById(id);

const state = {
  allCandidates: [],
  filteredCandidates: [],
  selectedIds: new Set(),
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
// DATA LOADING, COUNTS & FILTERING
// =========================================================================

async function loadCandidates() {
  $('tableBody').innerHTML =
    '<tr><td colspan="8" class="p-8 text-center text-slate-500">Memuat data kandidat dari Spreadsheet...</td></tr>';

  try {
    const res = await callHrdApi('listCandidates', {}, { onUnauthorized: logout });
    state.allCandidates = Array.isArray(res.data) ? res.data : [];
    updateStatusCounts();
    applyFilters();
  } catch (err) {
    $('tableBody').innerHTML = `<tr><td colspan="8" class="p-8 text-center text-red-600">${escapeHtml(err.message)}</td></tr>`;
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
}

function applyFilters() {
  const query = $('searchInput').value.trim().toLowerCase();
  const fromVal = $('dateFrom').value;
  const toVal = $('dateTo').value;
  const fromMs = fromVal ? new Date(`${fromVal}T00:00:00`).getTime() : null;
  const toMs = toVal ? new Date(`${toVal}T23:59:59`).getTime() : null;

  state.filteredCandidates = state.allCandidates.filter((candidate) => {
    const status = candidate.status || 'Baru Masuk';
    if (state.activeStatus !== 'ALL' && status !== state.activeStatus) return false;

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

  renderTable();
}

// =========================================================================
// TABLE RENDERING & SELECTION STATE
// =========================================================================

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
  $('checkAll').checked = visibleIds.length > 0 && checkedVisible === visibleIds.length;
  $('selectedCount').textContent = state.selectedIds.size;
  $('btnBulkZip').disabled = state.selectedIds.size === 0 || state.isDownloading;
}

function renderTable() {
  const tbody = $('tableBody');

  if (!state.filteredCandidates.length) {
    tbody.innerHTML =
      '<tr><td colspan="8" class="p-8 text-center text-slate-400">Tidak ada data kandidat yang sesuai filter.</td></tr>';
    syncSelectionUI();
    return;
  }

  tbody.innerHTML = state.filteredCandidates
    .map((candidate) => {
      const id = escapeHtml(candidate.id);
      const checked = state.selectedIds.has(candidate.id) ? 'checked' : '';
      const disabledAttr = state.isDownloading ? 'disabled' : '';

      return `
        <tr class="hover:bg-slate-50/80 transition">
          <td class="p-3 text-center">
            <input type="checkbox" class="row-check" data-id="${id}" ${checked}>
          </td>
          <td class="p-3 text-slate-500 whitespace-nowrap">${escapeHtml(candidate.timestamp || '-')}</td>
          <td class="p-3 font-semibold text-[#10254b]">${escapeHtml(candidate.nama || '-')}</td>
          <td class="p-3 font-mono text-[11px] text-slate-600">${escapeHtml(candidate.nik || '-')}</td>
          <td class="p-3 text-slate-700">${escapeHtml(candidate.posisi || '-')}</td>
          <td class="p-3 text-slate-600">
            <div>${escapeHtml(candidate.hp || '-')}</div>
            <div class="text-[11px] text-slate-400 font-mono">Saqu: ${escapeHtml(candidate.rekening || '-')}</div>
          </td>
          <td class="p-3">${renderStatusBadge(candidate.status)}</td>
          <td class="p-3 text-right whitespace-nowrap space-x-1">
            <button type="button" class="btn btn-secondary btn-sm" data-action="open-hrd" data-id="${id}" title="Lengkapi data internal HRD">Data HRD</button>
            <button type="button" class="btn btn-secondary btn-sm text-amber-700 border-amber-300" data-action="create-revision" data-id="${id}" title="Buat link revisi 24 jam">Link Revisi</button>
            <button type="button" class="btn btn-primary btn-sm" data-action="download-zip" data-id="${id}" ${disabledAttr}>⬇ .ZIP</button>
          </td>
        </tr>
      `;
    })
    .join('');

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
  $('hrdFormMsg').classList.add('hidden');
  $('hrdModal').hidden = false;
}

function closeHrdModal() {
  $('hrdModal').hidden = true;
}

function closeRevModal() {
  $('revModal').hidden = true;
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
    setQueueProgress(true, `Selesai! Paket ${filename} berhasil diunduh.`, 100, false);
    setTimeout(() => setQueueProgress(false), 2500);
  } catch (err) {
    alert(`Gagal mengunduh ZIP: ${err.message}`);
    setQueueProgress(false);
  } finally {
    state.isDownloading = false;
    renderTable();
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
    renderTable();
  }
}

// =========================================================================
// EVENT BINDINGS & BOOTSTRAP
// =========================================================================

function bindEvents() {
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
      showAuthView(true);
      await loadCandidates();
    } catch (err) {
      errEl.textContent = err.message;
      errEl.classList.remove('hidden');
    } finally {
      btn.disabled = false;
      btn.textContent = 'Masuk ke Portal HRD';
    }
  });

  $('btnLogout').addEventListener('click', logout);
  $('btnRefresh').addEventListener('click', loadCandidates);
  $('btnBulkZip').addEventListener('click', handleBulkDownload);
  $('btnCancelQueue').addEventListener('click', () => {
    state.queueCancelled = true;
  });

  $('checkAll').addEventListener('change', (event) => {
    for (const candidate of state.filteredCandidates) {
      if (event.target.checked) state.selectedIds.add(candidate.id);
      else state.selectedIds.delete(candidate.id);
    }
    renderTable();
  });

  // Delegated events untuk checkbox & tombol aksi pada tabel kandidat
  $('tableBody').addEventListener('change', (event) => {
    const checkbox = event.target.closest('.row-check');
    if (!checkbox) return;
    if (checkbox.checked) state.selectedIds.add(checkbox.dataset.id);
    else state.selectedIds.delete(checkbox.dataset.id);
    syncSelectionUI();
  });

  $('tableBody').addEventListener('click', (event) => {
    const button = event.target.closest('button[data-action]');
    if (!button) return;
    const { action, id } = button.dataset;
    if (action === 'open-hrd') openHrdModal(id);
    else if (action === 'create-revision') handleCreateRevision(id);
    else if (action === 'download-zip') handleDownloadSingle(id);
  });

  // Filter status tabs, pencarian & tanggal
  $('statusTabs').querySelectorAll('.tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      $('statusTabs').querySelectorAll('.tab-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      state.activeStatus = btn.dataset.status;
      applyFilters();
    });
  });

  $('searchInput').addEventListener('input', applyFilters);
  $('dateFrom').addEventListener('change', applyFilters);
  $('dateTo').addEventListener('change', applyFilters);

  // Modal HRD Internal Data
  document.querySelectorAll('[data-close-hrd]').forEach((el) => el.addEventListener('click', closeHrdModal));
  document.querySelectorAll('[data-close-rev]').forEach((el) => el.addEventListener('click', closeRevModal));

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
