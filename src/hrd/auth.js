/**
 * HRD Authentication & Session Token Client
 * Menyimpan Session Token di sessionStorage dan menyematkan header x-admin-token.
 */

import { callProxy, ApiError } from '../shared/api-client.js';

const SESSION_TOKEN_KEY = 'epkb_hrd_session_token';

export function getSessionToken() {
  return sessionStorage.getItem(SESSION_TOKEN_KEY) || '';
}

export function setSessionToken(token) {
  if (token) {
    sessionStorage.setItem(SESSION_TOKEN_KEY, token);
  } else {
    sessionStorage.removeItem(SESSION_TOKEN_KEY);
  }
}

export function clearSessionToken() {
  sessionStorage.removeItem(SESSION_TOKEN_KEY);
}

/**
 * Memanggil endpoint HRD melalui /api/proxy dengan autentikasi Session Token.
 *
 * @param {string} action
 * @param {Record<string, unknown>} [payload={}]
 * @param {{ onUnauthorized?: () => void }} [hooks={}]
 * @returns {Promise<Record<string, any>>}
 */
export async function callHrdApi(action, payload = {}, hooks = {}) {
  try {
    return await callProxy(action, payload, { token: getSessionToken() });
  } catch (err) {
    if (err instanceof ApiError && err.status === 401 && action !== 'adminLogin') {
      clearSessionToken();
      if (typeof hooks.onUnauthorized === 'function') {
        hooks.onUnauthorized();
      }
      throw new ApiError('Sesi HRD berakhir. Silakan login kembali.', 401);
    }
    throw err;
  }
}
