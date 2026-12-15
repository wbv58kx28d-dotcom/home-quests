// Dialog and announcement accessibility (roadmap 1.11), kept out of app.js's render code.
// The quest dialog (#ov), town (#town) and battle (#battle) screens open by class or hidden flag; this
// watches those flags, so every place that opens or closes them gets the same behaviour:
// dialog role and label, focus moved in on open, Tab kept inside, focus returned to the opener on close.
(() => {
  const FOCUSABLE =
    'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';
  const dialogs = [
    {
      el: document.getElementById('ov'),
      box: () => document.getElementById('mo'),
      open: el => el.classList.contains('on'),
    },
    { el: document.getElementById('town'), box: el => el, open: el => !el.hidden, name: 'Town' },
    { el: document.getElementById('battle'), box: el => el, open: el => !el.hidden, name: 'Battle' },
  ].filter(d => d.el);
  const stack = [];
  let lastOutside = null;
  document.addEventListener('focusin', e => {
    if (!dialogs.some(d => d.el.contains(e.target))) lastOutside = e.target;
  });
  const selectorFor = n => {
    if (!n || n === document.body) return '';
    if (n.id) return '#' + CSS.escape(n.id);
    const a = [...n.attributes].find(x => x.name.startsWith('data-'));
    return a ? `${n.tagName.toLowerCase()}[${a.name}="${CSS.escape(a.value)}"]` : '';
  };
  const visible = n => n.offsetParent !== null || n.getClientRects().length > 0;
  const label = d => {
    const h = d.box(d.el)?.querySelector('h1,h2,h3');
    return h ? h.textContent.trim() : d.name || 'Dialog';
  };
  function opened(d) {
    if (stack.includes(d)) return;
    // the opener may already have moved focus into the dialog: return to the last thing focused outside
    d.ret = dialogs.some(x => x.el.contains(document.activeElement)) ? lastOutside : document.activeElement;
    d.retSel = selectorFor(d.ret);
    stack.push(d);
    d.el.setAttribute('role', 'dialog');
    d.el.setAttribute('aria-modal', 'true');
    d.el.setAttribute('aria-label', label(d));
    requestAnimationFrame(() => {
      if (d.el.contains(document.activeElement)) return;
      const f = [...d.box(d.el).querySelectorAll(FOCUSABLE)].find(visible);
      if (f) f.focus();
      else {
        d.el.tabIndex = -1;
        d.el.focus();
      }
    });
  }
  function closed(d) {
    const i = stack.indexOf(d);
    if (i < 0) return;
    stack.splice(i, 1);
    let r = d.ret;
    d.ret = null;
    // the page may have redrawn while the dialog was open: find the same button again
    if (r && !r.isConnected && d.retSel) r = document.querySelector(d.retSel);
    if (r && r.isConnected && !stack.length) r.focus();
  }
  for (const d of dialogs) {
    new MutationObserver(() => {
      if (d.open(d.el)) {
        opened(d);
        d.el.setAttribute('aria-label', label(d));
      } else closed(d);
    }).observe(d.el, {
      attributes: true,
      attributeFilter: ['class', 'hidden'],
      childList: true,
      subtree: d.el.id === 'ov',
    });
  }
  document.addEventListener('keydown', e => {
    if (e.key !== 'Tab' || !stack.length) return;
    const d = stack[stack.length - 1];
    const f = [...d.box(d.el).querySelectorAll(FOCUSABLE)].filter(visible);
    if (!f.length) return;
    const first = f[0],
      last = f[f.length - 1];
    if (!d.el.contains(document.activeElement)) {
      e.preventDefault();
      first.focus();
    } else if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  });
  // toasts carry every reward and the Undo button: announce them
  const t = document.getElementById('toast');
  if (t) {
    t.setAttribute('role', 'status');
    t.setAttribute('aria-live', 'polite');
  }
  // people moving by keyboard get longer to reach Undo
  window.HQ_KEYBOARD = false;
  addEventListener('keydown', e => {
    if (e.key === 'Tab') window.HQ_KEYBOARD = true;
  });
  addEventListener('pointerdown', () => {
    window.HQ_KEYBOARD = false;
  });
})();
