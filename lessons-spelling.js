// Home Quests: the spelling ladder (docs/plans/26-lessons.md). Pure data and rules: no DOM, no Firebase.
// Twenty skills from second grade to fifth, each a spelling pattern with its own words. A question says the
// word aloud (where the device can) and shows a clue; she types the word on the letter keyboard. The clue
// alone must be enough to know the word, because a tablet may be muted.
// Each rung: [id, name, grade, [the rule, in two short lines], 'word: clue' lines]. American spelling.
const pick = (r, list) => list[Math.floor(r() * list.length)];
const RUNGS = [
  [
    'short',
    'Short vowel words',
    2,
    ['Say the word slowly and listen for each sound.', 'Every sound gets a letter: f-r-o-g.'],
    `clap: what you do with your hands after a show
sled: you ride it down a snowy hill
drip: a tiny drop falling from a tap
frog: a green animal that hops and says ribbit
drum: you hit it with sticks to make a beat
step: one stair, or one move of your foot
snack: a little bite to eat between meals
brick: a hard red block for building a wall
pond: a small lake where ducks swim
truck: a big vehicle that carries heavy loads
flag: cloth on a pole that waves in the wind
nest: where a bird lays its eggs
swim: move through water with your arms and legs
chop: cut with an axe or a knife`,
  ],
  [
    'silente',
    'Silent e',
    2,
    ['The e at the end makes no sound.', 'It makes the vowel before it say its own name: c-a-k-e.'],
    `cake: a sweet treat with candles on a birthday
bike: it has two wheels and pedals
home: the place where you live
cute: sweet to look at, like a kitten
grape: a small round fruit that grows in bunches
smile: what your mouth does when you are happy
stone: a small rock
flute: a thin instrument you blow across
shine: what the sun and stars do
broke: snapped in two, it no longer works
slide: you climb up and whoosh down it at the park
whale: the biggest animal in the sea
rope: thick string for tying or climbing
globe: a round map of the world`,
  ],
  [
    'aiee',
    'Vowel teams: ai, ay, ee, ea',
    2,
    ['Two vowels can team up to make one sound.', 'ai and ay say A. ee and ea say E. Use ay at the end of a word.'],
    `rain: water falling from clouds
play: have fun with toys or friends
tree: a tall plant with a trunk and leaves
read: look at words in a book and understand them
train: it runs on tracks and goes choo choo
stay: do not leave
sleep: what you do in bed at night
beach: sand beside the sea
paint: you brush it on to add color
tray: a flat board for carrying food and drinks
green: the color of grass
clean: not dirty
snail: a slow animal with a shell on its back
dream: a story in your head while you sleep`,
  ],
  [
    'oaigh',
    'Vowel teams: oa, ow, igh',
    2,
    ['oa and ow can both say O. Use ow at the end of a word.', 'igh says I, and the g and h are silent: n-igh-t.'],
    `boat: it floats and carries you across water
snow: soft white flakes in winter
night: the dark time after the sun sets
road: cars drive along it
grow: get bigger
light: it lets you see in the dark
coat: you wear it outside when it is cold
yellow: the color of a banana
bright: full of light, the opposite of dim
soap: you wash your hands with it
window: glass in a wall that you look through
right: the opposite of left
toast: bread made warm and crunchy
below: under, the opposite of above`,
  ],
  [
    'rvowel',
    'Bossy r: ar, er, ir, or, ur',
    2,
    ['An r after a vowel changes its sound.', 'er, ir and ur sound the same, so these words must be remembered.'],
    `bird: an animal with feathers and wings
corn: yellow kernels on a cob
turn: go a different way, or spin around
farm: where cows, pigs and crops are raised
shirt: you wear it on the top half of your body
storm: wild weather with wind and rain
nurse: someone who cares for sick people
water: you drink it and swim in it
shark: a big fish with sharp teeth
girl: a young woman
horse: an animal you can ride with a saddle
purple: the color you get from red and blue
garden: where flowers and vegetables grow
winter: the coldest season`,
  ],
  [
    'tricky2',
    'Tricky words to know by heart',
    2,
    ['These words do not follow the rules.', 'Look at the word, cover it, write it, then check.'],
    `said: spoke, as in "she ___ hello"
they: those people, as in "___ are coming"
were: as in "we ___ at the park yesterday"
because: the word that gives a reason
friend: someone you like to play with
people: more than one person
could: was able to, as in "I ___ see the top"
again: one more time
every: each one, as in "___ single day"
many: a lot of
does: as in "what ___ a cow eat"
once: one time only
pretty: lovely to look at
before: earlier than, the opposite of after`,
  ],
  [
    'plural',
    'More than one: s, es, ies',
    3,
    [
      'Add es after s, x, ch and sh: boxes, wishes.',
      'When a word ends in a consonant and y, change y to i and add es: baby, babies.',
    ],
    `boxes: more than one box
wishes: more than one wish
babies: more than one baby
puppies: more than one young dog
dishes: plates and bowls to wash after dinner
foxes: more than one fox
cities: more than one big town
stories: more than one tale
lunches: more than one midday meal
parties: more than one celebration
classes: more than one group of students
ponies: more than one small horse
benches: more than one long seat
berries: small juicy fruits like straw___ and blue___`,
  ],
  [
    'eding',
    'Adding ed and ing',
    3,
    ['After a short vowel, double the last letter: hop, hopping.', 'Drop a silent e before ing or ed: make, making.'],
    `hopping: jumping on one foot
running: moving fast on your feet
stopped: did not go on any more
making: building or creating something
smiling: showing you are happy with your mouth
clapped: hit hands together after the show
swimming: moving through water
baking: cooking a cake in the oven
hugged: squeezed someone you love
riding: sitting on a bike or a horse as it moves
sitting: resting on a chair
hoped: wished for something
planned: decided ahead what to do
shining: giving off light, like the sun`,
  ],
  [
    'ouoi',
    'Sliding sounds: ou, ow, oi, oy',
    3,
    ['ou and ow can both say OW, as in cloud and clown.', 'oi and oy both say OY. Use oy at the end of a word.'],
    `cloud: white and fluffy in the sky
brown: the color of chocolate
coin: round metal money
enjoy: like doing something
house: a building people live in
clown: a funny person with a red nose at the circus
point: the sharp tip of a pencil
royal: belonging to a king or queen
mouth: you eat and talk with it
flower: the colorful part of a plant
noise: a sound, often a loud one
voice: the sound you make when you talk
shout: call out loudly
annoy: bother someone`,
  ],
  [
    'silent',
    'Silent letters: kn, wr, mb',
    3,
    ['Some letters are written but not said.', 'k is silent before n, w is silent before r, and b is silent after m.'],
    `knee: the joint in the middle of your leg
write: put words on paper with a pencil
lamb: a baby sheep
knock: tap on a door
wrong: not right
thumb: the short thick finger on your hand
knife: you cut food with it
climb: go up a tree or a ladder
wrist: the joint between your hand and your arm
know: have something in your mind, as in "I ___ the answer"
comb: you tidy your hair with it
wrap: cover a present in paper
knight: a soldier in armor who serves a king
crumb: a tiny piece of bread or cake`,
  ],
  [
    'softcg',
    'Soft c and g, dge and tch',
    3,
    [
      'c says S and g says J before e, i or y: city, giant.',
      'Right after a short vowel, use dge and tch: bridge, catch.',
    ],
    `city: a very big town
giant: a huge person in a fairy tale
bridge: it carries a road over a river
catch: grab a ball out of the air
pencil: you write with it and can rub it out
gentle: soft and kind, not rough
judge: the person who decides in a court
kitchen: the room where food is cooked
circle: a perfectly round shape
giraffe: the animal with the longest neck
badge: a pin that shows your name or rank
watch: a small clock on your wrist
dance: move your body to music
stage: where actors stand in a theater`,
  ],
  [
    'tricky3',
    'Harder words to know by heart',
    3,
    [
      'Break a long word into beats and spell one beat at a time.',
      'Find the tricky part and say it in a silly way: Wed-nes-day.',
    ],
    `through: in one side and out the other
thought: an idea in your mind
enough: as much as you need
different: not the same
favorite: the one you like best
beautiful: very lovely to look at
february: the second month of the year
wednesday: the day after Tuesday
question: what you ask when you want an answer
special: not ordinary, important to you
surprise: something you did not expect
caught: grabbed the ball that was thrown
believe: think something is true
remember: keep in your mind, the opposite of forget`,
  ],
  [
    'prefix',
    'Beginnings: un, re, dis, mis, pre',
    4,
    [
      'A prefix goes on the front and changes the meaning.',
      'Spell the prefix, then spell the base word. Nothing is dropped: mis + spell.',
    ],
    `unhappy: sad, not happy
rewrite: write again
dislike: not like
misplace: put something where you cannot find it
preview: a look at something before it comes out
unfair: not fair
rebuild: build again
disagree: not agree
misspell: spell a word the wrong way
preheat: warm the oven before you bake
unlock: open with a key
return: come back or give back
disappear: vanish from sight
mislead: make someone believe something untrue`,
  ],
  [
    'suffix',
    'Endings: ful, less, ness, ment, able',
    4,
    ['A suffix goes on the end. The ending ful has only one l.', 'Change y to i before the ending: happy, happiness.'],
    `careful: taking care so nothing goes wrong
helpless: not able to help yourself
kindness: being kind
movement: the act of moving
comfortable: cozy, like a soft chair
thankful: feeling glad for what you have
fearless: afraid of nothing
darkness: when there is no light
enjoyment: the fun you get from something
breakable: easy to break, like glass
useful: helpful, good for a job
careless: not taking care
happiness: the feeling of being happy
payment: money given for something`,
  ],
  [
    'homophone',
    'Sound-alike words',
    4,
    [
      'These words sound the same but are spelled differently.',
      'The meaning tells you which spelling to use, so read the clue closely.',
    ],
    `their: belonging to them, as in "___ dog"
there: in that place, as in "over ___"
whole: all of it, as in "the ___ pizza"
hole: a gap you could fall into
weather: sun, rain, wind or snow
whether: if, as in "I wonder ___ it will rain"
piece: a part of something, as in "a ___ of cake"
peace: calm, with no fighting
threw: tossed a ball
knew: had it in your mind, as in "I ___ the answer"
weight: how heavy something is
wait: stay until something happens
break: snap into pieces
brake: it slows down a bike or a car`,
  ],
  [
    'tion',
    'Endings: tion, sion, ture',
    4,
    [
      'The ending that sounds like "shun" is usually tion, sometimes sion.',
      'The ending that sounds like "cher" is ture: picture.',
    ],
    `nation: a country and its people
action: something that is done
station: where a train stops
vision: the power to see
picture: a drawing, painting or photo
nature: plants, animals and the outdoors
fraction: a part of a whole, like one half
decision: a choice you make
adventure: an exciting journey
direction: the way you are going, like north
mansion: a very large, grand house
creature: a living animal
attention: careful looking and listening
furniture: chairs, tables and beds`,
  ],
  [
    'roots',
    'Word roots from Greek and Latin',
    5,
    [
      'Many long words are built from old roots.',
      'tele is far, graph is write, port is carry, scope is look, bio is life.',
    ],
    `telephone: you use it to talk to someone far away
photograph: a picture taken with a camera
biography: the story of a real person's life
microscope: it makes tiny things look big
transport: carry people or goods from place to place
autograph: a famous person's signature
thermometer: it measures temperature
geography: the study of the Earth and its places
telescope: you look through it at the stars
automatic: working by itself
export: send goods to another country to sell
paragraph: a group of sentences about one idea
biology: the science of living things
portable: easy to carry around`,
  ],
  [
    'ous',
    'Endings: ous, ious, cial, tial',
    5,
    [
      'The ending that sounds like "us" on a describing word is ous.',
      'The ending that sounds like "shul" is cial or tial: social, partial.',
    ],
    `famous: known by a great many people
nervous: worried and jumpy before something big
curious: eager to find out
serious: not joking
official: approved by those in charge
social: to do with people being together
partial: only a part, not whole
delicious: tasting wonderful
dangerous: likely to cause harm
generous: happy to give and share
initial: the first letter of a name
precious: worth a great deal, like a jewel
enormous: very, very big
essential: needed, something you cannot do without`,
  ],
  [
    'double',
    'Double letters to watch for',
    5,
    [
      'These words hide a double letter, and some hide two.',
      'Say each beat and check each one for a double: ne-ces-sa-ry.',
    ],
    `necessary: needed, something you must have
occasion: a special event or time
embarrass: make someone feel shy and red in the face
recommend: say that something is good to try
immediately: right now, without waiting
opposite: completely different, as hot is to cold
address: the street and number where you live
tomorrow: the day after today
success: reaching what you aimed for
committee: a group chosen to decide things
beginning: the start
occurred: happened
excellent: extremely good
accident: something bad that was not meant to happen`,
  ],
  [
    'challenge',
    'Challenge words',
    5,
    ['Find the part that does not sound the way it is spelled.', 'Make a saying for it: there is "a rat" in separate.'],
    `rhythm: the beat in music
separate: apart, not together
definitely: for sure, without any doubt
government: the people who run a country
environment: the natural world around us
restaurant: a place where you pay to eat a meal
temperature: how hot or cold something is
vegetable: a plant you eat, like a carrot or a pea
neighbor: the person who lives next door
language: the words people speak, like English or Spanish
calendar: it shows the days and months of the year
knowledge: what you know
privilege: a special right or treat
experience: something that happens to you that you learn from`,
  ],
];

const letters = w => w.split('').join(' · ');
// The ladder in the shape lessons-rules.js wants: {id, n, grade, gen}. A question: say = the word to speak,
// kb 'abc' = the letter keyboard, spell = the word letter by letter for the worked example.
export const SPELLING = RUNGS.map(([id, n, grade, rule, text]) => {
  const words = text.split('\n').map(line => {
    const i = line.indexOf(': ');
    return [line.slice(0, i), line.slice(i + 2)];
  });
  return {
    id,
    n,
    grade,
    words,
    gen: r => {
      const [w, clue] = pick(r, words);
      return {
        q: `Spell the word: ${clue}`,
        a: w,
        say: w,
        kb: 'abc',
        spell: letters(w),
        how: [...rule, `It has ${w.length} letters and starts with "${w.slice(0, w.length > 5 ? 2 : 1)}".`],
      };
    },
  };
});
