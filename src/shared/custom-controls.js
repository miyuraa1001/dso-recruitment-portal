/**
 * Unified Custom Dropdown & Custom Indonesian Calendar Date Picker
 * Menggantikan kontrol bawaan OS (<select> & <input type="date">) pada Android, iOS, & Desktop
 * sambil mempertahankan elemen input asli (tersembunyi) untuk kompatibilitas 100% dengan
 * HTML5 validation, serializeForm(), draftStorage, dan format ISO YYYY-MM-DD ke Code.gs.
 */

const MONTHS_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember'
];

const MONTHS_SHORT_ID = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const WEEKDAYS_ID = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

const MIN_YEAR = 1940;
const MAX_YEAR = 2035;

/** @type {{ backdrop: HTMLElement, panel: HTMLElement, trigger: HTMLElement, onCleanup: () => void } | null} */
let activeOverlay = null;

/**
 * Memformat string ISO "YYYY-MM-DD" menjadi tampilan seragam Indonesia ("15 Mei 1998").
 * @param {string} isoStr
 * @returns {string}
 */
export function formatDateIdDisplay(isoStr) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(isoStr || '').trim());
  if (!m) return '';
  const year = Number(m[1]);
  const monthIdx = Number(m[2]) - 1;
  const day = Number(m[3]);
  if (monthIdx < 0 || monthIdx > 11 || day < 1 || day > 31) return '';
  return `${String(day).padStart(2, '0')} ${MONTHS_SHORT_ID[monthIdx]} ${year}`;
}

/**
 * Mem-parse "YYYY-MM-DD" menjadi { year, month, day } (month 0..11) atau null.
 * @param {string} isoStr
 */
export function parseIsoDate(isoStr) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(isoStr || '').trim());
  if (!m) return null;
  const year = Number(m[1]);
  const month = Number(m[2]) - 1;
  const day = Number(m[3]);
  const check = new Date(year, month, day);
  if (check.getFullYear() !== year || check.getMonth() !== month || check.getDate() !== day) {
    return null;
  }
  return { year, month, day };
}

/**
 * Mengubah { year, month (0..11), day } menjadi string ISO "YYYY-MM-DD".
 */
export function toIsoDate(year, month, day) {
  return `${String(year).padStart(4, '0')}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function getFieldLabelText(el) {
  const labelEl = el.closest('label') || (el.id ? document.querySelector(`label[for="${el.id}"]`) : null);
  if (labelEl) {
    const clone = labelEl.cloneNode(true);
    clone.querySelectorAll('input, select, textarea, button, .cc-wrap').forEach((n) => n.remove());
    const txt = clone.textContent.replace(/\*/g, '').trim();
    if (txt) return txt;
  }
  return el.getAttribute('aria-label') || el.placeholder || 'Pilih';
}

function dispatchValueEvents(el) {
  el.dispatchEvent(new Event('input', { bubbles: true }));
  el.dispatchEvent(new Event('change', { bubbles: true }));
}

export function closeActiveCustomOverlay() {
  if (!activeOverlay) return;
  const { backdrop, panel, trigger, onCleanup } = activeOverlay;
  activeOverlay = null;
  if (trigger) {
    trigger.classList.remove('is-open');
    trigger.setAttribute('aria-expanded', 'false');
  }
  if (typeof onCleanup === 'function') onCleanup();
  backdrop.remove();
  panel.remove();
}

function positionDesktopPanel(panel, trigger, preferredMinWidth = 220) {
  if (window.innerWidth <= 820) return; // Mobile memakai CSS Bottom Sheet fixed
  const rect = trigger.getBoundingClientRect();
  const margin = 8;
  const width = Math.max(rect.width, preferredMinWidth);
  panel.style.width = `${Math.min(width, window.innerWidth - margin * 2)}px`;

  // Ukur tinggi aktual setelah terpasang
  const panelRect = panel.getBoundingClientRect();
  let left = rect.left;
  if (left + panelRect.width > window.innerWidth - margin) {
    left = Math.max(margin, window.innerWidth - panelRect.width - margin);
  }

  const spaceBelow = window.innerHeight - rect.bottom - margin;
  const spaceAbove = rect.top - margin;
  let top = rect.bottom + 5;
  if (spaceBelow < panelRect.height && spaceAbove > spaceBelow) {
    top = Math.max(margin, rect.top - panelRect.height - 5);
  } else if (top + panelRect.height > window.innerHeight - margin) {
    top = Math.max(margin, window.innerHeight - panelRect.height - margin);
  }

  panel.style.left = `${Math.round(left)}px`;
  panel.style.top = `${Math.round(top)}px`;
}

function openOverlay(trigger, panel, preferredMinWidth = 220) {
  closeActiveCustomOverlay();

  const backdrop = document.createElement('div');
  backdrop.className = 'cc-backdrop';

  const onKeyDown = (event) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      closeActiveCustomOverlay();
      trigger.focus();
    }
  };
  const onResizeOrScroll = (event) => {
    if (window.innerWidth > 820 && (!event.target || !panel.contains(event.target))) {
      closeActiveCustomOverlay();
    }
  };

  backdrop.addEventListener('click', closeActiveCustomOverlay);
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('resize', onResizeOrScroll);
  window.addEventListener('scroll', onResizeOrScroll, true);

  document.body.appendChild(backdrop);
  document.body.appendChild(panel);
  positionDesktopPanel(panel, trigger, preferredMinWidth);

  trigger.classList.add('is-open');
  trigger.setAttribute('aria-expanded', 'true');

  activeOverlay = {
    backdrop,
    panel,
    trigger,
    onCleanup: () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', onResizeOrScroll);
      window.removeEventListener('scroll', onResizeOrScroll, true);
    }
  };
}

// =========================================================================
// 1. CUSTOM DROPDOWN (<select>)
// =========================================================================

function syncSelectTrigger(selectEl, triggerBtn) {
  const selectedOpt = selectEl.options[selectEl.selectedIndex];
  const hasVal = Boolean(selectEl.value);
  const labelEl = triggerBtn.querySelector('.cc-trigger-label');
  if (labelEl) {
    labelEl.textContent = hasVal && selectedOpt ? selectedOpt.textContent.trim() : 'Pilih';
  }
  triggerBtn.classList.toggle('is-placeholder', !hasVal);
  triggerBtn.disabled = Boolean(selectEl.disabled);
  if (hasVal) triggerBtn.classList.remove('is-invalid');
}

function openSelectPanel(selectEl, triggerBtn) {
  const title = getFieldLabelText(selectEl);
  const panel = document.createElement('div');
  panel.className = 'cc-panel cc-select-panel';
  panel.setAttribute('role', 'listbox');
  panel.setAttribute('aria-label', title);

  const handle = document.createElement('div');
  handle.className = 'cc-sheet-handle';
  panel.appendChild(handle);

  const head = document.createElement('div');
  head.className = 'cc-panel-head';
  const titleEl = document.createElement('span');
  titleEl.className = 'cc-panel-title';
  titleEl.textContent = title;
  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'cc-panel-close';
  closeBtn.setAttribute('aria-label', 'Tutup');
  closeBtn.textContent = '✕';
  closeBtn.addEventListener('click', closeActiveCustomOverlay);
  head.append(titleEl, closeBtn);
  panel.appendChild(head);

  const list = document.createElement('div');
  list.className = 'cc-options-list';

  const options = [...selectEl.options].filter((opt) => opt.value !== '');
  options.forEach((opt) => {
    const item = document.createElement('button');
    item.type = 'button';
    item.className = 'cc-option';
    item.setAttribute('role', 'option');
    const isSel = opt.value === selectEl.value;
    if (isSel) {
      item.classList.add('is-selected');
      item.setAttribute('aria-selected', 'true');
    }
    const textSpan = document.createElement('span');
    textSpan.textContent = opt.textContent.trim();
    item.appendChild(textSpan);
    if (isSel) {
      const check = document.createElement('span');
      check.className = 'cc-option-check';
      check.textContent = '✓';
      item.appendChild(check);
    }

    item.addEventListener('click', () => {
      selectEl.value = opt.value;
      syncSelectTrigger(selectEl, triggerBtn);
      dispatchValueEvents(selectEl);
      closeActiveCustomOverlay();
      triggerBtn.focus();
    });
    list.appendChild(item);
  });

  panel.appendChild(list);
  openOverlay(triggerBtn, panel, 220);

  const activeItem = list.querySelector('.is-selected');
  if (activeItem) activeItem.scrollIntoView({ block: 'nearest' });
}

function enhanceSelect(selectEl) {
  if (selectEl.dataset.ccEnhanced === 'select') return;
  selectEl.dataset.ccEnhanced = 'select';

  const wrap = document.createElement('div');
  wrap.className = 'cc-wrap';
  selectEl.parentNode.insertBefore(wrap, selectEl);
  wrap.appendChild(selectEl);

  selectEl.classList.add('cc-native-hidden');
  selectEl.tabIndex = -1;

  const triggerBtn = document.createElement('button');
  triggerBtn.type = 'button';
  triggerBtn.className = 'cc-trigger cc-select-trigger';
  triggerBtn.setAttribute('aria-haspopup', 'listbox');
  triggerBtn.setAttribute('aria-expanded', 'false');
  triggerBtn.dataset.ccFor = selectEl.id || selectEl.name || '';
  triggerBtn.innerHTML = `
    <span class="cc-trigger-label">Pilih</span>
    <span class="cc-trigger-icons" aria-hidden="true">
      <svg class="cc-chevron" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>
    </span>
  `;
  wrap.appendChild(triggerBtn);

  triggerBtn.addEventListener('click', () => {
    if (selectEl.disabled) return;
    if (activeOverlay && activeOverlay.trigger === triggerBtn) {
      closeActiveCustomOverlay();
    } else {
      openSelectPanel(selectEl, triggerBtn);
    }
  });

  selectEl.addEventListener('change', () => syncSelectTrigger(selectEl, triggerBtn));
  syncSelectTrigger(selectEl, triggerBtn);
}

// =========================================================================
// 2. CUSTOM CALENDAR DATE PICKER (<input type="date">)
// =========================================================================

function syncDateTrigger(inputEl, triggerBtn) {
  const formatted = formatDateIdDisplay(inputEl.value);
  const labelEl = triggerBtn.querySelector('.cc-trigger-label');
  const clearEl = triggerBtn.querySelector('.cc-clear-inline');
  if (labelEl) {
    labelEl.textContent = formatted || 'Pilih tanggal';
  }
  triggerBtn.classList.toggle('is-placeholder', !formatted);
  triggerBtn.disabled = Boolean(inputEl.disabled);
  if (clearEl) clearEl.hidden = !formatted;
  if (formatted) triggerBtn.classList.remove('is-invalid');
}

function openDatePanel(inputEl, triggerBtn) {
  const title = getFieldLabelText(inputEl);
  const today = new Date();
  const parsed = parseIsoDate(inputEl.value);

  // Default awal yang cerdas: untuk Tanggal Lahir buka tahun 1998 jika kosong agar cepat dipilih
  const isBirthField = /lahir/i.test(inputEl.id || inputEl.name || '');
  const viewState = {
    year: parsed ? parsed.year : isBirthField ? 1998 : today.getFullYear(),
    month: parsed ? parsed.month : today.getMonth(),
    mode: 'days' // 'days' | 'months' | 'years'
  };

  const panel = document.createElement('div');
  panel.className = 'cc-panel cc-cal-panel';
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-label', title);

  const handle = document.createElement('div');
  handle.className = 'cc-sheet-handle';
  panel.appendChild(handle);

  const head = document.createElement('div');
  head.className = 'cc-panel-head';
  const titleEl = document.createElement('span');
  titleEl.className = 'cc-panel-title';
  titleEl.textContent = title;
  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'cc-panel-close';
  closeBtn.setAttribute('aria-label', 'Tutup');
  closeBtn.textContent = '✕';
  closeBtn.addEventListener('click', closeActiveCustomOverlay);
  head.append(titleEl, closeBtn);
  panel.appendChild(head);

  const nav = document.createElement('div');
  nav.className = 'cc-cal-nav';

  const prevBtn = document.createElement('button');
  prevBtn.type = 'button';
  prevBtn.className = 'cc-cal-arrow';
  prevBtn.setAttribute('aria-label', 'Bulan sebelumnya');
  prevBtn.textContent = '‹';

  const ymGroup = document.createElement('div');
  ymGroup.className = 'cc-cal-ym-group';
  const monthBtn = document.createElement('button');
  monthBtn.type = 'button';
  monthBtn.className = 'cc-cal-ym-btn';
  const yearBtn = document.createElement('button');
  yearBtn.type = 'button';
  yearBtn.className = 'cc-cal-ym-btn';
  ymGroup.append(monthBtn, yearBtn);

  const nextBtn = document.createElement('button');
  nextBtn.type = 'button';
  nextBtn.className = 'cc-cal-arrow';
  nextBtn.setAttribute('aria-label', 'Bulan berikutnya');
  nextBtn.textContent = '›';

  nav.append(prevBtn, ymGroup, nextBtn);
  panel.appendChild(nav);

  const body = document.createElement('div');
  panel.appendChild(body);

  const foot = document.createElement('div');
  foot.className = 'cc-cal-foot';

  const clearBtn = document.createElement('button');
  clearBtn.type = 'button';
  clearBtn.className = 'cc-cal-foot-btn danger';
  clearBtn.textContent = 'Hapus';

  const todayBtn = document.createElement('button');
  todayBtn.type = 'button';
  todayBtn.className = 'cc-cal-foot-btn';
  todayBtn.textContent = 'Hari Ini';

  foot.append(clearBtn, todayBtn);
  panel.appendChild(foot);

  function selectDateValue(isoVal) {
    inputEl.value = isoVal;
    syncDateTrigger(inputEl, triggerBtn);
    dispatchValueEvents(inputEl);
    closeActiveCustomOverlay();
    triggerBtn.focus();
  }

  function renderCalendarBody() {
    monthBtn.textContent = `${MONTHS_SHORT_ID[viewState.month]} ▾`;
    yearBtn.textContent = `${viewState.year} ▾`;
    monthBtn.classList.toggle('is-active', viewState.mode === 'months');
    yearBtn.classList.toggle('is-active', viewState.mode === 'years');

    body.innerHTML = '';

    if (viewState.mode === 'months') {
      const grid = document.createElement('div');
      grid.className = 'cc-cal-grid-picker';
      MONTHS_ID.forEach((mName, idx) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = `cc-cal-grid-btn${idx === viewState.month ? ' is-selected' : ''}`;
        b.textContent = mName;
        b.addEventListener('click', () => {
          viewState.month = idx;
          viewState.mode = 'days';
          renderCalendarBody();
        });
        grid.appendChild(b);
      });
      body.appendChild(grid);
      return;
    }

    if (viewState.mode === 'years') {
      const grid = document.createElement('div');
      grid.className = 'cc-cal-grid-picker';
      for (let y = MAX_YEAR; y >= MIN_YEAR; y--) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = `cc-cal-grid-btn${y === viewState.year ? ' is-selected' : ''}`;
        b.textContent = String(y);
        b.addEventListener('click', () => {
          viewState.year = y;
          viewState.mode = 'days';
          renderCalendarBody();
        });
        grid.appendChild(b);
      }
      body.appendChild(grid);
      const selY = grid.querySelector('.is-selected');
      if (selY) selY.scrollIntoView({ block: 'center' });
      return;
    }

    // Mode 'days'
    const weekdaysRow = document.createElement('div');
    weekdaysRow.className = 'cc-cal-weekdays';
    WEEKDAYS_ID.forEach((wd) => {
      const s = document.createElement('span');
      s.textContent = wd;
      weekdaysRow.appendChild(s);
    });
    body.appendChild(weekdaysRow);

    const daysGrid = document.createElement('div');
    daysGrid.className = 'cc-cal-days';

    const firstDayOfWeek = new Date(viewState.year, viewState.month, 1).getDay();
    const daysInMonth = new Date(viewState.year, viewState.month + 1, 0).getDate();
    const daysInPrevMonth = new Date(viewState.year, viewState.month, 0).getDate();
    const selectedIso = inputEl.value;
    const todayIso = toIsoDate(today.getFullYear(), today.getMonth(), today.getDate());

    // Tanggal dari bulan sebelumnya
    for (let i = firstDayOfWeek - 1; i >= 0; i--) {
      const dNum = daysInPrevMonth - i;
      const pMonth = viewState.month === 0 ? 11 : viewState.month - 1;
      const pYear = viewState.month === 0 ? viewState.year - 1 : viewState.year;
      const iso = toIsoDate(pYear, pMonth, dNum);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cc-cal-day is-outside';
      btn.textContent = String(dNum);
      btn.addEventListener('click', () => selectDateValue(iso));
      daysGrid.appendChild(btn);
    }

    // Tanggal bulan aktif
    for (let d = 1; d <= daysInMonth; d++) {
      const iso = toIsoDate(viewState.year, viewState.month, d);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cc-cal-day';
      if (iso === todayIso) btn.classList.add('is-today');
      if (iso === selectedIso) btn.classList.add('is-selected');
      btn.textContent = String(d);
      btn.addEventListener('click', () => selectDateValue(iso));
      daysGrid.appendChild(btn);
    }

    // Tanggal pelengkap bulan berikutnya (42 sel agar tinggi konsisten)
    const totalCells = firstDayOfWeek + daysInMonth;
    const trailing = totalCells % 7 === 0 ? 0 : 7 - (totalCells % 7);
    for (let d = 1; d <= trailing; d++) {
      const nMonth = viewState.month === 11 ? 0 : viewState.month + 1;
      const nYear = viewState.month === 11 ? viewState.year + 1 : viewState.year;
      const iso = toIsoDate(nYear, nMonth, d);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cc-cal-day is-outside';
      btn.textContent = String(d);
      btn.addEventListener('click', () => selectDateValue(iso));
      daysGrid.appendChild(btn);
    }

    body.appendChild(daysGrid);
  }

  prevBtn.addEventListener('click', () => {
    if (viewState.mode === 'years') {
      viewState.year = Math.max(MIN_YEAR, viewState.year - 12);
    } else if (viewState.month === 0) {
      viewState.month = 11;
      viewState.year = Math.max(MIN_YEAR, viewState.year - 1);
    } else {
      viewState.month -= 1;
    }
    renderCalendarBody();
  });

  nextBtn.addEventListener('click', () => {
    if (viewState.mode === 'years') {
      viewState.year = Math.min(MAX_YEAR, viewState.year + 12);
    } else if (viewState.month === 11) {
      viewState.month = 0;
      viewState.year = Math.min(MAX_YEAR, viewState.year + 1);
    } else {
      viewState.month += 1;
    }
    renderCalendarBody();
  });

  monthBtn.addEventListener('click', () => {
    viewState.mode = viewState.mode === 'months' ? 'days' : 'months';
    renderCalendarBody();
  });

  yearBtn.addEventListener('click', () => {
    viewState.mode = viewState.mode === 'years' ? 'days' : 'years';
    renderCalendarBody();
  });

  clearBtn.addEventListener('click', () => selectDateValue(''));
  todayBtn.addEventListener('click', () => {
    selectDateValue(toIsoDate(today.getFullYear(), today.getMonth(), today.getDate()));
  });

  renderCalendarBody();
  openOverlay(triggerBtn, panel, 312);
}

function enhanceDateInput(inputEl) {
  if (inputEl.dataset.ccEnhanced === 'date') return;
  inputEl.dataset.ccEnhanced = 'date';

  // Ubah ke text tersembunyi agar tidak pernah memunculkan kalender bawaan OS Android/iOS/PC
  inputEl.setAttribute('data-original-type', 'date');
  inputEl.type = 'text';
  inputEl.pattern = '\\d{4}-\\d{2}-\\d{2}';

  const wrap = document.createElement('div');
  wrap.className = 'cc-wrap';
  inputEl.parentNode.insertBefore(wrap, inputEl);
  wrap.appendChild(inputEl);

  inputEl.classList.add('cc-native-hidden');
  inputEl.tabIndex = -1;

  const triggerBtn = document.createElement('button');
  triggerBtn.type = 'button';
  triggerBtn.className = 'cc-trigger cc-date-trigger';
  triggerBtn.setAttribute('aria-haspopup', 'dialog');
  triggerBtn.setAttribute('aria-expanded', 'false');
  triggerBtn.dataset.ccFor = inputEl.id || inputEl.name || '';
  triggerBtn.innerHTML = `
    <span class="cc-trigger-label">Pilih tanggal</span>
    <span class="cc-trigger-icons" aria-hidden="true">
      <span class="cc-clear-inline" role="button" title="Hapus tanggal" hidden>✕</span>
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
    </span>
  `;
  wrap.appendChild(triggerBtn);

  const clearSpan = triggerBtn.querySelector('.cc-clear-inline');
  if (clearSpan) {
    clearSpan.addEventListener('click', (event) => {
      event.stopPropagation();
      if (inputEl.disabled) return;
      inputEl.value = '';
      syncDateTrigger(inputEl, triggerBtn);
      dispatchValueEvents(inputEl);
    });
  }

  triggerBtn.addEventListener('click', () => {
    if (inputEl.disabled) return;
    if (activeOverlay && activeOverlay.trigger === triggerBtn) {
      closeActiveCustomOverlay();
    } else {
      openDatePanel(inputEl, triggerBtn);
    }
  });

  inputEl.addEventListener('change', () => syncDateTrigger(inputEl, triggerBtn));
  syncDateTrigger(inputEl, triggerBtn);
}

// =========================================================================
// PUBLIC API
// =========================================================================

/**
 * Mengubah seluruh <select> dan <input type="date"> di dalam root menjadi komponen custom.
 * @param {ParentNode} [root=document]
 */
export function enhanceAllCustomControls(root = document) {
  root.querySelectorAll('select').forEach((sel) => enhanceSelect(sel));
  root.querySelectorAll('input[type="date"]').forEach((inp) => enhanceDateInput(inp));
}

/**
 * Menyinkronkan label tombol trigger custom setelah restoreForm(), reset(), atau mutasi JS.
 * @param {ParentNode} [root=document]
 */
export function syncAllCustomControls(root = document) {
  root.querySelectorAll('select[data-cc-enhanced="select"]').forEach((sel) => {
    const btn = sel.parentElement?.querySelector('.cc-select-trigger');
    if (btn) syncSelectTrigger(sel, btn);
  });
  root.querySelectorAll('input[data-cc-enhanced="date"]').forEach((inp) => {
    const btn = inp.parentElement?.querySelector('.cc-date-trigger');
    if (btn) syncDateTrigger(inp, btn);
  });
}

/**
 * Menyorot & memfokuskan tombol custom trigger ketika kontrol aslinya gagal validasi HTML5.
 * @param {HTMLElement} el
 * @returns {boolean} true jika elemen adalah custom control yang ditangani
 */
export function focusInvalidCustomControl(el) {
  if (!el || !el.dataset || !el.dataset.ccEnhanced) return false;
  const trigger = el.parentElement?.querySelector('.cc-trigger');
  if (!trigger) return false;
  trigger.classList.add('is-invalid');
  trigger.scrollIntoView({ behavior: 'smooth', block: 'center' });
  trigger.focus();
  return true;
}
