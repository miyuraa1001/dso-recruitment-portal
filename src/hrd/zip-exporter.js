/**
 * HRD ZIP Exporter (Single & Sequential Bulk Queue)
 * Merakit paket .ZIP di sisi browser menggunakan JSZip:
 * - Folder 00_Berkas_Kandidat/: berisi seluruh berkas terpisah kandidat (sudah auto-rename)
 * - Root ZIP: cetakan PDF resmi tiap sheet template Excel (01..08b)
 *
 * Menggunakan alur per-sheet streaming (prepareTemplateExport → exportTemplateSheet × N →
 * downloadAttachmentChunk → cleanupTemplateExport) agar tiap request ringan (< 1 MB, < 5 detik)
 * dan tidak pernah terkena batas timeout 60s maupun batas payload 4.5 MB Vercel.
 */

import { callHrdApi } from './auth.js';
import { base64ToUint8Array, triggerBlobDownload } from '../shared/utils.js';

const ATTACHMENT_CHUNK_BYTES = 1500000; // 1.5 MB biner (~2 MB Base64)
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function callHrdApiWithRetry(action, payload, hooks, maxRetries = 2) {
  let lastErr;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await callHrdApi(action, payload, hooks);
    } catch (err) {
      lastErr = err;
      const msg = String(err?.message || '').toLowerCase();
      const status = Number(err?.status || 0);
      const isPermanent =
        status === 400 ||
        status === 401 ||
        status === 403 ||
        status === 404 ||
        msg.includes('tidak dikenali') ||
        msg.includes('tidak ditemukan') ||
        msg.includes('sesi hrd berakhir') ||
        msg.includes('akses web app');
      if (isPermanent || attempt >= maxRetries) throw err;
      await sleep(1200 * (attempt + 1));
    }
  }
  throw lastErr;
}

async function downloadFileByChunks(fileId, fileSize, label, onStep, onUnauthorized) {
  const chunks = [];
  let totalBytes = 0;

  for (let offset = 0; offset < fileSize; offset += ATTACHMENT_CHUNK_BYTES) {
    const pct = Math.min(100, Math.round(((offset + ATTACHMENT_CHUNK_BYTES) / fileSize) * 100));
    onStep(`Mengunduh ${label} (${pct}%)...`);

    const chunkRes = await callHrdApiWithRetry(
      'downloadAttachmentChunk',
      { fileId, offset, length: ATTACHMENT_CHUNK_BYTES },
      { onUnauthorized }
    );

    const bytes = base64ToUint8Array(chunkRes.chunk);
    chunks.push(bytes);
    totalBytes += bytes.length;
  }

  const merged = new Uint8Array(totalBytes);
  let cursor = 0;
  for (const chunk of chunks) {
    merged.set(chunk, cursor);
    cursor += chunk.length;
  }
  return merged;
}

async function appendAttachmentFiles(res, files, onStep, onUnauthorized, pctStart = 65, pctEnd = 84) {
  if (Array.isArray(res.attachmentFiles) && res.attachmentFiles.length > 0) {
    const totalAtt = res.attachmentFiles.length;
    for (let i = 0; i < totalAtt; i++) {
      const att = res.attachmentFiles[i];
      const zipPath = `00_Berkas_Kandidat/${att.name}`;
      const stepPct = pctStart + ((i + 0.5) / totalAtt) * (pctEnd - pctStart);
      if (att.base64) {
        files.push({ name: zipPath, bytes: base64ToUint8Array(att.base64) });
      } else if (att.fileId && att.size > 0) {
        const bytes = await downloadFileByChunks(
          att.fileId,
          att.size,
          `${att.name} (${i + 1}/${totalAtt})`,
          (msg) => onStep(msg, stepPct),
          onUnauthorized
        );
        files.push({ name: zipPath, bytes });
      }
    }
  } else if (res.attachmentBase64) {
    files.push({
      name: '00_Lampiran_Berkas_Kandidat.pdf',
      bytes: base64ToUint8Array(res.attachmentBase64)
    });
  } else if (res.attachmentFileId && res.attachmentSize > 0) {
    const bytes = await downloadFileByChunks(
      res.attachmentFileId,
      res.attachmentSize,
      'lampiran kandidat',
      (msg) => onStep(msg, (pctStart + pctEnd) / 2),
      onUnauthorized
    );
    files.push({ name: '00_Lampiran_Berkas_Kandidat.pdf', bytes });
  }
}

/**
 * Mengambil seluruh file milik 1 kandidat (template PDF 01..08b + berkas terpisah di 00_Berkas_Kandidat/).
 *
 * @param {Record<string, any>} candidate
 * @param {(statusText: string, pct?: number) => void} onStep
 * @param {() => void} onUnauthorized
 * @returns {Promise<{ files: Array<{ name: string, bytes: Uint8Array }>, safeName: string }>}
 */
export async function fetchCandidateArchiveFiles(candidate, onStep, onUnauthorized) {
  const files = [];
  const fallbackNama = String(candidate.nama || 'KANDIDAT')
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .toUpperCase();
  const fallbackPosisi = String(candidate.posisi || 'POSISI')
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .toUpperCase();
  const fallbackName = `${fallbackNama}_${fallbackPosisi}`;

  onStep('Menyiapkan & mengisi template Excel...', 15);

  let prepRes = null;
  let useLegacySingleCall = false;

  try {
    prepRes = await callHrdApiWithRetry(
      'prepareTemplateExport',
      { candidateId: candidate.id },
      { onUnauthorized }
    );
  } catch (err) {
    const msg = String(err?.message || '').toLowerCase();
    // Fallback otomatis ke mode lama jika Code.gs di Google Apps Script belum di-update
    if (msg.includes('action tidak dikenali')) {
      useLegacySingleCall = true;
    } else {
      throw err;
    }
  }

  if (useLegacySingleCall) {
    onStep('Mengisi template Excel & merender PDF A4...', 35);
    const res = await callHrdApi('generateSingleZip', { candidateId: candidate.id }, { onUnauthorized });
    if (Array.isArray(res.templatePdfs)) {
      for (const item of res.templatePdfs) {
        files.push({ name: item.name, bytes: base64ToUint8Array(item.base64) });
      }
    }
    await appendAttachmentFiles(res, files, onStep, onUnauthorized, 65, 84);
    return { files, safeName: res.safeName || fallbackName };
  }

  const tempSpreadsheetId = prepRes.tempSpreadsheetId;
  const sheets = Array.isArray(prepRes.sheets) ? prepRes.sheets : [];
  let exportCompleted = false;

  try {
    // 1. Render PDF satu per satu agar selalu di bawah batas payload (4.5 MB) & timeout Vercel
    for (let i = 0; i < sheets.length; i++) {
      const sh = sheets[i];
      const pct = 20 + ((i + 0.5) / Math.max(1, sheets.length)) * 45;
      onStep(`Merender PDF ${sh.out} (${i + 1}/${sheets.length})...`, pct);

      const sheetRes = await callHrdApiWithRetry(
        'exportTemplateSheet',
        {
          tempSpreadsheetId,
          gid: sh.gid,
          sheetName: sh.sheet,
          outName: sh.out
        },
        { onUnauthorized }
      );

      files.push({
        name: sheetRes.name || sh.out,
        bytes: base64ToUint8Array(sheetRes.base64)
      });

      if (i + 1 < sheets.length) {
        await sleep(350);
      }
    }

    // 2. Unduh berkas terpisah kandidat dari Google Drive secara bertahap
    await appendAttachmentFiles(prepRes, files, onStep, onUnauthorized, 66, 84);
    exportCompleted = true;
  } finally {
    // 3. Selalu hapus spreadsheet temporary di Drive & tandai status "Sudah Diunduh" jika sukses
    if (tempSpreadsheetId) {
      try {
        await callHrdApi(
          'cleanupTemplateExport',
          {
            tempSpreadsheetId,
            candidateId: candidate.id,
            markDownloaded: exportCompleted
          },
          { onUnauthorized }
        );
      } catch {
        // Abaikan error cleanup agar tidak menimpa hasil unduhan atau error utama
      }
    }
  }

  return { files, safeName: prepRes.safeName || fallbackName };
}

/**
 * Mengekspor paket .ZIP untuk satu kandidat (PKB_[NAMA]_[POSISI].zip).
 */
export async function exportSingleCandidateZip(candidate, { onProgress, onUnauthorized }) {
  const { files, safeName } = await fetchCandidateArchiveFiles(
    candidate,
    (msg, pct = 55) => onProgress(`${candidate.nama}: ${msg}`, pct),
    onUnauthorized
  );

  onProgress(`Membungkus ${files.length} berkas ke dalam .ZIP...`, 90);
  const zip = new window.JSZip();
  for (const file of files) {
    zip.file(file.name, file.bytes);
  }

  const blob = await zip.generateAsync({ type: 'blob' });
  const filename = `PKB_${safeName}.zip`;
  triggerBlobDownload(blob, filename);
  return filename;
}

/**
 * Mengekspor banyak kandidat secara berurutan (Sequential Queue) ke dalam 1 Master .ZIP.
 */
export async function exportBulkCandidatesZip(
  queue,
  { isCancelled, onProgress, onItemDone, onUnauthorized }
) {
  const masterZip = new window.JSZip();
  const errors = [];
  let successCount = 0;

  for (let i = 0; i < queue.length; i++) {
    if (isCancelled()) break;

    const candidate = queue[i];
    const basePct = (i / queue.length) * 90;
    onProgress(`Antrean ${i + 1}/${queue.length}: Memproses ${candidate.nama}...`, basePct, true);

    try {
      const { files, safeName } = await fetchCandidateArchiveFiles(
        candidate,
        (msg, subPct = 50) => {
          const itemProgress = (Math.min(100, Math.max(0, subPct)) / 100) * (90 / queue.length);
          onProgress(
            `Antrean ${i + 1}/${queue.length} (${candidate.nama}): ${msg}`,
            basePct + itemProgress,
            true
          );
        },
        onUnauthorized
      );

      const folder = masterZip.folder(`PKB_DSO_${safeName}`);
      for (const file of files) {
        folder.file(file.name, file.bytes);
      }

      onItemDone(candidate);
      successCount += 1;
    } catch (err) {
      errors.push(`${candidate.nama}: ${err.message}`);
    }
  }

  if (successCount > 0) {
    onProgress(`Menggabungkan ${successCount} folder kandidat ke Master .ZIP...`, 95, false);
    const blob = await masterZip.generateAsync({ type: 'blob' });
    const today = new Date().toISOString().slice(0, 10);
    triggerBlobDownload(blob, `BULK_PKB_DSO_${today}.zip`);
  }

  return { successCount, errors };
}
