// The world map content: places, trails, props, monster spots and quest markers (map units, 1000 x 640).
// Written by the Map editor (owner tab) and read by the game and art-src/build.py. The object is plain JSON.
const WORLD={"v":1,
 "places":[
  {"id":"hearth","n":"Hearthstead","r":"vale","k":"town","x":170,"y":500,"d":"Your home village: warm hearths, a busy square and a board of odd jobs.","art":"hearth_2"},
  {"id":"mill","n":"The Old Mill","r":"vale","k":"mark","x":282,"y":530,"d":"A creaking waterwheel that has turned for three hundred years.","art":"mill_1"},
  {"id":"bramble","n":"Bramble Crossing","r":"vale","k":"camp","x":340,"y":440,"d":"Where the valley roads meet under a crooked signpost.","art":"bramble_2"},
  {"id":"moss","n":"Mossgate","r":"wood","k":"town","x":190,"y":290,"d":"A village of rope bridges and lantern-lit treehouses.","art":"moss_4"},
  {"id":"moon","n":"Moonwell Ruins","r":"wood","k":"mark","x":100,"y":190,"d":"A silver pool in broken stone that glows on clear nights.","art":"moon_1"},
  {"id":"brine","n":"Port Brine","r":"coast","k":"town","x":520,"y":540,"d":"A salty harbor town with the best fish stew in the land.","art":"brine_3"},
  {"id":"tide","n":"Tidewatch Lighthouse","r":"coast","k":"mark","x":650,"y":590,"d":"A lighthouse on a sea stack, reachable only at low tide.","art":"tide_1"},
  {"id":"cross","n":"Crossroads Keep","r":"plains","k":"town","x":510,"y":350,"d":"A walled market town where every road seems to lead.","art":"cross_12"},
  {"id":"stones","n":"The Standing Stones","r":"plains","k":"mark","x":420,"y":250,"d":"A ring of tall stones humming in the wind.","art":"stones_2"},
  {"id":"anvil","n":"Anvilhold","r":"crag","k":"town","x":730,"y":220,"d":"A mountain hall of forges, gears and very loud workshops.","art":"anvil_4"},
  {"id":"tooth","n":"Dragon's Tooth","r":"crag","k":"mark","x":860,"y":130,"d":"A lone black spire. Something large once nested here.","art":"tooth_1"},
  {"id":"cinder","n":"Cinder Keep","r":"ash","k":"town","x":840,"y":400,"d":"A fortress of dark glass on the edge of the cooling lava fields.","art":"cinder_2"},
  {"id":"rift","n":"The Ember Rift","r":"ash","k":"mark","x":900,"y":530,"d":"A glowing crack in the earth. The air tastes of iron.","art":"rift_1"},
  {"id":"sky","n":"Sky Citadel","r":"peaks","k":"mark","x":520,"y":80,"d":"A castle above the clouds, the end of every great journey.","art":"sky_1"}
 ],
 "roads":[
  ["hearth","mill",4],
  ["hearth","bramble",5],
  ["mill","bramble",4],
  ["bramble","moss",7],
  ["moss","moon",6],
  ["bramble","brine",8],
  ["brine","tide",5],
  ["bramble","cross",9],
  ["brine","cross",8],
  ["moss","stones",8],
  ["stones","cross",6],
  ["cross","anvil",10],
  ["anvil","tooth",8],
  ["cross","cinder",12],
  ["cinder","rift",9],
  ["anvil","sky",15],
  ["stones","sky",14]
 ],
 "props":[],
 "spots":[],
 "marks":[]
};
