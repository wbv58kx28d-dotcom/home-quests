// Character looks, with options that unlock by level. Each option: [id, label, unlock level, data].
// Heroes are drawn from the Pixel Lab atlas art/heroes.png (see heroSvg below); the small grids are a fallback while it loads.
const LOOK={
 race:[['human','Human',1,null],['orc','Orc',1,null],['elf','Elf',1,null]],
 build:[['heroic','Heroic',1,null],['chibi','Chibi',1,null]],
 // skin tones: the fifth field lists the races that can pick them
 skin:[['s1','Porcelain',1,'#f3d2b5',['human','elf']],['s2','Light',1,'#e8b48a',['human','elf']],['s3','Tan',1,'#c68e64',['human','elf']],['s4','Brown',1,'#a0673f',['human','elf']],['s5','Deep brown',1,'#7a4a2a',['human','elf']],['s6','Dark',1,'#4f2f1c',['human','elf']],
  ['e1','Moonpale',1,'#aeb3c7',['elf']],['e2','Dusk',1,'#9a8fb4',['elf']],
  ['o1','Moss',1,'#9a9a58',['orc']],['o2','Olive',1,'#7f8a3e',['orc']],['o3','Jade',1,'#6a9670',['orc']],['o4','Ash',1,'#8d9488',['orc']],['o5','Umber',1,'#8a6a4a',['orc']],['o6','Ember',1,'#a8574a',['orc']]],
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
const LOOK_SLOTS=[['race','Race'],['build','Body'],['hair','Hair style'],['hairColor','Hair colour'],['face','Facial hair'],['skin','Skin tone'],['tunic','Tunic'],['pants','Pants'],['hat','Headgear']];
const DEFAULT_LOOK={race:'human',build:'heroic',hair:'short',hairColor:'brown',face:'none',skin:'s2',tunic:'orange',pants:'navy',hat:'none'};
const lookOpt=(slot,id)=>LOOK[slot].find(o=>o[0]===id)||LOOK[slot][0];
// body below the head, rows 8-15 of a 12x16 sprite (head is rows 2-7, hats use rows 0-3)
const BODY=["..AAOOOOAA..",".AAAOOOOAAA.",".SAAOGGOAAS.",".S.AOOOOA.S.","...BBBBBB...","...BB..BB...","...BB..BB...","..KKK..KKK.."];
const HEAD=["............","....SSSS....","...SSSSSS...","...SeSSeS...","...SSSSSS...","....SmmS...."];
function heroSvgGrid(look,size){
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

// ---------- Pixel Lab heroes ----------
// art/heroes.png is an atlas: one row per base (race_build), one 48x76 column per part.
// "mask" marks recolourable pixels: red = skin, green = tunic, blue = pants.
const HERO_ART={"w":48,"h":76,"bases":["human_heroic","orc_heroic","elf_heroic","human_chibi","orc_chibi","elf_chibi"],"parts":["body","mask","eyes","hair_short","hair_long","hair_spiky","hair_pony","hair_bun","hair_curly","hair_mohawk","hair_braids","face_stubble","face_beard","face_mustache","hat_band","hat_helm","hat_hood","hat_wizard","hat_crown"],"ref":{"human_heroic":{"skin":[28.943,0.739,0.702],"tunic":[19.421,0.464,0.405],"pants":[221.918,0.125,0.263]},"orc_heroic":{"skin":[57.831,0.283,0.478],"tunic":[20.895,0.477,0.432],"pants":[217.5,0.108,0.29]},"elf_heroic":{"skin":[25.296,0.633,0.648],"tunic":[19.38,0.483,0.435],"pants":[230.0,0.095,0.247]},"human_chibi":{"skin":[27.577,0.829,0.78],"tunic":[16.638,0.462,0.411],"pants":[223.988,0.141,0.276]},"orc_chibi":{"skin":[69.998,0.258,0.489],"tunic":[17.05,0.489,0.409],"pants":[246.667,0.067,0.265]},"elf_chibi":{"skin":[27.871,0.802,0.761],"tunic":[18.409,0.504,0.454],"pants":[211.579,0.131,0.284]}},"hair":{"human_heroic":{"hair_short":[15.18,0.378,0.318],"hair_long":[16.685,0.428,0.328],"hair_spiky":[15.423,0.33,0.306],"hair_pony":[16.374,0.362,0.314],"hair_bun":[15.017,0.369,0.312],"hair_curly":[16.848,0.451,0.339],"hair_mohawk":[14.554,0.376,0.325],"hair_braids":[17.254,0.3,0.347],"face_stubble":[21.877,0.415,0.485],"face_beard":[24.044,0.577,0.278],"face_mustache":[18.921,0.463,0.42]},"orc_heroic":{"hair_short":[19.52,0.334,0.304],"hair_long":[24.983,0.306,0.316],"hair_spiky":[18.877,0.272,0.295],"hair_pony":[17.282,0.237,0.309],"hair_bun":[15.487,0.289,0.279],"hair_curly":[20.028,0.273,0.302],"hair_mohawk":[17.154,0.274,0.31],"hair_braids":[22.574,0.307,0.293],"face_stubble":[39.581,0.299,0.391],"face_beard":[17.613,0.274,0.317],"face_mustache":[26.14,0.36,0.368]},"elf_heroic":{"hair_short":[15.664,0.372,0.336],"hair_long":[18.039,0.305,0.391],"hair_spiky":[17.077,0.361,0.332],"hair_pony":[16.897,0.401,0.371],"hair_bun":[16.405,0.353,0.356],"hair_curly":[17.628,0.459,0.345],"hair_mohawk":[18.247,0.4,0.42],"hair_braids":[16.084,0.345,0.344],"face_stubble":[18.716,0.432,0.435],"face_beard":[19.427,0.517,0.307],"face_mustache":[21.461,0.52,0.435]},"human_chibi":{"hair_short":[17.083,0.366,0.363],"hair_long":[15.206,0.344,0.369],"hair_spiky":[14.699,0.387,0.346],"hair_pony":[16.166,0.366,0.364],"hair_bun":[15.823,0.348,0.366],"hair_curly":[17.122,0.383,0.352],"hair_mohawk":[14.399,0.358,0.362],"hair_braids":[16.153,0.38,0.358],"face_stubble":[16.536,0.4,0.401],"face_beard":[21.307,0.444,0.329],"face_mustache":[16.536,0.426,0.381]},"orc_chibi":{"hair_short":[14.539,0.266,0.299],"hair_long":[15.128,0.284,0.341],"hair_spiky":[12.942,0.32,0.318],"hair_pony":[12.492,0.287,0.297],"hair_bun":[17.173,0.303,0.311],"hair_curly":[14.911,0.298,0.315],"hair_mohawk":[13.3,0.322,0.329],"hair_braids":[14.581,0.285,0.315],"face_stubble":[30.019,0.288,0.402],"face_beard":[23.631,0.38,0.29],"face_mustache":[19.973,0.392,0.312]},"elf_chibi":{"hair_short":[16.73,0.429,0.355],"hair_long":[17.517,0.401,0.378],"hair_spiky":[11.696,0.352,0.384],"hair_pony":[12.293,0.375,0.388],"hair_bun":[13.037,0.334,0.369],"hair_curly":[12.11,0.345,0.37],"hair_mohawk":[17.745,0.448,0.4],"hair_braids":[13.569,0.37,0.381],"face_stubble":[21.083,0.523,0.607],"face_beard":[16.998,0.421,0.362],"face_mustache":[18.289,0.463,0.429]}}};
const skinOk=(o,race)=>!o[4]||o[4].includes(race);
function normLook(look){
 const L={...DEFAULT_LOOK,...(look||{})};
 if(!LOOK.race.some(o=>o[0]===L.race))L.race='human';
 if(!LOOK.build.some(o=>o[0]===L.build))L.build='heroic';
 const s=LOOK.skin.find(o=>o[0]===L.skin);
 if(!s||!skinOk(s,L.race))L.skin=(L.race==='orc'?'o1':'s2');
 return L;
}
const heroArt={img:null,ready:false,cache:new Map(),px:null};
(function loadHeroes(){if(typeof Image==='undefined')return;const im=new Image();
 im.onload=()=>{const c=document.createElement('canvas');c.width=im.width;c.height=im.height;const x=c.getContext('2d');x.drawImage(im,0,0);
  heroArt.px=x.getImageData(0,0,im.width,im.height);heroArt.img=im;heroArt.ready=true;heroArt.cache.clear();document.dispatchEvent(new Event('hq-heroes'))};
 im.src='art/heroes.png'})();
function hexHsl(hex){const n=parseInt(hex.slice(1),16),r=(n>>16&255)/255,g=(n>>8&255)/255,b=(n&255)/255;
 const mx=Math.max(r,g,b),mn=Math.min(r,g,b),l=(mx+mn)/2;let h=0,s=0;
 if(mx!==mn){const d=mx-mn;s=l>.5?d/(2-mx-mn):d/(mx+mn);h=mx===r?((g-b)/d+(g<b?6:0)):mx===g?(b-r)/d+2:(r-g)/d+4;h*=60}
 return [h,s,l]}
function rgbHsl(r,g,b){return hexHsl('#'+((1<<24)|(r<<16)|(g<<8)|b).toString(16).slice(1))}
function hslRgb(h,s,l){h=((h%360)+360)%360/360;if(!s)return [l*255,l*255,l*255];
 const q=l<.5?l*(1+s):l+s-l*s,p=2*l-q,f=t=>{t<0&&t++;t>1&&t--;return t<1/6?p+(q-p)*6*t:t<.5?q:t<2/3?p+(q-p)*(2/3-t)*6:p};
 return [f(h+1/3)*255,f(h)*255,f(h-1/3)*255]}
// Move a pixel from a region's reference colour [h,s,l] to a target, keeping the painted shading:
// hue, saturation and lightness are all shifted relative to the reference, so shadows and
// highlights keep the same steps as in the Pixel Lab art.
function shift(r,g,b,ref,tgt){const [h,s,l]=rgbHsl(r,g,b);
 const dh=s<.08?0:Math.max(-25,Math.min(25,((h-ref[0]+540)%360)-180));
 const ns=Math.min(1,tgt[1]*1.35,Math.max(0,ref[1]>.02?s*tgt[1]/ref[1]:tgt[1]));
 const dl=tgt[2]-ref[2],k=Math.max(.6,1-Math.abs(dl)*.6);
 const nl=Math.min(.96,Math.max(.05,tgt[2]+(l-ref[2])*k));
 return hslRgb(tgt[0]+dh,ns,nl)}
// UI swatch colours are brighter than the storybook palette: soften them for cloth and hair
function artTone(hex,ref){const [h,s,l]=hexHsl(hex);
 const g=Math.max(0,1-Math.abs(((h-130+540)%360)-180)/70); // greens and cyans look brighter than their lightness says
 return [h,Math.min(s,.5,ref[1]*1.15+.04)*(1-.3*g),Math.max(.12,Math.min(.8,ref[2]+(l-ref[2])*.6-.08*g))]}
// options that match the art as drawn are left untouched
const HERO_NATIVE={skin:{human:'s2',elf:'s2',orc:'o1'},tunic:'orange',pants:'navy',hairColor:'brown'};
function heroCanvas(L){
 const A=HERO_ART,W=A.w,H=A.h,base=L.race+'_'+L.build,row=A.bases.indexOf(base),P=heroArt.px;
 const at=(part,x,y)=>{const col=A.parts.indexOf(part),i=((row*H+y)*P.width+col*W+x)*4;return i};
 const out=new ImageData(W,H),o=out.data,d=P.data;
 const ref=A.ref[base],N=HERO_NATIVE;
 const skinT=N.skin[L.race]===L.skin?null:hexHsl(lookOpt('skin',L.skin)[3]);
 const tunT=L.tunic===N.tunic?null:artTone(lookOpt('tunic',L.tunic)[3],ref.tunic);
 const panT=L.pants===N.pants?null:artTone(lookOpt('pants',L.pants)[3],ref.pants);
 const hairHex=lookOpt('hairColor',L.hairColor)[3],hairNative=L.hairColor===N.hairColor;
 const put=(x,y,rgb,a)=>{const j=(y*W+x)*4;o[j]=rgb[0];o[j+1]=rgb[1];o[j+2]=rgb[2];o[j+3]=a};
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=at('body',x,y);if(!d[i+3])continue;const m=at('mask',x,y);let c=[d[i],d[i+1],d[i+2]];
  if(d[m]>127){if(skinT)c=shift(...c,ref.skin,skinT)}else if(d[m+1]>127){if(tunT)c=shift(...c,ref.tunic,tunT)}else if(d[m+2]>127){if(panT)c=shift(...c,ref.pants,panT)}
  put(x,y,c,d[i+3])}
 const hat=L.hat!=='none'?'hat_'+L.hat:'';
 // hats hide hair that would poke out above their widest row (helm, hood, wizard hat)
 let brim=-1;const span=[];
 if(hat){for(let y=0;y<H;y++){let a=-1,b=-1;for(let x=0;x<W;x++)if(d[at(hat,x,y)+3]){if(a<0)a=x;b=x}span[y]=[a,b]}
  if(['helm','hood','wizard'].includes(L.hat)){let best=0;span.forEach(([a,b],y)=>{if(a>=0&&b-a>=best&&y<H*.6){best=b-a;brim=y}})}}
 let crownLift=0;
 const layer=(part,rgbFn,skip)=>{for(let y=0;y<H;y++)for(let x=0;x<W;x++){if(skip&&skip(x,y))continue;const i=at(part,x,y);if(!d[i+3])continue;put(x,y,rgbFn(d[i],d[i+1],d[i+2]),d[i+3])}};
 if(L.hair!=='bald'){const p='hair_'+L.hair,hr=A.hair[base][p];
  layer(p,hairNative?(r,g,b)=>[r,g,b]:(r,g,b)=>shift(r,g,b,hr,artTone(hairHex,hr)),brim>=0?(x,y)=>y<brim:null);
  if(L.hat==='crown'){ // sit the crown on top of the hair
   let cols=[];const [ca,cb]=span.find(s=>s&&s[0]>=0)||[0,0];
   for(let x=ca;x<=cb;x++){let ht=H,bt=H;for(let y=0;y<H;y++){if(ht===H&&d[at(p,x,y)+3])ht=y;if(bt===H&&d[at('body',x,y)+3])bt=y}cols.push(Math.min(ht,bt)-bt)}
   cols.sort((a,b)=>a-b);crownLift=Math.min(4,Math.max(0,-cols[cols.length>>1]||0))}}
 if(L.face!=='none'){const p='face_'+L.face,hr=A.hair[base][p];layer(p,hairNative?(r,g,b)=>[r,g,b]:(r,g,b)=>shift(r,g,b,hr,artTone(hairHex,hr)))}
 layer('eyes',(r,g,b)=>[r,g,b]); // clean eyes sit above hair and beards, below hats
 if(hat){for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=at(hat,x,y);if(!d[i+3])continue;const yy=y-crownLift;if(yy>=0)put(x,yy,[d[i],d[i+1],d[i+2]],d[i+3])}}
 const c=document.createElement('canvas');c.width=W;c.height=H;c.getContext('2d').putImageData(out,0,0);return c.toDataURL();
}
// portrait crops (x, y, size) for small icons
const HERO_PORTRAIT={heroic:[10,7,28],chibi:[4,9,40]};
function heroSvg(look,size,portrait){
 const L=normLook(look);if(portrait===undefined)portrait=size<=40;
 if(!heroArt.ready)return heroSvgGrid(L,size);
 const key=JSON.stringify(L);let url=heroArt.cache.get(key);if(!url){url=heroCanvas(L);heroArt.cache.set(key,url)}
 const W=HERO_ART.w,H=HERO_ART.h,[px,py,ps]=HERO_PORTRAIT[L.build]||HERO_PORTRAIT.heroic;
 const vb=portrait?`${px} ${py} ${ps} ${ps}`:`0 0 ${W} ${H}`,h=portrait?size:Math.round(size*H/W);
 return `<svg class="spr hero" width="${size}" height="${h}" viewBox="${vb}" aria-hidden="true"><image href="${url}" width="${W}" height="${H}"/></svg>`;
}
