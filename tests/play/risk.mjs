// Is a change risky enough for the robots to play it through? (docs/plans/61-robot-players.md)
//   node tests/play/risk.mjs origin/main        prints why, and "run=true" or "run=false" for the Checks workflow
// High risk is anything that can quietly go wrong over weeks: what gets paid, how the save is stored, and what
// happens when a day or a week turns over. Looks, words and new screens are not.
import { execFileSync } from 'node:child_process';
import { appendFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

// any change to the code in these counts
export const FILES = {
  'rules.js': 'the reward maths and save upgrades',
  'asks-rules.js': 'the record of approved requests',
  'treasure.js': 'approving, buying and refunding',
  'rewards-rules.js': 'the reward record',
  'together-rules.js': 'pay for quests done together',
  'week-rules.js': 'the week turning over',
  'chmon-rules.js': 'the Stars a chore monster pays, and its week',
};
// in the site's other files, only a changed line that does one of these
export const LINES = [
  [/\baward\(/, 'pays a reward'],
  [/\b(state|s|st)\.(stars|xp|gold)\s*([-+]=|=[^=])/, 'changes Stars, XP or gold'],
  [/\bSTATE_V\b|\bstateDefaults\(|\bmergeState\(/, 'changes what the save holds'],
  [/\.(day|week|wk) !== |\bstate\.(daily|good)\s*=[^=]|\bdayCheck\b/, 'decides when a new day or week starts'],
];

// diff: the output of `git diff -U0`. Returns the reasons, none when the change is low risk.
export function risks(diff) {
  const out = new Set();
  let file = '';
  for (const l of diff.split('\n')) {
    const f = /^diff --git a\/(\S+) b\//.exec(l);
    if (f) {
      file = f[1];
      if (file.startsWith('tests/play/')) out.add(`${file}: the robots themselves`);
      continue;
    }
    if (!/^[-+](?![-+]{2} )/.test(l) || !/^[^/]+\.js$/.test(file) || file.endsWith('.config.js')) continue;
    const code = l.slice(1).trim();
    if (!code || /^(\/\/|\/?\*)/.test(code)) continue;
    if (FILES[file]) out.add(`${file}: ${FILES[file]}`);
    else for (const [re, why] of LINES) if (re.test(code)) out.add(`${file}: a line that ${why}`);
  }
  return [...out];
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const diff = execFileSync('git', ['diff', '-U0', '--no-renames', `${process.argv[2] || 'origin/main'}...HEAD`], {
      encoding: 'utf8',
      maxBuffer: 1 << 29,
    }),
    why = risks(diff);
  console.log(
    why.length ? `High risk:\n${why.map(w => `- ${w}`).join('\n')}` : 'Low risk: the robots sit this one out',
  );
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `run=${why.length > 0}\n`);
}
