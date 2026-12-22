// Movement at the card table (cards.js, docs/plans/51-card-table.md): the screen is patched in place instead of
// redrawn, so the campfire and everything that didn't change stay put, and a card that changed place glides there.
import { backHtml, cardHtml, cardPlan } from './cards-rules.js';

const calm = () => document.hidden || matchMedia('(prefers-reduced-motion: reduce)').matches;
const FLY = 420, // ms for a card to cross the table
  GAP = 100, // ms between cards that leave one after another (the deal, hands turned over)
  EASE = 'cubic-bezier(.3,.7,.25,1)';

// ---------- patching the page ----------
const keyOf = n => (n.nodeType === 1 && n.dataset.c) || '';
const alike = (a, b) => a.nodeType === b.nodeType && a.nodeName === b.nodeName && keyOf(a) === keyOf(b);
// make `el` read like `to`, keeping every node that still fits; cards are matched by data-c
function morph(el, to) {
  if (el.nodeType !== 1) {
    if (el.nodeValue !== to.nodeValue) el.nodeValue = to.nodeValue;
    return;
  }
  for (const { name } of [...el.attributes]) if (!to.hasAttribute(name)) el.removeAttribute(name);
  for (const { name, value } of to.attributes) if (el.getAttribute(name) !== value) el.setAttribute(name, value);
  kids(el, to);
}
function kids(el, to) {
  let at = el.firstChild;
  for (const want of [...to.childNodes]) {
    const k = keyOf(want);
    let hit = at;
    if (k) while (hit && !alike(hit, want)) hit = hit.nextSibling;
    if (hit && alike(hit, want)) {
      // nodes skipped on the way to a card are cards that left
      while (at !== hit) {
        const gone = at;
        at = at.nextSibling;
        gone.remove();
      }
      morph(hit, want);
      at = hit.nextSibling;
    } else el.insertBefore(want, at);
  }
  while (at) {
    const gone = at;
    at = at.nextSibling;
    gone.remove();
  }
}
const lastHtml = new WeakMap();
// returns true when the words or pieces inside changed
export function patch(el, html) {
  if (lastHtml.get(el) === html) return false;
  lastHtml.set(el, html);
  const t = document.createElement('template');
  t.innerHTML = html;
  kids(el, t.content);
  return true;
}

// ---------- gliding cards ----------
const flying = new Map(); // card element -> its animation
function stop(el) {
  flying.get(el)?.cancel();
  flying.delete(el);
  el.classList.remove('c31fly', 'c31wait');
  el.querySelector(':scope > .c31over')?.remove();
}
// where a card rests, without its movement (offset*), and where it is seen right now
const restAt = (el, box) => {
  let x = 0,
    y = 0;
  for (let n = el; n && n !== box; n = n.offsetParent) {
    x += n.offsetLeft;
    y += n.offsetTop;
  }
  return { x, y, w: el.offsetWidth, h: el.offsetHeight };
};
const seenAt = (el, box) => {
  const r = el.getBoundingClientRect(),
    b = box.getBoundingClientRect();
  // the height is steadier than the width, which narrows while a card turns over
  const w = (r.height * el.offsetWidth) / (el.offsetHeight || 1);
  return { x: r.left - b.left + box.scrollLeft + (r.width - w) / 2, y: r.top - b.top + box.scrollTop, w, h: r.height };
};
// every card on the table by name: my hand, the other seats (by their place in the hand) and the pile's top card
function cardEls(box, t) {
  const m = new Map();
  for (const [cid, hand] of Object.entries(t.hands || {})) {
    const row = box.querySelector(`[data-hand="${CSS.escape(cid)}"]`);
    if (row) hand.forEach((c, i) => row.children[i]?.matches('.c31') && m.set(c, row.children[i]));
  }
  const top = t.pile?.[t.pile.length - 1];
  const el = top && box.querySelector(`.c31pilebox > [data-c="${top}"]`);
  if (el) m.set(top, el);
  return m;
}
// remember where everything is before the table is patched
export function before(box, t) {
  const at = new Map();
  if (!t || calm()) return at;
  for (const [c, el] of cardEls(box, t)) at.set(c, { rest: restAt(el, box), seen: seenAt(el, box), el });
  const deck = box.querySelector('.c31deck');
  if (deck) at.set('deck', { seen: restAt(deck, box) });
  return at;
}
// after the patch: send each card from where it was to where it is now
export function glide(box, was, prev, t, me) {
  if (!prev || calm() || !was.size) return;
  const plan = new Map(cardPlan(prev, t, me).map(p => [p.c, p]));
  for (const [c, el] of cardEls(box, t)) {
    const p = plan.get(c),
      old = was.get(c),
      to = restAt(el, box);
    const from = p?.from === 'deck' ? was.get('deck')?.seen : old?.seen;
    if (!p) {
      // the same place on the table: glide only if the cards beside it closed up or made room
      if (!old || !from) continue;
      if (old.el === el && Math.abs(old.rest.x - to.x) < 1 && Math.abs(old.rest.y - to.y) < 1) continue;
      stop(el);
      if (Math.abs(from.x - to.x) + Math.abs(from.y - to.y) > 1) fly(el, from, to, { ms: 260 });
      continue;
    }
    if (!from) continue;
    stop(el);
    fly(el, from, to, { ms: FLY, delay: p.wait * GAP + (p.late || 0), flip: p.flip, c, many: plan.size > 4 });
  }
}
function fly(el, from, to, { ms, delay = 0, flip = '', c, many = false }) {
  const s = from.w / (to.w || 1),
    dx = from.x + from.w / 2 - (to.x + to.w / 2),
    dy = from.y + from.h / 2 - (to.y + to.h / 2);
  const o = { duration: ms, delay, easing: 'linear', fill: 'backwards' };
  const at = (k, sx) => `translate(${dx * k}px, ${dy * k}px) scale(${1 + (s - 1) * k}) scaleX(${sx})`;
  el.classList.add('c31fly');
  if (many) el.classList.add('c31wait'); // the deal passes over the deck: a tap there is meant for the deck
  let over = null;
  if (flip) {
    // the side it showed before lies on top until the card is edge-on
    const d = document.createElement('template');
    d.innerHTML = flip === 'up' ? backHtml({ cls: 'c31over' }) : cardHtml(c, { cls: 'c31over' });
    over = d.content.firstChild;
    el.append(over);
    over.animate([{ opacity: 1 }, { opacity: 1, offset: 0.4999 }, { opacity: 0, offset: 0.5 }, { opacity: 0 }], o);
  }
  // eased by hand, so the turn stays in step with the glide
  const N = 12,
    ease = x => 1 - (1 - x) ** 3;
  const frames = Array.from({ length: N + 1 }, (_, i) => {
    const x = i / N;
    return { offset: x, transform: at(1 - ease(x), flip ? Math.max(0.02, Math.abs(1 - 2 * x)) : 1) };
  });
  const a = flip
    ? el.animate(frames, o)
    : el.animate([{ transform: at(1, 1) }, { transform: at(0, 1) }], { ...o, easing: EASE });
  flying.set(el, a);
  a.onfinish = () => flying.get(el) === a && stop(el);
}
export function clearMotion() {
  for (const el of [...flying.keys()]) stop(el);
}
// new words come in softly (after the hands have turned over, when they are what the words are about)
export function fadeIn(el, delay = 0) {
  if (!calm()) el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220, delay, fill: 'backwards' });
}
