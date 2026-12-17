// Home Quests: family word lists (docs/plans/17-bestiary-words-reactions.md). Pure: no DOM, no Firebase, no globals.
// Words for Word forge and riddles for Lore riddle that a grown-up types in Admin; saved in meta/settings as
// famWords [[word, clue]] and famRiddles [[question, answer, wrong...]].
export const WORDS_MAX = 80,
  RIDDLES_MAX = 40;
export const NO_CLUE = 'A word from your list';
// the games write these into HTML and compare answers as plain text, so markup characters are dropped, not escaped
const clean = (s, max) =>
  String(s ?? '')
    .replace(/[<>&"`]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max);

// Word forge level by length: 3-4 easy, 5-6 medium, 7 and up hard
export const wordLevel = w => (w.length <= 4 ? 'easy' : w.length <= 6 ? 'medium' : 'hard');

// "word, clue" a line (also "word - clue", "word: clue", or the word alone). Letters only, 3 to 10 long.
// Returns {list: [[word, clue]], skipped: n, over: n} (over: good lines past the limit).
export function parseWords(text) {
  const list = [],
    seen = new Set();
  let skipped = 0,
    over = 0;
  for (const raw of String(text || '').split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    const m = line.match(/^([^\s,:;\-–—]+)\s*(?:[,:;\-–—]\s*(.*))?$/) || line.match(/^(\S+)\s+(.*)$/);
    const word = (m ? m[1] : '').toLowerCase();
    if (!/^[a-z]{3,10}$/.test(word)) {
      skipped++;
      continue;
    }
    if (seen.has(word)) continue;
    if (list.length >= WORDS_MAX) {
      over++;
      continue;
    }
    seen.add(word);
    list.push([word, clean(m[2], 60) || NO_CLUE]);
  }
  return { list, skipped, over };
}
// "question | right answer | wrong | wrong | wrong": one to three wrong answers, all different
export function parseRiddles(text) {
  const list = [];
  let skipped = 0,
    over = 0;
  for (const raw of String(text || '').split(/\r?\n/)) {
    if (!raw.trim()) continue;
    const [q, ...ans] = raw.split('|').map((p, i) => clean(p, i ? 40 : 140));
    const opts = [...new Set(ans.filter(Boolean))].slice(0, 4);
    if (!q || opts.length < 2 || opts[0] !== ans[0]) {
      skipped++;
      continue;
    }
    if (list.length >= RIDDLES_MAX) {
      over++;
      continue;
    }
    list.push([q, ...opts]);
  }
  return { list, skipped, over };
}
// what is saved, made safe to use: anything not shaped right is dropped (settings can be edited by hand)
// Firestore can't hold an array inside an array, so meta/settings keeps each one as its line of text
// ("word, clue", "question | answer | wrong"); a [word, clue] pair is still read the same way.
const wordPair = w => (typeof w === 'string' ? parseWords(w).list[0] || [] : w);
const riddleRow = r => (typeof r === 'string' ? r.split('|') : r);
export const famWords = saved =>
  (Array.isArray(saved) ? saved : [])
    .map(wordPair)
    .filter(w => Array.isArray(w) && typeof w[0] === 'string' && /^[a-z]{3,10}$/.test(w[0]))
    .slice(0, WORDS_MAX)
    .map(w => [w[0], clean(w[1], 60) || NO_CLUE]);
export const famRiddles = saved =>
  (Array.isArray(saved) ? saved : [])
    .map(riddleRow)
    .map(r => (Array.isArray(r) ? r.map((p, i) => clean(p, i ? 40 : 140)).filter(Boolean) : []))
    .filter(r => r.length >= 3 && r.length <= 5)
    .slice(0, RIDDLES_MAX);
// back to the text in the boxes
export const wordsText = list =>
  famWords(list)
    .map(([w, c]) => (c === NO_CLUE ? w : `${w}, ${c}`))
    .join('\n');
export const riddlesText = list =>
  famRiddles(list)
    .map(r => r.join(' | '))
    .join('\n');
// what goes into meta/settings: one string a word or riddle (no nested arrays)
export const wordsSaved = list => wordsText(list).split('\n').filter(Boolean);
export const riddlesSaved = list => riddlesText(list).split('\n').filter(Boolean);
