// Pixel-tile world renderer for the map (canvas). Everything here is generated art:
// to use Pixel Lab tiles later, replace drawTile / drawTree / drawMountain / LANDMARK grids.
const MAP_W=1000,MAP_H=640,T=5,GW=MAP_W/T,GH=MAP_H/T;
const MAPSTYLES={
 pixel:{n:'Classic pixel',deep:'#1d4f74',sea:'#2b6c96',shallow:'#3f8fb5',foam:'#bfe3ef',sand:'#e6cf8f',sand2:'#d8bd78',
  vale:['#6fae4f','#5f9c43','#86c05c'],wood:['#2f7a45','#286b3c','#3b8a50'],coast:['#8cbf5a','#7aad4d','#a5cf6c'],plains:['#c4b45a','#b3a24c','#d6c66a'],
  crag:['#8b8a86','#7a7975','#9e9d98'],ash:['#5a4a45','#4d3f3b','#6b5751'],peaks:['#a9b3c9','#97a2ba','#c3ccde'],
  tree:'#245e35',tree2:'#3d8f4f',trunk:'#5a3a22',mtn:'#6f6c68',mtnS:'#55534f',snow:'#f4f7fb',lava:'#ff7a2a',road:'#c8a46a',road2:'#a5844f',river:'#3f8fb5',
  ink:'#1b1a22',wall:'#e9dcc0',roof:'#b8452f',roof2:'#4f6fa8',stone:'#9a968e',glow:'#ffd36b',timber:'#7a5230',fog:'rgba(14,16,26,.38)'},
 atlas:{n:'Parchment atlas',deep:'#9fb8c0',sea:'#b4c9cc',shallow:'#c9d8d2',foam:'#e9e3cf',sand:'#e6d3a8',sand2:'#dcc79a',
  vale:['#d9c79c','#cfbd91','#e2d2aa'],wood:['#c2b58c','#b8ab83','#cbbf97'],coast:['#dccba0','#d2c196','#e5d6ae'],plains:['#e0cc96','#d6c28b','#e9d7a3'],
  crag:['#c9bba0','#bfb196','#d3c5ab'],ash:['#bfa995','#b49f8b','#c9b49f'],peaks:['#d3cdc0','#c9c3b6','#ddd8cc'],
  tree:'#5d6b3f',tree2:'#7d8a56',trunk:'#5a4630',mtn:'#7a6a55',mtnS:'#5e5040',snow:'#f3eee2',lava:'#b5523a',road:'#8a6a45',road2:'#6e5236',river:'#8fb0b8',
  ink:'#3a2e22',wall:'#efe4cc',roof:'#9a4a32',roof2:'#5b6d86',stone:'#8f8778',glow:'#c9923f',timber:'#7a5a3a',fog:'rgba(80,64,44,.28)'},
 night:{n:'Night realm',deep:'#0b1230',sea:'#111c44',shallow:'#1a2a5c',foam:'#6f7fd6',sand:'#5a5470',sand2:'#4c4762',
  vale:['#24423a','#1e3830','#2c4d43'],wood:['#163327','#122b21','#1c3d2f'],coast:['#2a4440','#233a37','#31504b'],plains:['#4a4230','#40392a','#554c38'],
  crag:['#3d3d4f','#343445','#474759'],ash:['#3a2226','#311d20','#46292e'],peaks:['#4b4f7a','#41456c','#585d8c'],
  tree:'#0f2a20',tree2:'#1f4a36',trunk:'#2a1f1a',mtn:'#2e2e40',mtnS:'#232333',snow:'#c9cff5',lava:'#ff5a8a',road:'#8a6fb0',road2:'#6b5590',river:'#2a3f8a',
  ink:'#07060c',wall:'#3a3650',roof:'#7a3a6a',roof2:'#3a4a8a',stone:'#4a4860',glow:'#ffd36b',timber:'#3a2a30',fog:'rgba(4,4,12,.45)'}
};
// seeded noise
const hash=(x,y)=>{let h=Math.imul(x|0,374761393)+Math.imul(y|0,668265263)|0;h=Math.imul(h^h>>>13,1274126177);return ((h^h>>>16)>>>0)/4294967296};
const smooth=t=>t*t*(3-2*t);
function vnoise(x,y){const xi=Math.floor(x),yi=Math.floor(y),xf=smooth(x-xi),yf=smooth(y-yi);
 const a=hash(xi,yi),b=hash(xi+1,yi),c=hash(xi,yi+1),d=hash(xi+1,yi+1);return a+(b-a)*xf+(c-a)*yf+(a-b-c+d)*xf*yf}
const fbm=(x,y)=>.55*vnoise(x/14,y/14)+.3*vnoise(x/6,y/6)+.15*vnoise(x/2.5,y/2.5);
// rivers: hand-placed courses in map units
const RIVERS=[[[560,130],[540,200],[500,260],[470,330],[455,420],[470,470]],[[820,180],[790,250],[760,320],[740,420],[720,520],[700,600]],[[150,230],[160,300],[200,380],[230,470],[240,560],[230,630]]];
// landmark pixel art, 14x12, by place id. Letters map to style colours; '.' is empty.
const LM={
 hearth:["......RR......",".....RRRR.....","..RR.RWWR.RR..",".RRRRWDWRRRRR.","RRRRR.WW.RRRRR",".WWW..TT..WWW.",".WDW.TTTT.WDW.",".WWW.TWWT.WWW.","..TT.TWDT.TT..","TTTTTTTTTTTTTT","..............",".............."],
 mill:[".....R........","....RRR..T....","...RWWWR.T.T..","...WWDWW.TTT..","...WWWWWTTT.T.","...WWDWW.TTT..","...WWWWW.T.T..","BBBBBBBBB.T...","BBBBBBBBBBBBBB",".BBBBBBBBBBBB.","..............",".............."],
 bramble:["......T.......","......TWWW....","......T.......","..R...T...R...",".RRR..T..RRR..","RRRRR.T.RRRRR.","RWDWR.T.RWDWR.","RWWWR.T.RWWWR.","......T.......","....TTTTT.....","..............",".............."],
 moss:["...LLLL.LLLL..","..LLLLLLLLLLL.","..LLGLLLLGLLL.","...LLTL.LTLL..","....TTT.TTT...","..WWWT...TWW..","..WGWTTTTTWGW.","..WWWT...TWWW.",".....T...T....","....TT...TT...","..............",".............."],
 moon:["..S...S...S...","..S...S...S...","..SS..S..SS...","..S...S...S...",".SSSS.S.SSSS..",".S..BBBBB..S..","...BBGGGBB....","...BBGGGBB....","....BBBBB.....","..S.......S...","..............",".............."],
 brine:["...R....W.....","..RRR...WW....",".RWWWR..WWW...",".WDWGW..T.....","RRWWWRR.T.....","WWWDWWW.T.....","BBBBBBBBTTTTTB","BBBTTTTTTTTBBB","BBBBTTTTTTBBBB","BBBBBBBBBBBBBB","..............",".............."],
 tide:[".....GGG......","....SRRRS.....",".....WWW......",".....RRR......",".....WWW......",".....RRR......","....WWWWW.....","...SSSSSSS....","..SSSSSSSSS...","BBBBBBBBBBBBBB","BBBBBBBBBBBBBB",".............."],
 cross:["R.....R.....R.","SS...SSS...SS.","SS...SGS...SS.","SSSSSSSSSSSSSS","SGSSSSSSSSSGS.","SSSS.SSSS.SSSS","SSSS.SDDS.SSSS","SSSSSSDDSSSSSS","SSSSSSDDSSSSSS","TTTTTTTTTTTTTT","..............",".............."],
 stones:["..............","..S....S...S..","..SS..SSS..SS.","..SS..SSS..SS.","..SS..SSS..SS.","..SS..SSS..SS.","SS..........SS","SS..........SS","LLLLLLLLLLLLLL",".LLLLLLLLLLLL.","..............",".............."],
 anvil:["....SSSSSS....","...SSSSSSSS...","..SSSSFFSSSS..",".SSSSFFFFSSSS.","SSSSSSDDSSSSSS","SGSSSSDDSSSSGS","SSSSSSDDSSSSSS","SSSSSSDDSSSSSS","TTTTTTTTTTTTTT","..............","..............",".............."],
 tooth:["......K.......",".....KK.......",".....KKK......","....KKKK......","....KKKKK.....","...KKKKKK.....","...KKKKKKK....","..KKKKKKKKK...","..KKKKKKKKKK..","SSSSSSSSSSSSSS","..............",".............."],
 cinder:["K..K..K..K..K.","KKKKKKKKKKKKKK","KFKKKKKKKKKFK.","KKKKKKKKKKKKKK",".KKKKFFKKKKK..",".KKKKDDKKKKK..",".KKKKDDKKKKK..","FFFKKDDKKFFFF.","FFFFFFFFFFFFFF","..............","..............",".............."],
 rift:["..............","......F.......",".....FFF......","....FFGFF.....","...FFGGGF.....","..KKFFGFFKK...",".KKKKFFFKKKK..","KKKKKKFKKKKKK.","KKKKKKKKKKKKKK","..............","..............",".............."],
 sky:["...R.....R....","..SSS...SSS...","..SGS.R.SGS...","..SSSSSSSSS...","..SSSSGSSSS...","..SSSSDSSSS...","..SSSSDSSSS...","wwwwwwwwwwwww.",".wwwwwwwwwww..","..wwwwwwwww...","..............",".............."]
};
function lmColor(ch,P){return {R:P.roof,W:P.wall,D:P.ink,S:P.stone,G:P.glow,T:P.timber,L:P.tree2,B:P.shallow,F:P.lava,K:P.ink,w:P.snow}[ch]}
// world generation (cached per style)
let _worldCache={};
function buildWorld(){
 if(_worldCache.grid)return _worldCache;
 const c=document.createElement('canvas');c.width=4;c.height=4;const x=c.getContext('2d');
 const paths=REGIONS.map(r=>new Path2D(r.shape));
 const reg=new Int8Array(GW*GH).fill(-1);
 for(let j=0;j<GH;j++)for(let i=0;i<GW;i++){const px=i*T+T/2,py=j*T+T/2;for(let k=0;k<paths.length;k++)if(x.isPointInPath(paths[k],px,py)){reg[j*GW+i]=k;break}}
 // grow land into the gaps so regions join into one continent with a ragged coast
 for(let pass=0;pass<7;pass++){const nxt=reg.slice();
  for(let j=1;j<GH-1;j++)for(let i=1;i<GW-1;i++){const id=j*GW+i;if(reg[id]>=0)continue;
   if(i<3||j<3||i>GW-4||j>GH-4)continue;
   const nb=[reg[id-1],reg[id+1],reg[id-GW],reg[id+GW]].filter(v=>v>=0);if(!nb.length)continue;
   if(fbm(i,j)>.34+pass*.035)nxt[id]=nb[Math.floor(hash(i,j*7)*nb.length)]}
  reg.set(nxt)}
 // distance to land for shallow water
 const dist=new Uint8Array(GW*GH).fill(9);
 for(let j=0;j<GH;j++)for(let i=0;i<GW;i++)if(reg[j*GW+i]>=0)dist[j*GW+i]=0;
 for(let d=1;d<6;d++)for(let j=1;j<GH-1;j++)for(let i=1;i<GW-1;i++){const id=j*GW+i;if(dist[id]<9)continue;if([dist[id-1],dist[id+1],dist[id-GW],dist[id+GW]].some(v=>v===d-1))dist[id]=d}
 // rivers as tiles
 const river=new Uint8Array(GW*GH);
 RIVERS.forEach(pts=>{for(let s=0;s<pts.length-1;s++){const [ax,ay]=pts[s],[bx,by]=pts[s+1];const n=Math.ceil(Math.hypot(bx-ax,by-ay)/2);
  for(let t=0;t<=n;t++){const wob=(vnoise((ax+t)/9,ay/9)-.5)*10;const px=ax+(bx-ax)*t/n+wob,py=ay+(by-ay)*t/n;const i=Math.floor(px/T),j=Math.floor(py/T);if(i>=0&&j>=0&&i<GW&&j<GH&&reg[j*GW+i]>=0)river[j*GW+i]=1}}});
 _worldCache={reg,dist,river,grid:true};return _worldCache;
}
function roadPoints(a,b){if(typeof ROADPATHS!=='undefined'){const p=ROADPATHS[a+'|'+b]||(ROADPATHS[b+'|'+a]||null);if(p)return ROADPATHS[a+'|'+b]?p:p.slice().reverse()}
 return roadPointsCurve(a,b)}
function roadPointsCurve(a,b){const A=PLACE[a],B=PLACE[b];const mx=(A.x+B.x)/2,my=(A.y+B.y)/2,dx=B.x-A.x,dy=B.y-A.y,L=Math.hypot(dx,dy)||1;
 const off=(hash(A.x+B.x,A.y*B.y%9973)-.5)*L*.35;const cx=mx-dy/L*off,cy=my+dx/L*off;const pts=[];const n=Math.ceil(L/3);
 for(let t=0;t<=n;t++){const u=t/n;pts.push([(1-u)*(1-u)*A.x+2*(1-u)*u*cx+u*u*B.x,(1-u)*(1-u)*A.y+2*(1-u)*u*cy+u*u*B.y])}return pts}
function drawWorld(canvas,style){
 const P=MAPSTYLES[style]||MAPSTYLES.pixel;const W=buildWorld();
 canvas.width=MAP_W;canvas.height=MAP_H;const g=canvas.getContext('2d');g.imageSmoothingEnabled=false;
 const px=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),w,h)};
 // ground
 for(let j=0;j<GH;j++)for(let i=0;i<GW;i++){const id=j*GW+i,r=W.reg[id],n=fbm(i*1.7,j*1.7);let col;
  if(r<0){const d=W.dist[id];col=d<=1?P.shallow:d<=3?(n>.55?P.shallow:P.sea):(n>.62?P.sea:P.deep)}
  else{const land=[W.reg[id-1],W.reg[id+1],W.reg[id-GW],W.reg[id+GW]];const coast=land.some(v=>v<0);const b=REGIONS[r].id;const pal=P[b];
   col=coast&&b!=='crag'&&b!=='ash'&&b!=='peaks'?(n>.5?P.sand:P.sand2):pal[n<.4?1:n>.62?2:0];
   if(W.river[id])col=P.river}
  px(i*T,j*T,T,T,col);
  if(r<0&&W.dist[id]===1&&hash(i,j)<.25)px(i*T+1,j*T+2,3,1,P.foam);
  if(r<0&&W.dist[id]>3&&hash(i*3,j)<.02){px(i*T,j*T+2,2,1,P.foam);px(i*T+2,j*T+1,2,1,P.foam)}}
 // decorations, drawn top to bottom so nearer things overlap farther ones
 const nearPlace=(x,y,r)=>PLACES.some(p=>Math.hypot(p.x-x,p.y-y)<r);
 const roadTiles=new Set();ROADS.forEach(([a,b])=>roadPoints(a,b).forEach(([x,y])=>roadTiles.add(Math.floor(y/T)*GW+Math.floor(x/T))));
 for(let j=0;j<GH;j++)for(let i=0;i<GW;i++){const id=j*GW+i,r=W.reg[id];if(r<0||W.river[id]||roadTiles.has(id))continue;
  const x=i*T,y=j*T,h=hash(i*13,j*7),b=REGIONS[r].id;if(nearPlace(x,y,26))continue;
  const coast=[W.reg[id-1],W.reg[id+1],W.reg[id-GW],W.reg[id+GW]].some(v=>v<0);if(coast)continue;
  if((b==='wood'&&h<.5)||(b==='vale'&&h<.07)||(b==='coast'&&h<.04)||(b==='plains'&&h<.03))drawTree(g,P,x,y,b==='wood'&&h<.2);
  else if((b==='crag'&&h<.3)||(b==='peaks'&&h<.22)||(b==='ash'&&h<.05))drawMountain(g,P,x,y,b==='peaks'||(b==='crag'&&h<.05),b==='ash');
  else if(b==='plains'&&h<.25){px(x,y+1,4,1,P.plains[2]);px(x+1,y+3,4,1,P.plains[1])}
  else if(b==='vale'&&h<.14){px(x,y,5,5,P.plains[0]);px(x,y+2,5,1,P.plains[1])}
  else if(b==='ash'&&h<.1){px(x+1,y+2,3,1,P.lava);px(x+3,y+1,1,1,P.lava)}}
 // roads
 ROADS.forEach(([a,b])=>{const pts=roadPoints(a,b);pts.forEach(([x,y])=>px(x-2,y-2,5,4,P.road2));pts.forEach(([x,y])=>px(x-1,y-1,3,2,P.road))});
 // landmarks
 PLACES.forEach(p=>{const grid=LM[p.id];if(!grid)return;const s=3,w=grid[0].length*s,h=grid.length*s;const ox=p.x-w/2,oy=p.y-h+10;
  g.fillStyle='rgba(0,0,0,.25)';g.beginPath();g.ellipse(p.x,p.y+8,w/2,6,0,0,7);g.fill();
  grid.forEach((row,yy)=>[...row].forEach((ch,xx)=>{if(ch!=='.')px(ox+xx*s,oy+yy*s,s,s,lmColor(ch,P))}))});
}
function drawTree(g,P,x,y,big){const f=(a,b,w,h,c)=>{g.fillStyle=c;g.fillRect(x+a,y+b,w,h)};
 if(big){f(1,-6,5,3,P.tree2);f(0,-4,7,4,P.tree);f(1,-5,2,1,P.tree2);f(3,0,1,2,P.trunk)}else{f(1,-3,3,2,P.tree2);f(0,-2,5,3,P.tree);f(2,1,1,2,P.trunk)}}
function drawMountain(g,P,x,y,snow,dark){const f=(a,b,w,h,c)=>{g.fillStyle=c;g.fillRect(x+a,y+b,w,h)};
 const m=dark?P.ash[1]:P.mtn,s=dark?P.ink:P.mtnS;
 for(let k=0;k<6;k++){f(-k,-6+k,k+1,1,m);f(1,-6+k,k,1,s)}
 if(snow){f(0,-6,1,1,P.snow);f(-1,-5,2,1,P.snow);f(1,-5,1,1,P.snow)}
 if(dark){f(0,-6,1,1,P.lava)}}
