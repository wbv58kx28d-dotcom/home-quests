// Home Quests: family site. Game data and art live in data.js; Firebase settings in config.js.
import { firebaseConfig } from './config.js';
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import { getAuth, onAuthStateChanged, GoogleAuthProvider, signInWithPopup, signInWithRedirect, signInWithEmailAndPassword, createUserWithEmailAndPassword, sendEmailVerification, sendPasswordResetEmail, signOut } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
import { getFirestore, doc, getDoc, setDoc, addDoc, deleteDoc, collection, onSnapshot, query, orderBy, limit, serverTimestamp, arrayUnion, arrayRemove, updateDoc } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';

const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad=n=>String(n).padStart(2,'0');
const dkey=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const gameDay=()=>dkey(new Date(Date.now()-4*3600e3));
const weekStart=()=>{const d=new Date(Date.now()-4*3600e3);d.setDate(d.getDate()-((d.getDay()+6)%7));return dkey(d)};
const lvlFrom=xp=>{let l=1,need=100,acc=0;while(xp>=acc+need){acc+=need;l++;need=100*l}return {l,into:xp-acc,need}};
const titleFor=l=>TITLES.filter(t=>l>=t[0]).pop()[1];
function color(diff,skill){if(diff>=skill)return['or',3];if(diff>=skill-10)return['ye',2];if(diff>=skill-20)return['gr',1];return['gy',0]}
const CNAME={or:'Orange',ye:'Yellow',gr:'Green',gy:'Gray'};
const ROMAN=['I','II','III','IV','V','VI','VII','VIII'];

// ---------- Firebase ----------
const configured=firebaseConfig&&firebaseConfig.apiKey&&!firebaseConfig.apiKey.startsWith('PASTE');
let auth,fs;
if(configured){const app=initializeApp(firebaseConfig);auth=getAuth(app);fs=getFirestore(app)}

// ---------- state ----------
const fresh=()=>({v:1,xp:0,statXP:{STR:0,END:0,FLX:0,INT:0,CRE:0,CHA:0},skill:{bard:1,tink:1,cook:1,hearth:1,lore:1,fellow:1},cap:{bard:25,tink:25,cook:25,hearth:25,lore:25,fellow:25},
 iron:{tier:1,ch:0,done:[]},prog:{},reps:{},daily:{day:'',done:[]},days:{},walkGoal:1.5,books:[],rewards:[],log:[],last:0,cacheWk:'',accepted:[]});
function merge(s){const f=fresh();for(const k in f)if(s&&s[k]!==undefined)f[k]=(typeof f[k]==='object'&&!Array.isArray(f[k])&&f[k])?{...f[k],...s[k]}:s[k];return f}
let me=null,profile={name:'',color:COLORS[0],iron:false},state=fresh(),quests={},members={},allow={emails:[],owner:''},isOwner=false,loaded=false;
const STARTER_HOUSE=STARTER.filter(q=>q.type==='repeat').map(q=>({...q,scope:'house'}));
const STARTER_OFFER=STARTER.filter(q=>q.type!=='repeat').map(q=>({...q,scope:'offer'}));
const liveQuests=()=>Object.values(quests).filter(q=>!q.gone);
const myQuests=()=>[...STARTER_OFFER.filter(q=>state.accepted.includes(q.id)),...liveQuests().filter(q=>(q.scope==='me'&&q.uid===me.uid)||(q.scope==='offer'&&state.accepted.includes(q.id)))];
const houseQuests=()=>[...STARTER_HOUSE,...liveQuests().filter(q=>q.scope==='house')];
const offers=()=>[...STARTER_OFFER,...liveQuests().filter(q=>q.scope==='offer')].filter(q=>!state.accepted.includes(q.id));
const findQuest=id=>[...STARTER,...liveQuests()].find(q=>q.id===id);

let saveT=null,saving=Promise.resolve();
function save(){if(!loaded)return;clearTimeout(saveT);$('sync').textContent='Saving…';saveT=setTimeout(()=>{
 const data={name:profile.name,color:profile.color,iron:profile.iron,email:me.email.toLowerCase(),level:lvlFrom(state.xp).l,xp:state.xp,state:JSON.parse(JSON.stringify(state)),at:serverTimestamp()};
 saving=saving.then(()=>setDoc(doc(fs,'users',me.uid),data)).then(()=>$('sync').textContent='Saved').catch(e=>{$('sync').textContent='Not saved: '+(e.code||'error')});
},500)}
function feed(t,xp){addDoc(collection(fs,'feed'),{uid:me.uid,name:profile.name,color:profile.color,t,xp,ts:Date.now()}).catch(()=>{})}

// ---------- sign-in gate ----------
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
 $('gGoogle').onclick=async()=>{try{await signInWithPopup(auth,new GoogleAuthProvider())}catch(e){if(e.code==='auth/popup-blocked'||e.code==='auth/operation-not-supported-in-this-environment')signInWithRedirect(auth,new GoogleAuthProvider());else err(nice(e))}};
 $('gEmail').onsubmit=async e=>{e.preventDefault();try{await signInWithEmailAndPassword(auth,$('gE').value.trim(),$('gP').value)}catch(x){err(nice(x))}};
 $('gNew').onclick=async()=>{if(!$('gEmail').reportValidity())return;try{const c=await createUserWithEmailAndPassword(auth,$('gE').value.trim(),$('gP').value);await sendEmailVerification(c.user)}catch(x){err(nice(x))}};
 $('gReset').onclick=async()=>{const e=$('gE').value.trim();if(!e){err('Type your email first.');return}try{await sendPasswordResetEmail(auth,e);err('Reset link sent. Check your email.')}catch(x){err(nice(x))}};
}
function verifyScreen(u){showGate(`<p>We sent a link to <b>${esc(u.email)}</b>. Tap it to confirm your email, then come back here.</p>
 <div class="row"><button class="go" id="gDone">I've confirmed it</button><button id="gAgain">Send it again</button><button class="ghost" id="gOut">Sign out</button></div><div class="err" id="gErr"></div>`);
 $('gDone').onclick=async()=>{await u.reload();await u.getIdToken(true);if(u.emailVerified)start(u);else $('gErr').textContent='Not confirmed yet.'};
 $('gAgain').onclick=async()=>{try{await sendEmailVerification(u);$('gErr').textContent='Sent.'}catch(e){$('gErr').textContent='Wait a minute before sending again.'}};
 $('gOut').onclick=()=>signOut(auth)}
function notInvited(u,code=''){showGate(`<p><b>${esc(u.email)}</b> isn't on the family list yet.</p><p class="sub">Ask whoever runs the quest board to add this email, then reload.${code?' (Code: '+esc(code)+')':''}</p><button id="gOut">Sign in with another account</button>`);$('gOut').onclick=()=>signOut(auth)}

if(!configured)showGate(`<p>This site isn't connected to its database yet.</p><p class="sub">Add the Firebase settings to config.js.</p>`);
else onAuthStateChanged(auth,u=>{if(!u){loaded=false;signInForm();return}if(!u.emailVerified){verifyScreen(u);return}start(u)});

let unsubs=[];
async function start(u){
 unsubs.forEach(f=>f());unsubs=[];me=u;loaded=false;
 showGate('<p class="sub">Opening your quest board…</p>');
 // the allow list doubles as the access check: the rules refuse it to anyone not on it
 const em=u.email.toLowerCase();
 try{const a=await getDoc(doc(fs,'meta','allow'));
  if(a.exists()){allow={emails:[],owner:'',...a.data()};isOwner=allow.owner===em}
  else{// only the owner named in the security rules can read a missing list: first sign-in creates it
   await setDoc(doc(fs,'meta','allow'),{owner:em,emails:[em]});allow={owner:em,emails:[em]};isOwner=true}}
 catch(e){console.error(e);notInvited(u,e.code||e.message);return}
 try{const s=await getDoc(doc(fs,'users',u.uid));
  if(s.exists()){const d=s.data();state=merge(d.state);profile={name:d.name||u.displayName||'Adventurer',color:d.color||COLORS[0],iron:!!d.iron}}
  else{state=fresh();profile={name:(u.displayName||u.email.split('@')[0]).split(' ')[0],color:COLORS[Object.keys(members).length%COLORS.length],iron:isOwner}}}
 catch(e){showGate(`<p>Couldn't load your save (${esc(e.code||'error')}).</p><button onclick="location.reload()">Try again</button>`);return}
 loaded=true;gate.hidden=true;$('app').hidden=false;
 unsubs.push(onSnapshot(collection(fs,'quests'),s=>{quests={};s.docs.forEach(d=>quests[d.id]={...d.data(),id:d.id});render()}));
 unsubs.push(onSnapshot(collection(fs,'users'),s=>{members={};s.docs.forEach(d=>{const v=d.data();members[d.id]={name:v.name,color:v.color,level:v.level||1,xp:v.xp||0}});renderFamily()}));
 unsubs.push(onSnapshot(query(collection(fs,'feed'),orderBy('ts','desc'),limit(40)),s=>renderFeed(s.docs.map(d=>d.data()))));
 if(isOwner)unsubs.push(onSnapshot(doc(fs,'meta','allow'),s=>{if(s.exists()){allow={emails:[],owner:'',...s.data()};renderAdmin()}}));
 save();render();
}
// ---------- XP & completion ----------
let toastT;function toast(t){const e=$('toast');e.textContent=t;e.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>e.classList.remove('on'),3200)}
const rested=()=>state.last&&Date.now()-state.last>=3*864e5;
function quote(min,o={}){let xp=o.boss?150:min*2+(o.allObj?10:0);if(o.party)xp=Math.round(xp*1.25);if(rested())xp*=2;return xp}
function award({xp,prof,st,diff,txt,party}){
 const before=lvlFrom(state.xp).l;state.xp+=xp;state.last=Date.now();
 const stats=st?{[st]:1}:(PROF[prof]?.st||{});for(const k in stats)state.statXP[k]+=xp*stats[k];if(party)state.statXP.CHA+=Math.round(xp*.25);
 let sk='';if(prof&&prof!=='iron'&&diff!=null){const [,g]=color(diff,state.skill[prof]);const gain=Math.min(g,state.cap[prof]-state.skill[prof]);if(gain>0){state.skill[prof]+=gain;sk=` · ${PROF[prof].n} +${gain}`}}
 state.log.unshift({t:txt,xp,prof,ts:Date.now(),party:party||''});state.log=state.log.slice(0,300);
 state.days[gameDay()]=(state.days[gameDay()]||0)+1;
 const after=lvlFrom(state.xp).l;
 if(after>before){const rw=state.rewards.filter(r=>r.lvl>before&&r.lvl<=after).map(r=>r.t);toast(`Level ${after}!`+(rw.length?` Reward earned: ${rw.join(', ')}`:''));feed(`reached level ${after}`,0)}
 else toast(`+${xp} XP${sk}`);
 feed(txt,xp);save();render();
}

// ---------- Iron Path ----------
function ironSeq(){const ch=IRONCH[state.iron.ch];return Array.from({length:ch.circ*7},(_,i)=>({i,p:PLAN[i%7],circ:Math.floor(i/7)+1}))}
function ironAvail(){const d=new Set(state.iron.done);return ironSeq().filter(s=>!d.has(s.i)).slice(0,3)}
function ironObj(p){const ph=IRONCH[state.iron.ch].ph;const main=p.walk?walkParts(p,ph):p.main;
 return p.k==='str'?[['Warm-up',WARM],['Main · '+PHASES[ph].sets+' sets',main],['Cool-down',COOL]]:[[p.k==='walk'?'Walk':'Flow',main]]}

// ---------- render ----------
function render(){if(!loaded)return;
 const L=lvlFrom(state.xp);
 $('heroSpr').innerHTML=spr('hero',96,null,profile.color);$('name').textContent=profile.name;
 $('lv').textContent=L.l;$('xpbar').style.width=(100*L.into/L.need)+'%';$('xptxt').textContent=`${L.into} / ${L.need} XP to level ${L.l+1} · ${state.xp} total`;
 $('title').textContent=titleFor(L.l);
 $('rest').innerHTML=rested()?'<span class="badge rest">Rested: next quest 2× XP</span>':'';
 $('stats').innerHTML=STATS.map(([k,n])=>`<div class="stat"><b>${1+Math.floor(state.statXP[k]/150)}</b><span>${k} · ${n}</span></div>`).join('');
 renderBoard();renderProfs();renderChar();renderMine();renderLog();renderFamily();renderAdmin();
}
const qRow=({icon,col,nm,meta,btn,cls=''})=>`<div class="q ${cls}">${spr(icon,28,col)}<div><div class="nm">${nm}</div><div class="mt">${meta}</div></div>${btn}</div>`;
function renderBoard(){
 const day=gameDay();if(state.daily.day!==day)state.daily={day,done:[]};
 const dl=[...(profile.iron?DAILY:DAILY.filter(d=>!d.walk)),...[...myQuests(),...houseQuests()].filter(q=>q.type==='daily').map(q=>({id:q.id,prof:q.prof,n:q.n,min:q.steps[0]?.min||15,diff:q.steps[0]?.diff||1,party:q.party,q}))];
 const ws=weekStart();const wk=Object.keys(state.days).filter(d=>d>=ws).length;
 $('dailies').innerHTML=dl.map(d=>{const done=state.daily.done.includes(d.id);
  const meta=d.walk?`Walk ${state.walkGoal} miles · ${d.min*2}+ XP · Endurance`:`${d.min} min · ${quote(d.min,{allObj:1})} XP · ${PROF[d.prof].n}`;
  return qRow({icon:d.walk?'walk':(d.id==='d-dish'?'dish':d.prof),col:PROF[d.prof].c,nm:esc(d.n),meta,cls:done?'done':'',btn:done?'<span class="badge">Done today</span>':`<button data-daily="${esc(d.id)}">Complete</button>`})}).join('')
  +`<div class="note">Weekly cache: active on ${Math.min(wk,5)} of 5 days this week${state.cacheWk===ws?' · claimed':''}. ${wk>=5&&state.cacheWk!==ws?'<button class="go mini" data-cache>Open cache +100 XP</button>':''}</div>`
  +(profile.iron?`<div class="row" style="margin-top:8px"><label style="flex:0 1 180px">Daily walk goal (miles)<input id="walkGoal" type="number" step="0.1" min="0.2" value="${state.walkGoal}"></label></div>`:'');
 $('ironCard').hidden=!profile.iron;
 if(profile.iron){const ch=IRONCH[state.iron.ch],seq=ironSeq(),done=new Set(state.iron.done),av=ironAvail();
  $('ironTier').textContent='Iron Path '+ROMAN[Math.min(7,state.iron.tier-1)];
  $('iron').innerHTML=`<div class="chapters">${IRONCH.map((c,i)=>`<div class="${i===state.iron.ch?'on':i<state.iron.ch?'ok':''}">${i+1}. ${c.n}<br>${c.circ} circuit${c.circ>1?'s':''}</div>`).join('')}</div>
  <p class="sub">${ch.n}: ${PHASES[ch.ph].eff} ${done.size} of ${seq.length} quests done.</p>
  <div class="steps">${seq.map(s=>`<i class="${done.has(s.i)?'f':''}" title="${esc(s.p.t)}"></i>`).join('')}${ch.boss?'<i class="b" title="Boss"></i>':''}</div>
  ${av.map(s=>qRow({icon:'iron',col:s.p.k==='str'?'#ff8a2a':s.p.k==='walk'?'#e3b35b':'#62c96d',nm:esc(s.p.t),meta:`${s.p.f} · ${s.p.min} min · about ${quote(s.p.min,{allObj:1})} XP · circuit ${s.circ}`,btn:`<button class="go" data-iron="${s.i}">Start</button>`})).join('')}
  ${ch.boss?qRow({icon:'boss',col:'#e05656',nm:'Boss: '+ch.boss.n,meta:av.length?'Unlocks when every quest in this chapter is done':'150 XP · chapter finale',cls:av.length?'lock':'',btn:av.length?'':'<button class="go" data-ironboss>Face the boss</button>'}):(av.length?'':`<button class="go" data-ironnext>Finish Deload and start Iron Path ${ROMAN[Math.min(7,state.iron.tier)]}</button>`)}`}
 const mq=myQuests().filter(q=>q.type!=='daily');
 const chains=mq.filter(q=>q.type==='chain'||q.type==='once').filter(q=>(state.prog[q.id]||[]).length<q.steps.length);
 const reps=mq.filter(q=>q.type==='repeat');
 $('profq').innerHTML=`${chains.map(chainBlock).join('')||'<p class="empty">No open quest chains. Accept an offer below or make one in the Quest Creator.</p>'}
  ${reps.length?`<div class="sect">Repeatable</div>${reps.map(repRow).join('')}`:''}
  <div class="sect">Lore: reading</div>${bookBlock()}`;
 $('house').innerHTML=houseQuests().filter(q=>q.type!=='daily').map(q=>q.type==='repeat'?repRow(q):chainBlock(q)).join('')||'<p class="empty">No household quests yet.</p>';
 const of=offers();
 $('offers').innerHTML=of.length?of.map(q=>qRow({icon:q.prof,col:PROF[q.prof].c,nm:esc(q.n),meta:`${PROF[q.prof].n} · ${q.steps.length} step${q.steps.length>1?'s':''}${q.uid&&members[q.uid]?' · from '+esc(members[q.uid].name):''}`,btn:`<button data-accept="${esc(q.id)}">Accept</button>`})).join(''):'<p class="empty">No new offers.</p>';
}
function repRow(q){const st=q.steps[0];const [c]=color(st.diff,state.skill[q.prof]);return qRow({icon:q.prof,col:PROF[q.prof].c,nm:`<span class="dot c-${c}" title="${CNAME[c]} skill-up"></span>${esc(q.n)}`,meta:`${PROF[q.prof].n} · ${st.min} min · ${quote(st.min,{allObj:1,party:q.party})} XP${q.party?' · party':''} · you've done it ${state.reps[q.id]||0}×`,btn:`<button data-rep="${esc(q.id)}">Complete</button>`})}
function chainAvail(q){const d=new Set(state.prog[q.id]||[]);const open=q.steps.map((s,i)=>({s,i})).filter(x=>!d.has(x.i));const nonBoss=open.filter(x=>!x.s.boss);return {nonBoss,next:nonBoss.slice(0,3),boss:open.find(x=>x.s.boss),d}}
function chainBlock(q){const {next,boss,nonBoss,d}=chainAvail(q);const P=PROF[q.prof];
 return `<div class="card" style="margin:10px 0;background:#211f25"><header>${spr(q.prof,22,P.c)}<h3>${esc(q.n)}</h3><span class="badge">${P.n}</span></header><div class="body">
 <div class="steps">${q.steps.map((s,i)=>`<i class="${s.boss?'b ':''}${d.has(i)?'f':''}" title="${esc(s.n)}"></i>`).join('')}</div>
 ${next.map(x=>{const [c]=color(x.s.diff,state.skill[q.prof]);return qRow({icon:q.prof,col:P.c,nm:`<span class="dot c-${c}" title="${CNAME[c]} skill-up"></span>${esc(x.s.n)}`,meta:`${x.s.min} min · ${quote(x.s.min,{allObj:1,party:q.party})} XP · difficulty ${x.s.diff}`,btn:`<button data-step="${esc(q.id)}:${x.i}">Complete</button>`})}).join('')}
 ${boss?qRow({icon:'boss',col:'#e05656',nm:'Boss: '+esc(boss.s.n),meta:nonBoss.length?'Unlocks when the other steps are done':`150 XP · ${boss.s.min} min`,cls:nonBoss.length?'lock':'',btn:nonBoss.length?'':`<button class="go" data-step="${esc(q.id)}:${boss.i}">Face the boss</button>`}):''}
 </div></div>`}
function bookBlock(){return state.books.filter(b=>!b.done).map(b=>{const diff=Math.min(100,Math.max(1,Math.round(b.pages/5)));const [c]=color(diff,state.skill.lore);const pct=Math.round(100*b.read/b.pages);
  return `<div class="q">${spr('lore',28,PROF.lore.c)}<div><div class="nm"><span class="dot c-${c}"></span>${esc(b.t)}</div><div class="mt">${b.read} of ${b.pages} pages · ${pct}%</div><div class="bar" style="margin-top:4px;height:8px"><i style="width:${pct}%;background:${PROF.lore.c}"></i></div></div><button data-book="${esc(b.id)}">Log pages</button></div>`}).join('')
 +`<form id="bookForm" class="row" style="margin-top:8px"><label style="flex:3 1 180px">Add a book<input id="bkT" placeholder="Title" required></label><label style="flex:1 1 90px">Pages<input id="bkP" type="number" min="10" value="300" required></label><button>Add book</button></form>`}
function renderProfs(){
 $('profs').innerHTML=Object.entries(PROF).filter(([k])=>k!=='iron').map(([k,P])=>{const sk=state.skill[k],cap=state.cap[k];const atCap=sk>=cap&&cap<100;const ri=Math.min(3,Math.floor((cap-1)/25));
  const qs=[...myQuests(),...houseQuests()].filter(q=>q.prof===k);
  return `<div class="card" style="--pc:${P.c}"><header>${spr(k,32,P.c)}<h2>${P.n}</h2><span class="badge">${RANKS[ri]}</span></header><div class="body">
   <div class="skill"><b class="px" style="font-size:22px">${sk}</b><div class="bar"><i style="width:${sk}%"></i></div><span class="sub">/ ${cap}</span></div>
   ${atCap?qRow({icon:'boss',col:P.c,nm:'Rank trial: '+esc(P.trial[ri]),meta:`Unlocks ${RANKS[ri+1]} (cap ${cap+25}) · 150 XP`,btn:`<button class="go" data-trial="${k}">Complete trial</button>`}):`<p class="sub">Next rank trial at skill ${cap}: ${esc(P.trial[ri]||'Mastered')}</p>`}
   <div class="sect">Quests</div>${qs.map(q=>{const d=(state.prog[q.id]||[]).length;const diff=q.steps[Math.min(d,q.steps.length-1)]?.diff||1;const [c]=color(diff,sk);
    return `<div class="mt" style="padding:4px 0"><span class="dot c-${c}"></span>${esc(q.n)} · ${q.type==='repeat'?`done ${state.reps[q.id]||0}×`:q.type==='daily'?'daily':`${d}/${q.steps.length} steps`}</div>`}).join('')||(k==='lore'?'<p class="sub">Add books on the Quest board.</p>':'<p class="sub">No quests yet.</p>')}
  </div></div>`}).join('')
 +`<div class="card"><header><h2>Skill-up colours</h2></header><div class="body"><p class="sub" style="margin-bottom:8px">A quest's colour compares its difficulty to your skill.</p>${[['or','At or above your skill','+3 skill'],['ye','A bit below your skill','+2 skill'],['gr','Comfortable','+1 skill'],['gy','Too easy now','No skill, XP still counts']].map(r=>`<div class="mt" style="padding:4px 0"><span class="dot c-${r[0]}"></span><b>${CNAME[r[0]]}</b> · ${r[1]} · ${r[2]}</div>`).join('')}</div></div>`;
}
function renderChar(){
 const L=lvlFrom(state.xp).l;const vals=STATS.map(([k])=>1+Math.floor(state.statXP[k]/150));const mx=Math.max(5,...vals);
 const cx=160,cy=150,R=110;const pt=(i,r)=>{const a=-Math.PI/2+i*2*Math.PI/6;return [cx+r*Math.cos(a),cy+r*Math.sin(a)]};
 let s='';[1,.66,.33].forEach(f=>s+=`<polygon points="${STATS.map((_,i)=>pt(i,R*f).join(',')).join(' ')}" fill="none" stroke="#3b3741"/>`);
 STATS.forEach((st,i)=>{const [x,y]=pt(i,R);s+=`<line x1="${cx}" y1="${cy}" x2="${x}" y2="${y}" stroke="#3b3741"/>`;const [lx,ly]=pt(i,R+22);s+=`<text x="${lx}" y="${ly+5}" text-anchor="middle" fill="#efe8dd" font-family="Pixelify Sans,monospace" font-size="15">${st[0]} ${vals[i]}</text>`});
 s+=`<polygon points="${vals.map((v,i)=>pt(i,R*v/mx).join(',')).join(' ')}" fill="rgba(255,138,42,.35)" stroke="#ff8a2a" stroke-width="2"/>`;$('radar').innerHTML=s;
 const t=[...TITLES.map(t=>[`Level ${t[0]}`,t[1],L>=t[0]]),['Re-entry chapter','Iron Initiate',state.iron.ch>0||state.iron.tier>1],['First book finished','Bookworm',state.books.some(b=>b.done)],['First party quest','Good Company',state.log.some(l=>l.party)]];
 $('titles').innerHTML=t.map(x=>`<span class="${x[2]?'got':''}" title="${esc(x[0])}">${esc(x[1])}</span>`).join('');
 $('rewards').innerHTML=state.rewards.length?state.rewards.slice().sort((a,b)=>a.lvl-b.lvl).map(r=>`<div class="q"><span class="badge">Lv ${r.lvl}</span><div class="nm">${esc(r.t)}</div>${L>=r.lvl?'<span class="badge" style="color:var(--gold)">Earned</span>':`<button class="ghost mini" data-rwdel="${esc(r.id)}">Remove</button>`}</div>`).join(''):'<p class="empty">Set treats for yourself at level milestones. You\'ll be told when you earn one.</p>';
 if(document.activeElement?.id!=='pfName')$('pfName').value=profile.name;
 $('pfIron').checked=profile.iron;
 $('pfColors').innerHTML=COLORS.map(c=>`<button type="button" data-col="${c}" class="${c===profile.color?'on':''}" style="background:${c}" aria-label="Colour ${c}"></button>`).join('');
 $('importCard').hidden=state.xp>0&&!isOwner;
}
function renderMine(){const m=liveQuests().filter(q=>q.uid===me.uid);
 $('mine').innerHTML=m.length?m.map(q=>`<div class="q">${spr(q.prof,28,PROF[q.prof].c)}<div><div class="nm">${esc(q.n)}</div><div class="mt">${PROF[q.prof].n} · ${esc(q.type)} · ${{me:'just you',offer:'offered to family',house:'household board'}[q.scope]||''}</div></div><button class="ghost mini" data-retire="${esc(q.id)}">Retire</button></div>`).join(''):'<p class="empty">Quests you create show up here and on the Quest board.</p>';
 $('planBox').hidden=!isOwner}
function renderLog(){const ws=weekStart();const wkXP=state.log.filter(l=>dkey(new Date(l.ts-4*3600e3))>=ws).reduce((a,l)=>a+l.xp,0);
 $('logSum').textContent=`${wkXP} XP this week`;
 $('logList').innerHTML=state.log.length?state.log.slice(0,80).map(l=>{const d=new Date(l.ts);return `<li>${spr(l.prof||'board',22,PROF[l.prof]?.c)}<div><div class="nm">${esc(l.t)}</div><div class="mt">${d.toLocaleDateString(undefined,{weekday:'short',month:'short',day:'numeric'})} ${d.toLocaleTimeString(undefined,{hour:'numeric',minute:'2-digit'})}</div></div><span class="xp">+${l.xp}</span></li>`}).join(''):'<li><span></span><div class="empty">Your finished quests will be recorded here.</div><span></span></li>'}
function renderFamily(){if(!loaded)return;const list=Object.entries(members).sort((a,b)=>b[1].xp-a[1].xp);
 $('party').innerHTML=list.map(([id,m])=>`<div class="member">${spr('hero',36,null,COLORS.includes(m.color)?m.color:COLORS[0])}<div><div class="nm">${esc(m.name)}${id===me.uid?' (you)':''}</div><div class="mt">${esc(titleFor(m.level))} · ${Number(m.xp)||0} XP</div></div><span class="lvb">Lv ${Number(m.level)||1}</span></div>`).join('')||'<p class="empty">No one here yet.</p>'}
function renderFeed(items){$('feed').innerHTML=items.length?items.map(f=>{const d=new Date(f.ts);return `<li>${spr('hero',22,null,COLORS.includes(f.color)?f.color:COLORS[0])}<div><div class="nm">${esc(f.name)} ${f.xp?'finished':''} ${esc(f.t)}</div><div class="mt">${d.toLocaleDateString(undefined,{weekday:'short',month:'short',day:'numeric'})} ${d.toLocaleTimeString(undefined,{hour:'numeric',minute:'2-digit'})}</div></div><span class="xp">${f.xp?'+'+Number(f.xp):''}</span></li>`}).join(''):'<li><span></span><div class="empty">Family quests will show up here.</div><span></span></li>'}
function renderAdmin(){$('adminCard').hidden=!isOwner;if(!isOwner)return;
 $('allowList').innerHTML=(allow.emails||[]).map(e=>`<div class="q"><span></span><div class="nm">${esc(e)}${e===allow.owner?' (you)':''}</div>${e===allow.owner?'':`<button class="ghost mini" data-unallow="${esc(e)}">Remove</button>`}</div>`).join('')}

// ---------- quest modal ----------
const ov=$('ov'),mo=$('mo');
function openQuest({title,icon,col,sections,min,boss,onDone,party,askMiles,askPages}){
 mo.innerHTML=`<header>${spr(icon,32,col)}<h2>${esc(title)}</h2><button class="ghost" data-close>Close</button></header><div class="body">
  ${sections.map(([h,list])=>`<div class="sect">${esc(h)}</div>${list.map(o=>`<label class="obj"><input type="checkbox" data-o><div><div><b>${esc(o[0])}</b> <span class="rx">${esc(o[1]||'')}</span></div>${o[2]?`<div class="cue">${esc(o[2])}</div>`:''}</div></label>`).join('')}`).join('')}
  ${askMiles?`<label style="margin-top:12px">Miles walked<input id="moMiles" type="number" step="0.1" min="0" value="${state.walkGoal}"></label>`:''}
  ${askPages?'<label style="margin-top:12px">Pages read this session<input id="moPages" type="number" min="1" value="20"></label>':''}
  <label style="margin-top:12px">Who joined you? (optional, +25% XP)<select id="moParty"><option value="">Just me</option>${Object.entries(members).filter(([id])=>id!==me.uid).map(([,m])=>`<option>${esc(m.name)}</option>`).join('')}<option>Someone else</option></select></label>
 </div><div class="foot"><span class="gain" id="moGain"></span><button class="go" id="moDone">Complete quest</button></div>`;
 const upd=()=>{const all=[...mo.querySelectorAll('[data-o]')].every(c=>c.checked);const p=$('moParty').value;
  const xp=askPages?Math.round(Math.max(1,+($('moPages').value||0))*3*(rested()?2:1)*(p?1.25:1)):quote(min,{allObj:all,boss,party:p});$('moGain').textContent=`+${xp} XP${rested()?' (rested 2×)':''}`;return {xp,all,p}};
 mo.oninput=upd;upd();ov.classList.add('on');$('moDone').focus();
 $('moDone').onclick=()=>{const r=upd();ov.classList.remove('on');onDone(r)};
}
ov.addEventListener('click',e=>{if(e.target===ov||e.target.closest('[data-close]'))ov.classList.remove('on')});
document.addEventListener('keydown',e=>{if(e.key==='Escape')ov.classList.remove('on')});

// ---------- actions ----------
document.addEventListener('click',async e=>{
 const t=e.target.closest('button');if(!t||!loaded)return;const D=t.dataset;
 if(D.iron!==undefined){const i=+D.iron;const p=PLAN[i%7];
  openQuest({title:p.t,icon:'iron',col:'#ff8a2a',sections:ironObj(p),min:p.min,onDone:r=>{state.iron.done.push(i);award({xp:r.xp,prof:'iron',st:p.st,txt:`Iron Path: ${p.t}`,party:r.p})}})}
 else if(D.ironboss!==undefined){const ch=IRONCH[state.iron.ch];
  openQuest({title:'Boss: '+ch.boss.n,icon:'boss',col:'#e05656',sections:[['Objectives',ch.boss.obj.map(o=>[o])]],min:ch.boss.min,boss:1,onDone:r=>{state.iron.ch++;state.iron.done=[];award({xp:r.xp,prof:'iron',st:'STR',txt:`Boss defeated: ${ch.boss.n}`})}})}
 else if(D.ironnext!==undefined){state.iron={tier:state.iron.tier+1,ch:0,done:[]};toast(`Iron Path ${ROMAN[state.iron.tier-1]} begins. Go a little heavier.`);save();render()}
 else if(D.daily){const base=DAILY.find(x=>x.id===D.daily);const q=base?null:findQuest(D.daily);const d=base||{id:q.id,prof:q.prof,n:q.n,min:q.steps[0].min,diff:q.steps[0].diff};
  openQuest({title:d.n,icon:d.walk?'walk':d.id==='d-dish'?'dish':d.prof,col:PROF[d.prof].c,sections:[['Objective',[[d.walk?`Walk ${state.walkGoal} miles`:d.n,d.min+' min']]]],min:d.min,askMiles:d.walk,
   onDone:r=>{state.daily.done.push(d.id);const txt=d.walk?`Daily walk: ${+($('moMiles')?.value||0)} mi`:d.n;award({xp:r.xp,prof:d.prof,st:d.st,diff:d.diff,txt,party:r.p})}})}
 else if(D.cache!==undefined){state.cacheWk=weekStart();award({xp:100,prof:null,txt:'Weekly cache opened'})}
 else if(D.rep){const q=findQuest(D.rep);const st=q.steps[0];
  openQuest({title:q.n,icon:q.prof,col:PROF[q.prof].c,sections:[['Objective',[[st.n,st.min+' min']]]],min:st.min,onDone:r=>{state.reps[q.id]=(state.reps[q.id]||0)+1;award({xp:r.xp,prof:q.prof,diff:st.diff,txt:q.n,party:r.p})}})}
 else if(D.step){const [id,ix]=D.step.split(':');const q=findQuest(id);const st=q.steps[+ix];
  openQuest({title:(st.boss?'Boss: ':'')+st.n,icon:st.boss?'boss':q.prof,col:st.boss?'#e05656':PROF[q.prof].c,sections:[[q.n,[[st.n,st.min+' min','Difficulty '+st.diff]]]],min:st.min,boss:st.boss,
   onDone:r=>{(state.prog[id]=state.prog[id]||[]).push(+ix);const fin=state.prog[id].length>=q.steps.length;award({xp:r.xp,prof:q.prof,diff:st.diff,txt:(st.boss?'Boss defeated: ':'')+st.n+(fin?` (${q.n} complete)`:''),party:r.p})}})}
 else if(D.trial){const k=D.trial,ri=Math.min(3,Math.floor((state.cap[k]-1)/25));
  openQuest({title:'Rank trial: '+PROF[k].trial[ri],icon:'boss',col:PROF[k].c,sections:[['Trial',[[PROF[k].trial[ri]]]]],min:30,boss:1,onDone:r=>{state.cap[k]+=25;award({xp:r.xp,prof:k,txt:`${PROF[k].n}: reached ${RANKS[ri+1]}`})}})}
 else if(D.book){const b=state.books.find(x=>x.id===D.book);const diff=Math.min(100,Math.max(1,Math.round(b.pages/5)));
  openQuest({title:b.t,icon:'lore',col:PROF.lore.c,sections:[['Reading session',[['Read','','Log the pages you read below.']]]],min:0,askPages:1,onDone:r=>{const pg=Math.max(1,+($('moPages').value||0));b.read=Math.min(b.pages,b.read+pg);let xp=r.xp,txt=`Read ${pg} pages of ${b.t}`;
   if(b.read>=b.pages){b.done=true;xp+=150*(rested()?2:1);txt=`Boss defeated: finished ${b.t}`}award({xp,prof:'lore',diff,txt,party:r.p})}})}
 else if(D.accept){state.accepted.push(D.accept);toast('Quest accepted');save();render()}
 else if(D.rwdel){state.rewards=state.rewards.filter(r=>r.id!==D.rwdel);save();render()}
 else if(D.retire){updateDoc(doc(fs,'quests',D.retire),{gone:true}).catch(err=>toast('Could not retire: '+(err.code||'error')))}
 else if(D.col){profile.color=D.col;save();render()}
 else if(D.unallow){updateDoc(doc(fs,'meta','allow'),{emails:arrayRemove(D.unallow)}).catch(err=>toast('Could not remove: '+(err.code||'error')))}
});
document.addEventListener('change',e=>{if(e.target.id==='walkGoal'){const v=+e.target.value;if(v>0){state.walkGoal=Math.round(v*10)/10;save();render()}}});
document.addEventListener('submit',e=>{const f=e.target;
 if(f.id==='bookForm'){e.preventDefault();state.books.push({id:'b'+Date.now(),t:$('bkT').value.trim(),pages:Math.max(10,+$('bkP').value||300),read:0});save();render()}
 else if(f.id==='rwForm'){e.preventDefault();const t=$('rwTxt').value.trim();if(!t)return;state.rewards.push({id:'r'+Date.now(),lvl:Math.max(2,+$('rwLvl').value||5),t});$('rwTxt').value='';save();render()}
 else if(f.id==='profForm'){e.preventDefault();profile.name=$('pfName').value.trim()||profile.name;profile.iron=$('pfIron').checked;toast('Profile saved');save();render()}
 else if(f.id==='allowForm'){e.preventDefault();const em=$('allowEmail').value.trim().toLowerCase();if(!em)return;updateDoc(doc(fs,'meta','allow'),{emails:arrayUnion(em)}).then(()=>{$('allowEmail').value='';toast('Added '+em)}).catch(err=>toast('Could not add: '+(err.code||'error')))}
});
$('signOut').onclick=()=>{unsubs.forEach(f=>f());unsubs=[];signOut(auth)};
$('impGo').onclick=async()=>{let s;try{s=JSON.parse($('impTxt').value);if(!s||typeof s.xp!=='number')throw 0}catch(e){$('impMsg').textContent="That doesn't look like a save.";return}
 const old=Array.isArray(s.custom)?s.custom.filter(c=>c&&!c.gone&&PROF[c.prof]&&Array.isArray(c.steps)):[];delete s.custom;
 state=merge(s);
 // the prototype showed every starter chain, so accept the ones with progress
 STARTER_OFFER.forEach(q=>{if((state.prog[q.id]||[]).length&&!state.accepted.includes(q.id))state.accepted.push(q.id)});
 // bring custom quests over as your own, keeping their progress
 for(const c of old){try{const ref=await addDoc(collection(fs,'quests'),{uid:me.uid,by:profile.name,prof:c.prof,type:c.type,n:String(c.n).slice(0,120),scope:'me',steps:c.steps.slice(0,12),party:c.party?1:0,gone:false,at:Date.now()});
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
 const steps=[...$('cfSteps').children].map(li=>{const i=li.querySelectorAll('input');return {n:i[0].value.trim().slice(0,120),min:Math.max(5,Math.min(240,+i[1].value||20)),diff:Math.min(100,Math.max(1,+i[2].value||5)),boss:i[3].checked}}).filter(s=>s.n);
 const type=$('cfType').value,n=$('cfName').value.trim().slice(0,120);if(!n)return;
 if(!steps.length)steps.push({n,min:20,diff:5,boss:false});
 const scope=$('cfScope').value;
 const q={uid:me.uid,by:profile.name,prof:$('cfProf').value,type,n,scope,steps:type==='chain'?steps:[steps[0]],party:$('cfParty').value?1:0,gone:false,at:Date.now()};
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

// ---------- routing ----------
const VIEWS=['board','family','professions','character','creator','log'];
function route(){const h=location.hash.slice(1);const v=VIEWS.includes(h)?h:'board';VIEWS.forEach(x=>$('v-'+x).classList.toggle('on',x===v));document.querySelectorAll('#nav a').forEach(a=>a.classList.toggle('on',a.getAttribute('href')==='#'+v))}
addEventListener('hashchange',route);route();
$('icDaily').innerHTML=spr('sun',24,'#f4c34f');$('icIron').innerHTML=spr('iron',24);$('icProf').innerHTML=spr('board',24,'#c58cff');$('icHouse').innerHTML=spr('hearth',24,'#e3b35b');
