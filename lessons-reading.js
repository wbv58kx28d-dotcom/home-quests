// Home Quests: the reading comprehension ladder (docs/plans/26-lessons.md). Pure data and rules: no DOM, no
// Firebase. Eight skills from second grade to fifth, each with four short passages and five questions on
// every passage. A lesson shows one question on a passage, lets her practise the other four, then tests her
// on a different passage, so a test is never on the text she has just practised.
// Each rung: [id, name, grade, passages]. A passage is "= Title", its text, then five question lines:
//   <kind> question | the right answer | a wrong one | another wrong one
// kind picks the hint: d a detail, o order, w a word's meaning, y why, i reading between the lines, m main idea.
const HINTS = {
  d: 'The answer is written in the text. Find the sentence about it and read it again.',
  o: 'Look for order words like first, next, then, after and last.',
  w: 'Find the word in the text and read the whole sentence. Which meaning makes sense there?',
  y: 'Look for the word "because" or "so", or read what happened just before.',
  i: 'The text does not say it straight out. Put the clues together with what you already know.',
  m: 'Think about what most of the sentences are about, not just one of them.',
};
const RUNGS = [
  [
    'story2',
    'Short stories',
    2,
    `= The Lost Mitten
Ana walked home from school in the snow. When she got to her door, one red mitten was gone. Her hand was cold. Ana walked back along the path and looked down. First she saw a stick. Then she saw a red spot by the gate. It was her mitten! She shook off the snow and put it on.
d What did Ana lose? | A mitten | A boot | A hat
d What color was it? | Red | Blue | Green
o What did Ana see first on the path? | A stick | A red spot | A gate
y Why was Ana's hand cold? | Her mitten was gone | She fell in the snow | She forgot her coat
d Where was the mitten? | By the gate | At school | In her bag

= Sam and the Kite
Sam got a kite for his birthday. It was yellow with a long tail. On Saturday the wind was strong, so Dad took Sam to the hill. Sam ran fast and the kite went up, up, up. Then the string got stuck in a tree. Dad lifted Sam onto his shoulders. Sam pulled the string free and the kite flew again.
d When did Sam get the kite? | On his birthday | On Saturday | At school
y Why did they go to the hill on Saturday? | The wind was strong | It was Sam's birthday | The park was closed
d Where did the string get stuck? | In a tree | On a fence | Under a rock
i How did Dad help? | He lifted Sam up to reach | He cut the string | He bought a new kite
m What is this story mostly about? | Flying a kite on a windy day | A birthday party | Climbing a tall tree

= The Sleepy Puppy
Bell is a small brown puppy. Every morning she runs to the door and barks. She wants to play ball. Today Bell played all morning with Max. She ran, she jumped, and she dug a hole. After lunch, Max looked for Bell. She was not at the door. She was under the table, fast asleep.
d What kind of animal is Bell? | A puppy | A kitten | A rabbit
d What does Bell do every morning? | Runs to the door and barks | Sleeps under the table | Digs a hole
d Where did Max find Bell after lunch? | Under the table | At the door | In the hole
i Why was Bell asleep? | She was tired from playing | She was sick | It was night time
w In this story, "fast asleep" means | Sleeping deeply | Running quickly | Waking up

= Grandma's Garden
Leo helps Grandma in her garden. First they dig small holes in the dirt. Next they drop a seed into each hole. Then Leo pours water on top. Grandma says the seeds need sun and water to grow. Every day Leo checks the garden. After one week, tiny green leaves poke out. Leo claps his hands.
o What do they do first? | Dig small holes | Pour water | Drop in seeds
d What does Leo pour on top? | Water | Dirt | Sand
d What do seeds need to grow? | Sun and water | Wind and snow | Milk and bread
d How long was it before leaves came out? | One week | One day | One month
i How did Leo feel when he saw the leaves? | Happy | Sad | Scared`,
  ],
  [
    'facts2',
    'Animal facts',
    2,
    `= Busy Bees
Bees live together in a home called a hive. Each bee has a job. Some bees fly out to find flowers. They drink a sweet juice from the flowers called nectar. Back at the hive, the bees turn nectar into honey. Other bees stay home and keep the hive clean. Bees eat honey in winter when there are no flowers.
d What is a bee's home called? | A hive | A nest | A den
w What is nectar? | A sweet juice from flowers | A kind of bee | A part of the hive
d What do bees make from nectar? | Honey | Bread | Milk
y Why do bees eat honey in winter? | There are no flowers then | Honey is too cold in summer | They sleep all summer
m What is this mostly about? | How bees live and work | How to grow flowers | Why bees sting

= Penguins
Penguins are birds, but they cannot fly. Their wings are short and flat, like flippers. Penguins use them to swim fast under the water. They catch fish to eat. Many penguins live where it is very cold. A thick layer of fat under their skin keeps them warm. On land, penguins walk slowly or slide on their bellies.
d What can penguins not do? | Fly | Swim | Walk
d What do penguins use their wings for? | Swimming | Flying | Digging
d What do penguins eat? | Fish | Grass | Seeds
d What keeps a penguin warm? | A thick layer of fat | A warm nest | The sun
d How do penguins sometimes move on land? | They slide on their bellies | They hop on one foot | They roll in a ball

= Frogs Grow Up
A frog starts life as a tiny egg in a pond. A tadpole comes out of the egg. It has a long tail and no legs, and it swims like a fish. Soon the tadpole grows back legs. Then it grows front legs. Last, its tail gets shorter and shorter until it is gone. Now it is a frog and can hop on land.
d Where does a frog start its life? | In a pond | In a tree | Under the ground
d What comes out of the egg? | A tadpole | A fish | A small frog
o Which legs grow first? | The back legs | The front legs | All four together
o What happens last? | The tail goes away | The back legs grow | The egg opens
m What is this mostly about? | How a frog changes as it grows | What frogs like to eat | Where ponds are found

= Owls at Night
Most birds sleep at night, but owls wake up. Owls have very big eyes that help them see in the dark. They can also hear tiny sounds, like a mouse in the grass. An owl's feathers are soft, so it flies without a sound. The mouse does not hear it coming. In the day, owls rest in trees.
d When are owls awake? | At night | In the morning | At lunch time
d What helps owls see in the dark? | Very big eyes | Soft feathers | Long legs
y Why can an owl fly without a sound? | Its feathers are soft | It flies very slowly | It is very small
d Where do owls rest in the day? | In trees | In ponds | In caves
i Why is quiet flying good for an owl? | It can catch food by surprise | It can sleep longer | It can sing better`,
  ],
  [
    'problem3',
    'Stories with a problem',
    3,
    `= The Science Fair
Priya wanted to build a volcano for the science fair. She made the cone out of clay and painted it brown. The night before the fair, she tested it. She poured in vinegar, but nothing happened. Priya frowned. Then she remembered the baking soda. She had forgotten to put it in! She added two spoonfuls and tried again. Foam bubbled up and ran down the sides like lava. Priya laughed and wrote a note to herself: "Baking soda first!" The next day, her volcano worked the first time, and a crowd gathered to watch.
d What did Priya build? | A volcano | A rocket | A bridge
y Why did nothing happen the first time? | She forgot the baking soda | The clay was wet | She used too much vinegar
w The foam ran down "like lava". What is lava? | Hot melted rock from a volcano | A kind of paint | A cold drink
i Why did Priya write herself a note? | So she would not forget again | To give to her teacher | Because she was told to
o When did Priya test the volcano? | The night before the fair | At the fair | A week before the fair

= The New Kid
On Monday a new boy named Tomas joined Ms. Lee's class. He had just moved from another country and did not know much English yet. At recess he stood alone by the wall. Ruby saw him and felt bad. She did not know his language, so she held up a soccer ball and pointed to the field. Tomas smiled and nodded. They played until the bell rang. Tomas was the fastest runner Ruby had ever seen. The next day, he taught her how to say "goal" in Spanish.
i Why did Tomas stand alone at recess? | He was new and did not know much English | He was in trouble | He did not like games
d How did Ruby ask him to play? | She held up a ball and pointed | She wrote him a letter | She spoke Spanish
d What was Tomas very good at? | Running | Drawing | Singing
i What kind of person is Ruby? | Kind | Lazy | Bossy
m What is the lesson of this story? | You can make friends without many words | Soccer is the best game | New kids should stay by the wall

= Rain on Race Day
Jada had trained for the bike race all summer. On race day, dark clouds filled the sky. Just as the race began, rain poured down. The road became slick. Some riders sped ahead, but two of them slid and fell at the first turn. Jada slowed down before each corner and held the handlebars tight. She was not the fastest, but she stayed on her bike. When she crossed the finish line in third place, she was soaked and muddy, and she was grinning.
d How long had Jada trained? | All summer | One week | Two years
w The road became "slick". Slick means | Slippery | Bumpy | Dry
y Why did two riders fall? | They went too fast on the wet road | Their bikes broke | They bumped into Jada
d What place did Jada finish in? | Third | First | Last
i Why was Jada grinning at the end? | She was proud of how she rode | She liked being muddy | The rain had stopped

= The Missing Library Book
Owen's library book was due today, and he could not find it. He looked under his bed. He looked in his backpack. He even looked in the fridge. Then his little sister Nora walked by, pulling her wagon. Her stuffed bear was riding in it, sitting on something flat and blue. "Bear needed a chair," Nora said. Owen laughed. He gave the bear a pillow instead and took the book back. At the library, he returned it just before closing time.
d What was Owen looking for? | His library book | His backpack | His sister's bear
o Where did Owen look first? | Under his bed | In the fridge | In his backpack
d Who had the book? | His sister Nora | His mom | The librarian
y Why did Nora take the book? | To make a chair for her bear | To read it | To hide it from Owen
i How do you know Owen was not angry? | He laughed and gave the bear a pillow | He told his mom | He ran to the library`,
  ],
  [
    'how3',
    'How things work',
    3,
    `= Where Rain Comes From
The sun warms the water in oceans, lakes and rivers. Some of the water turns into a gas called water vapor and rises into the air. You cannot see it. High in the sky, the air is cold. The vapor cools and turns back into tiny drops of water. Millions of these drops gather to make a cloud. When the drops join together and get too heavy, they fall as rain. The rain runs back to the rivers and the sea, and the journey starts again.
d What warms the water? | The sun | The wind | The clouds
w What is water vapor? | Water that has turned into a gas | A kind of cloud | Very cold rain
o What happens right after the vapor cools? | It turns into tiny drops | It falls as rain | It runs to the sea
y Why do the drops fall? | They get too heavy | The sun pushes them | The cloud gets too hot
m What is this mostly about? | How water moves from the earth to the sky and back | Why oceans are salty | How to stay dry in the rain

= How a Letter Travels
When you drop a letter in a mailbox, its trip is just starting. A mail carrier collects it and takes it to a sorting center. There, machines read the address and sort the letters by where they are going. Trucks or planes carry them to a post office near the address. Early in the morning, a carrier puts the letters in order for the route. Finally, the carrier brings your letter to the right door. The stamp you stuck on the envelope pays for the whole trip.
o Where does the letter go after the mailbox? | To a sorting center | Straight to the door | Onto a plane
d What do the machines read? | The address | The stamp | The name of the sender
d What carries letters to a post office near the address? | Trucks or planes | Bikes | Boats
d What is the stamp for? | It pays for the trip | It tells where the letter goes | It keeps the envelope shut
w A carrier's "route" is | The path the carrier follows | The bag for the letters | The time the mail comes

= Why Leaves Change Color
Leaves are green because of something inside them called chlorophyll. It helps the leaf use sunlight to make food for the tree. In fall, the days get shorter and cooler. The tree stops making chlorophyll, and the green fades away. Yellow and orange colors were in the leaf all along, but the green hid them. Now they show. Finally the leaves dry up and fall. The tree rests through winter and grows new leaves in spring.
d What makes leaves green? | Chlorophyll | Sunlight | Cold air
d What does chlorophyll help a leaf do? | Make food from sunlight | Drink water | Fall off the tree
y Why does the green fade in fall? | The tree stops making chlorophyll | Frost paints the leaves | The sun gets too hot
i Where do the yellow and orange colors come from? | They were in the leaf already | They come from the soil | They come from rain
o What happens to the leaves after the new colors show? | They dry up and fall | They turn green again | They grow bigger

= How Bread Rises
Bread dough has a tiny living helper inside it called yeast. Yeast is so small you need a microscope to see it. When yeast is mixed with warm water and a little sugar, it wakes up and starts to eat. As it eats, it gives off a gas. The gas makes bubbles, and the bubbles get trapped in the stretchy dough. That is why dough puffs up to twice its size. In the hot oven, the yeast stops working and the bubbles stay as the little holes you see in a slice of bread.
d What is yeast? | A tiny living thing | A kind of flour | A type of sugar
d What wakes yeast up? | Warm water and a little sugar | A hot oven | Cold milk
y Why does dough puff up? | Gas bubbles get trapped in it | The flour gets wet | The oven pushes it up
i What are the little holes in a slice of bread? | Where the gas bubbles were | Where the yeast lived | Places the knife cut
w A microscope is a tool for | Seeing very small things | Mixing dough | Measuring heat`,
  ],
  [
    'tales4',
    'Tales with a lesson',
    4,
    `= The Crow and the Pitcher
A thirsty crow flew over dry fields for hours, searching for water. At last she spotted a pitcher in a garden. She landed and peered inside. There was water at the bottom, but the neck of the pitcher was narrow and her beak could not reach. She tried to tip the pitcher over, but it was too heavy. The crow did not give up. She looked around and noticed pebbles on the path. One at a time, she dropped them into the pitcher. With every pebble, the water rose a little higher. After many trips, it reached the top, and the crow drank deeply.
y Why couldn't the crow drink at first? | The water was too low to reach | The pitcher was empty | The water was dirty
o What did she try before using pebbles? | Tipping the pitcher over | Flying to a river | Breaking the pitcher
i Why did the water rise? | The pebbles took up space at the bottom | Rain filled the pitcher | The sun warmed the water
w She "peered" inside. Peered means | Looked closely | Jumped | Shouted
m What is the lesson of this tale? | Thinking and patience can solve hard problems | Never drink from a pitcher | Big birds are stronger than small ones

= The Two Goats
Two goats met in the middle of a narrow log that crossed a deep stream. There was not room for them to pass. "Move back," said the first goat. "I was here first." "You move back," said the second. "I am in a hurry." Neither would budge. They lowered their heads and pushed. Both lost their footing and tumbled into the cold water. They climbed out downstream, dripping and shivering. The next week, two other goats met on the same log. One lay down flat, and the other stepped carefully over her. Both reached the far side dry.
d Where did the goats meet? | On a log over a stream | In a field | On a mountain top
w Neither would "budge". Budge means | Move even a little | Speak | Eat
y Why did the first two goats fall in? | They pushed each other | The log broke | The wind blew them off
d How did the other two goats solve the problem? | One lay down so the other could step over | They both turned back | They swam across
m What is the lesson? | Working together beats being stubborn | Goats should not cross streams | The first one there always wins

= The Old Man and the Pear Trees
An old man was planting small pear trees beside the road. A traveler stopped to watch. "Grandfather," he said, "those trees will not give fruit for many years. You may never taste a single pear. Why do you bother?" The old man pressed the soil around a root and smiled. "When I was a boy, I ate pears from trees along this road. I did not plant those trees. Someone planted them for me before I was born. Now I plant for the children who will come after me." The traveler said nothing, but at the next village he bought a sapling of his own.
d What was the old man planting? | Pear trees | Apple trees | Wheat
y Why did the traveler think it was a waste? | The trees would take years to give fruit | The soil was bad | Pears do not taste good
d Who planted the trees the old man ate from as a boy? | Someone before he was born | His father | The traveler
i Why did the traveler buy a sapling? | The old man's words changed his mind | He was hungry | Someone paid him to
w A "sapling" is | A young tree | A kind of pear | A garden tool

= The Lantern Maker's Daughter
Mei's father made paper lanterns, the finest in the town. Mei wanted to make one by herself for the festival. Her first lantern tore. Her second was crooked. Her third caught a drip of glue and stuck to the table. "Mine will never be like yours," she said. Her father opened an old chest. Inside were dozens of lanterns, torn, crooked and lumpy. "These were mine," he said, "when I was your age. I kept every one." Mei looked at them for a long time. Then she picked up a fresh sheet of paper and began her fourth.
d What did Mei want to make? | A lantern | A kite | A paper boat
o What went wrong with her second lantern? | It was crooked | It tore | It stuck to the table
i Why did her father show her the chest? | To show that he made mistakes while learning too | To give her a lantern for the festival | To make her tidy up
i What did Mei decide at the end? | To keep trying | To stop making lanterns | To use one of her father's lanterns
m What is the lesson of this story? | Getting good at something takes many tries | Paper lanterns are hard to sell | Fathers are always right`,
  ],
  [
    'nature4',
    'Science and nature',
    4,
    `= Animals That Sleep Through Winter
Winter is a hard time for many animals. Food is scarce and the cold uses up energy. Some animals solve the problem by hibernating. A hibernating animal is not simply asleep. Its heart slows down and its body cools, so it burns very little energy. A groundhog's heart beats about eighty times a minute in summer but only about five times a minute in winter. Before winter, these animals eat as much as they can and store the extra as fat. Their bodies live on that fat until spring, when food returns and they wake up thin and hungry.
w Food is "scarce" in winter. Scarce means | Hard to find | Frozen | Tasty
d What happens to a hibernating animal's heart? | It slows down | It speeds up | It stops for the winter
y Why do these animals eat so much before winter? | To store fat to live on | Because food tastes better in fall | To grow thicker fur
d About how many times a minute does a groundhog's heart beat in winter? | Five | Eighty | Fifty
m What is the main idea? | Hibernating lets some animals get through winter using little energy | Groundhogs are the sleepiest animals | Winter is the best time to find food

= The Moon's Changing Face
The moon does not make its own light. It shines because sunlight bounces off it. The sun always lights up half of the moon, just as it lights half of Earth. But the moon travels around Earth about once a month, so we see that bright half from different angles. When the moon is between us and the sun, the lit side faces away and we see almost nothing. This is a new moon. About two weeks later, the moon is on the far side of Earth from the sun, and we see the whole lit side. This is a full moon. In between, we see only part of it, such as a thin crescent or a half circle.
y Why does the moon shine? | Sunlight bounces off it | It burns like the sun | Earth's lights reach it
d How long does the moon take to go around Earth? | About a month | About a day | About a year
d What do we call it when we see almost none of the lit side? | A new moon | A full moon | A crescent
i Does the moon really change shape? | No, we just see different amounts of its lit half | Yes, it shrinks and grows | Yes, pieces of it break off
o About how long after a new moon is the full moon? | Two weeks | Two days | Two months

= How Seeds Travel
A plant cannot walk, but its seeds need to get away. If every seed sprouted right under its parent, the young plants would crowd each other and fight for light and water. So plants have ways to send seeds traveling. Dandelion seeds have fluffy parachutes that ride the wind. Maple seeds spin like tiny helicopters. Burrs have little hooks that cling to an animal's fur and drop off far away. Coconuts float across the sea to new beaches. Berries are eaten by birds, and the seeds inside come out later in the birds' droppings, sometimes miles from where they started.
y Why do seeds need to get away from the parent plant? | So young plants do not crowd each other | Because the parent plant is poisonous | To find warmer weather
d How do dandelion seeds travel? | On the wind | On animal fur | By floating on water
d What helps burrs travel? | Little hooks that cling to fur | Wings that spin | A hard shell that floats
d Which seed crosses the sea? | A coconut | A maple seed | A berry
m What is the main idea? | Plants have many ways to spread their seeds | Birds eat too many berries | Dandelions are weeds

= Volcanoes
Deep inside Earth it is hot enough to melt rock. The melted rock is called magma. Magma is lighter than the solid rock around it, so it slowly rises. Sometimes it collects in a chamber below the ground. Pressure builds, like the fizz in a shaken bottle. When the pressure becomes too great, the magma bursts out through an opening in the surface. This is an eruption. Once magma reaches the surface, it is called lava. Lava cools and hardens into new rock. Over many eruptions, layers of hardened lava and ash pile up to form a mountain.
w What is magma? | Melted rock under the ground | A kind of ash | A crack in the earth
y Why does magma rise? | It is lighter than the rock around it | Wind pulls it up | Water pushes it
d What is melted rock called once it reaches the surface? | Lava | Magma | Ash
i Why does the writer mention a shaken bottle? | To help explain how pressure builds up | To show how to make a volcano | To warn about fizzy drinks
d How does a volcano become a mountain? | Layers of lava and ash pile up over many eruptions | The ground folds upward in one day | Rain washes soil into a heap`,
  ],
  [
    'story5',
    'Longer stories',
    5,
    `= The Tide Pool
Kofi had not wanted to come to the coast. His cousins at home were at the fair, and here he was, stuck on a gray beach with his aunt, who studied snails for a living. "Ten minutes," she said, handing him a bucket. "Then we can go." He crouched beside a pool in the rocks, expecting nothing. At first it looked empty. Then a pebble walked. It was a crab the size of his thumbnail. A flower pulled in its petals when his shadow crossed it, and his aunt explained that it was an animal called an anemone. A fish no longer than a matchstick darted under a ledge. Kofi forgot to check the time. When his aunt finally called that the tide was coming in, the sun was low, and his empty bucket lay on its side, forgotten on the rocks. "Same time tomorrow?" he asked.
y Why didn't Kofi want to be at the coast? | His cousins were at the fair without him | He was afraid of the sea | He did not like his aunt
d What was the "pebble" that walked? | A tiny crab | A snail | A fish
w What is an anemone? | A sea animal that looks like a flower | A kind of seaweed | A small fish
i How do you know Kofi's feelings changed? | He lost track of time and asked to come back | He filled his bucket | He said sorry to his aunt
m Which sentence best tells what the story is about? | A boy finds something wonderful where he expected to be bored | A scientist teaches a class about snails | A family gets caught by the tide

= The Bridge Vote
The old footbridge over Miller's Creek was the fastest way to school, and it was falling apart. The town council had two choices: repair it for a small cost, or tear it down and build a wide new road bridge half a mile away. Most adults at the meeting wanted the road bridge. Then eleven-year-old Dana raised her hand. She had counted. Every morning, sixty-three children crossed the footbridge. If it were gone, they would have to walk along the highway, where there was no sidewalk. She held up a map she had drawn, with the route marked in red. The room went quiet. One council member asked to see her numbers. Two weeks later, the council voted to repair the footbridge and to build the road bridge the following year. Dana's map was pinned to the wall of the town hall, where it still hangs.
d What were the council's two choices? | Repair the footbridge or build a new road bridge | Close the school or move it | Build a sidewalk or a highway
d How many children crossed the footbridge each morning? | Sixty-three | Eleven | Thirty-six
y Why would losing the footbridge be dangerous? | Children would walk along a highway with no sidewalk | The creek would flood | The school would be too far to reach
i Why did the room go quiet? | Dana's facts made people think again | Dana was not allowed to speak | The meeting was over
m What does this story show? | Careful facts can change minds, even when a child brings them | Adults always know best | Old bridges should be torn down

= Night Watch
The power went out at nine, just as the storm reached the farm. Ines found the flashlight by feel and went to check on her grandfather, who was already pulling on his boots. "The pump," he said. Without electricity, the pump in the barn would stop, and the low stalls would flood. They carried buckets through the rain. For two hours they bailed water, passing buckets hand to hand. Ines's arms shook. She wanted to stop, but each time she looked up, her grandfather was still working, slower than before but steady. Near midnight the lights flickered on and the pump hummed back to life. Her grandfather sat down on an upturned bucket and laughed until he coughed. "Your grandmother and I did this in 'seventy-four," he said. "She complained less than you." Ines threw a wet glove at him.
y Why was the power cut a problem for the barn? | The pump would stop and the stalls would flood | The animals were afraid of the dark | The doors would not open
d How long did they bail water? | About two hours | All night | Twenty minutes
i Why did Ines keep going even though she was tired? | Her grandfather kept working | She was afraid of getting in trouble | The rain stopped
w To "bail" water means | To scoop it out | To drink it | To freeze it
i What does the ending show about Ines and her grandfather? | They are close and can joke with each other | They are angry at each other | They hardly know each other

= The Wrong Trophy
At the end of the spelling bee, the judge handed the first-place trophy to Marcus. The audience clapped. Marcus smiled for the photo, but his stomach felt tight. In the final round, the judge had asked him to spell "necessary." He had said it with one s. He was sure of it. The judge must have misheard. Elena, who came second, had spelled every one of her words correctly. No one else had noticed. On the walk to the car, his mother asked why he was so quiet. Marcus stopped. Then he turned around, walked back into the hall, and found the judge packing her bag. It took him three tries to get the words out. The judge listened, checked her notes, and was silent for a moment. "That," she said, "was harder than any word on my list." Elena got the trophy. Marcus got a handshake he remembered for the rest of his life.
i Why did Marcus's stomach feel tight? | He knew he had made a mistake that no one caught | He was hungry | He was nervous about the photo
d What mistake had Marcus made? | He spelled "necessary" with one s | He forgot a word | He spoke out of turn
i What did Marcus tell the judge? | That he had spelled his word wrong | That Elena had cheated | That he wanted another turn
i What did the judge mean by "harder than any word on my list"? | Telling the truth took real courage | The spelling words were too easy | Marcus needed harder words next time
m What is the theme of the story? | Being honest matters more than winning | Practice makes perfect | Judges make mistakes`,
  ],
  [
    'history5',
    'History and people',
    5,
    `= The Printing Press
For most of history, books were copied by hand. A single book could take a scribe months to finish, so books were rare and costly, and few people learned to read. Around 1450, a German craftsman named Johannes Gutenberg built a machine that changed this. He made small metal letters that could be arranged into words, coated with ink, and pressed onto paper. The letters could then be rearranged for the next page. His press could print hundreds of pages in the time it took a scribe to copy a few. Books became cheaper. Within fifty years, millions of them had been printed in Europe. As more people could afford books, more people learned to read, and new ideas in science and religion spread faster than ever before.
y Why were books rare before the printing press? | Each one was copied by hand, which took months | Paper had not been invented | Reading was against the law
d Who built the printing press around 1450? | Johannes Gutenberg | A scribe | A king of Germany
d What was special about his metal letters? | They could be rearranged and used again | They were made of gold | They never needed ink
w A "scribe" was a person who | Copied books by hand | Sold paper | Built machines
m What was the most important effect of the press? | Books became cheap, so reading and ideas spread | Scribes became rich | Metal became more useful than paper

= The Great Wall
The Great Wall of China is not one wall but many, built by different rulers over about two thousand years. The first long sections were joined together more than 2,200 years ago to guard the northern border against raiders on horseback. Later rulers repaired and extended it. Most of the brick and stone wall that visitors walk on today was built much later, during the Ming dynasty, between about 1400 and 1600. Workers included soldiers, farmers and prisoners. They carried materials up steep mountains, often by hand. Watchtowers stood along the wall, and guards used smoke by day and fire by night to send warnings quickly from tower to tower. All its sections together stretch for thousands of miles. It is often said that the wall can be seen from the moon, but astronauts report that this is not true.
y Why was the wall first built? | To guard the northern border against raiders | To mark a road for traders | To hold back floods
i Why does the writer say it is "not one wall but many"? | Different rulers built sections at different times | It was knocked down many times | Each city has a copy
d When was most of the wall that visitors see today built? | During the Ming dynasty | More than 2,200 years ago | In the last hundred years
d How did guards send warnings? | With smoke by day and fire by night | With drums and horns | With riders on horseback
i What does the last sentence tell you? | A well-known claim about the wall is false | Astronauts have walked on the wall | The wall is easy to see from space

= Marie Curie
Marie Curie was born in Poland in 1867, at a time when women there were not allowed to attend university. She studied in secret, saved money by working as a tutor, and at twenty-four moved to Paris to study physics. She was often so poor that she fainted from hunger, yet she finished first in her class. Working with her husband Pierre in a leaky shed, she studied rocks that gave off invisible rays. She named this effect radioactivity and discovered two new elements, polonium and radium. In 1903 she became the first woman to win a Nobel Prize, and in 1911 she won a second, in a different science. During the First World War, she built X-ray trucks and drove them to the front so doctors could find bullets in wounded soldiers. No one then understood that the rays she worked with were dangerous, and years of handling them harmed her health.
y Why did Marie Curie study in secret in Poland? | Women were not allowed to attend university there | She could not pay for school | Her family did not approve
d What did she discover? | Two new elements, polonium and radium | The first X-ray truck | A cure for hunger
d What was unusual about her Nobel Prizes? | She won two, in different sciences | She shared them with a king | She refused them
y Why did she build X-ray trucks? | So doctors could find bullets in wounded soldiers | To carry radium safely | To teach physics in villages
m Which sentence best sums her up? | She overcame hard conditions to make great discoveries and help others | She became rich from her inventions | She was lucky to have a fine laboratory

= The First Flight
On a cold, windy morning in December 1903, two brothers from Ohio carried a strange machine onto the sand near Kitty Hawk, North Carolina. Orville and Wilbur Wright owned a bicycle shop, and neither had finished high school. Others had tried to build flying machines with more money and bigger engines, and had failed. The brothers believed the real problem was not power but control. They had watched how birds tilt their wings to turn, and for three years they tested kites and gliders, more than a thousand flights in all, to learn how to steer. That morning Orville lay flat on the lower wing and the engine started. The machine lifted off and flew for twelve seconds, covering 120 feet, less than the length of a modern airliner. They flew three more times that day. The longest flight, by Wilbur, lasted fifty-nine seconds. Only five people were there to see it.
d What work did the Wright brothers do? | They owned a bicycle shop | They were army pilots | They taught at a college
d What did the brothers think was the real problem of flight? | Control | Power | Money
i Why did they test so many kites and gliders? | To learn how to steer a flying machine | To sell them in their shop | To find the windiest beach
d How long did the first flight last? | Twelve seconds | Fifty-nine seconds | Three minutes
i What does the text suggest about why they succeeded? | Patient testing mattered more than money or big engines | They had the largest engine | They were lucky with the weather`,
  ],
];

const pick = (r, list) => list[Math.floor(r() * list.length)];
const shuffle = (r, list) => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const slug = s =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
const isQ = line => /^[dowyim] /.test(line);
function parse(rungId, block) {
  const lines = block.split('\n');
  const title = lines[0].slice(2);
  return {
    id: `${rungId}-${slug(title)}`,
    title,
    text: lines
      .slice(1)
      .filter(l => !isQ(l))
      .join(' '),
    qs: lines.filter(isQ).map(l => {
      const [q, a, ...wrong] = l
        .slice(2)
        .split(' | ')
        .map(s => s.trim());
      return { kind: l[0], q, a, wrong };
    }),
  };
}
// one question as the lesson box wants it: the passage rides along and the choices come in a new order
const ask = (p, x, r) => ({
  q: x.q,
  a: x.a,
  choices: shuffle(r, [x.a, ...x.wrong]),
  how: [HINTS[x.kind], 'Read the text again slowly before you choose.'],
  title: p.title,
  text: p.text,
  pid: p.id,
});

export const READING = RUNGS.map(([id, n, grade, text]) => {
  const passages = text.split('\n\n').map(b => parse(id, b));
  return {
    id,
    n,
    grade,
    passages,
    // one question from anywhere on the rung
    gen: r => {
      const p = pick(r, passages);
      return ask(p, pick(r, p.qs), r);
    },
    // a passage to read next: one not in `seen` (ids, oldest first) if there is one, else the longest unseen
    pick: (r, seen = []) => {
      const fresh = passages.filter(p => !seen.includes(p.id));
      if (fresh.length) return pick(r, fresh).id;
      return [...passages].sort((a, b) => seen.lastIndexOf(a.id) - seen.lastIndexOf(b.id))[0].id;
    },
    // every question on one passage, in a new order
    from: (pid, r) => {
      const p = passages.find(x => x.id === pid) || passages[0];
      return shuffle(r, p.qs).map(x => ask(p, x, r));
    },
  };
});
