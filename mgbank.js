// Home Quests: the mini-games' question bank (classic script, loaded after battle.js). More riddles, words and
// spellings for the lists in battle.js, and makers that build fresh questions each time: sums (Number duel),
// rune patterns (Rune lock), the missing letter (Word forge) and quizzes (Lore riddle). battle.js keeps track
// of what she has seen (mgPick, mgFresh), so the same question rarely comes back.

const mgR = (lo, hi) => lo + mgRand(hi - lo + 1);
const mgOne = a => a[mgRand(a.length)];
const mgLc = s => s[0].toLowerCase() + s.slice(1);

// ---------- Number duel ----------
const MG_WHO = [
  'The knight',
  'The goblin',
  'The wizard',
  'The dragon',
  'The baker',
  'The elf',
  'The queen',
  'The pirate',
  'The owl',
  'The fox',
  'The miner',
  'The troll',
  'The king',
  'The witch',
  'The giant',
  'The bard',
];
const MG_THINGS = [
  'gems',
  'gold coins',
  'apples',
  'potions',
  'arrows',
  'acorns',
  'cookies',
  'shells',
  'feathers',
  'mushrooms',
  'carrots',
  'berries',
  'eggs',
  'candles',
  'pebbles',
  'flowers',
  'scrolls',
  'keys',
];
// a little story around a sum: kind is add | sub | more | mul | div
function mgStory(kind, a, b) {
  const [w, w2] = mgShuffle([...MG_WHO]),
    t = mgOne(MG_THINGS);
  const say = {
    add: [
      `${w} has ${a} ${t} and finds ${b} more. How many ${t} now?`,
      `${w} picks ${a} ${t} in the morning and ${b} after lunch. How many in all?`,
      `There are ${a} ${t} in a basket. ${w} puts in ${b} more. How many are in the basket?`,
    ],
    sub: [
      `${w} has ${a} ${t} and gives ${b} away. How many are left?`,
      `${w} had ${a} ${t}. ${b} of them got lost. How many are left?`,
      `There are ${a} ${t} on a shelf. ${w} takes ${b}. How many are still on the shelf?`,
    ],
    more: [`${w} has ${a} ${t}. ${w2} has ${b}. How many more does ${mgLc(w)} have?`],
    mul: [
      `${w} has ${a} bags with ${b} ${t} in each. How many ${t} in all?`,
      `There are ${a} rows of ${t}, with ${b} in each row. How many ${t}?`,
    ],
    div: [
      `${w} puts ${a} ${t} into ${b} boxes, the same number in each. How many in each box?`,
      `${b} friends share ${a} ${t} equally. How many does each friend get?`,
    ],
  }[kind];
  return mgOne(say);
}
// one sum for a level: {id, q, ans, story}. The id is the maths alone, so the same numbers in a new story
// still count as seen.
function mgSum(lv) {
  const plain = (id, q, ans) => ({ id, q, ans, story: false }),
    told = (id, kind, a, b, ans) => ({ id, q: mgStory(kind, a, b), ans, story: true });
  const pattern = (steps, down, double) => {
    if (double && mgRand(3) === 0) {
      const x = mgR(1, 6);
      return plain(`pat*${x}`, `${x}, ${x * 2}, ${x * 4}, ?`, x * 8);
    }
    const s = mgOne(steps),
      goDown = down && mgRand(2),
      x = goDown ? mgR(s * 3, s * 3 + 30) : s === 1 ? mgR(1, 15) : s * mgR(0, 8) + (s > 5 ? mgR(0, 5) : 0);
    const d = goDown ? -s : s;
    return plain(`pat${x},${d}`, `${x}, ${x + d}, ${x + 2 * d}, ?`, x + 3 * d);
  };
  const kinds = {
    easy: [
      () => {
        const a = mgR(1, 10),
          b = mgR(1, 10);
        return plain(`${a}+${b}`, `${a} + ${b} = ?`, a + b);
      },
      () => {
        const a = mgR(2, 12),
          b = mgR(1, a);
        return plain(`${a}-${b}`, `${a} − ${b} = ?`, a - b);
      },
      () => {
        const a = mgR(1, 9),
          b = mgR(1, 9);
        return plain(`${a}+?=${a + b}`, `${a} + ? = ${a + b}`, b);
      },
      () => {
        const c = mgR(3, 12),
          b = mgR(1, c - 1);
        return plain(`${c}-?=${c - b}`, `${c} − ? = ${c - b}`, b);
      },
      () => {
        const a = mgR(1, 9);
        return plain(`${a}+?=10`, `${a} + ? = 10`, 10 - a);
      },
      () => pattern([1, 2, 5, 10], false),
      () => {
        const a = mgR(2, 9),
          b = mgR(2, 9);
        return told(`s${a}+${b}`, 'add', a, b, a + b);
      },
      () => {
        const a = mgR(4, 12),
          b = mgR(1, a - 1);
        return told(`s${a}-${b}`, mgRand(4) ? 'sub' : 'more', a, b, a - b);
      },
    ],
    medium: [
      () => {
        const a = mgR(10, 60),
          b = mgR(2, 40);
        return plain(`${a}+${b}`, `${a} + ${b} = ?`, a + b);
      },
      () => {
        let a = mgR(10, 60),
          b = mgR(2, 40);
        if (b > a) [a, b] = [b, a];
        return plain(`${a}-${b}`, `${a} − ${b} = ?`, a - b);
      },
      () => {
        const a = mgR(2, 10),
          b = mgR(2, 10);
        return plain(`${a}x${b}`, `${a} × ${b} = ?`, a * b);
      },
      () => {
        const a = mgR(10, 50),
          b = mgR(2, 30);
        return plain(`${a}+?=${a + b}`, `${a} + ? = ${a + b}`, b);
      },
      () => {
        const a = mgR(2, 10),
          b = mgR(2, 10);
        return plain(`${a}x?=${a * b}`, `${a} × ? = ${a * b}`, b);
      },
      () => pattern([2, 3, 4, 5, 10], true),
      () => {
        const a = mgR(5, 30),
          b = mgR(5, 30);
        return told(`s${a}+${b}`, 'add', a, b, a + b);
      },
      () => {
        const a = mgR(10, 40),
          b = mgR(2, a - 2);
        return told(`s${a}-${b}`, mgRand(3) ? 'sub' : 'more', a, b, a - b);
      },
      () => {
        const a = mgR(2, 5),
          b = mgR(2, 10);
        return told(`s${a}x${b}`, 'mul', a, b, a * b);
      },
    ],
    hard: [
      () => {
        const a = mgR(3, 12),
          b = mgR(3, 12);
        return plain(`${a}x${b}`, `${a} × ${b} = ?`, a * b);
      },
      () => {
        const b = mgR(2, 12),
          q = mgR(2, 12);
        return plain(`${b * q}/${b}`, `${b * q} ÷ ${b} = ?`, q);
      },
      () => {
        const a = mgR(40, 200),
          b = mgR(12, 99);
        return plain(`${a}+${b}`, `${a} + ${b} = ?`, a + b);
      },
      () => {
        let a = mgR(40, 200),
          b = mgR(12, 99);
        if (b > a) [a, b] = [b, a];
        return plain(`${a}-${b}`, `${a} − ${b} = ?`, a - b);
      },
      () => {
        const a = mgR(3, 12),
          b = mgR(3, 12);
        return plain(`?x${b}=${a * b}`, `? × ${b} = ${a * b}`, a);
      },
      () => {
        const b = mgR(2, 9),
          q = mgR(2, 12);
        return plain(`?/${b}=${q}`, `? ÷ ${b} = ${q}`, b * q);
      },
      () => {
        const a = mgR(2, 9),
          b = mgR(2, 9),
          c = mgR(1, 20);
        return plain(`${a}x${b}+${c}`, `${a} × ${b} + ${c} = ?`, a * b + c);
      },
      () => pattern([3, 4, 6, 7, 8, 9, 11, 12, 25], true, true),
      () => {
        const a = mgR(3, 9),
          b = mgR(3, 12);
        return told(`s${a}x${b}`, 'mul', a, b, a * b);
      },
      () => {
        const b = mgR(2, 9),
          q = mgR(2, 10);
        return told(`s${b * q}/${b}`, 'div', b * q, b, q);
      },
      () => {
        const a = mgR(30, 120),
          b = mgR(10, a - 5);
        return told(`s${a}-${b}`, mgRand(2) ? 'sub' : 'more', a, b, a - b);
      },
    ],
  }[lv];
  return mgOne(kinds)();
}

// ---------- Rune lock ----------
// Each pattern repeats; the row shows at least one whole round of it before the gap.
const RUNE_PATS = {
  easy: ['AB', 'ABC', 'AAB', 'ABB', 'AABB'],
  medium: ['ABB', 'ABCD', 'AABB', 'ABAC', 'ABCC', 'AABC', 'ABBC', 'ABCB', 'AAABB'],
  hard: ['ABCB', 'AABC', 'ABCCB', 'ABACD', 'ABCDC', 'AABCC', 'ABBCA', 'ABCBA', 'AABBC', 'ABCDD'],
};

// ---------- Word forge ----------
WORDS.easy.push(
  ['bat', 'Flies at night'],
  ['cat', 'Says meow'],
  ['dog', 'Says woof'],
  ['pig', 'Rolls in the mud'],
  ['cow', 'Says moo'],
  ['hen', 'Lays eggs'],
  ['bee', 'Makes honey'],
  ['ant', 'A tiny bug that marches'],
  ['web', 'A spider spins it'],
  ['sock', 'Goes on your foot'],
  ['cave', 'A bear sleeps in it'],
  ['rock', 'A big hard stone'],
  ['rain', 'Falls from the clouds'],
  ['snow', 'Cold and white'],
  ['wind', 'Blows the kites'],
  ['seed', 'Plant it and it grows'],
  ['milk', 'A white drink'],
  ['ship', 'Sails the sea'],
  ['coin', 'Money you can hold'],
  ['door', 'Open it to go in'],
  ['bed', 'You sleep in it'],
  ['pen', 'You write with it'],
  ['jam', 'Spread it on toast'],
  ['duck', 'Says quack'],
  ['sand', 'You find it at the beach'],
  ['bone', 'A dog chews it'],
  ['cape', 'A hero wears it'],
  ['hill', 'A small mountain'],
  ['road', 'Cars drive on it'],
  ['ice', 'Frozen water'],
  ['pie', 'Baked with fruit inside'],
  ['kite', 'Flies on a string'],
  ['drum', 'Bang it to make music'],
  ['harp', 'Has many strings'],
  ['crab', 'Walks sideways'],
  ['nut', 'A squirrel eats it'],
  ['wing', 'A bird flies with it'],
  ['claw', 'A sharp nail on a paw'],
  ['horn', 'A unicorn has one'],
  ['tent', 'Sleep in it when camping'],
  ['soup', 'Eat it from a bowl'],
);
WORDS.medium.push(
  ['pirate', 'Sails for treasure'],
  ['island', 'Land with water all around'],
  ['jungle', 'A hot, wild forest'],
  ['rocket', 'Flies to space'],
  ['planet', 'Earth is one'],
  ['garden', 'Flowers grow here'],
  ['monkey', 'Swings in the trees'],
  ['turtle', 'Carries its shell'],
  ['rabbit', 'Hops, with long ears'],
  ['spider', 'Has eight legs'],
  ['parrot', 'A bird that can talk'],
  ['helmet', 'Keeps your head safe'],
  ['basket', 'Carry apples in it'],
  ['market', 'Buy food here'],
  ['cookie', 'A sweet snack'],
  ['silver', 'A shiny gray metal'],
  ['dagger', 'A short blade'],
  ['arrow', 'Shot from a bow'],
  ['beard', 'Hair on a chin'],
  ['giant', 'Very, very big'],
  ['ghost', 'Says boo'],
  ['storm', 'Wind, rain and thunder'],
  ['cloud', 'Floats in the sky'],
  ['horse', 'A knight rides it'],
  ['sheep', 'Gives us wool'],
  ['tiger', 'A big cat with stripes'],
  ['zebra', 'Black and white stripes'],
  ['apple', 'A red or green fruit'],
  ['music', 'Songs are made of it'],
  ['dream', 'You have one when you sleep'],
  ['school', 'Where you learn'],
  ['window', 'Look out of it'],
  ['ladder', 'Climb it to go up'],
  ['hammer', 'Hits nails'],
  ['wagon', 'Pulled by a horse'],
);
WORDS.hard.push(
  ['dinosaur', 'Lived long, long ago'],
  ['volcano', 'A mountain that erupts'],
  ['octopus', 'Has eight arms'],
  ['penguin', 'A bird that cannot fly'],
  ['elephant', 'Has a long trunk'],
  ['rainbow', 'Colors after the rain'],
  ['captain', 'Leads the ship'],
  ['unicorn', 'A horse with one horn'],
  ['library', 'Borrow books here'],
  ['blanket', 'Keeps you warm in bed'],
  ['feather', 'Covers a bird'],
  ['pumpkin', 'Big and orange'],
  ['kangaroo', 'Hops with a baby in a pouch'],
  ['sandwich', 'Bread with a filling'],
  ['thunder', 'Booms in a storm'],
  ['monster', 'A scary creature'],
  ['skeleton', 'All your bones'],
  ['butterfly', 'Once a caterpillar'],
  ['carriage', 'Pulled by horses'],
  ['fortress', 'A strong castle'],
  ['scorpion', 'Has a stinging tail'],
  ['crystal', 'A clear, sparkly stone'],
  ['backpack', 'Carry it on your back'],
  ['princess', 'Daughter of a king'],
  ['squirrel', 'Hides acorns'],
  ['invisible', 'Cannot be seen'],
  ['adventure', 'An exciting trip'],
);
SPELL.medium.push(
  ['people', 'peple', 'poeple', 'peeple'],
  ['again', 'agian', 'agen', 'aggain'],
  ['said', 'sed', 'siad', 'sayd'],
  ['would', 'woud', 'wuold', 'whould'],
  ['could', 'coud', 'culd', 'cuold'],
  ['where', 'whear', 'wher', 'whare'],
  ['every', 'evry', 'evrey', 'everey'],
  ['animal', 'animel', 'anamal', 'aminal'],
  ['family', 'famly', 'familee', 'fammily'],
  ['minute', 'minit', 'minnute', 'menute'],
  ['laugh', 'laf', 'lagh', 'luagh'],
  ['enough', 'enuff', 'enouf', 'enogh'],
  ['fruit', 'froot', 'friut', 'frute'],
  ['school', 'skool', 'shcool', 'schol'],
  ['beautiful', 'beutiful', 'beautifull', 'butiful'],
  ['breakfast', 'brekfast', 'breakfest', 'brakefast'],
  ['until', 'untill', 'untel', 'intil'],
);
SPELL.hard.push(
  ['restaurant', 'restaraunt', 'resturant', 'restarant'],
  ['environment', 'enviroment', 'envirnment', 'enviromment'],
  ['government', 'goverment', 'govermnent', 'govenment'],
  ['beginning', 'begining', 'beggining', 'beginnig'],
  ['accidentally', 'accidently', 'acidentally', 'accidentaly'],
  ['disappear', 'dissapear', 'disapear', 'dissappear'],
  ['surprise', 'suprise', 'surprize', 'serprise'],
  ['familiar', 'familar', 'famillar', 'familier'],
  ['knowledge', 'knowlege', 'knowledg', 'nowledge'],
  ['vacuum', 'vaccum', 'vacume', 'vaccuum'],
  ['immediately', 'immediatly', 'imediately', 'immedietly'],
  ['conscience', 'concience', 'consience', 'conscence'],
  ['argument', 'arguement', 'argumant', 'arguemant'],
);
// Fill in the missing letter: {shown, ans, opts}. A wrong letter never makes another word the game knows
// (cup is fine as C_P with A, E, I ruled out only if cap, cep or cip were in its lists).
let mgKnown = null;
function mgWordGap(word) {
  if (!mgKnown)
    mgKnown = new Set([
      ...Object.values(WORDS).flatMap(l => l.map(w => w[0])),
      ...Object.values(SPELL).flatMap(l => l.map(w => w[0])),
    ]);
  const W = word.toUpperCase(),
    i = mgRand(W.length),
    ans = W[i],
    makes = c => mgKnown.has((W.slice(0, i) + c + W.slice(i + 1)).toLowerCase());
  const pool = mgShuffle([...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].filter(c => c !== ans && !makes(c)));
  return { shown: W.slice(0, i) + '_' + W.slice(i + 1), ans, opts: [ans, ...pool.slice(0, 3)] };
}

// ---------- Lore riddle ----------
RIDDLES.easy.push(
  ['What has legs but cannot walk?', 'A table', 'A dog', 'A spider', 'A frog'],
  ['What goes up when the rain comes down?', 'An umbrella', 'A puddle', 'A cloud', 'A worm'],
  ['What can you hold without touching it?', 'Your breath', 'A cup', 'A rock', 'A pencil'],
  ['What is black and white and has stripes?', 'A zebra', 'A tiger', 'A cow', 'A panda'],
  ['What do bees make?', 'Honey', 'Milk', 'Silk', 'Wool'],
  ['Which animal is called the king of the jungle?', 'The lion', 'The monkey', 'The snake', 'The parrot'],
  ['Which animal has a long trunk?', 'An elephant', 'A giraffe', 'A zebra', 'A hippo'],
  ['What do you call a baby dog?', 'A puppy', 'A kitten', 'A cub', 'A chick'],
  ['What do you call a baby cat?', 'A kitten', 'A puppy', 'A foal', 'A lamb'],
  ['What does a caterpillar turn into?', 'A butterfly', 'A bee', 'A bird', 'A snail'],
  ['Where does a king live?', 'In a castle', 'In a cave', 'In a nest', 'In a pond'],
  ['What shines in the night sky and changes shape?', 'The moon', 'The sun', 'A cloud', 'A rainbow'],
  ['What can you see when the sun comes out after rain?', 'A rainbow', 'A star', 'Snow', 'The moon'],
  ['What has wings and flies people far away?', 'An airplane', 'A boat', 'A car', 'A train'],
  ['What is cold and white and falls in winter?', 'Snow', 'Sand', 'Milk', 'Sugar'],
  ['What does a hen lay?', 'Eggs', 'Apples', 'Rocks', 'Bread'],
  ['What has a shell and moves very slowly?', 'A snail', 'A rabbit', 'A cheetah', 'A bird'],
  ['How many legs does a spider have?', 'Eight', 'Six', 'Four', 'Ten'],
  ['What do pirates look for with a map?', 'Treasure', 'Pizza', 'Socks', 'Homework'],
  ['What says "neigh"?', 'A horse', 'A dog', 'A cat', 'A mouse'],
  ['What has many pages and tells a story?', 'A book', 'A spoon', 'A ball', 'A drum'],
  ['What has bark but no bite?', 'A tree', 'A dog', 'A wolf', 'A fox'],
  ['What can you hear but never see?', 'A sound', 'A rock', 'A cat', 'A tree'],
  ['What do you wear on your feet?', 'Shoes', 'Mittens', 'A hat', 'A scarf'],
  ['What has four wheels and flies?', 'A garbage truck', 'A bird', 'A kite', 'A bee'],
);
RIDDLES.medium.push(
  ['What has a ring but no finger?', 'A telephone', 'A glove', 'A necklace', 'A hand'],
  ['What kind of room has no doors or windows?', 'A mushroom', 'A bedroom', 'A kitchen', 'A closet'],
  ['What has a thumb and four fingers but is not alive?', 'A glove', 'A hand', 'A fork', 'A tree'],
  ['What goes around a castle to keep enemies out?', 'A moat', 'A road', 'A garden', 'A fence'],
  ['Which animal can change its color to hide?', 'A chameleon', 'A rabbit', 'A horse', 'A sheep'],
  ['What helps a sailor see faraway ships?', 'A telescope', 'A hammer', 'A compass', 'A shovel'],
  ['What is the biggest animal in the world?', 'The blue whale', 'The elephant', 'The giraffe', 'The shark'],
  ['How many sides does a triangle have?', 'Three', 'Four', 'Five', 'Six'],
  ['What is frozen water called?', 'Ice', 'Steam', 'Fog', 'Rain'],
  ['Which planet do we live on?', 'Earth', 'Mars', 'Jupiter', 'Venus'],
  ['What do you call a baby horse?', 'A foal', 'A calf', 'A cub', 'A chick'],
  ['What is a group of fish swimming together called?', 'A school', 'A pack', 'A herd', 'A flock'],
  ['In stories, what do dragons love to guard?', 'Treasure', 'Vegetables', 'Socks', 'Homework'],
  [
    'I have keys but no locks, and space but no room. You can enter, but not go in. What am I?',
    'A keyboard',
    'A house',
    'A car',
    'A treasure chest',
  ],
  ['Which tool tells you which way is north?', 'A compass', 'A clock', 'A ruler', 'A scale'],
  ['Which is faster, light or sound?', 'Light', 'Sound', 'They are the same', 'Neither one moves'],
  ['How many legs does an insect have?', 'Six', 'Eight', 'Four', 'Ten'],
  ['What color do you get when you mix blue and yellow?', 'Green', 'Purple', 'Orange', 'Brown'],
  ['What color do you get when you mix red and white?', 'Pink', 'Purple', 'Gray', 'Orange'],
  ['What color do you get when you mix red and yellow?', 'Orange', 'Green', 'Purple', 'Blue'],
  ['How many days are in a week?', 'Seven', 'Five', 'Six', 'Ten'],
  ['What do plants need from the sun to grow?', 'Light', 'Sand', 'Snow', 'Noise'],
);
RIDDLES.hard.push(
  ['In Greek myth, who was the king of the gods?', 'Zeus', 'Ares', 'Hermes', 'Apollo'],
  ['What was the winged horse of Greek myth called?', 'Pegasus', 'Cerberus', 'Sleipnir', 'Argus'],
  ['What was the three-headed dog that guarded the underworld?', 'Cerberus', 'Fenrir', 'Pegasus', 'Typhon'],
  ['Which wizard helped King Arthur?', 'Merlin', 'Lancelot', 'Galahad', 'Percival'],
  ['In Norse myth, what was the giant wolf called?', 'Fenrir', 'Cerberus', 'Ymir', 'Sleipnir'],
  ['Which serpent grew two heads for every one cut off?', 'The Hydra', 'The Kraken', 'The Basilisk', 'The Sphinx'],
  ['Which giant sea monster could pull ships under?', 'The Kraken', 'The Hydra', 'The Griffin', 'The Phoenix'],
  ['Robin Hood lived in which forest?', 'Sherwood Forest', 'The Black Forest', 'The Amazon', 'Redwood Forest'],
  ['What is a scientist who studies dinosaurs called?', 'A paleontologist', 'An astronomer', 'A chemist', 'A botanist'],
  ['What is the largest planet in our solar system?', 'Jupiter', 'Saturn', 'Earth', 'Mars'],
  ['Which planet is called the Red Planet?', 'Mars', 'Venus', 'Jupiter', 'Neptune'],
  ['How many continents are there?', 'Seven', 'Five', 'Six', 'Nine'],
  ['What is the hardest natural material?', 'Diamond', 'Iron', 'Granite', 'Gold'],
  ['What word gets shorter when you add two letters to it?', 'Short', 'Long', 'Tall', 'Big'],
  ['What has an eye but cannot see, and spins wild winds?', 'A hurricane', 'A needle', 'A potato', 'A windmill'],
  ['What runs all the way around a yard without moving?', 'A fence', 'A dog', 'A hose', 'A lawnmower'],
  ['Which ancient people built the pyramids at Giza?', 'The Egyptians', 'The Romans', 'The Vikings', 'The Greeks'],
  ['What kind of boat did Vikings sail?', 'Longships', 'Submarines', 'Steamboats', 'Canoes'],
  ['What is a baby kangaroo called?', 'A joey', 'A cub', 'A kit', 'A pup'],
  ['Which bird can fly backwards?', 'The hummingbird', 'The eagle', 'The penguin', 'The ostrich'],
  ['In the fairy tale, what did Jack climb to reach the giant?', 'A beanstalk', 'A ladder', 'A tower', 'A mountain'],
  ['What is a group of lions called?', 'A pride', 'A pack', 'A flock', 'A herd'],
  ['What is a group of crows called?', 'A murder', 'A pack', 'A pride', 'A school'],
);

// Quizzes made fresh each time. Categories in one group never overlap, so the odd one out has one answer.
// [question for "which one is…", minimum level, members]
const MG_LV = { easy: 0, medium: 1, hard: 2 };
const MG_CATS = {
  things: [
    ['Which one is a fruit?', 0, 'apple banana grape pear cherry peach plum lemon mango strawberry watermelon kiwi'],
    ['Which one is a farm animal?', 0, 'cow pig horse sheep goat donkey llama'],
    ['Which one is a color?', 0, 'red blue green yellow purple pink brown black white gray'],
    ['Which one is a shape?', 0, 'circle square triangle rectangle oval'],
    ['Which one has wheels?', 0, 'car bus train bike truck wagon scooter skateboard'],
    ['Which one is clothing?', 0, 'shirt sock hat coat scarf boot glove dress sweater jacket mitten'],
    ['Which one is part of your body?', 0, 'hand foot nose ear knee elbow toe finger chin shoulder'],
    ['Which one is furniture?', 0, 'chair table bed sofa desk shelf stool dresser'],
    ['Which one is a vegetable?', 1, 'carrot pea potato onion broccoli lettuce celery cabbage spinach'],
    ['Which one is a kind of weather?', 1, 'rain snow wind fog hail thunder sleet'],
    ['Which one is a make-believe creature?', 1, 'dragon unicorn griffin phoenix troll goblin centaur ogre'],
    ['Which one makes music?', 1, 'drum flute harp lute piano violin trumpet guitar tuba'],
    ['Which one is a tool?', 1, 'hammer saw wrench drill shovel rake screwdriver pliers'],
    ['Which one is a weapon?', 1, 'sword bow spear dagger mace crossbow'],
    ['Which one is a planet?', 2, 'Mercury Venus Earth Mars Jupiter Saturn Uranus Neptune'],
    ['Which one is a gem?', 2, 'ruby emerald sapphire diamond amethyst topaz opal'],
    ['Which one is a continent?', 2, 'Africa Asia Europe Australia Antarctica'],
  ],
  animals: [
    ['Which one is a bird?', 1, 'robin eagle owl parrot crow swan sparrow flamingo'],
    ['Which one is an insect?', 1, 'ant bee beetle butterfly ladybug grasshopper moth dragonfly'],
    ['Which one lives in the sea?', 1, 'octopus crab jellyfish starfish squid shark seahorse'],
  ],
  classes: [
    ['Which one is a mammal?', 2, 'elephant tiger rabbit bear mouse bat whale dolphin kangaroo'],
    ['Which one is a bird?', 2, 'robin eagle owl parrot penguin ostrich swan flamingo'],
    ['Which one is a reptile?', 2, 'snake lizard turtle crocodile iguana gecko tortoise'],
    ['Which one is an amphibian?', 2, 'frog toad newt salamander'],
    ['Which one is a fish?', 2, 'salmon trout goldfish tuna cod shark catfish'],
    ['Which one is an insect?', 2, 'ant bee beetle butterfly ladybug grasshopper moth'],
  ],
};
// what comes next: [name, minimum level, cycles?, items]
const MG_SEQS = [
  ['days', 0, true, 'Monday Tuesday Wednesday Thursday Friday Saturday Sunday'],
  ['seasons', 0, true, 'spring summer fall winter'],
  ['time', 0, true, 'morning afternoon evening night'],
  ['abc', 0, false, 'A B C D E F G H I J K L M N O P Q R S T U V W X Y Z'],
  ['first', 0, false, 'first second third fourth fifth sixth seventh eighth ninth tenth'],
  ['count', 1, false, 'one two three four five six seven eight nine ten eleven twelve'],
  ['months', 1, true, 'January February March April May June July August September October November December'],
  ['bug', 1, false, 'egg caterpillar chrysalis butterfly'],
  ['rainbow', 2, false, 'red orange yellow green blue indigo violet'],
  ['planets', 2, false, 'Mercury Venus Earth Mars Jupiter Saturn Uranus Neptune'],
];
// opposites, in groups: a wrong answer always comes from another group, so it can't be a second opposite
const MG_OPP = [
  [0, 'pos', 'up down|in out|top bottom|on off'],
  [1, 'pos', 'inside outside|above below|front back|left right|near far|north south|east west|first last'],
  [0, 'size', 'big small|tall short|full empty'],
  [1, 'size', 'thick thin|wide narrow'],
  [2, 'size', 'maximum minimum|expand shrink'],
  [0, 'hot', 'hot cold'],
  [0, 'time', 'fast slow|day night|old young'],
  [1, 'time', 'early late|always never'],
  [2, 'time', 'ancient modern|arrive depart|frequent rare'],
  [0, 'feel', 'happy sad'],
  [1, 'feel', 'laugh cry|brave scared'],
  [2, 'feel', 'polite rude|generous selfish'],
  [0, 'touch', 'wet dry|loud quiet|sweet sour'],
  [1, 'touch', 'hard soft|smooth rough|sharp dull'],
  [0, 'do', 'push pull|win lose|open closed|yes no'],
  [1, 'do', 'give take|buy sell|awake asleep'],
  [2, 'do', 'accept refuse|victory defeat'],
  [1, 'rich', 'rich poor'],
];
// rhymes: words in one family rhyme, words in different families don't
const MG_RHYMES = [
  'cat hat bat mat rat flat',
  'dog log frog fog jog',
  'pig big wig dig twig',
  'sun run fun bun',
  'cake lake snake rake bake',
  'king ring sing wing swing',
  'bee tree see knee three',
  'bell shell well smell',
  'rock sock clock lock block',
  'game name flame same',
  'night light bright fight',
  'boat goat coat float',
  'rain train chain brain',
  'ball tall wall fall call',
  'ship lip dip trip',
  'bug rug mug hug',
  'hen ten pen men',
  'cap map nap clap',
  'mice rice dice nice',
  'nest chest best vest',
].map(f => f.split(' '));
const mgUp = s => s[0].toUpperCase() + s.slice(1);
const mgWords = s => s.split(' ');
// one quiz for a level: {id, r: [question, answer, wrong, wrong, wrong]}
function mgQuiz(lv) {
  const L = MG_LV[lv],
    cats = g => MG_CATS[g].filter(c => c[1] <= L);
  const kinds = [
    // odd one out
    () => {
      const g = mgOne(L === 2 ? ['things', 'classes'] : L === 1 ? ['things', 'animals'] : ['things']),
        [a, b] = mgShuffle([...cats(g)]),
        same = mgShuffle(mgWords(a[2])).slice(0, 3),
        odd = mgOne(mgWords(b[2]));
      return {
        id: 'odd:' + [...same].sort().join(',') + '/' + odd,
        r: ['Which one does not belong?', mgUp(odd), ...same.map(mgUp)],
      };
    },
    // which one is a …
    () => {
      const g = mgOne(L === 2 ? ['things', 'classes'] : L === 1 ? ['things', 'animals'] : ['things']),
        [a, ...rest] = mgShuffle([...cats(g)]),
        ans = mgOne(mgWords(a[2])),
        wrong = rest.slice(0, 3).map(c => mgOne(mgWords(c[2])));
      return { id: 'is:' + a[0] + ans, r: [a[0], mgUp(ans), ...wrong.map(mgUp)] };
    },
    // what comes next
    () => {
      const [name, , cyc, list] = mgOne(MG_SEQS.filter(s => s[1] <= L)),
        it = mgWords(list),
        step = L === 2 && it.length > 6 && mgRand(2) ? 2 : 1,
        back = L >= 1 && !cyc && it.length > 6 && mgRand(4) === 0 ? -1 : 1,
        d = step * back,
        n = it.length,
        start = cyc ? mgRand(n) : back > 0 ? mgRand(n - 3 * step) : 3 * step + mgRand(n - 3 * step),
        at = k => it[(((start + k * d) % n) + n) % n],
        ans = at(3),
        wrong = mgShuffle(it.filter(x => x !== ans)).slice(0, 3);
      return {
        id: `next:${name}:${start}:${d}`,
        r: [`What comes next? ${at(0)}, ${at(1)}, ${at(2)}, …`, ans, ...wrong],
      };
    },
  ];
  if (L < 2) {
    // opposites
    kinds.push(() => {
      const groups = MG_OPP.filter(o => o[0] <= L),
        pick = mgOne(groups),
        pairs = pick[2].split('|').map(mgWords),
        pair = mgShuffle([...mgOne(pairs)]),
        others = groups.filter(o => o[1] !== pick[1]).flatMap(o => mgWords(o[2].replace(/\|/g, ' '))),
        wrong = mgShuffle([...new Set(others)]).slice(0, 3);
      return { id: 'opp:' + pair[0], r: [`What is the opposite of “${pair[0]}”?`, mgUp(pair[1]), ...wrong.map(mgUp)] };
    });
    // rhymes
    kinds.push(() => {
      const [fam, ...rest] = mgShuffle([...MG_RHYMES]),
        [w, ans] = mgShuffle([...fam]),
        wrong = rest.slice(0, 3).map(mgOne);
      return { id: `rhyme:${w}:${ans}`, r: [`Which word rhymes with “${w}”?`, mgUp(ans), ...wrong.map(mgUp)] };
    });
  }
  return mgOne(kinds)();
}
