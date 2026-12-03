/**
 * PDF Validator & Chunked Uploader (512 KB per potongan)
 * Memvalidasi header biner "%PDF-" dan batas ukuran 10 MB sebelum diunggah.
 */

import { callProxy } from '../shared/api-client.js';
import { uint8ArrayToBase64 } from '../shared/utils.js';

export const MAX_PDF_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB
const CHUNK_SIZE_BYTES = 524288; // 512 KB

/**
 * Validasi ekstensi, MIME type, ukuran <= 10 MB, dan magic bytes "%PDF-".
 * @param {File} file
 * @returns {Promise<boolean>}
 */
export async function validatePdfFile(file) {
  if (!file) return false;
  const hasPdfExt = /\.pdf$/i.test(file.name);
  const hasValidMime = !file.type || file.type === 'application/pdf';
  const withinLimit = file.size <= MAX_PDF_SIZE_BYTES;
  if (!hasPdfExt || !hasValidMime || !withinLimit) return false;

  const headerBytes = await file.slice(0, 5).arrayBuffer();
  const magic = new TextDecoder().decode(headerBytes);
  return magic === '%PDF-';
}

/**
 * Mengunggah file PDF dalam potongan 512 KB ke backend melalui /api/proxy.
 * @param {File} file
 * @param {string | null} revisionToken
 * @param {(pct: number) => void} [onProgress]
 * @returns {Promise<string>} uploadId yang siap dikirim pada submitCandidate
 */
export async function uploadPdfInChunks(file, revisionToken, onProgress) {
  const options = {
    genericErrorMessage: 'Permintaan tidak dapat diproses. Hubungi petugas rekrutmen.'
  };

  if (typeof onProgress === 'function') onProgress(5);

  const init = await callProxy(
    'beginUpload',
    { revisionToken: revisionToken || null, size: file.size },
    options
  );

  for (let offset = 0; offset < file.size; offset += CHUNK_SIZE_BYTES) {
    const slice = new Uint8Array(await file.slice(offset, offset + CHUNK_SIZE_BYTES).arrayBuffer());
    await callProxy(
      'uploadChunk',
      {
        uploadId: init.uploadId,
        offset,
        chunk: uint8ArrayToBase64(slice)
      },
      options
    );
    if (typeof onProgress === 'function') {
      const pct = Math.min(95, Math.round(((offset + slice.length) / file.size) * 90) + 5);
      onProgress(pct);
    }
  }

  return init.uploadId;
}
