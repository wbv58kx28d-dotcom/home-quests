// Home Quests: family site. Game data and art live in data.js; Firebase settings in config.js.
// Each module declares its code when imported; init() runs its side effects. Order matters: it is the
// order the code ran in when it was one file (listeners registered earlier run first).
import { init as core } from './core.js';
import { init as board } from './board.js';
import { init as hero } from './hero.js';
import { init as family } from './family.js';
import { init as reading } from './reading.js';
import { init as creator } from './creator.js';
import { init as admin } from './admin.js';
import { init as travel } from './travel.js';
import { init as treasure } from './treasure.js';
import { init as nav } from './nav.js';
import { init as town } from './town.js';
import { init as combat } from './combat.js';
import { init as lab } from './lab.js';
import { init as craft } from './craft.js';
import { init as recipes } from './recipes.js';
import { init as days } from './days.js';
import { init as house } from './house.js';
import { init as gather } from './gather.js';
import { init as places } from './places.js';
import { init as gear } from './gear.js';
import { init as pets } from './pets.js';
import { init as kid } from './kid.js';

core();
board();
hero();
family();
reading();
creator();
admin();
travel();
treasure();
nav();
town();
combat();
lab();
craft();
recipes();
days();
house();
gather();
places();
gear();
pets();
kid();
