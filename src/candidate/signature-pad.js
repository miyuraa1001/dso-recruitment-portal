/**
 * HTML5 Canvas Signature Pad (Pointer Events)
 * Mendukung mouse, trackpad, stylus, dan layar sentuh secara presisi.
 */

/**
 * @param {HTMLCanvasElement} canvas
 */
export function createSignaturePad(canvas) {
  const ctx = canvas.getContext('2d');
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#111827';

  let isDrawing = false;
  let activePointerId = null;
  let hasInk = false;

  function getPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return [
      ((event.clientX - rect.left) * canvas.width) / rect.width,
      ((event.clientY - rect.top) * canvas.height) / rect.height
    ];
  }

  canvas.addEventListener('pointerdown', (event) => {
    if (isDrawing) return;
    event.preventDefault();
    isDrawing = true;
    activePointerId = event.pointerId;
    ctx.lineWidth = event.pointerType === 'touch' || event.pointerType === 'pen' ? 5 : 4;
    try {
      canvas.setPointerCapture(event.pointerId);
    } catch {
      // Abaikan jika browser tidak mendukung pointer capture penuh
    }
    const [x, y] = getPoint(event);
    ctx.beginPath();
    ctx.moveTo(x, y);
    // Pastikan sentuhan singkat/titik tetap terekam rapi di Android & iOS
    ctx.lineTo(x + 0.1, y + 0.1);
    ctx.stroke();
    hasInk = true;
  });

  canvas.addEventListener('pointermove', (event) => {
    if (!isDrawing || (activePointerId !== null && event.pointerId !== activePointerId)) return;
    event.preventDefault();
    ctx.lineTo(...getPoint(event));
    ctx.stroke();
    hasInk = true;
  });

  const stopDrawing = (event) => {
    if (activePointerId !== null && event && event.pointerId !== activePointerId) return;
    isDrawing = false;
    activePointerId = null;
  };

  canvas.addEventListener('pointerup', stopDrawing);
  canvas.addEventListener('pointercancel', stopDrawing);
  canvas.addEventListener('lostpointercapture', () => {
    isDrawing = false;
    activePointerId = null;
  });

  return {
    /** @returns {boolean} */
    hasInk() {
      return hasInk;
    },

    /** Bersihkan seluruh coretan tanda tangan. */
    clear() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      hasInk = false;
      isDrawing = false;
      activePointerId = null;
    },

    /** @returns {string} Data URL PNG transparan */
    toDataURL() {
      return canvas.toDataURL('image/png');
    }
  };
}
