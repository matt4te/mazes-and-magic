// "How to play" text, opened from the title screen and the pause menus.
// Keep this in step with the game: when a mechanic is added or changed, update it here.

import { BONUS, BONUS_FLOORS } from './bonus';
import { SPIRITS } from './spirit';
import { CHEST_FROM, CURSES } from './chest';
import { HOARD_MS, SACK_GOLD } from './hoard';
import { LAST_FLOOR, POTION_HIT, POTION_TURNS } from './battle';
import { deedInfo } from './deeds';
import { FRIENDS, friendInfo, rescued } from './friend';
import { FUSIONS, fusedMaze, TINKER_RANK } from './fusion';
import { deedHeroes, firstHeroes, heroInfo } from './heroes';
import { DEEP_RUNES, RUNES } from './runes';
import { heroTaught } from './remembered';
import { MAX_RANK, pairInfo, PAIRS, spellInfo, TRIO_RANK, TRIOS } from './spells';
import { ARENA_SPELLS } from './arena';
import { knows, KnowKey, metAnyBoss, metFuser, seenAny } from './seen';
import { CALLINGS } from './calling';
import { RELICS } from './relics';
import { askedCards, store } from './store';
import { FORK_FROM } from './fork';
import { RELIC_PRICE, MYSTERY_GOLD, MYSTERY_PRICE, STOLEN_CURSE, STRANGE } from './strange';
import { PRIZES } from './vault';

export type HelpIcon =
  | { sprite: string } // a texture key from src/sprites.ts ('hero' means the selected hero, 'glass' its reflection)
  | { dot: number }; // a coloured dot

/** An entry shows once you know its `id` (src/seen.ts), and is new until you've read it. `when` decides for text that goes with others,
 *  and is never new. With neither, it always shows. `secret`: nothing may hint that it's there. */
export type HelpLine = {
  id?: KnowKey;
  when?: () => boolean;
  secret?: boolean;
  icon: HelpIcon;
  label: string;
  color: string;
  text: string;
  indent?: boolean;
  header?: string; // a heading above it
};

/** A page of text in one place of the menu. `icon` is a sprite, as in HelpIcon. */
export type HelpTopic = { name: string; icon: string; lines: () => HelpLine[] };
export type HelpSection = { name: string; icon: string; about?: string; topics: HelpTopic[] };

const FIRST: KnowKey[] = ['spell:blast', 'spell:reveal', 'spell:blink', 'spell:freeze', 'spell:ward', 'spell:banish']; // these have no heading
const WARES: KnowKey[] = ['ware:brew', 'ware:watch', 'ware:kit'];

const FOOD_LINES: HelpLine[] = [
  { icon: { sprite: 'bread' }, label: 'Bread', color: '#f0b768', text: 'A heart refill by another name. Tap it in the bag to eat it. The trader doesn\'t sell it.', indent: true },
  { icon: { sprite: 'potato' }, label: 'Potato', color: '#e6c184', text: 'The same, with butter.', indent: true },
];
/** What each of the first heroes does, then those who came for a deed, then how the ones you've rescued play. Before that, nothing in the help may hint at them. */
const heroLines = (): HelpLine[] => [
  ...firstHeroes().map((h) => ({ icon: { sprite: h }, label: heroInfo(h).name, color: heroInfo(h).text, text: heroInfo(h).perk })),
  ...deedHeroes().flatMap((h): HelpLine[] => [{ id: `hero:${h}`, icon: { sprite: h }, label: deedInfo(h).name, color: deedInfo(h).text, text: deedInfo(h).note ?? deedInfo(h).perk }, ...(h === 'sasha' ? FOOD_LINES : [])]),
  ...FRIENDS.filter((f) => rescued().includes(f)).map((f, i): HelpLine => ({ id: `hero:${f}`, header: i ? undefined : 'Heroes you rescued', icon: { sprite: f }, label: friendInfo(f).name, color: friendInfo(f).text, text: friendInfo(f).note })),
];

// Section, then topic, then its lines. src/helpPage.ts draws it and splits a long topic into pages by itself.
// `about` fits one line, and names nothing you may not have met. Without one, it's the topics that show.
// At most 7 topics fit a section's screen (7 sections, too). Whatever you can come across needs an `id`.
export const HELP: HelpSection[] = [
  {
    name: 'The basics',
    icon: 'door',
    about: 'Moving, hearts, levels, saving',
    topics: [
      {
        name: 'Moving and the exit',
        icon: 'hero',
        lines: () => [
          { icon: { sprite: 'hero' }, label: 'Move', color: '#e9d8ff', text: 'Swipe to glide until you hit a wall. Keep your finger down to run on around corners, until there\'s a choice to make or something in view. Lift it to stop at the next corner. Each corner counts as a swipe.' },
          { icon: { sprite: 'door' }, label: 'Goal', color: '#e9d8ff', text: 'Find the exit door hidden in the fog. You always stop in front of it: swipe once more, then tap Go down. Each one leads deeper down, and from floor 2 there can be more than one way to it. Clear all 24 floors to win.' },
          { icon: { sprite: 'door' }, id: 'thing:fork', label: 'Fork in the stairs', color: '#e9d8ff', text: `From floor ${FORK_FROM}, the stairs split once every three floors. Each door hints at what's behind it, and a hint never lies. The door you leave is gone for good. A ladder skips the fork.` },
        ],
      },
      {
        name: 'Hearts and torches',
        icon: 'heart',
        lines: () => [
          { icon: { sprite: 'heart' }, label: 'Hearts', color: '#ff8a9a', text: '+1 for each floor cleared, up to 3 (more with upgrades). Lose them all and your run is over.' },
          { icon: { sprite: 'torch' }, label: 'Torches', color: '#ffb347', text: 'Grab one to see farther for 15 swipes, even through smoke.' },
        ],
      },
      {
        name: 'Leveling up',
        icon: 'book',
        lines: () => [
          { icon: { sprite: 'campfire' }, id: 'perk:breather', label: 'Breather', color: '#ffb347', text: 'An upgrade. Beating a boss gives back 1 more heart, or all of them once you\'ve bought it twice.' },
          { icon: { dot: 0xffd166 }, label: 'Leveling up', color: '#ffd166', text: 'Enemies and cleared floors give XP. Each level, pick a card: upgrade a spell, or swap one for a new spell.' },
        ],
      },
      {
        name: 'Difficulty',
        icon: 'skull',
        lines: () => [
          { icon: { dot: 0x4fd69c }, label: 'Difficulty', color: '#7ff0bf', text: 'Pick a level in Settings, on the title screen. A run keeps the one it began on. Chilling gives you 2 more hearts, 2 back for each floor, more time after a hit and a longer view, with fewer monsters, weaker bosses, ogres that cost 1 heart, and three quarters of the shards.' },
        ],
      },
      {
        name: 'Saving and sound',
        icon: 'bell',
        lines: () => [
          { icon: { sprite: 'door' }, label: 'Saving', color: '#e9d8ff', text: 'Your run saves by itself. Come back any time to the start of the floor you were on. Switching to another app pauses the game. Settings has a history of your last 100 runs.' },
          { icon: { dot: 0x7bdff2 }, label: 'Sound', color: '#7bdff2', text: 'Turn music, sound and screen shake on or off in Settings or in the pause menu. An iPhone\'s silent switch mutes music and sound.' },
        ],
      },
    ],
  },
  {
    name: 'Spells',
    icon: 'orb',
    about: 'What each does, and what goes together',
    topics: [
      {
        name: 'How spells work',
        icon: 'orb',
        lines: () => [
          { icon: { sprite: 'orb' }, label: 'Spells', color: '#c77dff', text: 'You start with 4 and can swap them for others by leveling up. Glowing orbs charge one at random, most often one that\'s empty. Tap a spell to use it. "Your build" in the pause menu says what each does.' },
          { icon: { sprite: 'book' }, when: metAnyBoss, label: 'Forgotten spells', color: '#ffd166', text: 'The first time you beat a boss, someone may remember a spell. From then on it can turn up on your cards.' },
          { icon: { sprite: 'book' }, when: heroTaught, label: 'Taught by heroes', color: '#ffd166', text: 'Some heroes teach you a spell as they join.' },
        ],
      },
      {
        name: 'All spells',
        icon: 'icon-blast',
        lines: () => [
          { id: 'spell:blast', icon: { sprite: 'icon-blast' }, label: 'Blast', color: '#ff8a5c', text: 'Tap, then swipe to break a wall.', indent: true },
          { id: 'spell:reveal', icon: { sprite: 'icon-reveal' }, label: 'Reveal', color: '#7bdff2', text: 'Tap to mark the exit through the fog.', indent: true },
          { id: 'spell:blink', icon: { sprite: 'icon-blink' }, label: 'Blink', color: '#d9a6ff', text: 'Tap, then swipe to jump 3 cells through walls.', indent: true },
          { id: 'spell:freeze', icon: { sprite: 'icon-freeze' }, label: 'Freeze', color: '#8ab4ff', text: 'Tap to ice enemies in sight. Safe to hit until they thaw.', indent: true },
          { id: 'spell:ward', icon: { sprite: 'icon-ward' }, label: 'Ward', color: '#7ff0bf', text: 'Tap to block one hit. Fades after 10 swipes.', indent: true },
          { id: 'spell:banish', icon: { sprite: 'icon-banish' }, label: 'Banish', color: '#ff8fbf', text: 'Tap, then swipe at an enemy to destroy it for good.', indent: true },
          { id: 'spell:lightning', icon: { sprite: 'icon-lightning' }, label: 'Lightning', color: '#fff27a', text: 'Tap, then swipe at an enemy to kill it. The bolt jumps on to another within 4 cells, even around corners. It only stuns ogres.', indent: true },
          { id: 'spell:ember', icon: { sprite: 'icon-ember' }, label: 'Ember', color: '#ffc65c', text: 'Tap, then glide to leave a trail of fire that kills enemies.', indent: true },
          { id: 'spell:drain', icon: { sprite: 'icon-drain' }, label: 'Drain', color: '#ff6f8b', text: 'Tap, and your next kill within 10 swipes restores a heart.', indent: true },
          { id: 'spell:thorns', icon: { sprite: 'icon-thorns' }, label: 'Thorns', color: '#aee571', text: 'Tap to grow brambles where you stand. You can pass, enemies can\'t.', indent: true },
          { id: 'spell:hex', icon: { sprite: 'icon-hex' }, label: 'Hex', color: '#dfe3f5', text: 'Tap to make enemies in sight wander for 10s. Glide into them safely, but don\'t let them walk into you.', indent: true },
          { id: 'spell:decoy', icon: { sprite: 'icon-decoy' }, label: 'Decoy', color: '#ecc994', text: 'Tap to leave a copy of yourself. Monsters go for it instead of you for 6s, and an ogre that slams at it is stunned. Traps and your double aren\'t fooled.', indent: true },
          { id: 'spell:recall', icon: { sprite: 'icon-recall' }, label: 'Recall', color: '#5fe8d8', text: 'Tap to leave a mark, then tap again to jump back to it from anywhere on the floor. The jump costs no charge.', indent: true },
          { id: 'spell:gust', icon: { sprite: 'icon-gust' }, label: 'Gust', color: '#c9f5e5', text: 'Tap, then swipe to blow the enemies you can see 4 cells down the corridor. Fire, spikes, vents and running into each other kill them. The rest are dazed for a moment: glide into them safely. Ogres survive a crash, but it stuns them. Ghosts aren\'t dazed.', indent: true },
          { id: 'spell:tame', icon: { sprite: 'icon-tame' }, label: 'Possess', color: '#eba878', text: 'You pick a spirit pet when you learn it, and it follows you. Tap, then swipe at an enemy, and the pet takes it over: it can\'t hurt you, it kills the next monster that comes within 2 steps, then it falls and your pet comes back. The hearts over its head are the kills it has left. It only stuns ogres, and it stays behind when you take the stairs. Champions, gargoyles, wizards, your double, the rat king and the treasure goblin can\'t be taken over. In boss fights your pet bites every turn, until a blow scares it off.', indent: true },
          ...SPIRITS.map((s): HelpLine => ({ id: `spirit:${s.key}`, icon: { sprite: s.key }, label: s.name, color: s.text, text: `Maze: ${s.maze}. Battle: ${s.battle}.`, indent: true })),
          { id: 'spell:swap', icon: { sprite: 'icon-swap' }, label: 'Swap', color: '#b8acff', text: 'Tap, then swipe to trade places with the first enemy you can see that way. It\'s dazed for 3s: glide into it safely. If you stood in fire or on spikes, a vent or deadly brambles, that kills it. Ghosts, wizards and your double only stand still for that long. Gargoyles and the rat king won\'t budge.', indent: true },
          { id: 'spell:quake', icon: { sprite: 'icon-quake' }, label: 'Quake', color: '#d8ca70', text: 'Tap to shake the ground. Every enemy within 3 steps is stunned for 3s, even behind walls, and you can glide into it safely. It costs a charge even if nothing is near. Ghosts, wizards and your double only stand still for that long, and touching a ghost still freezes you.', indent: true },
          { id: 'spell:flare', icon: { sprite: 'icon-flare' }, label: 'Flare', color: '#fff0bd', text: 'Tap, then swipe to send light down a corridor. It stays lit for the rest of the floor, so you see what walks there. Every enemy in it, seen or not, is dazzled for 3s: glide into it safely. Ghosts, wizards and your double only stand still for that long, and touching a ghost still freezes you. Gargoyles and the rat king don\'t mind it, and smoke stops it.', indent: true },
        ],
      },
      {
        name: 'Pairs',
        icon: 'icon-freeze',
        lines: () => [
          { icon: { sprite: 'orb' }, when: () => PAIRS.some((p) => knows(`pair:${p.key}`)), label: 'Spell pairs', color: '#ffd166', text: 'Some spells do more together. Hold both and the extra always works, at any rank. Level-up cards tell you when a new spell pairs with one of yours, and "Your build" in the pause menu lists the pairs you have and the ones you\'re one spell away from. The Pair finder upgrade makes pairs and trios turn up more.' },
          ...PAIRS.map((p): HelpLine => ({ id: `pair:${p.key}`, icon: { sprite: `icon-${p.spells[0]}` }, label: `${p.name}: ${p.spells.map((s) => spellInfo(s).name).join(' + ')}`, color: p.text, text: `${p.maze}. Boss fights: ${p.battle}.`, indent: true })),
        ],
      },
      {
        name: 'Trios',
        icon: 'icon-lightning',
        lines: () => [
          { icon: { sprite: 'orb' }, when: () => TRIOS.some((t) => knows(`trio:${t.key}`)), label: 'Spell trios', color: '#ffd166', text: `Three spells that do something big together. Hold all three at rank ${TRIO_RANK} or higher and it always works. Each trio includes a pair, which keeps working too. "Your build" in the pause menu shows which spells you still need.` },
          ...TRIOS.map((t): HelpLine => ({ id: `trio:${t.key}`, icon: { sprite: `icon-${t.spells[0]}` }, label: `${t.name}: ${t.spells.map((s) => spellInfo(s).name).join(' + ')}`, color: t.text, text: `${t.maze}. Boss fights: ${t.battle}.`, indent: true })),
        ],
      },
      {
        name: 'Fused spells',
        icon: 'tinker',
        lines: () => [
          { icon: { sprite: 'orb' }, when: metFuser, label: 'Fused spells', color: '#ffd166', text: 'Every pair has a fused spell of its own. It still counts as both of its halves for pairs and trios, and keeps their runes. One charge casts it, and you can\'t swap it away.' },
          ...FUSIONS.map((f): HelpLine => ({ id: `fused:${f.pair}`, icon: { sprite: `icon-${f.pair}` }, label: pairInfo(f.pair).name, color: `#${f.color.toString(16).padStart(6, '0')}`, text: `${spellInfo(f.key).name} + ${spellInfo(f.with).name}. ${fusedMaze(f, MAX_RANK)}.`, indent: true })),
        ],
      },
      {
        name: 'Boons',
        icon: 'book',
        lines: () => [
          { icon: { sprite: 'book' }, id: 'thing:boon', label: 'Boons', color: '#d9a6ff', text: 'Once all your spells are at rank 5, level-ups offer boons, bonuses for the rest of the run, and a new spell to swap for one of yours. Big boons come once each, small ones can repeat.' },
        ],
      },
    ],
  },
  {
    name: 'Monsters',
    icon: 'goblin',
    about: 'What they do and how to beat them',
    topics: [
      {
        name: 'On the first floors',
        icon: 'ogre',
        lines: () => [
          { icon: { sprite: 'looter' }, id: 'met:looter', label: 'Looters', color: '#e9d8ff', text: 'Wander. Glide into them to take them out safely.' },
          { icon: { sprite: 'goblin' }, id: 'met:goblin', label: 'Goblins', color: '#e9d8ff', text: 'From floor 2. Spot you in a straight line and charge. Touching one costs a heart unless frozen or hexed.' },
          { icon: { sprite: 'skeleton' }, id: 'met:skeleton', label: 'Skeletons', color: '#e9d8ff', text: 'Hunt you down. Glide into them to knock them down safely, but they rise again.' },
          { icon: { sprite: 'spider' }, id: 'met:spider', label: 'Spiders', color: '#e9d8ff', text: 'From floor 4. Spin webs across corridors. A web stops your glide and breaks, and nearby spiders rush you. Glide into them to kill them safely, but don\'t stand still.' },
          { icon: { sprite: 'rat' }, id: 'met:rat', label: 'Rats', color: '#e9d8ff', text: 'From floor 5. Fast and erratic. Catch one from behind or the side to kill it safely. Head-on, it dies but takes 1 of your gold. If one runs into you while you stand still, you lose a heart.' },
          { icon: { sprite: 'ogre' }, id: 'met:ogre', label: 'Ogres', color: '#e9d8ff', text: 'From floor 7. Its slam costs 2 hearts, and so does gliding into its face. From behind, you just bounce off. Dodge the red floor to stun it. Glide in to kill it while stunned, frozen or hexed.' },
        ],
      },
      {
        name: 'Deeper down',
        icon: 'ghost',
        lines: () => [
          { icon: { sprite: 'ghost' }, id: 'met:ghost', label: 'Ghosts', color: '#e9d8ff', text: 'From floor 8. Drift through walls and close in on you. A touch freezes you for 2s and steals a charge from your fullest spell. Banish it, strike it with Lightning, or glide into it while it\'s frozen or hexed.' },
          { icon: { sprite: 'rogue' }, id: 'met:rogue', label: 'Rogues', color: '#e9d8ff', text: 'From floor 10. Unseen until one spots you down a corridor, then it throws daggers. Step out of line to dodge. Strike between throws: while it glows red, touching it costs a heart.' },
          { icon: { sprite: 'necromancer' }, id: 'met:necromancer', label: 'Necromancers', color: '#e9d8ff', text: 'From floor 17. Run from you, but get stuck in dead ends. Monsters that die within 10 steps of one, even through walls, rise again, once each: a purple flash warns you, then the necromancer glows through the fog for 3s. Glide into it to stop that. Freeze, Hex and Banish also keep the dead down.' },
          { icon: { sprite: 'glass' }, id: 'met:double', label: 'Your double', color: '#c9d2ff', text: 'From floor 20. Glides when you do, as in a mirror: the same way up and down, the other way left and right. Head-on, it costs a heart. Catch it from behind or against a wall and it shatters safely.' },
          { icon: { sprite: 'mageCast' }, id: 'met:mage', label: 'Wizards', color: '#e9d8ff', text: 'From floor 22. The air shimmers, one appears in line with you, throws a fireball and vanishes. Glide into it before or after it throws, or step out of line. It keeps coming back until you catch it.' },
        ],
      },
      {
        name: 'Champions',
        icon: 'goblin',
        lines: () => [
          { icon: { sprite: 'goblin' }, id: 'met:champion', label: 'Champions', color: '#ffb066', text: 'On one in every three floors. A bigger, glowing monster with a trick. Green splits into two small ones, unless you Banish it. Blue, from floor 4, has a shield that takes the first hit, then reels, so hit it again. Red, from 7, is fast. Finish one off for a prize like the treasure goblin\'s.' },
        ],
      },
      {
        name: 'Treasure goblin',
        icon: 'treasure',
        lines: () => [
          { icon: { sprite: 'treasure' }, id: 'met:treasure', label: 'Treasure goblin', color: '#ffd166', text: 'May be on any floor from 2. He never hurts you, but runs once you see him, and is gone for good after 5 seconds out of your sight. Glide into him to get a prize you can use: a spell filled up, a heart, a shield, gold or a spell rank. Dead ends trap him, Freeze holds him still, and Lightning or Banish only stuns him.' },
          { icon: { sprite: 'goldSack' }, id: 'thing:hoard', label: 'The goblin\'s hoard', color: '#ffd166', text: `From floor 10, about one catch in three also opens a portal to his gold. Glides only stop at walls and pillars there. Grab all you can in ${HOARD_MS / 1000} seconds: sacks hold ${SACK_GOLD}. Nothing can hurt you, and the maze waits.`, indent: true },
        ],
      },
    ],
  },
  {
    name: 'Bosses',
    icon: 'goblinKing',
    about: 'Turns, health, tricks, rewards',
    topics: [
      {
        name: 'How fights work',
        icon: 'goblinKing',
        lines: () => [
          { icon: { sprite: 'goblinKing' }, when: metAnyBoss, label: 'Bosses', color: '#ff8a80', text: 'A boss waits behind the exit of every third floor. You take turns, and most show you their next move. Each has its own trick. On Gaming, they get up to 10% weaker or stronger to match your build.' },
          { icon: { sprite: 'orb' }, when: metAnyBoss, label: 'Spells in a fight', color: '#c77dff', text: 'Every spell has a battle effect, shown on its button. They need no charges, but most take a few turns to recover.' },
          { icon: { sprite: 'hero' }, when: metAnyBoss, label: 'Staff', color: '#e9d8ff', text: 'A weak hit that is always ready, even when your spells are recovering. Upgrades replace it with stronger weapons, which also make your spells hit harder.' },
          { icon: { sprite: 'shield' }, when: metAnyBoss, label: 'Big attacks', color: '#ffd166', text: 'When a boss winds up, save a spell like Ward, Freeze, Blink or Hex for the blow that follows.' },
          { icon: { sprite: 'icon-freeze' }, when: metAnyBoss, label: 'Braced', color: '#8ab4ff', text: 'Dodge an attack with Blink, or cancel a move with Freeze, and the boss braces for 4 turns. Until then both spells only halve its attacks, so mix in Ward and Hex.' },
        ],
      },
      {
        name: 'Health and rewards',
        icon: 'heart',
        lines: () => [
          { icon: { sprite: 'heart' }, when: metAnyBoss, label: 'Health', color: '#ff8a9a', text: 'In a boss fight you have health points. Each heart you bring adds 10, and each level adds 5. The fight never costs hearts, but losing it ends your run.' },
          { icon: { dot: 0xffd166 }, when: metAnyBoss, label: 'Rewards', color: '#ffd166', text: 'Beating a boss gives 25 XP. The ones on floors 3 and 9 also open a new spell slot each. Upgrades can add gold and spell charges. The first time you beat each boss, the run ends there as a victory and pays its shards.' },
        ],
      },
      {
        name: 'Bosses\' tricks',
        icon: 'spiderQueen',
        lines: () => [
          { icon: { sprite: 'spiderQueen' }, id: 'met:spiderQueen', label: 'Venom', color: '#a8f05a', text: 'The Spider Queen\'s bites leave venom, which costs you health every turn for 3 turns. Each bite adds more and starts the count again. Block or dodge the whole bite and none gets in.' },
          { icon: { sprite: 'forgeGolem' }, id: 'met:forgeGolem', label: 'Armor', color: '#ffb36b', text: 'The Forge Golem takes half damage from small hits. One hit of 30 or more cracks his armor for 3 turns: try Banish, or Reveal before Blast. It also opens for 2 turns after his slam, when he vents steam.' },
          { icon: { sprite: 'mirrorWitch' }, id: 'met:mirrorWitch', label: 'Reflection', color: '#c9d2ff', text: 'The Mirror Witch copies whatever you do on that turn and turns it on you. Your buttons show what each copy would do. Ward, Blink and Hex don\'t hurt you but help her, and Freeze can stop the copy.' },
          // The alternates are a surprise until you've met them.
          { icon: { sprite: 'candleMonk' }, id: 'met:candleMonk', secret: true, label: 'Candles', color: '#ffc45c', text: 'The Candle Monk lights a candle each turn, and two when he chants. Every hit you land snuffs one, burns and thorns too. When four burn, his great blow comes next turn and hits can\'t stop it: block it or dodge.' },
          { icon: { sprite: 'frostQueen' }, id: 'met:frostQueen', secret: true, label: 'Frost', color: '#a9ecf7', text: 'If you do something you already did in your last 2 turns, the Frost Queen freezes it for 3 turns. Those buttons say "Too soon". A frozen weapon still swings, for half damage.' },
          { icon: { sprite: 'magmaWyrm' }, id: 'met:magmaWyrm', secret: true, label: 'Lava', color: '#ff8a5a', text: 'The Magma Wyrm dives under the lava for 2 turns, where only burning reaches him. Then he erupts with a big blow and is worn out for 2 turns: your hits do half again as much. Defend while he\'s under, or charge Banish just before he comes up.' },
          { icon: { sprite: 'evilWizard' }, id: 'met:wizard', label: 'The Evil Wizard', color: '#ff8fe0', text: 'He waits on floor 24 and takes the shapes of the bosses you met on the way. Hit a shape hard enough and it shatters, costing him his move. Beat him to win.' },
        ],
      },
    ],
  },
  {
    name: 'Floors and traps',
    icon: 'spikesUp',
    topics: [
      {
        name: 'Traps',
        icon: 'spikesUp',
        lines: () => [
          { icon: { sprite: 'spikesUp' }, id: 'met:spikes', label: 'Floor spikes', color: '#cfd6dd', text: 'From floor 6. Holes in the floor mark them. Once you pass over, spikes can shoot up behind you and block the way back for 8s. Monsters slip through them. They never cut you off from the exit.' },
          { icon: { sprite: 'arrow' }, id: 'met:arrows', label: 'Wall arrows', color: '#ffb3a8', text: 'From floor 9. A slit in the wall glows red, then shoots when you step in line with it. You can see and hear that through the fog. The arrow is slow but costs a heart. It kills monsters too, so lure them into its path. Blast the wall to destroy it.' },
          { icon: { sprite: 'smokeBomb' }, id: 'met:smoke', label: 'Smoke bombs', color: '#c9c3d6', text: 'From floor 13. Hidden until you step on one. Smoke fills the corridors around you for the rest of the floor. In it you see only one step, but a torch sees right through.' },
          { icon: { sprite: 'ventFire' }, id: 'met:vents', label: 'Flame vents', color: '#ff9a5c', text: 'From floor 14. A grate glows, then spits fire, on a steady beat. The fire costs a heart, so cross right after it dies down. You can see the glow through fog. Monsters chasing you don\'t look, so lure them over it.' },
          { icon: { sprite: 'boots' }, id: 'perk:boots', label: 'Sure-footed', color: '#ffd166', text: 'An upgrade. The first web, wall arrow, flame vent or smoke bomb on each floor does nothing to you. The boot beside your hearts shows it\'s ready.' },
        ],
      },
      {
        name: 'Ice, sand and gates',
        icon: 'iceFloor',
        lines: () => [
          { icon: { sprite: 'violetTorch' }, id: 'met:violetTorch', label: 'Violet torches', color: '#d9a6ff', text: 'From floor 7. They hang on the walls and never burn out. You can see what\'s in their light from anywhere, even monsters, but spells only reach the ones in your own sight.' },
          { icon: { sprite: 'iceFloor' }, id: 'met:ice', label: 'Ice', color: '#a9ecf7', text: 'From floor 10, or sooner on a strange floor. You slide past openings, slower than a glide, until a wall or the end of the ice. Swipe before an opening to turn into it. Running into a monster stops you.' },
          { icon: { sprite: 'sandFloor' }, id: 'met:sand', label: 'Sand', color: '#ecc878', text: 'From floor 13. You wade through it at a third of your speed. Monsters slow down in it too, except ghosts. It muffles your steps: monsters have to be 2 cells closer to notice you. Cross it to sneak, or go round if you\'re in a hurry.' },
          { icon: { sprite: 'fadeWall' }, id: 'met:fadeWall', label: 'Fading walls', color: '#d5c8ff', text: 'From floor 16. They stand for 4 seconds, then vanish for 4, and shimmer just before they change. There\'s always another way round. Monsters use them too.' },
          { icon: { sprite: 'gate' }, id: 'met:gate', label: 'One-way gates', color: '#8ff0c8', text: 'From floor 19. You can only go through the way the arrow points, but there\'s always a way round. Monsters obey them too, so one can shake off a hunter. Blast breaks one.' },
        ],
      },
      {
        name: 'Linked mirrors',
        icon: 'mirror',
        lines: () => [
          { icon: { sprite: 'mirror' }, id: 'met:mirrors', label: 'Linked mirrors', color: '#c9d2ff', text: 'From floor 19. They stand in dead ends, two to a floor. Glide into one and you step out of the other, wherever it is. To go back, step away and glide in again. Monsters won\'t touch them.' },
        ],
      },
      {
        name: 'Strange floors',
        icon: 'door',
        lines: () => [
          { icon: { sprite: 'door' }, when: () => seenAny('strange'), label: 'Strange floors', color: '#ffd166', text: 'From floor 4, about three floors a run have a twist, named as you arrive. The pause menu reminds you what it does.' },
          ...STRANGE.map((s): HelpLine => ({ id: `strange:${s.key}`, icon: { sprite: s.icon }, label: s.name, color: s.text, text: `${s.to < LAST_FLOOR ? `Floors ${s.from} to ${s.to}` : `From floor ${s.from}`}. ${s.about}`, indent: true })),
          { icon: { sprite: 'chestShut' }, id: 'rare:relic', label: 'Market: stolen relic', color: '#c4a8ff', text: `${RELIC_PRICE} gold for a relic, and the curse on it, until you clear ${STOLEN_CURSE} floors. You see both before you pay. Not for sale while you're cursed.`, indent: true },
          { icon: { sprite: 'sack' }, id: 'rare:sack', label: 'Market: mystery sack', color: '#ffc46b', text: `${MYSTERY_PRICE} gold. Three in four hold a prize: ${MYSTERY_GOLD} gold, a shield, a full charge for all your spells, or a level-up card. In the rest hides a looter, who runs off with what you paid. You can see him through the fog. Kill him to get it back.`, indent: true },
          { icon: { sprite: 'bloodKnife' }, id: 'rare:blood', label: 'Market: blood bargain', color: '#ff8a9a', text: 'One heart for a rank on a spell you choose. No ward or shield stops it, and you can heal the heart as usual. The goblin won\'t take your last one.', indent: true },
        ],
      },
      {
        name: 'Vaults and the colosseum',
        icon: 'vaultShut',
        lines: () => [
          { icon: { sprite: 'vaultShut' }, id: 'met:vault', label: 'The locked vault', color: '#ffd166', text: 'On one floor in every three from floor 10. It stands in a dead end behind golden bars, and no spell opens it. You need its key.' },
          { icon: { sprite: 'key' }, when: () => knows('met:vault'), label: 'The golden key', color: '#ffd166', text: 'A monster on that floor carries it, and glows gold. However it dies, the key drops where it fell and shines through the fog. Glide over it, then glide into the vault. The key only works on that floor.' },
          { icon: { sprite: 'vaultOpen' }, when: () => seenAny('prize'), label: 'Treasures', color: '#ffd166', text: 'The vault shows you three of these, only ones you can use. You take one. There\'s no gold in them before floor 16.' },
          ...PRIZES.map((p): HelpLine => ({ id: `prize:${p.key}`, icon: { sprite: p.icon }, label: p.name, color: p.text, text: `${p.about}.`, indent: true })),
          { icon: { sprite: 'bones' }, id: 'met:arena', label: 'The colosseum', color: '#ff8a80', text: `About one vault in three is a trap. Look for bones by the door, and listen for a faint cheer. Inside you fight 3 to 5 monsters in a row, as in a boss fight, with only ${ARENA_SPELLS} of your spells. Win and you take two treasures. Lose and it costs 2 hearts, but never your last one. Battle potions and Second wind don't work there.` },
        ],
      },
      {
        name: 'Cursed chests',
        icon: 'chestShut',
        lines: () => [
          { icon: { sprite: 'chestShut' }, id: 'met:chest', label: 'Cursed chests', color: '#c4a8ff', text: `On about three floors a run, from floor ${CHEST_FROM}. It offers two prizes, and a curse that comes with either. You see it all before you choose, and you can leave it. The curse lifts once you've cleared three floors. Each one also does you some good, but monsters worth no gold or XP don't count for that.` },
          ...CURSES.map((c): HelpLine => ({ id: `curse:${c.key}`, icon: { sprite: c.icon }, label: c.name, color: c.text, text: `${c.bad}. ${c.good}.`, indent: true })),
        ],
      },
    ],
  },
  {
    name: 'People you meet',
    icon: 'trader',
    topics: [
      {
        name: 'Trader',
        icon: 'trader',
        lines: () => [
          { icon: { sprite: 'trader' }, id: 'met:trader', label: 'Trader', color: '#ffd166', text: 'One on every floor. Glide into him to buy items. The Trader\'s map upgrade marks him from the start. Bought twice, it also marks vaults and anyone who works on your spells. His prices rise as you go deeper. Tap an item in your bag (top) to use it. "Use now" works even with a full bag.' },
          { icon: { sprite: 'orb' }, when: () => knows('met:trader'), label: 'Spell orb', color: '#d9a6ff', text: 'Tap, then tap a spell to charge it.', indent: true },
          { icon: { sprite: 'heart' }, when: () => knows('met:trader'), label: 'Heart refill', color: '#ff8a9a', text: 'Restores 1 heart.', indent: true },
          { icon: { sprite: 'shield' }, when: () => knows('met:trader'), label: 'Shield', color: '#ffd166', text: 'Blocks one hit. Never fades, even between floors.', indent: true },
          { icon: { sprite: 'scroll' }, id: 'ware:scroll', label: 'Level-up card', color: '#7bdff2', text: 'With the Rare goods upgrade, one per floor for 10 gold. Pick it when you leave the floor.', indent: true },
          { icon: { sprite: 'bell' }, id: 'perk:bell', label: 'Trader\'s bell', color: '#ffd166', text: 'An upgrade. Opens the shop from anywhere, once per floor, after you\'ve seen the trader yourself.', indent: true },
        ],
      },
      {
        name: 'Trader\'s specials',
        icon: 'brew',
        lines: () => [
          { icon: { sprite: 'trader' }, when: () => WARES.some(knows), label: 'Trader\'s specials', color: '#ffd166', text: 'From floor 10 the trader has a second tab, with one of each per floor. They work as soon as you buy them and take no bag space.' },
          { icon: { sprite: 'brew' }, id: 'ware:brew', label: 'Battle potion', color: '#ffb066', text: `You drink it as the next boss fight starts. All your hits do ${Math.round(POTION_HIT * 100)}% more for ${POTION_TURNS} turns. You can hold one at a time.`, indent: true },
          { icon: { sprite: 'watch' }, id: 'ware:watch', label: 'Watcher\'s scroll', color: '#7bdff2', text: 'Shows every monster through the fog until you leave the floor, even rogues in hiding, and the treasure goblin if he\'s there.', indent: true },
          { icon: { sprite: 'kit' }, id: 'ware:kit', label: 'Trap kit', color: '#b9d977', text: 'Takes apart the next 3 wall arrows, flame vents or smoke bombs that would get you on this floor. Until it\'s used up, floor spikes stay down for free. It doesn\'t help with webs.', indent: true },
        ],
      },
      {
        name: 'Runesmith and runes',
        icon: 'smith',
        lines: () => [
          { icon: { sprite: 'smith' }, id: 'met:smith', label: 'The Runesmith', color: '#ffb066', text: 'A rare craftsman on up to three floors a run, from floor 10. You hear his hammer when he\'s on your floor. Glide into him to buy a rune for one of your spells. He shows you three and carves one a visit, for 15 gold. The second costs 25, and any after that 40. It lasts for the rest of the run.' },
          { icon: { sprite: 'orb' }, when: () => knows('met:smith') || seenAny('rune'), label: 'Runes', color: '#ffd166', text: 'Each spell holds one rune. A different rune on it replaces the old one, and if you swap the spell away, its rune is lost. The mark on the spell\'s button shows which it has.' },
          ...RUNES.map((r): HelpLine => ({ id: `rune:${r.key}`, icon: { sprite: r.icon }, label: r.name, color: r.text, text: `${r.maze}. Boss fights: ${r.battle[0].toLowerCase()}${r.battle.slice(1)}.${r.key === 'greed' ? ' Only for spells that kill.' : ''}`, indent: true })),
          { icon: { sprite: 'rune-echo-deep' }, when: () => seenAny('deep'), label: 'Deep runes', color: '#ffd166', text: 'Have the same rune carved on a spell again and it goes deep: a gold mark, and it does more. Once for each rune. Fusing two spells that have the same rune makes it deep too. Carve a different rune over a deep one and it\'s gone.' },
          ...DEEP_RUNES.map((r): HelpLine => ({ id: `deep:${r.key}`, icon: { sprite: r.icon }, label: r.name, color: r.text, text: `${r.maze}. Boss fights: ${r.battle[0].toLowerCase()}${r.battle.slice(1)}.`, indent: true })),
        ],
      },
      {
        name: 'The Tinker',
        icon: 'tinker',
        lines: () => [
          { icon: { sprite: 'tinker' }, id: 'met:tinker', label: 'The Tinker', color: '#ffc27a', text: `She welds spells together on one of floors 5 to 9. Bring her both spells of a pair at rank ${TINKER_RANK} or more and they become one fused spell for the rest of the run. That frees a slot for a new spell at rank 1. If no pair is ready, or you'd rather wait, you'll find her again further down, until floor 9.` },
          { icon: { sprite: 'fire' }, when: () => knows('met:tinker'), label: 'The Seam', color: '#ff8a9a', text: 'Her game, free to play. Drag her torch by its handle and keep the flame inside the ring that climbs the crack. Lag behind, rush ahead or leave the crack and it burns through. Let go for too long and it cracks as it cools. Three holes and it\'s ruined: both spells lose all their charges, and you can try again when you next meet her, until floor 9. Quitting mid-game counts as a loss.' },
          { icon: { sprite: 'orb' }, when: () => knows('met:tinker'), label: 'What she makes', color: '#ffd166', text: 'It has the rank of the lower of the two, and gains ranks from level-ups like any spell. Until it\'s rank 5 it holds only 2 charges, or 1 for Petra. "Fused spells", under Spells, says what each pair becomes at rank 5.' },
        ],
      },
      {
        name: 'The Twins',
        icon: 'twins',
        lines: () => [
          { icon: { sprite: 'twins' }, id: 'met:twins', label: 'The Twins', color: '#8ff0e0', text: 'Two mages in one robe, from floor 11. Bring them both spells of a pair at rank 5 and they fuse them into one stronger spell for the rest of the run. That frees a slot for a new spell at rank 1. With nothing to fuse, they give you something instead, once a visit: a rank for a spell in one of your pairs or, if you hold no pair, a new spell that makes one, at the rank of the spell it replaces. Then they wait for you further down. Turn them down and they come back later in the run, once.' },
          { icon: { sprite: 'heart' }, when: () => knows('met:twins'), label: 'Orbit', color: '#ff8a9a', text: 'The Twins\' game. Your two spells circle a ring in opposite directions. Tap at the moment they cross, for 3 rounds. The first crossing of each round is free, to watch. After that a tap too early, or a crossing you let go by, snaps a strand, and three end it. Failing costs a heart, never your last, and you can try again.' },
        ],
      },
      {
        name: 'The Outcast',
        icon: 'outcast',
        lines: () => [
          { icon: { sprite: 'outcast' }, id: 'met:outcast', label: 'The Outcast', color: '#d9a6ff', text: 'Hides on one floor in every six. Glide into him to bet on one of his games. Win and you get 5 shards when your run ends. Lose and it costs a heart, and no ward or shield helps. One bet each time, and he won\'t play for your last heart. Quitting mid-game counts as a loss.' },
          { icon: { sprite: 'door' }, id: 'game:lightsOut', label: 'Lights Out', color: '#d9a6ff', text: 'One of his games. Study a small maze for 3 seconds, then swipe to the exit in the dark. Touch a wall and you lose.', indent: true },
          { icon: { sprite: 'skull' }, id: 'game:threeSkulls', label: 'Three Skulls', color: '#d9a6ff', text: 'Another. He hides a shard under a skull and shuffles all three. Tap the right one.', indent: true },
          { icon: { sprite: 'dagger' }, id: 'game:knifeDance', label: 'Knife Dance', color: '#d9a6ff', text: 'The third. Swipe left and right between three lanes to dodge his daggers for 15 seconds.', indent: true },
          { icon: { sprite: 'cheese' }, id: 'game:ratRace', label: 'Rat Race', color: '#d9a6ff', text: 'The fourth. You and his rat start in opposite corners of a maze, equally far from a cheese. Get there first. Walls only slow you down.', indent: true },
          { icon: { sprite: 'firefly' }, id: 'game:fireflies', label: 'Fireflies', color: '#d9a6ff', text: 'The fifth. Tap 12 fireflies in 15 seconds. A sting from a striped wasp costs 3 of those seconds.', indent: true },
        ],
      },
    ],
  },
  {
    name: 'Heroes and rewards',
    icon: 'shard',
    topics: [
      { name: 'Heroes', icon: 'hero', lines: heroLines },
      {
        name: 'Classes',
        icon: 'class-duel',
        lines: () => [
          { icon: { sprite: 'class-duel' }, when: () => seenAny('class'), label: 'Classes', color: '#ffd166', text: 'Pick a class as a run begins, from up to three. More are remembered as bosses fall for the first time and as some heroes join. It says how you play, on top of what your hero can do, and stays for the whole run. It grows twice, as you beat the bosses on floors 3 and 9. "Your build" in the pause menu shows what it does now.' },
          ...CALLINGS.map((c): HelpLine => ({ id: `class:${c.key}`, icon: { sprite: c.icon }, label: c.name, color: c.text, text: `${c.maze[0]}. In boss fights: ${c.boss[0].charAt(0).toLowerCase()}${c.boss[0].slice(1)}.`, indent: true })),
        ],
      },
      {
        name: 'Relics',
        icon: 'relic-compass',
        lines: () => [
          { icon: { sprite: 'relic-compass' }, when: () => seenAny('relic'), label: 'Relics', color: '#ffd166', text: 'Pick one of three as you reach floor 2, and again after the bosses on floors 6, 12 and 18. The Relic hunter upgrade offers four, and bought twice it adds a pick on floor 10. They work by themselves for the rest of the run. "Your build" in the pause menu shows the ones you have.' },
          ...RELICS.map((r): HelpLine => ({ id: `relic:${r.key}`, icon: { sprite: r.icon }, label: r.name, color: r.text, text: `${r.about}.`, indent: true })),
        ],
      },
      {
        name: 'Gold and shards',
        icon: 'coin',
        lines: () => [
          { icon: { sprite: 'coin' }, label: 'Gold', color: '#ffd166', text: 'At least 1 for each enemy defeated, and at least 2 for ogres, necromancers, wizards and your double. Risen monsters pay no gold or XP.' },
          { icon: { sprite: 'shard' }, label: 'Shards', color: '#9be8ff', text: 'When a run ends, it pays 1 shard for each floor you cleared, 6 for each boss you beat and 5 for each bet you won. Vaults can add more. Spend them on upgrades, which you keep for good. "Backup" in Settings gives you a code to keep them safe, and "Start over" there erases everything.' },
          { icon: { sprite: 'shard' }, id: 'thing:bonus', label: 'Shard bonus', color: '#9be8ff', text: `A shard on a portrait on the title screen marks a hero whose new run pays ${BONUS * 100}% more shards. It moves on to someone else when a run that cleared at least ${BONUS_FLOORS} floors ends, whoever played it. Heroes you haven\'t played lately get it more often.`, indent: true },
          { icon: { sprite: 'hero' }, id: 'thing:rest', label: 'Resting', color: '#cbbbe8', text: 'After a run that clears a floor, your hero rests for the next one. Play someone else and they\'ll be back.', indent: true },
        ],
      },
      {
        name: 'Ladders and shortcuts',
        icon: 'ladder',
        lines: () => [
          { icon: { sprite: 'ladder' }, id: 'perk:ladder', label: 'Ladders', color: '#ffd166', text: 'An upgrade. Tap the ladder twice to escape down to the next floor with +2 hearts. A skipped floor pays no shards or floor XP. They don\'t work on boss floors, or while a ghost has you frozen.' },
          { icon: { sprite: 'door' }, label: 'Shortcuts', color: '#7bdff2', text: 'Beat the boss on floor 6, 12 or 18 on a run from floor 1, and one later run can start right after it. It costs shards and works once. You get most of the level-ups you skip, but no shards for the floors.' },
        ],
      },
    ],
  },
];

// ---- What shows, and what's new ----

const isKnown = (l: HelpLine) => (!l.id || knows(l.id)) && (!l.when || l.when());

/** The lines you may see. */
export function shownLines(topic: HelpTopic) {
  const lines = topic.lines().filter(isKnown);
  if (topic.name === 'All spells') {
    const found = lines.find((l) => l.id?.startsWith('spell:') && !FIRST.includes(l.id));
    if (found) found.header = 'Found by leveling up';
  }
  return lines;
}
export const shownTopics = (section: HelpSection) => section.topics.filter((t) => shownLines(t).length);
export const shownSections = () => HELP.filter((s) => shownTopics(s).length);
/** Whether some of it is still to be found. Says nothing about secrets. */
export const hidesSome = (section: HelpSection) => section.topics.some((t) => t.lines().some((l) => !l.secret && !isKnown(l)));

/** A menu's icon, unless it's of something in there you haven't met: then the first one you have. */
export function safeIcon(icon: string, topics: HelpTopic[]) {
  const sprites = (lines: HelpLine[]) => lines.flatMap((l) => ('sprite' in l.icon ? [l.icon.sprite] : []));
  const shown = sprites(topics.flatMap(shownLines));
  return shown.includes(icon) || !sprites(topics.flatMap((t) => t.lines())).includes(icon) ? icon : (shown[0] ?? 'door');
}

const READ_KEY = 'mm.helpRead'; // the ids you've read. Not in the backup code: restoring one marks everything as read
let read: Set<string> | undefined;

function writeRead(next: Iterable<string>) {
  read = new Set(next);
  try {
    store.set(READ_KEY, JSON.stringify([...read]));
  } catch {
    // No room.
  }
}

const shownIds = () => HELP.flatMap((s) => s.topics.flatMap(shownLines)).flatMap((l) => (l.id ? [l.id] : []));

/** Everything that shows now counts as read. */
export const readAll = () => writeRead([...(read ?? []), ...shownIds()]);

/** Call as the game opens, before anything new can be met. The first time, what you know already isn't new. */
export function startHelp() {
  try {
    const saved: unknown = JSON.parse((askedCards ? null : store.get(READ_KEY)) ?? 'null');
    if (Array.isArray(saved)) read = new Set(saved.map(String));
  } catch {
    // Unreadable: as if it were the first time.
  }
  if (!read) readAll();
}

export const isFresh = (l: HelpLine) => !!l.id && !!read && !read.has(l.id);
export const markRead = (l: HelpLine) => void (isFresh(l) && writeRead([...read!, l.id!]));
export const topicFresh = (topic: HelpTopic) => shownLines(topic).some(isFresh);
export const helpFresh = () => HELP.some((s) => s.topics.some(topicFresh));
