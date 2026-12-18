// Home Quests: the words of every Path (docs/plans/28-paths.md). Pure data, no imports.
// A path is chapters; a chapter has the trainer's lines (open, boss, done), a kid version and a grown-up
// version. Each version is sessions plus a boss. A session is [title, minutes, steps]; a step is
// [what, how much, a tip], the Iron Path quest sheet's shape. A boss is { n, min, obj: [lines] }.
// Class paths: three chapters, the keys to class levels 10, 20 and 30. Profession paths: one chapter per
// rank trial (three), its boss is the trial (a grown-up's boss text is PROF[k].trial, so it is not here).

const S = (t, min, steps) => ({ t, min, steps });

export const CLASS_PATHS = {
  knight: {
    n: "Knight's Path",
    kidN: "Squire's Path",
    theme: 'Body',
    st: 'STR',
    prof: 'iron',
    ic: 'iron',
    chapters: [
      {
        n: "The Squire's Oath",
        open: 'Every knight starts as a squire. Strong legs, strong arms, a strong heart. Show me you can move!',
        boss: 'Now the oath itself. Do your best, and remember your numbers: you will beat them one day.',
        done: 'You are a squire no longer. Your sword arm is ready for more.',
        kid: {
          s: [
            S('Animal walks', 12, [
              ['Bear crawl', 'across the room', 'Hands and feet, bottom up.'],
              ['Frog jumps', '10', 'Squat low, spring up.'],
              ['Crab walk', 'across the room', 'Tummy up to the sky.'],
            ]),
            S('Playground circuit', 15, [
              ['Climb something', '3 times', 'Three points touching at all times.'],
              ['Hang from the bars', 'count to 10', ''],
              ['Run to a tree and back', '3 times', ''],
            ]),
            S('Stretch with a grown-up', 10, [
              ['Reach for the sky, touch your toes', '5 times', 'Slow and gentle.'],
              ['Butterfly sit', 'count to 20', 'Soles of the feet together.'],
              ['Copy the grown-up', '3 stretches', 'Take turns being the leader.'],
            ]),
          ],
          b: {
            n: "The Squire's Trial",
            min: 20,
            obj: [
              'Run around the yard (or a big room) 3 times',
              '10 frog jumps',
              'Hold a plank while a grown-up counts to 20',
              'A grown-up writes your numbers down',
            ],
          },
        },
        adult: {
          s: [
            S('Bodyweight basics', 20, [
              ['Squats', '3 x 12', 'Sit back between the heels.'],
              ['Push-ups (knees fine)', '3 x 8', 'Body in one line.'],
              ['Plank', '3 x 30 s', ''],
            ]),
            S('Brisk walk', 25, [['Walk', '25 min', 'A pace where talking is a little hard.']]),
            S('Mobility', 15, [
              ['Hip circles and leg swings', '1 min each', ''],
              ['Cat-cow', '10', ''],
              ['Hamstring stretch', '30 s a side', ''],
            ]),
          ],
          b: {
            n: 'Baseline',
            min: 20,
            obj: ['Max push-ups', 'Squats in 1 minute', 'Longest plank', 'Write the numbers down'],
          },
        },
      },
      {
        n: 'Shield and Stride',
        open: 'A knight travels far. Today we train balance and long legs.',
        boss: 'The long ride. Keep going, even when it gets hard.',
        done: 'You went the whole way. That is what a knight does.',
        kid: {
          s: [
            S('Bike or scooter ride', 15, [
              ['Ride', '15 minutes', 'Helmet on!'],
              ['Practise stopping on a mark', '3 times', ''],
            ]),
            S('Balance course', 12, [
              ['Walk a line (tape, rope or a crack)', 'there and back', 'Arms out like wings.'],
              ['Stand on one foot', 'count to 10, each foot', ''],
              ['Pillow stepping stones', 'cross 3 times', "Don't touch the lava!"],
            ]),
            S('Jump and hop', 12, [
              ['Hopscotch or jump rope', '5 minutes', ''],
              ['Star jumps', '15', ''],
              ['Hop on one foot', '10 each foot', ''],
            ]),
          ],
          b: {
            n: 'The Long Ride',
            min: 25,
            obj: ['A 20 minute family bike ride or walk', 'No stopping to rest except for water'],
          },
        },
        adult: {
          s: [
            S('Strength circuit', 25, [
              ['Lunges', '3 x 10 a side', ''],
              ['Rows (band or dumbbell)', '3 x 10', ''],
              ['Glute bridge', '3 x 12', ''],
            ]),
            S('Long walk or ride', 35, [['Walk, ride or jog', '35 min', 'Steady, not a race.']]),
            S('Balance and core', 15, [
              ['Single-leg stand', '45 s a side', ''],
              ['Dead bug', '3 x 8 a side', ''],
              ['Side plank', '20 s a side', ''],
            ]),
          ],
          b: { n: 'The Long March', min: 45, obj: ['Walk, ride or run 45 minutes without stopping'] },
        },
      },
      {
        n: 'The Long Watch',
        open: 'The last lesson. A true knight trains even when no one is watching.',
        boss: 'Face your first trial again. Beat one of your old numbers.',
        done: 'You stand among the Knights now. I have nothing left to teach you.',
        kid: {
          s: [
            S('Build an obstacle course', 20, [
              ['Design it with a grown-up', '4 stations', 'Under, over, around, through.'],
              ['Run it', '3 times', 'Time the last one.'],
            ]),
            S('Dance workout', 15, [
              ['Dance to 3 songs', 'no stopping', 'Big moves!'],
              ['Freeze dance', '1 song', ''],
            ]),
            S('Family walk', 20, [['Walk together', '20 minutes', 'You pick the way.']]),
          ],
          b: {
            n: "The Knight's Challenge",
            min: 20,
            obj: ["Do the Squire's Trial again", 'Beat at least one of your old numbers'],
          },
        },
        adult: {
          s: [
            S('Heavier circuit', 30, [
              ['Goblet squat', '3 x 10', 'Go a step heavier.'],
              ['Push-ups', '3 x max-2', ''],
              ['Romanian deadlift', '3 x 10', ''],
            ]),
            S('Intervals', 25, [
              ['Warm up', '5 min', ''],
              ['Hard 1 min, easy 2 min', '5 rounds', ''],
              ['Cool down', '5 min', ''],
            ]),
            S('Long mobility', 20, [['Yoga flow', '20 min', 'Hips, back, shoulders.']]),
          ],
          b: { n: 'The Retest', min: 20, obj: ['Redo the Baseline', 'Beat at least one baseline number'] },
        },
      },
    ],
  },
  ranger: {
    n: "Ranger's Path",
    theme: 'Outdoors',
    st: 'END',
    prof: 'iron',
    ic: 'boot',
    chapters: [
      {
        n: 'Tracks and Trails',
        open: 'A ranger knows the land. Go outside and look closely. What can you find?',
        boss: 'Now a real trail. Go somewhere new and keep your eyes open.',
        done: "You found the way and came home again. You have a ranger's eyes.",
        kid: {
          s: [
            S('Nature hunt', 15, [
              ['Find a leaf, a rock and a feather', '', 'Or anything soft, round or bumpy.'],
              ['Find something red and something yellow', '', ''],
              ['Show a grown-up your treasures', '', ''],
            ]),
            S('Bird or bug spotting', 12, [
              ['Sit still and watch', '10 minutes', 'Quiet as a ranger.'],
              ['Count what you see', '', ''],
              ['Draw your favourite one', '', ''],
            ]),
            S('Map your street', 15, [
              ['Walk your street with a grown-up', '', ''],
              ['Draw a map: your house, trees, a landmark', '', 'Mark an X for treasure.'],
            ]),
          ],
          b: {
            n: 'The First Trail',
            min: 30,
            obj: ['A 30 minute family walk or hike somewhere new', 'Spot 3 animals or birds on the way'],
          },
        },
        adult: {
          s: [
            S('Long walk outside', 40, [['Walk', '40 min', 'Somewhere with trees if you can.']]),
            S('Yard or garden job', 30, [['One outdoor job', '30 min', 'Weed, rake, plant, sweep.']]),
            S('Explore somewhere new', 30, [['A new park, path or street', '30 min', '']]),
          ],
          b: { n: 'The First Trail', min: 60, obj: ['A one hour hike or trail walk'] },
        },
      },
      {
        n: 'The Quiet Hunter',
        open: 'The best rangers are patient. Plant something, watch the sky, listen.',
        boss: 'Show me what you grew and what you saw.',
        done: "Patience is a ranger's best arrow. You have it now.",
        kid: {
          s: [
            S('Plant a seed', 15, [
              ['Plant a seed in a cup or the garden', '', 'Beans grow fast!'],
              ['Water it', '', ''],
              ['Give it a name', '', ''],
            ]),
            S('Listening spot', 10, [
              ['Sit outside with your eyes closed', '5 minutes', ''],
              ['Count the sounds you hear', '', 'Birds, wind, cars?'],
            ]),
            S('Sky watch', 10, [
              ['Find shapes in the clouds', '3 shapes', ''],
              ["Tell a grown-up today's weather", '', 'Sunny, windy, cloudy, rainy?'],
            ]),
          ],
          b: {
            n: "The Ranger's Journal",
            min: 20,
            obj: [
              'Draw your plant and what it looks like now',
              'Draw 3 things you saw outside this week',
              'Show your journal to the family',
            ],
          },
        },
        adult: {
          s: [
            S('Trail run or fast walk', 30, [['Run or fast walk outside', '30 min', '']]),
            S('Grow something', 20, [['Plant, repot or tend a plant', '20 min', '']]),
            S('Outdoor quiet time', 20, [['Sit outside, no phone', '20 min', '']]),
          ],
          b: { n: 'The Ridge', min: 90, obj: ['A 90 minute hike, or one with a real climb'] },
        },
      },
      {
        n: 'Wild Lands',
        open: 'You are nearly a ranger. Now the wild places: build, follow a map, explore.',
        boss: 'A whole day outside. Lead the way.',
        done: 'Welcome, Ranger. The wild lands are yours.',
        kid: {
          s: [
            S('Build a fort', 25, [
              ['Build a fort or den outside', '', 'Sticks, blankets, boxes.'],
              ['Have a snack in it', '', ''],
            ]),
            S('Follow a map', 20, [
              ['A grown-up draws a map of the yard or park', '', ''],
              ['Follow it to the hidden treasure', '', ''],
            ]),
            S('Leaf collection', 15, [
              ['Collect 5 different leaves', '', ''],
              ['Sort them: biggest to smallest', '', ''],
            ]),
          ],
          b: {
            n: 'The Outdoor Day',
            min: 60,
            obj: [
              'A family adventure day: park, forest, beach or hills',
              'You help pick the way',
              'Tell everyone the best part at dinner',
            ],
          },
        },
        adult: {
          s: [
            S('Navigate a new trail', 45, [['Plan and walk a route you have never done', '45 min', '']]),
            S('Big outdoor job', 60, [['A bigger yard or outdoor project', '1 hour', '']]),
          ],
          b: { n: 'The Wild Day', min: 180, obj: ['A half-day outdoors: a long hike, a paddle, a camp-out'] },
        },
      },
    ],
  },
  mage: {
    n: "Mage's Path",
    theme: 'Mind',
    st: 'INT',
    prof: 'lore',
    ic: 'lore',
    chapters: [
      {
        n: 'First Sparks',
        open: "Magic is just knowing things others don't, yet. Let us light your first spark.",
        boss: 'A true mage shares what they know. Teach someone!',
        done: 'Your first spark is lit. I can see it glowing.',
        kid: {
          s: [
            S('Lesson practice', 15, [['Do a lesson practice in the game', '', 'Math, spelling or reading.']]),
            S('Puzzle time', 15, [['Do a jigsaw, a maze or a dot-to-dot', '', 'Take your time.']]),
            S('Reading spell', 15, [
              ['Read', '15 minutes', 'Any book you like.'],
              ['Tell a grown-up one thing that happened', '', ''],
            ]),
          ],
          b: {
            n: 'Teach a Grown-up',
            min: 15,
            obj: [
              'Pick 3 facts you learned',
              'Teach them to a grown-up',
              'Ask them a question to check they listened!',
            ],
          },
        },
        adult: {
          s: [
            S('Learn something', 30, [['A lesson, course module or tutorial', '30 min', '']]),
            S('Read', 30, [['Read', '30 min', 'Nonfiction counts double in spirit.']]),
            S('Puzzle', 20, [['Crossword, sudoku, chess or a logic puzzle', '20 min', '']]),
          ],
          b: { n: 'Teach It', min: 20, obj: ['Teach someone something you learned this chapter'] },
        },
      },
      {
        n: 'The Open Book',
        open: 'Every spell is written somewhere. Let us find more books.',
        boss: 'Now prove it. A test, like a real mage.',
        done: 'You passed! Your spellbook grows.',
        kid: {
          s: [
            S('Spelling spell', 15, [['Practise spelling words', '10 words', 'In the game or on paper.']]),
            S('Memory game', 15, [['Play a memory or matching game', '2 rounds', '']]),
            S('Library visit', 30, [
              ['Visit the library or your bookshelf', '', ''],
              ['Pick a book about something real', '', 'Animals, space, how things work.'],
            ]),
          ],
          b: {
            n: "The Mage's Test",
            min: 15,
            obj: ['Pass a lesson test in the game', 'Or tell a grown-up 5 facts from your real-things book'],
          },
        },
        adult: {
          s: [
            S('Deep study', 45, [
              ['One focused block on a skill you are learning', '45 min', 'Phone in another room.'],
            ]),
            S('Read', 30, [['Read', '30 min', '']]),
          ],
          b: { n: 'The Exam', min: 30, obj: ['Finish a module, a quiz, or make something with the new skill'] },
        },
      },
      {
        n: 'The Inner Tower',
        open: 'The last room of the tower. Here a mage makes new things.',
        boss: 'Show us what you made and how it works.',
        done: 'Welcome to the tower, Mage. Your spark is a fire now.',
        kid: {
          s: [
            S('Science experiment', 20, [
              ['Do an experiment with a grown-up', '', 'Float or sink? Mix colours? Grow crystals?'],
              ['Guess first, then test', '', ''],
            ]),
            S('Write a story', 20, [['Write or draw a short story', '', 'Who, where, what goes wrong, how it ends.']]),
            S('Build a puzzle', 15, [['Make a maze or a riddle for someone else', '', '']]),
          ],
          b: {
            n: 'Show and Tell',
            min: 20,
            obj: [
              'Pick something you learned or made',
              'Show it to the family and explain how it works',
              'Answer their questions',
            ],
          },
        },
        adult: {
          s: [
            S('Make something', 45, [['Use the new skill on a real thing', '45 min', '']]),
            S('Read', 30, [['Read', '30 min', '']]),
          ],
          b: { n: 'The Thesis', min: 30, obj: ['Present or show what you made to the family'] },
        },
      },
    ],
  },
};

// Profession paths: three chapters each (to Journeyman, to Expert, to Master). The grown-up boss is the
// profession's rank trial (PROF[k].trial[i]); kids get their own boss here.
export const PROF_PATHS = {
  bard: {
    n: "Bard's Path",
    chapters: [
      {
        open: 'Music is practice, then more practice, then joy. Let us start.',
        done: 'The family heard you. A bard is born.',
        kid: {
          s: [
            S('Warm-up and a scale', 10, [
              ['Warm up your hands or voice', '2 min', ''],
              ['Play or sing a scale', '3 times', 'Slow first.'],
            ]),
            S('Learn 4 bars', 15, [
              ['Pick 4 bars of a song', '', ''],
              ['Play them slowly 5 times', '', ''],
              ['Then a little faster', '', ''],
            ]),
            S('Play along', 10, [['Play or sing along to a song you like', '', '']]),
          ],
          b: { n: 'Family Concert', min: 15, obj: ['Play or sing a whole song for the family'] },
        },
        adult: {
          s: [
            S('Technique block', 20, [['Scales and exercises', '20 min', '']]),
            S('Repertoire block', 25, [['Work on one piece, hardest bars first', '25 min', '']]),
            S('Play for fun', 15, [['Play through songs you know', '15 min', '']]),
          ],
        },
      },
      {
        open: 'Now listen. A good bard learns with their ears too.',
        done: 'Your ears are as sharp as your fingers.',
        kid: {
          s: [
            S('Copy a tune', 10, [
              ['A grown-up plays or sings a short tune', '', ''],
              ['Copy it back', '3 tunes', ''],
            ]),
            S('New song', 15, [
              ['Start a new song', '', ''],
              ['Learn the first part', '', ''],
            ]),
          ],
          b: { n: 'Two in a Row', min: 15, obj: ['Play or sing two songs one after the other'] },
        },
        adult: {
          s: [
            S('Ear training', 20, [['Learn a melody by ear', '20 min', '']]),
            S('Repertoire block', 30, [['Polish a full piece', '30 min', '']]),
          ],
        },
      },
      {
        open: 'The last song. Make it yours.',
        done: 'Master Bard! Sing it loud.',
        kid: {
          s: [
            S('Make up a tune', 15, [
              ['Make up your own short tune', '', ''],
              ['Give it a name', '', ''],
            ]),
            S('Practice for the show', 15, [['Practise your best song', '3 times', '']]),
          ],
          b: {
            n: 'The Big Show',
            min: 20,
            obj: ['Put on a show: two songs and your own tune', 'Make tickets for the family'],
          },
        },
        adult: {
          s: [
            S('Compose', 30, [['Write or arrange something of your own', '30 min', '']]),
            S('Performance run', 20, [['Play your set start to finish', '20 min', '']]),
          ],
        },
      },
    ],
  },
  tink: {
    n: "Tinker's Path",
    chapters: [
      {
        open: 'Tinkers make things. Let us see what your hands can do.',
        done: 'You built it yourself. Proper tinker work.',
        kid: {
          s: [
            S('Build from a kit', 20, [['Build a Lego set or kit', '', 'Follow the picture steps.']]),
            S('Take something apart', 15, [
              ['Take apart an old toy or gadget with a grown-up', '', 'Look at how it works.'],
            ]),
            S('Draw a plan', 10, [['Draw something you want to build', '', 'Label the parts.']]),
          ],
          b: {
            n: 'Build Without Instructions',
            min: 25,
            obj: ['Build something from your plan, no instructions', 'Show how it works'],
          },
        },
        adult: {
          s: [
            S('Project block', 45, [['Work on a build', '45 min', '']]),
            S('Learn a technique', 30, [['A tutorial on a new tool or method', '30 min', '']]),
            S('Fix something', 30, [['Repair one broken thing', '30 min', '']]),
          ],
        },
      },
      {
        open: 'Good tinkers fix things too. What is broken around the house?',
        done: 'Fixed and working. The house thanks you.',
        kid: {
          s: [
            S('Fix-it helper', 15, [['Help a grown-up fix something', '', 'Hold the tools, pass the screws.']]),
            S('Cardboard build', 20, [['Build something from boxes and tape', '', 'A robot? A car? A castle?']]),
          ],
          b: { n: 'The Machine', min: 25, obj: ['Build something that moves: rolls, spins or flies'] },
        },
        adult: {
          s: [
            S('Project block', 45, [['Work on a build', '45 min', '']]),
            S('Design', 30, [['Sketch or model your own design', '30 min', '']]),
          ],
        },
      },
      {
        open: 'The masters invent. What will you invent?',
        done: 'An inventor! Master Tinker.',
        kid: {
          s: [
            S('Invention plan', 15, [
              ['Think of a problem at home', '', ''],
              ['Draw a machine that solves it', '', ''],
            ]),
            S('Build the invention', 25, [['Build it', '', "It doesn't have to really work!"]]),
          ],
          b: {
            n: 'Invention Fair',
            min: 20,
            obj: ['Show your invention to the family', 'Explain the problem it solves'],
          },
        },
        adult: {
          s: [
            S('Project block', 60, [['Build your own design', '1 hour', '']]),
            S('Finish and test', 30, [['Test and fix the last problems', '30 min', '']]),
          ],
        },
      },
    ],
  },
  cook: {
    n: "Cook's Path",
    chapters: [
      {
        open: 'Every great cook started by washing vegetables. Into the kitchen!',
        done: 'Dinner was better because of you.',
        kid: {
          s: [
            S('Wash and measure', 10, [
              ['Wash the vegetables', '', ''],
              ['Measure a cup and a spoon of something', '', 'Level it off!'],
            ]),
            S('Crack eggs', 10, [
              ['Crack 2 eggs into a bowl', '', 'Fish out any shell.'],
              ['Whisk them', '', ''],
            ]),
            S('Make a snack', 15, [['Make a snack with a grown-up watching', '', 'Toast, fruit plate, sandwich.']]),
          ],
          b: { n: 'Dinner Helper', min: 40, obj: ['Help cook a whole dinner from start to finish', 'Set the table'] },
        },
        adult: {
          s: [
            S('Knife skills', 20, [['Dice an onion, slice, mince', '20 min', '']]),
            S('Cook from the recipe book', 40, [['Cook a recipe', '', '']]),
            S('Meal plan', 15, [["Plan the week's meals and shopping list", '', '']]),
          ],
        },
      },
      {
        open: 'Now heat. Stirring, flipping, simmering.',
        done: 'You can work the stove. A real cook.',
        kid: {
          s: [
            S('Stir and flip', 15, [['Stir a sauce or flip a pancake with a grown-up', '', 'Handles turned in!']]),
            S('Bake something', 30, [['Bake cookies or muffins', '', 'You measure, a grown-up does the oven.']]),
          ],
          b: {
            n: 'Breakfast Chef',
            min: 30,
            obj: ['Make breakfast for the family', 'A grown-up helps with the hot parts'],
          },
        },
        adult: {
          s: [
            S('New technique', 40, [['Braise, roast, bake bread, make a sauce', '', '']]),
            S('Cook for the family', 45, [['A full dinner', '', '']]),
          ],
        },
      },
      {
        open: 'A master cook invents. What would you make?',
        done: 'Your very own recipe! Master Cook.',
        kid: {
          s: [
            S('Taste test', 15, [
              ['Taste 3 new foods', '', 'Sweet, sour, salty?'],
              ['Pick a favourite', '', ''],
            ]),
            S('Plan a recipe', 15, [['Make up a recipe', '', 'Write or draw the steps.']]),
          ],
          b: {
            n: 'My Own Recipe',
            min: 40,
            obj: ['Cook your own recipe with a grown-up', 'Give it a name', 'Everyone tries it'],
          },
        },
        adult: {
          s: [
            S('Experiment', 45, [['Change a recipe your way', '', '']]),
            S('Host prep', 30, [['Plan a meal for guests', '', '']]),
          ],
        },
      },
    ],
  },
  hearth: {
    n: "Keeper's Path",
    chapters: [
      {
        open: 'A hearth keeper keeps the home warm and tidy. One room at a time. Start with your own.',
        done: 'Your room shines. The hearth glows a little brighter.',
        kid: {
          s: [
            S('Tidy a shelf', 10, [
              ['Take everything off one shelf', '', ''],
              ['Put back only what belongs', '', ''],
            ]),
            S('Sort the toys', 15, [
              ['Sort toys into boxes', '', 'Lego, dolls, cars, art.'],
              ['Pick 3 to give away', '', ''],
            ]),
            S('Dust and wipe', 10, [
              ['Dust the surfaces', '', ''],
              ['Wipe the window sill', '', ''],
            ]),
          ],
          b: {
            n: 'Room Inspection',
            min: 25,
            obj: ['Your whole room, tidy and clean', 'Show a grown-up every corner'],
          },
        },
        adult: {
          s: [
            S('Zone clean', 20, [['One zone of the house', '20 min', 'Timer on, stop when it rings.']]),
            S('Declutter', 20, [['Fill one bag to donate or bin', '', '']]),
            S('Reset', 15, [['Kitchen and living room reset', '15 min', '']]),
          ],
        },
      },
      {
        open: 'Now a room everyone shares. The living room needs a keeper.',
        done: 'The whole family can sit in there now!',
        kid: {
          s: [
            S('Pillow and blanket patrol', 10, [
              ['Fold the blankets', '', ''],
              ['Fluff the pillows', '', ''],
            ]),
            S('Floor rescue', 10, [['Pick up everything on the floor', '', 'Put it where it lives.']]),
          ],
          b: {
            n: 'The Shared Room',
            min: 25,
            obj: ['Tidy the living room or playroom', 'Ask the family to spot anything you missed'],
          },
        },
        adult: {
          s: [
            S('Deep clean a room', 40, [['One room top to bottom', '', '']]),
            S('Declutter', 30, [['One cupboard or closet', '', '']]),
          ],
        },
      },
      {
        open: 'A master keeper fixes, mends and makes things last.',
        done: 'Master Keeper! The home is in good hands.',
        kid: {
          s: [
            S('Laundry helper', 15, [
              ['Sort clothes into lights and darks', '', ''],
              ['Fold your own clothes', '', ''],
            ]),
            S('Plant and pet care', 10, [
              ['Water the plants', '', ''],
              ['Help feed a pet', '', ''],
            ]),
          ],
          b: {
            n: "Keeper's Day",
            min: 40,
            obj: ['Help with a big family clean-up day', 'You pick one job and do it all yourself'],
          },
        },
        adult: {
          s: [S('Repair', 45, [['A home repair', '', '']]), S('Big declutter', 45, [['A whole room', '', '']])],
        },
      },
    ],
  },
  lore: {
    n: "Scholar's Path",
    chapters: [
      {
        open: 'Lore lives in books. Let us read together.',
        done: 'One whole book! The library knows your name.',
        kid: {
          s: [
            S('Reading time', 15, [['Read', '15 minutes', '']]),
            S('Story retell', 10, [['Tell the story back to a grown-up', '', 'Beginning, middle, end.']]),
            S('Library visit', 30, [
              ['Visit the library', '', ''],
              ['Pick your next book', '', ''],
            ]),
          ],
          b: {
            n: 'A Whole Book',
            min: 20,
            obj: ['Finish a chapter book (or a big picture book)', 'Tell the family your favourite part'],
          },
        },
        adult: {
          s: [
            S('Read', 30, [['Read', '30 min', '']]),
            S('Read', 30, [['Read', '30 min', '']]),
            S('Notes', 15, [['Write down 3 things worth remembering', '', '']]),
          ],
        },
      },
      {
        open: 'Now read wider. Something new, something different.',
        done: 'New kinds of stories. Your mind grows.',
        kid: {
          s: [
            S('A real-things book', 15, [['Read a book about something real', '15 minutes', '']]),
            S('Read to someone', 15, [['Read aloud to a grown-up, a sibling or a pet', '', '']]),
          ],
          b: {
            n: 'Book Report',
            min: 20,
            obj: ['Draw a picture about a book you finished', 'Tell the family 3 things about it'],
          },
        },
        adult: {
          s: [
            S('Read outside your usual', 30, [["A genre you don't usually read", '30 min', '']]),
            S('Read', 30, [['Read', '30 min', '']]),
          ],
        },
      },
      {
        open: 'Masters of lore read long books. Are you ready for a big one?',
        done: 'Master Scholar! What a reader.',
        kid: {
          s: [
            S('Long reading', 20, [['Read', '20 minutes', '']]),
            S('Write about it', 15, [['Write 3 sentences about your book', '', '']]),
          ],
          b: { n: 'The Big Book', min: 30, obj: ['Finish the biggest book you have read yet'] },
        },
        adult: {
          s: [
            S('Long read', 45, [['Read', '45 min', '']]),
            S('Discuss', 20, [['Talk about a book with someone', '', '']]),
          ],
        },
      },
    ],
  },
  fellow: {
    n: "Friend's Path",
    chapters: [
      {
        open: 'Fellowship is being a good friend. Let us practise kindness.',
        done: 'You brought the family together. That is fellowship.',
        kid: {
          s: [
            S('Helping hand', 10, [['Help a sibling, friend or grown-up with something', '', 'Without being asked!']]),
            S('Make a card', 15, [['Make a card for someone', '', 'Draw and write something nice.']]),
            S('Plan a game', 10, [
              ['Pick a family game', '', ''],
              ['Learn the rules', '', ''],
            ]),
          ],
          b: {
            n: 'Game Night',
            min: 40,
            obj: ['Run a family game night', 'You explain the rules', 'Everyone has fun'],
          },
        },
        adult: {
          s: [
            S('Reach out', 15, [['Call or message a friend', '', '']]),
            S('One-on-one', 30, [['Quality time with one family member', '30 min', '']]),
            S('Help someone', 30, [['Help a friend or neighbour', '', '']]),
          ],
        },
      },
      {
        open: 'A good friend teaches and shares. What can you teach?',
        done: 'You taught someone something. They will remember.',
        kid: {
          s: [
            S('Share a skill', 15, [['Teach someone a game, a song or a trick', '', '']]),
            S('Kind words', 10, [['Say something kind to 3 people today', '', '']]),
          ],
          b: {
            n: 'The Teacher',
            min: 20,
            obj: ['Teach a family member something new', 'They show you they learned it'],
          },
        },
        adult: {
          s: [
            S('Teach', 30, [['Teach a family member a skill', '', '']]),
            S('Host', 45, [['Have people over', '', '']]),
          ],
        },
      },
      {
        open: 'The last chapter: plan something big for everyone.',
        done: 'Master of Fellowship! What a day you made.',
        kid: {
          s: [
            S('Plan the day', 15, [
              ['Plan a family day: where, what to bring, what to do', '', 'Draw it or write it.'],
            ]),
            S('Get ready', 15, [
              ['Pack what you need', '', ''],
              ['Tell everyone the plan', '', ''],
            ]),
          ],
          b: { n: 'Family Day Out', min: 120, obj: ['Lead the family day you planned'] },
        },
        adult: {
          s: [
            S('Plan', 30, [['Plan a full family day out', '', '']]),
            S('Reconnect', 30, [['Reconnect with an old friend', '', '']]),
          ],
        },
      },
    ],
  },
};
