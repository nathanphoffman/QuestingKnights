# Questing Knights: Draft Plan (working title)

Reference only. This is the game brief as given, with open questions collected in one place and notes on how it maps to the current code. Nothing here is built unless the "Where the code is today" section says so.

## Premise
A cooperative Arthurian adventure that combines Mage Knight's tactical card combat with Parks' shared-path movement. The fellowship travels the Quest across a mythic Britain, fighting legendary beasts, recruiting companions and earning renown, so that they may be deemed worthy of the Grail. The Quest is a series of maps. Each map ends in a Great Deed.

**Tone:** punishing, contemplative, a journey of attrition. Card art in the style of an illuminated manuscript, with bestiary-style symbolic illustrations.

## Players and heroes
- Each player controls a duo of legendary figures (e.g. Tristan and Isolde, Merlin and Nimue).
- Each figure contributes a fixed 15-card packet. The two packets are shuffled into one 30-card deck. No deck-building.
- Each figure has one Ultimate card in its packet.
- Each player has two pawns, one per figure, both drawing from the shared deck and hand.

## Cards
Types: **Move, Attack, Block, Command, Recover.** Base values are usually 2 to 4.

- **Sideways play:** any card counts as 1 of any type except Recover. Every card can be played sideways, including Recover cards and Wounds (a Recover card played sideways counts as 1 Move, say, never as Recover).
- **Powered play:** spend 1 matching Loot to use the card's stronger lower-half effect. One Loot per card, no more.

### Loot
Five types. A player carries at most 5 in total. Loot carries over between maps.

| Loot | Colour / emblem | Powers |
|---|---|---|
| Albion | white, pebble | Block |
| Camlann | red, talon | Attack |
| Celyddon | green, leaf (name tentative) | Move |
| Camelot | gold, coin | Command |
| Avalon | blue, droplet | Recover |

## The Quest (movement)
- Tiles are laid out as a path, left to right. Knights only move forward.
- **Movement cost:** moving a knight costs **1 for every space you skip over, plus the Move cost of the tile you land on.** So landing on a cost 5 tile three spaces ahead costs 2 + 5 = 7 Move, and a tile of cost 0 one space ahead costs nothing. This makes Move cards worth more.
- **Paying for a move:** you play cards into the Move bar and they add up (a Move card counts what it says; any other card played sideways counts as 1). The tiles you can afford light up and the rest are greyed out, updating as you add or take back cards. You drag a knight onto a lit tile, then confirm to lock it in. Confirming uses up the cards played; any Move left over is lost.
- **Turn order (as in Parks):** the knight furthest back always moves next, and its owner takes the turn. Only that knight can be moved. Knights move many times. At the start everyone is on the start tile and turns go in seat order: each player's first knight, then each player's second.
- **One knight per tile:** a tile with a knight on it is blocked for everyone else. The start tile and the end tile can hold any number. So ties for "furthest back" only happen on the start tile.
- **A turn has five phases: Move, then Action, then Recover, then Discard, then Redraw (which ends the turn).**
  - **Move:** your knights are locked until you choose how to move: play cards, or click Wander. There are three kinds.
    - **Paid move:** you pay with the cards played (above). The cards go to your discard pile.
    - **Wander** (name provisional): you click a Wander button (only possible with no cards played). The knight can then go to any open tile ahead, however far, for nothing. It takes up the tile (blocking it), but only collects the random token there. It takes no tile action, so no resource, Town, fight and so on. The Confirm button says Confirm Wander and the bar warns what is given up. This is also the way out when you can't afford any move.
    - **The end tile:** free from anywhere. You get there by choosing Wander, since it is a free move, not a paid one. No cards are used.
  - **Action:** you take what is on the tile (for now: collect Loot). On the end tile the action is a full reshuffle: your hand, discard pile and deck are shuffled together and you draw a new hand of 5. You then can't help with the other end tile actions (the Great Deeds) as you've already finished. Knights on the end tile never move again.
  - **Recover:** you may play Recover cards into the bar (only Recover cards; a card played sideways can't be Recover). Their values add up, and you spend them one way: **Draw** that many cards, or **Remove wounds** (from your hand first, then the discard pile) that many times, sending them to the shared Scar pile. Remove wounds is greyed out when you have no wounds. Or **Skip**. The cards played are discarded. Once per turn.
  - **Discard:** you may discard any cards you like from your hand (none is fine).
  - **Redraw:** you draw back up to 5 and the turn ends.
- **OPEN:** what happens when all knights are on the end tile (the Great Deeds, see below). Until then nobody has a turn.
- What each tile's action does is **OPEN** in places (see Sites). For now the only action is collecting Loot.
- **Tile costs:** every biome has its own four numbers, inside its tier's range (easy 0 to 3, middling 1 to 4, ultra 2 to 5). A cost of 0 means the tile only costs the distance to it. What the tile holds picks the number:

| Tier | Biome | Secondary resource | Primary resource | Town, Village, Castle | Fights, Witch Tower |
|---|---|---|---|---|---|
| Easy | Road | 0 | 0 | 1 | 2 |
| Easy | Plains | 0 | 1 | 1 | 2 |
| Easy | Coast | 0 | 1 | 2 | 2 |
| Easy | Hills | 1 | 1 | 2 | 3 |
| Easy | Forest | 1 | 2 | 2 | 3 |
| Middling | Desert | 1 | 2 | 2 | 4 |
| Middling | Swamp | 1 | 2 | 3 | 3 |
| Middling | Mountains | 2 | 3 | 3 | 4 |
| Ultra | Wasteland | 2 | 2 | 3 | 5 |
| Ultra | Tundra | 2 | 3 | 4 | 5 |

- Each biome has a primary and a secondary Loot colour (see Biomes below).
- The cost shows in the top right of each board tile.
- **Resource tokens:** every board tile gets one random Loot token at setup, shown in the top left of the tile. The knight that lands there first collects it automatically, whether it paid for the move or wandered. Once taken, it is gone.
- **Resource tiles:** landing on a resource tile with a paid move also gives that tile's own Loot (the biome's primary or secondary), every time someone lands. So a resource tile can give two Loot: its own, plus the random token if nobody has taken it yet. A wander only takes the token.
- A player carries at most 5 Loot in total. Anything over that is lost (a choice of what to keep is **OPEN**).
- Nothing blocks the path: a knight can move past any tile, even one with another knight on it, but it can't land on an occupied tile (see One knight per tile). Dangers no longer block the way.

### Biomes
Each Loot colour is the primary of exactly one biome and the secondary of exactly one biome in each group (easy, and middling plus ultra).

| Tier | Biome | Primary | Secondary |
|---|---|---|---|
| Easy | Road | Camelot (gold, Command) | Celyddon (green, Move) |
| Easy | Plains | Celyddon (green, Move) | Camelot (gold, Command) |
| Easy | Hills | Albion (white, Block) | Camlann (red, Attack) |
| Easy | Forest | Camlann (red, Attack) | Avalon (blue, Recover) |
| Easy | Coast | Avalon (blue, Recover) | Albion (white, Block) |
| Middling | Desert | Camelot (gold, Command) | Camlann (red, Attack) |
| Middling | Mountains | Albion (white, Block) | Camelot (gold, Command) |
| Middling | Swamp | Celyddon (green, Move) | Avalon (blue, Recover) |
| Ultra | Tundra | Avalon (blue, Recover) | Albion (white, Block) |
| Ultra | Wasteland | Camlann (red, Attack) | Celyddon (green, Move) |

**Path map:** when the game starts, roll 3 different easy biomes then 2 different hard ones (middling or ultra), in that order. The map shows overlapping pairs, so Plains, Hills, Forest, Swamp, Wasteland gives Plains & Hills, Hills & Forest, Forest & Swamp, Swamp & Wasteland. Each tile shows each biome's primary Loot big on top and its secondary small below.

**Board:** at setup, take the first two biomes of the path and lay out 6 tiles of each in random order, then remove 1 tile at random, leaving 11. Then remove 2 more tiles at random for every empty seat (the game is for 1 to 5 players), but never go below 4 tiles. So 5 players play on 11 tiles, 4 on 9, 3 on 7, 2 on 5, and 1 on 4. A start tile (a campfire) sits before them, with 2 knight pawns per player, and an ending tile (a castle, the Great Deed) sits after them. 

**Great Deeds:** the ending tile always offers the same four options. When everyone has reached it, the players decide together who does which; it is the one team part of the game. `Day` is how far along the Quest the fellowship is (1 at this stage).
- **Fight monsters** by monster level ("lvl"), by day: Day 1 is 1+2, Day 2 is 1+2+3, Day 3 is 1+1+2+2+3, Day 4 is 1+1+2+2+3+3. (Past Day 4 the screen repeats Day 4; what really happens is **OPEN**.)
- **Offering:** 5 x Day random resources
- **Events:** 2 x Day events (my reading of "2 Events / Day #"; confirm)
- **Rest:** a free deck reshuffle

How a team picks and resolves these is **OPEN** (question 7).

## Sites
Each biome has 6 tiles: 2 show its primary resource, 1 its secondary resource, and 3 are sites. (Some tiles are removed at setup, see Board above.)

**Visiting a tile:** you draw what is there, like anything else. As I understand it this is true of every tile; the exact rules per tile type are **OPEN**.

**Site types** (tiles show a generic icon, not a name):
- **Town:** grants 2 Recover. The tile shows "2" with the Recover symbol (the goblet, as on Recover cards). Other details **OPEN**.
- **Village:** where you hire companions (recruited with Command). The tile shows the Command crown, an arrow, the Companions deck card and a "1": 1 companion card can be hired here. Costs **OPEN**.
- **Castle:** also a place to hire companions, but more: the Command crown, an arrow, the Companions deck card and a "3" (up to 3 companion cards). Castle names such as Respite and Errand, and anything else a castle does, are **OPEN**.
- **Witch Tower:** details **OPEN**.
- **Citizens fight:** foes from the Citizens deck (bandits and the like), found overland. Shown with that deck's card icon (a masked, hooded face, on a brown card).
- **Hollows fight:** foes from the Hollows deck: ghosts, hollow armour and other weird, undead things. Shown with that deck's card icon (a skull with glowing eyes, on a purple card).
- **Beast fight:** foes from the Beasts deck, the highest tier (like the Red Dragon). Only in harsh biomes. Shown with that deck's card icon (thin, scratchy claw marks, on a red card).
- **Delves:** monsters are hidden. The first visitor reveals them and they stay face up afterwards. Fleeing costs 1 renown per monster left undefeated. Whether fight sites work this way is **OPEN**.
- Monsters come printed with their site.
- **Events:** you draw one when you visit a location. They are interactions with locals that can turn sour, and can be answered with various symbols, including Command. Which symbols, and what "turning sour" costs, is **OPEN**.

There are no Inns.

**Suggested sites for each biome's 3 site tiles:**

| Biome | Site 1 | Site 2 | Site 3 |
|---|---|---|---|
| Road | Village | Citizens fight | Town |
| Plains | Town | Village | Citizens fight |
| Hills | Castle | Hollows fight | Citizens fight |
| Forest | Citizens fight | Town | Hollows fight |
| Coast | Village | Citizens fight | Castle |
| Desert | Town | Hollows fight | Citizens fight |
| Mountains | Castle | Beast fight | Town |
| Swamp | Witch Tower | Hollows fight | Village |
| Tundra | Beast fight | Village | Town |
| Wasteland | Castle | Beast fight | Witch Tower |

**On the board:** each tile shows one icon. A resource tile shows its biome's primary or secondary Loot. A site tile shows that site's icon: a goblet with 2 for a Town, the Command crown, an arrow, the Companions deck card and 1 for a Village, the same with 3 for a Castle, 2 Hollows cards, an arrow and an artifact for a Witch Tower, and the deck's card icon for fights.

Fewer fights early lets players reach the end with fewer wounds, but with less Loot and Renown from monsters. That trade-off is intended.

## Combat (draft, not built)
- Attack and Block have an element: Physical, Fire or Ice.
- A monster's Armour and Attack can carry **multipliers** by element, shown as ×2 or ÷2 (never + or -). They apply to what **you** use: ×2 means your points of that element count double, ÷2 means they count half. An element not shown counts as normal.
  - Armour multipliers apply to your Attack; Attack multipliers apply to your Block.
- **Combos:** each element is multiplied on its own, then added up. Multipliers are ratios, so mixed damage is easy to split. Against ×2 Ice, 2 Ice + 8 Physical = 4 + 8 = 12.
- **The Red Dragon** (a fire creature): Armour ÷2 Fire, ×2 Ice. Attack ÷2 Fire, ×2 Ice.
- Halves round down (each element is added up first, then multiplied).
- A card played sideways is 1 Physical Attack or Block.

### A fight (built)
1. A **paid** move onto a Citizens, Hollows or Beasts tile draws 1 random monster from that deck. A wander does not fight.
2. **Block:** play cards. If Block is less than the monster's Attack, take 1 wound into your hand (Brutal: 2). Swift attacks twice, so each attack needs blocking.
3. **Attack:** if Attack reaches the Armour you win its Renown and that many random Loot. Otherwise you flee and lose Renown.

Then the turn goes on to Recover. Not built: Relics, powered play, the end tile's Fight monsters deed.

### Towns, Villages and Castles (built)
Only a **paid** move uses them.
- **Event first:** each visit draws an event. Pick one of its symbols and play enough of it (sideways counts 1) for the reward; otherwise it turns sour (wounds, lost Renown or lost Loot). Then the tile's own action follows.
- **Town:** a free 2 Recover (draw 2 or remove 2 wounds) before the Recover phase, so Recover cards drawn there can be played that turn.
- **Village / Castle:** 1 / 3 random companions are offered. Hire any by paying their total cost in Command.
- **Witch Tower:** fight 2 Hollows monsters in a row. Beat both to claim an **artifact**; fleeing ends the visit.
- **Artifacts:** very strong cards with their own look, shuffled into your draw pile when won. Each exists once.
- **Companions:** one ability each, usable once per map (4 maps are planned; only 1 is built). No sideways play.

## Hand and deck
- Hand size: 5.
- **Discard and redraw:** at the end of your turn you may discard any cards you like, then you draw back up to 5. If you somehow have more than 5 (for example after a Recover draw) you simply don't draw. The deck never reshuffles on its own, so once it runs out your hand gets smaller until a reshuffle (the end tile or the Rest Great Deed).
- The deck never resets on its own, not even between maps.

## Recover
- One Recover action per turn. Pool every Recover card committed, then spend the points.
- 1 point = remove 1 wound, draw 1 card, or ready 1 exhausted unit or skill.
- Recover cards drawn during that action cannot be used until a later turn.

## Wounds, scars and falling
- Wounds are dead cards that clog the hand.
- At the start of your turn you may move any wounds from your hand to the shared Scar pile. You do not draw replacements until the end of your turn.
- Five wounds in hand: the hero falls. All five go to the Scar pile and the turn is lost. Further fall penalties (e.g. pawn moved to the back): **OPEN**.
- Every 5 scars costs the fellowship 1 renown at the end of the game.
- At the end of the game, every wound still in hands and decks becomes a scar.

## Companions
Companions are units you hire. They come from one Companions deck (a single deck, not tiered). Recruited with Command at Villages (1 card) and Castles (up to 3 cards). The deck's card icon is a blue card with a shield under the Command crown. Costs, abilities and readying: **OPEN**.

## Winning
The fellowship wins if its total renown meets the target for its player count. The renown table and any outright loss conditions are **OPEN**.

---

## Open questions (collected)
1. What the Great Deed phase looks like once every knight is on the end tile, and what to call the free move (provisionally "Wander"; ideas were Errantry, Roam, Scout, Forage).
2. The rules for Towns, Villages, Castles (Respite, Errand), the Witch Tower and fight sites, and the Hollows deck's rules.
3. Companions: costs, abilities, readying.
4. Fall penalties beyond losing the turn (e.g. pawn moved to the back).
5. Renown target per player count, and any outright loss conditions.
6. Celyddon's name is tentative.
7. Number of maps in a Quest, and what a "Great Deed" is mechanically.
8. Whether the tile costs above are final.
9. Events: which symbols answer them, and what turning sour costs.
10. Whether the path map's 5 biomes are one map or the whole Quest (see question 7).

## Where the code is today
Built so far (see the repo):

- Login, a database, and a lobby where each player chooses 2 heroes (1 to 5 players), with live updates.
- A game screen with a path map across the top, a board of tiles (resource and site tiles with their icons, Move costs and tokens), a start tile (a campfire) with each player's knights, and an ending tile listing the four Great Deeds.
- Each player has their own shuffled deck of the 7 sample cards: 5 in hand, the rest to draw, and a discard pile. The hand has drag-to-reorder and hold-Shift full-screen view.
- A turn on the server: Move (paid, or Wander, or the free end tile), then Action (collect Loot, or the reshuffle at the end tile), then Discard, then Redraw. Moves cost 1 per space skipped plus the tile's cost, tiles light up as Move cards are played, the knight furthest back moves next, and one knight per tile.
- A resource pool showing the Loot you carry (at most 5).
- Card templates for action cards (standard, hybrid, Ultimate, Wound) and one monster card (the Red Dragon). Icons for the four decks (Citizens, Hollows, Beasts, Companions) and for the Town, Village, Castle and Witch Tower sites.

Not built: powered card play, falling at 5 wounds, multiple maps, the Great Deeds, scoring, and the real 30-card decks from hero packets.

## Rough implications for the codebase (suggestions, not decisions)
- **Game state lives on the server.** Hand, deck, discard, wounds, Loot, pawn positions and the Scar pile should be server-owned so players cannot cheat. Clients send intents ("play this card sideways", "move pawn 2 to space 5") and receive the new state.
- **Real-time updates:** the SignalR hub already exists as an empty placeholder and is the natural channel for turn changes and other players' moves.
- **Shared deck per player:** the 30-card deck is built from two 15-card packets, so packets should be data (a Packet has 15 cards, one of them an Ultimate), and a player's deck is an ordered list of card instances. The current `ActionCard` rows are card definitions; the game will also need per-game card instances.
- **Turn order from positions:** "rearmost pawn goes next" is derived from pawn positions. Knights can't share a board tile, so ties only happen on the start tile, where seat order decides. This is done.
- **Sites and monsters as data:** the Red Dragon card already carries Armour, Attack, Renown, Loot, Relics and Flee. Fight sites and Towns can follow the same pattern, with the rules text kept as data and the behaviour in code.
- **Rules before UI:** most of the open questions affect data shape (sites, companions, Great Deeds). Settling those before building the map and turn flow avoids reworking tables.

## Suggested order of work (for discussion)
Done: per-player deck, draw, discard and the end-of-turn redraw; a game object holding shared state with live updates; the path and pawns with costs, turn order and Loot tokens.

Next:
1. Wounds and scars, powered card play with Loot, and real decks built from hero packets.
2. Sites, starting with fight sites (monster combat), Towns and Villages.
3. Recover and falling.
4. The Great Deeds on the end tile, once their rules are settled.
5. Companions, events, scoring and end-of-game once their rules are settled.
