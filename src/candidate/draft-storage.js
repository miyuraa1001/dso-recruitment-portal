/**
 * Candidate Draft Persistence (localStorage, TTL 24 Jam)
 * Tidak menyimpan file PDF maupun tanda tangan digital sesuai PRD v2.1.
 */

const DRAFT_TTL_MS = 24 * 60 * 60 * 1000;

/**
 * @param {string} storageKey
 */
export function createDraftStorage(storageKey) {
  return {
    /**
     * Simpan draft ke localStorage dengan masa berlaku 24 jam.
     * @param {Record<string, unknown>} data
     * @param {number} step
     * @returns {boolean}
     */
    save(data, step) {
      try {
        localStorage.setItem(
          storageKey,
          JSON.stringify({ data, step, expires: Date.now() + DRAFT_TTL_MS })
        );
        return true;
      } catch {
        return false;
      }
    },

    /**
     * Memuat draft jika masih berlaku (< 24 jam).
     * @returns {{ data: Record<string, unknown>, step: number } | null}
     */
    load() {
      try {
        const raw = localStorage.getItem(storageKey);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        if (parsed && parsed.expires > Date.now()) {
          return {
            data: parsed.data || {},
            step: Math.max(0, Math.min(6, Number(parsed.step) || 0))
          };
        }
        this.clear();
        return null;
      } catch {
        return null;
      }
    },

    /** Hapus draft dari localStorage. */
    clear() {
      try {
        localStorage.removeItem(storageKey);
      } catch {
        // Abaikan jika storage tidak tersedia
      }
    }
  };
}
