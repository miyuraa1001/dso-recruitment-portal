/**
 * Shared HTTP API Client for Vercel Serverless Proxy (/api/proxy)
 * E-PKB Digital Recruitment Portal v2.1
 */

const PROXY_ENDPOINT = '/api/proxy';

export class ApiError extends Error {
  /**
   * @param {string} message
   * @param {number} status
   */
  constructor(message, status = 500) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

/**
 * Mengirim permintaan POST terstruktur ke Vercel Serverless Proxy.
 *
 * @param {string} action - Nama action API (contoh: 'beginUpload', 'listCandidates').
 * @param {Record<string, unknown>} [payload={}] - Data body tambahan.
 * @param {{ token?: string, genericErrorMessage?: string }} [options={}]
 * @returns {Promise<Record<string, any>>}
 */
export async function callProxy(action, payload = {}, options = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (options.token) {
    headers['x-admin-token'] = options.token;
  }

  const response = await fetch(PROXY_ENDPOINT, {
    method: 'POST',
    headers,
    body: JSON.stringify({ action, ...payload }),
    cache: 'no-store'
  });

  if (!response.ok) {
    let serverError = '';
    try {
      const errJson = await response.json();
      serverError = errJson?.error || '';
    } catch {
      // Abaikan jika body error bukan JSON (mis. Vercel 504 Timeout atau 413/500 Payload Limit)
    }
    let fallbackMsg = options.genericErrorMessage;
    if (!fallbackMsg) {
      if (response.status === 504) {
        fallbackMsg = 'Waktu proses server habis (HTTP 504). Silakan coba ulangi beberapa saat lagi.';
      } else if (response.status === 413) {
        fallbackMsg = 'Ukuran respon melebihi batas server (HTTP 413).';
      } else {
        fallbackMsg = `Layanan belum tersedia atau permintaan ditolak (HTTP ${response.status}).`;
      }
    }
    throw new ApiError(serverError || fallbackMsg, response.status);
  }

  const json = await response.json().catch(() => ({ ok: false }));
  if (json.ok !== true) {
    throw new ApiError(
      options.genericErrorMessage || json.error || 'Permintaan tidak dapat diproses.',
      response.status
    );
  }

  return json;
}
