// Monsters, materials and the three first mini-games (Josh's picks, Dec 14).
// Passive encounters lose health from real activity; active battles are won one mini-game at a time.
// weak: what hurts this monster 50% more: 'steps', 'quests' or 'battle' (mini-games).
const MONSTERS=Object.fromEntries([
 ['wolf','Gray Wolf','vale',60,10,'steps',['fang','hide']],
 ['boar','Wild Boar','vale',70,12,'quests',['hide','herb']],
 ['goblin','Goblin Thief','vale',55,10,'battle',['ore','herb']],
 ['spider','Forest Spider','wood',90,14,'battle',['herb','hide']],
 ['treant','Angry Sapling','wood',110,13,'quests',['wood','herb']],
 ['bandit','Road Bandit','wood',95,15,'steps',['ore','hide']],
 ['crab','Giant Crab','coast',120,16,'quests',['fish','crystal']],
 ['pirate','Pirate Raider','coast',115,18,'battle',['fish','ore']],
 ['gnoll','Gnoll Raider','plains',140,18,'steps',['hide','fang']],
 ['harpy','Harpy','plains',130,20,'battle',['crystal','herb']],
 ['golem','Stone Golem','crag',200,22,'quests',['ore','crystal']],
 ['troll','Mountain Troll','crag',210,24,'steps',['hide','wood']],
 ['imp','Fire Imp','ash',230,26,'battle',['crystal','ore']],
 ['salamander','Lava Salamander','ash',260,26,'quests',['hide','crystal']],
 ['wyvern','Frost Wyvern','peaks',320,30,'steps',['crystal','fang']],
 ['wraith','Sky Wraith','peaks',300,32,'battle',['crystal','herb']],
].map(([id,n,r,hp,atk,weak,loot])=>[id,{id,n,r,hp,atk,weak,loot}]));
const MATS={wood:'Wood',ore:'Iron ore',fish:'Fish',herb:'Herbs',fang:'Fang',hide:'Hide',crystal:'Crystal'};
const WEAK_TXT={steps:'steps',quests:'finished quests',battle:'active battles'};
const ENC_MAX=3,ENC_DAYS=3;   // monsters on the map at once; days before one flees

// ---------- mini-games ----------
// Each takes (el, level 'easy'|'medium'|'hard', done(win)) and draws itself into el.
const MG_ICONS=['sword','shield','ring','potion','scroll','book','hat','boots','amulet','lute','goggles','pouch'];
const mgRand=n=>Math.floor(Math.random()*n);
const mgShuffle=a=>{for(let i=a.length-1;i>0;i--){const j=mgRand(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
const mgImg=(ic,sz=40)=>`<img class="pix" src="art/icons/${ic}.png" alt="" width="${sz}" height="${sz}">`;
function mgTimer(el,secs,onOut){const bar=el.querySelector('.mgtime i');const t0=performance.now();let id=0,stop=false;
 const tick=now=>{if(stop)return;const f=1-(now-t0)/(secs*1000);if(bar)bar.style.width=Math.max(0,f*100)+'%';if(f<=0){stop=true;onOut();return}id=requestAnimationFrame(tick)};id=requestAnimationFrame(tick);
 return ()=>{stop=true;cancelAnimationFrame(id)}}
function mgDuel(el,lv,done){
 let a,b,op,ans;const r=(lo,hi)=>lo+mgRand(hi-lo+1);
 if(lv==='easy'){a=r(1,10);b=r(1,10);op=mgRand(2)?'+':'−';if(op==='−'&&b>a)[a,b]=[b,a]}
 else if(lv==='medium'){const k=mgRand(3);if(k===2){a=r(2,10);b=r(2,10);op='×'}else{a=r(10,60);b=r(2,40);op=k?'+':'−';if(op==='−'&&b>a)[a,b]=[b,a]}}
 else{const k=mgRand(4);if(k===0){a=r(3,12);b=r(3,12);op='×'}else if(k===1){b=r(2,12);a=b*r(2,12);op='÷'}else{a=r(40,200);b=r(12,99);op=k===2?'+':'−';if(op==='−'&&b>a)[a,b]=[b,a]}}
 ans=op==='+'?a+b:op==='−'?a-b:op==='×'?a*b:a/b;
 const opts=new Set([ans]);while(opts.size<4){const d=ans+(mgRand(2)?1:-1)*(1+mgRand(Math.max(3,Math.round(ans*.15))));if(d>=0)opts.add(d)}
 el.innerHTML=`<div class="mghead">Number duel<span>Pick the answer</span></div><div class="mgtime"><i></i></div><div class="mgq">${a} ${op} ${b} = ?</div><div class="mgopts">${mgShuffle([...opts]).map(v=>`<button data-v="${v}">${v}</button>`).join('')}</div>`;
 const stop=mgTimer(el,{easy:15,medium:12,hard:10}[lv],()=>finish(false));let over=false;
 function finish(win,btn){if(over)return;over=true;stop();el.querySelectorAll('.mgopts button').forEach(b=>{b.disabled=true;if(+b.dataset.v===ans)b.classList.add('right')});if(btn&&!win)btn.classList.add('wrong');setTimeout(()=>done(win),650)}
 el.querySelectorAll('.mgopts button').forEach(b=>b.onclick=()=>finish(+b.dataset.v===ans,b));
}
function mgPairs(el,lv,done){
 const n={easy:3,medium:4,hard:6}[lv],ics=mgShuffle([...MG_ICONS]).slice(0,n),cards=mgShuffle([...ics,...ics]);
 const cols=n===6?4:n;el.innerHTML=`<div class="mghead">Memory pairs<span>Match every pair</span></div><div class="mgtime"><i></i></div><div class="mgcards" style="grid-template-columns:repeat(${cols},minmax(0,1fr))">${cards.map((c,i)=>`<button class="mgcard" data-i="${i}" aria-label="Card ${i+1}"><span class="back"></span><span class="face">${mgImg(c,36)}</span></button>`).join('')}</div>`;
 const stop=mgTimer(el,n*5+8,()=>finish(false));let open=[],matched=0,over=false,busy=false;
 function finish(win){if(over)return;over=true;stop();el.querySelectorAll('.mgcard').forEach(b=>{b.disabled=true;b.classList.add('up')});setTimeout(()=>done(win),win?500:900)}
 el.querySelectorAll('.mgcard').forEach(b=>b.onclick=()=>{if(busy||over||b.classList.contains('up'))return;b.classList.add('up');open.push(b);
  if(open.length===2){const [x,y]=open;open=[];if(cards[x.dataset.i]===cards[y.dataset.i]){x.classList.add('ok');y.classList.add('ok');x.disabled=y.disabled=true;if(++matched===n)finish(true)}
   else{busy=true;setTimeout(()=>{x.classList.remove('up');y.classList.remove('up');busy=false},600)}}});
}
function mgRune(el,lv,done){
 const pats={easy:['AB','ABC','AAB'],medium:['ABB','ABCD','AABB','ABAC'],hard:['ABCB','AABC','ABCCB','ABACD']}[lv];
 const p=pats[mgRand(pats.length)],letters=[...new Set(p)],ics=mgShuffle([...MG_ICONS]).slice(0,letters.length),map=Object.fromEntries(letters.map((l,i)=>[l,ics[i]]));
 const show=Math.max(5,p.length*2),seq=Array.from({length:show+1},(_,i)=>map[p[i%p.length]]),ans=seq[show];
 const opts=mgShuffle([...new Set([ans,...mgShuffle(MG_ICONS.filter(x=>x!==ans)).slice(0,3)])]).slice(0,4);if(!opts.includes(ans))opts[0]=ans;
 el.innerHTML=`<div class="mghead">Rune lock<span>What comes next?</span></div><div class="mgtime"><i></i></div><div class="mgseq">${seq.slice(0,show).map(ic=>`<span>${mgImg(ic,30)}</span>`).join('')}<span class="q">?</span></div><div class="mgopts">${mgShuffle(opts).map(ic=>`<button data-v="${ic}" aria-label="${ic}">${mgImg(ic,34)}</button>`).join('')}</div>`;
 const stop=mgTimer(el,{easy:15,medium:13,hard:11}[lv],()=>finish(false));let over=false;
 function finish(win,btn){if(over)return;over=true;stop();el.querySelectorAll('.mgopts button').forEach(b=>{b.disabled=true;if(b.dataset.v===ans)b.classList.add('right')});if(btn&&!win)btn.classList.add('wrong');setTimeout(()=>done(win),700)}
 el.querySelectorAll('.mgopts button').forEach(b=>b.onclick=()=>finish(b.dataset.v===ans,b));
}
const MINIGAMES=[mgDuel,mgRune,mgPairs];
