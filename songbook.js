// Home Quests: the Bardcraft songbook (docs/plans/24-real-life-bridges.md). Behind flag('songbook').
// A list like her books: the songs she is learning, practice logged in minutes against a song, "I can play
// it!", and performing it for the family as the boss. board.js draws songBlock() under the reading block and
// kid.js puts songKid() rows on the kid board.
import { color, stateDefaults } from './rules.js';
import { $, esc } from './util.js';
import { CNAME, award, feature, flag, gameDay, loaded, now, render, save, stars, state, toast } from './core.js';
import { armAction, armBtn, openQuest } from './board.js';
import {
  SONG_INSTRUMENTS,
  SONG_LEVELS,
  SONG_MIN,
  SONG_STATUS,
  songDiff,
  songLog,
  songNew,
  songNext,
  songStar,
  songbook,
} from './songbook-rules.js';

const on_ = () => flag('songbook') && Array.isArray(state.songs);
// pictures (art/kid/song-<name>.png, docs/ART-REQUESTS-REALLIFE.md section 7): one per status, the book, practise
const PIC = { learn: 'song-learn', can: 'song-can', perf: 'song-perf' };
const pic = (name, cls = 'songic', px = 28) =>
  `<img class="pix ${cls}" src="art/kid/${name}.png" alt="" width="${px}" height="${px}">`;
const find = id => state.songs.find(s => s.id === id);
const hours = m => (m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m} min`);

function row(s) {
  const diff = songDiff(s, state.skill.bard);
  const [c] = color(diff, state.skill.bard);
  const next = songNext(s);
  const star = stars('song');
  const meta =
    `${esc(s.inst)} · ${SONG_STATUS[s.st]} · ${hours(+s.min || 0)} in ${+s.n || 0} session${s.n === 1 ? '' : 's'}` +
    (star ? ` · ${star} ★ for the day's first practice` : '');
  const step =
    next === 'can'
      ? `<button data-songcan="${esc(s.id)}">I can play it!</button>`
      : next === 'perf'
        ? `<button class="go" data-songperf="${esc(s.id)}">Perform it</button>`
        : '';
  return `<div class="q">${pic(PIC[s.st] || PIC.learn)}<div><div class="nm"><span class="dot c-${c}" role="img" aria-label="${CNAME[c]} skill-up"></span>${esc(s.t)}</div><div class="mt">${meta}</div></div><div style="display:grid;gap:6px"><button data-song="${esc(s.id)}">Practise</button>${step}${armBtn('songdel:' + s.id, 'Remove', 'Tap again to remove')}</div></div>`;
}
// the block on the board's "Your quests" card; '' while the switch is off
export function songBlock() {
  if (!on_()) return '';
  const B = songbook(state.songs);
  const shelf = B.done.length
    ? `<details class="shelf"><summary>Performed: ${B.done.length} song${B.done.length === 1 ? '' : 's'}</summary>${B.done
        .map(
          s =>
            `<div class="mt songdone">${pic(PIC.perf, 'songsm', 20)} ${esc(s.t)} · ${esc(s.inst)} · ${hours(+s.min || 0)} of practice</div>`,
        )
        .join('')}</details>`
    : '';
  const form = B.full
    ? ''
    : `<form id="songForm" class="row" style="margin-top:8px"><label style="flex:3 1 160px">Add a song<input id="sgT" maxlength="60" placeholder="Song" required></label><label style="flex:2 1 110px">Instrument<input id="sgI" maxlength="24" list="sgInst" placeholder="Piano"><datalist id="sgInst">${SONG_INSTRUMENTS.map(i => `<option value="${i}">`).join('')}</datalist></label><label style="flex:1 1 110px">For you it's<select id="sgL">${Object.entries(
        SONG_LEVELS,
      )
        .map(([k, l]) => `<option value="${k}"${k === 'right' ? ' selected' : ''}>${l}</option>`)
        .join('')}</select></label><button>Add song</button></form>`;
  return `<div class="sect songsect">${pic('song-book', 'songsm', 24)}Bardcraft: songbook${B.minutes ? ` · ${hours(B.minutes)} practised` : ''}</div>${B.open.map(row).join('') || '<p class="sub">Add a song you are learning, then log your practice on it.</p>'}${shelf}${form}`;
}
// rows for the kid board: the songs she is learning (two at most), each opens Practise
export function songKid() {
  if (!on_()) return '';
  return songbook(state.songs)
    .open.slice(0, 2)
    .map(
      s =>
        `<button type="button" class="krow" data-song="${esc(s.id)}">${pic('song-practise', 'kidpic', 64)}<span class="kt"><span class="kn">Practise ${esc(s.t)}</span><span class="km">${esc(s.inst)}${songNext(s) === 'perf' ? ' · ready to perform!' : ''}</span></span><span class="kbtn" aria-hidden="true">♪</span></button>`,
    )
    .join('');
}

function practise(id) {
  const s = find(id);
  if (!s) return;
  openQuest({
    type: 'song',
    title: s.t,
    icon: 'bard',
    col: PROF.bard.c,
    sections: [
      ['Practice session', [[`Practise on the ${s.inst.toLowerCase()}`, '', 'Say how long you played below.']]],
    ],
    min: SONG_MIN.start,
    askMin: SONG_MIN,
    onDone: r => {
      const song = find(id);
      if (!song) return;
      songLog(song, r.min);
      const st = songStar(stars('song'), state.songDay, gameDay());
      if (st) state.songDay = gameDay();
      award({
        xp: r.xp,
        prof: 'bard',
        diff: songDiff(song, state.skill.bard),
        txt: `Practised ${song.t} for ${r.min} minutes`,
        party: r.p,
        stars: st,
      });
    },
  });
}
function perform(id) {
  const s = find(id);
  if (!s || songNext(s) !== 'perf') return;
  openQuest({
    title: 'Boss: perform ' + s.t,
    icon: 'boss',
    col: '#e05656',
    sections: [['Perform it for the family', [['Play it from start to finish'], ['Someone listened']]]],
    min: 10,
    boss: 1,
    party: true,
    onDone: r => {
      const song = find(id);
      if (!song) return;
      song.st = 'perf';
      song.fin = now();
      award({
        xp: r.xp,
        prof: 'bard',
        diff: songDiff(song, state.skill.bard),
        txt: `Boss defeated: performed ${song.t}`,
        party: r.p,
        boss: true,
        stars: stars('song-done'),
      });
    },
  });
}

export function init() {
  stateDefaults({ songs: [], songDay: '' });
  feature('songbook', 'Songbook: the songs you are learning, practice in minutes, performing as the boss');
  armAction('songdel', id => {
    const s = find(id);
    state.songs = state.songs.filter(x => x.id !== id);
    toast(s ? `Removed ${s.t}. Practice already logged keeps its XP.` : 'Removed');
  });
  document.addEventListener('click', e => {
    const t = e.target.closest('button');
    if (!t || !loaded || !on_()) return;
    const D = t.dataset;
    if (D.song) practise(D.song);
    else if (D.songperf) perform(D.songperf);
    else if (D.songcan) {
      const s = find(D.songcan);
      if (!s || songNext(s) !== 'can') return;
      s.st = 'can';
      save();
      render();
      toast(`You can play ${s.t}! Perform it for the family to beat the boss.`);
    }
  });
  document.addEventListener('submit', e => {
    if (e.target.id !== 'songForm') return;
    e.preventDefault();
    if (!loaded || !on_()) return;
    const s = songNew({ t: $('sgT').value, inst: $('sgI').value, lvl: $('sgL').value });
    if (!s || songbook(state.songs).full) return;
    document.activeElement?.blur();
    state.songs.push(s);
    save();
    render();
  });
}
