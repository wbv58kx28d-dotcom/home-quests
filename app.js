// Home Quests: family site. Game data and art live in data.js; Firebase settings in config.js.
import { firebaseConfig } from './config.js';
import { r1, lvlFrom, titleFor as titleOf, color, quoteXP, turnRefund as refundOf, questOk as questShape, fresh, mergeState, starsFor, STAR_MAX, SHOP_STARTER, LIMIT_TEXT, canBuy, settleAsks, goalProgress } from './rules.js';
import { initEditor, editorShown } from './editor.js';
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import { getAuth, onAuthStateChanged, GoogleAuthProvider, signInWithPopup, signInWithRedirect, signInWithEmailAndPassword, createUserWithEmailAndPassword, sendEmailVerification, sendPasswordResetEmail, signOut } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
import { getFirestore, doc, getDoc, setDoc, addDoc, deleteDoc, collection, getDocs, increment, onSnapshot, runTransaction, query, orderBy, limit, serverTimestamp, arrayUnion, arrayRemove, updateDoc } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';

const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad=n=>String(n).padStart(2,'0');
const dkey=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
let settings={resetHour:4,rested:true,partyPct:25,unlockAll:false,hideStarters:[],apSteps:1000,apMin:10,apDay:10,roadAP:5};
const shift=()=>(+settings.resetHour||0)*3600e3;
// Test lab: a throwaway hero (lab) and a clock that can jump ahead (labClock, ms); both stay off for everyone else
let lab=null,labClock=0;
const now=()=>Date.now()+labClock;
const gameDay=()=>dkey(new Date(now()-shift()));
const weekStart=()=>{const d=new Date(now()-shift());d.setDate(d.getDate()-((d.getDay()+6)%7));return dkey(d)};
const titleFor=l=>titleOf(l,TITLES);
const CNAME={or:'Orange',ye:'Yellow',gr:'Green',gy:'Gray'};
const ROMAN=['I','II','III','IV','V','VI','VII','VIII'];

// ---------- Firebase ----------
const configured=firebaseConfig&&firebaseConfig.apiKey&&!firebaseConfig.apiKey.startsWith('PASTE');
let auth,fs;
if(configured){const app=initializeApp(firebaseConfig);auth=getAuth(app);fs=getFirestore(app)}

// ---------- state ----------
const merge=s=>mergeState(s,{PLACE,PLACES,roadLen,GOLD_XP});
let me=null,myEmail='',profile={name:'',look:{...DEFAULT_LOOK},iron:false},state=fresh(),quests={},chars={},active='',ownCid='',revSeen=0,stateSeen=0,revLoaded=0,saveBusy=0,allow={emails:[],owner:''},isOwner=false,loaded=false;
const shown=q=>!(settings.hideStarters||[]).includes(q.id);
const STARTER_HOUSE_ALL=STARTER.filter(q=>q.type==='repeat').map(q=>({...q,scope:'house'}));
const STARTER_OFFER_ALL=STARTER.filter(q=>q.type!=='repeat').map(q=>({...q,scope:'offer'}));
const STARTER_OFFER=STARTER_OFFER_ALL;
const playable=c=>c&&(c.email===myEmail||!c.email);
const others=()=>Object.entries(chars).filter(([id])=>id!==active);
const liveQuests=()=>Object.values(quests).filter(q=>!q.gone&&!q.bad);
// a quest document from Firestore must have a known profession and well-formed steps, or it is skipped
// (shown to the admin as broken) so one bad document can't stop the board from drawing for everyone
const questOk=q=>questShape(q,PROF);
const stars=k=>starsFor(k,settings.stars);   // Stars a real-life quest pays (Admin sets them)
const starTag=k=>{const n=stars(k);return n?` · ${n} ★`:''};
const myQuests=()=>[...STARTER_OFFER.filter(q=>state.accepted.includes(q.id)),...liveQuests().filter(q=>(q.scope==='me'&&(q.cid?q.cid===active:(q.uid===me.uid&&active===ownCid)))||(q.scope==='offer'&&state.accepted.includes(q.id)))];
const houseQuests=()=>[...STARTER_HOUSE_ALL.filter(shown),...liveQuests().filter(q=>q.scope==='house')];
const offers=()=>[...STARTER_OFFER_ALL.filter(shown),...liveQuests().filter(q=>q.scope==='offer')].filter(q=>!state.accepted.includes(q.id));
const findQuest=id=>[...STARTER,...liveQuests()].find(q=>q.id===id);

// Saves are debounced. A pending save is flushed (written now) before anything replaces `state`
// (switching hero, test mode) and when the page is hidden, so the last half second is never lost.
// Each character carries a `rev` that every save raises by one. A save runs in a transaction that
// checks the stored rev is still the one this tab loaded; if another tab or device saved in between,
// nothing is written and this tab loads the newer save instead of overwriting it.
let saveT=null,saveCid=null,saving=Promise.resolve();
function save(){if(!loaded||!active)return;clearTimeout(saveT);if(lab){labStore();return}if(window.WORLD_TRY)return;$('sync').textContent='Saving…';saveCid=active;saveT=setTimeout(writeSave,500)}
function writeSave(){clearTimeout(saveT);saveT=null;const cid=saveCid;saveCid=null;if(!cid||cid!==active||lab||window.WORLD_TRY)return;
 const data={name:profile.name,look:profile.look,iron:profile.iron,level:lvlFrom(state.xp).l,xp:state.xp,state:JSON.parse(JSON.stringify(state)),at:serverTimestamp()};
 const base=revLoaded,ref=doc(fs,'chars',cid);saveBusy++;
 saving=saving.then(()=>runTransaction(fs,async tx=>{const cur=await tx.get(ref);if(!cur.exists())throw {code:'not-found'};const c=cur.data();
   if((c.rev||0)!==base)return {conflict:c};
   // the admin may have renamed or re-dressed this hero since we loaded: keep theirs
   if((c.adminRev||0)>revSeen)Object.assign(data,{name:c.name,look:c.look,iron:!!c.iron});
   tx.update(ref,{...data,rev:base+1});return {rev:base+1}}))
  .then(r=>{if(r.conflict){if(active===cid&&!lab){chars[cid]={...chars[cid],...r.conflict};loadChar(cid,true);render();toast('This hero was played on another device, so the newer save was loaded. Your last change here was not kept.')}$('sync').textContent='Loaded newer save'}
   else{if(active===cid)revLoaded=Math.max(revLoaded,r.rev);$('sync').textContent='Saved'}})
  .catch(e=>{$('sync').textContent='Not saved: '+(e.code||'error')}).finally(()=>saveBusy--);
}
const flushSave=()=>{if(saveCid)writeSave()};
const dropSave=()=>{clearTimeout(saveT);saveT=null;saveCid=null};
let feedQ=null;
function feed(t,xp){if(feedQ){feedQ.push([t,xp]);return}postFeed(t,xp)}
function postFeed(t,xp){if(lab)return;addDoc(collection(fs,'feed'),{uid:me.uid,cid:active,name:profile.name,look:profile.look,t,xp,ts:Date.now()}).catch(()=>{})}

// ---------- sign-in gate ----------
// always show Google's account chooser, so a wrong account is easy to swap
const gProvider=()=>{const p=new GoogleAuthProvider();p.setCustomParameters({prompt:'select_account'});return p};
const gate=$('gate'),gb=$('gateBody');
$('gateSpr').innerHTML=spr('hero',40);
function showGate(html){$('app').hidden=true;gate.hidden=false;gb.innerHTML=html}
function signInForm(msg=''){
 showGate(`<p class="sub">Sign in to join your family's quest board.</p>
  <button class="go" id="gGoogle">Continue with Google</button>
  <div class="or">or use email</div>
  <form id="gEmail" style="display:grid;gap:10px">
   <label>Email<input id="gE" type="email" autocomplete="email" required></label>
   <label>Password<input id="gP" type="password" autocomplete="current-password" minlength="6" required></label>
   <div class="row"><button class="go" name="in">Sign in</button><button type="button" id="gNew">Create account</button><button type="button" class="ghost" id="gReset">Forgot password</button></div>
  </form><div class="err" id="gErr">${esc(msg)}</div>`);
 const err=t=>$('gErr').textContent=t;
 const nice=e=>({'auth/invalid-credential':'That email and password did not match.','auth/email-already-in-use':'That email already has an account. Sign in instead.','auth/weak-password':'Use at least 6 characters.','auth/popup-closed-by-user':'Sign-in window closed.','auth/too-many-requests':'Too many tries. Wait a minute.'}[e.code]||e.message);
 $('gGoogle').onclick=async()=>{try{await signInWithPopup(auth,gProvider())}catch(e){if(e.code==='auth/popup-blocked'||e.code==='auth/operation-not-supported-in-this-environment')signInWithRedirect(auth,gProvider());else err(nice(e))}};
 $('gEmail').onsubmit=async e=>{e.preventDefault();try{await signInWithEmailAndPassword(auth,$('gE').value.trim(),$('gP').value)}catch(x){err(nice(x))}};
 $('gNew').onclick=async()=>{if(!$('gEmail').reportValidity())return;try{const c=await createUserWithEmailAndPassword(auth,$('gE').value.trim(),$('gP').value);await sendEmailVerification(c.user)}catch(x){err(nice(x))}};
 $('gReset').onclick=async()=>{const e=$('gE').value.trim();if(!e){err('Type your email first.');return}try{await sendPasswordResetEmail(auth,e);err('Reset link sent. Check your email.')}catch(x){err(nice(x))}};
}
function verifyScreen(u){showGate(`<p>We sent a link to <b>${esc(u.email)}</b>. Tap it to confirm your email, then come back here.</p>
 <div class="row"><button class="go" id="gDone">I've confirmed it</button><button id="gAgain">Send it again</button><button class="ghost" id="gOut">Sign out</button></div><div class="err" id="gErr"></div>`);
 $('gDone').onclick=async()=>{await u.reload();await u.getIdToken(true);if(u.emailVerified)start(u);else $('gErr').textContent='Not confirmed yet.'};
 $('gAgain').onclick=async()=>{try{await sendEmailVerification(u);$('gErr').textContent='Sent.'}catch(e){$('gErr').textContent='Wait a minute before sending again.'}};
 $('gOut').onclick=()=>signOut(auth)}
function notInvited(u,code=''){showGate(`<p><b>${esc(u.email)}</b> isn't on the family list yet.</p><p class="sub">Ask whoever runs the quest board to add this email, then reload.${code?' (Code: '+esc(code)+')':''}</p><button class="go" id="gOut">Sign in with another account</button>`);$('gOut').onclick=()=>signOut(auth)}

if(!configured)showGate(`<p>This site isn't connected to its database yet.</p><p class="sub">Add the Firebase settings to config.js.</p>`);
else onAuthStateChanged(auth,u=>{if(!u){loaded=false;signInForm();return}if(!u.emailVerified){verifyScreen(u);return}start(u)});

let unsubs=[];
async function start(u){
 unsubs.forEach(f=>f());unsubs=[];me=u;loaded=false;
 showGate('<p class="sub">Opening your quest board…</p>');
 // the allow list doubles as the access check: the rules refuse it to anyone not on it
 const em=u.email.toLowerCase();myEmail=em;
 try{const a=await getDoc(doc(fs,'meta','allow'));
  if(a.exists()){allow={emails:[],owner:'',...a.data()};isOwner=(Array.isArray(allow.owners)?allow.owners:[allow.owner]).includes(em)}
  else{// a brand-new project has no list yet: the rules let the first verified sign-in create it as owner
   await setDoc(doc(fs,'meta','allow'),{owner:em,emails:[em]});allow={owner:em,emails:[em]};isOwner=true}}
 catch(e){console.error(e);if(e.code==='permission-denied'){notInvited(u,e.code);return}
  showGate(`<p>Couldn't reach the quest board (${esc(e.code||'network error')}).</p><p class="sub">Check your connection and try again.</p><div class="row"><button class="go" onclick="location.reload()">Try again</button><button class="ghost" id="gOut">Sign out</button></div>`);$('gOut').onclick=()=>signOut(auth);return}
 try{const st=await getDoc(doc(fs,'meta','settings'));if(st.exists())settings={...settings,...st.data()}}catch(e){}
 let firstRun=false;
 try{const cs=await getDocs(collection(fs,'chars'));chars={};cs.docs.forEach(d=>chars[d.id]=d.data());
  ownCid=Object.keys(chars).find(id=>chars[id].email===em)||'';
  if(!ownCid){// carry over a save from the first version of the site, if any
   let old=null;try{const o=await getDoc(doc(fs,'users',u.uid));if(o.exists())old=o.data()}catch(e){}
   const c={name:old?.name||(u.displayName||em.split('@')[0]).split(' ')[0],email:em,look:{...DEFAULT_LOOK},iron:old?!!old.iron:isOwner,level:old?.level||1,xp:old?.xp||0,state:old?.state||fresh(),adminRev:0,at:serverTimestamp()};
   if(old?.color){const t=LOOK.tunic.find(x=>x[3]===old.color);if(t)c.look.tunic=t[0]}
   await setDoc(doc(fs,'chars',u.uid),c);chars[u.uid]=c;ownCid=u.uid;firstRun=!old}}
 catch(e){showGate(`<p>Couldn't load your character (${esc(e.code||'error')}).</p><div class="row"><button onclick="location.reload()">Try again</button><button class="ghost" id="gOut">Sign out</button></div>`);$('gOut').onclick=()=>signOut(auth);return}
 let want='';try{want=localStorage.getItem('hq-active')||''}catch(e){}
 loadChar(playable(chars[want])?want:ownCid);
 loaded=true;gate.hidden=true;$('app').hidden=false;$('navAdmin').hidden=!isOwner;$('navLab').hidden=!isOwner;$('navEdit').hidden=!isOwner;if(isOwner){labResume();initEditor({fs:()=>fs,isOwner:()=>isOwner,toast,labStart:()=>{if(!lab)labStart('copy')}}).then(()=>{if(location.hash==='#mapedit')editorShown()})}
 const lost=what=>e=>{console.error(what,e);$('sync').textContent=e.code==='permission-denied'?'No access: reload or ask the admin':'Lost connection to '+what+'. Reload to retry.'};
 unsubs.push(onSnapshot(collection(fs,'quests'),s=>{quests={};s.docs.forEach(d=>{const q={...d.data(),id:d.id};if(!questOk(q)){q.bad=true;console.warn('Skipped a broken quest',d.id)}quests[d.id]=q});render()},lost('quests')));
 unsubs.push(onSnapshot(collection(fs,'chars'),s=>{chars={};s.docs.forEach(d=>chars[d.id]=d.data());
  const mine=chars[active];
  if(!mine){toast('That character was removed.');loadChar(ownCid);render();return}
  if(!lab&&(mine.stateRev||0)>stateSeen){loadChar(active,true);toast('Your character was updated by the admin.')}
  // another tab or device saved this hero: take its save if we have nothing unsaved (else the save's check handles it)
  else if(!lab&&(mine.rev||0)>revLoaded&&!saveCid&&!saveBusy){loadChar(active,true)}
  else if(!lab&&(mine.adminRev||0)>revSeen){revSeen=mine.adminRev||0;profile={name:mine.name||profile.name,look:normLook(mine.look),iron:!!mine.iron};draft=null}
  if(!lab)applyGrants(chars[active]);
  render()},lost('characters')));
 unsubs.push(onSnapshot(collection(fs,'shop'),s=>{shop={};s.docs.forEach(d=>{shop[d.id]={...d.data(),id:d.id}});if(!shopSeen){shopSeen=true;seedShop()}render()},lost('the Treasure Shop')));
 unsubs.push(onSnapshot(query(collection(fs,'asks'),orderBy('at','desc'),limit(300)),s=>{asks={};s.docs.forEach(d=>{asks[d.id]={...d.data(),id:d.id}});if(!lab)processAsks();render()},lost('reward requests')));
 unsubs.push(onSnapshot(query(collection(fs,'feed'),orderBy('ts','desc'),limit(40)),s=>{try{renderFeed(s.docs.map(d=>d.data()))}catch(e){console.error(e)}},lost('the family feed')));
 unsubs.push(onSnapshot(doc(fs,'meta','settings'),s=>{if(s.exists()){settings={...settings,...s.data()};render()}},()=>{}));
 if(isOwner)unsubs.push(onSnapshot(doc(fs,'meta','allow'),s=>{if(s.exists()){allow={emails:[],owner:'',...s.data()};renderAdmin()}},lost('the allow list')));
 render();if(firstRun){location.hash='character';toast('Welcome! Make your character.')}
 takePending();
}
// Admin grants (XP given or taken) wait on the character doc until that hero's game applies them once.
// Grants older than GRANT_DAYS are dropped by the admin's next edit; a hero nobody plays for that long misses them.
const GRANT_DAYS=60;
const pendingGrants=c=>{const d=new Set(c?.state?.grantsDone||[]);return (c?.grants||[]).filter(g=>g&&!d.has(g.id)).reduce((a,g)=>a+(+g.xp||0),0)};
function applyGrants(c,force){if((lab&&!force)||window.WORLD_TRY||!c)return;const done=new Set(state.grantsDone);const fresh=(c.grants||[]).filter(g=>g&&g.id&&!done.has(g.id)&&Number.isFinite(g.xp));if(!fresh.length)return;
 for(const g of fresh){state.xp=Math.max(0,state.xp+g.xp);state.log.unshift({t:String(g.why||'Adjusted by the admin'),xp:g.xp,prof:null,ts:g.ts||now()});state.grantsDone.push(g.id)}
 state.log=state.log.slice(0,300);const ids=new Set((c.grants||[]).map(g=>g.id));state.grantsDone=state.grantsDone.filter(id=>ids.has(id));
 const msg=fresh.map(g=>`${g.xp>0?'+':''}${g.xp} XP from the admin: ${g.why||'adjusted'}`).join(' · ');setTimeout(()=>toast(msg),0);save()}
function loadChar(cid,drop){const c=chars[cid];if(!c)return;if(drop)dropSave();else flushSave();active=cid;revSeen=c.adminRev||0;stateSeen=c.stateRev||0;revLoaded=c.rev||0;state=merge(c.state);profile={name:c.name||'Adventurer',look:normLook(c.look),iron:!!c.iron};try{localStorage.setItem('hq-active',cid)}catch(e){}applyGrants(c);if(!lab)processAsks()}

// ---------- XP & completion ----------
let toastT,toastTxt='';function toast(t,act){const e=$('toast');toastTxt=t;e.textContent=t;if(act){const b=document.createElement('button');b.className='tundo';b.textContent=act[0];b.onclick=act[1];e.append(b)}e.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>e.classList.remove('on'),act?undoMs():3200)}
// Undo stays up longer for people moving by keyboard (a11y.js sets HQ_KEYBOARD)
const undoMs=()=>window.HQ_KEYBOARD?15000:7000;
// Undo: a finished quest can be taken back for a few seconds; its family feed lines wait until then.
let undoP=null;
function flushUndo(){if(!undoP)return;clearTimeout(undoP.t);const q=undoP.q;undoP=null;q.forEach(([t,xp])=>postFeed(t,xp))}
function withUndo(fn){flushUndo();const snap=JSON.stringify(state),cid=active;feedQ=[];try{fn()}finally{const q=feedQ;feedQ=null;
 undoP={q,t:setTimeout(flushUndo,undoMs())};const e=$('toast');toast(e.textContent||'Quest complete',['Undo',()=>{if(!undoP)return;clearTimeout(undoP.t);undoP=null;if(active!==cid)return;state=merge(JSON.parse(snap));save();render();toast('Undone. Nothing was recorded.')}])}}
addEventListener('pagehide',()=>{flushUndo();flushSave()});document.addEventListener('visibilitychange',()=>{if(document.hidden){flushUndo();flushSave()}});
// gear, perks and today's spell
const castToday=()=>state.cast&&state.cast.day===gameDay()?SPELLS[state.cast.id]:null;
function fxSum(k){let t=0;for(const sl in state.equip){const it=ITEMS[state.equip[sl]];if(it&&it.fx[k])t+=it.fx[k]}
 (state.perks||[]).forEach(id=>{const p=PERKS[id];if(p&&p.fx[k])t+=p.fx[k]});const sp=castToday();if(sp&&sp.fx[k])t+=sp.fx[k];return t}
const rested=()=>settings.rested!==false&&((state.last&&now()-state.last>=3*864e5)||fxSum('rested')>0);
const partyMul=()=>1+((Number(settings.partyPct)||0)+fxSum('party'))/100;
const quote=(min,o={})=>quoteXP(min,{...o,partyMul:partyMul(),rested:rested()});
function award({xp,prof,st,diff,txt,party,nohit,quiet,boss,stars:sr}){
 const reg=REGION[PLACE[state.map.at]?.r];let rb='';if(reg&&prof&&reg.bonus===prof&&xp>0){xp=Math.round(xp*1.1);rb=' · region bonus'}
 if(xp>0){const pct=fxSum('all')+(prof?fxSum(prof):0)+(boss?fxSum('boss'):0);
  if(pct){xp=Math.round(xp*(1+pct/100));rb+=` · boosts +${pct}%`}
  const early=fxSum('early');if(early&&prof&&(h=>h>=(Number(settings.resetHour)||0)&&h<9)(new Date(now()).getHours())){xp+=early;rb+=' · early riser'}}
 const gold=xp>0?Math.floor(xp/GOLD_XP):0;state.gold+=gold;if(gold)rb+=` · +${gold} gold`;
 sr=Math.max(0,Math.round(+sr||0));if(sr){state.stars=(state.stars||0)+sr;rb+=` · +${sr} ★`}
 const before=lvlFrom(state.xp).l;state.xp+=xp;state.last=now();
 const stats=st?{[st]:1}:(PROF[prof]?.st||{});for(const k in stats)state.statXP[k]+=xp*stats[k];if(party)state.statXP.CHA+=Math.round(xp*(partyMul()-1));
 let sk='';if(prof&&prof!=='iron'&&diff!=null){const [,g]=color(diff,state.skill[prof]);const gain=Math.min(g,state.cap[prof]-state.skill[prof]);if(gain>0){state.skill[prof]+=gain;sk=` · ${PROF[prof].n} +${gain}`}}
 state.log.unshift({t:txt,xp,prof,ts:now(),party:party||'',gold,...(sr?{stars:sr}:{})});state.log=state.log.slice(0,300);
 state.days[gameDay()]=(state.days[gameDay()]||0)+1;
 feed(txt,xp);
 // finished quests also wear down the monster you're targeting
 const hit=!nohit&&xp>0?encHit(Math.round(xp/2),'quests'):'';
 const after=lvlFrom(state.xp).l;let msg=`+${xp} XP${sk}${rb}`;
 if(after>before&&!quiet){const rw=state.rewards.filter(r=>r.lvl>before&&r.lvl<=after).map(r=>r.t);msg=`Level ${after}!`+(rw.length?` Reward earned: ${rw.join(', ')}`:'');feed(`reached level ${after}`,0)}
 if(hit)msg+=' · '+hit;
 if(!quiet)toast(msg);save();render();return msg;
}

// ---------- Iron Path ----------
function ironSeq(){const ch=IRONCH[state.iron.ch];return Array.from({length:ch.circ*7},(_,i)=>({i,p:PLAN[i%7],circ:Math.floor(i/7)+1}))}
function ironAvail(){const d=new Set(state.iron.done);return ironSeq().filter(s=>!d.has(s.i)).slice(0,3)}
function ironObj(p){const ph=IRONCH[state.iron.ch].ph;const main=p.walk?walkParts(p,ph):p.main;
 return p.k==='str'?[['Warm-up',WARM],['Main · '+PHASES[ph].sets+' sets',main],['Cool-down',COOL]]:[[p.k==='walk'?'Walk':'Flow',main]]}

// ---------- render ----------
// render() is guarded: an error shows a banner instead of silently freezing the page
function render(){if(!loaded)return;try{renderAll();$('broke').hidden=true}catch(e){console.error(e);$('broke').hidden=false}}
function renderAll(){if(townId)queueMicrotask(renderTown);if(spawnEncounters())save();
 const L=lvlFrom(state.xp);
 $('heroSpr').innerHTML=heroSvg(profile.look,108,true);$('name').textContent=profile.name;
 const pl=Object.entries(chars).filter(([,c])=>playable(c));
 $('switchBox').hidden=pl.length<2||!!lab;$('switchSel').innerHTML=pl.map(([id,c])=>`<option value="${esc(id)}" ${id===active?'selected':''}>${esc(c.name)}${c.email?'':' (no login)'}</option>`).join('');
 $('lv').textContent=L.l;$('xpbar').style.width=(100*L.into/L.need)+'%';$('xptxt').textContent=`${L.into} / ${L.need} XP to level ${L.l+1} · ${state.xp} total · ${state.gold.toLocaleString()} gold · ${apf(state.map.ap)} AP · ${(state.stars||0).toLocaleString()} ★`;
 $('title').textContent=titleFor(L.l);
 $('chips').innerHTML=`<span>${L.into} / ${L.need} XP</span><span class="g">◆ ${state.gold.toLocaleString()}</span><span class="a">➤ ${apf(state.map.ap)} AP</span><span class="s">★ ${(state.stars||0).toLocaleString()}</span>`;
 $('rest').innerHTML=rested()?'<span class="badge rest">Rested: next quest 2× XP</span>':'';
 $('stats').innerHTML=STATS.map(([k,n])=>`<div class="stat"><b>${1+Math.floor(state.statXP[k]/150)}</b><span>${k} · ${n}</span></div>`).join('');
 renderBoard();renderMonsters();renderProfs();renderChar();renderMine();renderLog();renderFamily();renderTreasure();renderAdmin();renderShopAdmin();renderLooks();renderMap();renderLab();
}
// Background re-renders (any family member's save) skip a container while someone is typing in it,
// and catch up when they leave the field. Returns true when the HTML was replaced.
function setHTML(id,html){const el=$(id),a=document.activeElement;
 if(a&&a!==document.body&&el.contains(a)&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)&&a.type!=='checkbox'&&a.type!=='submit'){el.dataset.stale='1';return false}
 el.innerHTML=html;delete el.dataset.stale;return true}
document.addEventListener('focusout',e=>{const s=e.target.closest?.('[data-stale]');if(s)setTimeout(()=>{if(!s.contains(document.activeElement))render()},0)});
const qRow=({icon,col,nm,meta,btn,cls=''})=>`<div class="q ${cls}">${spr(icon,28,col)}<div><div class="nm">${nm}</div><div class="mt">${meta}</div></div>${btn}</div>`;
function renderBoard(){
 $('resetBadge').textContent='Resets '+hourName(+settings.resetHour||0);
 const day=gameDay();if(state.daily.day!==day)state.daily={day,done:[]};
 const road=state.map.to?[{id:'d-road',prof:'iron',st:'END',n:`Road quest: march toward ${PLACE[state.map.to].n}`,min:20,road:1}]:[];
 const dl=[...road,...(profile.iron?DAILY:DAILY.filter(d=>!d.walk)),...[...myQuests(),...houseQuests()].filter(q=>q.type==='daily').map(q=>({id:q.id,prof:q.prof,n:q.n,min:q.steps[0]?.min||15,diff:q.steps[0]?.diff||1,party:q.party,q}))];
 const ws=weekStart();const wk=Object.keys(state.days).filter(d=>d>=ws).length;
 setHTML('dailies',dl.map(d=>{const done=state.daily.done.includes(d.id);
  const meta=d.road?`+${apf(AP.road())} AP on the road · ${quote(d.min,{allObj:1})} XP`:d.walk?`Walk ${state.walkGoal} miles · ${d.min*2}+ XP · Endurance`:`${d.min} min · ${quote(d.min,{allObj:1})} XP · ${PROF[d.prof].n}`;
  const sm=starTag(d.id);
  return qRow({icon:d.road?'boot':d.walk?'walk':(d.id==='d-dish'?'dish':d.prof),col:PROF[d.prof].c,nm:esc(d.n),meta:meta+sm,cls:done?'done':'',btn:done?'<span class="badge">Done today</span>':`<button data-daily="${esc(d.id)}">Complete</button>`})}).join('')
  +`<div class="note">Weekly cache: active on ${Math.min(wk,5)} of 5 days this week${state.cacheWk===ws?' · claimed':''}. ${wk>=5&&state.cacheWk!==ws?'<button class="go mini" data-cache>Open cache +100 XP</button>':''}</div>`
  +(profile.iron?`<div class="row" style="margin-top:8px"><label style="flex:0 1 180px">Daily walk goal (miles)<input id="walkGoal" type="number" step="0.1" min="0.2" value="${state.walkGoal}"></label></div>`:''));
 $('ironCard').hidden=!profile.iron;
 if(profile.iron){const ch=IRONCH[state.iron.ch],seq=ironSeq(),done=new Set(state.iron.done),av=ironAvail();
  $('ironTier').textContent='Iron Path '+ROMAN[Math.min(7,state.iron.tier-1)];
  $('iron').innerHTML=`<div class="chapters">${IRONCH.map((c,i)=>`<div class="${i===state.iron.ch?'on':i<state.iron.ch?'ok':''}">${i+1}. ${c.n}<br>${c.circ} circuit${c.circ>1?'s':''}</div>`).join('')}</div>
  <p class="sub">${ch.n}: ${PHASES[ch.ph].eff} ${done.size} of ${seq.length} quests done.</p>
  <div class="steps">${seq.map(s=>`<i class="${done.has(s.i)?'f':''}" title="${esc(s.p.t)}"></i>`).join('')}${ch.boss?'<i class="b" title="Boss"></i>':''}</div>
  ${av.map(s=>qRow({icon:'iron',col:s.p.k==='str'?'#ff8a2a':s.p.k==='walk'?'#e3b35b':'#62c96d',nm:esc(s.p.t),meta:`${s.p.f} · ${s.p.min} min · about ${quote(s.p.min,{allObj:1})} XP · circuit ${s.circ}${starTag('iron')}`,btn:`<button class="go" data-iron="${s.i}">Start</button>`})).join('')}
  ${ch.boss?qRow({icon:'boss',col:'#e05656',nm:'Boss: '+ch.boss.n,meta:av.length?'Unlocks when every quest in this chapter is done':`150 XP · chapter finale${starTag('iron-boss')}`,cls:av.length?'lock':'',btn:av.length?'':'<button class="go" data-ironboss>Face the boss</button>'}):(av.length?'':`<button class="go" data-ironnext>Finish Deload and start Iron Path ${ROMAN[Math.min(7,state.iron.tier)]}</button>`)}`}
 const mq=myQuests().filter(q=>q.type!=='daily');
 const chains=mq.filter(q=>q.type==='chain'||q.type==='once').filter(q=>(state.prog[q.id]||[]).length<q.steps.length);
 const reps=mq.filter(q=>q.type==='repeat');
 setHTML('profq',`${chains.map(chainBlock).join('')||'<p class="empty">No open quest chains. Accept an offer below or make one in the Quest Creator.</p>'}
  ${reps.length?`<div class="sect">Repeatable</div>${reps.map(repRow).join('')}`:''}
  <div class="sect">Lore: reading</div>${bookBlock()}${doneBlock(mq)}`);
 $('house').innerHTML=houseQuests().filter(q=>q.type!=='daily').map(q=>q.type==='repeat'?repRow(q):chainBlock(q)).join('')||'<p class="empty">No household quests yet.</p>';
 const of=offers();
 $('offers').innerHTML=of.length?of.map(q=>qRow({icon:q.prof,col:PROF[q.prof].c,nm:esc(q.n),meta:`${PROF[q.prof].n} · ${q.steps.length} step${q.steps.length>1?'s':''}${q.by?' · from '+esc(q.by):''}`,btn:`<button data-accept="${esc(q.id)}">Accept</button>`})).join(''):'<p class="empty">No new offers.</p>';
}
function repRow(q){const st=q.steps[0];const [c]=color(st.diff,state.skill[q.prof]);return qRow({icon:q.prof,col:PROF[q.prof].c,nm:`<span class="dot c-${c}" title="${CNAME[c]} skill-up" role="img" aria-label="${CNAME[c]} skill-up"></span>${esc(q.n)}`,meta:`${PROF[q.prof].n} · ${st.min} min · ${quote(st.min,{allObj:1,party:q.party})} XP${q.party?' · party':''}${starTag(q.id)} · you've done it ${state.reps[q.id]||0}×`,btn:`<button data-rep="${esc(q.id)}">Complete</button>`})}
function chainAvail(q){const d=new Set(state.prog[q.id]||[]);const open=q.steps.map((s,i)=>({s,i})).filter(x=>!d.has(x.i));const nonBoss=open.filter(x=>!x.s.boss);return {nonBoss,next:nonBoss.slice(0,3),boss:open.find(x=>x.s.boss),d}}
// Two-tap buttons for things that are hard to undo (remove a book, drop a quest): the first tap arms it
let qArm='';
document.addEventListener('click',e=>{if(qArm&&!e.target.closest('[data-arm]')){qArm='';render()}});
const armBtn=(key,label,sure)=>`<button class="ghost mini${qArm===key?' danger':''}" data-arm="${esc(key)}">${qArm===key?sure:label}</button>`;
function chainBlock(q){const {next,boss,nonBoss,d}=chainAvail(q);const P=PROF[q.prof];const dropable=state.accepted.includes(q.id);
 return `<div class="card" style="margin:10px 0;background:#211f25"><header>${spr(q.prof,22,P.c)}<h3>${esc(q.n)}</h3><span class="badge">${P.n}</span>${dropable?armBtn('drop:'+q.id,'Drop','Tap again to drop'):''}</header><div class="body">
 <div class="steps">${q.steps.map((s,i)=>`<i class="${s.boss?'b ':''}${d.has(i)?'f':''}" title="${esc(s.n)}"></i>`).join('')}</div>
 ${next.map(x=>{const [c]=color(x.s.diff,state.skill[q.prof]);return qRow({icon:q.prof,col:P.c,nm:`<span class="dot c-${c}" title="${CNAME[c]} skill-up" role="img" aria-label="${CNAME[c]} skill-up"></span>${esc(x.s.n)}`,meta:`${x.s.min} min · ${quote(x.s.min,{allObj:1,party:q.party})} XP · difficulty ${x.s.diff}${starTag(q.id)}`,btn:`<button data-step="${esc(q.id)}:${x.i}">Complete</button>`})}).join('')}
 ${boss?qRow({icon:'boss',col:'#e05656',nm:'Boss: '+esc(boss.s.n),meta:nonBoss.length?'Unlocks when the other steps are done':`150 XP · ${boss.s.min} min${starTag(q.id)}`,cls:nonBoss.length?'lock':'',btn:nonBoss.length?'':`<button class="go" data-step="${esc(q.id)}:${boss.i}">Face the boss</button>`}):''}
 </div></div>`}
// finished chains stay findable, and a chain (not a one-time quest) can be run again from the start
function doneBlock(mq){const done=mq.filter(q=>(q.type==='chain'||q.type==='once')&&(state.prog[q.id]||[]).length>=q.steps.length);if(!done.length)return '';
 return `<details class="shelf"><summary>Completed quests: ${done.length}</summary>${done.map(q=>qRow({icon:q.prof,col:PROF[q.prof].c,nm:esc(q.n),meta:`${PROF[q.prof].n} · ${q.steps.length} step${q.steps.length>1?'s':''} done`,btn:q.type==='chain'?`<button class="mini" data-rerun="${esc(q.id)}">Run it again</button>`:''})).join('')}</details>`}
function bookBlock(){return state.books.filter(b=>!b.done).map(b=>{const diff=Math.min(100,Math.max(1,Math.round(b.pages/5)));const [c]=color(diff,state.skill.lore);const pct=Math.round(100*b.read/b.pages);
  return `<div class="q">${spr('lore',28,PROF.lore.c)}<div><div class="nm"><span class="dot c-${c}" role="img" aria-label="${CNAME[c]} skill-up"></span>${esc(b.t)}</div><div class="mt">${b.read} of ${b.pages} pages · ${pct}%${(n=>n?` · ${n} ★ a session`:'')(stars('book'))}</div><div class="bar" style="margin-top:4px;height:8px"><i style="width:${pct}%;background:${PROF.lore.c}"></i></div></div><div style="display:grid;gap:6px"><button data-book="${esc(b.id)}">Log pages</button>${armBtn('bookdel:'+b.id,'Remove','Tap again to remove')}</div></div>`}).join('')
 +(()=>{const shelf=state.books.filter(b=>b.done);return shelf.length?`<details class="shelf"><summary>Bookshelf: ${shelf.length} finished</summary>${shelf.map(b=>`<div class="mt" style="padding:4px 0">${esc(b.t)} · ${b.pages} pages</div>`).join('')}</details>`:''})()
 +`<form id="bookForm" class="row" style="margin-top:8px"><label style="flex:3 1 180px">Add a book<input id="bkT" placeholder="Title" required></label><label style="flex:1 1 90px">Pages<input id="bkP" type="number" min="10" value="300" required></label><button>Add book</button></form>`}
function renderProfs(){
 $('profs').innerHTML=Object.entries(PROF).filter(([k])=>k!=='iron').map(([k,P])=>{const sk=state.skill[k],cap=state.cap[k];const atCap=sk>=cap&&cap<100;const ri=Math.min(3,Math.floor((cap-1)/25));
  const qs=[...myQuests(),...houseQuests()].filter(q=>q.prof===k);
  return `<div class="card" style="--pc:${P.c}"><header>${spr(k,32,P.c)}<h2>${P.n}</h2><span class="badge">${RANKS[ri]}</span></header><div class="body">
   <div class="skill"><b class="px" style="font-size:22px">${sk}</b><div class="bar"><i style="width:${sk}%"></i></div><span class="sub">/ ${cap}</span></div>
   ${atCap?qRow({icon:'boss',col:P.c,nm:'Rank trial: '+esc(P.trial[ri]),meta:`Unlocks ${RANKS[ri+1]} (cap ${cap+25}) · 150 XP${starTag('trial')}`,btn:`<button class="go" data-trial="${k}">Complete trial</button>`}):`<p class="sub">Next rank trial at skill ${cap}: ${esc(P.trial[ri]||'Mastered')}</p>`}
   <div class="sect">Quests</div>${qs.map(q=>{const d=(state.prog[q.id]||[]).length;const diff=q.steps[Math.min(d,q.steps.length-1)]?.diff||1;const [c]=color(diff,sk);
    return `<div class="mt" style="padding:4px 0"><span class="dot c-${c}" role="img" aria-label="${CNAME[c]} skill-up"></span>${esc(q.n)} · ${q.type==='repeat'?`done ${state.reps[q.id]||0}×`:q.type==='daily'?'daily':`${d}/${q.steps.length} steps`}</div>`}).join('')||(k==='lore'?'<p class="sub">Add books on the Quest board.</p>':'<p class="sub">No quests yet.</p>')}
  </div></div>`}).join('')
 +`<div class="card"><header><h2>Skill-up colours</h2></header><div class="body"><p class="sub" style="margin-bottom:8px">A quest's colour compares its difficulty to your skill.</p>${[['or','At or above your skill','+3 skill'],['ye','A bit below your skill','+2 skill'],['gr','Comfortable','+1 skill'],['gy','Too easy now','No skill, XP still counts']].map(r=>`<div class="mt" style="padding:4px 0"><span class="dot c-${r[0]}" role="img" aria-label="${CNAME[r[0]]} skill-up"></span><b>${CNAME[r[0]]}</b> · ${r[1]} · ${r[2]}</div>`).join('')}</div></div>`;
}
function renderChar(){
 { const ct=castToday();let g=`<p>${coin(state.gold)} <span class="sub">Every quest pays 1 gold per ${GOLD_XP} XP. Spend it in town shops.</span></p><p class="starline"><b>★ ${(state.stars||0).toLocaleString()} Stars</b> <span class="sub">Only real-life quests pay Stars, never battles or games. Save them for real rewards.</span></p><div class="gear">`;
  for(const sl in SLOTS){const it=ITEMS[state.equip[sl]];g+=`<div class="gslot${it?'':' empty'}">${it?ico(it.ic,40):'<span class="gnone"></span>'}<div><span class="sub">${SLOTS[sl]}</span><b>${it?esc(it.n):'Empty'}</b>${it?`<span class="sub">${esc(fxText(it.fx))}</span>`:''}</div></div>`}
  g+='</div>';const pk=state.perks.map(id=>PERKS[id]).filter(Boolean);
  g+=`<p class="sub" style="margin-top:10px">${ct?`Spell today: <b>${esc(ct.n)}</b> (${esc(fxText(ct.fx))}). `:''}${pk.length?'Perks: '+pk.map(p=>esc(p.n)).join(', ')+'.':'No perks yet. The Trainer’s Hall teaches them.'}</p>`;
  const pack=[...new Set(state.inv)].filter(id=>ITEMS[id]&&!Object.values(state.equip).includes(id));
  if(pack.length)g+=`<div class="sect">Your pack</div>`+pack.map(id=>{const it=ITEMS[id];return `<div class="q">${ico(it.ic,36)}<div><div class="nm">${esc(it.n)}</div><div class="mt">${esc(SLOTS[it.slot])} · ${esc(fxText(it.fx))}</div></div><button data-pequip="${id}">Equip</button></div>`}).join('');
  const mats=Object.entries(state.mats||{}).filter(([,n])=>n>0);
  g+=`<div class="sect">Materials</div>`+(mats.length?`<div class="mats">${mats.map(([k,n])=>`<span title="${esc(MATS[k]||k)}">${ico(k,32)}<b>${n}</b>${esc(MATS[k]||k)}</span>`).join('')}</div>`:'<p class="sub">Defeated monsters drop materials for crafting.</p>');
  $('gearBox').innerHTML=g}
 const L=lvlFrom(state.xp).l;const vals=STATS.map(([k])=>1+Math.floor(state.statXP[k]/150));const mx=Math.max(5,...vals);
 const cx=160,cy=150,R=110;const pt=(i,r)=>{const a=-Math.PI/2+i*2*Math.PI/6;return [cx+r*Math.cos(a),cy+r*Math.sin(a)]};
 let s='';[1,.66,.33].forEach(f=>s+=`<polygon points="${STATS.map((_,i)=>pt(i,R*f).join(',')).join(' ')}" fill="none" stroke="#3b3741"/>`);
 STATS.forEach((st,i)=>{const [x,y]=pt(i,R);s+=`<line x1="${cx}" y1="${cy}" x2="${x}" y2="${y}" stroke="#3b3741"/>`;const [lx,ly]=pt(i,R+22);s+=`<text x="${lx}" y="${ly+5}" text-anchor="middle" fill="#efe8dd" font-family="HQ Digits,Pixelify Sans,monospace" font-size="15">${st[0]} ${vals[i]}</text>`});
 s+=`<polygon points="${vals.map((v,i)=>pt(i,R*v/mx).join(',')).join(' ')}" fill="rgba(255,138,42,.35)" stroke="#ff8a2a" stroke-width="2"/>`;$('radar').innerHTML=s;
 const t=[...TITLES.map(t=>[`Level ${t[0]}`,t[1],L>=t[0]]),['Re-entry chapter','Iron Initiate',state.iron.ch>0||state.iron.tier>1],['First book finished','Bookworm',state.books.some(b=>b.done)],['First party quest','Good Company',state.log.some(l=>l.party)],['Visit 5 places','Wayfarer',state.map.visited.length>=5],['Visit every place','Cartographer',state.map.visited.length>=PLACES.length]];
 $('titles').innerHTML=t.map(x=>`<span class="${x[2]?'got':''}" title="${esc(x[0])}">${esc(x[1])}</span>`).join('');
 $('rewards').innerHTML=state.rewards.length?state.rewards.slice().sort((a,b)=>a.lvl-b.lvl).map(r=>`<div class="q"><span class="badge">Lv ${r.lvl}</span><div class="nm">${esc(r.t)}</div>${L>=r.lvl?'<span class="badge" style="color:var(--gold)">Earned</span>':`<button class="ghost mini" data-rwdel="${esc(r.id)}">Remove</button>`}</div>`).join(''):'<p class="empty">Set treats for yourself at level milestones. You\'ll be told when you earn one.</p>';
 if(document.activeElement?.id!=='pfName')$('pfName').value=profile.name;
 $('pfIron').checked=profile.iron;
 $('importCard').hidden=state.xp>0&&!isOwner;
}
function renderMine(){const m=liveQuests().filter(q=>q.uid===me.uid);
 $('mine').innerHTML=m.length?m.map(q=>`<div class="q">${spr(q.prof,28,PROF[q.prof].c)}<div><div class="nm">${esc(q.n)}</div><div class="mt">${PROF[q.prof].n} · ${esc(q.type)} · ${{me:'just you',offer:'offered to family',house:'household board'}[q.scope]||''}</div></div><button class="ghost mini" data-retire="${esc(q.id)}">Retire</button></div>`).join(''):'<p class="empty">Quests you create show up here and on the Quest board.</p>';
 $('planBox').hidden=!isOwner}
function renderLog(){const ws=weekStart();const wkXP=state.log.filter(l=>dkey(new Date(l.ts-shift()))>=ws).reduce((a,l)=>a+l.xp,0);
 $('logSum').textContent=`${wkXP} XP this week`;
 $('logList').innerHTML=state.log.length?state.log.slice(0,80).map(l=>{const d=new Date(l.ts);return `<li>${spr(l.prof||'board',22,PROF[l.prof]?.c)}<div><div class="nm">${esc(l.t)}</div><div class="mt">${d.toLocaleDateString(undefined,{weekday:'short',month:'short',day:'numeric'})} ${d.toLocaleTimeString(undefined,{hour:'numeric',minute:'2-digit'})}</div></div><span class="xp">+${l.xp}${l.stars?` <span class="st">+${l.stars} ★</span>`:''}</span></li>`}).join(''):'<li><span></span><div class="empty">Your finished quests will be recorded here.</div><span></span></li>'}
function renderFamily(){if(!loaded)return;const list=Object.entries(chars).sort((a,b)=>(b[1].xp||0)-(a[1].xp||0));
 $('party').innerHTML=list.map(([id,m])=>`<div class="member">${heroSvg(m.look,30)}<div><div class="nm">${esc(m.name)}${id===active?' (playing)':''}${m.email?'':' · no login'}</div><div class="mt">${esc(titleFor(m.level))} · ${Number(m.xp)||0} XP</div></div><span class="lvb">Lv ${Number(m.level)||1}</span></div>`).join('')||'<p class="empty">No one here yet.</p>'}
function renderFeed(items){$('feed').innerHTML=items.length?items.map(f=>{const d=new Date(f.ts);return `<li>${heroSvg(f.look,20)}<div><div class="nm">${esc(f.name)} ${f.xp?'finished':''} ${esc(f.t)}</div><div class="mt">${d.toLocaleDateString(undefined,{weekday:'short',month:'short',day:'numeric'})} ${d.toLocaleTimeString(undefined,{hour:'numeric',minute:'2-digit'})}</div></div><span class="xp">${f.xp?'+'+Number(f.xp):''}</span></li>`}).join(''):'<li><span></span><div class="empty">Family quests will show up here.</div><span></span></li>'}
// ---------- quest modal ----------
const ov=$('ov'),mo=$('mo');
// askPages: the most pages that can be logged (pages left in the book)
function openQuest({title,icon,col,sections,min,boss,onDone,party,askMiles,askPages,noAP}){
 const pagesIn=()=>Math.min(askPages,Math.max(1,Math.round(+($('moPages').value||0))));
 mo.innerHTML=`<header>${spr(icon,32,col)}<h2>${esc(title)}</h2><button class="ghost" data-close>Close</button></header><div class="body">
  ${sections.map(([h,list])=>`<div class="sect">${esc(h)}</div>${list.map(o=>`<label class="obj"><input type="checkbox" data-o><div><div><b>${esc(o[0])}</b> <span class="rx">${esc(o[1]||'')}</span></div>${o[2]?`<div class="cue">${esc(o[2])}</div>`:''}</div></label>`).join('')}`).join('')}
  ${askMiles?`<label style="margin-top:12px">Miles walked<input id="moMiles" type="number" step="0.1" min="0" value="${state.walkGoal}"></label>`:''}
  ${askPages?`<label style="margin-top:12px">Pages read this session (${askPages} left)<input id="moPages" type="number" min="1" max="${askPages}" value="${Math.min(20,askPages)}"></label>`:''}
  <label style="margin-top:12px">Who joined you? (${party?'party quest':'optional'}, +${Math.round((partyMul()-1)*100)}% XP)<select id="moParty"><option value="">Just me</option>${others().map(([,m])=>`<option>${esc(m.name)}</option>`).join('')}<option ${party?'selected':''}>Someone else</option></select></label>
 </div><div class="foot"><span class="gain" id="moGain"></span><button class="go" id="moDone">Complete quest</button></div>`;
 const upd=()=>{if(!$('moParty'))return;// the dialog box is shared: ignore typing in a later dialog
  const all=[...mo.querySelectorAll('[data-o]')].every(c=>c.checked);const p=$('moParty').value;
  const xp=askPages?Math.round(pagesIn()*3*(rested()?2:1)*(p?partyMul():1)):quote(min,{allObj:all,boss,party:p});const ap=noAP?0:askPages?pagesIn()/AP.pages:min/AP.min()+(boss?AP.boss:0);$('moGain').textContent=`+${xp} XP${rested()?' (rested 2×)':''}${ap?` · +${apf(Math.min(ap,AP.questLeft()))} AP`:''}`;return {xp,all,p,ap,pages:askPages?pagesIn():0}};
 mo.oninput=upd;upd();ov.classList.add('on');$('moDone').focus();
 $('moDone').onclick=()=>{const r=upd();ov.classList.remove('on');withUndo(()=>{onDone(r);if(r.ap)earnAP(r.ap,'quest',true)})};
}
ov.addEventListener('click',e=>{if(e.target===ov||e.target.closest('[data-close]'))ov.classList.remove('on')});
document.addEventListener('keydown',e=>{if(e.key==='Escape')ov.classList.remove('on')});

// ---------- actions ----------
document.addEventListener('click',async e=>{
 const t=e.target.closest('button');if(!t||!loaded)return;const D=t.dataset;
 if(D.iron!==undefined){const i=+D.iron;const p=PLAN[i%7];
  openQuest({title:p.t,icon:'iron',col:'#ff8a2a',sections:ironObj(p),min:p.min,onDone:r=>{state.iron.done.push(i);award({xp:r.xp,prof:'iron',st:p.st,txt:`Iron Path: ${p.t}`,party:r.p,stars:stars('iron')})}})}
 else if(D.ironboss!==undefined){const ch=IRONCH[state.iron.ch];
  openQuest({title:'Boss: '+ch.boss.n,icon:'boss',col:'#e05656',sections:[['Objectives',ch.boss.obj.map(o=>[o])]],min:ch.boss.min,boss:1,onDone:r=>{state.iron.ch++;state.iron.done=[];award({xp:r.xp,prof:'iron',st:'STR',txt:`Boss defeated: ${ch.boss.n}`,boss:true,stars:stars('iron-boss')})}})}
 else if(D.ironnext!==undefined){state.iron={tier:state.iron.tier+1,ch:0,done:[]};toast(`Iron Path ${ROMAN[Math.min(7,state.iron.tier-1)]} begins. Go a little heavier.`);save();render()}
 else if(D.daily==='d-road'){const dest=PLACE[state.map.to];if(!dest)return;
  openQuest({title:'Road quest: march toward '+dest.n,icon:'boot',col:'#e3b35b',sections:[['Objective',[['Spend 20 minutes moving: a walk, a hike, the treadmill or active chores','20 min','Without a step tracker, this is how you travel.']]]],min:20,noAP:1,
   onDone:r=>{state.daily.done.push('d-road');award({xp:r.xp,prof:'iron',st:'END',txt:'Road quest: marched toward '+dest.n,party:r.p,stars:stars('d-road')});earnAP(AP.road(),'road',true)}})}
 else if(D.daily){const base=DAILY.find(x=>x.id===D.daily);const q=base?null:findQuest(D.daily);const d=base||{id:q.id,prof:q.prof,n:q.n,min:q.steps[0].min,diff:q.steps[0].diff};
  openQuest({title:d.n,icon:d.walk?'walk':d.id==='d-dish'?'dish':d.prof,col:PROF[d.prof].c,sections:[['Objective',[[d.walk?`Walk ${state.walkGoal} miles`:d.n,d.min+' min']]]],min:d.min,askMiles:d.walk,party:d.q?.party,
   onDone:r=>{state.daily.done.push(d.id);const txt=d.walk?`Daily walk: ${+($('moMiles')?.value||0)} mi`:d.n;award({xp:r.xp,prof:d.prof,st:d.st,diff:d.diff,txt,party:r.p,stars:stars(d.id)})}})}
 else if(D.cache!==undefined){state.cacheWk=weekStart();award({xp:100,prof:null,txt:'Weekly cache opened'})}
 else if(D.rep){const q=findQuest(D.rep);const st=q.steps[0];
  openQuest({title:q.n,icon:q.prof,col:PROF[q.prof].c,sections:[['Objective',[[st.n,st.min+' min']]]],min:st.min,party:q.party,onDone:r=>{state.reps[q.id]=(state.reps[q.id]||0)+1;award({xp:r.xp,prof:q.prof,diff:st.diff,txt:q.n,party:r.p,stars:stars(q.id)})}})}
 else if(D.step){const [id,ix]=D.step.split(':');const q=findQuest(id);const st=q.steps[+ix];
  openQuest({title:(st.boss?'Boss: ':'')+st.n,icon:st.boss?'boss':q.prof,col:st.boss?'#e05656':PROF[q.prof].c,sections:[[q.n,[[st.n,st.min+' min','Difficulty '+st.diff]]]],min:st.min,boss:st.boss,party:q.party,
   onDone:r=>{(state.prog[id]=state.prog[id]||[]).push(+ix);const fin=state.prog[id].length>=q.steps.length;award({xp:r.xp,prof:q.prof,diff:st.diff,txt:(st.boss?'Boss defeated: ':'')+st.n+(fin?` (${q.n} complete)`:''),party:r.p,boss:!!st.boss,stars:stars(q.id)})}})}
 else if(D.trial){const k=D.trial,ri=Math.min(3,Math.floor((state.cap[k]-1)/25));
  openQuest({title:'Rank trial: '+PROF[k].trial[ri],icon:'boss',col:PROF[k].c,sections:[['Trial',[[PROF[k].trial[ri]]]]],min:30,boss:1,onDone:r=>{state.cap[k]+=25;award({xp:r.xp,prof:k,txt:`${PROF[k].n}: reached ${RANKS[ri+1]}`,boss:true,stars:stars('trial')})}})}
 else if(D.book){const b=state.books.find(x=>x.id===D.book);const diff=Math.min(100,Math.max(1,Math.round(b.pages/5)));
  openQuest({title:b.t,icon:'lore',col:PROF.lore.c,sections:[['Reading session',[['Read','','Log the pages you read below.']]]],min:0,askPages:Math.max(1,b.pages-b.read),onDone:r=>{const pg=r.pages;b.read=Math.min(b.pages,b.read+pg);let xp=r.xp,txt=`Read ${pg} pages of ${b.t}`;
   if(b.read>=b.pages){b.done=true;xp+=150*(rested()?2:1);txt=`Boss defeated: finished ${b.t}`}award({xp,prof:'lore',diff,txt,party:r.p,boss:b.done,stars:stars('book')+(b.done?stars('book-done'):0)})}})}
 else if(D.accept){state.accepted.push(D.accept);toast('Quest accepted');save();render()}
 else if(D.arm){const k=D.arm;if(qArm!==k){qArm=k;render();return}qArm='';const [kind,id]=[k.slice(0,k.indexOf(':')),k.slice(k.indexOf(':')+1)];
  if(kind==='bookdel'){const b=state.books.find(x=>x.id===id);state.books=state.books.filter(x=>x.id!==id);toast(b?`Removed ${b.t}. Pages already logged keep their XP.`:'Removed')}
  else if(kind==='buy'){buyReward(id);return}
  else if(kind==='drop'){state.accepted=state.accepted.filter(x=>x!==id);delete state.prog[id];toast('Quest dropped. It is back on the offers list.')}
  save();render()}
 else if(D.rerun){delete state.prog[D.rerun];const q=findQuest(D.rerun);toast(`${q?q.n:'Quest'} is ready to run again`);save();render()}
 else if(D.rwdel){state.rewards=state.rewards.filter(r=>r.id!==D.rwdel);save();render()}
 else if(D.retire){updateDoc(doc(fs,'quests',D.retire),{gone:true}).catch(err=>toast('Could not retire: '+(err.code||'error')))}
 else if(D.unallow){updateDoc(doc(fs,'meta','allow'),{emails:arrayRemove(D.unallow)}).catch(err=>toast('Could not remove: '+(err.code||'error')))}
});
document.addEventListener('change',e=>{if(e.target.id==='walkGoal'){const v=+e.target.value;if(v>0){state.walkGoal=Math.round(v*10)/10;save();render()}}});
document.addEventListener('submit',e=>{const f=e.target;
 if(f.id==='bookForm'){e.preventDefault();document.activeElement?.blur();state.books.push({id:'b'+Date.now(),t:$('bkT').value.trim(),pages:Math.max(10,+$('bkP').value||300),read:0});save();render()}
 else if(f.id==='rwForm'){e.preventDefault();const t=$('rwTxt').value.trim();if(!t)return;state.rewards.push({id:'r'+Date.now(),lvl:Math.max(2,+$('rwLvl').value||5),t});$('rwTxt').value='';save();render()}
 else if(f.id==='profForm'){e.preventDefault();profile.name=$('pfName').value.trim()||profile.name;profile.iron=$('pfIron').checked;toast('Profile saved');save();render()}
 else if(f.id==='allowForm'){e.preventDefault();const em=$('allowEmail').value.trim().toLowerCase();if(!em)return;updateDoc(doc(fs,'meta','allow'),{emails:arrayUnion(em)}).then(()=>{$('allowEmail').value='';toast('Added '+em)}).catch(err=>toast('Could not add: '+(err.code||'error')))}
});
$('signOut').onclick=()=>{unsubs.forEach(f=>f());unsubs=[];signOut(auth)};
$('impGo').onclick=async()=>{let s;try{s=JSON.parse($('impTxt').value);if(!s||typeof s.xp!=='number')throw 0}catch(e){$('impMsg').textContent="That doesn't look like a save.";return}
 const old=!lab&&Array.isArray(s.custom)?s.custom.filter(c=>c&&!c.gone&&PROF[c.prof]&&Array.isArray(c.steps)):[];delete s.custom;
 state=merge(s);
 // the prototype showed every starter chain, so accept the ones with progress
 STARTER_OFFER.forEach(q=>{if((state.prog[q.id]||[]).length&&!state.accepted.includes(q.id))state.accepted.push(q.id)});
 // bring custom quests over as your own, keeping their progress
 for(const c of old){try{const ref=await addDoc(collection(fs,'quests'),{uid:me.uid,cid:active,by:profile.name,prof:c.prof,type:c.type,n:String(c.n).slice(0,120),scope:'me',steps:c.steps.slice(0,12),party:c.party?1:0,gone:false,at:Date.now()});
  if(state.prog[c.id]){state.prog[ref.id]=state.prog[c.id];delete state.prog[c.id]}if(state.reps[c.id]){state.reps[ref.id]=state.reps[c.id];delete state.reps[c.id]}}catch(e){}}
 $('impMsg').textContent='Imported.';$('impTxt').value='';save();render()};

// ---------- Quest Creator ----------
$('cfProf').innerHTML=Object.entries(PROF).filter(([k])=>k!=='iron').map(([k,P])=>`<option value="${k}">${P.n}</option>`).join('');
const stepLi=(s={n:'',min:20,diff:5,boss:false})=>`<li><input aria-label="Step" placeholder="Step" value="${esc(s.n)}"><input aria-label="Minutes" type="number" min="5" value="${Number(s.min)||20}" title="Minutes"><input aria-label="Difficulty" type="number" min="1" max="100" value="${Number(s.diff)||5}" title="Difficulty"><label class="bx"><input type="checkbox" ${s.boss?'checked':''}>Boss</label><button type="button" class="ghost mini" data-rm aria-label="Remove step">✕</button></li>`;
const setSteps=a=>$('cfSteps').innerHTML=a.map(stepLi).join('');
setSteps([{}].map(()=>({n:'',min:20,diff:5})));
$('cfAdd').onclick=()=>$('cfSteps').insertAdjacentHTML('beforeend',stepLi());
$('cfSteps').addEventListener('click',e=>{if(e.target.closest('[data-rm]')&&$('cfSteps').children.length>1)e.target.closest('li').remove()});
$('cf').addEventListener('submit',async e=>{e.preventDefault();
 if(lab){toast('Test mode: new quests would reach the whole family, so the Quest Creator is paused. Exit test mode to make one.');return}
 const steps=[...$('cfSteps').children].map(li=>{const i=li.querySelectorAll('input');return {n:i[0].value.trim().slice(0,120),min:Math.max(5,Math.min(240,+i[1].value||20)),diff:Math.min(100,Math.max(1,+i[2].value||5)),boss:i[3].checked}}).filter(s=>s.n);
 const type=$('cfType').value,n=$('cfName').value.trim().slice(0,120);if(!n)return;
 if(!steps.length)steps.push({n,min:20,diff:5,boss:false});
 const scope=$('cfScope').value;
 const q={uid:me.uid,cid:active,by:profile.name,prof:$('cfProf').value,type,n,scope,steps:type==='chain'?steps:[steps[0]],party:$('cfParty').value?1:0,gone:false,at:Date.now()};
 try{const ref=await addDoc(collection(fs,'quests'),q);if(scope==='me'||scope==='offer'){if(scope==='offer'){state.accepted.push(ref.id);save()}}
  $('cf').reset();setSteps([{n:'',min:20,diff:5}]);toast('Quest created: '+n);location.hash='board'}
 catch(err){toast('Could not create: '+(err.code||'error'))}});
// Plan with Claude (owner): copy a prompt, paste Claude's JSON answer back
const planPrompt=goal=>`Plan this goal as an RPG-style quest chain for my family quest board. Break it into 3 to 10 ordered steps, each one sitting of 10 to 90 minutes, with clear concrete first steps. The last step is the "boss": a milestone that proves the goal is done. Difficulty is 1 to 100 on a profession skill scale where 1 is a total beginner task and 100 is master level; a beginner's first project mostly sits between 1 and 25 and rises step by step. Professions: bard (music), tink (electronics, microcontrollers, making things), cook, hearth (household chores), lore (reading and learning), fellow (activities with family). Goal: ${JSON.stringify(goal)}. Reply with JSON only: {"prof":"one of the profession keys","steps":[{"n":"short step name","min":number,"diff":number,"boss":boolean}]}`;
$('cfCopy').onclick=async()=>{const g=$('cfName').value.trim();if(!g){$('cfCopyMsg').textContent='Type a goal first.';return}
 try{await navigator.clipboard.writeText(planPrompt(g));$('cfCopyMsg').textContent='Copied. Paste it to Claude, then paste the answer below.'}catch(e){$('cfPaste').value=planPrompt(g);$('cfCopyMsg').textContent='Copy the prompt from the box below.'}};
$('cfImport').onclick=()=>{try{const raw=$('cfPaste').value;const r=JSON.parse(raw.slice(raw.indexOf('{'),raw.lastIndexOf('}')+1));
 if(!Array.isArray(r.steps)||!r.steps.length)throw 0;setSteps(r.steps.slice(0,12).map(s=>({n:String(s.n||'').slice(0,120),min:Math.max(5,Math.min(240,+s.min||20)),diff:Math.max(1,Math.min(100,+s.diff||5)),boss:!!s.boss})));
 if(PROF[r.prof]&&r.prof!=='iron')$('cfProf').value=r.prof;$('cfType').value='chain';$('cfPaste').value='';$('cfCopyMsg').textContent='Plan loaded. Edit anything, then create.'}
 catch(e){$('cfCopyMsg').textContent="Couldn't read that answer. Paste only Claude's JSON."}};

// ---------- character creator ----------
// draft look being edited: for your active character, or for another one from the admin tab
let draft=null,draftFor='';
function looksHtml(look,lvl,admin){
 return LOOK_SLOTS.map(([slot,label])=>`<div class="lslot"><div class="sect">${label}</div><div class="lopts">${LOOK[slot].filter(o=>slot!=='skin'||skinOk(o,look.race||'human')).map(([id,name,need,val])=>{
  const locked=!admin&&!settings.unlockAll&&lvl<need&&!(state.looks||[]).includes(slot+':'+id);const on=look[slot]===id;
  const sw=typeof val==='string'?`<span class="sw" style="background:${val}"></span>`:heroSvg({...look,[slot]:id},40);
  return `<button type="button" class="lopt ${on?'on':''}" ${locked?'disabled':''} data-look="${slot}:${id}" title="${esc(name)}${locked?' · unlocks at level '+need:''}">${sw}<span>${locked?'Lv '+need:esc(name)}</span></button>`}).join('')}</div></div>`).join('');
}
function renderLooks(){if(!loaded)return;if(draftFor!==active||!draft){draft={...profile.look};draftFor=active}
 $('lkPrev').innerHTML=heroSvg(draft,144,false);
 $('lkOpts').innerHTML=looksHtml(draft,lvlFrom(state.xp).l,false);
 const changed=JSON.stringify(draft)!==JSON.stringify(profile.look);$('lkSave').disabled=!changed;$('lkUndo').disabled=!changed;
 const next=LOOK_SLOTS.flatMap(([slot])=>LOOK[slot].filter(o=>o[2]>lvlFrom(state.xp).l)).sort((a,b)=>a[2]-b[2])[0];
 $('lkNext').textContent=settings.unlockAll?'Everything is unlocked.':next?`Next unlock at level ${next[2]}: ${next[1]}.`:'You have unlocked every look.';}
document.addEventListener('click',e=>{const b=e.target.closest('[data-look]');if(!b||b.disabled)return;const [slot,id]=b.dataset.look.split(':');
 if(b.closest('#mo')){aDraft[slot]=id;aDraft=normLook(aDraft);$('aPrev').innerHTML=heroSvg(aDraft,96,false);$('aOpts').innerHTML=looksHtml(aDraft,99,true);return}
 draft[slot]=id;draft=normLook(draft);renderLooks()});
document.addEventListener('hq-heroes',()=>{if(!loaded)return;render();if(aDraft&&$('aPrev')){$('aPrev').innerHTML=heroSvg(aDraft,96,false);$('aOpts').innerHTML=looksHtml(aDraft,99,true)}});
$('lkSave').onclick=()=>{profile.look={...draft};save();toast('Look saved');render()};
$('lkUndo').onclick=()=>{draft={...profile.look};renderLooks()};
$('lkRandom').onclick=()=>{const l=lvlFrom(state.xp).l;LOOK_SLOTS.forEach(([slot])=>{const ok=LOOK[slot].filter(o=>settings.unlockAll||o[2]<=l);if(slot==='skin')ok.splice(0,ok.length,...ok.filter(o=>skinOk(o,draft.race)));draft[slot]=ok[Math.floor(Math.random()*ok.length)][0]});draft=normLook(draft);renderLooks()};
$('switchSel').onchange=e=>{if(lab)return;loadChar(e.target.value);draft=null;toast('Now playing as '+profile.name);render()};

// ---------- admin (owner only) ----------
let aDraft=null,armed='';
const STAR_BUILTIN=[['d-dish','Dishes (daily)'],['d-walk','Daily walk'],['d-road','Road quest'],['iron','Iron Path workout'],['iron-boss','Iron Path boss'],['book','Reading session'],['book-done','Finishing a book (extra)'],['trial','Rank trial']];
const starInput=(k,label,bare)=>`<span class="starin${bare?' bare':''}">★<input type="number" min="0" max="${STAR_MAX}" step="1" data-astars="${esc(k)}" value="${stars(k)}" aria-label="Stars for ${esc(label)}"></span>`;
function renderAdmin(){if(!isOwner||!loaded)return;
 $('aChars').innerHTML=Object.entries(chars).sort((a,b)=>(a[1].name||'').localeCompare(b[1].name||'')).map(([id,c])=>`<div class="member">${heroSvg(c.look,30)}<div><div class="nm">${esc(c.name)}</div><div class="mt">${c.email?esc(c.email):'No login: anyone in the family can play'} · Lv ${Number(c.level)||1} · ${Number(c.xp)||0} XP${(p=>p?` · ${p>0?'+':''}${p} XP waiting until they next play`:'')(pendingGrants(c))}</div></div><button class="mini" data-aedit="${esc(id)}">Edit</button></div>`).join('');
 $('allowList').innerHTML=(allow.emails||[]).map(e=>`<div class="q"><span></span><div class="nm">${esc(e)}${e===allow.owner?' (you)':''}</div>${e===allow.owner?'':`<button class="ghost mini" data-unallow="${esc(e)}">Remove</button>`}</div>`).join('');
 const all=Object.values(quests);
 setHTML('aQuests',all.length?all.sort((a,b)=>(a.gone?1:0)-(b.gone?1:0)).map(q=>`<div class="q ${q.gone||q.bad?'lock':''}">${spr(PROF[q.prof]?q.prof:'boss',24,PROF[q.prof]?.c)}<div><div class="nm">${esc(String(q.n??q.id))}</div><div class="mt">${q.bad?'<b class="danger">Broken, hidden from the board</b> · ':''}${esc(PROF[q.prof]?.n||'')} · ${esc(String(q.type??''))} · by ${esc(String(q.by||'?'))}${q.gone?' · retired':''}</div>
  <div class="row" style="margin-top:6px;align-items:center"><select data-ascope="${esc(q.id)}" aria-label="Who it's for" style="max-width:260px">${[['me','Just the maker'],['offer','Offer to the family'],['house','Household board']].map(([v,l])=>`<option value="${v}" ${q.scope===v?'selected':''}>${l}</option>`).join('')}</select>${starInput(q.id,q.n)}</div></div>
  <div style="display:grid;gap:6px"><button class="ghost mini" data-agone="${esc(q.id)}">${q.gone?'Restore':'Retire'}</button>${armed==='qdel:'+q.id?`<button class="mini danger" data-aqdel="${esc(q.id)}">Confirm delete</button>`:`<button class="ghost mini" data-aqdel="${esc(q.id)}">Delete</button>`}</div></div>`).join(''):'<p class="empty">No custom quests yet.</p>');
 setHTML('aStarters',STARTER.map(q=>`<label class="check"><input type="checkbox" data-astarter="${q.id}" ${shown(q)?'checked':''}> ${esc(q.n)} <span class="sub">· ${q.type==='repeat'?'household':'offer'}</span></label>${starInput(q.id,q.n)}`).join(''));
 if(!document.activeElement?.closest('#aStarsBuiltin'))$('aStarsBuiltin').innerHTML=STAR_BUILTIN.map(([k,l])=>`<label>${l}${starInput(k,l,1)}</label>`).join('');
 if(document.activeElement?.closest('#aSettings'))return;
 $('aReset').value=settings.resetHour;$('aRested').checked=settings.rested!==false;$('aParty').value=settings.partyPct;$('aUnlock').checked=!!settings.unlockAll;$('aRoad').value=settings.roadAP??5;$('aApSteps').value=settings.apSteps||1000;$('aApMin').value=settings.apMin||10;$('aApDay').value=settings.apDay??10;$('aMapStyle').value=settings.mapStyle||'pixel';
}
function adminEdit(id){const c=chars[id];if(!c)return;aDraft=normLook(c.look);armed='';
 mo.innerHTML=`<header>${heroSvg(c.look,32)}<h2>Edit ${esc(c.name)}</h2><button class="ghost" data-close>Close</button></header><div class="body" style="display:grid;gap:14px">
  <label>Name<input id="aeName" maxlength="30" value="${esc(c.name)}"></label>
  <label>Login email (leave empty for a character without a login)<input id="aeEmail" type="email" value="${esc(c.email||'')}" ${c.email===myEmail?'disabled':''}></label>
  <label class="check"><input type="checkbox" id="aeIron" ${c.iron?'checked':''}> Iron Path workouts</label>
  <div class="row"><label>Give or take XP<input id="aeXP" type="number" value="0" step="10"></label><label style="flex:2 1 200px">Reason (shows in their log)<input id="aeWhy" placeholder="Bonus for helping out"></label></div>
  <div><div class="sect">Look</div><div class="lookgrid"><div class="lprev" id="aPrev">${heroSvg(aDraft,96,false)}</div><div id="aOpts">${looksHtml(aDraft,99,true)}</div></div></div>
  <div class="row"><button class="ghost" id="aeReset">Reset progress</button><button class="ghost danger" id="aeDel" ${id===ownCid?'disabled':''}>Delete character</button></div>
  <div class="err" id="aeErr"></div>
 </div><div class="foot"><span class="sub">Changes reach them right away.</span><button class="go" id="aeSave">Save changes</button></div>`;
 ov.classList.add('on');
 $('aeSave').onclick=async()=>{// re-read: the dialog may have been open while they played
  const c=chars[id];if(!c){$('aeErr').textContent='That character was removed.';return}const dx=Math.round(+$('aeXP').value||0);
  const em=$('aeEmail').value.trim().toLowerCase();
  if(em&&Object.entries(chars).some(([k,v])=>k!==id&&v.email===em)){$('aeErr').textContent='Another character already uses that email.';return}
  const upd={name:$('aeName').value.trim()||c.name,iron:$('aeIron').checked,look:{...aDraft},adminRev:increment(1)};
  // XP changes are sent as a grant that the hero's own game applies the next time it runs (roadmap 1.2),
  // so the admin never writes their saved progress and can't clobber a live session
  const why=$('aeWhy').value.trim()||'Adjusted by the admin';
  if(c.email!==myEmail)upd.email=em;
  if(dx){const keep=(c.grants||[]).filter(g=>Date.now()-g.ts<GRANT_DAYS*864e5);upd.grants=[...keep,{id:'g'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),xp:dx,why,ts:Date.now()}]}
  try{const ref=doc(fs,'chars',id);
   await updateDoc(ref,upd);if(em&&!(allow.emails||[]).includes(em))await updateDoc(doc(fs,'meta','allow'),{emails:arrayUnion(em)});
   if(id===active&&!lab){profile.name=upd.name;profile.iron=upd.iron;profile.look=upd.look;draft=null}ov.classList.remove('on');toast('Saved '+upd.name)}
  catch(err){$('aeErr').textContent='Could not save: '+(err.code||'error')}};
 const two=(btn,key,label,run)=>{btn.onclick=async()=>{if(armed!==key){armed=key;btn.textContent=label;btn.classList.add('danger');return}await run()}};
 two($('aeReset'),'reset:'+id,'Click again to reset everything',async()=>{try{await updateDoc(doc(fs,'chars',id),{state:fresh(),xp:0,level:1,adminRev:increment(1),stateRev:increment(1),rev:increment(1)});ov.classList.remove('on');toast('Progress reset')}catch(err){$('aeErr').textContent='Could not reset: '+(err.code||'error')}});
 two($('aeDel'),'del:'+id,'Click again to delete for good',async()=>{try{await deleteDoc(doc(fs,'chars',id));ov.classList.remove('on');toast('Deleted '+c.name)}catch(err){$('aeErr').textContent='Could not delete: '+(err.code||'error')}});
}
document.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b||!isOwner)return;const D=b.dataset;
 if(D.aedit)adminEdit(D.aedit);
 else if(D.agone){const q=quests[D.agone];updateDoc(doc(fs,'quests',q.id),{gone:!q.gone}).catch(err=>toast('Could not change: '+(err.code||'error')))}
 else if(D.aqdel){if(armed!=='qdel:'+D.aqdel){armed='qdel:'+D.aqdel;renderAdmin();return}deleteDoc(doc(fs,'quests',D.aqdel)).catch(err=>toast('Could not delete: '+(err.code||'error')))}
});
document.addEventListener('change',e=>{const t=e.target;if(!isOwner)return;
 if(t.dataset.ascope)updateDoc(doc(fs,'quests',t.dataset.ascope),{scope:t.value}).then(()=>toast('Updated')).catch(err=>toast('Could not change: '+(err.code||'error')));
 if(t.dataset.astars){const k=t.dataset.astars,n=Math.max(0,Math.min(STAR_MAX,Math.round(+t.value)||0));t.value=n;
  settings={...settings,stars:{...(settings.stars||{}),[k]:n}};setDoc(doc(fs,'meta','settings'),settings).then(()=>toast(`Pays ${n} ★`)).catch(err=>toast('Could not save: '+(err.code||'error')))}
 if(t.dataset.astarter){const id=t.dataset.astarter;const h=new Set(settings.hideStarters||[]);t.checked?h.delete(id):h.add(id);setDoc(doc(fs,'meta','settings'),{...settings,hideStarters:[...h]}).catch(err=>toast('Could not save: '+(err.code||'error')))}});
$('aSettings').onsubmit=e=>{e.preventDefault();const ns={...settings,resetHour:Math.max(0,Math.min(23,+$('aReset').value||0)),rested:$('aRested').checked,partyPct:Math.max(0,Math.min(100,+$('aParty').value||0)),unlockAll:$('aUnlock').checked,roadAP:Math.max(0,Math.min(50,+$('aRoad').value||0)),apSteps:Math.max(100,Math.min(10000,+$('aApSteps').value||1000)),apMin:Math.max(1,Math.min(120,+$('aApMin').value||10)),apDay:Math.max(0,Math.min(100,+$('aApDay').value||0)),mapStyle:$('aMapStyle').value};
 setDoc(doc(fs,'meta','settings'),ns).then(()=>toast('Settings saved')).catch(err=>toast('Could not save: '+(err.code||'error')))};
$('aNew').onsubmit=async e=>{e.preventDefault();const n=$('anName').value.trim();const em=$('anEmail').value.trim().toLowerCase();if(!n)return;
 if(em&&Object.values(chars).some(v=>v.email===em)){toast('A character already uses that email');return}
 try{await addDoc(collection(fs,'chars'),{name:n.slice(0,30),email:em,look:{...DEFAULT_LOOK},iron:false,level:1,xp:0,state:fresh(),adminRev:0,at:serverTimestamp()});
  if(em&&!(allow.emails||[]).includes(em))await updateDoc(doc(fs,'meta','allow'),{emails:arrayUnion(em)});
  $('aNew').reset();toast('Created '+n+(em?'. They can sign in with '+em:''))}catch(err){toast('Could not create: '+(err.code||'error'))}};

const hourName=h=>h===0?'12 AM':h<12?h+' AM':h===12?'12 PM':(h-12)+' PM';
$('aReset').innerHTML=Array.from({length:24},(_,h)=>`<option value="${h}">${hourName(h)}</option>`).join('');
const siteUrl=location.origin+location.pathname;$('invLink').value=siteUrl;
$('invCopy').onclick=async()=>{const t=`Join our family quest board! Open ${siteUrl} and sign in with Google, or create an account with your email. Use the email I added for you. Then pick your character's look on the Character tab and start a quest.`;
 try{await navigator.clipboard.writeText(t);$('invMsg').textContent='Copied. Paste it into a text or email.'}catch(e){$('invLink').value=t;$('invLink').select();$('invMsg').textContent='Copy the text in the box.'}};

// ---------- world map & travel ----------
let selPlace='',selQM='';
const myLevel=()=>lvlFrom(state.xp).l;
const canEnter=id=>myLevel()>=REGION[PLACE[id].r].lv;
// Action Points (AP) pay for travel. Steps, quests, reading and the daily Road quest earn them.
// AP go straight down the road you're on; otherwise they wait in your pool (20 AP, +0.5 per STR point).
const apf=n=>r1(n).toLocaleString();
const AP={pages:10,boss:3,
 steps:()=>Math.max(100,+settings.apSteps||1000),min:()=>Math.max(1,+settings.apMin||10),day:()=>Math.max(0,settings.apDay??10),
 road:()=>r1((+settings.roadAP||5)+.1*(statPts('END')-1)),
 cap:()=>r1(20+.5*(statPts('STR')-1)),
 today:()=>{const m=state.map;if(!m.apd||m.apd.day!==gameDay())m.apd={day:gameDay()};return m.apd},
 questLeft:()=>Math.max(0,AP.day()-(AP.today().quest||0))};
const AP_SRC={steps:'steps',quest:'quests',road:'the Road quest',lab:'the Test lab'};
// join: add to the toast that's already showing (a quest's XP line)
function earnAP(n,src,join){const m=state.map,d=AP.today();
 if(src==='quest')n=Math.min(n,AP.questLeft());
 if(r1(n)<=0){if(src==='quest')toast((join&&toastTxt?toastTxt+' · ':'')+'no more quest AP today');return ''}
 d[src]=r1((d[src]||0)+n);
 const pct=fxSum('ap');if(pct&&src!=='lab')n*=1+pct/100;n=r1(n);
 let t=`+${apf(n)} AP`,arrived=false;
 if(m.to){m.prog=r1(m.prog+n);if(m.prog>=roadLen(m.at,m.to))arrived=true;else t+=` · ${apf(roadLen(m.at,m.to)-m.prog)} AP to ${PLACE[m.to].n}`}
 else{const room=AP.cap()-m.ap;m.ap=r1(Math.min(AP.cap(),m.ap+n));t+=room<n?` · pool full (${apf(m.ap)} AP)`:` · ${apf(m.ap)} AP ready`}
 toast(join&&toastTxt?toastTxt+' · '+t:t);
 if(arrived)arrive(true);else{save();render()}
 return t}
function setOut(dest){const m=state.map;if(m.to){toast('Finish your current journey first');return}
 const len=roadLen(m.at,dest);if(!len)return;if(!canEnter(dest)){toast(`${REGION[PLACE[dest].r].n} opens at level ${REGION[PLACE[dest].r].lv}`);return}
 m.to=dest;const use=r1(Math.min(m.ap,len));m.ap=r1(m.ap-use);m.prog=use;
 toast(use>=len?`You spend ${apf(use)} AP`:`You set out for ${PLACE[dest].n}`+(use?` (${apf(use)} AP spent, ${apf(len-use)} to go)`:` (${apf(len)} AP to go)`));
 if(m.prog>=len)arrive(true);else{save();render()}}
// Turn back: return to where you set out; the AP spent on the road goes back to the pool, less 1
const turnRefund=()=>refundOf(state.map.prog);
let turnArmed=false;
const turnBtn=()=>`<button class="ghost" data-turnback style="margin-top:8px">${turnArmed?`Tap again: back to ${esc(PLACE[state.map.at].n)}, +${apf(turnRefund())} AP`:'Turn back'}</button>`;
function turnBack(){const m=state.map;if(!m.to)return;if(!turnArmed){turnArmed=true;renderMap();return}
 turnArmed=false;const back=turnRefund(),cap=AP.cap();const got=r1(Math.min(back,Math.max(0,cap-m.ap)));m.ap=r1(Math.min(cap,m.ap+back));const from=PLACE[m.to].n;m.to='';m.prog=0;selPlace='';
 toast(`You turned back from the road to ${from}. +${apf(got)} AP back${got<back?' (pool full)':''}`);save();render()}
function arrive(join){const m=state.map,len=roadLen(m.at,m.to),p=PLACE[m.to];const pre=join?toastTxt:'';
 m.ap=r1(Math.min(AP.cap(),m.ap+Math.max(0,m.prog-len)));m.at=m.to;m.to='';m.prog=0;selPlace='';
 const first=!m.visited.includes(p.id);
 if(first)m.visited.push(p.id);
 const msg=award({xp:first?DISCOVER_XP[p.k]:15,prof:null,st:'END',txt:`${first?'Discovered':'Arrived at'} ${p.n}`,nohit:true});
 toast(`${pre?pre+' · ':''}${first?'Discovered':'Arrived at'} ${p.n}! ${msg}`)}
function logSteps(total){total=Math.max(0,Math.round(total));const day=gameDay(),m=state.map;const prev=m.steps[day]||0;
 if(total<=prev){toast(`Today's ${prev.toLocaleString()} steps are already counted`);return}
 m.steps[day]=total;const ks=Object.keys(m.steps).sort();if(ks.length>60)delete m.steps[ks[0]];
 const xp=Math.min(100,Math.floor(total/200))-Math.min(100,Math.floor(prev/200));
 if(xp>0)award({xp,prof:null,st:'END',txt:`Walked ${(total-prev).toLocaleString()} steps`,nohit:true});
 earnAP((total-prev)/AP.steps(),'steps',xp>0);
 const hit=encHit(Math.floor((total-prev)/100*(1+.01*statPts('END'))),'steps');if(hit){toast(toastTxt+' · '+hit);save();render()}}
// Shortcut steps belong to whoever is signed in on that phone, not to a shared hero they last played
function takePending(){if(pendingSteps!=null){const n=pendingSteps;pendingSteps=null;
 if(!lab&&ownCid&&active!==ownCid&&chars[ownCid]){loadChar(ownCid);draft=null;render()}logSteps(n)}}
const pxg=(svgStr,x,y)=>`<g transform="translate(${x},${y})">${svgStr}</g>`;
// the SVG layer over the map art: fog, route, labels, tap areas and heroes (redrawn when the zoom changes)
const placeBox=p=>(typeof LMBOX!=='undefined'&&LMBOX[p.id])||[p.x-24,p.y-28,p.x+24,p.y+12];
function mapLayer(art,cstyle){if(!loaded)return;if(art===undefined){const st=(()=>{try{return localStorage.getItem('hq-mapstyle')}catch(e){return null}})()||settings.mapStyle||'pixel';art=st==='pixel';cstyle=st==='classic'?'pixel':st}
 const m=state.map,lv=myLevel(),here=PLACE[m.at],to=PLACE[m.to],inv=1/cam.s,hk=Math.max(2/WORLD_S,.8/cam.s);
 const P=MAPSTYLES[cstyle]||MAPSTYLES.pixel;let s='';
 REGIONS.forEach(r=>{if(lv<r.lv)s+=art?`<image href="art/fog-${r.id}.png" x="0" y="0" width="1000" height="640" preserveAspectRatio="none" class="fog"/>`:`<path d="${r.shape}" fill="${P.fog}"/>`});
 const along=(a,b,f)=>{const pts=roadPoints(a,b);const n=Math.max(1,Math.round(f*(pts.length-1)));return pts.slice(0,n+1)};
 if(to){const f=Math.min(1,m.prog/roadLen(m.at,m.to));const pts=along(m.at,m.to,f);s+=`<polyline points="${pts.map(p=>p.join(',')).join(' ')}" fill="none" stroke="#f4c34f" stroke-width="5" stroke-linecap="round" stroke-dasharray="2 6"/>`}
 REGIONS.forEach(r=>{const ps=PLACES.filter(p=>p.r===r.id);const cx=Math.min(900,Math.max(100,ps.reduce((a,p)=>a+p.x,0)/ps.length)),cy=Math.min(...ps.map(p=>p.y))-52;
  s+=`<text x="${cx}" y="${cy}" text-anchor="middle" class="rlabel">${esc(r.n)}</text><text x="${cx}" y="${cy+18}" text-anchor="middle" class="rlv">Level ${r.lv}${r.max<99?'–'+r.max:'+'}${lv<r.lv?' · locked':''}</text>`});
 PLACES.forEach(p=>{const seen=m.visited.includes(p.id);
  const [x0,y0,x1,y1]=placeBox(p),pad=Math.max(3,14*inv-(x1-x0)/2);
  s+=`<g data-place="${p.id}" class="place${selPlace===p.id?' sel':''}${p.id===m.at?' here':''}${lv<(REGIONS.find(r=>r.id===p.r)?.lv||0)?' locked':''}"><rect x="${x0-pad}" y="${y0-pad}" width="${x1-x0+2*pad}" height="${y1-y0+2*pad}" rx="6" fill="transparent" stroke="${selPlace===p.id?'#f4c34f':'none'}" stroke-width="${2*inv}"/><text x="${(x0+x1)/2}" y="${y1+pad+13*inv}" text-anchor="middle" class="plabel">${esc(p.n)}${seen?'':' ?'}</text></g>`});
 // monsters waiting near places
 // overworld scale (Josh's pick B): small figures with a soft ground shadow, big invisible tap areas
 const shd=(cx,cy,w)=>`<ellipse cx="${cx}" cy="${cy}" rx="${w*.34}" ry="${w*.11}" fill="#0d1408" opacity=".4"/>`;
 const SPOT=Object.fromEntries((WORLD.spots||[]).map(s=>[s.id,s]));
 const encAt={};(state.enc||[]).forEach(e=>{const P=PLACE[e.at];if(!P)return;const sp=SPOT[e.spot];const k=sp?1:(encAt[e.at]=(encAt[e.at]||0)+1);const [,y0,x1]=placeBox(P),w=16*hk;
  const cx=sp?sp.x:x1-w*.1+(k-1)*w*.8,foot=sp?sp.y:y0+w*.9,hit=Math.max(w,30*inv);
  s+=`<g class="monmk" data-enc="${e.id}"><title>${esc(MONSTERS[e.m].n)}: fight</title><rect x="${cx-hit/2}" y="${foot-w/2-hit/2}" width="${hit}" height="${hit}" fill="transparent"/>${shd(cx,foot-w*.08,w)}<image href="art/mon/${e.m}.png" x="${cx-w/2}" y="${foot-w}" width="${w}" height="${w}"/></g>`});
 // quest markers from the Map editor (hidden under fog and once done)
 (WORLD.marks||[]).forEach(q=>{const P=PLACE[q.at];if(!P||(state.qm||[]).includes(q.id)||lv<(REGION[P.r]?.lv||0))return;const w=14*hk,hit=Math.max(w,30*inv);
  s+=`<g class="qmk${selQM===q.id?' sel':''}" data-qm="${q.id}"><title>${esc(q.n)}</title><rect x="${q.x-hit/2}" y="${q.y-w-hit/2+w/2}" width="${hit}" height="${hit}" fill="transparent"/>${shd(q.x,q.y,w)}<path d="M${q.x},${q.y} l${-w*.42},${-w*.72} a${w*.48},${w*.48} 0 1,1 ${w*.84},0 z" fill="${selQM===q.id?'#ffe08a':'#f4c34f'}" stroke="#2a1a08" stroke-width="${w*.07}"/><text x="${q.x}" y="${q.y-w*.8}" text-anchor="middle" class="qbang" style="font-size:${w*.66}px">!</text></g>`});
 // family members
 const spots={};Object.entries(chars).forEach(([id,c])=>{if(id===active)return;const at=c.state?.map?.at;if(!PLACE[at])return;const k=spots[at]=(spots[at]||0)+1;const [x0,,x1,y1]=placeBox(PLACE[at]),hw=12*hk,cx=(x0+x1)/2-k*hw*.6;s+=shd(cx,y1,hw)+pxg(heroSvg(c.look,hw,false),cx-hw/2,y1-hw*76/48)});
 // you
 let yx=here.x,yy=here.y;if(to){const f=Math.min(1,m.prog/roadLen(m.at,m.to));const pts=along(m.at,m.to,f);[yx,yy]=pts[pts.length-1]}
 const hw=12*hk;if(!to){const [x0,,x1,y1]=placeBox(here);yx=(x0+x1)/2+hw*.6;yy=y1+2}else yy+=6;
 s+=shd(yx,yy,hw)+pxg(heroSvg(profile.look,hw,false),yx-hw/2,yy-hw*76/48);
 $('worldMap').innerHTML=s;
}
const setOutBtn=(id,len)=>`<button class="go" data-setout="${id}">${state.map.ap>=len?'Travel now':'Set out'} · ${len} AP</button>`;
function apCard(){const m=state.map,d=AP.today(),cap=AP.cap(),left=AP.questLeft();
 const src=[['steps','Steps'],['quest','Quests'],['road','Road quest'],['lab','Test lab']].filter(([k])=>d[k]).map(([k,n])=>`${n} ${apf(d[k])}`).join(' · ');
 return `<div class="card apcard"><header>${spr('boot',22,'#7fd3ff')}<h2>Action Points</h2><span class="badge">${apf(m.ap)} / ${apf(cap)} AP</span></header><div class="body">
  <div class="bar ap"><i style="width:${Math.min(100,100*m.ap/cap)}%"></i></div>
  <p class="sub" style="margin-top:6px">${m.to?'You are on the road, so new AP go straight into the journey.':'Roads cost AP. Setting out spends what you have, and AP you earn after that keep you moving.'}</p>
  <p class="sub">Earned today: ${src||'nothing yet'}.</p>
  <ul class="aphow"><li><b>Steps:</b> 1 AP per ${AP.steps().toLocaleString()}</li><li><b>Quests:</b> 1 AP per ${AP.min()} minutes, +${AP.boss} for a boss, reading 1 per ${AP.pages} pages (${apf(left)} of ${AP.day()} left today)</li><li><b>Road quest:</b> ${apf(AP.road())} AP a day</li>${fxSum('ap')?`<li><b>Gear and spells:</b> +${fxSum('ap')}% on all AP</li>`:''}</ul>
  <p class="sub">Your pool holds ${apf(cap)} AP (20, plus 0.5 for each Strength point above 1).</p></div></div>`}
// The painted world (2 MB, ~40 MB decoded) and its fog layer load only once the Map tab is first opened.
let mapSeen=false;
function renderMap(){if(!loaded)return;const m=state.map,lv=myLevel();
 const here=PLACE[m.at],to=PLACE[m.to];
 if(!mapSeen&&$('v-map').classList.contains('on'))mapSeen=true;
 if(mapSeen){
 const style=(()=>{try{return localStorage.getItem('hq-mapstyle')}catch(e){return null}})()||settings.mapStyle||'pixel';
 const cv=$('mapCanvas'),art=style==='pixel';$('mapImg').hidden=!art;cv.hidden=art;
 const cstyle=style==='classic'?'pixel':style;if(!art&&cv.dataset.style!==cstyle){drawWorld(cv,cstyle);cv.dataset.style=cstyle}
 if(art&&!$('mapImg').getAttribute('src'))$('mapImg').src=$('mapImg').dataset.src;
 mapLayer(art,cstyle);requestAnimationFrame(camInit)}
 // panel
 const reg=REGION[here.r];

 let h=`<div class="card"><header>${spr(here.k,24,'#ff8a2a')}<h2>${to?'On the road':esc(here.n)}</h2><span class="badge">${esc(reg.n)}</span></header><div class="body">`;
 if(to){const len=roadLen(m.at,m.to);h+=`<p>From <b>${esc(here.n)}</b> to <b>${esc(to.n)}</b></p><div class="bar"><i style="width:${100*m.prog/len}%"></i></div><p class="sub" style="margin-top:6px">${apf(m.prog)} of ${len} AP · ${apf(len-m.prog)} to go. Every Action Point you earn moves you along.</p>${turnBtn()}`}
 else h+=`<p class="sub">${esc(here.d)}</p><p class="sub">Region bonus here: <b>${esc(PROF[reg.bonus].n)}</b> quests earn 10% more XP.</p>${here.k==='town'?`<button class="go" data-town="${here.id}">Enter ${esc(here.n)}</button>`:''}`;
 h+=`</div></div>`+apCard();
 h+=`<div class="card"><header>${ico('fang',22)}<h2>Monsters nearby</h2></header><div class="body">${monRows()}</div></div>`;
 const QM=(WORLD.marks||[]).find(q=>q.id===selQM);
 if(QM){const P=PLACE[QM.at],done=(state.qm||[]).includes(QM.id),there=m.at===QM.at&&!m.to;
  h=`<div class="card" id="qmCard"><header>${ico('scroll',22)}<h2>${esc(QM.n)}</h2><span class="badge">Quest</span></header><div class="body"><p>${esc(QM.d||'')}</p>
   <p class="sub">At ${esc(P?.n||'?')} · ${+QM.xp||0} XP${+QM.gold?` + ${+QM.gold} gold`:''}</p>
   ${done?'<p class="sub">Done.</p>':there?`<button class="go" data-qmdone="${QM.id}">Complete quest</button>`:`<p class="sub">Travel to ${esc(P?.n||'it')} to take this on.</p>`}</div></div>`+h}
 const sel=PLACE[selPlace];
 if(sel&&sel.id!==m.at){const len=roadLen(m.at,sel.id),R2=REGION[sel.r];const seen=m.visited.includes(sel.id);
  const hh=h;h=`<div class="card" id="selCard"><header>${spr(sel.k,24,'#c58cff')}<h2>${esc(sel.n)}</h2><span class="badge">${{town:'Settlement',mark:'Landmark',camp:'Waypoint'}[sel.k]}</span></header><div class="body"><p class="sub">${esc(R2.n)} · level ${R2.lv}+${seen?' · visited':' · undiscovered, '+DISCOVER_XP[sel.k]+' XP for finding it'}</p><p class="sub">${esc(sel.d)}</p>
  ${!len?'<p class="sub">No road from where you are. Travel through a neighbouring place.</p>':!canEnter(sel.id)?`<p class="sub">Opens at level ${R2.lv}.</p>`:m.to?'<p class="sub">Finish your current journey first.</p>':setOutBtn(sel.id,len)}</div></div>`+hh}
 h+=`<div class="card"><header><h2>Roads from ${esc(here.n)}</h2></header><div class="body">${roadsFrom(m.at).map(r=>{const P=PLACE[r.to],ok=canEnter(r.to);return qRow({icon:P.k,col:ok?'#e3b35b':'#8a8790',nm:esc(P.n)+(m.visited.includes(P.id)?'':' (new)'),meta:`${r.len} AP · ${esc(REGION[P.r].n)}${ok?'':' · level '+REGION[P.r].lv}`,cls:ok?'':'lock',btn:ok&&!m.to?`<button data-setout="${P.id}">Set out</button>`:''})}).join('')}</div></div>`;
 const today=m.steps[gameDay()]||0;
 h+=`<div class="card"><header>${spr('boot',22,'#e3b35b')}<h2>Steps</h2></header><div class="body"><form id="stepForm" class="row"><label>Steps so far today<input id="stepIn" type="number" min="0" max="200000" value="${today||''}" placeholder="0"></label><button class="go">Log steps</button></form>
  <p class="sub" style="margin-top:6px">Enter your total for today; only the new steps count. Every ${AP.steps().toLocaleString()} steps earn 1 AP, and every 200 steps give 1 XP (up to 100 a day).</p>
  <details><summary>Send steps from an iPhone automatically</summary><ol class="howto">
   <li>Open <b>Shortcuts</b>, tap <b>+</b>, and name it "Log quest steps".</li>
   <li>Add <b>Find Health Samples</b>: Type is <b>Steps</b>, add the filter <b>Start Date is Today</b>.</li>
   <li>Add <b>Calculate Statistics</b>: <b>Sum</b> of the Health Samples.</li>
   <li>Add <b>Round Number</b> to the ones place.</li>
   <li>Add <b>URL</b> and type <code id="stepUrl">${esc(siteUrl)}#steps-</code>, then insert the <b>Rounded Number</b> right after it.</li>
   <li>Add <b>Open URLs</b>. Run it once and allow Health access.</li>
   <li>Optional: in the <b>Automation</b> tab, add a daily <b>Time of Day</b> automation (say 8 PM) set to <b>Run Immediately</b> that runs this shortcut.</li>
  </ol><p class="sub">It opens the site signed in on that phone and credits that person's own character. Android: type your steps in above.</p></details></div></div>`;
 const opened=[...$('mapPanel').querySelectorAll('details')].map(d=>d.open);
 if(setHTML('mapPanel',h))$('mapPanel').querySelectorAll('details').forEach((d,i)=>{if(opened[i])d.open=true});
}
// map camera: drag to pan, pinch / wheel / buttons / double tap to zoom. screen = map * s + (x, y)
const cam={s:1,x:0,y:0,ready:false};let mapDragged=false,camT=0;
const mapZoom=()=>{try{return localStorage.getItem('hq-mapzoom')||'close'}catch(e){return 'close'}};
const WORLD_S=4,CLOSE=WORLD_S,MAXZ=WORLD_S*2.5;   // WORLD_S = world.webp px per map unit (art-src/build.py S); Close up shows the art 1:1
function camFit(){const v=$('mapView');return Math.min(v.clientWidth/1000,v.clientHeight/640)}
function camApply(redraw=true){const v=$('mapView');if(!v.clientWidth)return;const fit=camFit(),vw=v.clientWidth,vh=v.clientHeight;
 cam.s=Math.min(MAXZ,Math.max(fit,cam.s));const W=1000*cam.s,H=640*cam.s;
 cam.x=W<=vw?(vw-W)/2:Math.min(0,Math.max(vw-W,cam.x));cam.y=H<=vh?(vh-H)/2:Math.min(0,Math.max(vh-H,cam.y));
 $('mapStage').style.transform=`translate(${cam.x}px,${cam.y}px) scale(${cam.s})`;
 v.style.setProperty('--inv',1/cam.s);v.classList.toggle('crisp',cam.s>=WORLD_S*.75);v.classList.toggle('far',cam.s<.7);v.classList.toggle('near',cam.s>=CLOSE*1.5);
 document.querySelectorAll('[data-mapzoom=fit]').forEach(b=>b.classList.toggle('on',cam.s<=fit*1.02));
 document.querySelectorAll('[data-mapzoom=close]').forEach(b=>b.classList.toggle('on',Math.abs(cam.s-CLOSE)<.05));
 if(redraw){clearTimeout(camT);camT=setTimeout(()=>mapLayer(),120)}}
function camZoomAt(f,px,py){const ns=Math.min(MAXZ,Math.max(camFit(),cam.s*f));cam.x=px-(px-cam.x)*ns/cam.s;cam.y=py-(py-cam.y)*ns/cam.s;cam.s=ns;camApply()}
function camCenter(x,y,s){const v=$('mapView');if(s)cam.s=s;cam.x=v.clientWidth/2-x*cam.s;cam.y=v.clientHeight/2-y*cam.s;camApply()}
function heroXY(){const m=state.map,A=PLACE[m.at];if(m.to){const pts=roadPoints(m.at,m.to);const f=Math.min(1,m.prog/roadLen(m.at,m.to));return pts[Math.round(f*(pts.length-1))]}return [A.x,A.y]}
function camInit(){if(cam.ready||!loaded||!$('mapView').clientWidth)return;cam.ready=true;
 if(mapZoom()==='fit'){cam.s=0;camApply()}else{const [x,y]=heroXY();camCenter(x,y,CLOSE)}}
function centerOnHero(){if(!loaded||!$('mapView').clientWidth)return false;const [x,y]=heroXY();camCenter(x,y,Math.max(cam.s,CLOSE));return true}
addEventListener('hashchange',()=>{if(location.hash==='#map')requestAnimationFrame(()=>{camInit();camApply()})});
new ResizeObserver(()=>{if(!cam.ready)camInit();else camApply(false)}).observe($('mapView'));
document.addEventListener('click',e=>{const z=e.target.closest('[data-mapzoom]');if(!z)return;const v=$('mapView'),k=z.dataset.mapzoom;
 if(k==='in')camZoomAt(1.6,v.clientWidth/2,v.clientHeight/2);else if(k==='out')camZoomAt(1/1.6,v.clientWidth/2,v.clientHeight/2);
 else if(k==='me')centerOnHero();
 else{try{localStorage.setItem('hq-mapzoom',k)}catch(_){}if(k==='fit'){cam.s=0;camApply()}else{const [x,y]=heroXY();camCenter(x,y,CLOSE)}}});
// Map gestures: one finger (or mouse) pans, two fingers pinch-zoom. Taps pick a place.
// Pointers are captured on the map box: the SVG layer is redrawn during zooms and family updates,
// and a finger resting on a removed element would otherwise never report lifting (it then
// looked like a second finger, so the next one-finger drag zoomed).
(()=>{const v=$('mapView'),ptr=new Map();let g=null,lastTouch=0;
 const pos=e=>{const r=v.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top}};
 const start=()=>{const p=[...ptr.values()];if(p.length===1)g={pan:true,sx:p[0].x,sy:p[0].y,cx:cam.x,cy:cam.y,moved:g?.moved||false};
  else if(p.length>=2){const [a,b]=p;g={pan:false,d:Math.hypot(a.x-b.x,a.y-b.y)||1,mx:(a.x+b.x)/2,my:(a.y+b.y)/2,s:cam.s,cx:cam.x,cy:cam.y,moved:true}}};
 v.addEventListener('pointerdown',e=>{if(e.target.closest('.mapctl'))return;if(e.pointerType==='mouse'&&e.button!==0)return;
  if(e.pointerType!=='mouse')lastTouch=Date.now();
  if(e.isPrimary)ptr.clear();            // a new touch sequence: forget anything stale
  try{v.setPointerCapture(e.pointerId)}catch(_){}
  ptr.set(e.pointerId,pos(e));if(ptr.size===1){mapDragged=false;g=null}start()});
 v.addEventListener('pointermove',e=>{if(!ptr.has(e.pointerId)||!g)return;ptr.set(e.pointerId,pos(e));const p=[...ptr.values()];
  if(g.pan&&p.length===1){const dx=p[0].x-g.sx,dy=p[0].y-g.sy;if(!g.moved&&Math.hypot(dx,dy)<8)return;g.moved=mapDragged=true;v.classList.add('drag');cam.x=g.cx+dx;cam.y=g.cy+dy;camApply(false)}
  else if(!g.pan&&p.length>=2){const [a,b]=p,d=Math.hypot(a.x-b.x,a.y-b.y)||1,mx=(a.x+b.x)/2,my=(a.y+b.y)/2;mapDragged=true;
   const ns=Math.min(MAXZ,Math.max(camFit(),g.s*d/g.d)),ux=(g.mx-g.cx)/g.s,uy=(g.my-g.cy)/g.s;cam.s=ns;cam.x=mx-ux*ns;cam.y=my-uy*ns;camApply()}});
 const end=e=>{if(!ptr.has(e.pointerId))return;ptr.delete(e.pointerId);v.classList.remove('drag');
  if(!ptr.size){const tap=g&&!g.moved;g=null;setTimeout(()=>{mapDragged=false},0);
   if(tap&&e.type==='pointerup'){const hit=document.elementFromPoint(e.clientX,e.clientY),en=hit?.closest('[data-enc]');if(en){openBattle(en.dataset.enc);return}
    const qm=hit?.closest('[data-qm]');if(qm){pickQM(qm.dataset.qm);return}
    const el=hit?.closest('[data-place]');if(el)pickPlace(el.dataset.place)}}
  else start()};
 ['pointerup','pointercancel','lostpointercapture'].forEach(t=>v.addEventListener(t,end));
 v.addEventListener('dblclick',e=>{if(Date.now()-lastTouch<1000||e.target.closest('.mapctl'))return;const p=pos(e);camZoomAt(2,p.x,p.y)});
 v.addEventListener('wheel',e=>{e.preventDefault();const p=pos(e);camZoomAt(Math.exp(-e.deltaY*(e.ctrlKey?.01:.0015)),p.x,p.y)},{passive:false});
 // Safari's own pinch gesture would zoom the whole page
 ['gesturestart','gesturechange'].forEach(t=>v.addEventListener(t,e=>e.preventDefault()));})();
document.addEventListener('click',e=>{if(mapDragged&&e.target.closest('#mapView')){e.stopPropagation();e.preventDefault()}},true);
function pickQM(id){if(!loaded)return;selQM=id;selPlace='';renderMap();const c=$('qmCard');if(c&&innerWidth<900)c.scrollIntoView({behavior:'smooth',block:'nearest'})}
function pickPlace(id){if(!loaded)return;selQM='';if(PLACE[id]?.k==='town'){selPlace=id;renderMap();openTown(id);return}selPlace=id;renderMap();const c=$('selCard');if(c&&innerWidth<900)c.scrollIntoView({behavior:'smooth',block:'nearest'})}
document.addEventListener('click',e=>{const g=e.target.closest('[data-place]');if(g){if(selPlace!==g.dataset.place)pickPlace(g.dataset.place);return}
 const b=e.target.closest('[data-setout]');if(b&&loaded)setOut(b.dataset.setout);if(e.target.closest('[data-turnback]')&&loaded)turnBack();else if(turnArmed&&loaded){turnArmed=false;renderMap()}
 const q=e.target.closest('[data-qmdone]');if(q&&loaded)completeQM(q.dataset.qmdone)});
function completeQM(id){const q=(WORLD.marks||[]).find(x=>x.id===id),m=state.map;if(!q||(state.qm||[]).includes(id)||m.at!==q.at||m.to)return;
 withUndo(()=>{state.qm=[...(state.qm||[]),id];selQM='';const msg=award({xp:Math.max(0,+q.xp||0),prof:null,txt:`Quest: ${q.n}`});const g=Math.max(0,+q.gold||0);if(g){state.gold+=g;state.log[0].gold=(state.log[0].gold||0)+g;toast(msg+` · +${g} quest gold`)}save();render()})}
document.addEventListener('submit',e=>{if(e.target.id==='stepForm'){e.preventDefault();document.activeElement?.blur();logSteps(+$('stepIn').value||0)}});

// ---------- Treasure Shop: real rewards bought with Stars (kid reward loop step 2) ----------
// shop/{id} rewards a grown-up sets; asks/{id} requests. Buying holds the Stars (they leave state.stars at once);
// a grown-up marks the request given (Stars spent) or not now (settleAsks gives them back on the child's game).
let shop={},asks={},labAsks={},shopSeen=false,seeding=false;
const dayStartMs=k=>{const [y,m,d]=k.split('-').map(Number);return new Date(y,m-1,d).getTime()+shift()};
const sinceNow=()=>({day:dayStartMs(gameDay()),week:dayStartMs(weekStart())});
const allAsks=()=>Object.values(lab?{...asks,...labAsks}:asks);
const shopFor=cid=>Object.values(shop).filter(i=>i.active!==false&&(!i.for||i.for==='all'||i.for===cid)).sort((a,b)=>(+a.cost||0)-(+b.cost||0));
const askAge=t=>{const m=Math.round((now()-(+t||0))/6e4);return m<1?'just now':m<60?m+' min ago':m<1440?Math.round(m/60)+' h ago':Math.round(m/1440)+' d ago'};
function seedShop(){if(!isOwner||seeding||settings.shopSeeded||Object.keys(shop).length)return;seeding=true;
 Promise.all(SHOP_STARTER.map(i=>addDoc(collection(fs,'shop'),{...i,for:'all',active:true,at:Date.now()})))
  .then(()=>setDoc(doc(fs,'meta','settings'),{...settings,shopSeeded:true})).catch(e=>console.warn('Could not seed the Treasure Shop',e)).finally(()=>{seeding=false})}
function processAsks(){const out=settleAsks(state,allAsks(),active);if(!out.length)return;
 const back=out.filter(a=>a.status==='declined'),got=out.filter(a=>a.status==='given');
 toast([got.length?`Enjoy: ${got.map(a=>a.name).join(', ')}!`:'',back.length?`Not now: ${back.map(a=>a.name).join(', ')}. Your ${back.reduce((s,a)=>s+(+a.stars||0),0)} ★ came back.`:''].filter(Boolean).join(' '));
 save();render()}
function buyReward(id){const it=shop[id];const c=canBuy(it,{stars:state.stars,asks:allAsks(),cid:active,since:sinceNow()});if(!c.ok){toast(c.why);return}
 const cost=Math.max(0,Math.round(+it.cost||0));const a={uid:me.uid,cid:active,by:profile.name,kind:'buy',ref:id,name:String(it.name).slice(0,80),icon:String(it.icon||'').slice(0,8),stars:cost,status:'asked',at:lab?now():Date.now()};
 state.stars-=cost;if(state.goal===id)state.goal='';save();
 if(lab){const lid='lab'+Date.now();labAsks[lid]={...a,id:lid};render();toast(`Asked for ${a.name}. ${cost} ★ are held until a grown-up answers (test mode).`);return}
 render();toast(`Asked for ${a.name}. ${cost} ★ are held until a grown-up says yes.`);feed(`asked for ${a.icon} ${a.name} (${cost} ★)`,0);
 addDoc(collection(fs,'asks'),a).catch(err=>{state.stars+=cost;save();render();toast('Could not send the request: '+(err.code||'error')+'. Your Stars are back.')})}
function answerAsk(id,status){const a=labAsks[id]||asks[id];if(!a||a.status!=='asked'||!isOwner)return;
 if(labAsks[id]){a.status=status;processAsks();render();return}
 updateDoc(doc(fs,'asks',id),{status,answeredBy:profile.name,answeredAt:Date.now()}).then(()=>toast(status==='given'?`Marked given: ${a.name}`:`Not now: ${a.name}. ${a.by||'They'} get${a.by?'s':''} the Stars back.`)).catch(err=>toast('Could not answer: '+(err.code||'error')))}
function goalBlock(st){const it=state.goal&&shop[state.goal];
 if(!it||it.active===false)return '<p class="sub goalhint">Tip: pick a reward in the shop and tap <b>Save for this</b> to see how close you are.</p>';
 const g=goalProgress(st,it.cost);
 return `<div class="goal"><span class="sic" aria-hidden="true">${esc(it.icon||'🎁')}</span><div><div class="nm">Saving for ${esc(it.name)}</div><div class="bar goalbar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${g.pct}" aria-label="Savings goal"><i style="width:${g.pct}%"></i></div><div class="mt">★ ${Math.min(st,+it.cost||0)} of ${+it.cost||0} · ${g.ready?'<b class="cost">Ready to buy!</b>':`${g.left} more to go`}</div></div></div>`}
function renderTreasure(){
 const st=state.stars||0,mine=allAsks().filter(a=>a.cid===active).sort((a,b)=>(+b.at||0)-(+a.at||0));
 const held=mine.filter(a=>a.status==='asked'),heldN=held.reduce((s,a)=>s+(+a.stars||0),0);
 const pend=isOwner?allAsks().filter(a=>a.status==='asked').sort((a,b)=>(+a.at||0)-(+b.at||0)):[];
 $('navTreasure').textContent=pend.length?`Treasure (${pend.length})`:'Treasure';
 $('treasureSum').innerHTML=`<div class="tsum"><b>★ ${st.toLocaleString()}</b><span class="sub">${held.length?`${heldN} ★ waiting on ${held.length} request${held.length>1?'s':''}`:'Stars to spend on real rewards'}${pend.length?` · <b>${pend.length} request${pend.length>1?'s':''} for you</b>`:''}</span></div>${goalBlock(st)}<a class="btnlink" href="#treasure">Open the Treasure Shop</a>`;
 $('shopGoal').innerHTML=goalBlock(st);
 $('shopStars').textContent=`★ ${st.toLocaleString()}`;
 const items=shopFor(active),since=sinceNow();
 setHTML('shopList',items.length?items.map(it=>{const c=canBuy(it,{stars:st,asks:allAsks(),cid:active,since});
  return `<div class="shopit${c.ok?'':' no'}"><span class="sic" aria-hidden="true">${esc(it.icon||'🎁')}</span><div><div class="nm">${esc(it.name)}</div><div class="mt"><b class="cost">★ ${+it.cost||0}</b>${LIMIT_TEXT[it.limit||'']?' · '+LIMIT_TEXT[it.limit]:''} · ${state.goal===it.id?'<button class="linkish on" data-goal="">Your goal ✓</button>':`<button class="linkish" data-goal="${esc(it.id)}">Save for this</button>`}</div></div>${c.ok?armBtn('buy:'+it.id,'Buy','Tap again to buy'):`<span class="badge">${esc(c.why)}</span>`}</div>`}).join(''):`<p class="empty">${isOwner?'No rewards yet. Add some in Admin.':'No rewards yet. Ask a grown-up to add some.'}</p>`);
 $('myAsks').innerHTML=mine.length?mine.slice(0,12).map(a=>`<div class="q"><span class="sic" aria-hidden="true">${esc(a.icon||'🎁')}</span><div><div class="nm">${esc(a.name)}</div><div class="mt">★ ${+a.stars||0} · ${askAge(a.at)}</div></div><span class="badge ${a.status}">${{asked:'Waiting',given:'Given',declined:'Not now, Stars back'}[a.status]||''}</span></div>`).join(''):'<p class="empty">Rewards you buy show up here until a grown-up hands them over.</p>';
 $('inboxCard').hidden=!isOwner;
 if(isOwner)$('inbox').innerHTML=pend.length?pend.map(a=>`<div class="q"><span class="sic" aria-hidden="true">${esc(a.icon||'🎁')}</span><div><div class="nm">${esc(a.by||'Someone')} wants ${esc(a.name)}</div><div class="mt">★ ${+a.stars||0} held · ${askAge(a.at)}${labAsks[a.id]?' · test mode':''}</div></div><div class="row" style="gap:6px"><button class="go mini" data-askgive="${esc(a.id)}">Given</button><button class="ghost mini" data-asknot="${esc(a.id)}">Not now</button></div></div>`).join(''):'<p class="empty">No requests waiting.</p>';
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-goal]');if(!b||!loaded)return;state.goal=b.dataset.goal;save();render();toast(state.goal?`Saving for ${shop[state.goal]?.name||'it'}. Watch the bar fill up!`:'Goal cleared')});
document.addEventListener('click',e=>{const b=e.target.closest('[data-askgive],[data-asknot]');if(!b||!loaded)return;answerAsk(b.dataset.askgive||b.dataset.asknot,b.dataset.askgive?'given':'declined')});
// Admin: edit the shop
function renderShopAdmin(){if(!isOwner)return;const opts=[['all','Everyone'],...Object.entries(chars).map(([id,c])=>[id,c.name||id])];
 setHTML('aShop',Object.values(shop).sort((a,b)=>(+a.cost||0)-(+b.cost||0)).map(it=>`<div class="shoprow${it.active===false?' lock':''}">
  <input data-shop="${esc(it.id)}:icon" value="${esc(it.icon||'')}" maxlength="8" aria-label="Icon" class="sicin">
  <input data-shop="${esc(it.id)}:name" value="${esc(it.name||'')}" maxlength="80" aria-label="Reward">
  <span class="starin">★<input type="number" min="0" max="999" data-shop="${esc(it.id)}:cost" value="${+it.cost||0}" aria-label="Price in Stars"></span>
  <div class="shopopts"><select data-shop="${esc(it.id)}:limit" aria-label="How often">${Object.entries({'':'Any time',day:'Once a day',week:'Once a week'}).map(([v,l])=>`<option value="${v}" ${(it.limit||'')===v?'selected':''}>${l}</option>`).join('')}</select>
  <select data-shop="${esc(it.id)}:for" aria-label="For">${opts.map(([v,l])=>`<option value="${esc(v)}" ${(it.for||'all')===v?'selected':''}>${esc(l)}</option>`).join('')}</select>
  <label class="check"><input type="checkbox" data-shop="${esc(it.id)}:active" ${it.active===false?'':'checked'}> On sale</label>
  ${armed==='shopdel:'+it.id?`<button class="mini danger" data-shopdel="${esc(it.id)}">Confirm</button>`:`<button class="ghost mini" data-shopdel="${esc(it.id)}">Delete</button>`}</div></div>`).join('')||'<p class="empty">No rewards yet.</p>')}
document.addEventListener('change',e=>{const t=e.target;if(!t.dataset?.shop||!isOwner)return;const [id,f]=t.dataset.shop.split(':');
 let v=f==='active'?t.checked:f==='cost'?Math.max(0,Math.min(999,Math.round(+t.value)||0)):String(t.value).slice(0,f==='icon'?8:80);
 if(f==='name'&&!v.trim()){toast('A reward needs a name');renderShopAdmin();return}
 updateDoc(doc(fs,'shop',id),{[f]:v}).then(()=>toast('Saved')).catch(err=>toast('Could not save: '+(err.code||'error')))});
document.addEventListener('click',e=>{const b=e.target.closest('[data-shopdel],#aShopAdd');if(!b||!isOwner)return;
 if(b.id==='aShopAdd'){addDoc(collection(fs,'shop'),{icon:'🎁',name:'New reward',cost:10,limit:'',for:'all',active:true,at:Date.now()}).then(()=>toast('Added. Rename it and set its price.')).catch(err=>toast('Could not add: '+(err.code||'error')));return}
 const id=b.dataset.shopdel;if(armed!=='shopdel:'+id){armed='shopdel:'+id;renderShopAdmin();return}armed='';
 deleteDoc(doc(fs,'shop',id)).then(()=>toast('Reward removed')).catch(err=>toast('Could not delete: '+(err.code||'error')))});

// ---------- routing ----------
const VIEWS=['board','map','family','professions','character','treasure','creator','log','admin','lab','mapedit'];
let pendingSteps=null;
// phones: More lists every tab that isn't in the bottom bar (the owner-only ones only for the owner)
function moreOpen(open){const m=$('moreSheet'),b=$('tbMore');if(!m)return;
 if(open){const cur=location.hash||'#board';m.innerHTML=[...document.querySelectorAll('#nav a')].filter(a=>!a.hidden&&!['#board','#map','#family','#character'].includes(a.getAttribute('href'))).map(a=>`<a href="${a.getAttribute('href')}" class="${a.getAttribute('href')===cur?'on':''}">${esc(a.textContent)}</a>`).join('')}
 m.hidden=!open;b.setAttribute('aria-expanded',String(open))}
$('tbMore').onclick=e=>{e.stopPropagation();moreOpen($('moreSheet').hidden)};
document.addEventListener('click',e=>{if(!$('moreSheet').hidden&&!e.target.closest('#moreSheet'))moreOpen(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('moreSheet').hidden){moreOpen(false);$('tbMore').focus()}});
function route(){let h=location.hash.slice(1);const sm=h.match(/^steps-(\d{1,6})$/);if(sm){pendingSteps=+sm[1];h='map';history.replaceState(null,'',location.pathname+'#map');if(loaded)takePending()}let v=VIEWS.includes(h)?h:'board';if((v==='admin'||v==='lab'||v==='mapedit')&&loaded&&!isOwner)v='board';VIEWS.forEach(x=>$('v-'+x).classList.toggle('on',x===v));document.querySelectorAll('#nav a,#tabbar a').forEach(a=>{const on=a.getAttribute('href')==='#'+v;a.classList.toggle('on',on);if(on)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
 $('tbMore').classList.toggle('on',!['board','map','family','character'].includes(v));moreOpen(false);if(v==='map'&&loaded&&!mapSeen)renderMap()}
addEventListener('hashchange',route);route();
addEventListener('hashchange',()=>{if(location.hash==='#mapedit'&&loaded&&isOwner)editorShown()});
$('icDaily').innerHTML=spr('sun',24,'#f4c34f');$('icIron').innerHTML=spr('iron',24);$('icProf').innerHTML=spr('board',24,'#c58cff');$('icHouse').innerHTML=spr('hearth',24,'#e3b35b');

// ---------- towns and shops ----------
let townId='',shopKey='';
const ico=(ic,sz=44)=>`<img class="pix" src="art/icons/${ic}.png" alt="" width="${sz}" height="${sz}">`;
const coin=n=>`<span class="gold">${ico('coin',18)}${Number(n).toLocaleString()}</span>`;
function openTown(id){if(!TOWNS[id])return;townId=id;shopKey='';renderTown();const t=$('town');t.hidden=false;t.scrollTop=0;document.body.classList.add('townopen')}
function closeTown(){townId='';shopKey='';$('town').hidden=true;document.body.classList.remove('townopen')}
function stock(kind,tier){const src=kind==='spells'?SPELLS:kind==='perks'?PERKS:ITEMS;return Object.values(src).filter(x=>x.tier<=tier)}
function renderTown(){if(!townId||!loaded)return;const P=PLACE[townId],T=TOWNS[townId],R=REGION[P.r],m=state.map,here=m.at===townId&&!m.to;
 const fam=Object.entries(chars).filter(([id,c])=>id!==active&&c.state?.map?.at===townId&&!c.state?.map?.to).map(([,c])=>c.name);
 const len=roadLen(m.at,townId);
 let h=`<div class="tw"><div class="tscene"><img class="pix" src="art/town/${T.scene||townId}.png" alt="${esc(P.n)}">
  <div class="tbar"><button class="tback" data-town-close>‹ Map</button>${coin(state.gold)}</div>
  <div class="tname"><h2>${esc(P.n)}</h2><div>Town · ${esc(R.n)} · level ${R.lv}+</div></div></div>
  <div class="tbody"><div class="chips"><span>${esc(PROF[R.bonus].n)} +10% XP here</span>${here?'<span>You are here</span>':''}${fam.length?`<span>${esc(fam.join(', '))} ${fam.length>1?'are':'is'} here</span>`:''}</div>
  <p class="sub">${esc(P.d)}</p>`;
 if(!here)h+=`<p class="tnote">${m.to===townId?'You are on the road here.':'You are not in '+esc(P.n)+'.'} Shops open when you arrive.${!m.to&&len&&canEnter(townId)?' '+setOutBtn(townId,len):''}</p>`;
 h+=`<h3>Shops</h3><div class="signs">${Object.entries(SHOPS).map(([k,S])=>`<button class="sign" data-shop="${k}" ${here?'':'disabled'}>${ico(S.ic,48)}<b>${esc(S.n)}</b><span>${esc(S.sub)}</span></button>`).join('')}</div></div></div>`;
 if(shopKey&&here)h+=shopSheet();
 const sl=$('town').querySelector('.slist'),st=sl?sl.scrollTop:0;$('town').innerHTML=h;const s2=$('town').querySelector('.slist');if(s2&&shopKey)s2.scrollTop=st}
function shopSheet(){const S=SHOPS[shopKey],T=TOWNS[townId],lv=myLevel(),g=state.gold;
 const row=(x,state2,btn)=>`<div class="srow ${state2}">${ico(x.ic)}<div class="si"><b>${esc(x.n)}</b><span>${esc(fxText(x.fx))}${x.lv>lv?` · needs level ${x.lv}`:''}${x.slot?` · ${SLOTS[x.slot]}`:''}</span></div>${btn}</div>`;
 const buyBtn=(x,act)=>x.lv>lv?`<button disabled>Lv ${x.lv}</button>`:`<button class="buy" data-buy="${act}:${x.id}" ${g<x.price?'disabled':''}>${coin(x.price)}</button>`;
 let body='';
 if(S.kind==='items'){S.slots.forEach(sl=>{body+=`<div class="sect">${SLOTS[sl]}</div>`+stock('items',T.tier).filter(x=>x.slot===sl).map(x=>{const own=state.inv.includes(x.id),on=state.equip[sl]===x.id;
   return row(x,on?'on':'',own?(on?`<button data-unequip="${sl}">Equipped</button>`:`<button data-equip="${x.id}">Equip</button>`):buyBtn(x,'item'))}).join('')});
  if(S.looks){const L=lvlFrom(state.xp).l;const opts=LOOK_SLOTS.flatMap(([slot,label])=>LOOK[slot].filter(o=>o[2]>L&&!settings.unlockAll&&!state.looks.includes(slot+':'+o[0])).map(o=>({slot,label,id:o[0],n:o[1],need:o[2]})));
   body+=`<div class="sect">Looks early</div><p class="sub">Buy a look before its level. You can wear it from the Character tab.</p>`+(opts.length?opts.map(o=>`<div class="srow">${ico('dye')}<div class="si"><b>${esc(o.n)}</b><span>${esc(o.label)} · free at level ${o.need}</span></div><button class="buy" data-buy="look:${o.slot}:${o.id}" ${g<o.need*LOOK_PRICE?'disabled':''}>${coin(o.need*LOOK_PRICE)}</button></div>`).join(''):'<p class="sub">You own every look.</p>')}}
 else if(S.kind==='spells'){const ct=castToday();body+=`<p class="sub">Learn a spell once, then cast one spell a day. It lasts until the daily reset.${ct?` Today: <b>${esc(ct.n)}</b>.`:''}</p>`+stock('spells',T.tier).map(x=>{const known=state.spells.includes(x.id),on=ct&&ct.id===x.id;
   return row(x,on?'on':'',known?(on?'<button disabled>Active today</button>':`<button data-cast="${x.id}" ${ct?'disabled':''}>Cast</button>`):buyBtn(x,'spell'))}).join('')}
 else{body+=`<p class="sub">Perks are permanent. Rank trials for your professions are on the Professions tab.</p>`+stock('perks',T.tier).map(x=>{const known=state.perks.includes(x.id);return row(x,known?'on':'',known?'<button disabled>Learned</button>':buyBtn(x,'perk'))}).join('')}
 return `<div class="sheetdim" data-shop-close></div><div class="sheet" role="dialog" aria-label="${esc(S.n)}"><div class="grab"></div><div class="sbanner"><img class="pix" src="art/town/${S.scene}.png" alt=""><div class="stitle">${esc(T.keep[shopKey])}<span>${esc(S.n)}</span></div><button class="sclose" data-shop-close aria-label="Close shop">✕</button></div>
  <div class="sgold">Your gold: ${coin(g)}</div><div class="slist">${body}</div></div>`}
function buy(spec){const [kind,...rest]=spec.split(':');let price=0,name='',apply;
 if(kind==='look'){const [slot,id]=rest;const o=LOOK[slot].find(o=>o[0]===id);if(!o)return;price=o[2]*LOOK_PRICE;name=o[1];apply=()=>state.looks.push(slot+':'+id)}
 else{const x=(kind==='item'?ITEMS:kind==='spell'?SPELLS:PERKS)[rest[0]];if(!x||x.lv>myLevel())return;price=x.price;name=x.n;
  apply=kind==='item'?()=>{state.inv.push(x.id);state.equip[x.slot]=x.id}:kind==='spell'?()=>state.spells.push(x.id):()=>state.perks.push(x.id)}
 if(state.gold<price){toast('Not enough gold yet');return}
 withUndo(()=>{state.gold-=price;apply();state.log.unshift({t:`Bought ${name}`,xp:0,prof:null,ts:Date.now(),gold:-price});toast(`Bought ${name}${kind==='item'?' and equipped it':''}`);save();render()})}
document.addEventListener('click',e=>{const t=e.target;if(!t.closest('#town'))return;let b;
 if(t.closest('[data-town-close]'))return closeTown();
 if(t.closest('[data-shop-close]')){shopKey='';return renderTown()}
 if((b=t.closest('[data-shop]'))&&!b.disabled){shopKey=b.dataset.shop;renderTown();return}
 if((b=t.closest('[data-buy]'))&&!b.disabled)return buy(b.dataset.buy);
 if((b=t.closest('[data-equip]'))){const x=ITEMS[b.dataset.equip];state.equip[x.slot]=x.id;save();render();return}
 if((b=t.closest('[data-unequip]'))){state.equip[b.dataset.unequip]='';save();render();return}
 if((b=t.closest('[data-cast]'))&&!b.disabled){const x=SPELLS[b.dataset.cast];withUndo(()=>{state.cast={day:gameDay(),id:x.id};toast(`${x.n} is active until the daily reset`);save();render()});return}});
document.addEventListener('click',e=>{const b=e.target.closest('[data-town]');if(b)openTown(b.dataset.town)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&townId){if(shopKey){shopKey='';renderTown()}else closeTown()}});

// ---------- monsters and battles ----------
// Monsters wander in near you each day. Finished quests and steps wear down your target;
// a battle finishes one now, one mini-game per round. Wounds stay on the monster if you flee or fall.
const statPts=k=>1+Math.floor((state.statXP[k]||0)/150);
const encAge=e=>Math.round((new Date(gameDay())-new Date(e.day))/864e5);
function spawnEncounters(){const day=gameDay();if(!state.map||state.encDay===day)return false;const first=!state.encDay;state.encDay=day;
 state.enc=(state.enc||[]).filter(e=>MONSTERS[e.m]&&encAge(e)<ENC_DAYS);
 const near=[state.map.at,...roadsFrom(state.map.at).map(r=>r.to)].filter(id=>PLACE[id]&&canEnter(id));
 let n=Math.min(ENC_MAX-state.enc.length,first?2:1+(Math.random()<.5?1:0));
 // monster spots from the Map editor near you come back each day, before any wanderers
 (WORLD.spots||[]).forEach(sp=>{const M=MONSTERS[sp.m];if(n<=0||!M||!near.includes(sp.at)||state.enc.some(e=>e.spot===sp.id))return;n--;
  state.enc.push({id:Math.random().toString(36).slice(2,9),m:M.id,at:sp.at,spot:sp.id,hp:M.hp,max:M.hp,day})});
 while(n-->0&&near.length){const at=near[mgRand(near.length)],pool=Object.values(MONSTERS).filter(x=>x.r===PLACE[at].r);if(!pool.length)continue;
  const M=pool[mgRand(pool.length)];state.enc.push({id:Math.random().toString(36).slice(2,9),m:M.id,at,hp:M.hp,max:M.hp,day})}
 return true}
const encTarget=()=>(state.enc||[]).find(x=>x.id===state.encTarget)||(state.enc||[])[0];
function encHit(n,kind){spawnEncounters();const e=encTarget();if(!e||n<=0)return '';const M=MONSTERS[e.m];
 if(M.weak===kind)n=Math.round(n*1.5);n=Math.min(n,e.hp);e.hp-=n;if(e.hp<=0)return victory(e.id,'passive');return `${M.n} −${n} HP`}
function victory(id,how){const i=state.enc.findIndex(x=>x.id===id);if(i<0)return '';const e=state.enc[i],M=MONSTERS[e.m];
 state.enc.splice(i,1);if(state.encTarget===id)state.encTarget='';
 const got={};for(let k=1+(Math.random()<.5?1:0);k>0;k--){const mt=M.loot[mgRand(M.loot.length)];got[mt]=(got[mt]||0)+1}
 for(const k in got)state.mats[k]=(state.mats[k]||0)+got[k];
 let drop=null;if(Math.random()<.2){const rl=REGION[M.r].lv,pool=Object.values(ITEMS).filter(x=>!state.inv.includes(x.id)&&x.lv<=rl+4);if(pool.length){drop=pool[mgRand(pool.length)];state.inv.push(drop.id)}}
 const bonus=Math.round(e.max/10);state.gold+=bonus;state.wins=(state.wins||0)+1;
 const msg=award({xp:20+Math.round(e.max/3),prof:null,st:how==='battle'?'STR':'END',txt:`Defeated ${M.n}${how==='battle'?' in battle':''}`,nohit:true,quiet:true});
 const loot=[...Object.entries(got).map(([k,v])=>`${v} ${MATS[k]}`),...(drop?[drop.n+' (in your pack)']:[]),`${bonus} bonus gold`];
 return `Defeated ${M.n}! ${msg} · Loot: ${loot.join(', ')}`}
function monRows(){const t=encTarget();
 return `<p class="sub">Finished quests and steps wear down your target. Fight to finish one now.</p>`+((state.enc||[]).map(e=>{const M=MONSTERS[e.m],P=PLACE[e.at],left=ENC_DAYS-encAge(e),on=t&&t.id===e.id;
  return `<div class="q mon${on?' tgt':''}"><img class="pix" src="art/mon/${M.id}.png" alt="" width="48" height="48"><div><div class="nm">${esc(M.n)}${on?' <span class="badge tg">Target</span>':''}</div><div class="hp"><i style="width:${100*e.hp/e.max}%"></i></div><div class="mt">${e.hp}/${e.max} HP · near ${esc(P.n)} · weak to ${WEAK_TXT[M.weak]} · ${left>1?`leaves in ${left} days`:'leaves after today'}</div></div><div class="mbtn">${on?'':`<button class="ghost mini" data-etarget="${e.id}">Target</button>`}<button class="go" data-fight="${e.id}">Fight</button></div></div>`}).join('')||'<p class="empty">No monsters nearby. New ones wander in each day.</p>')}
function renderMonsters(){$('monList').innerHTML=monRows();$('monBadge').textContent=state.wins?`${state.wins} defeated`:'New each day'}
let bt=null;
function openBattle(id){const e=(state.enc||[]).find(x=>x.id===id);if(!e)return;if(bt&&!bt.over&&bt.id===id)return;closeTown();
 const hmax=60+3*myLevel()+2*statPts('END');bt={id,hp:hmax,max:hmax,streak:0,round:0,over:false};
 renderBattle();const b=$('battle');b.hidden=false;b.scrollTop=0;document.body.classList.add('townopen');setTimeout(nextRound,350)}
function closeBattle(){if(bt)bt.over=true;bt=null;const b=$('battle');b.hidden=true;b.innerHTML='';document.body.classList.remove('townopen');render()}
function renderBattle(){const e=state.enc.find(x=>x.id===bt.id),M=MONSTERS[e.m],R=REGION[M.r];
 $('battle').innerHTML=`<div class="bw"><div class="bscene" style="background-image:url(art/battle/${M.r}.png)">
  <div class="tbar"><button class="tback" data-bflee>‹ Flee</button><label class="bdiff">Challenge <select id="bDiff">${['easy','medium','hard'].map(k=>`<option value="${k}" ${(state.prefs.math||'medium')===k?'selected':''}>${k[0].toUpperCase()+k.slice(1)}</option>`).join('')}</select></label></div>
  <div class="ftr hero"><div class="fsp" id="bHero">${battleHero()}</div></div>
  <div class="ftr foe"><div class="fsp" id="bFoe"><img class="pix" src="art/mon/${M.id}.png" alt="${esc(M.n)}" width="112" height="112"></div></div></div>
  <div class="bvs"><div class="fhp hero"><b>${esc(profile.name||'You')}</b><div class="hp"><i id="bHeroHp"></i></div><span id="bHeroTxt"></span></div><span class="vs">VS</span><div class="fhp foe"><b>${esc(M.n)}</b><div class="hp"><i id="bFoeHp"></i></div><span id="bFoeTxt"></span></div></div>
  <div class="bbody"><p class="sub bhint">${esc(R.n)} · weak to ${WEAK_TXT[M.weak]}. Win a round to strike. Lose one and it strikes you.</p><div class="mg" id="mgBox"></div></div></div>`;
 bars()}
// the hero turned toward the monster with an idle loop; falls back to the standing sprite while the art loads
function battleHero(){const w=ITEMS[state.equip.weapon]&&BATTLE_ART.weapons.includes(state.equip.weapon)?state.equip.weapon:'sword';
 const url=heroBattleStrip(profile.look,w);return url?`<div class="bhero" style="background-image:url(${url})" role="img" aria-label="${esc(profile.name||'You')}"></div>`:heroSvg(profile.look,64,false)}
document.addEventListener('hq-battleheroes',()=>{const h=$('bHero');if(h&&bt)h.innerHTML=battleHero()});
function bars(){const e=bt&&state.enc.find(x=>x.id===bt.id);if(!e)return;
 $('bHeroHp').style.width=100*bt.hp/bt.max+'%';$('bHeroTxt').textContent=`${bt.hp}/${bt.max}`;
 $('bFoeHp').style.width=100*e.hp/e.max+'%';$('bFoeTxt').textContent=`${e.hp}/${e.max}`}
function pop(who,t,cls){const el=$(who==='foe'?'bFoe':'bHero');if(!el)return;const p=document.createElement('span');p.className='bpop '+(cls||'');p.textContent=t;el.append(p);
 el.classList.remove('hit');void el.offsetWidth;el.classList.add('hit');setTimeout(()=>p.remove(),1100)}
// Rounds draw from a shuffled bag of every mini-game, so each one comes up before any repeats.
// Calm focus never opens a battle and comes up at most once per fight.
function nextGame(){if(!bt.bag||!bt.bag.length){bt.bag=mgShuffle(MINIGAMES.filter(g=>g!==mgCalm||!bt.calmed));if(bt.round===0&&bt.bag[0]===mgCalm)bt.bag.push(bt.bag.shift())}
 const g=bt.bag.shift();if(g===mgCalm)bt.calmed=true;return g}
function nextRound(){if(!bt||bt.over)return;const tok=bt,g=nextGame();bt.round++;
 // a game that throws while starting is skipped (no damage either way) instead of stalling the battle
 try{g($('mgBox'),state.prefs.math||'medium',(win,info)=>{if(bt===tok&&!bt.over)roundEnd(win,info)})}
 catch(e){console.error(e);bt.round--;bt.snags=(bt.snags||0)+1;if(bt.snags<4){toast('That game hit a snag, so here is another.');setTimeout(()=>{if(bt===tok)nextRound()},0)}}}
function roundEnd(win,info){const e=state.enc.find(x=>x.id===bt.id);if(!e)return closeBattle();const M=MONSTERS[e.m];
 if(info&&info.calm){   // Calm focus heals and steadies the next strike instead of dealing damage; losing it costs nothing
  if(win){const h=Math.min(bt.max-bt.hp,Math.ceil(bt.max*.3));bt.hp+=h;bt.focus=true;pop('hero',h?`+${h}`:'Calm','heal');bars()}
  return setTimeout(nextRound,750)}
 if(win){bt.streak++;let d=Math.ceil(e.max*.25)+myLevel()+(bt.streak-1)*Math.ceil(e.max*.03);const weak=M.weak==='battle';if(weak)d=Math.round(d*1.5);
  const steady=bt.focus;if(steady){d=Math.round(d*1.5);bt.focus=false}d=Math.min(d,e.hp);e.hp-=d;
  pop('foe',`−${d}`,weak||steady?'crit':'');bars();
  if(e.hp<=0){const t=victory(e.id,'battle');return battleEnd(true,t)}save()}
 else{bt.streak=0;bt.hp=Math.max(0,bt.hp-M.atk);pop('hero',`−${M.atk}`);bars();if(bt.hp<=0)return battleEnd(false,'')}
 setTimeout(nextRound,750)}
function battleEnd(win,t){bt.over=true;const id=bt.id,e=state.enc.find(x=>x.id===id),M=e&&MONSTERS[e.m];
 $('mgBox').innerHTML=win?`<div class="bres win"><h3>Victory!</h3><p>${esc(t)}</p><button class="go" data-bclose>Back</button></div>`
  :`<div class="bres"><h3>You fall back to rest</h3><p class="sub">The ${esc(M.n)} keeps its wounds (${e.hp}/${e.max} HP). Your quests and steps keep wearing it down.</p><div class="row"><button class="go" data-fight="${id}">Fight again</button><button data-bclose>Back</button></div></div>`;
 if(win)$('bFoe').classList.add('gone');save()}
document.addEventListener('click',e=>{let b;
 if((b=e.target.closest('[data-fight]'))){e.preventDefault();return openBattle(b.dataset.fight)}
 if((b=e.target.closest('[data-enc]'))&&!mapDragged)return openBattle(b.dataset.enc);
 if((b=e.target.closest('[data-etarget]'))){state.encTarget=b.dataset.etarget;save();render();return}
 if(e.target.closest('[data-bflee]')){const x=bt&&state.enc.find(y=>y.id===bt.id);if(x&&!bt.over)toast(`You slip away. The ${MONSTERS[x.m].n} keeps its wounds.`);return closeBattle()}
 if(e.target.closest('[data-bclose]'))return closeBattle()});
document.addEventListener('click',e=>{const b=e.target.closest('[data-pequip]');if(!b)return;const x=ITEMS[b.dataset.pequip];if(!x)return;state.equip[x.slot]=x.id;toast(`Equipped ${x.n}`);save();render()});
document.addEventListener('change',e=>{if(e.target.id==='bDiff'){state.prefs.math=e.target.value;save()}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&bt)closeBattle()});

// ---------- Test lab (owner only) ----------
// Test mode swaps in a throwaway copy of a hero. The whole game works as usual, but saves go to this
// browser only, nothing posts to the family feed, and the clock can jump ahead to test daily resets.
const LAB_KEY='hq-lab';
const MG_NAMES={mgDuel:'Number duel',mgRune:'Rune lock',mgPairs:'Memory pairs',mgWord:'Word forge',mgPath:'Path puzzle',mgRhythm:'Rhythm strike',mgCalm:'Calm focus',mgRiddle:'Lore riddle'};
const xpForLevel=l=>50*l*(l-1);
function labStore(){if(!lab)return;$('sync').textContent='Test mode: not saved';
 try{localStorage.setItem(LAB_KEY,JSON.stringify({cid:lab.cid,from:lab.from,start:lab.start,clock:labClock,state,profile}))}catch(e){}}
function labStart(from){if(lab||!isOwner)return;flushSave();
 const st=from==='fresh'?fresh():merge(JSON.parse(JSON.stringify(state)));
 lab={cid:active,from:from==='fresh'?'a fresh level 1 hero':'a copy of '+profile.name,start:JSON.stringify(st)};labClock=0;
 state=st;profile={...profile,look:{...profile.look}};draft=null;labStore();render();toast('Test mode on. Nothing you do now is saved for real.')}
function labResume(){let d=null;try{d=JSON.parse(localStorage.getItem(LAB_KEY)||'null')}catch(e){}
 if(!d||!d.state||!chars[d.cid])return;flushSave();
 lab={cid:d.cid,from:d.from||'a test hero',start:d.start||JSON.stringify(fresh())};labClock=+d.clock||0;
 active=d.cid;state=merge(d.state);profile={name:d.profile?.name||profile.name,look:normLook(d.profile?.look),iron:!!d.profile?.iron};draft=null}
function labExit(){if(!lab)return;const cid=lab.cid;lab=null;labAsks={};labClock=0;try{localStorage.removeItem(LAB_KEY)}catch(e){}
 if(window.WORLD_TRY){try{localStorage.removeItem('hq-worldtry')}catch(e){}location.reload();return}
 if(bt)closeBattle();closeTown();loadChar(chars[cid]?cid:ownCid);draft=null;selPlace='';render();$('sync').textContent='';toast('Back to your real hero. Test changes were thrown away.')}
function labReset(){if(!lab)return;state=merge(JSON.parse(lab.start));labClock=0;if(bt)closeBattle();selPlace='';save();render();toast('Test hero reset to where you started')}
function labDo(fn,msg){if(!lab){toast('Start test mode first');return}fn();save();render();if(typeof msg==='function')msg=msg();if(msg)toast(msg)}

// the parts of the lab that change with the game; forms and the arcade are static so typing isn't lost
let labInit=false;
function renderLab(){if(!isOwner||!loaded)return;if(!labInit)labSetup();
 document.body.classList.toggle('labon',!!lab);$('labBar').hidden=!lab;
 const days=Math.round(labClock/864e5);
 $('labBarTxt').textContent=lab?`Test mode · ${days?`clock +${days} day${days>1?'s':''} · `:''}nothing is saved or shared`:'';
 $('labBadge').textContent=lab?'On':'Off';$('labBadge').classList.toggle('on',!!lab);
 $('labModeBody').innerHTML=lab
  ?`<p>You are testing with <b>${esc(lab.from)}</b>. Play anything: quests, the map, shops, battles. Changes stay in this browser and nothing reaches the family feed. The Quest Creator is paused, and the Admin tab still changes real data.</p>
    ${window.WORLD_TRY?`<p class="labtry"><b>Play-testing your map draft.</b> Places, trails, monster spots and quest markers come from the draft; the painted art is still the live map until you publish. <button class="ghost" data-labact="trystop">Stop testing the draft</button></p>`:''}
    <p class="sub">Game day: <b>${esc(gameDay())}</b>${days?` (${days} ahead of today)`:''} · Level ${myLevel()} · ${state.xp.toLocaleString()} XP · ${state.gold.toLocaleString()} gold</p>
    <div class="row"><button class="ghost" data-labact="reset">Reset to where I started</button><button class="go" data-labact="exit">Exit test mode</button></div>`
  :`<p>Test mode gives you a throwaway hero. Everything in the game works as usual, but nothing is saved to the family database, nothing posts to the family feed and your real progress isn't touched. Exiting throws the test hero away.</p>
    <div class="row"><button class="go" data-labact="start-copy">Test with a copy of ${esc(profile.name)}</button><button data-labact="start-fresh">Test with a fresh level 1 hero</button></div>
    <p class="sub">The mini-game arcade and hero preview below work without test mode.</p>`;
 document.querySelectorAll('.labfs').forEach(f=>f.disabled=!lab);
 // live lists
 const here=state.map.at;
 $('labWhere').textContent=state.map.to?`On the road from ${PLACE[here].n} to ${PLACE[state.map.to].n} (${apf(state.map.prog)} of ${roadLen(here,state.map.to)} AP)`:`At ${PLACE[here].n} · ${state.map.visited.length} of ${PLACES.length} places visited`;
 {const d=AP.today();$('labAP').textContent=`Pool ${apf(state.map.ap)} / ${apf(AP.cap())} AP · today: steps ${apf(d.steps||0)}, quests ${apf(d.quest||0)} of ${AP.day()}, road ${apf(d.road||0)}, lab ${apf(d.lab||0)}`}
 if(document.activeElement?.id!=='labMonAt')$('labMonAt').value=here;
 const t=encTarget();
 $('labEnc').innerHTML=(state.enc||[]).length?state.enc.map(e=>{const M=MONSTERS[e.m];return `<div class="q mon${t&&t.id===e.id?' tgt':''}"><img class="pix" src="art/mon/${M.id}.png" alt="" width="40" height="40"><div><div class="nm">${esc(M.n)}</div><div class="mt">${e.hp}/${e.max} HP · near ${esc(PLACE[e.at]?.n||e.at)} · weak to ${WEAK_TXT[M.weak]} · since ${esc(e.day)}</div></div>
   <div class="labbtns"><button class="go mini" data-fight="${e.id}">Fight</button><button class="ghost mini" data-labenc="hp1:${e.id}">HP to 1</button><button class="ghost mini" data-labenc="full:${e.id}">Full HP</button><button class="ghost mini" data-labenc="rm:${e.id}">Remove</button></div></div>`}).join(''):'<p class="empty">No monsters out. Spawn one above.</p>';
 $('labMonCount').textContent=`${(state.enc||[]).length} out · ${state.wins||0} defeated`;
 labPreview();
}
function labSetup(){labInit=true;
 const opt=(v,t,sel)=>`<option value="${esc(v)}" ${sel?'selected':''}>${esc(t)}</option>`;
 $('labProf').innerHTML=Object.entries(PROF).filter(([k])=>k!=='iron').map(([k,P])=>opt(k,P.n)).join('');
 $('labItem').innerHTML=Object.values(SLOTS).map((n,i)=>{const sl=Object.keys(SLOTS)[i];return `<optgroup label="${esc(n)}">${Object.values(ITEMS).filter(x=>x.slot===sl).map(x=>opt(x.id,`${x.n} (Lv ${x.lv})`)).join('')}</optgroup>`}).join('');
 $('labPlace').innerHTML=$('labMonAt').innerHTML=REGIONS.map(r=>`<optgroup label="${esc(r.n)} · Lv ${r.lv}">${PLACES.filter(p=>p.r===r.id).map(p=>opt(p.id,p.n)).join('')}</optgroup>`).join('');
 $('labTown').innerHTML=Object.keys(TOWNS).map(id=>opt(id,PLACE[id].n)).join('');
 $('labMon').innerHTML=REGIONS.map(r=>`<optgroup label="${esc(r.n)}">${Object.values(MONSTERS).filter(m=>m.r===r.id).map(m=>opt(m.id,`${m.n} · ${m.hp} HP`)).join('')}</optgroup>`).join('');
 $('labIron').innerHTML=IRONCH.map((c,i)=>opt(i,`${i+1}. ${c.n}`)).join('');
 $('arcGame').innerHTML=opt('any','Random')+MINIGAMES.map((g,i)=>opt(i,MG_NAMES[g.name]||g.name)).join('');
 $('pvWeapon').innerHTML=opt('','No weapon')+BATTLE_ART.weapons.map(w=>opt(w,ITEMS[w]?.n||w,w==='sword')).join('');
}
// hero preview: the current look on all six bodies, standing and in the battle idle
let pvKey='';
function labPreview(force){if(!$('pvGrid'))return;const w=$('pvWeapon').value,src=$('pvLook').value;
 const look=src==='draft'&&draft?draft:profile.look;const key=JSON.stringify(look)+w+battleArt.ready;if(!force&&key===pvKey)return;pvKey=key;
 $('pvGrid').innerHTML=BATTLE_ART.bases.map(b=>{const [race,build]=b.split('_');const L=normLook({...look,race,build});const url=heroBattleStrip(L,w);
  return `<div class="pvcell"><div class="pvst">${heroSvg(L,64,false)}</div><div class="pvbt">${url?`<div class="bhero" style="--z:1.2;background-image:url(${url})"></div>`:'<span class="sub">Loading…</span>'}</div><span class="sub">${esc(lookOpt('race',race)[1])} · ${esc(lookOpt('build',build)[1])}</span></div>`}).join('')}
document.addEventListener('hq-battleheroes',()=>labPreview(true));
document.addEventListener('change',e=>{if(e.target.id==='pvWeapon'||e.target.id==='pvLook')labPreview(true)});

document.addEventListener('click',e=>{const b=e.target.closest('[data-labact],[data-labenc]');if(!b||!loaded||!isOwner)return;
 if(b.dataset.labenc){const [k,id]=b.dataset.labenc.split(':');const x=state.enc.find(y=>y.id===id);if(!x)return;
  return labDo(()=>{if(k==='hp1')x.hp=1;else if(k==='full')x.hp=x.max;else{state.enc=state.enc.filter(y=>y.id!==id);if(state.encTarget===id)state.encTarget=''}})}
 const a=b.dataset.labact,m=state.map;
 if(a==='start-copy')return labStart('copy');
 if(a==='start-fresh')return labStart('fresh');
 if(a==='exit')return labExit();
 if(a==='reset')return labReset();
 if(a==='grant'){applyGrants({grants:[{id:'lab'+Date.now(),xp:50,why:'Test lab grant',ts:now()}]},true);render();return}
 if(a==='stars10')return labDo(()=>{state.stars=(state.stars||0)+10},'+10 Stars');
 if(a==='stars0')return labDo(()=>{state.stars=0},'Stars cleared');
 if(a==='goalnear')return labDo(()=>{const it=shop[state.goal];if(it)state.stars=Math.max(0,(+it.cost||0)-1)},()=>shop[state.goal]?'One Star short of the goal':'Pick a goal in the Treasure Shop first');
 if(a==='asksclear')return labDo(()=>{labAsks={}},'Test requests cleared');
 if(a==='breakq'){quests['labbroken']={id:'labbroken',n:'Broken test quest',prof:'nope',steps:'x',scope:'house',bad:true};render();toast('A broken quest was added to this tab only: the board skips it and Admin flags it');return}
 if(a==='rested')return labDo(()=>{state.last=now()-4*864e5},'Rested: the next quest pays double XP');
 if(a==='unrest')return labDo(()=>{state.last=now()},'Rested bonus cleared');
 if(a==='dailies')return labDo(()=>{state.daily={day:gameDay(),done:[]};state.cacheWk=''},'Daily quests and the weekly cache are open again');
 if(a==='allitems')return labDo(()=>{Object.keys(ITEMS).forEach(id=>{if(!state.inv.includes(id))state.inv.push(id)})},'Every item is in your pack');
 if(a==='allspells')return labDo(()=>{state.spells=Object.keys(SPELLS)},'Every spell learned');
 if(a==='allperks')return labDo(()=>{state.perks=Object.keys(PERKS)},'Every perk learned');
 if(a==='alllooks')return labDo(()=>{state.looks=LOOK_SLOTS.flatMap(([sl])=>LOOK[sl].map(o=>sl+':'+o[0]))},'Every look unlocked for this hero');
 if(a==='mats')return labDo(()=>{for(const k in MATS)state.mats[k]=(state.mats[k]||0)+10},'+10 of every material');
 if(a==='nospell')return labDo(()=>{state.cast={day:'',id:''}},'Today’s spell cleared');
 if(a==='strip')return labDo(()=>{state.inv=[];state.equip=fresh().equip;state.spells=[];state.perks=[];state.cast={day:'',id:''};state.mats={}},'Pack, gear, spells, perks and materials emptied');
 if(a==='reveal')return labDo(()=>{m.visited=PLACES.map(p=>p.id)},'Every place marked as visited');
 if(a==='unreveal')return labDo(()=>{m.visited=[m.at]},'Only where you stand is visited now');
 if(a==='apfill')return labDo(()=>{m.ap=AP.cap()},'AP pool filled');
 if(a==='apempty')return labDo(()=>{m.ap=0},'AP pool emptied');
 if(a==='apday')return labDo(()=>{m.apd={day:gameDay()}},'Today’s AP tally cleared, so quests can earn the full daily amount again');
 if(a==='apquest'||a==='aproad'||a==='apboss'){if(!lab)return toast('Start test mode first');return earnAP(a==='aproad'?AP.road():20/AP.min()+(a==='apboss'?AP.boss:0),a==='aproad'?'road':'quest')}
 if(a==='arrive')return labDo(()=>{if(m.to){m.prog=roadLen(m.at,m.to);arrive()}});
 if(a==='town')return labDo(()=>{const id=$('labTown').value;m.at=id;m.to='';m.prog=0;if(!m.visited.includes(id))m.visited.push(id);selPlace=id;openTown(id)});
 if(a==='qmreset')return labDo(()=>{state.qm=[]},'Quest markers are open again');
 if(a==='trystop'){try{localStorage.removeItem('hq-worldtry')}catch(_){}location.reload();return}
 if(a==='wave')return labDo(()=>{state.encDay='';spawnEncounters()},'A new day’s monsters wandered in (up to 3 at once)');
 if(a==='clearenc')return labDo(()=>{state.enc=[];state.encTarget=''},'All monsters cleared');
 if(a==='day1'||a==='day3'||a==='week')return labDo(()=>{labClock+=({day1:1,day3:3,week:7}[a])*864e5},()=>`Clock moved ahead. Game day is now ${gameDay()}.`);
 if(a==='today')return labDo(()=>{labClock=0},'Clock back to today');
 if(a==='json')return labJson();
 if(a==='jsoncopy'){const t=$('labJson');labJson();navigator.clipboard?.writeText(t.value).then(()=>toast('Save copied'),()=>{t.select();toast('Copy it from the box')});return}
 if(a==='jsonapply'){let s;try{s=JSON.parse($('labJson').value)}catch(err){toast('That isn’t valid JSON');return}return labDo(()=>{state=merge(s)},'Applied to the test hero')}
});
function labJson(){$('labJson').value=JSON.stringify(state,null,1);$('labJsonInfo').textContent=`${(JSON.stringify(state).length/1024).toFixed(1)} KB · the Firestore limit for one character is 1,024 KB`}
document.addEventListener('submit',e=>{const f=e.target,k=f.dataset?.lab;if(!k)return;e.preventDefault();if(!isOwner)return;
 const v=+(f.elements.v?.value||0);
 if(k==='level')return labDo(()=>{const L=Math.max(1,Math.min(99,Math.round(v)||1));state.xp=xpForLevel(L)},`Now level ${Math.max(1,Math.min(99,Math.round(v)||1))}`);
 if(k==='xp')return labDo(()=>{state.xp=Math.max(0,state.xp+Math.round(v))},`${v>=0?'+':''}${Math.round(v)} XP`);
 if(k==='gold')return labDo(()=>{state.gold=Math.max(0,state.gold+Math.round(v))},`${v>=0?'+':''}${Math.round(v)} gold`);
 if(k==='stats')return labDo(()=>{const p=Math.max(1,Math.min(99,Math.round(v)||1));for(const s in state.statXP)state.statXP[s]=(p-1)*150},'Every stat set');
 if(k==='skill'){const pr=$('labProf').value;return labDo(()=>{const sk=Math.max(1,Math.min(100,Math.round(v)||1));state.skill[pr]=sk;state.cap[pr]=Math.min(100,Math.max(25,Math.ceil(sk/25)*25))},`${PROF[pr].n} skill set`)}
 if(k==='allskill')return labDo(()=>{const sk=Math.max(1,Math.min(100,Math.round(v)||1));for(const pr in state.skill){state.skill[pr]=sk;state.cap[pr]=Math.min(100,Math.max(25,Math.ceil(sk/25)*25))}},'Every profession skill set');
 if(k==='iron')return labDo(()=>{state.iron={tier:Math.max(1,state.iron.tier),ch:+$('labIron').value,done:[]};profile.iron=true},'Iron Path chapter set');
 if(k==='item'){const x=ITEMS[$('labItem').value];return labDo(()=>{if(!state.inv.includes(x.id))state.inv.push(x.id);state.equip[x.slot]=x.id},`${x.n} equipped`)}
 if(k==='place'){const id=$('labPlace').value;return labDo(()=>{const m=state.map;m.at=id;m.to='';m.prog=0;if(!m.visited.includes(id))m.visited.push(id);selPlace='';cam.ready=false},`Moved to ${PLACE[id].n}`)}
 if(k==='ap'){if(!lab)return toast('Start test mode first');return earnAP(Math.max(.1,v),'lab')}
 if(k==='steps'){if(!lab)return toast('Start test mode first');return logSteps((state.map.steps[gameDay()]||0)+Math.max(1,Math.round(v)))}
 if(k==='spawn'){const M=MONSTERS[$('labMon').value],at=$('labMonAt').value;
  return labDo(()=>{state.enc.push({id:Math.random().toString(36).slice(2,9),m:M.id,at,hp:M.hp,max:M.hp,day:gameDay()});if(!state.encDay)state.encDay=gameDay()},`${M.n} appeared near ${PLACE[at].n}`)}
});
// mini-game arcade: any game at any difficulty, no rewards and no test mode needed
let arcTok=0;const arcTally={};
function arcPlay(){const pick=$('arcGame').value,lv=$('arcDiff').value;const g=pick==='any'?MINIGAMES[mgRand(MINIGAMES.length)]:MINIGAMES[+pick];const nm=MG_NAMES[g.name]||g.name;
 const tok=++arcTok,box=$('arcBox'),t0=performance.now();box.hidden=false;$('arcRes').textContent=`Playing ${nm} on ${lv}…`;
 g(box,lv,(win,info)=>{if(tok!==arcTok)return;const k=nm+' · '+lv,r=arcTally[k]||(arcTally[k]={w:0,l:0});win?r.w++:r.l++;
  $('arcRes').innerHTML=`<b>${win?'Won':'Lost'}</b> ${esc(nm)} on ${lv} in ${((performance.now()-t0)/1000).toFixed(1)} s${info?' · '+esc(JSON.stringify(info)):''}`;
  $('arcTally').innerHTML=Object.entries(arcTally).map(([k,r])=>`<span>${esc(k)}: ${r.w} won, ${r.l} lost</span>`).join('');
  $('arcAgain').hidden=false})}
$('arcGo').onclick=arcPlay;$('arcAgain').onclick=arcPlay;
$('arcStop').onclick=()=>{arcTok++;$('arcBox').innerHTML='';$('arcBox').hidden=true;$('arcRes').textContent='Stopped.';$('arcAgain').hidden=true};
