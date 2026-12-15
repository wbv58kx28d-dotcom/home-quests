// Pure game rules: no DOM, no Firebase, no globals. app.js imports these; tests/ checks them with node --test.
// Anything that needs world data (places, roads) takes it as an argument.

export const r1=n=>Math.round(n*10)/10;
// Level n needs 100·n XP; returns the level, XP into it and XP it needs
export const lvlFrom=xp=>{let l=1,need=100,acc=0;while(xp>=acc+need){acc+=need;l++;need=100*l}return {l,into:xp-acc,need}};
export const titleFor=(l,titles)=>(titles.filter(t=>(Number(l)||1)>=t[0]).pop()||titles[0])[1];
// skill-up colour of a step for a skill level, and how many skill points it gives
export function color(diff,skill){if(diff>=skill)return['or',3];if(diff>=skill-10)return['ye',2];if(diff>=skill-20)return['gr',1];return['gy',0]}
// XP for a quest step: 2 per minute (+10 with every objective ticked), 150 for a boss; party and rested multiply
export function quoteXP(min,{boss,allObj,party,partyMul=1,rested}={}){let xp=boss?150:min*2+(allObj?10:0);if(party)xp=Math.round(xp*partyMul);if(rested)xp*=2;return xp}
// Turn back on a journey: the AP spent on the road comes back, less 1
export const turnRefund=prog=>r1(Math.max(0,(+prog||0)-1));
// Stars: the effort-only currency. Real-life quests pay a flat number a parent sets in Admin
// (meta/settings.stars, keyed by quest id or a built-in key); game play (battles, mini-games, map) never pays Stars.
export const STAR_DEFAULTS={'d-dish':1,'d-walk':1,'d-road':1,iron:2,'iron-boss':5,book:1,'book-done':5,trial:3};
export const STAR_MAX=50;
const own=(o,k)=>!!o&&typeof o==='object'&&Object.prototype.hasOwnProperty.call(o,k);
export function starsFor(key,table){const v=own(table,key)?Number(table[key]):own(STAR_DEFAULTS,key)?STAR_DEFAULTS[key]:1;return Math.max(0,Math.min(STAR_MAX,Math.round(v)||0))}
// a quest document from Firestore must have a known profession and well-formed steps
const num=v=>typeof v==='number'&&isFinite(v);
export function questOk(q,profs){return !!(q&&profs[q.prof]&&typeof q.n==='string'&&Array.isArray(q.steps)&&q.steps.length&&q.steps.every(s=>s&&typeof s.n==='string'&&num(s.min)&&num(s.diff)))}

// ---------- saved state ----------
export const fresh=()=>({v:1,xp:0,statXP:{STR:0,END:0,FLX:0,INT:0,CRE:0,CHA:0},skill:{bard:1,tink:1,cook:1,hearth:1,lore:1,fellow:1},cap:{bard:25,tink:25,cook:25,hearth:25,lore:25,fellow:25},
 iron:{tier:1,ch:0,done:[]},prog:{},reps:{},daily:{day:'',done:[]},days:{},walkGoal:1.5,books:[],rewards:[],log:[],last:0,cacheWk:'',accepted:[],map:{at:'hearth',to:'',prog:0,ap:0,apv:1,apd:{day:''},visited:['hearth'],steps:{}},
 gold:0,inv:[],equip:{weapon:'',offhand:'',armor:'',trinket:'',feet:''},spells:[],cast:{day:'',id:''},perks:[],looks:[],
 enc:[],encDay:'',encTarget:'',mats:{},prefs:{math:'medium'},wins:0,qm:[],grantsDone:[],stars:0});
// Bring any saved state (older versions included) up to the current shape.
// world: {PLACE, PLACES, roadLen, GOLD_XP}
export function mergeState(s,{PLACE,PLACES,roadLen,GOLD_XP}){const f=fresh();for(const k in f)if(s&&s[k]!==undefined)f[k]=(typeof f[k]==='object'&&!Array.isArray(f[k])&&f[k])?{...f[k],...s[k]}:s[k];
 if(!s||s.gold===undefined)f.gold=Math.floor(f.xp/GOLD_XP);   // gold arrived later: pay out what earlier quests earned
 const m=f.map;if(s&&s.map&&!s.map.apv){m.ap=Math.min(20,Math.round((+m.bank||0)/100)/10);m.prog=m.to?Math.round((+m.prog||0)/100)/10:0;delete m.bank;m.apv=1}   // banked steps and road progress became Action Points (1,000 steps = 1 AP)
 // the Map editor can move or remove places and roads: put anyone left somewhere gone back on the map
 if(!PLACE[m.at]){m.at=PLACE.hearth?'hearth':PLACES[0].id;m.to='';m.prog=0}
 if(m.to&&(!PLACE[m.to]||!roadLen(m.at,m.to))){m.ap=r1((+m.ap||0)+(+m.prog||0));m.to='';m.prog=0}
 f.enc=(f.enc||[]).filter(e=>PLACE[e.at]);
 return f}
