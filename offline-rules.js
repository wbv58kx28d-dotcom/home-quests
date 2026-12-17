// Home Quests: offline-tolerant saves (platform 1.10, docs/plans/19-offline-saves.md). Pure: no DOM, no Firebase.
// Each save also goes to localStorage first as an outbox: {base: the rev the hero was loaded at, state, ts}.
export const outboxKey = cid => 'hq-outbox-' + String(cid || '');
export const outboxEntry = (base, state, ts) => ({ base: +base || 0, state, ts: +ts || 0 });

// What to do with an outbox found when a hero loads: 'use' it (nobody saved since it was written), 'drop' it
// (another device saved since, so the newer save wins), or '' (nothing usable).
// tooNew: the stored save was written by newer code, which an outbox must never replace.
export function outboxPick(box, storedRev, tooNew = false) {
  if (!box || typeof box !== 'object' || !box.state || typeof box.state !== 'object') return '';
  if (tooNew) return 'drop';
  return (+box.base || 0) === (+storedRev || 0) ? 'use' : 'drop';
}

// a save that failed because the connection is gone (worth trying again), not because it was refused
const NET = ['unavailable', 'deadline-exceeded', 'network-request-failed'];
export const offlineError = (e, online = true) =>
  !online || NET.includes(String((e && e.code) || '').replace(/^firestore\//, ''));

// the same save, whatever order its keys come back in (a save that reached the server just before the tab
// closed leaves an outbox that matches what is stored: nothing was lost, so nothing to say)
const canon = x =>
  Array.isArray(x)
    ? '[' + x.map(canon).join(',') + ']'
    : x && typeof x === 'object'
      ? '{' +
        Object.keys(x)
          .sort()
          .map(k => JSON.stringify(k) + ':' + canon(x[k]))
          .join(',') +
        '}'
      : JSON.stringify(x === undefined ? null : x);
export const sameState = (a, b) => canon(a) === canon(b);
