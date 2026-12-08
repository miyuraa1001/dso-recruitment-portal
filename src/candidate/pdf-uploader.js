/**
 * Document Validator & Chunked Uploader (512 KB per potongan)
 * Mendukung file terpisah per jenis dokumen dalam format PDF, JPG, atau PNG (maks. 5 MB/file)
 * dengan validasi magic bytes biner (%PDF-, JPEG FF D8 FF, PNG 89 50 4E 47).
 */

import { callProxy } from '../shared/api-client.js';
import { uint8ArrayToBase64 } from '../shared/utils.js';

export const MAX_DOC_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB per berkas
const CHUNK_SIZE_BYTES = 524288; // 512 KB

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function callProxyWithRetry(action, payload, options, maxRetries = 2) {
  let lastErr;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await callProxy(action, payload, options);
    } catch (err) {
      lastErr = err;
      const msg = String(err?.message || '').toLowerCase();
      // Jangan retry jika error jelas karena akses/otorisasi/validasi permanen
      const isPermanent =
        msg.includes('ditolak') ||
        msg.includes('404') ||
        msg.includes('tidak valid') ||
        msg.includes('melebihi');
      if (isPermanent || attempt >= maxRetries) throw err;
      await sleep(1000 * (attempt + 1));
    }
  }
  throw lastErr;
}

/**
 * Validasi ekstensi, ukuran <= 5 MB, dan magic bytes file (PDF / JPG / PNG).
 * @param {File} file
 * @returns {Promise<{ valid: boolean, mimeType: string, reason?: string }>}
 */
export async function validateDocumentFile(file) {
  if (!file) return { valid: false, mimeType: '', reason: 'File tidak ditemukan.' };

  if (file.size <= 0 || file.size > MAX_DOC_SIZE_BYTES) {
    return { valid: false, mimeType: '', reason: 'Ukuran berkas melebihi batas maksimal 5 MB.' };
  }

  const nameLower = file.name.toLowerCase();
  const buf = new Uint8Array(await file.slice(0, 8).arrayBuffer());

  // PDF: %PDF-
  const isPdfMagic = buf.length >= 5 && buf[0] === 0x25 && buf[1] === 0x50 && buf[2] === 0x44 && buf[3] === 0x46 && buf[4] === 0x2d;
  // JPEG: FF D8 FF
  const isJpgMagic = buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  const isPngMagic = buf.length >= 4 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;

  if (isPdfMagic && /\.pdf$/i.test(nameLower)) {
    return { valid: true, mimeType: 'application/pdf' };
  }
  if (isJpgMagic && /\.jpe?g$/i.test(nameLower)) {
    return { valid: true, mimeType: 'image/jpeg' };
  }
  if (isPngMagic && /\.png$/i.test(nameLower)) {
    return { valid: true, mimeType: 'image/png' };
  }

  return { valid: false, mimeType: '', reason: 'Format harus PDF, JPG, atau PNG yang valid.' };
}

/**
 * Mengunggah satu berkas dokumen dalam potongan 512 KB ke backend melalui /api/proxy.
 * @param {File} file
 * @param {string} docKey
 * @param {string} mimeType
 * @param {string | null} revisionToken
 * @param {(pct: number) => void} [onProgress]
 * @returns {Promise<{ uploadId: string, fileName: string, mimeType: string, size: number }>}
 */
export async function uploadSingleDocument(file, docKey, mimeType, revisionToken, onProgress) {
  const options = {
    genericErrorMessage: 'Permintaan tidak dapat diproses. Hubungi petugas rekrutmen.'
  };

  if (typeof onProgress === 'function') onProgress(5);

  const init = await callProxyWithRetry(
    'beginUpload',
    {
      revisionToken: revisionToken || null,
      size: file.size,
      docKey,
      fileName: file.name,
      mimeType
    },
    options
  );

  for (let offset = 0; offset < file.size; offset += CHUNK_SIZE_BYTES) {
    const slice = new Uint8Array(await file.slice(offset, offset + CHUNK_SIZE_BYTES).arrayBuffer());
    await callProxyWithRetry(
      'uploadChunk',
      {
        uploadId: init.uploadId,
        offset,
        chunk: uint8ArrayToBase64(slice)
      },
      options
    );
    if (typeof onProgress === 'function') {
      const pct = Math.min(100, Math.round(((offset + slice.length) / file.size) * 95) + 5);
      onProgress(pct);
    }
    if (offset + CHUNK_SIZE_BYTES < file.size) {
      await sleep(120);
    }
  }

  return {
    uploadId: init.uploadId,
    fileName: file.name,
    mimeType,
    size: file.size
  };
}

/**
 * Mengunggah seluruh dokumen terpisah kandidat secara berurutan dengan progres gabungan.
 * @param {Map<string, { file: File, mimeType: string }>} filesMap
 * @param {string | null} revisionToken
 * @param {(info: { currentIndex: number, total: number, docKey: string, overallPct: number }) => void} [onProgress]
 * @returns {Promise<Record<string, { uploadId: string, fileName: string, mimeType: string, size: number }>>}
 */
export async function uploadAllDocuments(filesMap, revisionToken, onProgress) {
  const entries = [...filesMap.entries()];
  const total = entries.length;
  const uploaded = {};

  for (let i = 0; i < total; i++) {
    const [docKey, { file, mimeType }] = entries[i];
    const result = await uploadSingleDocument(file, docKey, mimeType, revisionToken, (filePct) => {
      if (typeof onProgress === 'function') {
        const overallPct = Math.min(99, Math.round(((i + filePct / 100) / total) * 100));
        onProgress({ currentIndex: i + 1, total, docKey, overallPct });
      }
    });
    uploaded[docKey] = result;
  }

  return uploaded;
}
