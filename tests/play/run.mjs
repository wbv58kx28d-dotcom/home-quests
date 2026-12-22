// Plays the game for weeks and fails when something goes wrong (docs/plans/58-robot-players.md).
//   npm run play                      four weeks, on this copy of the site
//   npm run play -- --days 7          fewer days
//   npm run play -- --root ../old     another copy of the site
//   npm run play -- --shots out       a picture of each hero's board at the end of every day, and what is stored
import { mkdirSync, appendFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { ROOT, openFamily } from './family.mjs';
import { DAD, MIA, Robot } from './robot.mjs';
import { Ledger, potsIn, problemsIn, raidsIn } from './checks.mjs';

const arg = (n, d) => {
  const i = process.argv.indexOf('--' + n);
  return i < 0 ? d : process.argv[i + 1];
};
const DAYS = +arg('days', 28),
  SEED = +arg('seed', 1),
  SHOTS = arg('shots', ''),
  root = resolve(arg('root', ROOT));
if (SHOTS) mkdirSync(SHOTS, { recursive: true });

// What must have happened by the end. A robot that finds nothing to do is a failure too: the screens moved on
// without it, and it is no longer testing anything.
const MUST = {
  [MIA]: [
    'routines',
    'quests',
    'lessons',
    'thanks',
    'trips',
    'places',
    'towns',
    'wins',
    'pets hatched',
    'pet care',
    'meals',
    'treats',
    'gifts',
  ],
  [DAD]: [
    'routines',
    'quests',
    'thanks',
    'offers taken',
    'trips',
    'places',
    'towns',
    'wins',
    'meals',
    'treats',
    'gifts',
    'pots',
    'pots handed over',
    'monsters made',
    'inbox',
  ],
};
const PER_DAY = 5; // quests and routines each hero must get done in a day
const MUST_BY = 14; // days: a shorter run only checks the daily number

const fam = await openFamily({ root, start: new Date('2027-01-04T07:30:00'), seed: SEED });
const robots = [new Robot(fam, MIA), new Robot(fam, DAD)],
  ledger = new Ledger(),
  bad = [],
  t0 = Date.now();
let raids = [],
  monsters = {}; // chore monsters each hero has beaten
const say = (day, who, list) => {
  for (const p of [...new Set(list)]) {
    bad.push(`day ${day}, ${who}: ${p}`);
    console.log(`  ✗ ${who}: ${p}`);
  }
};
// the next time the clock shows h:30
const until = async h => {
  const ms = await fam.page.evaluate(h => {
    const d = new Date(),
      t = new Date(d);
    t.setHours(h, 30, 0, 0);
    if (t <= d) t.setDate(t.getDate() + 1);
    return t - d;
  }, h);
  await fam.wait(ms);
};
console.log(`Playing ${DAYS} days with ${fam.flags.length} switches on`);
play: for (let day = 1; day <= DAYS; day++) {
  await until(7);
  // every other day on a tablet
  await fam.page.setViewportSize(day % 2 ? { width: 412, height: 915 } : { width: 1024, height: 768 });
  for (const r of robots) {
    const who = r.kid ? 'Mia' : 'Robo Dad',
      before = { ...r.did };
    if (!r.kid) await until(18);
    try {
      await fam.load();
      await r.signIn();
      const a = await r.state();
      await r.realLife({ daily: 6, other: r.kid ? 2 : 1, lesson: day });
      if (day % 3 === 1) await r.cook();
      await r.adventure();
      await r.pets();
      await r.treasure();
      if (!r.kid) await r.inbox();
      await r.look();
      await fam.wait(9000); // the Undo time runs out
      const s = await r.state();
      ledger.add(await fam.store());
      const n = k => (r.did[k] || 0) - (before[k] || 0),
        done = n('quests') + n('routines');
      console.log(
        `day ${String(day).padStart(2)} ${who.padEnd(8)} ${String(done).padStart(2)} quests, ${n('wins')} wins, +${s.xp - a.xp} XP (${s.xp}), ${s.stars} Stars, ${Math.round(JSON.stringify(s).length / 1024)} KB, at ${s.map.at}`,
      );
      if (done < PER_DAY) say(day, who, [`only ${done} quests done: did the board change?`]);
      if (SHOTS) {
        await r.go('board');
        await fam.page.screenshot({ path: join(SHOTS, `day${String(day).padStart(2, '0')}-${r.id}.png`) });
      }
    } catch (e) {
      say(day, who, [`the robot stopped: ${e.message.split('\n')[0]}`]);
      await fam.page.screenshot({ path: join(SHOTS || '.', 'play-stopped.png') }).catch(() => {});
      break play;
    }
    say(day, who, r.stuck.splice(0));
  }
  // both heroes opened again: nothing may change by just looking
  await fam.load();
  await fam.wait(3000);
  const store = await fam.store();
  raids = raidsIn(store);
  monsters = Object.fromEntries([MIA, DAD].map(id => [id, store['chars/' + id].state.chmon?.wins || 0]));
  if (monsters[MIA] + monsters[DAD]) console.log(`       chore monsters beaten: ${JSON.stringify(monsters)}`);
  if (raids.length) {
    const r = raids[raids.length - 1];
    console.log(`       family raid ${r.wk}: ${Math.max(0, r.left)} of ${r.max} left, ${JSON.stringify(r.dmg)}`);
  }
  const pot = potsIn(store).at(-1);
  if (pot) console.log(`       family pot ${pot.no}: ${pot.total} of ${pot.goal}${pot.done ? ', handed over' : ''}`);
  if (SHOTS) writeFileSync(join(SHOTS, 'store.json'), JSON.stringify(store));
  say(day, 'everyone', [...fam.problems.splice(0), ...problemsIn(store), ...ledger.check(store)]);
  if (bad.length > 25) {
    console.log('Stopping: too much is wrong to go on.');
    break;
  }
}
if (DAYS >= MUST_BY && !bad.some(b => /robot stopped/.test(b)))
  for (const r of robots)
    for (const k of MUST[r.id]) if (!r.did[k]) say(DAYS, r.kid ? 'Mia' : 'Robo Dad', [`never once: ${k}`]);
if (DAYS >= MUST_BY && fam.flags.includes('raid') && !raids.some(r => r.left <= 0))
  say(DAYS, 'everyone', ['never beat a family raid boss']);
else if (DAYS >= MUST_BY && fam.flags.includes('raid') && !raids.some(r => Object.keys(r.fin || {}).length > 1))
  say(DAYS, 'everyone', ['never both won a raid’s finishing battle']);
if (DAYS >= MUST_BY && fam.flags.includes('chmon') && !(monsters[MIA] > 0))
  say(DAYS, 'Mia', ['never beat a chore monster']);
for (const r of robots) console.log(r.kid ? 'Mia     ' : 'Robo Dad', JSON.stringify(r.did));
await fam.close();
const end = bad.length ? `${bad.length} problems in ${DAYS} days of play` : `${DAYS} days of play, nothing wrong`;
console.log(`\n${end} (${Math.round((Date.now() - t0) / 1000)} s)`);
if (process.env.GITHUB_STEP_SUMMARY)
  appendFileSync(process.env.GITHUB_STEP_SUMMARY, `### Robot players\n${end}\n${bad.map(b => `- ${b}`).join('\n')}\n`);
process.exit(bad.length ? 1 : 0);
