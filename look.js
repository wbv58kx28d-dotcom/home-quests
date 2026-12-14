// Character looks: layered placeholder pixel art, with options that unlock by level.
// Each option: [id, label, unlock level, data]. Swap the grids for Pixel Labs art later.
const LOOK={
 skin:[['s1','Porcelain',1,'#f3d2b5'],['s2','Light',1,'#e8b48a'],['s3','Tan',1,'#c68e64'],['s4','Brown',1,'#a0673f'],['s5','Deep brown',1,'#7a4a2a'],['s6','Dark',1,'#4f2f1c']],
 hair:[
  ['short','Short',1,["....HHHH....","...HHHHHH...","...H....H..."]],
  ['bald','Bald',1,[]],
  ['long','Long',1,["....HHHH....","...HHHHHH...","..HH....HH..","..H......H..","..H......H..","..H......H..","..H......H.."]],
  ['spiky','Spiky',1,["...H.HH.H...","...HHHHHH...","..HH....HH.."]],
  ['pony','Ponytail',3,["....HHHH....","...HHHHHHH..","...H....HHH.",".........HH.","..........H."]],
  ['bun','Bun',3,[".....HH.....","....HHHH....","...HHHHHH...","...H....H..."]],
  ['curly','Curly',5,["...HHHHHH...","..HHHHHHHH..",".HHH....HHH.",".HH......HH.",".HH......HH."]],
  ['mohawk','Mohawk',8,[".....HH.....",".....HH.....",".....HH....."]],
  ['braids','Braids',8,["....HHHH....","...HHHHHH...","..HH....HH..","..H......H..","..H......H..",".HH......HH.",".H........H.",".HH......HH."]]
 ],
 hairColor:[['black','Black',1,'#1f1a1c'],['dbrown','Dark brown',1,'#4a2c1a'],['brown','Brown',1,'#6b3e1f'],['blonde','Blonde',1,'#d9b05b'],['red','Red',3,'#a8432a'],['gray','Gray',3,'#8f8a8c'],['white','White',5,'#ece7df'],['blue','Blue',8,'#4f7bd9'],['pink','Pink',8,'#ff8fb1'],['green','Green',10,'#62c96d'],['purple','Purple',12,'#9b6bff'],['fire','Fire',15,'#ff8a2a']],
 face:[['none','None',1,[]],['stubble','Stubble',1,["","","","","...h....h...","....hhhh...."]],['beard','Beard',3,["","","","","...HH..HH...","...HHHHHH...","....HHHH...."]],['mustache','Mustache',5,["","","","","....HHHH...."]]],
 tunic:[['orange','Orange',1,'#ff8a2a'],['teal','Teal',1,'#4fc1c6'],['violet','Violet',1,'#c58cff'],['green','Green',1,'#62c96d'],['pink','Pink',3,'#ff8fb1'],['blue','Blue',3,'#6fa8ff'],['red','Crimson',5,'#d94a4a'],['black','Shadow',8,'#2b2a30'],['gold','Gold',12,'#f4c34f']],
 pants:[['navy','Navy',1,'#3d3a52'],['brown','Brown',1,'#5a4030'],['gray','Gray',1,'#5c5a63'],['green','Forest',5,'#2f5a3a']],
 hat:[['none','None',1,[]],['band','Headband',3,["","","....RRRR...."]],['helm','Iron helm',5,["","....MMMM....","...MMMMMM...","...M....M..."]],['hood','Hood',8,["....DDDD....","...DDDDDD...","..DD....DD..","..D......D..","..D......D.."]],['wizard','Wizard hat',10,["......W.....",".....WW.....","....WWWW....","..WWWWWWWW.."]],['crown','Crown',15,["...G.GG.G...","...GGGGGG..."]]]
};
const LOOK_SLOTS=[['hair','Hair style'],['hairColor','Hair colour'],['face','Facial hair'],['skin','Skin tone'],['tunic','Tunic'],['pants','Pants'],['hat','Headgear']];
const DEFAULT_LOOK={hair:'short',hairColor:'brown',face:'none',skin:'s2',tunic:'orange',pants:'navy',hat:'none'};
const lookOpt=(slot,id)=>LOOK[slot].find(o=>o[0]===id)||LOOK[slot][0];
// body below the head, rows 8-15 of a 12x16 sprite (head is rows 2-7, hats use rows 0-3)
const BODY=["..AAOOOOAA..",".AAAOOOOAAA.",".SAAOGGOAAS.",".S.AOOOOA.S.","...BBBBBB...","...BB..BB...","...BB..BB...","..KKK..KKK.."];
const HEAD=["............","....SSSS....","...SSSSSS...","...SeSSeS...","...SSSSSS...","....SmmS...."];
function heroSvg(look,size){
 const L={...DEFAULT_LOOK,...(look||{})};
 const hc=lookOpt('hairColor',L.hairColor)[3];
 const pal={S:lookOpt('skin',L.skin)[3],e:'#1c1b1f',m:'#00000033',H:hc,h:hc+'99',A:'#8a8f9c',O:lookOpt('tunic',L.tunic)[3],G:'#f4c34f',B:lookOpt('pants',L.pants)[3],K:'#5a3a22',R:'#d94a4a',M:'#9aa0ab',D:'#4b3f63',W:'#5b4bb0'};
 const W=12,Hh=16,grid=Array.from({length:Hh},()=>Array(W).fill('.'));
 const paint=(rows,y0)=>rows.forEach((row,y)=>[...row].forEach((c,x)=>{if(c!=='.'&&grid[y0+y])grid[y0+y][x]=c}));
 paint(HEAD,2);paint(BODY,8);
 const hat=lookOpt('hat',L.hat)[3];
 paint(lookOpt('hair',L.hair)[3],2);paint(lookOpt('face',L.face)[3],2);
 if(hat.length)paint(hat,L.hat==='band'?2:L.hat==='crown'?0:L.hat==='wizard'?0:1);
 let r='';grid.forEach((row,y)=>row.forEach((c,x)=>{if(c!=='.')r+=`<rect x="${x}" y="${y}" width="1.02" height="1.02" fill="${pal[c]}"/>`}));
 return `<svg class="spr" width="${size}" height="${size*Hh/W}" viewBox="0 0 ${W} ${Hh}" aria-hidden="true">${r}</svg>`;
}
