/**
 * Vercel Serverless Security Proxy — /api/proxy.js
 * E-PKB Digital Recruitment Portal v2.1 (PT Astra International Tbk — DSO)
 *
 * Fungsi:
 * 1. Menyembunyikan GAS_WEBAPP_URL & API_SECRET_KEY dari browser publik.
 * 2. Menangani autentikasi Admin HRD & penerbitan Session Token (HMAC-SHA256, 8 jam).
 * 3. Memvalidasi Session Token pada seluruh aksi sensitif Portal HRD sebelum diteruskan ke GAS.
 */

const crypto = require('crypto');

const PUBLIC_ACTIONS = new Set([
  'beginUpload',
  'uploadChunk',
  'submitCandidate',
  'getRevision'
]);

const PROTECTED_ACTIONS = new Set([
  'listCandidates',
  'createRevisionLink',
  'updateHrdData',
  'generateSingleZip',
  'prepareTemplateExport',
  'exportTemplateSheet',
  'cleanupTemplateExport',
  'downloadAttachmentChunk'
]);

const SESSION_TTL_MS = 8 * 60 * 60 * 1000; // 8 jam

function safeEqual(a, b) {
  const bufA = Buffer.from(String(a || ''), 'utf8');
  const bufB = Buffer.from(String(b || ''), 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function getSigningSecret() {
  const apiSecret = process.env.API_SECRET_KEY || '';
  const adminPin = process.env.ADMIN_PIN || '';
  return crypto.createHash('sha256').update(`epkb-dso:${apiSecret}:${adminPin}`).digest();
}

function signSessionToken() {
  const now = Date.now();
  const payload = {
    role: 'hrd',
    iat: now,
    exp: now + SESSION_TTL_MS
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', getSigningSecret()).update(payloadB64).digest('base64url');
  return { token: `${payloadB64}.${sig}`, expiresAt: payload.exp };
}

function verifySessionToken(token) {
  if (!token || typeof token !== 'string') return false;
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payloadB64, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', getSigningSecret()).update(payloadB64).digest('base64url');
  if (!safeEqual(sig, expectedSig)) return false;

  try {
    const payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
    if (payload.role !== 'hrd') return false;
    if (!payload.exp || Date.now() > payload.exp) return false;
    return true;
  } catch {
    return false;
  }
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store, max-age=0');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method Not Allowed' });
  }

  let body = {};
  if (typeof req.body === 'string') {
    try {
      body = JSON.parse(req.body || '{}');
    } catch {
      return res.status(400).json({ ok: false, error: 'Payload JSON tidak valid.' });
    }
  } else if (req.body && typeof req.body === 'object') {
    body = req.body;
  }
  const action = String(body.action || '').trim();

  if (!action) {
    return res.status(400).json({ ok: false, error: 'Parameter action wajib diisi.' });
  }

  const configuredPin = process.env.ADMIN_PIN ? String(process.env.ADMIN_PIN).trim() : '';
  const gasUrl = process.env.GAS_WEBAPP_URL ? String(process.env.GAS_WEBAPP_URL).trim() : '';
  const apiSecret = process.env.API_SECRET_KEY ? String(process.env.API_SECRET_KEY).trim() : '';

  // 1. Login Admin HRD (Terisolasi di Serverless Proxy)
  if (action === 'adminLogin') {
    if (!configuredPin || !apiSecret) {
      return res.status(500).json({ ok: false, error: 'ADMIN_PIN atau API_SECRET_KEY belum diatur di Vercel.' });
    }
    const inputPin = String(body.pin || '').trim();
    if (!safeEqual(inputPin, String(configuredPin).trim())) {
      return res.status(401).json({ ok: false, error: 'PIN Admin HRD tidak valid.' });
    }
    const session = signSessionToken();
    return res.status(200).json({ ok: true, token: session.token, expiresAt: session.expiresAt });
  }

  // 2. Cek Validitas Sesi Admin HRD
  if (action === 'verifySession') {
    const token = req.headers['x-admin-token'];
    if (!verifySessionToken(token)) {
      return res.status(401).json({ ok: false, error: 'Sesi tidak valid atau telah berakhir.' });
    }
    return res.status(200).json({ ok: true, valid: true });
  }

  // 3. Validasi Whitelist Action & Otorisasi
  const isPublic = PUBLIC_ACTIONS.has(action);
  const isProtected = PROTECTED_ACTIONS.has(action);

  if (!isPublic && !isProtected) {
    return res.status(400).json({ ok: false, error: 'Action tidak dikenali.' });
  }

  if (isProtected) {
    const token = req.headers['x-admin-token'];
    if (!verifySessionToken(token)) {
      return res.status(401).json({ ok: false, error: 'Akses ditolak. Silakan login sebagai Admin HRD.' });
    }
  }

  if (!gasUrl || !apiSecret) {
    return res.status(500).json({ ok: false, error: 'GAS_WEBAPP_URL atau API_SECRET_KEY belum diatur di Vercel.' });
  }

  // 4. Teruskan Permintaan ke Google Apps Script dengan Injeksi API_SECRET_KEY + Auto-Retry Transient
  const forwardPayload = { ...body, secret: apiSecret };
  delete forwardPayload.pin;
  const serializedBody = JSON.stringify(forwardPayload);

  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const retryDelays = [800, 1600];

  let lastStatus = 0;
  let lastRawText = '';

  for (let attempt = 0; attempt <= retryDelays.length; attempt++) {
    try {
      const gasRes = await fetch(gasUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: serializedBody,
        redirect: 'follow'
      });

      lastStatus = gasRes.status;
      lastRawText = await gasRes.text();

      try {
        const json = JSON.parse(lastRawText);
        return res.status(200).json(json);
      } catch {
        const lower = lastRawText.toLowerCase();
        const isAuthWall =
          lower.includes('accounts.google.com') ||
          lower.includes('servicelogin') ||
          lower.includes('sign in');
        const isNotFound = lastStatus === 404 || lower.includes('unable to open the file');
        const isTransient =
          !isAuthWall &&
          !isNotFound &&
          (lastStatus === 429 || lastStatus >= 500 || lower.includes('try again later'));

        if (isTransient && attempt < retryDelays.length) {
          await sleep(retryDelays[attempt]);
          continue;
        }

        if (isAuthWall) {
          return res.status(502).json({
            ok: false,
            error:
              'Akses Web App Google Apps Script ditolak (memerlukan login Google). Pastikan Deploy Web App diatur Execute as: Me dan Who has access: Anyone, lalu klik Authorize access.'
          });
        }
        if (isNotFound) {
          return res.status(502).json({
            ok: false,
            error:
              'URL GAS_WEBAPP_URL di Vercel tidak ditemukan (HTTP 404). Pastikan memakai URL Web App (/exec) dari deployment aktif terbaru.'
          });
        }
        if (lastStatus === 429 || lastStatus >= 500) {
          return res.status(502).json({
            ok: false,
            error: `Server Google Apps Script sedang sibuk sementara (HTTP ${lastStatus}). Silakan klik Simpan & Kirim sekali lagi.`
          });
        }
        return res.status(502).json({
          ok: false,
          error: `Respon Google Apps Script bukan JSON valid (HTTP ${lastStatus}). Pastikan Web App sudah di-deploy ulang (Manage deployments → New version) dengan akses Anyone.`
        });
      }
    } catch (err) {
      if (attempt < retryDelays.length) {
        await sleep(retryDelays[attempt]);
        continue;
      }
      return res.status(502).json({
        ok: false,
        error: 'Gagal menghubungi backend Google Apps Script: ' + err.message
      });
    }
  }
};
