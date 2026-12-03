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
  ctx.strokeStyle = '#111827';

  let isDrawing = false;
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
    isDrawing = true;
    canvas.setPointerCapture(event.pointerId);
    ctx.beginPath();
    ctx.moveTo(...getPoint(event));
  });

  canvas.addEventListener('pointermove', (event) => {
    if (!isDrawing) return;
    ctx.lineTo(...getPoint(event));
    ctx.stroke();
    hasInk = true;
  });

  const stopDrawing = () => {
    isDrawing = false;
  };

  canvas.addEventListener('pointerup', stopDrawing);
  canvas.addEventListener('pointercancel', stopDrawing);
  canvas.addEventListener('lostpointercapture', stopDrawing);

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
    },

    /** @returns {string} Data URL PNG transparan */
    toDataURL() {
      return canvas.toDataURL('image/png');
    }
  };
}
