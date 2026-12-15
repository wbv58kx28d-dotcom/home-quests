// Test lab: play-test the Map editor's draft. Only while test mode is on; the real world stays in WORLD_LIVE.
try{const t=localStorage.getItem('hq-worldtry');
 if(t&&localStorage.getItem('hq-lab')){window.WORLD_LIVE=JSON.parse(JSON.stringify(WORLD));Object.assign(WORLD,JSON.parse(t));window.WORLD_TRY=true}
 else if(t)localStorage.removeItem('hq-worldtry')}catch(e){}
