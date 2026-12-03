/**
 * HRD ZIP Exporter (Single & Sequential Bulk Queue)
 * Merakit paket .ZIP di sisi browser menggunakan JSZip dan menarik lampiran
 * berukuran besar secara bertahap (1,5 MB/potongan) agar aman di bawah limit Vercel.
 */

import { callHrdApi } from './auth.js';
import { base64ToUint8Array, triggerBlobDownload } from '../shared/utils.js';

const ATTACHMENT_CHUNK_BYTES = 1500000; // 1.5 MB biner (~2 MB Base64)

/**
 * Mengambil seluruh file PDF milik 1 kandidat (template 01..08 + lampiran 00).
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

  if (Array.isArray(res.templatePdfs)) {
    for (const item of res.templatePdfs) {
      files.push({ name: item.name, bytes: base64ToUint8Array(item.base64) });
    }
  }

  if (res.attachmentBase64) {
    files.push({
      name: '00_Lampiran_Berkas_Kandidat.pdf',
      bytes: base64ToUint8Array(res.attachmentBase64)
    });
  } else if (res.attachmentFileId && res.attachmentSize > 0) {
    const chunks = [];
    let totalBytes = 0;

    for (let offset = 0; offset < res.attachmentSize; offset += ATTACHMENT_CHUNK_BYTES) {
      const pct = Math.min(100, Math.round(((offset + ATTACHMENT_CHUNK_BYTES) / res.attachmentSize) * 100));
      onStep(`Mengunduh lampiran kandidat (${pct}%)...`);

      const chunkRes = await callHrdApi(
        'downloadAttachmentChunk',
        {
          fileId: res.attachmentFileId,
          offset,
          length: ATTACHMENT_CHUNK_BYTES
        },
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

    files.push({ name: '00_Lampiran_Berkas_Kandidat.pdf', bytes: merged });
  }

  const fallbackName = String(candidate.nama || 'Kandidat').replace(/[^a-zA-Z0-9]+/g, '_');
  return { files, safeName: res.safeName || fallbackName };
}

/**
 * Mengekspor paket .ZIP untuk satu kandidat (PKB_DSO_[Nama].zip).
 *
 * @param {Record<string, any>} candidate
 * @param {{ onProgress: (text: string, pct: number) => void, onUnauthorized: () => void }} callbacks
 * @returns {Promise<string>} Nama file ZIP yang diunduh
 */
export async function exportSingleCandidateZip(candidate, { onProgress, onUnauthorized }) {
  const { files, safeName } = await fetchCandidateArchiveFiles(
    candidate,
    (msg) => onProgress(`${candidate.nama}: ${msg}`, 55),
    onUnauthorized
  );

  onProgress(`Membungkus ${files.length} dokumen PDF ke dalam .ZIP...`, 85);
  const zip = new window.JSZip();
  for (const file of files) {
    zip.file(file.name, file.bytes);
  }

  const blob = await zip.generateAsync({ type: 'blob' });
  const filename = `PKB_DSO_${safeName}.zip`;
  triggerBlobDownload(blob, filename);
  return filename;
}

/**
 * Mengekspor banyak kandidat secara berurutan (Sequential Queue) ke dalam 1 Master .ZIP.
 *
 * @param {Array<Record<string, any>>} queue
 * @param {{
 *   isCancelled: () => boolean,
 *   onProgress: (text: string, pct: number, allowCancel: boolean) => void,
 *   onItemDone: (candidate: Record<string, any>) => void,
 *   onUnauthorized: () => void
 * }} callbacks
 * @returns {Promise<{ successCount: number, errors: string[] }>}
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
