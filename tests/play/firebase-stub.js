// A small stand-in for Firebase, served to the game in place of the SDK while the robots play (tests/play).
// One file answers for the app, auth and firestore modules. Documents live in localStorage, so a reload finds them
// again. It keeps the parts of Firestore the game leans on: where / orderBy / limit, transactions, sentinels, and
// refusing undefined values and lists directly inside lists.
const KEY = 'play-store';
const store = new Map(Object.entries(JSON.parse(localStorage.getItem(KEY) || '{}')));
const subs = new Set();
const clone = x => (x === undefined ? x : JSON.parse(JSON.stringify(x)));
let n = 0,
  due = 0;
const user = { uid: 'u1', email: 'grownup@example.com', emailVerified: true, displayName: 'Robo Dad' };

const fail = (code, msg) => Object.assign(new Error(msg || code), { code });
function checkValue(x, path) {
  if (x === undefined) throw fail('invalid-argument', `Unsupported field value: undefined (${path})`);
  if (typeof x === 'number' && Number.isNaN(x)) throw fail('invalid-argument', `NaN written to ${path}`);
  if (Array.isArray(x))
    x.forEach((y, i) => {
      if (Array.isArray(y)) throw fail('invalid-argument', `Nested arrays are not supported (${path})`);
      checkValue(y, `${path}[${i}]`);
    });
  else if (x && typeof x === 'object' && !x.__op) for (const k in x) checkValue(x[k], `${path}.${k}`);
}
const settle = (cur, v) => {
  if (!v || !v.__op) return clone(v);
  const list = Array.isArray(cur) ? cur : [];
  if (v.__op === 'inc') return (+cur || 0) + v.v;
  if (v.__op === 'union')
    return [...list, ...v.v.filter(x => !list.some(y => JSON.stringify(y) === JSON.stringify(x)))];
  if (v.__op === 'remove') return list.filter(x => !v.v.some(y => JSON.stringify(y) === JSON.stringify(x)));
  if (v.__op === 'now') return Date.now();
};
function put(ref, data, { merge = false, dotted = false } = {}) {
  checkValue(data, ref.path);
  const cur = merge || dotted ? clone(store.get(ref.path)) || {} : {};
  for (const [k, v] of Object.entries(data)) {
    const parts = dotted ? k.split('.') : [k];
    let o = cur;
    while (parts.length > 1) {
      const p = parts.shift();
      o = o[p] && typeof o[p] === 'object' ? o[p] : (o[p] = {});
    }
    if (v && v.__op === 'del') delete o[parts[0]];
    else o[parts[0]] = settle(o[parts[0]], v);
  }
  if (JSON.stringify(cur).length > 1e6) throw fail('invalid-argument', `${ref.path} is over Firestore's 1 MB limit`);
  store.set(ref.path, cur);
}
const docSnap = path => {
  const d = clone(store.get(path)),
    id = path.split('/').pop();
  return { id, ref: { path, id }, exists: () => d !== undefined, data: () => clone(d), metadata: {} };
};
function run(q) {
  let docs = [...store.keys()].filter(k => k.startsWith(q.path + '/')).map(docSnap);
  for (const c of q.parts || []) {
    if (c.where) docs = docs.filter(d => d.data()[c.where[0]] === c.where[2]);
    if (c.order) {
      const [f, dir] = c.order;
      docs = docs.filter(d => d.data()[f] !== undefined);
      docs.sort(
        (a, b) => (a.data()[f] < b.data()[f] ? -1 : a.data()[f] > b.data()[f] ? 1 : 0) * (dir === 'desc' ? -1 : 1),
      );
    }
    if (c.limit) docs = docs.slice(0, c.limit);
  }
  return { docs, size: docs.length, empty: !docs.length, forEach: f => docs.forEach(f) };
}
const answer = ref => (ref.col ? run(ref) : docSnap(ref.path));
function changed() {
  localStorage.setItem(KEY, JSON.stringify(Object.fromEntries(store)));
  if (due) return;
  due = setTimeout(() => {
    due = 0;
    for (const s of [...subs]) {
      const a = answer(s.ref),
        sig = JSON.stringify(s.ref.col ? a.docs.map(d => [d.id, d.data()]) : a.data());
      if (sig === s.sig) continue; // like the real one: only a listener whose answer changed hears about it
      s.sig = sig;
      s.cb(a);
    }
  }, 0);
}
window.__play = { store: () => Object.fromEntries(store) };

// app and auth
export const initializeApp = () => ({});
export const getAuth = () => ({ currentUser: user });
export const onAuthStateChanged = (a, cb) => (setTimeout(() => cb(user), 0), () => {});
export class GoogleAuthProvider {
  setCustomParameters() {}
}
const signedIn = async () => ({ user });
export const signInWithPopup = signedIn;
export const signInWithRedirect = signedIn;
export const signInWithEmailAndPassword = signedIn;
export const createUserWithEmailAndPassword = signedIn;
export const sendEmailVerification = async () => {};
export const sendPasswordResetEmail = async () => {};
export const signOut = async () => {};

// firestore
export const getFirestore = () => ({});
export const initializeFirestore = () => ({});
export const persistentLocalCache = o => o;
export const persistentMultipleTabManager = () => ({});
const newId = () => 'r' + Date.now().toString(36) + 'x' + (++n).toString(36);
export const collection = (a, ...segs) => ({ path: segs.join('/'), col: true });
export const doc = (a, ...segs) => {
  const path = a.col ? `${a.path}/${segs[0] || newId()}` : segs.join('/');
  return { path, id: path.split('/').pop() };
};
export const where = (...a) => {
  if (a[1] !== '==') throw fail('unimplemented', `The robots' Firebase stand-in only knows where(…, '==', …)`);
  return { where: a };
};
export const orderBy = (f, dir) => ({ order: [f, dir] });
export const limit = k => ({ limit: k });
export const query = (c, ...parts) => ({ ...c, parts: [...(c.parts || []), ...parts] });
export const getDoc = async r => docSnap(r.path);
export const getDocs = async q => run(q);
export const onSnapshot = (ref, cb) => {
  const s = { ref, cb, sig: null };
  subs.add(s);
  setTimeout(() => {
    if (!subs.has(s) || s.sig !== null) return;
    const a = answer(ref);
    s.sig = JSON.stringify(ref.col ? a.docs.map(d => [d.id, d.data()]) : a.data());
    cb(a);
  }, 0);
  return () => subs.delete(s);
};
export const setDoc = async (r, d, o = {}) => (put(r, d, { merge: !!o.merge }), changed());
export const updateDoc = async (r, d) => {
  if (!store.has(r.path)) throw fail('not-found', `No document to update: ${r.path}`);
  put(r, d, { dotted: true });
  changed();
};
export const addDoc = async (c, d) => {
  const r = doc(c);
  put(r, d);
  changed();
  return r;
};
export const deleteDoc = async r => (store.delete(r.path), changed());
export const runTransaction = async (fs, f) => {
  const writes = [];
  const r = await f({
    get: getDoc,
    set: (ref, d, o = {}) => writes.push(() => put(ref, d, { merge: !!o.merge })),
    update: (ref, d) => writes.push(() => put(ref, d, { dotted: true })),
    delete: ref => writes.push(() => store.delete(ref.path)),
  });
  writes.forEach(w => w());
  changed();
  return r;
};
export const serverTimestamp = () => ({ __op: 'now' });
export const deleteField = () => ({ __op: 'del' });
export const increment = v => ({ __op: 'inc', v });
export const arrayUnion = (...v) => ({ __op: 'union', v });
export const arrayRemove = (...v) => ({ __op: 'remove', v });
