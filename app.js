// Home Quests: family site. Game data and art live in data.js; Firebase settings in config.js.
// Each module declares its code when imported; init() runs its side effects. Order matters: it is the
// order the code ran in when it was one file (listeners registered earlier run first).
import { init as core } from './core.js';
import { init as board } from './board.js';
import { init as creator } from './creator.js';
import { init as admin } from './admin.js';
import { init as travel } from './travel.js';
import { init as treasure } from './treasure.js';
import { init as nav } from './nav.js';
import { init as town } from './town.js';
import { init as combat } from './combat.js';
import { init as lab } from './lab.js';

core();
board();
creator();
admin();
travel();
treasure();
nav();
town();
combat();
lab();
