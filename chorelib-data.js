// Home Quests: the chore library (docs/plans/29-chore-library.md, switch `chorelib`).
// Common real-life chores and habits, in categories, to put on a board in one tap. Nothing here is on any board
// until a grown-up adds it: an added chore is an ordinary quest document with `lib` naming the entry it came from.
//
// An entry: [id, name, skill, type, minutes, how hard, options]
//   type   'daily' (once a day, on the dailies list) or 'repeat' (as often as it comes up)
//   how hard  'e' easy, 'm' medium, 'h' hard, relative to the skill of the hero it's for (questkit-rules diffPresets)
//   options  days: weekdays it shows on (0 Sunday to 6 Saturday; leave out for every day)
//            st: the stats it builds when not its skill's own, 'STR' or 'STR,FLX' (builds-rules.js, switch `builds`)
//            kid: 1 when a 6 to 9 year old can do it alone
export const CATS = [
  { id: 'health', n: 'Health and self-care', e: '🦷' },
  { id: 'moves', n: 'Gentle strength and calm', e: '🧘' }, // only with the switch `builds` on
  { id: 'trash', n: 'Trash and recycling', e: '🗑️' },
  { id: 'kitchen', n: 'Kitchen and dishes', e: '🍽️' },
  { id: 'laundry', n: 'Laundry', e: '🧺' },
  { id: 'bath', n: 'Bathroom', e: '🛁' },
  { id: 'bedroom', n: 'Bedroom', e: '🛏️' },
  { id: 'tidy', n: 'Tidying and floors', e: '🧹' },
  { id: 'pets', n: 'Pets', e: '🐾' },
  { id: 'yard', n: 'Yard, garden and outside', e: '🌱' },
  { id: 'cook', n: 'Cooking and meals', e: '🍳' },
  { id: 'school', n: 'School and learning', e: '🎒' },
  { id: 'errands', n: 'Errands and home admin', e: '🧾' },
  { id: 'car', n: 'Car', e: '🚗' },
  { id: 'upkeep', n: 'Home upkeep (monthly and seasonal)', e: '🔧' },
  { id: 'family', n: 'Family and kindness', e: '🤝' },
];

const L = (cat, rows) => rows.map(([id, n, prof, type, min, d, o]) => ({ id, cat, n, prof, type, min, d, ...o }));
const K = { kid: 1 };
const STR = { st: 'STR' };
const YOGA = { st: 'STR,FLX' };
const HEAVY = { st: 'STR,END' }; // lifting, pushing and hauling around the house
const WED = { days: [3] };
const THU = { days: [4] };

export const LIB = [
  ...L('health', [
    ['floss', 'Floss your teeth', 'hearth', 'daily', 5, 'e'],
    ['water', 'Drink a full water bottle (24 to 36 oz)', 'hearth', 'repeat', 5, 'e', K],
    ['teeth-am', 'Brush teeth in the morning', 'hearth', 'daily', 5, 'e', K],
    ['teeth-pm', 'Brush teeth at bedtime', 'hearth', 'daily', 5, 'e', K],
    ['vitamins', 'Take vitamins or medicine', 'hearth', 'daily', 5, 'e'],
    ['skin', 'Skincare routine', 'hearth', 'daily', 5, 'e'],
    ['shower', 'Shower or bath', 'hearth', 'daily', 15, 'e', K],
    ['stretch', 'Stretch for 10 minutes', 'hearth', 'repeat', 10, 'e', { ...K, st: 'FLX' }],
    ['walk', 'Go for a 20 minute walk', 'hearth', 'repeat', 20, 'e', K],
    ['veg', 'Eat a fruit or vegetable with a meal', 'hearth', 'repeat', 5, 'e', K],
    ['bedtime', 'In bed on time', 'hearth', 'daily', 5, 'm', K],
    ['screens', 'Screens off an hour before bed', 'hearth', 'daily', 5, 'm'],
    ['hands', 'Wash hands before eating', 'hearth', 'repeat', 5, 'e', K],
  ]),
  // ways to build Strength without strength training (plan 72)
  ...L('moves', [
    ['yoga', 'Yoga for 10 minutes', 'hearth', 'repeat', 10, 'e', { ...K, ...YOGA }],
    ['yoga20', 'Yoga for 20 minutes', 'hearth', 'repeat', 20, 'm', YOGA],
    ['chair-yoga', 'Chair yoga for 10 minutes', 'hearth', 'repeat', 10, 'e', YOGA],
    ['taichi', 'Tai chi for 15 minutes', 'hearth', 'repeat', 15, 'e', YOGA],
    ['meditate', 'Meditate for 10 minutes', 'hearth', 'repeat', 10, 'e', STR],
    ['belly', 'Slow belly breathing for 5 minutes', 'hearth', 'repeat', 5, 'e', { ...K, ...STR }],
    ['still', 'Lie still and listen for 5 minutes', 'hearth', 'repeat', 5, 'e', { ...K, ...STR }],
    ['balance', 'Balance on one foot, 5 times each side', 'hearth', 'repeat', 5, 'e', { ...K, ...STR }],
    ['animals', 'Animal walks: bear, crab and frog', 'hearth', 'repeat', 10, 'e', { ...K, ...STR }],
    ['wall', '10 wall push-ups and 10 chair stands', 'hearth', 'repeat', 5, 'e', { ...K, ...STR }],
    ['dance', 'Dance to 4 songs', 'hearth', 'repeat', 15, 'e', { ...K, ...YOGA }],
    ['climb', 'Climb and swing at the playground', 'hearth', 'repeat', 20, 'e', STR],
    ['swim', 'Swim or play in the pool', 'hearth', 'repeat', 30, 'e', HEAVY],
  ]),
  ...L('trash', [
    ['curb', 'Put garbage and recycling out for pickup', 'hearth', 'daily', 10, 'e', WED],
    ['bins-in', 'Bring the bins back in', 'hearth', 'daily', 5, 'e', { ...THU, kid: 1 }],
    ['trash-full', 'Take out the garbage when full', 'hearth', 'repeat', 5, 'e', K],
    ['recycle-full', 'Take out the recycling when full', 'hearth', 'repeat', 5, 'e', K],
    ['baskets', 'Empty the small wastebaskets', 'hearth', 'repeat', 10, 'e', K],
    ['boxes', 'Break down boxes for recycling', 'hearth', 'repeat', 10, 'e', K],
    ['compost', 'Take out the compost', 'hearth', 'repeat', 5, 'e', K],
    ['can-wash', 'Wash out the garbage can', 'hearth', 'repeat', 20, 'm'],
    ['new-bag', 'Put a new bag in the trash can', 'hearth', 'repeat', 5, 'e', K],
  ]),
  ...L('kitchen', [
    ['dw-unload', 'Unload the dishwasher', 'hearth', 'repeat', 10, 'e', K],
    ['dw-load', 'Load the dishwasher and run it', 'hearth', 'repeat', 10, 'e'],
    ['hand-wash', 'Hand-wash the dishes', 'hearth', 'repeat', 20, 'm'],
    ['counters', 'Wipe the counters and table', 'hearth', 'repeat', 10, 'e', K],
    ['clear', 'Clear the table after a meal', 'hearth', 'repeat', 5, 'e', K],
    ['set', 'Set the table', 'hearth', 'repeat', 5, 'e', K],
    ['k-sweep', 'Sweep the kitchen floor', 'hearth', 'repeat', 10, 'e', K],
    ['k-mop', 'Mop the kitchen floor', 'hearth', 'repeat', 20, 'm'],
    ['fridge', 'Clean out the fridge', 'hearth', 'repeat', 20, 'm'],
    ['micro', 'Clean the microwave', 'hearth', 'repeat', 10, 'e'],
    ['stove', 'Wipe down the stove top', 'hearth', 'repeat', 10, 'm'],
    ['sink', 'Scrub the kitchen sink', 'hearth', 'repeat', 10, 'e'],
    ['lunchbox', 'Empty and rinse your lunchbox', 'hearth', 'repeat', 5, 'e', K],
  ]),
  ...L('laundry', [
    ['l-start', 'Start a load of laundry', 'hearth', 'repeat', 5, 'e'],
    ['l-dry', 'Move laundry to the dryer', 'hearth', 'repeat', 5, 'e'],
    ['l-fold', 'Fold a load of laundry', 'hearth', 'repeat', 15, 'e', K],
    ['l-away', 'Put clean laundry away', 'hearth', 'repeat', 10, 'e', K],
    ['hamper', 'Dirty clothes in the hamper', 'hearth', 'daily', 5, 'e', K],
    ['socks', 'Match the socks', 'hearth', 'repeat', 10, 'e', K],
    ['sheets', 'Change the bed sheets', 'hearth', 'repeat', 20, 'm'],
    ['towels', 'Wash the towels', 'hearth', 'repeat', 10, 'e'],
  ]),
  ...L('bath', [
    ['b-sink', 'Wipe the bathroom sink and mirror', 'hearth', 'repeat', 10, 'e', K],
    ['toilet', 'Scrub the toilet', 'hearth', 'repeat', 10, 'm'],
    ['tub', 'Clean the shower or tub', 'hearth', 'repeat', 20, 'h'],
    ['b-floor', 'Sweep and mop the bathroom floor', 'hearth', 'repeat', 15, 'm'],
    ['b-towels', 'Hang up or swap the towels', 'hearth', 'repeat', 5, 'e', K],
    ['tp', 'Restock toilet paper and soap', 'hearth', 'repeat', 5, 'e', K],
  ]),
  ...L('bedroom', [
    ['bed', 'Make your bed', 'hearth', 'daily', 5, 'e', K],
    ['clothes', 'Lay out tomorrow’s clothes', 'hearth', 'daily', 5, 'e', K],
    ['room', 'Tidy your room', 'hearth', 'repeat', 15, 'm', K],
    ['under-bed', 'Clean under the bed', 'hearth', 'repeat', 15, 'm', K],
    ['closet', 'Sort the closet or a drawer', 'hearth', 'repeat', 20, 'm'],
    ['outgrown', 'Bag up outgrown clothes and toys to donate', 'hearth', 'repeat', 20, 'm', K],
  ]),
  ...L('tidy', [
    ['ten', '10 minute tidy-up', 'hearth', 'repeat', 10, 'e', K],
    ['toys', 'Pick up the toys', 'hearth', 'repeat', 10, 'e', K],
    ['shoes', 'Shoes and coats put away', 'hearth', 'daily', 5, 'e', K],
    ['vacuum', 'Vacuum the living room', 'hearth', 'repeat', 20, 'm'],
    ['stairs', 'Vacuum the stairs', 'hearth', 'repeat', 15, 'm'],
    ['dust', 'Dust the shelves and tables', 'hearth', 'repeat', 15, 'e', K],
    ['handles', 'Wipe door handles and light switches', 'hearth', 'repeat', 10, 'e', K],
    ['glass', 'Clean the windows or glass doors', 'hearth', 'repeat', 15, 'm'],
    ['couch', 'Straighten the couch and fold blankets', 'hearth', 'repeat', 5, 'e', K],
    ['entry', 'Sweep the entryway', 'hearth', 'repeat', 10, 'e', K],
    ['clutter', 'Clear one cluttered spot', 'hearth', 'repeat', 20, 'm'],
  ]),
  ...L('pets', [
    ['feed', 'Feed the pet', 'hearth', 'daily', 5, 'e', K],
    ['pet-water', 'Fresh water for the pet', 'hearth', 'daily', 5, 'e', K],
    ['dog-walk', 'Walk the dog', 'hearth', 'repeat', 20, 'e', K],
    ['litter', 'Scoop the litter box', 'hearth', 'repeat', 5, 'm'],
    ['poop', 'Pick up the yard after the dog', 'hearth', 'repeat', 10, 'm'],
    ['brush-pet', 'Brush the pet', 'hearth', 'repeat', 10, 'e', K],
    ['tank', 'Clean the fish tank or cage', 'hearth', 'repeat', 30, 'h'],
    ['pet-play', 'Play with the pet for 10 minutes', 'fellow', 'repeat', 10, 'e', K],
  ]),
  ...L('yard', [
    ['plants', 'Water the plants', 'hearth', 'repeat', 5, 'e', K],
    ['mow', 'Mow the lawn', 'hearth', 'repeat', 45, 'h', HEAVY],
    ['weed', 'Weed one garden bed', 'hearth', 'repeat', 20, 'm', { ...K, ...HEAVY }],
    ['rake', 'Rake leaves', 'hearth', 'repeat', 30, 'm', { ...K, ...HEAVY }],
    ['shovel', 'Shovel the walk and driveway', 'hearth', 'repeat', 30, 'h', HEAVY],
    ['porch', 'Sweep the porch or deck', 'hearth', 'repeat', 10, 'e', K],
    ['mail', 'Bring in the mail and packages', 'hearth', 'repeat', 5, 'e', K],
    ['garden', 'Water the garden', 'hearth', 'repeat', 15, 'e', K],
    ['toys-out', 'Put the outside toys and bikes away', 'hearth', 'repeat', 10, 'e', K],
  ]),
  ...L('cook', [
    ['help-dinner', 'Help make dinner', 'cook', 'repeat', 20, 'm', K],
    ['breakfast', 'Make breakfast', 'cook', 'repeat', 15, 'e'],
    ['lunches', 'Pack the lunches', 'cook', 'repeat', 15, 'e'],
    ['snacks', 'Prep snacks for the week', 'cook', 'repeat', 20, 'm'],
    ['bake', 'Bake something together', 'cook', 'repeat', 45, 'm', K],
    ['leftovers', 'Put the leftovers away', 'hearth', 'repeat', 5, 'e', K],
  ]),
  ...L('school', [
    ['backpack', 'Pack your backpack for tomorrow', 'hearth', 'daily', 5, 'e', K],
    ['homework', 'Do your homework', 'lore', 'repeat', 20, 'm', K],
    ['read15', 'Read for 15 minutes', 'lore', 'repeat', 15, 'e', K],
    ['folder', 'Empty your school folder and give papers to a grown-up', 'hearth', 'daily', 5, 'e', K],
    ['practise', 'Practise your instrument', 'bard', 'repeat', 15, 'm', K],
    ['spell', 'Practise spelling words', 'lore', 'repeat', 10, 'm', K],
    ['library', 'Return the library books', 'lore', 'repeat', 15, 'e', K],
  ]),
  ...L('errands', [
    ['groceries', 'Do the grocery shopping', 'cook', 'repeat', 45, 'm'],
    ['carry', 'Carry the groceries in', 'hearth', 'repeat', 5, 'e', { ...K, ...HEAVY }],
    ['menu', 'Plan the week’s meals', 'cook', 'repeat', 20, 'm'],
    ['bills', 'Pay the bills', 'hearth', 'repeat', 20, 'm'],
    ['sort-mail', 'Sort the mail and paperwork', 'hearth', 'repeat', 10, 'e'],
    ['calendar', 'Check the family calendar for the week', 'hearth', 'repeat', 10, 'e'],
    ['charge', 'Plug in the devices to charge', 'hearth', 'daily', 5, 'e', K],
    ['returns', 'Drop off returns or donations', 'hearth', 'repeat', 30, 'm'],
  ]),
  ...L('car', [
    ['car-out', 'Clean out the car', 'hearth', 'repeat', 15, 'e', K],
    ['car-wash', 'Wash the car', 'hearth', 'repeat', 45, 'm', K],
    ['tires', 'Check the tire pressure', 'tink', 'repeat', 10, 'm'],
    ['gas', 'Fill up the gas tank', 'hearth', 'repeat', 10, 'e'],
  ]),
  ...L('upkeep', [
    ['filter', 'Change the furnace or AC filter', 'tink', 'repeat', 10, 'm'],
    ['smoke', 'Test the smoke and CO alarms', 'tink', 'repeat', 10, 'e'],
    ['lint', 'Clean the dryer lint trap and vent', 'hearth', 'repeat', 15, 'm'],
    ['dw-clean', 'Clean the dishwasher filter', 'hearth', 'repeat', 15, 'm'],
    ['bulbs', 'Replace burnt-out light bulbs', 'tink', 'repeat', 10, 'e'],
    ['gutters', 'Clean the gutters', 'hearth', 'repeat', 60, 'h'],
    ['fix', 'Fix one small broken thing', 'tink', 'repeat', 30, 'm'],
  ]),
  ...L('family', [
    ['help-sib', 'Help someone without being asked', 'fellow', 'repeat', 10, 'e', K],
    ['grandparents', 'Call or video chat the grandparents', 'fellow', 'repeat', 15, 'e', K],
    ['note', 'Write a thank-you note', 'fellow', 'repeat', 15, 'm', K],
    ['fam-walk', 'Family walk', 'fellow', 'repeat', 30, 'e', K],
    ['game-night', 'Family game night', 'fellow', 'repeat', 45, 'e', K],
    ['kind', 'Do one kind thing for a neighbour', 'fellow', 'repeat', 15, 'm', K],
  ]),
];
