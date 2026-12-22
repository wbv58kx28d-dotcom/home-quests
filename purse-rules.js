// Home Quests: what the purse bar shows (plan 71). Pure: tests/plan71.test.js checks it.
const num = n => (Math.round((+n || 0) * 10) / 10).toLocaleString('en-US');

// The three things a player spends, in the order the bar shows them. pool: how much AP the hero can hold.
export function purseItems(state, pool) {
  const gold = num(state.gold),
    ap = num(state.map?.ap),
    stars = num(state.stars),
    full = (+state.map?.ap || 0) >= pool; // new AP count half from here on (travel-rules.js poolAdd)
  return [
    { k: 'g', pic: 'rw_gold', n: gold, say: `${gold} gold` },
    {
      k: 'a',
      pic: 'rw_ap',
      n: ap,
      of: num(pool),
      unit: 'AP',
      full,
      say: `${ap} of ${num(pool)} Action Points${full ? ', full' : ''}`,
    },
    { k: 's', pic: 'rw_star', n: stars, say: `${stars} ${stars === '1' ? 'Star' : 'Stars'}` },
  ];
}
export const purseHtml = items =>
  items
    .map(
      i =>
        `<span class="${i.k}${i.full ? ' full' : ''}" role="img" aria-label="${i.say}"><img class="pix" src="art/icons/${i.pic}.png" alt="" width="24" height="24"><b>${i.n}</b>${i.of ? `<small>/ ${i.of} ${i.unit}</small>` : ''}</span>`,
    )
    .join('');
