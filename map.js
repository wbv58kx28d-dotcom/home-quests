// The world map: regions, places and roads. The painted map is art/world.webp (Pixel Lab, built by art-src/build.py).
// Map units: a 1000 x 640 board. Road lengths are in steps.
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
// kind: town (settlement, a safe rest), mark (landmark), camp (waypoint)
const PLACES=[
 {id:'hearth',n:'Hearthstead',r:'vale',k:'town',x:170,y:500,d:'Your home village: warm hearths, a busy square and a board of odd jobs.'},
 {id:'mill',n:'The Old Mill',r:'vale',k:'mark',x:290,y:570,d:'A creaking waterwheel that has turned for three hundred years.'},
 {id:'bramble',n:'Bramble Crossing',r:'vale',k:'camp',x:340,y:440,d:'Where the valley roads meet under a crooked signpost.'},
 {id:'moss',n:'Mossgate',r:'wood',k:'town',x:190,y:290,d:'A village of rope bridges and lantern-lit treehouses.'},
 {id:'moon',n:'Moonwell Ruins',r:'wood',k:'mark',x:100,y:190,d:'A silver pool in broken stone that glows on clear nights.'},
 {id:'brine',n:'Port Brine',r:'coast',k:'town',x:520,y:540,d:'A salty harbor town with the best fish stew in the land.'},
 {id:'tide',n:'Tidewatch Lighthouse',r:'coast',k:'mark',x:650,y:590,d:'A lighthouse on a sea stack, reachable only at low tide.'},
 {id:'cross',n:'Crossroads Keep',r:'plains',k:'town',x:510,y:350,d:'A walled market town where every road seems to lead.'},
 {id:'stones',n:'The Standing Stones',r:'plains',k:'mark',x:420,y:250,d:'A ring of tall stones humming in the wind.'},
 {id:'anvil',n:'Anvilhold',r:'crag',k:'town',x:730,y:220,d:'A mountain hall of forges, gears and very loud workshops.'},
 {id:'tooth',n:"Dragon's Tooth",r:'crag',k:'mark',x:860,y:130,d:'A lone black spire. Something large once nested here.'},
 {id:'cinder',n:'Cinder Keep',r:'ash',k:'town',x:840,y:400,d:'A fortress of dark glass on the edge of the cooling lava fields.'},
 {id:'rift',n:'The Ember Rift',r:'ash',k:'mark',x:900,y:530,d:'A glowing crack in the earth. The air tastes of iron.'},
 {id:'sky',n:'Sky Citadel',r:'peaks',k:'mark',x:520,y:80,d:'A castle above the clouds, the end of every great journey.'}
];
const ROADS=[['hearth','mill',4000],['hearth','bramble',5000],['mill','bramble',4000],['bramble','moss',7000],['moss','moon',6000],['bramble','brine',8000],['brine','tide',5000],
 ['bramble','cross',9000],['brine','cross',8000],['moss','stones',8000],['stones','cross',6000],['cross','anvil',10000],['anvil','tooth',8000],['cross','cinder',12000],['cinder','rift',9000],['anvil','sky',15000],['stones','sky',14000]];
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
