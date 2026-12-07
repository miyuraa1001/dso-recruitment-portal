/**
 * HRD ZIP Exporter (Single & Sequential Bulk Queue)
 * Merakit paket .ZIP di sisi browser menggunakan JSZip:
 * - Folder 00_Berkas_Kandidat/: berisi 7 dokumen wajib + BPJS opsional secara terpisah
 *   (KTP, KK, NPWP, SS Bank Saqu, SKCK, Ijazah, CV, BPJS)
 * - Root ZIP: cetakan PDF resmi tiap sheet template Excel (01..08)
 */

import { callHrdApi } from './auth.js';
import { base64ToUint8Array, triggerBlobDownload } from '../shared/utils.js';

const ATTACHMENT_CHUNK_BYTES = 1500000; // 1.5 MB biner (~2 MB Base64)

async function downloadFileByChunks(fileId, fileSize, label, onStep, onUnauthorized) {
  const chunks = [];
  let totalBytes = 0;

  for (let offset = 0; offset < fileSize; offset += ATTACHMENT_CHUNK_BYTES) {
    const pct = Math.min(100, Math.round(((offset + ATTACHMENT_CHUNK_BYTES) / fileSize) * 100));
    onStep(`Mengunduh ${label} (${pct}%)...`);

    const chunkRes = await callHrdApi(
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

/**
 * Mengambil seluruh file milik 1 kandidat (template PDF 01..08 + berkas terpisah di 00_Berkas_Kandidat/).
 *
 * @param {Record<string, any>} candidate
 * @param {(statusText: string) => void} onStep
 * @param {() => void} onUnauthorized
 * @returns {Promise<{ files: Array<{ name: string, bytes: Uint8Array }>, safeName: string }>}
 */
export async function fetchCandidateArchiveFiles(candidate, onStep, onUnauthorized) {
  onStep('Mengisi template Excel & merender PDF A4...');
  const res = await callHrdApi('generateSingleZip', { candidateId: candidate.id }, { onUnauthorized });
  const files = [];

  // 1. Cetakan PDF dari Template Spreadsheet (01..08)
  if (Array.isArray(res.templatePdfs)) {
    for (const item of res.templatePdfs) {
      files.push({ name: item.name, bytes: base64ToUint8Array(item.base64) });
    }
  }

  // 2. Berkas Terpisah Kandidat (KTP, KK, NPWP, SS Bank Saqu, SKCK, Ijazah, CV, BPJS)
  if (Array.isArray(res.attachmentFiles) && res.attachmentFiles.length > 0) {
    for (let i = 0; i < res.attachmentFiles.length; i++) {
      const att = res.attachmentFiles[i];
      const zipPath = `00_Berkas_Kandidat/${att.name}`;
      if (att.base64) {
        files.push({ name: zipPath, bytes: base64ToUint8Array(att.base64) });
      } else if (att.fileId && att.size > 0) {
        const bytes = await downloadFileByChunks(
          att.fileId,
          att.size,
          `${att.name} (${i + 1}/${res.attachmentFiles.length})`,
          onStep,
          onUnauthorized
        );
        files.push({ name: zipPath, bytes });
      }
    }
  } else if (res.attachmentBase64) {
    // Fallback backward compatibility jika kandidat lama memakai 1 PDF gabungan
    files.push({
      name: '00_Lampiran_Berkas_Kandidat.pdf',
      bytes: base64ToUint8Array(res.attachmentBase64)
    });
  } else if (res.attachmentFileId && res.attachmentSize > 0) {
    const bytes = await downloadFileByChunks(
      res.attachmentFileId,
      res.attachmentSize,
      'lampiran kandidat',
      onStep,
      onUnauthorized
    );
    files.push({ name: '00_Lampiran_Berkas_Kandidat.pdf', bytes });
  }

  const fallbackNama = String(candidate.nama || 'KANDIDAT').replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_+|_+$/g, '').toUpperCase();
  const fallbackPosisi = String(candidate.posisi || 'POSISI').replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_+|_+$/g, '').toUpperCase();
  const fallbackName = `${fallbackNama}_${fallbackPosisi}`;
  return { files, safeName: res.safeName || fallbackName };
}

/**
 * Mengekspor paket .ZIP untuk satu kandidat (PKB_[NAMA]_[POSISI].zip).
 */
export async function exportSingleCandidateZip(candidate, { onProgress, onUnauthorized }) {
  const { files, safeName } = await fetchCandidateArchiveFiles(
    candidate,
    (msg) => onProgress(`${candidate.nama}: ${msg}`, 55),
    onUnauthorized
  );

  onProgress(`Membungkus ${files.length} berkas ke dalam .ZIP...`, 85);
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
        (msg) => {
          onProgress(
            `Antrean ${i + 1}/${queue.length} (${candidate.nama}): ${msg}`,
            basePct + 45 / queue.length,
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
