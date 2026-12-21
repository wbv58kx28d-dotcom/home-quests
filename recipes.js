// Home Quests: the family recipe book (stream H, wave 3, docs/plans/08e-recipe-book.md). Behind flag('recipes').
// Real dishes with fantasy names in the `recipes` collection. "Cook this" is a Cooking quest in the usual quest
// dialog: ingredients to gather and steps to tick, minutes = prep + cook. state.cooked counts cooks per recipe.
import { addDoc, collection, doc, updateDoc } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js';
import { color, stateDefaults } from './rules.js';
import { $, esc } from './util.js';
import {
  CNAME,
  addView,
  award,
  emit,
  feature,
  flag,
  fs,
  isKid,
  isOwner,
  listen,
  loaded,
  me,
  onRender,
  profile,
  render,
  setHTML,
  stars,
  state,
  toast,
} from './core.js';
import { mo, openQuest } from './board.js';
import { helpLine, kitchenOn, sendHelp } from './kitchenhelp.js';
import {
  DISH_PICS,
  FIRST_COOK_XP,
  SIGNATURE_AT,
  bookOf,
  cookDone,
  kidCanHelp,
  recipeFrom,
  recipeMin,
} from './recipes-rules.js';

const on_ = () => flag('recipes');
let view = null,
  own = {},
  openId = '',
  adding = false;
const book = () => bookOf(Object.values(own).sort((a, b) => (+a.at || 0) - (+b.at || 0)));
const find = id => book().find(r => r.id === id);
// for cook mode and the shopping list (cookmode.js, shoplist.js)
export { book, find as findRecipe };
const pic = (r, sz) =>
  `<img class="pix rpic" src="art/kid/r-${DISH_PICS[r.pic] ? r.pic : 'dinner'}.png" alt="" width="${sz}" height="${sz}">`;
const mark = (kid, sz = 20) =>
  `<img class="pix" src="art/kid/${kid ? 'helper' : 'grownup'}.png" alt="${kid ? 'A helper can do this' : 'A grown-up does this'}" width="${sz}" height="${sz}">`;
const canEdit = r => !r.example && !isKid() && (r.uid === me.uid || isOwner);

function cardHtml(r) {
  const [c] = color(r.diff, state.skill.cook);
  const n = state.cooked?.[r.id] || 0;
  return `<button class="rcard${openId === r.id ? ' on' : ''}" data-recipe="${esc(r.id)}">${pic(r, 64)}<span class="rtxt"><b>${esc(r.fn || r.n)}</b>${r.fn ? `<span class="rreal">${esc(r.n)}</span>` : ''}<span class="mt"><span class="dot c-${c}" role="img" aria-label="${CNAME[c]} skill-up"></span>${recipeMin(r)} min${kidCanHelp(r) ? ` · ${mark(true, 16)} helper steps` : ''}${n >= SIGNATURE_AT ? ' · Signature dish' : n ? ` · cooked ${n}×` : ' · new'}${r.example ? ' · example' : ''}</span></span></button>`;
}
function detailHtml(r) {
  return `<div class="card rdetail"><header>${pic(r, 40)}<h2>${esc(r.fn || r.n)}</h2><button class="ghost mini" data-recipe="">Close</button></header><div class="body">
  ${r.fn ? `<p class="rreal">${esc(r.n)}</p>` : ''}${r.blurb ? `<p class="sub">${esc(r.blurb)}</p>` : ''}
  <p class="sub">Prep ${+r.prep || 0} min · cook ${+r.cook || 0} min${r.by ? ` · added by ${esc(r.by)}` : ''}</p>
  ${r.ings?.length ? `<h3>You need</h3><ul class="rings">${r.ings.map(i => `<li>${esc(i)}</li>`).join('')}</ul>` : ''}
  <h3>Steps</h3><ol class="rsteps">${r.steps.map(s => `<li>${mark(!!s.kid)}<span>${esc(s.t)}</span></li>`).join('')}</ol>
  <p class="sub">${mark(true, 16)} a helper can do this · ${mark(false, 16)} a grown-up does this (hot or sharp)</p>
  ${helpLine()}
  <div class="row">${flag('cookmode') ? `<button class="big" data-cookstart="${esc(r.id)}">Start cooking</button><button class="ghost" data-cook="${esc(r.id)}">I already cooked it</button>` : `<button class="big" data-cook="${esc(r.id)}">Cook this</button>`}${canEdit(r) ? `<button class="ghost" data-recipegone="${esc(r.id)}">Remove</button>` : ''}</div></div></div>`;
}
const formHtml =
  () => `<div class="card"><header><h2>Add a family recipe</h2><button class="ghost mini" data-recipeadd="0">Close</button></header><div class="body"><form id="recipeForm" class="rform">
  <label>What the family calls it<input name="n" maxlength="80" placeholder="Grandma's chili" required></label>
  <label>Its name in the game (if you like)<input name="fn" maxlength="80" placeholder="Dragon-Fire Chili"></label>
  <label>A line of story (if you like)<input name="blurb" maxlength="200" placeholder="Simmered over embers from the Ember Rift."></label>
  <div class="row"><label>Picture<select name="pic">${Object.entries(DISH_PICS)
    .map(([k, l]) => `<option value="${k}"${k === 'dinner' ? ' selected' : ''}>${l}</option>`)
    .join('')}</select></label>
  <label>Prep min<input name="prep" type="number" min="0" max="240" value="10"></label>
  <label>Cook min<input name="cook" type="number" min="0" max="480" value="20"></label>
  <label>Difficulty 1 to 100<input name="diff" type="number" min="1" max="100" value="10"></label></div>
  <label>Ingredients, one per line<textarea name="ings" rows="5" placeholder="2 cans of beans&#10;1 onion"></textarea></label>
  <label>Steps, one per line. Start a line with * if a child helper can do it<textarea name="steps" rows="6" placeholder="* Wash the beans&#10;Chop the onion&#10;* Stir it all together" required></textarea></label>
  <button class="go">Save the recipe</button></form></div></div>`;

function renderBook() {
  const link = document.querySelector('#nav a[href="#recipes"]');
  if (link) link.hidden = !on_();
  if (!view) return;
  if (!on_()) {
    // keep #recipeBox and #shopBox in place: the switch can turn on while the app is open
    setHTML(
      'recipeBox',
      '<div class="card"><div class="body"><p class="sub">The recipe book isn\'t switched on yet.</p></div></div>',
    );
    return;
  }
  const list = book(),
    r = find(openId);
  setHTML(
    'recipeBox',
    `<div class="card"><header><img class="pix" src="art/kid/recipebook.png" alt="" width="32" height="32"><h2>Family recipe book</h2>${isKid() || adding ? '' : '<button class="ghost mini" data-recipeadd="1">Add a recipe</button>'}</header><div class="body"><div class="scenebanner"><img class="pix" src="art/town/kitchen.png" alt=""></div><p class="sub">Real dishes from your kitchen. Cooking one is a Cooking quest: the dot shows if it will teach you something new.</p><div class="rgrid">${list.map(cardHtml).join('')}</div></div></div>${adding ? formHtml() : ''}${r ? detailHtml(r) : ''}`,
  );
}
// The Cooking quest for a recipe. allTicked: cook mode has walked through every step, so the boxes start ticked.
export function cook(id, allTicked) {
  const r = find(id);
  if (!r) return;
  const min = recipeMin(r);
  openQuest({
    title: r.fn || r.n,
    icon: 'cook',
    col: PROF.cook.c,
    sections: [
      ...(r.ings?.length ? [['Gather', r.ings.map(i => [i])]] : []),
      ['Cook', r.steps.map(s => [s.t, s.kid ? 'a helper can do this' : ''])],
    ],
    min,
    onDone: q => {
      const c = cookDone(state.cooked, r.id);
      award({
        xp: q.xp + (c.first ? FIRST_COOK_XP : 0),
        prof: 'cook',
        diff: r.diff,
        txt: `Cooked ${r.n}${c.first ? ' for the first time' : ''}`,
        party: q.p,
        solo: kitchenOn(),
        stars: stars('recipe'),
      });
      sendHelp(r, q.p);
      emit('cook', { id: r.id, n: c.count });
      if (c.signature) toast(`${r.n} is now a Signature dish: cooked ${SIGNATURE_AT} times!`);
    },
  });
  if (allTicked) {
    mo.querySelectorAll('[data-o]').forEach(c => (c.checked = true));
    mo.oninput?.();
  }
}
function addRecipe(f) {
  const d = Object.fromEntries(new FormData(f));
  const out = recipeFrom(d);
  if (out.error) return toast(out.error);
  addDoc(collection(fs, 'recipes'), { ...out.recipe, uid: me.uid, by: profile.name, gone: false, at: Date.now() })
    .then(() => {
      adding = false;
      toast(`${out.recipe.n} is in the book`);
      render();
    })
    .catch(err => toast('Could not save the recipe: ' + (err.code || 'error')));
}

// side effects (event listeners, first draw), run by app.js in order
export function init() {
  stateDefaults({ cooked: {} });
  feature('recipes', 'The family recipe book: cook real dishes as Cooking quests');
  view = addView('recipes', 'Recipe book');
  view.innerHTML = '<div id="recipeBox"></div><div id="shopBox"></div>';
  onRender(renderBook);
  listen(
    'the recipe book',
    () => collection(fs, 'recipes'),
    s => {
      own = {};
      s.docs.forEach(d => {
        const r = { ...d.data(), id: d.id };
        if (!r.gone) own[d.id] = r;
      });
      render();
    },
  );
  document.addEventListener('click', e => {
    if (!loaded || !on_()) return;
    const c = e.target.closest('[data-cook]');
    if (c) return cook(c.dataset.cook);
    const a = e.target.closest('[data-recipeadd]');
    if (a) {
      adding = a.dataset.recipeadd === '1' && !isKid();
      return render();
    }
    const g = e.target.closest('[data-recipegone]');
    if (g) {
      const r = find(g.dataset.recipegone);
      if (!r || !canEdit(r)) return;
      openId = '';
      return updateDoc(doc(fs, 'recipes', r.id), { gone: true })
        .then(() => toast(`${r.n} is out of the book`))
        .catch(err => toast('Could not remove it: ' + (err.code || 'error')));
    }
    const b = e.target.closest('[data-recipe]');
    if (b) {
      openId = b.dataset.recipe === openId ? '' : b.dataset.recipe;
      render();
      if (openId) document.querySelector('.rdetail')?.scrollIntoView({ block: 'nearest' });
    }
  });
  document.addEventListener('submit', e => {
    if (e.target.id !== 'recipeForm') return;
    e.preventDefault();
    if (loaded && on_() && !isKid()) addRecipe(e.target);
  });
}
