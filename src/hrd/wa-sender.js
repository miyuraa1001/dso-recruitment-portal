/**
 * HRD WhatsApp Batch Link Sender (wa.me)
 * Mendukung input 10+ nomor HP kandidat (tempel massal dari Excel/WA/teks atau ketik 1-per-1),
 * normalisasi otomatis ke format internasional 62, deduplikasi, template pesan yang bisa diedit,
 * dan pengiriman berurutan (1 klik per kandidat) agar tidak diblokir pop-up blocker.
 */

import { escapeHtml, formatWhatsAppPhone } from '../shared/utils.js';
import { showConfirmDialog } from '../shared/app-dialog.js';

const TEMPLATE_STORAGE_KEY = 'epkb_hrd_wa_template_v3';

export const DEFAULT_WA_TEMPLATE = `Halo {NAMA},

Selamat! Anda diundang untuk melengkapi Formulir Penerimaan Karyawan Baru (E-PKB) PT Astra International Tbk — Daihatsu Sales Operation (DSO).

1. PERSIAPAN DOKUMEN UNGGAH (SEBELUM MENGISI FORMULIR):
Harap siapkan scan berkas berikut (format PDF/JPG/PNG) untuk diunggah pada masing-masing kolom di formulir (jika ada berkas yang belum jadi, boleh menyusul melalui link revisi dari HRD):
- CV
- Ijazah + Nilai (Transkrip)
- Fotocopy KTP
- Fotocopy Akte Nikah (jika sudah menikah)
- Fotocopy Kartu Keluarga (KK)
- Fotocopy NPWP (jika sudah ada)
- Pas Foto Formal (latar belakang putih, berpakaian formal mengenakan jas, tampak setengah badan dari atas kepala hingga pinggang)
- SKCK Aktif (jika sudah ada)
- SS Pembukaan Rekening Bank Saqu (tampak No. Rekening)

Tautan Formulir Resmi E-PKB:
{LINK}

2. PENGINGAT BERKAS FISIK & BERKAS ASLI (WAJIB DIBAWA NANTI):
Harap menyiapkan dan membawa berkas fisik berikut beserta BERKAS ASLINYA saat verifikasi ke HRD:
- CV
- Ijazah + Nilai
- Fotocopy KTP
- Fotocopy Akte Nikah (jika sudah menikah)
- Fotocopy Kartu Keluarga (KK)
- Fotocopy NPWP (jika sudah ada)
- Pas Foto Formal (latar belakang putih, mengenakan jas, tampak setengah badan dari atas kepala hingga pinggang)
- SKCK Aktif (jika sudah ada)

Mohon pastikan seluruh data diisi sesuai KTP dan dokumen resmi. Terima kasih.

Salam,
Tim HRD PT Astra International Tbk — DSO`;

/**
 * Mengurai teks multi-baris / dipisah koma / tab Excel menjadi daftar kandidat valid & unik.
 * Mendukung format:
 *   - "081234567890"
 *   - "+62 812-3456-7890"
 *   - "Budi Santoso - 081234567890"
 *   - "Budi Santoso\t081234567890" (copas langsung 2 kolom dari Excel)
 *   - "081234567890, 085678901234"
 *
 * @param {string} rawText
 * @returns {{ recipients: Array<{ phone: string, displayPhone: string, name: string, sent: boolean }>, invalidCount: number, duplicateCount: number }}
 */
export function parseRecipientInput(rawText) {
  const seen = new Set();
  const recipients = [];
  let invalidCount = 0;
  let duplicateCount = 0;

  // Pecah berdasarkan baris baru, koma, atau titik koma
  const lines = String(rawText || '')
    .split(/[\r\n,;]+/)
    .map((line) => line.trim())
    .filter(Boolean);

  for (const line of lines) {
    // Cari semua pola nomor HP Indonesia pada 1 baris (mendukung tempel dipisah spasi tanpa menggabungkan 2 nomor)
    const matches = [
      ...line.matchAll(
        /(?<!\d)(?:(?:\+?62[\s.-]+|0)8\d{1,3}(?:[\s.-]+\d{2,5}){2,3}|(?:\+?62[\s.-]?|0)?8[\d.-]{7,14}\d)(?!\d)/g
      )
    ];
    if (!matches.length) {
      invalidCount += 1;
      continue;
    }

    const isMultiOnLine = matches.length > 1;
    for (const match of matches) {
      const normalized = formatWhatsAppPhone(match[0]);
      const finalPhone = normalized.startsWith('8') ? `62${normalized}` : normalized;
      if (!/^628\d{7,13}$/.test(finalPhone)) {
        invalidCount += 1;
        continue;
      }

      if (seen.has(finalPhone)) {
        duplicateCount += 1;
        continue;
      }
      seen.add(finalPhone);

      const rawName = isMultiOnLine
        ? ''
        : line
            .replace(match[0], '')
            .replace(/^\d+[.)]\s*/, '')
            .replace(/^[\s\-:|–—\t]+|[\s\-:|–—\t]+$/g, '')
            .trim();

      recipients.push({
        phone: finalPhone,
        displayPhone: `+${finalPhone}`,
        name: rawName,
        sent: false
      });
    }
  }

  return { recipients, invalidCount, duplicateCount };
}

/**
 * Menyusun pesan akhir dengan mengganti placeholder {NAMA} dan {LINK}.
 *
 * @param {string} template
 * @param {{ name?: string, link: string }} vars
 * @returns {string}
 */
export function renderWaMessage(template, { name, link }) {
  const safeName = name && name.trim() ? name.trim() : 'Bapak/Ibu';
  return String(template || DEFAULT_WA_TEMPLATE)
    .replace(/\{NAMA\}/gi, safeName)
    .replace(/\{LINK\}/gi, link);
}

/**
 * Membuat URL https://wa.me/ lengkap dengan teks ter-encode.
 *
 * @param {string} phone - Format 628xxxx
 * @param {string} message
 * @returns {string}
 */
export function buildWaUrl(phone, message) {
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}

function loadSavedTemplate() {
  try {
    return localStorage.getItem(TEMPLATE_STORAGE_KEY) || DEFAULT_WA_TEMPLATE;
  } catch {
    return DEFAULT_WA_TEMPLATE;
  }
}

function saveTemplate(text) {
  try {
    localStorage.setItem(TEMPLATE_STORAGE_KEY, text);
  } catch {
    // Abaikan jika storage terbatas
  }
}

/**
 * Menginisialisasi controller Modal Kirim Link WA Massal pada Portal HRD.
 */
export function initWaSender() {
  const $ = (id) => document.getElementById(id);
  const modal = $('waBroadcastModal');
  if (!modal) return;

  const bulkTextarea = $('waBulkInput');
  const singleNameInput = $('waSingleName');
  const singlePhoneInput = $('waSinglePhone');
  const templateInput = $('waTemplateInput');
  const previewBox = $('waMessagePreview');
  const queueBody = $('waQueueList');
  const summaryBadge = $('waQueueSummary');
  const sentProgressText = $('waSentProgress');
  const sentProgressBar = $('waSentBar');
  const btnSendNext = $('btnWaSendNext');
  const parseHint = $('waParseHint');

  /** @type {Array<{ phone: string, displayPhone: string, name: string, sent: boolean }>} */
  let queue = [];

  const candidateFormUrl = `${location.origin}/`;
  templateInput.value = loadSavedTemplate();

  function updatePreview() {
    const sampleName = queue.find((r) => r.name)?.name || 'Budi Santoso';
    previewBox.textContent = renderWaMessage(templateInput.value, {
      name: sampleName,
      link: candidateFormUrl
    });
  }

  function renderQueue() {
    const total = queue.length;
    const sentCount = queue.filter((r) => r.sent).length;
    const nextIdx = queue.findIndex((r) => !r.sent);

    summaryBadge.textContent = `${total} Kandidat`;
    sentProgressText.textContent = `${sentCount} dari ${total} terbuka di WA`;
    sentProgressBar.style.width = total ? `${Math.round((sentCount / total) * 100)}%` : '0%';

    if (total === 0) {
      btnSendNext.disabled = true;
      btnSendNext.textContent = 'Tambahkan Nomor HP Terlebih Dahulu';
      queueBody.innerHTML =
        '<div class="wa-empty">Belum ada nomor HP kandidat. Tempel daftar nomor di sebelah kiri atau ketik satu per satu.</div>';
      updatePreview();
      return;
    }

    if (nextIdx === -1) {
      btnSendNext.disabled = false;
      btnSendNext.textContent = '✓ Semua Terkirim — Reset Status';
    } else {
      const nextPerson = queue[nextIdx];
      const label = nextPerson.name || nextPerson.displayPhone;
      btnSendNext.disabled = false;
      btnSendNext.textContent = `Kirim Berikutnya (${nextIdx + 1}/${total}): ${label} →`;
    }

    queueBody.innerHTML = queue
      .map((item, idx) => {
        const msg = renderWaMessage(templateInput.value, {
          name: item.name,
          link: candidateFormUrl
        });
        const href = buildWaUrl(item.phone, msg);
        const statusCls = item.sent ? 'wa-st-sent' : 'wa-st-wait';
        const statusText = item.sent ? '✓ Terbuka' : 'Antre';

        return `
          <div class="wa-row ${item.sent ? 'is-sent' : ''}">
            <span class="wa-num">${idx + 1}</span>
            <div class="wa-info">
              <div class="wa-name">${escapeHtml(item.name || item.displayPhone)}</div>
              <div class="wa-phone">${escapeHtml(item.name ? item.displayPhone : 'Nomor WhatsApp')}</div>
            </div>
            <span class="wa-status ${statusCls}">${statusText}</span>
            <a href="${href}" target="_blank" rel="noopener" class="btn btn-wa btn-xs" data-wa-idx="${idx}">Buka WA</a>
            <button type="button" class="btn btn-ghost btn-xs" data-wa-remove="${idx}" title="Hapus dari daftar" aria-label="Hapus">✕</button>
          </div>
        `;
      })
      .join('');

    updatePreview();
  }

  function mergeRecipients(newItems) {
    const existing = new Set(queue.map((q) => q.phone));
    let added = 0;
    let skippedDup = 0;

    for (const item of newItems) {
      if (existing.has(item.phone)) {
        skippedDup += 1;
        continue;
      }
      existing.add(item.phone);
      queue.push(item);
      added += 1;
    }

    return { added, skippedDup };
  }

  // Open / Close Modal
  document.querySelectorAll('[data-open-wa-broadcast]').forEach((btn) => {
    btn.addEventListener('click', () => {
      modal.hidden = false;
      renderQueue();
    });
  });

  document.querySelectorAll('[data-close-wa]').forEach((btn) => {
    btn.addEventListener('click', () => {
      modal.hidden = true;
    });
  });

  modal.addEventListener('click', (event) => {
    if (event.target === modal) modal.hidden = true;
  });

  // 1. Tambah Massal (Paste 10+ nomor sekaligus)
  $('btnWaParseBulk').addEventListener('click', () => {
    const raw = bulkTextarea.value.trim();
    if (!raw) {
      parseHint.textContent = 'Tempel minimal 1 nomor HP terlebih dahulu.';
      parseHint.className = 'text-xs text-amber-700 mt-1.5';
      return;
    }

    const { recipients, invalidCount, duplicateCount } = parseRecipientInput(raw);
    const { added, skippedDup } = mergeRecipients(recipients);
    const totalDup = duplicateCount + skippedDup;

    const parts = [`✓ ${added} nomor ditambahkan`];
    if (totalDup) parts.push(`${totalDup} duplikat dilewati`);
    if (invalidCount) parts.push(`${invalidCount} baris tidak valid`);
    parseHint.textContent = parts.join(' · ');
    parseHint.className = added > 0 ? 'text-xs text-emerald-700 font-semibold mt-1.5' : 'text-xs text-amber-700 mt-1.5';

    if (added > 0) bulkTextarea.value = '';
    renderQueue();
  });

  // 2. Tambah 1-per-1 (Ketik manual)
  function addSingleRecipient() {
    const phoneRaw = singlePhoneInput.value.trim();
    const nameRaw = singleNameInput.value.trim();
    if (!phoneRaw) {
      singlePhoneInput.focus();
      return;
    }

    const combined = nameRaw ? `${nameRaw} - ${phoneRaw}` : phoneRaw;
    const { recipients } = parseRecipientInput(combined);
    if (!recipients.length) {
      parseHint.textContent = 'Format nomor HP tidak valid. Contoh: 081234567890';
      parseHint.className = 'text-xs text-red-700 mt-1.5';
      singlePhoneInput.focus();
      return;
    }

    const { added } = mergeRecipients(recipients);
    if (added === 0) {
      parseHint.textContent = 'Nomor tersebut sudah ada di dalam antrean.';
      parseHint.className = 'text-xs text-amber-700 mt-1.5';
    } else {
      parseHint.textContent = `✓ ${recipients[0].name || recipients[0].displayPhone} ditambahkan ke antrean.`;
      parseHint.className = 'text-xs text-emerald-700 font-semibold mt-1.5';
      singleNameInput.value = '';
      singlePhoneInput.value = '';
      singlePhoneInput.focus();
    }
    renderQueue();
  }

  $('btnWaAddSingle').addEventListener('click', addSingleRecipient);
  singlePhoneInput.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      addSingleRecipient();
    }
  });

  // 3. Edit & Reset Template Pesan
  templateInput.addEventListener('input', () => {
    saveTemplate(templateInput.value);
    renderQueue();
  });

  $('btnWaResetTemplate').addEventListener('click', () => {
    templateInput.value = DEFAULT_WA_TEMPLATE;
    saveTemplate(DEFAULT_WA_TEMPLATE);
    renderQueue();
  });

  // 4. Tombol "Kirim Berikutnya" (Sequential 1-Click Blaster anti popup blocker)
  btnSendNext.addEventListener('click', () => {
    const nextIdx = queue.findIndex((r) => !r.sent);
    if (nextIdx === -1) {
      queue.forEach((r) => {
        r.sent = false;
      });
      renderQueue();
      return;
    }

    const target = queue[nextIdx];
    const msg = renderWaMessage(templateInput.value, {
      name: target.name,
      link: candidateFormUrl
    });
    window.open(buildWaUrl(target.phone, msg), '_blank', 'noopener');
    target.sent = true;
    renderQueue();
  });

  // 5. Delegated click pada baris antrean (Buka WA / Hapus)
  queueBody.addEventListener('click', (event) => {
    const waLink = event.target.closest('a[data-wa-idx]');
    if (waLink) {
      const idx = Number(waLink.dataset.waIdx);
      if (queue[idx]) {
        queue[idx].sent = true;
        setTimeout(renderQueue, 120);
      }
      return;
    }

    const removeBtn = event.target.closest('button[data-wa-remove]');
    if (removeBtn) {
      const idx = Number(removeBtn.dataset.waRemove);
      queue.splice(idx, 1);
      renderQueue();
    }
  });

  // 6. Bersihkan seluruh daftar antrean
  $('btnWaClearQueue').addEventListener('click', async () => {
    if (!queue.length) return;
    const confirmed = await showConfirmDialog({
      title: 'Kosongkan Antrean WhatsApp?',
      message: 'Seluruh nomor kandidat yang ada di daftar antrean WhatsApp akan dihapus.',
      confirmText: 'Ya, Kosongkan',
      cancelText: 'Batal',
      tone: 'danger'
    });
    if (!confirmed) return;
    queue = [];
    parseHint.textContent = '';
    renderQueue();
  });

  renderQueue();
}
