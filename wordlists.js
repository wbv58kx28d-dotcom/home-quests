// Home Quests: family word lists (docs/plans/17-bestiary-words-reactions.md). Behind flag('wordlists').
// A grown-up types words (a school spelling list) and riddles in Admin; Word forge and Lore riddle use them
// through the MG_FAM hooks in battle.js. Saved in meta/settings as famWords and famRiddles.
import { doc, setDoc } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';
import { adminCard, feature, flag, fs, isOwner, setSettings, settings, toast } from './core.js';
import {
  RIDDLES_MAX,
  WORDS_MAX,
  famRiddles,
  famWords,
  parseRiddles,
  riddlesSaved,
  parseWords,
  riddlesText,
  wordLevel,
  wordsSaved,
  wordsText,
} from './words-rules.js';

const on_ = () => flag('wordlists');
// the games remember what they have shown by position in a list, so hand them the same arrays until the
// saved lists change
let cache = { w: null, r: null, words: {}, riddles: [] };
function lists() {
  if (cache.w !== settings.famWords || cache.r !== settings.famRiddles) {
    const words = { easy: [], medium: [], hard: [] };
    for (const w of famWords(settings.famWords)) words[wordLevel(w[0])].push(w);
    cache = { w: settings.famWords, r: settings.famRiddles, words, riddles: famRiddles(settings.famRiddles) };
  }
  return cache;
}

function renderAdmin(body) {
  // drawn again only when the saved lists change (settings can arrive after the first draw), and never while
  // a grown-up is typing in it
  const key = JSON.stringify([settings.famWords || [], settings.famRiddles || []]);
  if (body.dataset.drawn === key || body.contains(document.activeElement)) return;
  body.dataset.drawn = key;
  body.innerHTML = `<p class="sub">Words for Word forge and riddles for Lore riddle, mixed in with the game's own. Turn on "Family word lists" under Features to use them.</p>
    <label class="sub" for="famWordsBox">Words: one a line, as “word, clue”. The clue is optional. Letters only, 3 to 10 long. Up to ${WORDS_MAX}.</label>
    <textarea id="famWordsBox" rows="6" spellcheck="false" placeholder="because, The reason why\nfriend\nschool, Where you learn">${wordsText(settings.famWords).replace(/</g, '&lt;')}</textarea>
    <label class="sub" for="famRiddlesBox">Riddles: one a line, as “question | right answer | wrong | wrong”. Up to ${RIDDLES_MAX}.</label>
    <textarea id="famRiddlesBox" rows="4" spellcheck="false" placeholder="What is our dog called? | Biscuit | Rex | Waffle">${riddlesText(settings.famRiddles).replace(/</g, '&lt;')}</textarea>
    <div class="row"><button class="go" id="famWordsSave">Save words and riddles</button><span class="sub" id="famWordsMsg" role="status"></span></div>`;
}
function saveLists() {
  if (!isOwner) return;
  const w = parseWords(document.getElementById('famWordsBox').value),
    r = parseRiddles(document.getElementById('famRiddlesBox').value);
  setSettings({ ...settings, famWords: wordsSaved(w.list), famRiddles: riddlesSaved(r.list) });
  setDoc(doc(fs, 'meta', 'settings'), settings).catch(err => toast('Could not save: ' + err.message));
  const skip = w.skipped + r.skipped,
    over = w.over + r.over;
  document.getElementById('famWordsMsg').textContent =
    `Saved ${w.list.length} word${w.list.length === 1 ? '' : 's'} and ${r.list.length} riddle${r.list.length === 1 ? '' : 's'}.` +
    (skip
      ? ` ${skip} line${skip === 1 ? '' : 's'} skipped (words: letters only, 3 to 10 long; riddles: a question, the answer and a wrong answer).`
      : '') +
    (over ? ` ${over} left out: the list is full.` : '');
  document.getElementById('famWordsBox').value = wordsText(w.list);
  document.getElementById('famRiddlesBox').value = riddlesText(r.list);
}

export function init() {
  feature('wordlists', 'Family word lists: your own words and riddles in the mini-games');
  MG_FAM.words = lv => (on_() ? lists().words[lv] || [] : []);
  MG_FAM.riddles = () => (on_() ? lists().riddles : []);
  adminCard('aWords', 'Family words and riddles', renderAdmin);
  document.addEventListener('click', e => {
    if (e.target.closest('#famWordsSave')) saveLists();
  });
}
