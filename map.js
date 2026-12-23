// The world map: regions, places and roads. The painted map is art/world.webp (Pixel Lab, built by art-src/build.py).
// Map units: a 1000 x 640 board. Road costs are in Action Points (AP).
const WORLD_NAME='The Hearthlands';
const REGIONS=[
 {id:'vale',n:'Emberhollow Vale',lv:1,max:4,c:'#5f8f4e',bonus:'hearth',shape:'M60,430 C120,380 260,370 380,400 C420,470 400,560 330,610 C230,630 110,620 60,570 Z'},
 {id:'wood',n:'Whisperwood',lv:4,max:8,c:'#2f6b4a',bonus:'lore',shape:'M40,150 C90,100 230,110 300,170 C330,250 310,340 270,380 C180,370 100,390 50,400 C30,320 30,220 40,150 Z'},
 {id:'coast',n:'Saltreach Coast',lv:6,max:10,c:'#c9b27a',bonus:'cook',shape:'M420,470 C500,440 620,450 700,500 C720,560 690,620 600,630 C520,630 440,620 410,580 C400,540 400,500 420,470 Z'},
 {id:'plains',n:'Goldmeadow',lv:8,max:12,c:'#b8a24c',bonus:'fellow',shape:'M330,200 C420,180 560,200 620,260 C650,330 640,410 600,440 C520,450 430,450 400,420 C350,380 320,300 330,200 Z'},
 {id:'crag',n:'Ironcrag Highlands',lv:12,max:18,c:'#7d7a86',bonus:'tink',shape:'M640,170 C700,110 820,70 920,90 C960,150 950,240 900,290 C820,310 720,300 660,280 C630,240 625,200 640,170 Z'},
 {id:'ash',n:'Ashen Wastes',lv:18,max:25,c:'#8a4b3a',bonus:'iron',shape:'M680,320 C760,300 880,310 950,340 C975,420 965,530 920,590 C840,600 760,580 720,540 C700,460 680,400 680,320 Z'},
 {id:'peaks',n:'Starfall Peaks',lv:25,max:99,c:'#6b6fa8',bonus:'bard',shape:'M380,40 C450,15 600,15 660,50 C670,110 640,150 600,170 C520,180 440,175 380,150 C360,110 360,70 380,40 Z'}
];
// places (kind: town = settlement, a safe rest; mark = landmark; camp = waypoint) and roads [a, b, length] live in world.js (Map editor)
const PLACES=WORLD.places;
// A trip costs half its trail's length in AP, to the nearest tenth. world.js keeps the full length, so a Map editor
// publish or an old draft can't bring the old costs back. The game reads ROADS; only the editor reads WORLD.roads.
const TRAVEL_COST=0.5;
const tripAP=len=>Math.max(0.1,Math.round((+len||0)*TRAVEL_COST*10)/10);
const ROADS=WORLD.roads.map(([a,b,len])=>[a,b,tripAP(len)]);
const PLACE=Object.fromEntries(PLACES.map(p=>[p.id,p]));
const REGION=Object.fromEntries(REGIONS.map(r=>[r.id,r]));
const roadsFrom=id=>ROADS.filter(r=>r[0]===id||r[1]===id).map(r=>({to:r[0]===id?r[1]:r[0],len:r[2]}));
const roadLen=(a,b)=>(ROADS.find(r=>(r[0]===a&&r[1]===b)||(r[0]===b&&r[1]===a))||[0,0,0])[2];
const DISCOVER_XP={town:60,mark:120,camp:30};
// map icons (8x8): K = place colour, C = light
Object.assign(ART,{
 town:["...KK...","..KKKK..",".KKKKKK.","KKKKKKKK",".CCCCCC.",".CKKCKC.",".CKKCCC.",".CCCCCC."],
 mark:["...KK...","...KK...","..KCCK..","..KKKK..","..KCCK..","..KKKK..",".KKKKKK.","KKKKKKKK"],
 camp:["...K....","...KK...","..KKCK..","..KCCK..",".KKCCKK.",".KCCCCK.","KKKKKKKK","........"],
 boot:["..KK....","..KK....","..KK....","..KKKK..","..KKKKKK","..KKKKKK","........","........"]
});
