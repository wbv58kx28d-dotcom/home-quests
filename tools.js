// Home Quests: gathering tools (economy G5, docs/plans/68-tools-ferry-gems.md). Behind flag('tools'); of use with
// 'gather' on. An axe, a pick, a rod and a sickle, three tiers each. Tier 1 is in every Outfitter, tier 2 in the bigger
// towns' or made at Anvilhold, tier 3 only made there. Gathering uses the best one she owns by itself. The maths is in
// tools-rules.js. Nothing new is saved: a tool is an item id in state.inv.
import { esc } from './util.js';
import { feature, flag, labAct, labCard, settingDefaults, settings, state } from './core.js';
import { ico } from './town.js';
import { apf } from './travel.js';
import { recipeGate } from './craft.js';
import {
  TOOL_KINDS,
  TOOL_TIERS,
  toolAP,
  toolFor,
  toolId,
  toolItems,
  toolNeed,
  toolRecipes,
  toolTier,
} from './tools-rules.js';

export const toolsOn = () => flag('tools');
const step = () => Math.max(0, +(settings.toolStep ?? 0.5) || 0);
const matList = T => T.mats.map(k => (MATS[k] || k).toLowerCase()).join(', ');

// A gathering spot with her tool counted in: the same spot with its AP changed and
// tool: {kind, need, have, ok}. Unchanged with the switch off.
export function withTool(s) {
  const T = s && toolsOn() && toolFor(s.mat);
  if (!T) return s;
  const need = toolNeed(s),
    have = toolTier(state.inv, T.k);
  const ok = have >= need;
  // while it is shut the card shows the spot's own price: what the tool it asks for pays
  return { ...s, ap: ok ? toolAP(s.ap, need, have, step()) : s.ap, base: s.ap, tool: { kind: T.k, need, have, ok } };
}
const toolN = (kind, tier) => ITEMS[toolId(kind, tier)]?.n || kind;
const an = s => (/^[aeiou]/i.test(s) ? 'an ' : 'a ') + s;
// where to get a tool of this tier
const getIt = tier =>
  tier < 2
    ? `Any town's Outfitter has one for ${ITEMS[toolId('axe', 1)].price} gold.`
    : `Make one at the Forge in ${PLACE.anvil?.n || 'Anvilhold'}, or buy one from an Outfitter in a bigger town.`;
export const toolNeedTxt = t => `Needs ${an(toolN(t.kind, t.need))}. ${getIt(t.need)}`;
export const toolNeedShort = t => `needs ${an(toolN(t.kind, t.need))}`;
export const toolNeedHtml = t =>
  `<div class="needs"><div class="need">${ico(ITEMS[toolId(t.kind, t.need)].ic, 32)}<div><b>${esc(toolN(t.kind, t.need))}</b><br><span class="sub">${esc(getIt(t.need))}</span></div></div></div>`;
// one line on the Gather card: which tool is in use and what a better one would do
export function toolLine(s) {
  const t = s?.tool;
  if (!t) return '';
  if (!t.have)
    return `<p class="sub">Gathering by hand. With ${esc(an(toolN(t.kind, 1)))} it costs ${apf(toolAP(s.base, t.need, 1, step()))} AP each. ${esc(getIt(1))}</p>`;
  const better = t.have < TOOL_TIERS ? toolAP(s.base, t.need, t.have + 1, step()) : s.ap;
  return `<p class="sub gtool">${ico(ITEMS[toolId(t.kind, t.have)].ic, 24)}<span>Using your ${esc(toolN(t.kind, t.have))}.${better < s.ap ? ` ${esc(an(toolN(t.kind, t.have + 1)).replace(/^a/, 'A'))} makes it ${apf(better)} AP each.` : ''}</span></p>`;
}
// what a tool does, for a shop's row and a recipe's
export const toolWhat = x => {
  const T = TOOL_KINDS.find(k => k.k === x.tool);
  return `For ${matList(T)}${x.tt > 1 ? ` · ${apf(step() * (x.tt - 1))} AP less each` : ''}`;
};
// in a shop: she has this tool or a better one
export const toolHave = x => toolTier(state.inv, x.tool) >= x.tt;
// the Armoury's tool belt: the best of each kind, [{n, what, id}], id '' for none yet
export const toolBelt = () =>
  TOOL_KINDS.map(T => {
    const t = toolTier(state.inv, T.k);
    return {
      id: t ? toolId(T.k, t) : '',
      n: t ? toolN(T.k, t) : T.n[0].toUpperCase() + T.n.slice(1),
      what: matList(T),
    };
  });

export function init() {
  Object.assign(ITEMS, toolItems());
  Object.assign(CRAFT, toolRecipes(WORKSHOPS));
  feature(
    'tools',
    'Gathering tools: an axe, a pick, a rod and a sickle, each in three tiers (plan 68, needs Gathering)',
  );
  settingDefaults({ toolStep: 0.5 });
  // only the next tool of each kind is on the forge's list, so eight more rows don't bury the rest
  recipeGate(r => !r.tool || ITEMS[r.item].tt === toolTier(state.inv, r.tool) + 1);
  labCard(
    'Gathering tools',
    `<p class="sub">Turn on "Gathering tools" and "Gathering and the pack limit" under Features in this tab first.</p>
    <div class="row">${[0, 1, 2, 3].map(t => `<button class="ghost" data-labact="tools${t}">${t ? `Tier ${t} tools` : 'No tools'}</button>`).join('')}</div>`,
  );
  for (const t of [0, 1, 2, 3])
    labAct(`tools${t}`, labDo =>
      labDo(
        () => {
          state.inv = state.inv.filter(e => !ITEMS[e]?.tool);
          if (t) state.inv.push(...TOOL_KINDS.map(T => toolId(T.k, t)));
        },
        t ? `A tier ${t} tool of each kind` : 'All tools taken away',
      ),
    );
}
