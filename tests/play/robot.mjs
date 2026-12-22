// A robot player. It only does what a person could: it looks for buttons that are showing and taps them, and a tap
// that something else on the screen swallows is written down as a problem.
import { DAD, MIA } from './family.mjs';

const GO_ON = ['#hsDone', '[data-fwpick="ranger"]', '[data-tour="next"]', '[data-tour="done"]'];
const CLOSERS = [
  '#rcOk',
  '[data-bclose]',
  '#petNameForm button[type="submit"], #petNameForm button:not([type])',
  '[data-petclose]',
  '[data-pclose]',
  '[data-sclose]',
  '[data-aclose]',
  '[data-homeclose]',
  '[data-cmclose]',
  '#ov.on [data-close]',
  '#town [data-close]',
  '[data-tclose]',
];

export class Robot {
  constructor(fam, id) {
    Object.assign(this, { fam, id, page: fam.page, kid: id === MIA, stuck: [], did: {} });
  }
  count(what, n = 1) {
    this.did[what] = (this.did[what] || 0) + n;
  }
  find(sel) {
    return this.page.locator(sel).filter({ visible: true });
  }
  async has(sel) {
    return !!(await this.first([sel]));
  }
  // which of these is showing (and can be pressed): one look at the page, since most looks find nothing
  first(sels, on = false) {
    return this.page.evaluate(
      ([sels, on]) =>
        sels.find(s =>
          [...document.querySelectorAll(s)].some(
            e => (!on || !e.disabled) && e.getClientRects().length && getComputedStyle(e).visibility === 'visible',
          ),
        ),
      [sels, on],
    );
  }
  // where to press the first one showing, and whether a finger there would really hit it
  aim(sel) {
    return this.page.evaluate(sel => {
      const el = [...document.querySelectorAll(sel)].find(
        e => !e.disabled && e.getClientRects().length && getComputedStyle(e).visibility === 'visible',
      );
      if (!el) return null;
      const mid = () => {
        const r = el.getBoundingClientRect(),
          x = r.x + r.width / 2,
          y = r.y + r.height / 2,
          top = document.elementFromPoint(x, y);
        return { x, y, free: !!top && (el.contains(top) || !!top.closest('label')?.contains(el)) };
      };
      let at = mid();
      if (!at.free) {
        el.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' });
        at = mid();
      }
      return at;
    }, sel);
  }
  // a reward chest opens over whatever is on the screen (plan 65): open it, then put it away
  async chest() {
    for (let i = 0; i < 8 && (await this.first(['#chest3d .go'])); i++) {
      if (!i) this.count('chests');
      const at = await this.aim('#chest3d .go');
      if (at?.free) await this.page.mouse.click(at.x, at.y);
      await this.fam.wait(1500);
    }
  }
  // tap the first one showing; false when there is none
  async tap(sel, ms = 700, waits = 0) {
    await this.chest();
    const at = await this.aim(sel);
    if (!at) return false;
    if (at.free) {
      await this.page.mouse.click(at.x, at.y);
      await this.fam.wait(ms);
      return true;
    }
    // something is in the way: Playwright's own click waits for it to move, and says what it is if it doesn't
    const b = this.find(sel).first();
    if (!(await b.isEnabled().catch(() => false))) return false;
    try {
      await b.click({ timeout: 1500 });
    } catch (e) {
      const by = /(<[^\n]*) intercepts pointer events/.exec(e.message);
      if (by && /id="toast"/.test(by[1]) && waits < 4) {
        this.count('taps under a message');
        await this.fam.wait(8000); // a person waits for the message to go
        return this.tap(sel, ms, waits + 1);
      }
      this.stuck.push(`${sel}: ${by ? 'covered by ' + by[1].slice(0, 120) : e.message.split('\n')[0]}`);
      return false;
    }
    await this.fam.wait(ms);
    return true;
  }
  async go(view) {
    await this.page.evaluate(v => (location.hash = v), view);
    await this.fam.wait(500);
  }
  state() {
    return this.page.evaluate(id => window.__play.store()['chars/' + id].state, this.id);
  }
  // the first-time cards: make your hero, pick a weapon, the tour
  async onboard() {
    for (let i = 0, quiet = 0; i < 40; i++) {
      const s = await this.first(GO_ON, true);
      if (s && (await this.tap(s))) quiet = 0;
      else if (++quiet > 2)
        return; // one card can take a moment to follow another
      else await this.fam.wait(1500);
    }
    this.stuck.push('the first-time cards never end');
  }
  async closeAll() {
    for (let i = 0, s; i < 12 && (s = await this.first(CLOSERS, true)); i++) if (!(await this.tap(s, 600))) return;
  }
  async signIn() {
    const want = this.kid ? 'Mia' : 'Robo Dad',
      name = () => this.page.locator('#name').textContent();
    for (let i = 0; i < 6; i++) {
      await this.onboard();
      await this.closeAll();
      const asked = await this.has('[data-whotile], #kidPinGo');
      if (!asked && (await name()) === want) return;
      if (await this.tap('#kidPinGo', 900)) continue;
      if (await this.tap(`[data-whotile="${this.id}"]`, 900)) continue;
      if (!this.kid && (await name()) === 'Mia') {
        await this.go('board');
        if (await this.tap('[data-who]', 900)) continue;
      }
      if (await this.has('#switchSel')) await this.find('#switchSel').selectOption(this.id);
      await this.fam.wait(900);
    }
    throw new Error(`could not sign in as ${want}: playing ${await name()}`);
  }
  // the quest box: tick everything, say how long, finish, and shut the rewards table
  async finishQuest() {
    if (!(await this.has('#moDone'))) return false;
    for (let i = 0; i < 60 && (await this.tap('#mo [data-o]:not(:disabled):not(:checked)', 50)); i++);
    if ((await this.has('#moMin')) && !+(await this.find('#moMin').inputValue())) await this.find('#moMin').fill('20');
    const ok = await this.tap('#moDone', 700);
    await this.closeAll();
    return ok;
  }
  async tabs() {
    const l = await this.page.locator('[data-qttab]').evaluateAll(e => e.map(x => x.dataset.qttab));
    return l.filter(t => t !== 'need');
  }
  // up to `per` quests under each tab of the board. Every tab is opened, whatever it holds.
  async realLife(per) {
    await this.go('board');
    for (const t of await this.tabs()) {
      if (!(await this.tap(`[data-qttab="${t}"]`))) continue;
      for (const id of await this.ids('rtfold')) {
        if (!(await this.has(`[data-rttick^="${id}|"]`))) await this.tap(`[data-rtfold="${id}"]`);
        while (await this.tap(`[data-rttick^="${id}|"]:not([disabled])`)) await this.closeAll();
        if (!(await this.has(`[data-rttick^="${id}|"]:not([disabled])`))) this.count('routines');
      }
      let n = 0;
      for (const kind of ['daily', 'fest', 'rep', 'readfree', 'step', 'pathgo', 'pathboss', 'iron', 'ironboss'])
        for (const id of await this.ids(kind)) {
          if (n >= per[t === 'daily' ? 'daily' : 'other']) break;
          if (!(await this.tap(`[data-${kind}="${id}"]`))) continue;
          if (await this.finishQuest()) {
            n++;
            this.count('quests');
          } else await this.closeAll();
        }
      if (t === 'offer' && (await this.tap('[data-accept]'))) this.count('offers taken');
      if (t === 'lesson') {
        const l = await this.ids('lesson');
        if (l.length) await this.lesson(l[(per.lesson || 0) % l.length]); // one a day, in turn
      }
    }
    await this.go('board');
    await this.tap('[data-qttab="daily"]');
    await this.thank();
    await this.closeAll();
  }
  // the ids of the buttons of one kind that are showing now
  ids(kind) {
    return this.find(`[data-${kind}]:not([disabled])`).evaluateAll(
      (e, k) => [...new Set(e.map(x => x.dataset[k]))],
      kind,
    );
  }
  // a lesson: sums are worked out, anything else is a guess
  async lesson(subject) {
    if (!(await this.tap(`[data-lesson="${subject}"]`))) return;
    for (let i = 0; i < 60; i++) {
      if (await this.has('[data-lgo="show"]')) break; // the result
      if (await this.tap('[data-lnext]', 200)) continue;
      const q = await this.page
          .locator('#mo .lessonq')
          .textContent({ timeout: 100 })
          .catch(() => ''),
        m = /(\d+) ([+−×÷]) (\d+) = \?/.exec(q);
      if (await this.has('[data-lcheck]')) {
        const [a, b] = m ? [+m[1], +m[3]] : [],
          say = m ? { '+': a + b, '−': a - b, '×': a * b, '÷': a / b }[m[2]] : (await this.ids('lkey'))[0];
        for (const k of String(say)) await this.tap(`[data-lkey="${k}"]`, 50);
        await this.tap('[data-lcheck]', 300);
      } else if (!(await this.tap('[data-lpick]', 300)) && !(await this.tap('[data-lgo]', 300))) break;
    }
    this.count((await this.has('[data-lgo="show"]')) ? 'lessons failed' : 'lessons');
    await this.closeAll();
  }
  async cook() {
    await this.go('recipes');
    if (!(await this.tap('[data-recipe]:not([data-recipe=""])')) || !(await this.tap('[data-cook]'))) return;
    if (await this.finishQuest()) this.count('meals');
    await this.closeAll();
  }
  // hers is on her board, a grown-up's is on the Family page
  async thank() {
    if (!this.kid) await this.go('family');
    if (!(await this.tap('[data-thank]'))) return;
    await this.tap('[data-thankto]', 200);
    await this.tap('[data-thankwhy]', 200);
    if (await this.tap('#thankSend')) this.count('thanks');
    await this.closeAll();
  }
  // a mini-game: pairs are matched, a question gets half its wrong answers crossed out and then a guess
  async miniGame() {
    const head = await this.find('.mghead').first().textContent();
    const cards = await this.find('.mgcard').evaluateAll(c => c.map(x => x.querySelector('.face').innerHTML));
    if (cards.length) {
      const by = {};
      cards.forEach((c, i) => (by[c] = by[c] || []).push(i));
      for (const pair of Object.values(by)) for (const i of pair) await this.tap(`.mgcard[data-i="${i}"]`, 80);
    } else {
      await this.page.evaluate('typeof mgBoost !== "undefined" && mgBoost.hint && mgBoost.hint()');
      await this.tap('.mgopts button:not([disabled])', 100);
      await this.tap('.mgcalm .orb', 100); // Calm focus waits for the first press
    }
    // the rest are left to run out
    for (let i = 0; i < 12; i++) {
      await this.fam.wait(5000);
      if (!(await this.has('.mgtime')) || (await this.find('.mghead').first().textContent()) !== head) return;
    }
  }
  async fight() {
    const hp = () =>
      this.page.evaluate(() => ['bHeroTxt', 'bFoeTxt'].map(i => document.getElementById(i)?.textContent).join(' to '));
    for (let i = 0, still = 0, was = ''; i < 400 && still < 60; i++) {
      const now = await hp();
      still = now === was ? still + 1 : 0;
      was = now;
      if (await this.has('[data-bclose]')) {
        this.count((await this.has('.bres.win')) ? 'wins' : 'losses');
        await this.closeAll();
        return;
      }
      if (await this.has('#rnGrid')) {
        await this.runes();
        continue;
      }
      if (await this.tap('[data-btier]:not([disabled])')) continue;
      if (await this.tap('[data-bel]:not([data-bel=""]):not([disabled])')) continue;
      if (await this.has('.mgtime, .mgcalm, .mgopts')) await this.miniGame();
      else if (!(await this.has('[data-bflee]'))) return;
      else await this.fam.wait(1500);
    }
    this.stuck.push(`a fight that never ends, at ${await hp()} HP`);
    await this.tap('[data-bflee]');
  }
  // the rune board: drag through the longest run of one kind it finds
  async runes() {
    const cells = await this.page.locator('#rnGrid > .rnc').evaluateAll(e =>
        e.map(x => {
          const r = x.getBoundingClientRect();
          const no = x.classList.contains('m-frost') || x.classList.contains('e-ash'); // frozen or burnt
          return { k: no ? '' : (x.dataset.k || '').split(':')[0], x: r.x + r.width / 2, y: r.y + r.height / 2 };
        }),
      ),
      side = Math.round(Math.sqrt(cells.length)),
      near = (a, b) =>
        a !== b && Math.abs((a % side) - (b % side)) < 2 && Math.abs(Math.floor(a / side) - Math.floor(b / side)) < 2;
    let best = [];
    const grow = ch => {
      if (ch.length > best.length) best = ch;
      if (best.length >= 7) return;
      const last = ch[ch.length - 1];
      cells.forEach((c, i) => c.k === cells[last].k && near(last, i) && !ch.includes(i) && grow([...ch, i]));
    };
    cells.forEach((c, i) => c.k && grow([i]));
    const m = this.page.mouse;
    await m.move(cells[best[0]].x, cells[best[0]].y);
    await m.down();
    for (const i of best.slice(1)) await m.move(cells[i].x, cells[i].y);
    await m.up();
    await this.fam.wait(1500);
    await this.fam.wait(1500);
  }
  async adventure() {
    await this.go('map');
    const s = await this.state();
    if (!s.map.to) {
      const next = await this.ids('setout'),
        fresh = next.find(p => !s.map.visited.includes(p));
      if (fresh && (await this.tap(`[data-setout="${fresh}"]`, 1200))) this.count('trips');
      await this.closeAll();
    }
    if (await this.tap('[data-pact]', 900)) {
      if (await this.has('.mghead')) await this.miniGame();
      await this.closeAll();
      this.count('places');
    }
    if (await this.tap('[data-town]', 900)) {
      this.count('towns');
      await this.closeAll();
      await this.go('map');
    }
    await this.go('battlehub');
    for (const b of ['[data-raidfight]', '[data-elite]', '[data-hunt]', '[data-fight]', '[data-tower]'])
      if (await this.tap(b, 900)) await this.fight();
  }
  // from the sound in the hedgerow to a grown pet: whatever the Pets screen offers next
  async pets() {
    await this.go('pets');
    for (const b of ['petcoax', 'petlook', 'pethatch', 'petgrow', 'petabil', 'pettreat', 'petplay', 'pettrick']) {
      if (!(await this.tap(`[data-${b}]`, 1500))) continue;
      if (b === 'petlook') await this.tap('[data-petpick]', 1500);
      if (b === 'petgrow') await this.tap('[data-petpal]', 1500); // new colours, free this once
      if (b === 'petabil') await this.tap('[data-petlearn]', 1500);
      if (await this.has('.mghead')) await this.miniGame();
      this.count(b === 'pethatch' ? 'pets hatched' : 'pet care');
      await this.closeAll();
    }
  }
  // buy the dearest treat within reach once there are Stars to spare
  async treasure() {
    await this.go('treasure');
    if (await this.tap('#potShop [data-potgive="1"]')) this.count('gifts');
    await this.closeAll();
    const buys = (await this.ids('arm')).filter(x => x.startsWith('buy:'));
    if (!buys.length || (await this.state()).stars < 20) return;
    const b = `[data-arm="${buys[buys.length - 1]}"]`;
    if ((await this.tap(b, 200)) && (await this.tap(b))) this.count('treats');
    await this.closeAll();
  }
  async inbox() {
    await this.go('treasure');
    await this.tap('[data-askall]', 900);
    if ((await this.tap('#inbox [data-potdone]', 300)) && (await this.tap('#inbox [data-potdone]')))
      this.count('pots handed over');
    for (let i = 0; i < 60 && (await this.tap('[data-askgive]', 300)); i++);
    this.count('inbox');
  }
  // a chore monster for a hero who has none: three hits, any of the first jobs on their board
  async choreMonster(id) {
    await this.go('boards');
    if (!(await this.tap(`[data-qbhero="${id}"]`))) return;
    await this.tap('#cmCard:not([open]) summary', 300);
    if (!(await this.tap('#cmCard [data-cmmake]:not([disabled])', 300))) return;
    for (let i = 0; i < 4; i++) await this.tap('#cmCard [data-cmjob]:not(:checked)', 100);
    await this.find('#cmCard [name="hits"]').fill('3');
    if (await this.tap('#cmCard form .go')) this.count('monsters made');
  }
  async look() {
    for (const v of ['family', 'character', 'treasure', ...(this.kid ? [] : ['boards', 'creator', 'admin'])])
      await this.go(v);
    // the family needs something to save for: the grown-up picks it in Admin, and the next one after that
    if (!this.kid) {
      const started = await this.page.evaluate(() => {
        const name = document.getElementById('potName');
        if (!name || name.value) return false;
        name.value = 'Movie night';
        document.getElementById('potGoal').value = 40;
        name.form.requestSubmit();
        return true;
      });
      if (started) this.count('pots');
      await this.fam.wait(500);
      for (const id of [MIA, DAD]) await this.choreMonster(id);
    }
  }
}
export { DAD, MIA };
