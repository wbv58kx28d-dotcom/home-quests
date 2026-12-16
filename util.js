// Home Quests: Tiny DOM and date helpers with no dependencies, so every module can use them at load time.

const $ = id => document.getElementById(id);
const esc = s =>
  String(s ?? '').replace(
    /[&<>"']/g,
    c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
const pad = n => String(n).padStart(2, '0');
const dkey = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

// A tiny event bus: on(name, fn) adds a listener, emit(name, data) calls each in the order added.
// A listener that throws is logged and skipped, so one feature can't break the code that emitted.
function makeBus() {
  const subs = {};
  return {
    on(name, fn) {
      (subs[name] || (subs[name] = [])).push(fn);
      return () => {
        const a = subs[name],
          i = a.indexOf(fn);
        if (i >= 0) a.splice(i, 1);
      };
    },
    emit(name, data) {
      for (const fn of (subs[name] || []).slice())
        try {
          fn(data);
        } catch (e) {
          console.error(`"${name}" listener failed`, e);
        }
    },
  };
}

export { $, dkey, esc, makeBus };
