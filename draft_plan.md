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
- Sites are laid out as a path. The rearmost pawn always takes the next turn. Ties: **OPEN**.
- On your turn, move one pawn forward to any space by paying that space's Move cost, then take that space's action.
- Spaces cost more in harsher biomes (three costs per biome):
  - Easy (Road, Plains, Hills, Forest, Coast): 1, 2, 5
  - Middling (Desert, Mountains, Swamp): 2, 4, 7
  - Ultra (Tundra, Wasteland): 3, 5, 10 at most
- Each biome has a primary and a secondary Loot colour (see Biomes below).
- A space no one has visited yet carries a free Loot for the first visitor.
- Dangers block the path until cleared. They are never placed on a biome's steepest space.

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

**Board:** at setup, take the first two biomes of the path and lay out 5 tiles of each in random order, then remove 1 tile at random, leaving 9. Then remove 2 more tiles at random for every empty seat (the game is for 1 to 5 players), but never go below 4 tiles. So 5 players play on 9 tiles, 4 on 7, 3 on 5, and 2 or 1 on 4. A start tile (a campfire) sits before them, with 2 knight pawns per player, and an ending tile (a castle, the Great Deed) sits after them. 

**Great Deeds:** the ending tile always offers the same four options. When everyone has reached it, the players decide together who does which; it is the one team part of the game. `Day` is how far along the Quest the fellowship is (1 at this stage).
- **Fight monsters** by monster level ("lvl"), by day: Day 1 is 1+2, Day 2 is 1+2+3, Day 3 is 1+1+2+2+3, Day 4 is 1+1+2+2+3+3. (Past Day 4 the screen repeats Day 4; what really happens is **OPEN**.)
- **Offering:** 5 x Day random resources
- **Events:** 2 x Day events (my reading of "2 Events / Day #"; confirm)
- **Rest:** a free deck reshuffle

How a team picks and resolves these is **OPEN** (question 7).

## Sites
Full list **OPEN**.

- **Delves:** monsters are hidden. The first visitor reveals them and they stay face up afterwards. Fleeing costs 1 renown per monster left undefeated.
- **Inns:** discard your hand and redraw for free.
- **Healing towns, castles (e.g. Respite, Errand), the Witch Tower:** details **OPEN**.
- Monsters come printed with their site.

## Hand and deck
- Hand size: 5.
- At the end of your turn you may discard any number of cards for free, then draw back up to 5.
- The deck never resets on its own, not even between maps.
- **Press On:** at any time outside your own turn, shuffle your hand, discard pile and deck together with 1 new wound, then draw 5. You cannot keep any cards.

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
Recruited with Command. Costs, abilities and readying: **OPEN**.

## Winning
The fellowship wins if its total renown meets the target for its player count. The renown table and any outright loss conditions are **OPEN**.

---

## Open questions (collected)
1. Turn-order ties when pawns share the rearmost position.
2. The full list of sites, and the rules for healing towns, castles (Respite, Errand) and the Witch Tower.
3. Companions: costs, abilities, readying.
4. Fall penalties beyond losing the turn (e.g. pawn moved to the back).
5. Renown target per player count, and any outright loss conditions.
6. Celyddon's name is tentative.
7. Number of maps in a Quest, and what a "Great Deed" is mechanically.
8. Spaces per biome beyond the three costs listed, and how Dangers are placed.
9. Whether the path map's 5 biomes are one map or the whole Quest (see question 7).

## Where the code is today
Built so far (see the repo):

- Login, a database, and a hand of cards on screen with drag-to-reorder and hold-Shift full-screen view.
- A path map under the header when a game starts, showing the biome pairs and their Loot colours. Nothing is playable on it yet.
- A card template for action cards (standard, hybrid, Ultimate, Wound) and one monster card (the Red Dragon).
- The hand is **5 random cards from 7 sample cards**. It is not yet drawn from a real 30-card deck.

Not built: decks and discards, turns, pawns on the map, Loot, combat, Recover, wounds and scars, companions, scoring, rooms or multiplayer.

## Rough implications for the codebase (suggestions, not decisions)
- **Game state lives on the server.** Hand, deck, discard, wounds, Loot, pawn positions and the Scar pile should be server-owned so players cannot cheat. Clients send intents ("play this card sideways", "move pawn 2 to space 5") and receive the new state.
- **Real-time updates:** the SignalR hub already exists as an empty placeholder and is the natural channel for turn changes and other players' moves.
- **Shared deck per player:** the 30-card deck is built from two 15-card packets, so packets should be data (a Packet has 15 cards, one of them an Ultimate), and a player's deck is an ordered list of card instances. The current `ActionCard` rows are card definitions; the game will also need per-game card instances.
- **Turn order from positions:** "rearmost pawn goes next" is derived from pawn positions, so it needs a deterministic rule for ties (open question 1).
- **Sites and monsters as data:** the Red Dragon card already carries Armour, Attack, Renown, Loot, Relics and Flee. Delves and Inns can follow the same pattern, with the rules text kept as data and the behaviour in code.
- **Rules before UI:** most of the open questions affect data shape (sites, companions, Great Deeds). Settling those before building the map and turn flow avoids reworking tables.

## Suggested order of work (for discussion)
1. Per-player deck, draw, discard, end-of-turn redraw to 5, and the wound/scar mechanics. These need no map.
2. A room or game object that holds the shared state, with a second player joining over SignalR.
3. The path and pawns: costs, turn order, first-visit Loot.
4. Sites, starting with Delves (monster combat) and Inns.
5. Recover, Press On and falling.
6. Companions, scoring and end-of-game once their rules are settled.
