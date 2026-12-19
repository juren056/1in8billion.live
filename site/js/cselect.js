// Custom Archival Paper Select Dropdown (.cselect) keeping native <select> synced
export function enhanceSelect(sel) {
  if (!sel) return;
  if (sel._cs) { sel._cs(); return; }
  const label = sel.getAttribute('aria-label') || sel.closest('label')?.querySelector('span')?.textContent || '';
  const w = document.createElement('div');
  w.className = 'cselect' + (sel.classList.contains('ctl-select') ? ' is-sm' : '');
  sel.before(w);
  w.append(sel);
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'cselect-btn';
  btn.innerHTML = `<span class="cselect-val"></span><i class="cselect-chev" aria-hidden="true"></i>`;
  const menu = document.createElement('div');
  menu.className = 'cselect-menu';
  menu.setAttribute('role', 'group');
  if (label) menu.setAttribute('aria-label', label);
  btn.setAttribute('aria-expanded', 'false');
  menu.hidden = true;
  w.append(btn, menu);

  const sync = () => {
    const opts = [...sel.options];
    btn.firstChild.textContent = sel.selectedOptions[0]?.textContent || opts[0]?.textContent || '';
    btn.disabled = sel.disabled;
    if (label) btn.setAttribute('aria-label', label + ' · ' + btn.firstChild.textContent);
    menu.replaceChildren();
    if (opts.length > 15) {
      const search = document.createElement('input');
      search.type = 'search';
      search.className = 'cselect-search';
      search.placeholder = sel.dataset.search || label;
      search.setAttribute('aria-label', search.placeholder);
      menu.append(search);
    }
    for (const option of opts) {
      const item = document.createElement('button');
      item.type = 'button';
      item.className = 'cselect-opt';
      item.classList.toggle('is-sel', option.selected);
      item.setAttribute('aria-pressed', String(option.selected));
      item.dataset.val = option.value;
      item.textContent = option.textContent;
      menu.append(item);
    }
  };
  const close = () => { w.classList.remove('is-open'); menu.hidden = true; btn.setAttribute('aria-expanded', 'false'); };
  menu.onclick = e => {
    const o = e.target.closest('.cselect-opt');
    if (!o) return;
    if (sel.value !== o.dataset.val) { sel.value = o.dataset.val; sel.dispatchEvent(new Event('change', { bubbles: true })); }
    window.Snd?.play('ui');
    close();
    btn.focus();
  };
  menu.oninput = e => {
    const q = e.target.value.trim().toLowerCase();
    menu.querySelectorAll('.cselect-opt').forEach(b => { b.hidden = q && !b.textContent.toLowerCase().includes(q); });
  };
  btn.onclick = () => {
    const open = !w.classList.contains('is-open');
    document.querySelectorAll('.cselect.is-open').forEach(el => { if (el !== w) el._close?.(); });
    if (!open) { close(); return; }
    sync();
    w.classList.add('is-open');
    menu.hidden = false;
    menu.classList.toggle('is-up', w.getBoundingClientRect().bottom + 260 > innerHeight);
    btn.setAttribute('aria-expanded', 'true');
    menu.querySelector('.cselect-search')?.focus();
    menu.querySelector('.is-sel')?.scrollIntoView({ block: 'nearest' });
  };
  w._close = close;
  sel.addEventListener('change', sync);
  sel._cs = sync;
  sync();
}

export const enhanceSelects = (scope = document) => scope.querySelectorAll('select').forEach(enhanceSelect);
