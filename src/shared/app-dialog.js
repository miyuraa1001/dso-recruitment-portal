/**
 * Corporate Modal Dialog System (E-PKB DSO — Astra International & Daihatsu)
 * Menggantikan seluruh pop-up bawaan browser (window.alert, window.confirm, window.prompt)
 * menggunakan elemen native <dialog> (top-layer, Esc/back-gesture, focus management).
 */

let activeDialogPromise = Promise.resolve();
let dialogSeq = 0;

function attachLightDismissFallback(dialog) {
  if ('closedBy' in HTMLDialogElement.prototype) return;
  const outside = (e) => {
    const r = dialog.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };
  let pressedOutside = false;
  dialog.addEventListener('pointerdown', (e) => {
    pressedOutside = outside(e);
  });
  dialog.addEventListener('pointerup', (e) => {
    if (pressedOutside && outside(e)) dialog.close('');
  });
}

function getToneIcon(tone) {
  if (tone === 'danger' || tone === 'error') {
    return `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>`;
  }
  if (tone === 'warning') {
    return `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`;
  }
  return `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>`;
}

function enqueueDialog(runner) {
  const next = activeDialogPromise.then(runner, runner);
  activeDialogPromise = next.then(
    () => undefined,
    () => undefined
  );
  return next;
}

/**
 * Dialog konfirmasi pengganti window.confirm().
 * @param {{ title?: string, message: string, confirmText?: string, cancelText?: string, tone?: 'primary'|'warning'|'danger' }} opts
 * @returns {Promise<boolean>}
 */
export function showConfirmDialog({
  title = 'Konfirmasi Tindakan',
  message = '',
  confirmText = 'Ya, Lanjutkan',
  cancelText = 'Batal',
  tone = 'primary'
} = {}) {
  return enqueueDialog(
    () =>
      new Promise((resolve) => {
        const uid = ++dialogSeq;
        const titleId = `appDialogTitle_${uid}`;
        const descId = `appDialogDesc_${uid}`;

        const dialog = document.createElement('dialog');
        dialog.className = `app-dialog app-dialog--${tone}`;
        dialog.setAttribute('aria-labelledby', titleId);
        dialog.setAttribute('aria-describedby', descId);
        dialog.setAttribute('closedby', 'any');

        const isDestructive = tone === 'danger';
        const confirmBtnClass =
          tone === 'danger'
            ? 'app-dialog-btn app-dialog-btn--danger'
            : tone === 'warning'
              ? 'app-dialog-btn app-dialog-btn--warning'
              : 'app-dialog-btn app-dialog-btn--primary';

        const header = document.createElement('div');
        header.className = 'app-dialog-head';

        const iconWrap = document.createElement('div');
        iconWrap.className = `app-dialog-icon app-dialog-icon--${tone}`;
        iconWrap.innerHTML = getToneIcon(tone);

        const titleWrap = document.createElement('div');
        titleWrap.className = 'app-dialog-title-wrap';

        const h1 = document.createElement('h1');
        h1.id = titleId;
        h1.className = 'app-dialog-title';
        h1.textContent = title;

        const body = document.createElement('p');
        body.id = descId;
        body.className = 'app-dialog-body';
        body.textContent = message;

        titleWrap.append(h1, body);
        header.append(iconWrap, titleWrap);

        const form = document.createElement('form');
        form.method = 'dialog';
        form.className = 'app-dialog-actions';

        const cancelBtn = document.createElement('button');
        cancelBtn.type = 'submit';
        cancelBtn.value = 'cancel';
        cancelBtn.className = 'app-dialog-btn app-dialog-btn--secondary';
        cancelBtn.textContent = cancelText;
        if (isDestructive) cancelBtn.autofocus = true;

        const confirmBtn = document.createElement('button');
        confirmBtn.type = 'submit';
        confirmBtn.value = 'confirm';
        confirmBtn.className = confirmBtnClass;
        confirmBtn.textContent = confirmText;
        if (!isDestructive) confirmBtn.autofocus = true;

        form.append(cancelBtn, confirmBtn);
        dialog.append(header, form);
        attachLightDismissFallback(dialog);

        dialog.addEventListener(
          'close',
          () => {
            const val = dialog.returnValue;
            dialog.returnValue = '';
            dialog.remove();
            resolve(val === 'confirm');
          },
          { once: true }
        );

        document.body.appendChild(dialog);
        dialog.showModal();
      })
  );
}

/**
 * Dialog informasi / peringatan pengganti window.alert().
 * @param {{ title?: string, message: string, okText?: string, tone?: 'primary'|'warning'|'error' }} opts
 * @returns {Promise<void>}
 */
export function showAlertDialog({
  title = 'Pemberitahuan',
  message = '',
  okText = 'Mengerti',
  tone = 'error'
} = {}) {
  return enqueueDialog(
    () =>
      new Promise((resolve) => {
        const uid = ++dialogSeq;
        const titleId = `appDialogTitle_${uid}`;
        const descId = `appDialogDesc_${uid}`;

        const dialog = document.createElement('dialog');
        dialog.className = `app-dialog app-dialog--${tone}`;
        dialog.setAttribute('aria-labelledby', titleId);
        dialog.setAttribute('aria-describedby', descId);
        dialog.setAttribute('closedby', 'any');

        const header = document.createElement('div');
        header.className = 'app-dialog-head';

        const iconWrap = document.createElement('div');
        iconWrap.className = `app-dialog-icon app-dialog-icon--${tone}`;
        iconWrap.innerHTML = getToneIcon(tone);

        const titleWrap = document.createElement('div');
        titleWrap.className = 'app-dialog-title-wrap';

        const h1 = document.createElement('h1');
        h1.id = titleId;
        h1.className = 'app-dialog-title';
        h1.textContent = title;

        const body = document.createElement('p');
        body.id = descId;
        body.className = 'app-dialog-body';
        body.textContent = message;

        titleWrap.append(h1, body);
        header.append(iconWrap, titleWrap);

        const form = document.createElement('form');
        form.method = 'dialog';
        form.className = 'app-dialog-actions';

        const okBtn = document.createElement('button');
        okBtn.type = 'submit';
        okBtn.value = 'ok';
        okBtn.className = 'app-dialog-btn app-dialog-btn--primary';
        okBtn.textContent = okText;
        okBtn.autofocus = true;

        form.append(okBtn);
        dialog.append(header, form);
        attachLightDismissFallback(dialog);

        dialog.addEventListener(
          'close',
          () => {
            dialog.returnValue = '';
            dialog.remove();
            resolve();
          },
          { once: true }
        );

        document.body.appendChild(dialog);
        dialog.showModal();
      })
  );
}

/**
 * Dialog salin teks pengganti window.prompt() saat clipboard browser tidak tersedia.
 * @param {{ title?: string, message?: string, value: string, closeText?: string }} opts
 * @returns {Promise<void>}
 */
export function showCopyDialog({
  title = 'Salin Tautan',
  message = 'Salin tautan berikut secara manual jika clipboard otomatis tidak tersedia:',
  value = '',
  closeText = 'Tutup'
} = {}) {
  return enqueueDialog(
    () =>
      new Promise((resolve) => {
        const uid = ++dialogSeq;
        const titleId = `appDialogTitle_${uid}`;
        const descId = `appDialogDesc_${uid}`;

        const dialog = document.createElement('dialog');
        dialog.className = 'app-dialog app-dialog--primary';
        dialog.setAttribute('aria-labelledby', titleId);
        dialog.setAttribute('aria-describedby', descId);
        dialog.setAttribute('closedby', 'any');

        const header = document.createElement('div');
        header.className = 'app-dialog-head';

        const iconWrap = document.createElement('div');
        iconWrap.className = 'app-dialog-icon app-dialog-icon--primary';
        iconWrap.innerHTML = getToneIcon('primary');

        const titleWrap = document.createElement('div');
        titleWrap.className = 'app-dialog-title-wrap';

        const h1 = document.createElement('h1');
        h1.id = titleId;
        h1.className = 'app-dialog-title';
        h1.textContent = title;

        const body = document.createElement('p');
        body.id = descId;
        body.className = 'app-dialog-body';
        body.textContent = message;

        titleWrap.append(h1, body);
        header.append(iconWrap, titleWrap);

        const copyBox = document.createElement('div');
        copyBox.className = 'app-dialog-copy-row';

        const input = document.createElement('input');
        input.type = 'text';
        input.readOnly = true;
        input.value = value;
        input.className = 'app-dialog-copy-input';
        input.setAttribute('aria-label', title);
        input.autofocus = true;

        const copyBtn = document.createElement('button');
        copyBtn.type = 'button';
        copyBtn.className = 'app-dialog-btn app-dialog-btn--primary';
        copyBtn.textContent = 'Salin';
        copyBtn.addEventListener('click', () => {
          input.focus();
          input.select();
          try {
            if (navigator.clipboard && navigator.clipboard.writeText) {
              navigator.clipboard.writeText(value);
            } else {
              document.execCommand('copy');
            }
            copyBtn.textContent = '✓ Tersalin';
          } catch {
            copyBtn.textContent = 'Pilih & Ctrl+C';
          }
        });

        copyBox.append(input, copyBtn);

        const form = document.createElement('form');
        form.method = 'dialog';
        form.className = 'app-dialog-actions';

        const closeBtn = document.createElement('button');
        closeBtn.type = 'submit';
        closeBtn.value = 'close';
        closeBtn.className = 'app-dialog-btn app-dialog-btn--secondary';
        closeBtn.textContent = closeText;

        form.append(closeBtn);
        dialog.append(header, copyBox, form);
        attachLightDismissFallback(dialog);

        dialog.addEventListener(
          'close',
          () => {
            dialog.returnValue = '';
            dialog.remove();
            resolve();
          },
          { once: true }
        );

        document.body.appendChild(dialog);
        dialog.showModal();
        input.select();
      })
  );
}
