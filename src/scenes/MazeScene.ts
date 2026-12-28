import Phaser from 'phaser';
import { heroLook, meet } from '../unlock';
import { isNew, MeetKey, noteMet } from '../bestiary';
import { MeetCard, Met, openMeetings, openNotice } from '../meetCard';
import { countDeed, Deed, DeedHero, Deeds, DeedSpot, deedsOn } from '../deeds';
import { Friend, friendFor, friendInfo, FriendSpot, rescue } from '../friend';
import { openDown } from '../downMenu';
import { openFriend } from '../friendMenu';
import { DELTA, Dir, OPPOSITE, shiftWalls } from '../maze';
import { anyShape, edgeStart, enoughEnds, loopsOn, mazeSize, shapedMaze, shapeOf } from '../shapes';
import { freezeOver, Gate, Laid, LAY_TRIES, layTerrain, litBy, placeTorches, shutBy, terrainOn, TORCH_REACH, TORCHES } from '../terrain';
import { cropLight, DungeonArt, fadeWallArt, Fog, LIGHT, lightScale, makeLightTexture, Theme, themeOf, themeStarts } from '../dungeon';
import { openBuild } from '../build';
import { helpDot, openHelp } from '../helpPage';
import { openLevelUp } from '../levelUp';
import { needsSpirit, OWL_SIGHT, Spirit, spiritFrame, spiritInfo } from '../spirit';
import { openSpirits } from '../spiritMenu';
import type { Descent } from './DescentScene';
import { killer } from '../history';
import { clearStop, flyTo, hitStop, irisIn, irisOut, pop, shake, shakeLabel, stopped, toggleShake, zap } from '../juice';
import { bossOn, foeOf, Foes, named, LAST_FLOOR, POTION_HIT, POTION_TURNS, ZONE_FLOORS } from '../battle';
import { boonInfo, Boons, boonSwipes, chillTimes, holdsUpTo, safeTimes } from '../boons';
import { addXp, applyCard, arrive, Carry, endRun, Goods, heartsAfter, Item, nextCards, noOutcast, OutcastSpot, placeOutcast, recordFloor, rerollCards, Run, saveRun, takeGift, SHARDS_BET, outcastZone, SPECIALS_FROM } from '../run';
import { carve, Casts, countCast, freeCast, runeInfo, runeOn, RUNES, Runes, runeTargets, smithFor, smithOffers, smithPrice, SmithSpot } from '../runes';
import { fuse, fusionInfo, fusionOf, lookOf, TINKER_LAST, tinkerFor, tinkerNext, TinkerSpot, twinsDone, twinsFor, twinsGoOn, TwinsSpot, weld } from '../fusion';
import type { TinkerVisit } from './TinkerScene';
import type { TwinsVisit } from './TwinsScene';
import { openSmith } from '../smith';
import { PrizeKey, prizeInfo, VAULT_GOLD, VAULT_SHARDS, vaultFor, vaultLeft, vaultOffers, VaultSpot } from '../vault';
import { openVault } from '../vaultMenu';
import { chestFor, ChestPrize, ChestSpot, Curse, CURSE_FLOORS, curseAfter, Cursed, curseInfo, dealChest, dealStolen, DIM, DIM_XP, fits, floorsLeft, haul, isCursed, LOUD, LOUD_GOLD, PURSE, PURSE_TORCH, RANKS, WOUND_KILLS } from '../chest';
import { openChest, prizeRow } from '../chestMenu';
import { halfTag, HalfPrice } from '../bargain';
import { GOBLIN_FLOOR, halved } from '../deeds/nib';
import { ARENA_HEARTS, arenaSpells } from '../arena';
import type { ArenaRun } from './ArenaScene';
import { practiceAt, practiceRun, quitToTitle } from '../practice';
import { askedOutcast, practising, store } from '../store';
import { SWIPE, SwipeReader } from '../swipe';
import { markPlayed } from '../games';
import type { HoardVisit } from './HoardScene';
import type { Joining } from './JoinScene';
import type { BetData } from './OutcastScene';
import { crowd, Mode, modeInfo } from '../difficulty';
import { rollFoe } from '../foes';
import { cleanSeed, Guests, guestsIn, makeSeed, pickFrom, SeedSpot, shuffle, stream } from '../seed';
import { at, callingInfo, callingRank, CallingState, CHANNEL_EVERY, cleanCalling, DUEL_KILLS, DUEL_SAFE, GOLD_RENT, GOLD_RENT_MOST, GOLD_STEP, GOLD_STEPS, GOLD_TORCH, GOLD_WARD, GRAVE_KILLS, GROWS, PATH_ENDS, PATH_GOLD, PATH_HEART, RAGE_CHARGES, RAGE_HEARTS, SERVANT_KILLS, SERVANTS, SHADE_MS, WARD_MEND, WARD_REACH, WARD_STUN_MS } from '../calling';
import { COIN_GOLD, COMPASS_SWIPES, floorScene, GLASS_HEARTS, MOTH_REACH, MOTH_TORCH, PULL, QUIET, RAM_CELLS, Relic, relicInfo } from '../relics';
import { Food, isFood, refillHearts } from '../refill';
import { bagSize, HEART_PRICE, HEART_RISE, LADDER_HEARTS, marksAll, maxHearts, Perks, UPGRADES } from '../upgrades';
import { Card, Charges, ComboKey, comboInfo, combosIn, Known, knownOf, MAX_RANK, NO_CHARGES, paired, pairInfo, PairKey, Spell, spellInfo, START_SPELLS, trioed, trioInfo, TrioKey, XP_FLOOR, xpNeeded } from '../spells';
import { musicLabel, playMusic, stopMusic, toggleMusic } from '../music';
import { forkFor, ForkSpot, splitStairs } from '../fork';
import { championFor, ChampionSpot, Trick, trickInfo } from '../champion';
import { openStall, Special as Offer } from '../stall';
import { Bargain, openSack, Rare, RARES, RELIC_PRICE, MYSTERY_GOLD, MYSTERY_PRICE, SackPrize, stockOf, STOLEN_CURSE, Strange, strangeFor, strangeInfo, StrangeSpot } from '../strange';
import { hoardOpens } from '../hoard';
import { Crowd, KILL_XP, killGold, livesOn, paidOn, shareOut } from '../spawns';
import { Bet, Cause, countCastIn, countHit, countOffer, FloorTally, Kind, newTally, startFloor } from '../tally';
import { noTreasure, rollLoot, rollTreasure, TreasureSpot } from '../treasure';
import { play, Sound, soundLabel, toggleSound } from '../sound';
import { blend, DULL, frame, Frame, GOLD, headingFont, PANEL, PIXEL_FONT, READ_FONT, STONE, VIOLET } from '../ui';
import { possessedKey, blinkKey, canBlink, glassKey, Hero, makeSpriteTextures, savedHero, SPRITE_PAD, SPRITE_SIZE } from '../sprites';
import { cameFor, Found, heroInfo, joinNow, mayJoin, noteIntroduced, roomFor } from '../heroes';
import { noteRun, noteSeen } from '../seen';
import { afterDeath } from './DraggedScene';

// A random maze you navigate by swiping. Reaching the exit door advances to a bigger maze.


const TOP = 220; // space for the HUD
const BOTTOM = 190; // space for the spell bar
const SIDE = 24;
const STEP_MS = 55; // tween time per cell while sliding
const ICE_STEP_MS = 130; // and on ice: slower, so there's time to swipe before an opening
const SAND_STEP_MS = 165; // wading through sand: about a third of your usual speed
const SAND_DRAG = 2; // times as long for a monster to take a step into it. They're slow enough already
const SAND_HUSH = 2; // cells closer before a monster notices you while you're in it, like Soft shoes
const SAND_COLORS = [0xfff0c0, 0xf0d890, 0xe2c277]; // its grains, as they're kicked up
const FADE_MS = 4000; // a fading wall stands for this long, then is gone as long
const FADE_WARN_MS = 1000; // and shimmers for the last of each
const HOLD_MS = 250; // a finger still down this long after its swipe starts a run, so a slow swipe doesn't
const RUN_BEAT_MS = 60; // a run's pause at each corner: time to lift your finger
const RUN_HINT_KEY = 'mm.runHint'; // set once the hint about running has been shown
const RUN_HINT_SWIPES = 3; // on floor 1, before that hint
const VISION = 3; // walking steps you can see
const DARK_VISION = 2; // on a pitch dark floor, whatever your upgrades
const DARK_MEMORY = 5; // walking steps from you at which you forget its cells
const DARK_PAY = 2; // times the usual gold and XP for a kill there
const DARK_TORCHES = 2; // times as many
const MARKET_GOBLINS = 6; // at the goblin market, and looters make up the rest
const MARKET_MORE = 2; // monsters more than the floor would have
const LANTERN_CROWD = 1.5; // monsters on a lantern night, times what the floor would have
const SILENT_CROWD = 2 / 3; // of the usual number of monsters, on a Silence floor
const SILENT_PAY = 1 / 2; // and of the gold and XP they pay in all
const WILD_CROWD = 2; // monsters where magic runs wild, times what the floor would have
const COIN_LINE = [3, 5]; // coins in a line on a frozen floor
const COIN_SAFE = 3; // walking steps from the start to the nearest
const FLOOD_FIRST_MS = 4000; // before the water sets off
const FLOOD_MS = 60000; // and from then until it's everywhere
const FLOOD_GOLD = 1.5; // coins that float in, times what the floor's monsters usually drop
const FLOOD_GAP = 3; // they come in at least this many walking steps from you
const SPLASH_COLORS = [0xa9d8f5, 0x4d8cc4, 0xe6f6ff];
const BRAWL_CROWD = 1.5; // monsters at a brawl, times what the floor would have
const BRAWL_NEAR = 12; // they only fight within this many walking steps of you, or it would all be over before you got there
const BRAWL_SEEK = 6; // steps from which one goes for another
const BRAWL_MS = 3000; // a fight
const BRAWL_BEAT_MS = 420; // between two blows
const BRAWL_REST_MS = 3500; // before the winner picks another
const BRAWLERS: Partial<Record<Kind, number>> = { rat: 1, looter: 2, spider: 2, goblin: 3, skeleton: 3, ogre: 5 }; // who fights, and how well
const SACK_FROM = 3; // coins in one place that look like a sack
const PAYDAY_GOLD = 2; // times what a looter usually drops
const MARKET_THEFT = 3; // gold a hit costs there, on top of the heart
const NEST_RATS = 0.6; // rats in the rat king's nest, as a share of the monsters the floor would have
const KING_LIVES = 3; // hits he takes
const KING_SPARED_MS = 1200; // nothing can hit him again for this long
const KING_RUNS_MS = 4500; // how long he runs after a hit
const KING_STEP_MS = 270; // per cell, running
const KING_RATS = 2; // that come at each hit
const KING_SIZE = 1.45;
const KING_SAFE = 9; // he starts at least this many walking steps from the start
const KING_COLORS = [0x8a7f8c, 0xb02a44, 0xffd166];
const TORCH_BONUS = 2; // extra vision while a torch burns
const TORCH_BONUS_BEST = 4; // with the last Torches upgrade
const TORCH_SWIPES = 15; // swipes a torch lasts
const ROGUE_TORCH = 10; // more swipes for the Ember Rogue's
const KILL_TORCH = 3; // and what each kill adds to one that's lit
const FRIENDLY_BEAT_MS = 2500; // how often a heart rises from Wick's friend
const RAT_CATCH = 1; // extra gold a rat pays Moose
const TUCKED_MS = 900; // how long Gibbz shows only his shell after it takes a hit
const FRIENDLY_TEXT = '#ffb0ea';
const RAT_FEAR = 8; // cells down a corridor from which a rat sees Moose, and freezes
const TORCH_CELLS = 55; // on big floors, one torch to this many cells
const ORB_CELLS = 41; // likewise for orbs
const EMPTY_PULL = 3; // an orb is this many times as likely to charge a spell with nothing left
const FOG_EDGE = 0.35; // alpha on cells at the very edge of vision
const FOG_EXPLORED = 0.58; // alpha on cells seen before but out of sight now
const DEPTH_FOG = 5;
const DEPTH_HUD = 5.3; // over the fog, whose dark edge reaches past the maze
const WALL_TORCH_UP = 0.3; // cells above the middle of its cell that a violet torch hangs
const WALL_TORCH_LIGHT = 2; // cells its glow reaches
const DEPTH_FX = 5.5; // spell effects show over the fog
const DEPTH_PLAYER = 6;
// Whoever fuses spells on this floor. The Tinker goes no deeper than TINKER_LAST and the Twins start below it, so they share one place in the code.
const FUSERS = {
  tinker: { key: 'tinker', glow: 0xffa040, text: '#ffc27a', seen: 'The Tinker! Glide into her', far: 'Glide into the Tinker to talk', near: 'Something sizzles on this floor...', sparks: [0xffa040, 0xffe27a, 0xffffff] },
  twins: { key: 'twins', glow: 0x5fe0cc, text: '#8ff0e0', seen: 'The Twins! Glide into them', far: 'Glide into the Twins to talk', near: 'Two voices finish each other\'s sentences...', sparks: [0x5fe0cc, 0xf0a8ff, 0xffffff] },
} as const;
const FRIEND_AWAY: [number, number] = [0.35, 0.65]; // how far from the stairs they wait, as a share of the farthest dead end. All the way would be over 120 swipes back
const FRIEND_GAP = 3; // steps a lost hero stays behind you, so your fights don't happen on top of them
const FRIEND_STEP_MS = 130; // per cell
const FRIEND_HURRY_MS = 75; // and when you're far ahead
const FRIEND_TOUCH = 0.5; // cells between a monster and them that counts as a touch
const SHELL_MS = 4000; // how long Gibbz stays in his shell
const LEAD_AWAY: [number, number] = [0.5, 0.8]; // Petra waits this far from the exit instead, so there's a run to it
const LEAD_STEP_MS = 320; // her pace, per cell
const LEAD_SMASH_MS = 600; // and how long each monster holds her up
const LEAD_REACH = 10; // steps from you that you can still see her, through the fog
const LEAD_LOST_MS = 5000; // out of sight this long, she's gone
const LEAD_CLEARS = 2; // steps of fog she clears round her
const LEAD_NOISE = 10; // steps her noise carries
const CALLED_MS = 5000; // how long a monster that heard it comes after you
const CALLABLE = ['looter', 'goblin', 'skeleton', 'spider', 'rat', 'ogre'];
const SHARD_REACH = 2; // walking steps the ice flies, with Shatter fused
const BRIAR_REACH = 2; // steps the brambles burst out, with Bristle or Ensnare fused
const BRIAR_GLIDES = 2;
const STORM_JUMPS = 5; // with Firestorm fused
const ROLL_REACH = 14; // steps the fire rolls, with Backdraft fused
const ROLL_CELL_MS = 60;
const GUST_DAZE_MS = 1500; // what a Gust leaves alive reels this long
const PET_HEEL = 3; // steps from you that still count as at your heels
const PET_LEAP_MS = 150;
const PET_IDLE_MS = 120; // between looks for a way to you
const SPIRIT_ALPHA = 0.85;
const SPIRIT_LOST = 12; // this many steps behind, your spirit pet appears beside you instead of walking
const PACK = 3; // with Blood Bond fused
const WILD: Kind[] = ['gargoyle', 'double', 'mage', 'treasure', 'ratKing']; // can't be tamed, and neither can champions
const SNARE_TIMES = 2; // how much longer the brambles hold it, with Ensnare
const ROOTED: Kind[] = ['gargoyle', 'ratKing']; // nothing moves these
const QUAKE_NEAR = 3; // steps it reaches, counted straight through walls
const QUAKE_FAR = 5; // from rank 5
const EVERY_WAY: Dir[] = ['N', 'E', 'S', 'W'];
const FLARE_ASIDE = 3; // steps its light goes into side passages, from rank 5
const DAWN_REACH = 12; // walking steps Daybreak's light goes when fused, round every bend
const UNDEAD: Kind[] = ['skeleton', 'ghost', 'necromancer']; // it turns these to dust
const SWAP_CELL_MS = 25; // trading places takes this long for each cell between you
const GUST_CELL_MS = 45; // it blows over a cell in this long
const LURE_ARM_MS = 350; // before a fused decoy can go off, so it doesn't on whatever was at your heels
const ROD_REACH = 2; // steps from a decoy (or from where you were, with Bait and Switch) that Lightning reaches
const ROD_ZAPS = 5; // strikes in a decoy, with Lightning Rod fused
const ROD_GAP_MS = 450; // between them
const HOME_JUMPS = 2; // a mark is good for, with Homeward fused
const WITCH_NEAR = 6; // walking steps Witchlight's light goes when fused
const WITCH_FAR = 14; // and how far it creeps, a step with each swipe
const STEP_FAR = 8; // cells Shadowstep can jump to reach an enemy, when fused
const FLAME_REACH = 8; // walking steps from which a hexed monster is drawn to fire, with Moth to the Flame
const HUNT_CELL_MS = 55; // a pet on the Wild Hunt crosses a cell in this long
const DEPTH_FLY = 80; // coins and sparks on their way to the HUD
const DEPTH_IRIS = 90; // the circle that opens and closes each floor, under the menus
const DEPTH_MENU = 100;

const CLIMB_SURE_MS = 2500; // a ladder takes a second tap within this long
const REVEAL_MS = 2800; // how long the exit beacon pulses before it settles to a faint mark
const TRUE_SIGHT_SWIPES = 10; // how long Reveal shows every enemy, with the True Sight pair
const RECALL_GRACE_MS = 500; // after landing on your mark, nothing can hurt you for this long
const AFTERSHOCK_REACH = 2; // walking steps
const DECOY_TINT = 0xf0d79a;
const LIGHTNING_HOP_MS = 130; // between one enemy struck and the next
const SWEEP_MS = 70; // between one enemy felled by the Avalanche or Reaper trio and the next
const STRINGS_SWIPES = 10; // how long Swap and Tame reach through walls after Reveal, with the Puppeteer trio
const CHANNEL_MS = 1500; // how long a spell at full power takes at most to do its work
const SHADE_ALPHA = 0.45;
const SERVANT_REACH = 2; // steps from which the Gravecaller's servants leap
const WILDFIRE_REACH = 2; // steps the Wildfire trio's fire spreads
const THAW_WARN_MS = 900; // the ice flickers this long before it breaks
const XP_X = 92; // the XP bar, under the floor number
const XP_W = 130;
const BAR_Y = 1200;

// Items: bought from the trader with gold, carried in the bag until tapped.
// `price` is on floors 1 to 3. `rise` is added for each zone after that, rounded, because gold piles up faster the deeper you go.
const ITEMS: { key: Goods; name: string; price: number; rise: number; text: string; desc: string }[] = [
  { key: 'orb', name: 'Spell orb', price: 2, rise: 0.5, text: '#d9a6ff', desc: '+1 spell charge' },
  { key: 'heart', name: 'Heart refill', price: HEART_PRICE, rise: HEART_RISE, text: '#ff8a9a', desc: '+1 heart' },
  { key: 'shield', name: 'Shield', price: 4, rise: 0.7, text: '#ffd166', desc: 'Blocks 1 hit' },
];
// Sold once per floor, if you have the Rare goods upgrade. Not a bag item: the card waits for you on the next floor.
const SCROLL = { key: 'scroll' as const, name: 'Level-up card', price: 10, text: '#7bdff2', desc: 'Pick it next floor' };
// Sold from floor SPECIALS_FROM on, on their own tab, one of each per floor. They work as soon as they're bought, so they take no bag space:
// the potion waits for the next boss, the other two last for this floor.
type Special = 'brew' | 'watch' | 'kit';
const STALLS = RARES.length; // at the goblin market: one special each
const KIT_USES = 3;
const SPECIALS: { key: Special; name: string; price: number; text: string; desc: string; bought: string; sold: string }[] = [
  { key: 'brew', name: 'Battle potion', price: 8, text: '#ffb066', desc: `Next boss: +${Math.round(POTION_HIT * 100)}% hits, ${POTION_TURNS} turns`, bought: 'You\'ll drink it as the next boss fight starts', sold: 'You already have one for the next boss' },
  { key: 'watch', name: 'Watcher\'s scroll', price: 5, text: '#7bdff2', desc: 'See all monsters here', bought: 'Every monster on this floor shows itself', sold: 'You can already see every monster here' },
  { key: 'kit', name: 'Trap kit', price: 6, text: '#b9d977', desc: `Disarms ${KIT_USES} traps here`, bought: `Your next ${KIT_USES} traps won't go off, and spikes stay down`, sold: '"One kit a floor, young one."' },
];
const SPECIALS_COLOR = 0x4fe0a0; // their tab, which flashes until you open it
const SPECIALS_TEXT = '#7dffc4';
const FLASH_MS = 400;
type Ware = Goods | 'scroll' | Special;
const heartsText = (n: number) => `+${n} heart${n === 1 ? '' : 's'}`;
const CRUMBS: Record<Food, number[]> = { bread: [0xe0a052, 0xffe9c0, 0xa8642c], potato: [0xd9b26a, 0xfff0b8, 0x94683a] };
const isSpecial = (key: Ware): key is Special => SPECIALS.some((s) => s.key === key);
const TRADER_MIN_DIST = 5; // walking steps from the start, when the maze allows it

// Monsters. Looters wander nonstop; goblins wait until they spot you down a straight corridor, then charge.
// Skeletons (from level 3) wander until they spot you, then hunt you through the maze; killed, they rise again elsewhere.
// Spiders (from level 4) wander, spinning webs. A web stops your glide, and every spider near enough rushes to where you're caught.
// Rats (from level 5) sprint around at random: glide into one head-on and it takes a gold as it dies, from behind or the side it's an easy kill.
// One that runs into you while you stand still bites.
// Ghosts (from level 8) drift through walls and close in when near: a touch freezes you and steals one spell charge.
// The treasure goblin (on one floor in three from level 2, not in src/spawns.ts) isn't a monster: he never hurts you, and nothing kills him.
// He runs once you see him, and vanishes when he's been out of your sight for long enough. Catch him for a prize (src/treasure.ts).
// Ogres (from level 7) plod towards you and slam the cells ahead: 2 hearts, but a miss leaves one stunned and helpless.
// Gliding into one bounces you off, and hurts if you run into its face. It only dies that way while stunned, frozen or hexed.
// Rogues (from level 10) lurk unseen in dead ends and never move. Once one spots you it throws daggers down the corridor.
// Necromancers (from level 17) run from you. While one lives, monsters that die near it rise again and pay nothing.
// Your double (from level 20) glides whenever you do, as in a mirror: the same way up and down, the other way left and right.
// Meeting it head-on costs a heart. Caught from behind, or pinned against a wall, it shatters.
// A wizard ('mage', from level 22, one a floor, not in src/spawns.ts) appears near you out of thin air, throws a fireball and vanishes again.
// Lamp moths (from level 25) flutter to your light, faster while a torch burns. One that reaches you takes the light and no heart:
// you see one step until you catch it, take a torch, or leave the floor. It glows with it, right through the fog.
// Gargoyles (from level 28) are stone while you face them: your last swipe points their way, with nothing in between. Look away and one
// near you creeps up, rears and strikes, then crumbles. Stone stops you like a wall. Spells and fire destroy it, arrows don't.
// Hellhounds (from level 31) pick up your scent where you've walked and follow your very steps, out of sight or not. Their glowing prints
// show on your trail through the fog. Glide into one and it yelps and runs; the second time it dies. A jump (Blink, Recall, a mirror) breaks the trail.
// Champions (on one floor in every zone) are ordinary monsters, bigger and glowing, with one trick: fast, split in two, or
// shielded against the first hit. The last blow pays a prize like the treasure goblin's (src/champion.ts).
// The rat king (only in his nest, a strange floor) wanders until something hits him, then runs for a while. Three hits kill him. If he walks into you it costs a heart.
// How many of each live on a floor, and what they pay, is in src/spawns.ts.
// A lost hero: waiting in a dead end, or on the way out behind you.
type Follower = { who: Friend; img: Phaser.GameObjects.Image; x: number; y: number; path: [number, number][]; following: boolean; stepping: boolean; seen: boolean; asked: boolean; wait: number; shell: number; hid: boolean; away: number; there: boolean }; // `shell` and `hid` only for one with a shell: ms left in it, and whether he's used it. `wait`, `away` and `there` only for one who leads: ms to her next step, ms out of your sight, and whether she's at the exit

// Your spirit pet at your heels, while it isn't in a monster. Only a picture: nothing meets it.
/** `at`: where they come from, on the screen. `hide`: what they step out of, or turn out to be. `after`: once they've had their say. */
type Coming = { who: DeedHero; at: { x: number; y: number }; hide?: Phaser.GameObjects.Image; after?: () => void };
type Beast = { img: Phaser.GameObjects.Image; x: number; y: number; busy: boolean; wait: number };
// A monster your spirit pet is in. It's out of `enemies` from then on, so nothing takes it for one.
type Peril = 'burn' | 'spikes' | 'vent'; // what can kill a monster a spell moves
type Pet = {
  img: Phaser.GameObjects.Image;
  ring: Phaser.GameObjects.Ellipse; // on the floor under it
  marks: Phaser.GameObjects.Text; // a heart for each kill it has left
  x: number;
  y: number;
  busy: boolean; // mid-step or mid-leap
  wait: number;
  kills: number; // left
  bond: boolean; // Blood Bond: its first kill hasn't paid yet
  prey?: Enemy; // what it's leaping at
  servant?: boolean; // the Gravecaller's: nobody's pet is in it
  hunting?: boolean; // charging down a corridor, with the Wild Hunt trio
};

/** Two monsters fighting. `at`: their cells, so it ends if a spell moves either. */
type Duel = { a: Enemy; b: Enemy; at: string; ms: number; beat: number };

type Enemy = {
  kind: Kind;
  x: number; // the cell it occupies (or is stepping into)
  y: number;
  fx: number; // the cell it is stepping out of
  fy: number;
  dir: Dir | null; // looter/skeleton/rat: last direction walked; goblin: current charge, null while idle
  hunt: { x: number; y: number } | null; // skeleton/ogre: where it last saw you; spider: where its web caught you; ghost/rogue: set while it's after you; necromancer: set while it runs from you
  wait: number; // ms before its next step
  stepping: boolean;
  dead: boolean;
  frozen: number; // ms of ice left; a frozen enemy can't act and is free to hit
  glide: Dir | null; // your double: the way it's gliding, null while it stands
  glided: number; // your double: cells covered so far on this glide
  rising: number; // ms until one a necromancer raised can act
  raised: boolean; // a necromancer brought it back, which only works once
  shown: number; // necromancer: ms it still glows through the fog after raising something
  hidden: boolean; // rogue: not spotted you yet, so you can't see it
  windup: number; // ogre: ms until its slam lands; rogue: until the dagger leaves its raised hand
  stunned: number; // ogre: ms it stays helpless after a miss
  slam: { x: number; y: number }[]; // ogre: the cells it's about to hit
  marks: (Phaser.GameObjects.Rectangle | Phaser.GameObjects.Text)[]; // ogre: the red cells, or the stars while stunned; rogue: the red cell while its arm is up
  hexed: number; // ms of Hex left: wanders like a looter
  friend?: boolean; // took Wick for one of its own: hexed all floor, and never hurts him
  ice: Phaser.GameObjects.Rectangle | null;
  drawn?: boolean; // Moth to the Flame has been named over it
  sipped?: boolean; // Siphon, fused, had its heart already
  moreXp: number; // on top of the usual, for monsters that aren't here: on this difficulty level, or since the mazes got smaller
  loot: number; // a looter out of a mystery sack: your gold, which he runs off with
  gold: number; // dropped when killed; a skeleton that has risen again is worth nothing
  thief: boolean; // a rat met head-on: it pays no gold
  lamp: boolean; // moth: it has your light
  flit: number; // moth: steps left of its dash away with it
  home: { x: number; y: number }; // gargoyle: where it goes when you're not near
  stared: number; // gargoyle: ms you've faced it without a break
  scent: number; // hellhound: how far along your trail it is, or -1 while it hasn't got your scent
  called: number; // ms it still comes after you, having heard Petra
  scared: boolean; // a rat that sees Moose, and doesn't dare move
  lost: number; // hellhound: ms before it can pick up your scent again
  yelped: boolean; // hellhound: you've run into it once, so the next time kills it
  walk: Phaser.Tweens.Tween | null; // the step it's taking
  prey?: boolean; // your pet is in the air: held in place until it lands
  banished: boolean; // a Banish bolt is on its way: held in place, and never rises again
  champ: Trick | null; // a champion, and its trick
  half: boolean; // one of the two a champion split into
  guard: boolean; // a champion's shield is up: it takes the next hit, whatever that is
  aura: Phaser.GameObjects.Image | null; // a champion's glow
  ring: Phaser.GameObjects.Arc | null; // and its shield
  lives: number; // the rat king: hits he still takes
  spared: number; // and until when none counts
  runs: number; // and until when he runs
  phase: number; // so they don't all blink and bob together
  duel: Duel | null; // at a brawl: the fight it's in, which makes it free to hit
  rest: number; // and ms before it picks another
  img: Phaser.GameObjects.Image;
};
// Traps: the last row whose `from` you've reached. About as many to a cell on every floor, so change this along with the maze sizes.
// Spikes (from level 6) shoot up behind you once you've passed over them: a wall for you, but monsters slip through.
// Arrow slits (from level 9) sit in a wall at the end of a corridor and shoot slow arrows at you, which also hit monsters.
// Smoke bombs (from level 13) are unseen until you step on one. The smoke stays all floor, and only a torch sees through it.
// Flame vents (from level 14) glow, then erupt, on a steady beat. The fire hurts you and kills monsters, but only ones chasing you step on a vent.
// Linked mirrors (from level 19) come in pairs, in dead ends: enter one and you step out of the other. Monsters keep off them.
// False doors (from level 25) look like the exit but for their flames, which hang upside down, and the eyes that open in them now and then. They bite.
// Shifting runes (from level 28) glow on the floor. Step on one and the walls near you move, never cutting off the exit.
// Brimstone (from level 31) is cracked floor over fire, in patches where you'd stop. Stand on it and it heats up, glows, then burns. Monsters too.
type Trap = 'spikes' | 'arrows' | 'smoke' | 'vents' | 'mirrors' | 'doors' | 'runes' | 'brimstone'; // mirrors: how many pairs; brimstone: how many patches
const TRAPS: { from: number; what: Partial<Record<Trap, number>> }[] = [
  { from: 1, what: {} },
  { from: 6, what: { spikes: 1 } },
  { from: 9, what: { spikes: 1, arrows: 1 } },
  { from: 10, what: { spikes: 2, arrows: 1 } },
  { from: 13, what: { spikes: 1, arrows: 1, smoke: 1 } },
  { from: 14, what: { spikes: 1, arrows: 1, smoke: 1, vents: 2 } },
  { from: 16, what: { spikes: 1, arrows: 1, smoke: 1, vents: 1 } },
  { from: 19, what: { spikes: 1, arrows: 1, smoke: 1, vents: 1, mirrors: 1 } },
  { from: 20, what: { spikes: 1, arrows: 2, smoke: 1, vents: 1, mirrors: 1 } },
  // Deep runs only, on the same climb.
  { from: 25, what: { spikes: 1, arrows: 2, smoke: 1, vents: 1, mirrors: 1, doors: 2 } },
  { from: 28, what: { spikes: 2, arrows: 2, smoke: 1, vents: 1, mirrors: 1, doors: 1, runes: 2 } },
  { from: 31, what: { spikes: 2, arrows: 2, smoke: 1, vents: 1, mirrors: 1, brimstone: 5 } },
];
type Fade = { x: number; y: number; d: Dir; t: number; img: Phaser.GameObjects.Image }; // t: ms into its beat, which starts as it comes back
const trapsOn = (level: number) => TRAPS.filter((t) => t.from <= level).pop()!.what;
type Slit = { img: Phaser.GameObjects.Image; x: number; y: number; dir: Dir; wait: number; aim: number }; // dir: the way it shoots; aim: ms until the shot, 0 while idle
const TRAP_SAFE = 4; // traps sit at least this many walking steps from the start
const SPIKES_MS = 8000; // how long they stay up, so nothing is cut off for good
const SPIKES_WARN_MS = 1200; // they shake this long before sinking
const ARROW_MIN_LINE = 4; // cells of straight corridor a slit needs, counting its own
const ARROW_SIGHT = 6; // cells down the corridor it notices you
const ARROW_AIM_MS = 500; // it glows red this long before each shot
const ARROW_GAP_MS = 3000; // between shots
const ARROW_MS = 330; // per cell
const VENT_REST_MS = 2400; // a vent's beat: cold, then glowing, then fire
const VENT_GLOW_MS = 1000;
const VENT_FIRE_MS = 800; // shorter than INVULN_MS, so one eruption never costs two hearts
const TRAP_THROUGH_FOG = 0.5; // alpha of a hot vent or slit you can't see directly, so a long glide never hurts you without warning
const MIRROR_NEAR = 5; // one mirror of a pair is among this many dead ends nearest the start, so you're likely to find it
const MIRROR_APART = 12; // walking steps between the two, when the maze allows it
const MIRROR_MS = 170; // to step in, and again to step out
const MIRROR_GRACE_MS = 700; // nothing can hurt you for this long after you step out
const SMOKE_REACH = 3; // walking steps the smoke spreads
const SMOKE = 0x3b3649;
const SMOKE_PUFF = 0x4a445b;
const MEET_GRACE_MS = 700; // nothing can hurt you for this long after a first-meeting card
const MEET_FROM_MS = 450; // the floor has opened by then, so a card doesn't come up over the dark
const DOOR_CARD_MS = 260; // a false door shows its teeth first
const INVULN_MS = 1000; // after a hit, no further hearts lost for this long
const ENEMY_SAFE = 5; // enemies spawn at least this many walking steps from the start
const GOBLIN_SIGHT = 4; // cells, straight down a corridor
const GOBLIN_STEP_MS = 350;
const GOBLIN_WINDUP = 300; // pause between spotting you and charging
const SKELETON_SIGHT = 5; // cells, straight down a corridor
const SKELETON_HUNT_MS = 450; // per cell while hunting; wandering uses looter pace
const SPIDER_REACH = 8; // walking steps from which a spider feels you caught in a web
const SPIDER_SIGHT = 5; // cells, straight down a corridor: while it rushes, it follows you this far
const SPIDER_RUSH_MS = 300; // per cell
const SPIDER_START_MS = 450; // from the web breaking to its first step
const WEBS_AT_START = 2; // per spider
const WEBS_MAX = 5; // on the floor at once, per living spider
const SPIN_CHANCE = 0.35; // that it leaves a web in a cell that can hold one
const TREASURE_SAFE = 8; // he starts at least this many walking steps from the start
const TREASURE_WALK_MS = 700; // per cell, until you see him
const SACK_RUN_MS = 420; // a looter with your gold: a bot that takes 0.6 s over each swipe always caught him, in 4 to 12 s
const TREASURE_RUN_MS = 250; // a player who takes 0.6 s over each swipe catches him about two times in three, with no monsters about
const TREASURE_START_MS = 450; // from seeing him to his first step
const TREASURE_CLEAR = 8; // walking steps from you at which he stops running
const TREASURE_LOST_MS = 5000; // out of your sight this long, he's gone
const CHEST_TEXT = '#c4a8ff';
const KEY_KINDS: Kind[] = ['goblin', 'looter', 'skeleton', 'spider', 'rat', 'ogre']; // who can carry a vault's key: ordinary monsters that walk about
const KEY_COLOR = '#ffd166';
const CHAMPION_KINDS: Kind[] = ['goblin', 'looter', 'skeleton', 'spider', 'rat']; // ordinary monsters that one hit kills
const CHAMPION_SIZE = 1.3;
const HALF_SIZE = 0.8;
const CHAMPION_PACE = 0.65; // a fast one takes this share of the usual time over each step
const GUARD_STUN_MS = 1300; // it reels this long once its shield breaks, and is free to hit
const SPLIT_REACH = 5; // the halves land within this many walking steps of where it fell
const TREASURE_COLORS = [0xffd166, 0xfff3a0, 0xf2c53d];
const NO_TRADER_FROM = 31; // he won't go down there
const HOUND_SAFE = 10; // it starts at least this many walking steps from the start
const HOUND_NOSE = 7; // walking steps from which it smells your trail
const HOUND_STEP_MS = 340; // per cell on your trail
const HOUND_FLEE_MS = 230;
const HOUND_CROUCH_MS = 450; // beside you, before it springs
const HOUND_SPRING_MS = 170;
const HOUND_YELP_MS = 8000; // without your scent, after you run into it
const HOUND_LOST_MS = 2500; // or after you break the trail
const PAW_MS = 1500; // how long its prints glow
const BRIM_CELLS = 3; // most cells in a patch
const BRIM_GLOW_MS = 900; // stood on this long, it starts to glow
const BRIM_BURN_MS = 2600; // and now it burns
const BRIM_COOL = 0.7; // it cools at this share of the speed it heats
const MOTH_SENSE = 9; // walking steps from which it finds your light
const MOTH_MS = 620; // per cell
const MOTH_LIT_MS = 400; // while a torch burns
const MOTH_FLIT = 7; // steps it dashes with your light, before you can hope to catch it
const MOTH_FLIT_MS = 120;
const MOTH_FLEE_MS = 520;
const MOTH_SAFE = 6; // walking steps from you at which it stops running
const GARGOYLE_SENSE = 7; // walking steps from which it comes for you
const GARGOYLE_SAFE = 9; // it starts at least this many from the start
const GARGOYLE_STEP_MS = 260; // it moves in lurches: a quick step, then a wait
const GARGOYLE_WAIT_MS = 550;
const GARGOYLE_REAR_MS = 750; // it rears up beside you this long before it strikes: turn to face it, or go
const GARGOYLE_CRACK_MS = 5000; // stared at for this long it starts to crack
const GARGOYLE_STARE_MS = 9000; // and now it falls apart, so one can never trap you for good
const RUNE_REACH = 4; // cells around you whose walls move
const RUNE_SHIFTS = 8; // walls that open, and as many that close
const DOOR_NEAR = 0.45; // false doors are at least this share of the longest walk from the start
const DOOR_LOOK_MS = 3200; // between looks
const DOOR_EYES_MS = 420; // how long the eyes stay open
const MAGE_FROM = 22; // the first level with a wizard
const MAGE_AWAY_MS = [7000, 11000]; // between visits
const MAGE_RETRY_MS = 300; // when there's nowhere to appear just now
const MAGE_NEAR = 2; // cells from you that it appears, straight down a corridor
const MAGE_FAR = 5;
const MAGE_SHIMMER_MS = 700; // the air shimmers this long before it's there
const MAGE_AIM_MS = 1000; // from appearing to the fireball: your first chance to hit it
const MAGE_LINGER_MS = 1100; // from the fireball to vanishing: your second
const FIREBALL_MS = 190; // per cell
const DOUBLE_REACH = 8; // cells, walls ignored: this near, your double copies you, and you can see it through the fog
const DOUBLE_STEP_MS = 75; // per cell, a little slower than you, so you can catch it
const MIRRORED: Record<Dir, Dir> = { N: 'N', S: 'S', E: 'W', W: 'E' };
const NECRO_REACH = 10; // cells, walls ignored: monsters that die this near rise again
const NECRO_SIGHT = 5; // cells, straight down a corridor: it runs when it sees you
const NECRO_SAFE = 7; // walking steps from you at which it stops running
const NECRO_WALK_MS = 850; // per cell
const NECRO_RUN_MS = 600; // slow enough that a chase ends, even at an unhurried pace
const RAISE_MS = 2600; // from a death to rising again
const RAISE_GAP = 3; // they rise at least this many walking steps from you
const RISING_MS = 900; // they stand still this long first
const NECRO_SHOWN_MS = 3000; // raising something shows the necromancer through the fog this long
const ROGUE_SIGHT = 4; // cells, straight down a corridor
const ROGUE_ALERT_MS = 800; // from spotting you to raising its arm
const ROGUE_WINDUP_MS = 400; // arm up: the only time touching it hurts
const ROGUE_GAP_MS = 1400; // after a throw
const DAGGER_MS = 110; // per cell
const EMBER_MS = 90; // between embers rising off torches and fires
const DANGER = 'danger'; // the red screen edge at one heart
const DIR_ANGLE: Record<Dir, number> = { N: -90, E: 0, S: 90, W: 180 }; // for sprites drawn pointing east
const OGRE_STEP_MS = 900;
const OGRE_REACH = 2; // cells its slam covers, straight down a corridor
const OGRE_WINDUP_MS = 1000;
const OGRE_STUN_MS = 2000;
const OGRE_REST_MS = 1200; // after a slam that landed, or after you ran into its face
const BOUNCE_MS = 140; // being thrown back off an ogre
const GHOST_SIGHT = 5; // cells, walls ignored: closer than this it comes for you
const GHOST_GLIMPSE = 3; // you see it this many cells away, even inside the walls
const GHOST_DRIFT_MS = 950;
const GHOST_HUNT_MS = 650;
const CHILL_MS = 2000; // how long its touch freezes you
const RAT_TURN_CHANCE = 0.1; // per step, that it stops and turns around
const RAT_TURN_MS = 350; // it faces the new way this long before running
const SKELETON_RESPAWN_MS = 3000;
const SKELETON_RESPAWN_DIST = 8; // rises at least this many walking steps from you, out of your sight
const DEPTH_ENEMY = 1;
const DEPTH_TRADER = 0.5;
const DEPTH_GROUND = 0.6; // fire and brambles
const HEX_TINT = 0xb49cff;
const HEX_WARN_MS = 1500; // the tint flickers this long before a hex ends

type Hold = { ms: number; down: () => boolean };
type Stride = { d: Dir; beat: number; turned: Set<string> }; // turned: the corners this run has been round
type Glide = { path: { x: number; y: number }[]; met: { x: number; y: number } | null; spikes: { x: number; y: number } | null };

export class MazeScene extends Phaser.Scene {
  private level = 1;
  private cols = 7;
  private rows = 10;
  private cell = 72;
  private open: Set<Dir>[][] = [];
  private px = 0;
  private py = 0;
  private player!: Phaser.GameObjects.Image;
  private enemies: Enemy[] = [];
  private sight = new Map<string, number>(); // cells the player can see right now
  private hearts = 3;
  private relics: Relic[] = [];
  private calling!: CallingState; // your class
  private servants: Pet[] = []; // the Gravecaller's, who follow and fight as a possessed monster does
  private channelled: { spell: Spell; until: number } | null = null; // the Channeler's last cast at full power, while it's at work
  private still = 0; // ms the Shade has stood in one place
  private stillAt = ''; // which
  private veiled = false; // and monsters can't see them
  private serving = false; // while one of them kills
  private ends = new Set<string>(); // the dead ends the Pathfinder has explored on this floor
  private relicTurns = 0;
  private glided = 0; // cells into this glide, counting the one you're entering
  private heelUsed = false; // the Spring heel has broken its wall on this floor
  private heelAt = ''; // the wall you last bumped into, for the second hit
  private compassLeft = 0; // swipes that the Old compass still points for
  private needle?: Phaser.GameObjects.Graphics;
  private maxHearts = 3;
  private heartSize = 3; // smaller when there are many
  private mode: Mode = 'gaming'; // the difficulty level: `rules` has what it changes
  private rules = modeInfo('gaming');
  private perks: Perks = {}; // the permanent upgrades this run has
  private boons: Boons = {}; // taken this run
  private well: Spell | null = null; // the spell with the Deep well boon
  private wind = false; // Second wind is still to be used
  private windIcon?: Phaser.GameObjects.Image;
  private rerolls = 0;
  private ladders = 0;
  private ladderUi?: { bg: Frame; icon: Phaser.GameObjects.Image; count: Phaser.GameObjects.Text };
  private climbing = false; // the ladder button is waiting for its second tap
  private climbTimer?: Phaser.Time.TimerEvent;
  private scrollSold = false;
  private potion = false; // bought, for the next boss
  private watching = false; // a watcher's scroll shows every monster on this floor
  private kit = 0; // traps the trap kit can still disarm on this floor
  private kitSold = false;
  private startFloor = 1; // where this run began
  private log = newTally(); // what this run counts, for the run log
  private floorLog!: FloorTally; // this floor's part of it
  private deep = false; // see Carry
  private seed!: SeedSpot; // this floor's number
  private foes!: Foes; // the alternate bosses of this run
  private guests!: Guests; // who the number says was here at first, and who may have left since
  private held = new Set<string>(); // while the floor is made: cells of monsters that are gone for good, kept free so nothing else moves
  private star: Enemy | null = null; // the monster the champion is, or was
  private bagSize = 3;
  private heartImgs: Phaser.GameObjects.Image[] = [];
  private invulnUntil = 0;
  private cleared = 0; // floors cleared and bosses beaten this run
  private beaten = 0;
  private gold = 0;
  private goldText!: Phaser.GameObjects.Text;
  private goldIcon!: Phaser.GameObjects.Image;
  private danger?: Phaser.GameObjects.Image; // red edges while you're on your last heart
  private heartbeat?: Phaser.Tweens.Tween;
  private spells: Known[] = [];
  private xp = 0;
  private playerLevel = 1;
  private picks = 0;
  private slotPicks = 0;
  private cards: Card[] = [];
  private choosing = false; // the level-up screen is open
  private xpBar!: Phaser.GameObjects.Rectangle;
  private xpText!: Phaser.GameObjects.Text;
  private orbsMarked = false; // Reveal at rank 5 leaves the orbs visible through the fog
  private bag: Item[] = [];
  private bagUi: { bg: Frame; icon: Phaser.GameObjects.Image; gives: Phaser.GameObjects.Text }[] = [];
  private pickingOrb = false; // a bag orb was tapped: the next spell tapped gets a charge
  private shield = false;
  private shieldBubble!: Phaser.GameObjects.Arc;
  private saved!: Carry; // what the save holds: this floor's starting state, minus any hearts and shield lost since
  private trader!: Phaser.GameObjects.Image;
  private traderX = 0;
  private traderY = 0;
  private footing = false; // Sure-footed: the next web, arrow, vent or smoke bomb does nothing
  private bootsIcon?: Phaser.GameObjects.Image;
  private traderSeen = false; // once seen he stays on the map
  private traderMet = false; // you've had him in sight yourself, so the Trader's bell can call him
  private bellRung = false; // it works once a floor
  private bellUi?: { bg: Frame; icon: Phaser.GameObjects.Image };
  private spot!: OutcastSpot; // the floor the Outcast waits on, in this part of the dungeon
  private outcast: Phaser.GameObjects.Image | null = null; // null on floors without him, and once you've taken his bet
  private outcastX = -1;
  private outcastY = -1;
  private outcastSeen = false;
  private bets = 0; // won this run
  private carved: Runes = {}; // the Runesmith's runes on your spells
  private casts: Casts = {}; // towards Echo's next free one
  private castHere = new Map<Spell, number>(); // times you've cast each spell on this floor, for Haste
  private spends = 0; // every cast so far, free ones too
  private shelterUntil = 0; // the Shelter rune keeps you safe until then
  private shelterRing!: Phaser.GameObjects.Arc;
  private smithSpot!: SmithSpot; // the floor the Runesmith is on, in this part of the dungeon
  private smith: Phaser.GameObjects.Image | null = null; // null on floors without him
  private smithX = -1;
  private smithY = -1;
  private smithSeen = false;
  private twinsSpot!: TwinsSpot; // the floor the Twins are on
  private tinkerSpot!: TinkerSpot; // and the one the Tinker is on
  private twins: Phaser.GameObjects.Image | null = null; // either of them (`fuser`). Null on floors without them, and once they've fused something
  private twinsX = -1;
  private twinsY = -1;
  private twinsSeen = false;
  private midFloor = false; // you're picking the spell for the slot a fusion freed, in the middle of a floor
  private briarGlides = 0; // glides still to leave brambles, with Bristle fused
  private judging = false; // True Sight, fused: its strike is still to come
  private runesBought = 0; // from the Runesmith, this run
  private smithDone = false; // he has carved you one on this floor
  private closeSmith?: () => void; // set while his menu is open
  private hero!: Hero; // who this run belongs to
  private petra = false; // it's her, and she has rules of her own
  private moose = false; // it's him, and rats are terrified
  private halvedOn = 0; // the floor Nib last got his half price on
  private halfTag: Phaser.GameObjects.GameObject[] = []; // in the trader's shop
  private dodged = 0; // the zone the Broom Rider last dodged a hit in
  private dodgeIcon?: Phaser.GameObjects.Image; // or Gibbz's shell
  private shellReady = false; // Gibbz's shell will still take a hit on this floor
  private freeFirst = false; // Sitka hasn't cast anything on this floor yet
  private befriends = false; // no monster has spotted Wick on this floor yet
  private friendSpot!: FriendSpot; // the floor a lost hero is on
  private friend: Follower | null = null; // null on floors without one, and once they've left
  private friendX = -1; // where they wait, until they follow you
  private friendY = -1;
  private stairs: { img: Phaser.GameObjects.Image; glow: Phaser.GameObjects.Image } | null = null; // the way you came in, shown while they do
  private closeTalk?: () => void; // set while they talk
  private vaultSpot!: VaultSpot; // the floor with the locked vault, in this part of the dungeon
  private vault: Phaser.GameObjects.Image | null = null; // null on floors without one
  private chestSpot!: ChestSpot; // the floor with the cursed chest, in this part of the dungeon
  private chest: Phaser.GameObjects.Image | null = null; // null on floors without one
  private chestX = -1;
  private chestY = -1;
  private chestSeen = false;
  private chestIsLatch = false; // he has stood up out of it, and holds the lid open for you
  private curse: Cursed | null = null;
  private curseUi?: Phaser.GameObjects.Container;
  private lifted = false; // a curse ended with the floor before this one
  private vaultX = -1;
  private vaultY = -1;
  private vaultSeen = false; // on the map
  private vaultMet = false; // and in sight, at least once
  private bearer: { e: Enemy; glow: Phaser.GameObjects.Image; icon: Phaser.GameObjects.Image; met: boolean } | null = null; // the monster with its key
  private keyDrop: { x: number; y: number; img: Phaser.GameObjects.Image; glow: Phaser.GameObjects.Image } | null = null; // the key on the floor
  private hasKey = false;
  private keyUi?: Phaser.GameObjects.Image;
  private heroesMet: Found[] = []; // on this run
  private deedSpot!: DeedSpot; // what this floor has added to the lifetime counts (src/deeds.ts)
  private deedsNow: Deeds = {}; // and what you've done since it last started
  private coming?: Coming; // a hero who introduces themselves as soon as the maze can stop
  private arrivals: { msg: string; color: string }[] = []; // to read as the floor starts
  private hoards = 0;
  private bonus = 0;
  private treasure!: TreasureSpot; // whether the treasure goblin is on this floor
  private champion!: ChampionSpot; // the floor this zone's champion is on
  private championMet = false;
  private fork!: ForkSpot; // where the stairs split in this zone
  private strange!: StrangeSpot; // whether this floor has a twist
  private stolen: { relic: Relic; curse: Curse } | null = null; // on offer at the stall you're at
  private bargains: Bargain[] = []; // bought at the market on this floor
  private stalls: { x: number; y: number; rare: Rare; seen: boolean; img?: Phaser.GameObjects.Image; icon?: Phaser.GameObjects.Image }[] = []; // the goblin market's
  private kingMet = false;
  private hoard = 0; // gold the rats took to their king, and how much of it the save lost
  private hoardSaved = 0;
  private portalDue = false; // his hoard opens as soon as the hit-stop is over
  private treasureLost = -1; // ms he's been out of your sight; -1 until you first see him
  private shopOpen = false;
  private shopMenu!: Phaser.GameObjects.Container;
  private shopGold!: Phaser.GameObjects.Text;
  private shopMsg!: Phaser.GameObjects.Text;
  private shopTab: 'goods' | 'specials' = 'goods';
  private specialsSeen = false; // you've opened that tab on this floor, so it stops flashing
  private shopTabs?: Phaser.GameObjects.Container; // none until he has specials
  private shopLeave!: Phaser.GameObjects.Text; // the label on the Leave button
  private shopRows = new Map<Ware, { row: Phaser.GameObjects.Container; desc: Phaser.GameObjects.Text; price: Phaser.GameObjects.Text; usual: Phaser.GameObjects.Text; buy: Phaser.GameObjects.Container; use?: Phaser.GameObjects.Container }>();
  private lockedCard?: Phaser.GameObjects.Container; // the level-up card's row, dimmed, until you have Rare goods
  private shopSpells: Phaser.GameObjects.Container | null = null; // choosing the spell for an orb used in the shop
  private ox = 0;
  private oy = 0;
  private moving = false;
  private pose?: Phaser.Tweens.Tween; // the hero's lean or squash
  private emberWait = 0; // ms until the next ember
  private nudge?: Phaser.Tweens.Tween; // the hero bumping into a wall
  private trapproof = false; // Fojo: no trap does anything to him
  private foiled = new Set<string>(); // the traps that have already said so on this floor
  private daggers: { img: Phaser.GameObjects.Image; dir: Dir; left: number; ms: number; arrow: boolean; by?: Enemy; slit?: Slit; missed?: boolean }[] = []; // left: pixels to the wall; ms: per cell; arrow: hits monsters too (arrows and fireballs); by: who threw it
  private slits: Slit[] = [];
  private vents = new Map<string, { img: Phaser.GameObjects.Image; flame: Phaser.GameObjects.Image; t: number; foiled?: number }>(); // t: ms into its beat
  private glasses = new Map<string, { img: Phaser.GameObjects.Image; to: [number, number] }>(); // linked mirrors, and where each leads
  private glassUsed = false; // the first trip on this floor explains itself
  private bombs = new Set<string>(); // unseen smoke bombs
  private doubleMet = false; // likewise for your double
  private fakes = new Map<string, Phaser.GameObjects.Image>(); // false doors
  private meeting?: MeetCard; // a first-meeting card is open
  private sprung: MeetKey[] = []; // what has just gone off, for a card about something you couldn't see before
  private terrain = new Map<string, MeetKey>(); // the ground in each cell that has a card of its own: it opens once the cell is in sight
  private ice = new Set<string>(); // you slide past openings here
  private sand = new Set<string>(); // cells you wade through
  private water = new Set<string>(); // and these, on a flooded floor
  private tides: string[][] = []; // the cells still dry there, in the order they'll flood
  private floodedRings = 0; // how many of those are under water
  private tide = 0; // ms since you arrived there
  private drifting = 0; // coins still to float in
  private drifted = 0; // and those that have
  private coins = new Map<string, { img: Phaser.GameObjects.Image; n: number }>(); // gold on the floor
  private duels: Duel[] = [];
  private toFade: Laid['walls'] = []; // where they go
  private fading: Fade[] = [];
  private gates: (Gate & { img?: Phaser.GameObjects.Image })[] = [];
  private shut = new Set<string>(); // the steps those don't let anyone take, as x,y,d
  private wallTorches = new Map<string, Phaser.GameObjects.Image>(); // violet torches, by the cell under each: they hang on its north wall
  private torchlit = new Map<string, number>(); // the cells they light, and steps from the nearest. You can see what's there, but it isn't in your sight
  private here = 0; // ms played since you arrived
  private kept: Dir | null = null; // the last swipe made mid-glide, or under way as a card opened: it's made as soon as you can move
  private swipes = new SwipeReader();
  private hold: Hold | null = null; // what made your last swipe is still down, so you'll run on
  private stride: Stride | null = null; // how your last glide ended, if a run can go on from there
  private spotted = false; // a danger has been in view since that glide began
  private keysDown = new Set<string>();
  private spentFinger: Phaser.Input.Pointer | null = null; // it swiped, and was still down as a menu opened: lifting it mustn't press anything
  private spentTime = 0; // when that finger went down
  private early = true; // the finger on the screen went down before the card could be closed
  private frozenAt = 0; // when setFrozen() stopped the clock
  private seenKinds = new Set<Kind>(); // new monsters met on this floor, noted for the title screen
  private facing: Dir | null = null; // the way you last swiped
  private runes = new Map<string, Phaser.GameObjects.Image>(); // shifting runes
  private trail: [number, number][] = [[0, 0]]; // every cell you've walked since you last jumped, for hellhounds
  private brimstone = new Map<string, { hot: Phaser.GameObjects.Image; heat: number }>(); // heat: ms
  private brimMet = false; // it explains itself once a floor
  private lampThief: Enemy | null = null; // the moth that has your light
  private lampText!: Phaser.GameObjects.Text;
  private kitText!: Phaser.GameObjects.Text;
  private callingText!: Phaser.GameObjects.Text;
  private necroGlow: Phaser.GameObjects.Image | null = null; // on the necromancer, while its magic shows it
  private lampGlow: Phaser.GameObjects.Image | null = null; // your light, in its keeping
  private mageWait = Infinity; // ms until the wizard's next visit; Infinity while it's here, dead, or not on this floor
  private mageGold = 2; // what it's worth, kept while it's away
  private necroMet = false; // the necromancer's first raising on this floor explains itself
  private smoke = new Set<string>(); // cells full of smoke
  private spikes = new Map<string, { img: Phaser.GameObjects.Image; up: number }>(); // up: ms until they sink, 0 while down
  private slideDir: Dir | null = null; // the way you're gliding
  private chill = 0; // ms a ghost's touch still holds you
  private chillIce: Phaser.GameObjects.Rectangle | null = null;
  private done = false;
  private paused = false;
  private explored: boolean[][] = [];
  private flared = new Set<string>(); // the cells Flare lit, for the rest of the floor. They're in `torchlit` too
  private fog!: Fog;
  private puffs!: Phaser.GameObjects.Graphics; // swirls on smoke you can't see into
  private door!: Phaser.GameObjects.Image;
  private startX = 0; // where you start, and where a lost hero is led back to
  private startY = 0;
  private goalX = 0;
  private goalY = 0;
  private exitMarked = false; // Reveal leaves the door faintly visible through the fog
  private pauseMenu!: Phaser.GameObjects.Container;
  private torches = new Map<string, Phaser.GameObjects.Image>();
  private torchLeft = 0;
  private torchText!: Phaser.GameObjects.Text;
  private wardLeft = 0;
  private wardText!: Phaser.GameObjects.Text;
  private wardBubble!: Phaser.GameObjects.Arc;
  private decoy: { x: number; y: number; left: number; arm: number; zaps: number; gap: number; img: Phaser.GameObjects.Image } | null = null; // left: ms. arm: ms until a fused one can go off. zaps and gap: strikes left with Lightning Rod fused, and ms until the next
  private mark: { x: number; y: number; jumps: number; free?: boolean; img: Phaser.GameObjects.Image } | null = null; // where Recall takes you (free: a Blink left it, by the Phantom trio)
  private blowing: Spell | null = null; // you tapped one that throws monsters every way mid-glide: it goes off as soon as you stop
  private recalling = false; // you tapped it mid-glide: jump as soon as you stop
  private trueSight = 0; // swipes left of seeing every enemy
  private creeping: { x: number; y: number; reach: number } | null = null; // Witchlight, fused: where its light spreads from, and how far it is
  private strings = 0; // swipes left of the Puppeteer trio's reach
  private stringsText!: Phaser.GameObjects.Text;
  private sightText!: Phaser.GameObjects.Text;
  private closePage?: () => void; // set while "Your build" or "How to play" is open over the pause menu
  private emberGlides = 0; // glides still to leave fire
  private pets: Pet[] = []; // the monsters your spirit pet is in, nearest your heels first
  private spirit: Spirit | null = null; // which pet you picked
  private beast: Beast | null = null; // null without the spell
  private diving = false; // it's on its way into a monster
  private owlLit = new Set<string>(); // what the Owl shows you from inside a monster: like torchlight, you see it but it isn't in sight
  private fires = new Map<string, { img: Phaser.GameObjects.Image; left: number }>(); // left: swipes it still burns
  private thorns = new Map<string, Phaser.GameObjects.Image>();
  private webs = new Map<string, Phaser.GameObjects.Image>(); // hidden until you've had each one in sight
  private drainLeft = 0; // swipes
  private drainKills = 0;
  private emberText!: Phaser.GameObjects.Text;
  private drainText!: Phaser.GameObjects.Text;
  private glow!: Phaser.GameObjects.Image;
  private shadows!: Phaser.GameObjects.Graphics;
  private halos: { of: Phaser.GameObjects.Image; light: Phaser.GameObjects.Image; alpha: number }[] = [];
  private glowScale = 1;
  private theme!: Theme; // how this part of the dungeon looks
  private art!: DungeonArt;
  private orbs = new Map<string, Phaser.GameObjects.Image>();
  private charges: Charges = { ...NO_CHARGES };
  private armed: Spell | null = null;
  private spellUi = new Map<Spell, { bg: Frame; pips: Phaser.GameObjects.Graphics; box: Phaser.GameObjects.Container; rank: Phaser.GameObjects.Text }>();
  private hintText!: Phaser.GameObjects.Text;
  private hintTimer?: Phaser.Time.TimerEvent;

  constructor() {
    super('MazeScene');
  }

  init(data: { level?: number } & Partial<Carry>) {
    this.level = data.level ?? 1;
    this.perks = { ...data.perks };
    this.mode = data.mode ?? 'gaming';
    this.rules = modeInfo(this.mode);
    this.relics = [...(data.relics ?? [])];
    this.relicTurns = data.relicTurns ?? 0;
    this.calling = cleanCalling(data.calling);
    if (this.calling.key === 'path' && this.calling.zone !== this.zone()) this.calling = { ...this.calling, zone: this.zone(), n: 0 };
    this.channelled = null;
    this.still = 0;
    this.stillAt = '';
    this.veiled = false;
    this.servants = [];
    this.serving = false;
    this.ends = new Set();
    this.glided = 0;
    this.heelUsed = false;
    this.heelAt = '';
    this.compassLeft = this.relics.includes('compass') ? COMPASS_SWIPES : 0;
    this.needle = undefined;
    this.maxHearts = maxHearts(this.perks, this.mode, this.relics);
    this.hearts = data.hearts ?? this.maxHearts;
    this.wind = data.wind ?? false;
    this.boons = { ...data.boons };
    this.well = data.well ?? null;
    this.windIcon = undefined;
    this.rerolls = data.rerolls ?? 0;
    this.ladders = data.ladders ?? 0;
    this.ladderUi = undefined;
    this.climbing = false;
    this.climbTimer = undefined;
    this.scrollSold = false;
    this.potion = data.potion ?? false;
    this.watching = false;
    this.kit = 0;
    this.kitSold = false;
    this.shopTab = 'goods';
    this.specialsSeen = false;
    this.shopTabs = undefined;
    this.startFloor = data.start ?? 1;
    this.deep = data.deep ?? false;
    this.bagSize = bagSize(this.perks);
    this.heartImgs = [];
    this.danger = undefined;
    this.heartbeat = undefined;
    this.invulnUntil = 0;
    this.sight = new Map();
    this.gold = data.gold ?? 0;
    this.bag = [...(data.bag ?? [])];
    this.bagUi = [];
    this.shield = data.shield ?? false;
    // The Warden's shield, once for each floor. One that broke was saved as such, so a reload doesn't bring it back.
    if (this.calling.key === 'ward' && this.calling.zone !== this.level) {
      this.calling = { ...this.calling, zone: this.level, n: 0 };
      this.shield = true;
    }
    this.pickingOrb = false;
    this.traderSeen = !!this.perks.map; // the Trader's map upgrade marks him from the start, and its second purchase the others below
    this.traderMet = false;
    this.bellRung = false;
    this.bellUi = undefined;
    this.footing = !!this.perks.boots;
    this.bootsIcon = undefined;
    this.shopOpen = false;
    this.shopRows = new Map();
    this.lockedCard = undefined;
    this.shopSpells = null;
    this.charges = { ...NO_CHARGES, ...data.charges };
    this.spells = (data.spells ?? START_SPELLS).map((k) => ({ ...k }));
    this.xp = data.xp ?? 0;
    this.playerLevel = data.playerLevel ?? 1;
    this.picks = data.picks ?? 0;
    this.slotPicks = data.slotPicks ?? 0;
    this.cards = [...(data.cards ?? [])];
    this.cleared = data.cleared ?? 0;
    this.beaten = data.beaten ?? 0;
    this.bets = data.bets ?? 0;
    const kept = data.outcast && (askedOutcast === null ? outcastZone(data.outcast.floor) === outcastZone(this.level) : data.outcast.floor === this.level) ? { ...data.outcast } : undefined;
    const tinkerAt = data.tinker?.floor ? Math.max(this.level, data.tinker.floor) : 0; // she's been told her floor already, so whoever is rolled now keeps off it
    this.smithSpot = smithFor(this.level, data.smith, kept?.floor ?? 0);
    this.spot = this.deep ? noOutcast() : (kept ?? placeOutcast(this.level, [this.smithSpot.floor, tinkerAt]));
    this.twinsSpot = twinsFor(this.level, data.twins, [this.smithSpot.floor, this.spot.floor, data.vault?.floor ?? 0], this.deep);
    this.twins = null;
    this.twinsX = this.twinsY = -1;
    this.midFloor = this.judging = false;
    this.twinsSeen = marksAll(this.perks);
    this.briarGlides = 0;
    this.hero = data.hero ?? savedHero();
    this.petra = this.hero === 'petra';
    this.moose = this.hero === 'moose';
    this.trapproof = this.hero === 'fojo';
    this.foiled = new Set();
    this.dodged = data.dodged ?? 0;
    this.halvedOn = data.halvedOn ?? 0;
    this.halfTag = [];
    this.dodgeIcon = undefined;
    this.freeFirst = this.hero === 'moonGirl';
    this.befriends = this.hero === 'wick';
    this.shellReady = this.hero === 'gibbz';
    this.friendSpot = friendFor(this.level, data.friend, this.deep);
    this.heroesMet = [...(data.heroesMet ?? [])];
    this.deedSpot = deedsOn(this.level, data.deeds);
    this.deedsNow = {};
    this.coming = undefined;
    if (!roomFor(this.friendSpot.who, this.heroesMet)) this.friendSpot.floor = 0; // you've met enough heroes on this run
    this.arrivals = [];
    this.friend = this.stairs = null;
    this.friendX = this.friendY = -1;
    this.closeTalk = undefined;
    this.vaultSpot = vaultFor(this.level, data.vault, [this.smithSpot.floor, this.spot.floor]);
    this.chestSpot = chestFor(this.level, data.chest, tinkerAt);
    this.tinkerSpot = tinkerFor(this.level, data.tinker, [this.spot.floor, this.chestSpot.floor, this.friendSpot.floor], this.deep);
    this.chest = null;
    this.chestX = this.chestY = -1;
    this.chestSeen = this.chestIsLatch = false;
    this.lifted = data.curse?.left === 0;
    this.curse = data.curse && !this.lifted ? { ...data.curse } : null;
    this.curseUi = undefined;
    this.hoards = data.hoards ?? 0;
    this.bonus = data.bonus ?? 0;
    this.vault = this.bearer = this.keyDrop = null;
    this.vaultX = this.vaultY = -1;
    this.vaultSeen = marksAll(this.perks);
    this.vaultMet = this.hasKey = false;
    this.keyUi = undefined;
    this.smith = null;
    this.smithX = this.smithY = -1;
    this.smithSeen = marksAll(this.perks);
    this.smithDone = false;
    this.runesBought = data.runesBought ?? 0;
    this.closeSmith = undefined;
    this.carved = { ...data.runes };
    this.spirit = data.spirit ?? null;
    this.casts = { ...data.casts };
    this.castHere = new Map();
    this.shelterUntil = 0;
    this.treasure = this.deep ? noTreasure(this.level) : data.treasure?.floor === this.level ? { ...data.treasure } : rollTreasure(this.level);
    this.treasureLost = -1;
    this.portalDue = false;
    this.champion = championFor(this.level, data.champion);
    this.championMet = false;
    this.strange = strangeFor(this.level, data.strange, [this.smithSpot.floor, this.vaultSpot.floor, this.friendSpot.floor, this.champion.floor, this.tinkerSpot.floor]);
    if (this.strange.kind && this.champion.floor === this.level) this.champion.trick = null; // one big thing at a time
    this.fork = forkFor(this.level, data.fork, this.deep);
    this.stalls = [];
    this.bargains = [];
    this.seed = cleanSeed(data.seed);
    if (this.seed.floor !== this.level) this.seed = this.rollSeed(this.seed);
    this.guests = guestsIn(this.seed.n);
    this.foes = rollFoe(data.foes ?? {}, this.level, this.dice('boss'));
    this.held = new Set();
    this.star = null;
    this.kingMet = false;
    this.hoard = this.hoardSaved = 0;
    this.log = data.log ?? newTally();
    this.floorLog = startFloor(this.log, this.level, this.hearts, this.strange.kind ?? undefined, this.seed.n);
    this.outcast = null;
    this.outcastX = this.outcastY = -1;
    this.outcastSeen = false;
    this.choosing = false;
    this.orbsMarked = false;
    this.saved = this.carry();
    if (!this.cards.length) {
      nextCards(this.saved);
      this.cards = [...this.saved.cards];
    }
    this.save();
    this.armed = null;
    this.orbs = new Map();
    this.spellUi = new Map();
    this.exitMarked = this.is('lantern');
    this.hintTimer = undefined;
    this.paused = false;
    this.closePage = undefined;
    this.enemies = [];
    this.torches = new Map();
    // The Torches upgrade: lit at the start of the run, then of every floor. The Ember Rogue always is, and so is a Marked purse.
    const lit = this.perks.torch ?? 0;
    this.torchLeft = lit >= 2 || this.hero === 'emberRogue' || this.under('purse') || (lit === 1 && this.level === this.startFloor) ? this.torchSwipes() : 0;
    this.wardLeft = 0;
    this.emberGlides = 0;
    this.trueSight = this.strings = 0;
    this.decoy = null;
    this.pets = [];
    this.beast = null;
    this.diving = false;
    this.owlLit = new Set();
    this.mark = null;
    this.recalling = false;
    this.blowing = null;
    this.fires = new Map();
    this.thorns = new Map();
    this.webs = new Map();
    this.drainLeft = 0;
    this.drainKills = 0;
    ({ cols: this.cols, rows: this.rows } = mazeSize(this.level));
    this.cell = Math.floor(Math.min((720 - SIDE * 2) / this.cols, (1280 - TOP - BOTTOM) / this.rows));
    this.moving = false;
    this.pose = undefined;
    this.nudge = undefined;
    this.emberWait = 0;
    this.slideDir = null;
    this.chill = 0;
    this.chillIce = null;
    this.daggers = [];
    this.spikes = new Map();
    this.slits = [];
    this.vents = new Map();
    this.glasses = new Map();
    this.glassUsed = false;
    this.bombs = new Set();
    this.smoke = new Set();
    this.necroMet = false;
    this.necroGlow = null;
    this.mageWait = this.level >= MAGE_FROM && (!this.strange.kind || this.is('dark')) ? Phaser.Math.Between(...(MAGE_AWAY_MS as [number, number])) : Infinity;
    this.mageGold = 2 * this.killPay();
    this.doubleMet = false;
    this.fakes = new Map();
    this.seenKinds = new Set();
    this.meeting = undefined;
    this.sprung = [];
    this.terrain = new Map();
    this.ice = new Set();
    this.sand = new Set();
    this.water = new Set();
    this.tides = [];
    this.floodedRings = this.tide = this.drifting = this.drifted = 0;
    this.coins = new Map();
    this.duels = [];
    this.toFade = [];
    this.fading = [];
    this.gates = [];
    this.shut = new Set();
    this.wallTorches = new Map();
    this.torchlit = new Map();
    this.flared = new Set();
    this.creeping = null;
    this.here = 0;
    this.forget();
    this.early = true;
    this.swipes = new SwipeReader();
    this.spotted = false;
    this.keysDown = new Set();
    this.spentFinger = null;
    this.input.enabled = true;
    this.facing = null;
    this.runes = new Map();
    this.brimstone = new Map();
    this.brimMet = false;
    this.traderX = this.traderY = -1;
    this.lampThief = null;
    this.lampGlow = null;
    this.done = false;
  }

  // Copies, so later changes to the charges or the bag don't leak into it.
  private carry(): Carry {
    return {
      charges: { ...this.charges },
      hearts: this.hearts,
      gold: this.gold,
      bag: [...this.bag],
      shield: this.shield,
      spells: this.spells.map((k) => ({ ...k })),
      xp: this.xp,
      playerLevel: this.playerLevel,
      picks: this.picks,
      slotPicks: this.slotPicks,
      cards: [...this.cards],
      cleared: this.cleared,
      beaten: this.beaten,
      bets: this.bets,
      outcast: { ...this.spot },
      treasure: { ...this.treasure },
      champion: { ...this.champion },
      strange: { ...this.strange },
      fork: { ...this.fork },
      foes: { ...this.foes },
      seed: { ...this.seed },
      perks: { ...this.perks },
      wind: this.wind,
      rerolls: this.rerolls,
      ladders: this.ladders,
      boons: { ...this.boons },
      well: this.well,
      potion: this.potion,
      runes: { ...this.carved },
      spirit: this.spirit,
      casts: { ...this.casts },
      smith: { ...this.smithSpot },
      runesBought: this.runesBought,
      twins: { ...this.twinsSpot },
      tinker: { ...this.tinkerSpot },
      vault: { ...this.vaultSpot, taken: [...this.vaultSpot.taken] },
      chest: { ...this.chestSpot },
      curse: this.curse && { ...this.curse },
      hoards: this.hoards,
      bonus: this.bonus,
      friend: { ...this.friendSpot },
      heroesMet: [...this.heroesMet],
      deeds: deedsOn(this.level, this.deedSpot),
      calling: { ...this.calling, deal: [] },
      hero: this.hero,
      dodged: this.dodged,
      halvedOn: this.halvedOn,
      start: this.startFloor,
      mode: this.mode,
      deep: this.deep,
      relics: [...this.relics],
      relicDeal: [],
      relicTurns: this.relicTurns,
      log: this.log,
    };
  }

  // A new number for this floor. In the Sanctum it's one that gives a shape and a mix of terrain you haven't had there yet.
  private rollSeed({ shapes = [], lands = [] }: SeedSpot): SeedSpot {
    const roll = () => makeSeed(this.whosHere());
    let n = roll();
    if (!anyShape(this.level)) return { floor: this.level, n };
    const land = () => terrainOn(this.level, n).join();
    for (let i = 0; i < 200 && (shapes.includes(shapeOf(this.level, n)) || lands.includes(land())); i++) n = roll();
    return { floor: this.level, n, shapes: [...shapes, shapeOf(this.level, n)], lands: [...lands, land()] };
  }

  private whosHere(): Guests {
    return {
      mode: this.mode,
      outcast: this.spot.floor === this.level && !this.spot.played,
      smith: this.smithSpot.floor === this.level,
      twins: (this.fuser.key === 'tinker' ? this.tinkerSpot : this.twinsSpot).floor === this.level,
      vault: this.vaultSpot.floor === this.level && vaultLeft(this.vaultSpot) > 0,
      fake: !!this.vaultSpot.fake,
      friend: this.friendSpot.floor === this.level,
      treasure: this.treasure.here,
      trick: this.champion.floor === this.level ? this.champion.trick : null,
      chest: this.chestSpot.floor === this.level && !this.chestSpot.taken,
      strange: this.strange.kind,
    };
  }

  // The random numbers for one part of this floor. Use them for anything that decides how the floor starts, and Math.random for the rest.
  private dice(part: string) {
    return stream(`${this.seed.n} ${this.level} ${part}`);
  }

  private save() {
    saveRun({ level: this.level, ...this.saved });
  }

  create() {
    makeSpriteTextures(this);
    practiceAt(this.level);
    noteRun(this.carry());
    if (this.strange.kind) noteSeen(`strange:${this.strange.kind}`);
    this.theme = themeOf(this.level);
    this.cameras.main.setBackgroundColor(this.theme.dark);
    playMusic('maze', this.level);
    // Nearly every maze has spare dead ends for the trader and the Outcast; redraw the rare one that doesn't, or that is short of them for everything else, or has no room for its terrain.
    // Everyone gets a spot who was here at first, gone or not, so a reload ends on the same maze and nothing moves.
    let tries = 0;
    do {
      tries++;
      this.generate(tries);
      this.placeExit(tries);
    } while ((tries < LAY_TRIES && !enoughEnds(this.open, this.level)) || !this.placeTrader(tries) || !this.placeOutcast(tries) || !this.placeRunesmith(tries) || !this.placeTwins(tries) || !this.placeVault(tries) || !this.placeStalls(tries) || !this.placeFriend(tries) || !this.placeChest(tries) || !this.layTerrain(tries));
    this.ox = Math.floor((720 - this.cols * this.cell) / 2);
    this.oy = Math.floor(TOP + (1280 - TOP - BOTTOM - this.rows * this.cell) / 2);
    this.explored = Array.from({ length: this.rows }, () => Array(this.cols).fill(false));
    // A restart can carry over a paused clock; make sure this level runs.
    this.time.paused = false;
    this.tweens.resumeAll();
    clearStop(this);
    // Leaving the app pauses, unless something already has (a menu, or a scene on top), and keeps what the run log has counted.
    const keep = () => {
      if (this.done) return;
      if (this.scene.isActive()) this.pause();
      this.save();
    };
    this.game.events.on(Phaser.Core.Events.HIDDEN, keep);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.game.events.off(Phaser.Core.Events.HIDDEN, keep));

    // Stone slabs behind the HUD and the spell bar, in the colours of this part of the dungeon.
    const slab = (y: number, h: number) => frame(this, 360, y, 752, h, this.theme.brick, blend(this.theme.dark, 0xffffff, 0.05)).setDepth(DEPTH_HUD);
    slab(92, 248);
    slab(1212, 212);
    this.add.text(130, 138, `Floor ${this.level}`, { fontFamily: READ_FONT, fontSize: '30px', color: '#ffd166', fontStyle: 'bold' }).setOrigin(0.5).setDepth(DEPTH_HUD);
    if (this.wind) this.windIcon = this.add.image(0, 145, 'feather').setScale(2).setDepth(DEPTH_HUD);
    if (this.canDodge()) this.dodgeIcon = this.add.image(0, 0, 'icon-blink').setScale(2).setDepth(DEPTH_HUD);
    if (this.shellReady) this.dodgeIcon = this.add.image(0, 0, 'gibbzShell').setScale(2.4).setDepth(DEPTH_HUD);
    if (this.footing) this.bootsIcon = this.add.image(0, 145, 'boots').setScale(2).setDepth(DEPTH_HUD);
    this.layHearts();
    this.updateHearts();
    this.goldIcon = this.add.image(580, 145, 'coin').setScale(2.6).setDepth(DEPTH_HUD);
    this.goldText = this.add.text(608, 145, '', { fontFamily: READ_FONT, fontSize: '32px', color: '#ffd166', fontStyle: 'bold' }).setOrigin(0, 0.5).setDepth(DEPTH_HUD);
    this.updateGold();
    this.xpText = this.add.text(30, 170, '', { fontFamily: READ_FONT, fontSize: '20px', color: '#d9a6ff', fontStyle: 'bold' }).setOrigin(0, 0.5).setDepth(DEPTH_HUD);
    this.add.rectangle(XP_X - 4, 170, XP_W + 8, 20, 0x0b0813).setOrigin(0, 0.5).setDepth(DEPTH_HUD);
    this.add.rectangle(XP_X, 170, XP_W, 12, 0x2a2140).setOrigin(0, 0.5).setDepth(DEPTH_HUD);
    this.xpBar = this.add.rectangle(XP_X, 170, XP_W, 12, 0xc77dff).setOrigin(0, 0.5).setDepth(DEPTH_HUD);
    this.updateXp();
    const timer = (color: string) => this.add.text(360, 192, '', { fontFamily: READ_FONT, fontSize: '24px', color }).setOrigin(0.5).setDepth(DEPTH_HUD);
    this.torchText = timer('#ffb347');
    this.wardText = timer('#7ff0bf');
    this.emberText = timer(spellInfo('ember').text);
    this.drainText = timer(spellInfo('drain').text);
    this.sightText = timer(pairInfo('trueSight').text);
    this.stringsText = timer(comboInfo('puppeteer').text);
    this.lampText = timer('#ffd98a');
    this.kitText = timer('#b9d977');
    this.callingText = timer(this.calling.key ? callingInfo(this.calling.key).text : '#ffffff');
    this.layoutTimers();

    this.art = new DungeonArt(this, this.ox, this.oy, this.cell, this.open, this.theme, Math.floor(this.dice('stone')() * 1e6), undefined, this.ice, this.sand, this.water);
    this.addFading();
    this.addGates();
    makeLightTexture(this);
    const start = this.cellCenter(this.startX, this.startY);
    // The hero's own light; a torch makes it wider and warmer. It and the shadows are made before everything that
    // stands on the floor, so they lie beneath it.
    this.glow = this.add.image(start.x, start.y, LIGHT).setBlendMode(Phaser.BlendModes.ADD);
    this.updateGlow();
    this.shadows = this.add.graphics();
    this.halos = [];
    const goal = this.cellCenter(this.goalX, this.goalY);
    const doorLight = this.halo(goal.x, goal.y, 0xffc766);
    this.door = this.add.image(goal.x, goal.y, this.deep ? 'doorLit' : 'door').setScale(this.spriteScale());
    this.halos.push({ of: this.door, light: doorLight, alpha: 0.4 });
    this.addWallTorches();
    this.addTrader();
    this.addOutcast();
    this.addSmith();
    this.addTwins();
    this.addVault();
    this.addChest();
    this.addStalls();
    this.addFriend();
    this.addMirrors();
    this.addFalseDoors();
    this.spawnEnemies();
    this.giveKey();
    this.addTreasure();
    this.spawnTorches();
    this.spawnOrbs();
    this.spawnTraps();
    this.layCoins();
    this.clearSpots();
    this.readyFlood();
    this.player = this.add.image(start.x, start.y, heroLook()).setScale(this.spriteScale()).setDepth(DEPTH_PLAYER);
    this.wardBubble = this.add.circle(start.x, start.y, this.cell * 0.47, 0x4fd69c, 0.22).setStrokeStyle(Math.max(3, this.cell * 0.05), 0x7ff0bf).setDepth(DEPTH_PLAYER + 0.1).setVisible(false);
    this.shieldBubble = this.add.circle(start.x, start.y, this.cell * 0.54, 0xffd166, 0.14).setStrokeStyle(Math.max(3, this.cell * 0.05), 0xffd166).setDepth(DEPTH_PLAYER + 0.1).setVisible(this.shield);
    this.shelterRing = this.add.circle(start.x, start.y, this.cell * 0.5, 0x4fd69c, 0).setStrokeStyle(Math.max(3, this.cell * 0.07), 0xd6ffec).setDepth(DEPTH_PLAYER + 0.1).setVisible(false);
    this.tickFading(0); // only now, so everything was placed with all of them up
    this.fog = new Fog(this, this.ox, this.oy, this.cell, DEPTH_FOG, this.open, this.theme.dark, SMOKE);
    this.puffs = this.add.graphics().setDepth(DEPTH_FOG + 0.1);
    this.updateFog(this.px, this.py);
    this.buildPauseUi();
    this.buildSpellBar();
    this.buildBag();
    this.buildLadder();
    this.showCurse();
    this.updateTorchHud();
    this.buildShop();
    // Opens from the hero. Level-up cards pause it, so the floor waits in the dark until they're picked.
    irisIn(this, start.x, start.y, 420, DEPTH_IRIS);
    this.showBanner();
    if (this.traderX < 0 && themeStarts(this.level)) this.arrivals.push({ msg: 'No trader dares to come down here', color: '#ff9a7a' });
    if (this.smith) {
      play('hammer');
      this.arrivals.push({ msg: 'You hear a hammer ringing on this floor...', color: runeInfo('greed').text });
    }
    if (this.twins) {
      play(this.fuser.key);
      this.arrivals.push({ msg: this.fuser.near, color: this.fuser.text });
    }
    if (this.strange.kind) {
      const { hint, text } = strangeInfo(this.strange.kind);
      this.arrivals.push({ msg: this.strange.done ? 'The king is dead. Only his rats are left' : hint, color: text });
    }
    if (this.friend) {
      const { arrive, text, sounds } = friendInfo(this.friend.who);
      play(sounds.near);
      this.arrivals.push({ msg: arrive, color: text });
    }
    if (this.calling.key && GROWS.includes(this.level)) {
      const { name, text, maze, boss } = callingInfo(this.calling.key);
      const rank = callingRank(this.level) - 1;
      play('levelUp');
      this.arrivals.push({ msg: `You've grown as a ${name}!\n${maze[rank]}.\nBoss fights: ${boss[rank]}.`, color: text });
    }
    if (this.lifted) {
      play('lifted');
      this.deed('curses');
      this.arrivals.push({ msg: 'The curse is lifted!', color: '#7ff0bf' });
    }
    if (this.picks + this.slotPicks > 0) this.openCards();
    else this.pickSpirit(() => this.announce());
    if (askedOutcast !== null && this.outcast) this.time.delayedCall(700, () => this.openBet()); // that clock stops while cards or messages are open

    this.input.on('pointerdown', () => (this.early = !this.meeting?.lit));
    const read = (p: Phaser.Input.Pointer, lifted: boolean) => {
      const d = this.swipes.read(p, lifted);
      const { downTime } = p;
      if (d) this.onSwipe(d, () => p.isDown && p.downTime === downTime);
    };
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      if (p.isDown) read(p, false);
    });
    this.input.on('pointerup', (p: Phaser.Input.Pointer) => read(p, true)); // a flick too quick to have been seen moving
    this.input.keyboard?.on('keyup', (e: KeyboardEvent) => this.keysDown.delete(e.key));
    this.input.keyboard?.on('keydown', (e: KeyboardEvent) => {
      const map: Record<string, Dir> = { ArrowUp: 'N', ArrowDown: 'S', ArrowLeft: 'W', ArrowRight: 'E' };
      if (map[e.key] && e.repeat) return; // still the same press
      this.keysDown.add(e.key);
      if (this.choosing) return;
      if (this.meeting) {
        if (map[e.key]) this.kept = this.meeting.lit ? this.kept : map[e.key];
        else if (['Escape', 'Enter', ' '].includes(e.key)) this.meeting.tap();
        return;
      }
      if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
        if (this.shopOpen) this.closeShop();
        else if (this.closeSmith) this.closeSmith();
        else if (this.closeTalk) this.closeTalk();
        else if (this.closePage) this.closePage();
        else if (this.paused) this.resume();
        else this.pause();
        return;
      }
      const spell = this.spells[Number(e.key) - 1];
      if (spell) this.tapSpell(spell.key);
      if (map[e.key]) this.onSwipe(map[e.key], () => this.keysDown.has(e.key));
    });
  }

  // What there is to know about this floor. It waits for a tap, after any level-ups.
  private announce() {
    const lines = this.arrivals.splice(0);
    if (!lines.length) return;
    this.setFrozen(true);
    this.meeting = openNotice(this, lines, DEPTH_MENU, () => {
      this.meeting = undefined;
      this.setFrozen(false);
    });
  }

  // The floor's name, big for a moment. It doesn't block input.
  private showBanner() {
    const line = (y: number, msg: string, size: number, color: string) =>
      this.add.text(0, y, msg, { ...headingFont(msg), fontSize: `${size}px`, color, fontStyle: 'bold', stroke: '#14101f', strokeThickness: 12 }).setOrigin(0.5);
    const lines = [line(0, `Floor ${this.level}`, 84, '#ffd166')];
    // A new part of the dungeon gives its name, and stays up long enough to read.
    const arriving = themeStarts(this.level);
    if (arriving) lines.push(line(84, this.theme.name, 50, '#e9d8ff'));
    const twist = this.strange.kind && strangeInfo(this.strange.kind);
    if (twist) lines.push(line(arriving ? 158 : 90, twist.name, 60, twist.text));
    const t = this.add.container(360, 600, lines).setDepth(DEPTH_IRIS + 1).setScale(0.7).setAlpha(0);
    this.tweens.add({ targets: t, alpha: 1, scale: 1, duration: 200, ease: 'Back.easeOut' });
    this.tweens.add({ targets: t, alpha: 0, y: 560, delay: arriving || twist ? 1700 : 750, duration: 300, ease: 'Cubic.easeIn', onComplete: () => t.destroy() });
  }

  private is(kind: Strange) {
    return this.strange.kind === kind;
  }

  // Times the usual gold and XP.
  private killPay() {
    return this.is('dark') ? DARK_PAY : 1;
  }

  private generate(tries: number) {
    this.open = shapedMaze(shapeOf(this.level, this.seed.n), this.cols, this.rows, loopsOn(this.level, this.dice('loops')), this.dice(`maze ${tries}`));
    [this.startX, this.startY] = edgeStart(this.open, this.dice(`start ${tries}`));
    this.px = this.startX;
    this.py = this.startY;
    this.trail = [[this.px, this.py]];
  }

  update(time: number, delta: number) {
    this.fog.tick(delta);
    if (!this.done) this.glow.setScale(this.glowScale * (1 + Math.sin(time / 130) * 0.015 + Math.sin(time / 47) * 0.01));
    this.glow.setPosition(this.player.x, this.player.y);
    cropLight(this.glow, this.ox, this.oy, this.cols * this.cell, this.rows * this.cell);
    this.wardBubble.setPosition(this.player.x, this.player.y);
    this.shieldBubble.setPosition(this.player.x, this.player.y);
    this.showShelter();
    this.drawShadows(time);
    this.meeting?.tick(time);
    this.flashSpecials(time);
    if (this.spentFinger && !(this.spentFinger.isDown && this.spentFinger.downTime === this.spentTime)) {
      this.spentFinger = null;
      this.input.enabled = true;
    }
    if (this.paused || this.done) return;
    const ms = Math.min(delta, 100); // a frame after a long nap isn't time played
    this.log.ms += ms;
    this.floorLog.ms += ms;
    if (stopped(this)) return;
    if (this.portalDue) {
      this.enterHoard();
      return;
    }
    this.here += ms;
    if (this.here >= MEET_FROM_MS && this.greet()) return;
    if (this.coming) {
      this.introduceHero(this.coming);
      return;
    }
    if (this.hold) this.hold.ms += ms;
    if (this.calling.key === 'shade') this.tickShade(ms);
    this.spotted ||= this.dangerInView();
    if (this.blowing && !this.moving) {
      const s = this.blowing;
      this.blowing = null;
      this.tapSpell(s);
    }
    if (!this.moving && !this.recalling) {
      const d = this.kept;
      this.kept = null;
      if (d) this.swipe(d);
      else this.runOn(ms);
    }
    if (this.chill > 0) this.tickChill(delta);
    this.idle(time);
    this.tickNeedle(time);
    this.tickKey(time);
    this.tickChampion(time);
    this.tickEmbers(delta);
    if (this.necroGlow) this.tickNecroGlow(delta);
    if (this.decoy) this.tickDecoy(delta);
    if (this.mark) this.tickMark(time);
    this.tickDaggers(delta);
    if (this.done) return;
    this.tickSpikes(delta);
    this.tickSlits(delta);
    this.tickVents(delta);
    if (this.done) return;
    if (this.tickFading(ms)) {
      this.fog.repaint();
      this.updateFog(this.px, this.py);
    }
    this.tickBrimstone(delta);
    if (this.done) return;
    if (this.is('flood')) this.tickFlood(ms);
    if (this.is('brawl')) this.tickBrawls(delta);
    this.tickPets(time, delta);
    this.tickBeast(time, delta);
    if (this.done) return;
    this.tickFriend(time, delta);
    if (this.paused) return;
    this.tickMage(delta);
    this.tickTreasure(delta);
    for (const e of [...this.enemies]) {
      if (e.dead || e.banished || e.prey) continue;
      if (!e.stepping && this.burns(e)) {
        this.killEnemy(e, null, this.burnedBy(e.x, e.y));
        continue;
      }
      if (e.frozen > 0) this.tickIce(e, delta);
      else {
        if (this.bewitched(e)) this.holdHex(e);
        else if (e.hexed > 0) this.tickHex(e, delta);
        if (!e.stepping) this.think(e, delta);
      }
    }
    if (this.fused('permafrost')) this.spreadIce();
  }

  private vision() {
    if (this.lampThief) return 1;
    const torch = (this.perks.torch ?? 0) >= 3 ? TORCH_BONUS_BEST : TORCH_BONUS;
    return (this.is('dark') ? DARK_VISION : VISION + (this.perks.sight ?? 0) + this.rules.sight - (this.under('eyes') ? DIM : 0)) + (this.torchLeft > 0 ? torch : 0);
  }

  // 1 torch on levels 1-2, 2 on 3-5, 3 from level 6, and 6 in the big mazes of deep runs. Never within 5 steps of the start, on the goal or on an enemy.
  private spawnTorches() {
    if (this.is('lantern')) return; // there's no fog to light up
    const count = Math.max(Math.min(1 + Math.floor(this.level / 3), 3), Math.round((this.cols * this.rows) / TORCH_CELLS)) * (this.is('dark') ? DARK_TORCHES : 1);
    const fromStart = this.walkDistances(this.startX, this.startY, Infinity);
    const cells: [number, number][] = [];
    for (const [key, d] of fromStart) {
      const [x, y] = key.split(',').map(Number);
      if (d < 5 || this.isDoor(x, y) || this.isNpc(x, y) || this.glasses.has(key) || this.taken(x, y)) continue;
      cells.push([x, y]);
    }
    shuffle(cells, this.dice('torches'));
    const s = this.spriteScale();
    for (const [x, y] of cells.slice(0, count)) {
      const c = this.cellCenter(x, y);
      const light = this.halo(c.x, c.y, 0xff9a3c);
      const t = this.add.image(c.x, c.y, 'torch').setScale(s);
      this.halos.push({ of: t, light, alpha: 0.55 });
      this.tweens.add({ targets: t, scaleX: s * 1.08, scaleY: s * 0.94, duration: 180, yoyo: true, repeat: -1, ease: 'Sine.easeInOut', delay: Math.random() * 180 });
      this.torches.set(`${x},${y}`, t);
    }
  }

  // ---- Terrain (src/terrain.ts) ----

  // Everyone's cell and the exit: no terrain there, and no torch lights them, so nothing gives them away.
  private spokenFor() {
    const all: [number, number][] = [[this.goalX, this.goalY]]; // the exit first: layTerrain() counts on it
    for (let y = 0; y < this.rows; y++) for (let x = 0; x < this.cols; x++) if (this.isNpc(x, y)) all.push([x, y]);
    return all;
  }

  // Before anything is put on the floor, and once everyone has a place. False if this maze hasn't enough room.
  private layTerrain(tries: number) {
    // A frozen or flooded floor has no other terrain, which only a practice link could bring there.
    if (this.is('frozen')) for (const at of freezeOver(this.open, [[this.startX, this.startY], ...this.spokenFor()])) {
      this.ice.add(this.keyOf(at));
      this.terrain.set(this.keyOf(at), 'ice');
    }
    if (this.is('frozen') || this.is('flood')) return true;
    const mirrored = shapeOf(this.level, this.seed.n) === 'mirrored';
    const laid = layTerrain(this.open, this.level, this.seed.n, mirrored, [this.startX, this.startY], this.spokenFor(), (part) => this.dice(`${part} ${tries}`));
    if (laid.short && tries < LAY_TRIES) return false;
    const mark = (key: string, kind: MeetKey) => this.terrain.set(key, kind);
    for (const patch of laid.ice) for (const at of patch) this.ice.add(this.keyOf(at));
    for (const key of this.ice) mark(key, 'ice');
    for (const patch of laid.sand) for (const at of patch) this.sand.add(this.keyOf(at));
    for (const key of this.sand) mark(key, 'sand');
    this.gates = laid.gates;
    this.shut = shutBy(laid.gates);
    this.toFade = laid.walls;
    for (const [all, kind] of [[laid.gates, 'gate'], [laid.walls, 'fadeWall']] as const) for (const { x, y, d } of all) for (const key of [`${x},${y}`, `${x + DELTA[d][0]},${y + DELTA[d][1]}`]) mark(key, kind);
    return true;
  }

  // Walls that come and go. The maze's own art leaves them out, so it needn't be painted again each time.
  private addFading() {
    if (!this.toFade.length) return;
    const beats = this.dice('fading beats');
    for (const { x, y, d } of this.toFade) this.fading.push({ x, y, d, t: beats() * FADE_MS * 2, img: fadeWallArt(this, this.ox, this.oy, this.cell, x, y, d) });
    this.paintMaze();
  }

  private addGates() {
    for (const g of this.gates) {
      const c = this.cellCenter(g.x, g.y);
      // It hangs between two cells, its arrow pointing the way through.
      g.img = this.add.image(c.x + (DELTA[g.d][0] * this.cell) / 2, c.y + (DELTA[g.d][1] * this.cell) / 2, 'gate').setScale(this.cell / SPRITE_SIZE).setAngle({ N: 0, E: 90, S: 180, W: 270 }[g.d]);
    }
  }

  // The gate on side `d` of this cell, whichever way it opens.
  private gateAt(x: number, y: number, d: Dir) {
    const [nx, ny] = [x + DELTA[d][0], y + DELTA[d][1]];
    return this.gates.find((g) => (g.x === x && g.y === y && g.d === d) || (g.x === nx && g.y === ny && g.d === OPPOSITE[d]));
  }

  // Where you can walk from here. `open` says where there's no wall, which is also what you see, shoot and cast through: a gate stops nothing but feet.
  private ways(x: number, y: number) {
    const open = this.open[y][x];
    return this.shut.size ? new Set([...open].filter((d) => !this.shut.has(`${x},${y},${d}`))) : open;
  }

  // Someone goes through: it swings for a moment.
  private swing(x: number, y: number, d: Dir, sound: () => void) {
    const img = this.gates.length ? this.gateAt(x, y, d)?.img : undefined;
    if (!img) return;
    sound();
    this.tweens.killTweensOf(img);
    const s = this.cell / SPRITE_SIZE;
    img.setScale(s * 0.25, s);
    this.tweens.add({ targets: img, scaleX: s, delay: 160, duration: 220, ease: 'Back.easeOut' });
  }

  private breakGate(x: number, y: number, d: Dir) {
    const g = this.gateAt(x, y, d);
    if (!g) return;
    this.gates = this.gates.filter((o) => o !== g);
    this.shut = shutBy(this.gates);
    if (g.img) this.tweens.killTweensOf(g.img);
    g.img?.destroy();
    for (const key of [`${g.x},${g.y}`, `${g.x + DELTA[g.d][0]},${g.y + DELTA[g.d][1]}`]) this.terrain.delete(key);
  }

  // The walls that fade are drawn apart, so the stone is painted as if they were open.
  private paintMaze() {
    const up = this.fading.filter((f) => !this.open[f.y][f.x].has(f.d));
    for (const f of up) this.setWall(f, false);
    this.art.draw();
    for (const f of up) this.setWall(f, true);
  }

  private setWall({ x, y, d }: { x: number; y: number; d: Dir }, wall: boolean) {
    const [here, there] = [this.open[y][x], this.open[y + DELTA[d][1]][x + DELTA[d][0]]];
    if (wall) here.delete(d);
    else here.add(d);
    if (wall) there.delete(OPPOSITE[d]);
    else there.add(OPPOSITE[d]);
  }

  // The fading wall on side `d` of this cell, up or not.
  private fadeAt(x: number, y: number, d: Dir) {
    const [nx, ny] = [x + DELTA[d][0], y + DELTA[d][1]];
    return this.fading.find((f) => (f.x === x && f.y === y && f.d === d) || (f.x === nx && f.y === ny && f.d === OPPOSITE[d]));
  }

  // True if one came or went. None comes back while you or a monster are halfway through.
  private tickFading(ms: number) {
    let changed = false;
    for (const f of this.fading) {
      const { x, y, d } = f;
      const [nx, ny] = [x + DELTA[d][0], y + DELTA[d][1]];
      const was = f.t;
      f.t += ms;
      if (f.t >= FADE_MS * 2) {
        const [a, b] = [this.cellCenter(x, y), this.cellCenter(nx, ny)];
        const through = (e: Enemy) => e.stepping && ((e.x === x && e.y === y && e.fx === nx && e.fy === ny) || (e.x === nx && e.y === ny && e.fx === x && e.fy === y));
        const busy = Math.hypot(this.player.x - (a.x + b.x) / 2, this.player.y - (a.y + b.y) / 2) < this.cell * 0.48 || this.enemies.some((e) => !e.dead && through(e));
        f.t = busy ? was : f.t - FADE_MS * 2;
      }
      const up = f.t < FADE_MS;
      if (up === this.open[y][x].has(d)) {
        this.setWall(f, up);
        changed = true;
      }
      const left = (up ? FADE_MS : FADE_MS * 2) - f.t;
      const shimmer = left < FADE_WARN_MS ? (Math.sin(left / 45) + 1) / 2 : 0;
      f.img.setAlpha(up ? 1 - shimmer * 0.6 : 0.24 + shimmer * 0.36);
    }
    return changed;
  }

  // Blast took it down for good.
  private breakFading(x: number, y: number, d: Dir) {
    const f = this.fadeAt(x, y, d);
    if (!f) return;
    this.fading = this.fading.filter((o) => o !== f);
    f.img.destroy();
    for (const key of [`${f.x},${f.y}`, `${f.x + DELTA[f.d][0]},${f.y + DELTA[f.d][1]}`]) if (this.terrain.get(key) === 'fadeWall' && !this.fading.some((o) => key === `${o.x},${o.y}` || key === `${o.x + DELTA[o.d][0]},${o.y + DELTA[o.d][1]}`)) this.terrain.delete(key);
  }

  // The name of a cell that src/terrain.ts gives by its number.
  private keyOf(at: number) {
    return `${at % this.cols},${Math.floor(at / this.cols)}`;
  }

  // ---- Gold on the floor, and the strange floors that put it there ----

  // What this floor's monsters would drop on an ordinary day.
  private usualGold() {
    return (Object.entries(paidOn(this.level)) as [Kind, number][]).reduce((sum, [kind, n]) => sum + n * killGold(kind), 0);
  }

  private dropCoin(x: number, y: number, n: number) {
    const key = `${x},${y}`;
    const lies = this.coins.get(key);
    if (lies) {
      lies.n += n;
      lies.img.setTexture(lies.n >= SACK_FROM ? 'goldSack' : 'coin');
      return;
    }
    const c = this.cellCenter(x, y);
    const img = this.add.image(c.x, c.y, n >= SACK_FROM ? 'goldSack' : 'coin').setScale(this.spriteScale() * 0.7);
    this.tweens.add({ targets: img, y: c.y - this.cell * 0.06, duration: 650, yoyo: true, repeat: -1, ease: 'Sine.easeInOut', delay: Math.random() * 650 });
    this.coins.set(key, { img, n });
    this.showCoin(key);
  }

  // It shows through the fog wherever you've been, so you can come back for it, and at a brawl anywhere, as the fights do.
  private showCoin(key: string) {
    const [x, y] = key.split(',').map(Number);
    const near = this.sight.has(key) || this.shownAt(key);
    this.coins.get(key)?.img.setVisible(near || this.explored[y][x] || this.is('brawl')).setDepth(near ? 0 : DEPTH_FX).setAlpha(near ? 1 : 0.55);
  }

  // Like the gold monsters drop, it's saved once you leave the floor. `i`: how far into the glide, so a line of them rings higher and higher.
  private takeCoin(key: string, i = 0) {
    const lies = this.coins.get(key);
    if (!lies || this.done) return;
    const { img, n } = lies;
    this.coins.delete(key);
    this.tweens.killTweensOf(img);
    this.gold += n;
    this.log.gold += n;
    this.updateGold();
    play('coin', i);
    if (n > 1) this.floatText(img.x, img.y, `+${n} gold`, '#ffd166');
    img.setVisible(true).setAlpha(1).setTexture('coin').setScale(2.2).setDepth(DEPTH_FLY);
    flyTo(this, img, this.goldIcon.x, this.goldIcon.y, 0, () => pop(this, this.goldIcon, 1.4));
  }

  // Frozen over: as much gold again as the monsters have, in lines along the ice.
  private layCoins() {
    if (!this.is('frozen')) return;
    const random = this.dice('coins');
    const near = this.walkDistances(this.startX, this.startY, COIN_SAFE - 1);
    const free = (x: number, y: number) => {
      const key = `${x},${y}`;
      return this.inBounds(x, y) && this.ice.has(key) && !near.has(key) && !this.coins.has(key) && !this.orbs.has(key) && !this.torches.has(key) && !this.glasses.has(key);
    };
    const lines: [number, number][][] = [];
    for (let y = 0; y < this.rows; y++) for (let x = 0; x < this.cols; x++) for (const d of ['E', 'S'] as Dir[]) {
      const line: [number, number][] = [[x, y]];
      let [cx, cy] = [x, y];
      while (line.length < COIN_LINE[1] && this.open[cy][cx].has(d)) {
        [cx, cy] = [cx + DELTA[d][0], cy + DELTA[d][1]];
        line.push([cx, cy]);
      }
      if (line.length >= COIN_LINE[0]) lines.push(line);
    }
    let left = this.usualGold();
    for (const line of shuffle(lines, random)) {
      if (left <= 0) return;
      if (!line.every(([x, y]) => free(x, y))) continue;
      for (const [x, y] of line.slice(0, left)) this.dropCoin(x, y, 1);
      left -= line.length;
    }
  }

  // ---- The flood ----

  // The water follows the corridors from where you start, but never goes under a door or a person.
  private readyFlood() {
    if (!this.is('flood')) return;
    for (const [key, d] of this.walkDistances(this.startX, this.startY, Infinity)) {
      const [x, y] = key.split(',').map(Number);
      if (!this.isDoor(x, y) && !this.isNpc(x, y)) (this.tides[d] ??= []).push(key);
    }
    this.tides = this.tides.filter((cells) => cells?.length);
    this.drifting = Math.round(this.usualGold() * FLOOD_GOLD);
  }

  private tickFlood(ms: number) {
    this.tide += ms;
    const since = this.tide - FLOOD_FIRST_MS;
    if (since < 0) return;
    if (this.tides.length) {
      const all = this.tides.length + this.floodedRings;
      if (since >= (this.floodedRings * FLOOD_MS) / all) {
        for (const key of this.tides.shift()!) this.water.add(key);
        this.floodedRings++;
        this.paintMaze();
      }
    }
    if (this.drifted >= this.drifting || since < ((this.drifted + 1) * FLOOD_MS) / this.drifting) return;
    const you = this.walkDistances(this.px, this.py, FLOOD_GAP - 1);
    const free = [...this.water].filter((key) => !you.has(key) && !this.coins.has(key) && !this.orbs.has(key) && !this.torches.has(key));
    if (!free.length) return;
    this.drifted++;
    const [x, y] = (Phaser.Utils.Array.GetRandom(free) as string).split(',').map(Number);
    this.dropCoin(x, y, 1);
    const { img } = this.coins.get(`${x},${y}`)!;
    if (!img.visible) return;
    const { scale } = img;
    this.tweens.add({ targets: img.setScale(0), scale, duration: 400, ease: 'Back.easeOut' });
    this.burst(img.x, img.y, SPLASH_COLORS, 6);
  }

  // Sand or water: you wade through it.
  private wet(key: string) {
    return this.sand.has(key) || this.water.has(key);
  }

  // ---- Restless dead ----

  // It comes back as a ghost, worth as much as it was. What was worth nothing still is.
  private walkAgain({ x, y, gold, moreXp, kind, img }: Enemy) {
    this.burst(img.x, img.y, [0xdff6ff, 0x9fd4e8, 0x5f8fb0], 10);
    this.time.delayedCall(RAISE_MS, () => {
      const spot = this.done ? undefined : this.graveBy(x, y);
      if (!spot) return;
      play('raise');
      const ghost = this.addEnemy('ghost', ...spot, 0);
      ghost.rising = RISING_MS;
      ghost.raised = true;
      this.rise(ghost, [0xdff6ff, 0x9fd4e8, 0x5f8fb0]);
      ghost.gold = gold;
      ghost.moreXp = Math.max(0, KILL_XP[kind] + moreXp - KILL_XP.ghost);
    });
  }

  // Where something fell, or the nearest free cell that isn't on top of you.
  private graveBy(x: number, y: number): [number, number] | undefined {
    const you = this.walkDistances(this.px, this.py, RAISE_GAP - 1);
    const spot = [...this.walkDistances(x, y, Infinity).keys()].find((key) => {
      const [cx, cy] = key.split(',').map(Number);
      return !you.has(key) && !this.isDoor(cx, cy) && !this.solid(cx, cy) && !this.deadly(cx, cy) && !this.vents.has(key) && !this.enemyAt(cx, cy);
    });
    return spot?.split(',').map(Number) as [number, number] | undefined;
  }

  // ---- Wild magic ----

  // A charge for every spell with room for one.
  private chargeAll(at: { x: number; y: number }) {
    const open = this.roomy();
    if (!open.length || this.done) return;
    for (const { key } of open) {
      this.charges[key]++;
      this.chargeSparks(at.x, at.y, key);
    }
    play('orb');
    this.floatText(at.x, at.y - this.cell * 0.4, open.length > 1 ? '+1 to your spells' : `+1 ${open[0].name}`, '#d9a6ff');
    this.refreshSpellBar();
  }

  // ---- The brawl ----

  // Up to a fight. Ghosts, rogues, necromancers and your double keep out of it.
  private fights(e: Enemy) {
    return !!BRAWLERS[e.kind] && !e.dead && !e.banished && !e.prey && !e.friend && !e.scared && !e.loot && !e.guard && e.frozen <= 0 && e.hexed <= 0 && e.stunned <= 0 && e.rising <= 0 && e.windup <= 0;
  }

  private tickBrawls(delta: number) {
    const place = (d: Duel) => [d.a, d.b].map((e) => `${e.x},${e.y}`).join(' ');
    for (const d of [...this.duels]) {
      if (!this.fights(d.a) || !this.fights(d.b) || d.a.stepping || d.b.stepping || place(d) !== d.at) {
        this.part(d);
        continue;
      }
      d.ms -= delta;
      d.beat -= delta;
      const [a, b] = [this.cellCenter(d.a.x, d.a.y), this.cellCenter(d.b.x, d.b.y)];
      const lunge = 0.24 * Math.max(0, Math.cos((d.beat / BRAWL_BEAT_MS) * Math.PI * 2));
      d.a.img.setPosition(a.x + (b.x - a.x) * lunge, a.y + (b.y - a.y) * lunge);
      d.b.img.setPosition(b.x + (a.x - b.x) * lunge, b.y + (a.y - b.y) * lunge);
      if (d.beat <= 0) {
        d.beat = BRAWL_BEAT_MS;
        this.burst((a.x + b.x) / 2, (a.y + b.y) / 2, [0xffe14d, 0xffb066, 0xffffff], 5);
        this.cue(d.a, 'bump');
      }
      if (d.ms > 0) continue;
      this.part(d);
      const [forA, forB] = [BRAWLERS[d.a.kind]!, BRAWLERS[d.b.kind]!];
      const [won, lost] = Math.random() * (forA + forB) < forA ? [d.a, d.b] : [d.b, d.a];
      won.rest = BRAWL_REST_MS;
      won.wait = Math.max(won.wait, 500);
      this.knockOut(lost);
    }
    for (const e of this.enemies) if (e.rest > 0) e.rest -= delta;
    const ready = this.enemies.filter((e) => this.fights(e) && !e.duel && e.rest <= 0);
    let near: Map<string, number> | undefined;
    for (const a of ready) {
      if (a.duel || a.stepping) continue;
      const b = ready.find((o) => !o.duel && [...this.ways(a.x, a.y)].some((d) => o.x === a.x + DELTA[d][0] && o.y === a.y + DELTA[d][1]));
      if (!b) continue;
      near ??= this.walkDistances(this.px, this.py, BRAWL_NEAR);
      if (!near.has(`${a.x},${a.y}`)) continue;
      if (b.stepping) {
        a.wait = Math.max(a.wait, 120); // it squares up while the other gets there
        continue;
      }
      const duel: Duel = { a, b, at: '', ms: BRAWL_MS, beat: BRAWL_BEAT_MS };
      duel.at = place(duel);
      this.duels.push(duel);
      for (const [e, o] of [[a, b], [b, a]]) {
        e.duel = duel;
        if (e.kind === 'goblin') e.dir = null;
        this.face(e, (Object.keys(DELTA) as Dir[]).find((d) => e.x + DELTA[d][0] === o.x && e.y + DELTA[d][1] === o.y)!);
        this.showEnemy(e);
      }
    }
  }

  // The fight is over, or something broke it up.
  private part(duel: Duel) {
    this.duels = this.duels.filter((o) => o !== duel);
    for (const e of [duel.a, duel.b]) {
      e.duel = null;
      if (e.dead || e.stepping) continue;
      const c = this.cellCenter(e.x, e.y);
      e.img.setPosition(c.x, c.y);
      this.showEnemy(e);
    }
  }

  // Beaten by another monster: it isn't your kill, so there's no XP, and its gold stays where it fell.
  private knockOut(e: Enemy) {
    e.dead = true;
    this.enemies = this.enemies.filter((o) => o !== e);
    this.calm(e);
    e.aura?.destroy();
    e.ring?.destroy();
    this.tweens.killTweensOf(e.img);
    this.cue(e, 'kill');
    if (e.img.visible) this.burst(e.img.x, e.img.y, [0xffe14d, 0xb7b2c4, 0x8a8296], 10);
    this.tweens.add({ targets: e.img, alpha: 0, scale: e.img.scale * 1.3, duration: 220, onComplete: () => e.img.destroy() });
    if (this.bearer?.e === e) this.dropKey(e);
    if (e.gold > 0) this.dropCoin(e.x, e.y, e.gold);
    if (e.kind !== 'skeleton') this.raiseDead(e);
    else if (!this.relics.includes('dust')) this.time.delayedCall(SKELETON_RESPAWN_MS, () => this.respawnSkeleton());
  }

  // One that hasn't seen you goes for the nearest other. True if it took a step, or is about to.
  private seeksFoe(e: Enemy, delta: number) {
    if (!this.fights(e) || e.rest > 0 || e.hunt || e.called > 0) return false;
    if (e.kind === 'goblin' ? this.goblinSees(e) : (e.kind === 'skeleton' || e.kind === 'ogre') && this.seesPlayer(e, this.notices(e, SKELETON_SIGHT))) return false;
    const idles = e.kind === 'goblin' && !e.dir; // its wait doesn't run down by itself
    if (e.wait - delta > 0) {
      if (idles) e.wait -= delta;
      return false;
    }
    const around = this.walkDistances(e.x, e.y, BRAWL_NEAR);
    const far = (o: Enemy) => around.get(`${o.x},${o.y}`) ?? Infinity;
    const foe = around.has(`${this.px},${this.py}`) ? this.enemies.filter((o) => o !== e && !o.duel && o.rest <= 0 && this.fights(o) && far(o) <= BRAWL_SEEK).sort((a, b) => far(a) - far(b))[0] : undefined;
    const way = foe && this.walkDistances(foe.x, foe.y, BRAWL_NEAR, true);
    const here = way?.get(`${e.x},${e.y}`) ?? 0;
    const d = [...this.ways(e.x, e.y)].find((o) => {
      const [x, y] = [e.x + DELTA[o][0], e.y + DELTA[o][1]];
      return (way?.get(`${x},${y}`) ?? Infinity) < here && !this.solid(x, y) && !this.vents.has(`${x},${y}`) && !this.enemyAt(x, y);
    });
    if (!d) {
      if (idles) e.wait = 300;
      return false;
    }
    this.stepEnemy(e, d);
    if (e.kind === 'goblin') e.dir = null; // a walk, not a charge
    return true;
  }

  private addWallTorches() {
    if (this.is('lantern')) this.spreadTorchlight();
    if (!terrainOn(this.level, this.seed.n).includes('violetTorch')) return;
    for (const [x, y] of placeTorches(this.open, TORCHES, [this.startX, this.startY], this.spokenFor(), this.dice('violet torches'))) {
      const c = this.cellCenter(x, y);
      const at = c.y - this.cell * WALL_TORCH_UP;
      const light = this.halo(c.x, at, 0x9a4dff, WALL_TORCH_LIGHT);
      const img = this.add.image(c.x, at, 'violetTorch').setScale(this.spriteScale());
      this.halos.push({ of: img, light, alpha: 0.6 });
      this.tweens.add({ targets: img, scaleX: img.scaleX * 1.1, duration: 210, yoyo: true, repeat: -1, ease: 'Sine.easeInOut', delay: Math.random() * 210 });
      this.wallTorches.set(`${x},${y}`, img);
      this.terrain.set(`${x},${y}`, 'violetTorch');
    }
    this.spreadTorchlight();
  }

  // Call it again when a wall opens, or Flare has lit more.
  private spreadTorchlight() {
    if (this.is('lantern')) {
      this.torchlit = new Map(this.open.flatMap((row, y) => row.map((_, x) => [`${x},${y}`, 0] as const)));
      return;
    }
    const torches = [...this.wallTorches.keys()].map((key) => key.split(',').map(Number) as [number, number]);
    this.torchlit = new Map([...litBy(this.open, torches)].map(([at, d]) => [`${at % this.cols},${Math.floor(at / this.cols)}`, d]));
    for (const key of this.flared) this.torchlit.set(key, 0);
  }

  // Something broke the wall on side `d` of (x, y), and the torch that hung there.
  private breakWallTorch(x: number, y: number, d: Dir) {
    const img = d === 'N' && this.wallTorches.get(`${x},${y}`);
    if (!img) return;
    this.wallTorches.delete(`${x},${y}`);
    this.terrain.delete(`${x},${y}`);
    this.tweens.killTweensOf(img);
    this.burst(img.x, img.y, [0xc77dff, 0x7a3fe0, 0xf3e8ff], 8);
    img.destroy();
  }

  private torchSwipes() {
    return (Math.round(TORCH_SWIPES * this.rules.torch) + boonSwipes(this.boons) + (this.hero === 'emberRogue' ? ROGUE_TORCH : 0) + this.goldSwipes(GOLD_TORCH)) * (this.relics.includes('moth') ? MOTH_TORCH : 1) * (this.under('purse') ? PURSE_TORCH : 1);
  }

  // Grabbing a torch (even mid-slide) relights it to full, and your own light if a moth has that.
  private takeTorch(key: string) {
    const t = this.torches.get(key);
    if (!t) return false;
    this.torches.delete(key);
    this.tweens.killTweensOf(t);
    this.tweens.add({ targets: t, y: t.y - this.cell * 0.5, alpha: 0, duration: 260, ease: 'Cubic.easeOut', onComplete: () => t.destroy() });
    this.torchLeft = this.torchSwipes();
    play('torch');
    this.relight();
    this.updateTorchHud();
    return true;
  }

  private updateTorchHud() {
    this.updateGlow();
    this.torchText.setColor(this.torchLeft <= 2 ? '#ff6b35' : '#ffb347');
    this.layoutTimers();
  }

  private updateGlow() {
    if (this.lampThief) {
      this.glowScale = lightScale(this.cell * 1.3);
      this.glow.setScale(this.glowScale).setTint(0x7f8fd0).setAlpha(0.16);
      return;
    }
    const lit = this.torchLeft > 0;
    this.glowScale = lightScale(this.cell * (lit ? 4.2 : this.is('dark') ? 2 : 2.8));
    this.glow.setScale(this.glowScale).setTint(lit ? 0xff9a3c : 0xffc27a).setAlpha(lit ? 0.42 : 0.24);
  }

  private updateWardHud() {
    this.wardBubble.setVisible(this.wardLeft > 0).setAlpha(this.wardLeft <= 2 ? 0.5 : 1);
    this.layoutTimers();
  }

  // The swipe countdowns share a line, spread evenly; "swipes" is dropped when more than two are running.
  private layoutTimers() {
    const all: [Phaser.GameObjects.Text, string, number][] = [
      [this.torchText, 'Torch', this.torchLeft],
      [this.wardText, 'Ward', this.wardLeft],
      [this.drainText, 'Drain', this.drainLeft],
      [this.emberText, 'Ember', this.emberGlides],
      [this.sightText, 'Sight', this.trueSight],
      [this.stringsText, 'Strings', this.strings],
      [this.lampText, 'Light stolen', this.lampThief ? 1 : 0],
      [this.kitText, 'Trap kit', this.kit],
      [this.callingText, ...this.callingCount()],
    ];
    const on = all.filter(([, , n]) => n > 0);
    for (const [t] of all) t.setText('');
    const gap = on.length > 4 ? 135 : on.length > 2 ? 165 : 250;
    on.forEach(([t, name, n], i) => {
      const unit = t === this.emberText ? 'glide' : 'swipe';
      t.setText(t === this.lampText ? name : on.length > 2 || t === this.kitText || t === this.callingText ? `${name}: ${n}` : `${name}: ${n} ${unit}${n === 1 ? '' : 's'}`).setX(360 + (i - (on.length - 1) / 2) * gap);
    });
  }

  // Walking distance (through openings, never through walls) from (sx, sy), up to `max` steps.
  // `asEnemy` is how far an enemy there has to walk to (sx, sy): the trader, the Outcast and brambles are solid, and gates only open one way. `bySight` stops at smoke, showing it only right next to you.
  private walkDistances(sx: number, sy: number, max: number, asEnemy = false, bySight = false) {
    const dist = new Map<string, number>([[`${sx},${sy}`, 0]]);
    const queue: [number, number][] = [[sx, sy]];
    while (queue.length) {
      const [x, y] = queue.shift()!;
      const d = dist.get(`${x},${y}`)!;
      if (d === max || (bySight && this.smoke.has(`${x},${y}`))) continue;
      for (const dir of this.open[y][x]) {
        const nx = x + DELTA[dir][0];
        const ny = y + DELTA[dir][1];
        const key = `${nx},${ny}`;
        if (dist.has(key) || (asEnemy && (this.solid(nx, ny) || this.shut.has(`${key},${OPPOSITE[dir]}`))) || (bySight && d > 0 && this.smoke.has(key))) continue;
        dist.set(key, d + 1);
        queue.push([nx, ny]);
      }
    }
    return dist;
  }

  // Set the fog around (cx, cy): clear nearby, dim the edge, dark grey over remembered cells, black elsewhere.
  // Enemies and the door only show while in sight (the door also once Reveal marks it).
  private updateFog(cx: number, cy: number) {
    const vision = this.vision();
    const dist = this.look(cx, cy);
    if (this.is('lantern')) this.traderSeen = this.smithSeen = this.twinsSeen = this.vaultSeen = this.chestSeen = this.outcastSeen = true;
    const clear = (key: string) => dist.has(key) || this.flared.has(key) || this.owlLit.has(key); // Flare shows you people and the exit too, which no torch lights
    const near = this.is('dark') ? this.walkDistances(cx, cy, Math.max(DARK_MEMORY, vision)) : null; // all you remember in the dark
    const c = this.cell;
    const g = this.puffs.clear();
    for (let y = 0; y < this.rows; y++) {
      for (let x = 0; x < this.cols; x++) {
        const d = dist.get(`${x},${y}`);
        if (d !== undefined) this.explored[y][x] = true;
        else if (near && !near.has(`${x},${y}`)) this.explored[y][x] = false;
        if (this.owlLit.has(`${x},${y}`)) this.explored[y][x] = true;
        const smoky = this.smoke.has(`${x},${y}`);
        // Smoke hides even the cells you've mapped; where you can see into it, it's a haze (thinner by torchlight).
        const lit = this.torchlit.get(`${x},${y}`) ?? (this.owlLit.has(`${x},${y}`) ? 0 : undefined); // a violet torch shows you a cell without it being in your sight
        const mine = smoky ? (d === undefined ? 1 : this.torchLeft > 0 || this.trapproof ? 0.25 : 0.4) : d === undefined ? (this.explored[y][x] ? FOG_EXPLORED : 1) : d === vision ? FOG_EDGE : 0;
        const alpha = smoky || lit === undefined ? mine : Math.min(mine, lit === TORCH_REACH ? FOG_EDGE : 0);
        this.fog.set(x, y, alpha, smoky);
        if (!smoky || d !== undefined) continue;
        // Puffs, placed by cell so they don't jump about as you move.
        g.fillStyle(SMOKE_PUFF, 1);
        for (let i = 0; i < 3; i++) {
          const n = x * 7 + y * 13 + i * 5;
          g.fillCircle(this.ox + (x + 0.28 + (n % 5) * 0.11) * c, this.oy + (y + 0.28 + ((n * 3) % 5) * 0.11) * c, c * (0.15 + (n % 3) * 0.04));
        }
      }
    }
    this.sight = dist;
    for (const e of this.enemies) this.showEnemy(e);
    for (const [key, t] of this.torches) t.setVisible(dist.has(key) || this.shownAt(key));
    for (const [key, w] of this.webs) if (dist.has(key) || this.shownAt(key)) w.setVisible(true);
    for (const key of this.coins.keys()) this.showCoin(key);
    for (const [key, o] of this.orbs) {
      const near = dist.has(key) || this.shownAt(key);
      o.setVisible(near || this.orbsMarked).setDepth(this.orbsMarked && !near ? DEPTH_FX : 0);
      if (this.orbsMarked) o.setAlpha(near ? 1 : 0.6);
    }
    const doorSeen = clear(`${this.goalX},${this.goalY}`) || this.is('lantern');
    this.door.setVisible(doorSeen || this.exitMarked).setAlpha(doorSeen ? 1 : 0.6);
    for (const [key, f] of this.fakes) f.setVisible(clear(key));
    if (this.traderX < 0) this.traderSeen = false;
    const traderNear = clear(`${this.traderX},${this.traderY}`);
    if (traderNear && !this.traderSeen) {
      this.traderSeen = true;
      if (this.spellUi.size && !isNew('trader')) this.flashHint('A trader! Glide into him to shop', '#ffd166');
    }
    if (traderNear && !this.traderMet) {
      this.traderMet = true;
      this.refreshBell();
      if (this.bellUi) pop(this, this.bellUi.icon, 1.4);
    }
    this.trader.setVisible(this.traderSeen).setAlpha(traderNear ? 1 : 0.6).setDepth(traderNear ? DEPTH_TRADER : DEPTH_FX);
    if (this.smith) {
      const near = clear(`${this.smithX},${this.smithY}`);
      if (near && !this.smithSeen) {
        this.smithSeen = true;
        if (this.spellUi.size && !isNew('smith')) this.flashHint('The Runesmith! Glide into him', '#ffb066');
      }
      this.smith.setVisible(this.smithSeen).setAlpha(near ? 1 : 0.6).setDepth(near ? DEPTH_TRADER : DEPTH_FX);
    }
    if (this.twins) {
      const near = clear(`${this.twinsX},${this.twinsY}`);
      if (near && !this.twinsSeen) {
        this.twinsSeen = true;
        if (this.spellUi.size && !isNew(this.fuser.key)) this.flashHint(this.fuser.seen, this.fuser.text);
      }
      this.twins.setVisible(this.twinsSeen).setAlpha(near ? 1 : 0.6).setDepth(near ? DEPTH_TRADER : DEPTH_FX);
    }
    if (this.chest) {
      const near = clear(`${this.chestX},${this.chestY}`);
      if (near && !this.chestSeen) {
        this.chestSeen = true;
        if (this.spellUi.size && !isNew('chest')) this.flashHint('A cursed chest! Glide into it to look inside', CHEST_TEXT, 2600);
      }
      this.chest.setVisible(this.chestSeen).setAlpha(near ? 1 : 0.6).setDepth(near ? DEPTH_TRADER : DEPTH_FX);
    }
    if (this.vault) {
      const near = clear(`${this.vaultX},${this.vaultY}`);
      if (near && !this.vaultMet) {
        this.vaultMet = this.vaultSeen = true;
        if (this.vaultSpot.fake && !this.vaultSpot.beaten) play('cheer');
        if (this.spellUi.size && !isNew('vault')) this.flashHint(this.hasKey ? 'The vault! Glide into it' : 'A locked vault! A glowing monster has the key', KEY_COLOR, 2600);
      }
      this.vault.setVisible(this.vaultSeen).setAlpha(near ? 1 : 0.6).setDepth(near ? DEPTH_TRADER : DEPTH_FX);
    }
    for (const s of this.stalls) {
      const near = clear(`${s.x},${s.y}`);
      if (near && !s.seen) {
        s.seen = true;
        if (this.spellUi.size && !isNew('hawker')) this.flashHint('A goblin stall! Glide into it', strangeInfo('market').text);
      }
      for (const o of [s.img, s.icon]) o?.setVisible(s.seen && !(o === s.icon && this.emptied(s))).setAlpha(near ? 1 : 0.6).setDepth(near ? DEPTH_TRADER : DEPTH_FX);
    }
    this.showFriend();
    if (!this.outcast) return;
    const outcastNear = clear(`${this.outcastX},${this.outcastY}`);
    if (outcastNear && !this.outcastSeen) {
      this.outcastSeen = true;
      if (this.spellUi.size && !isNew('outcast')) this.flashHint('A stranger in rags... Glide into him', '#d9a6ff');
    }
    this.outcast.setVisible(this.outcastSeen).setAlpha(outcastNear ? 1 : 0.6).setDepth(outcastNear ? DEPTH_TRADER : DEPTH_FX);
  }

  private makeButton(x: number, y: number, w: number, h: number, label: string, size: number, onTap: () => void) {
    const bg = frame(this, 0, 0, w, h, VIOLET, STONE).press();
    const text = this.add.text(0, 0, label, { fontFamily: PIXEL_FONT, letterSpacing: 1, fontSize: `${Math.round(size * 1.15)}px`, color: '#e9d8ff', fontStyle: 'bold' }).setOrigin(0.5);
    // Fire on release, so the lifting finger doesn't land on the next scene. A swipe that ends here isn't a tap.
    bg.on('pointerup', (p: Phaser.Input.Pointer) => {
      if (!this.isTap(p)) return;
      play('tap');
      onTap();
    });
    return this.add.container(x, y, [bg, text]);
  }

  private buildPauseUi() {
    this.makeButton(60, 76, 76, 76, 'II', 34, () => this.pause()).setDepth(DEPTH_HUD);

    const shade = this.add.rectangle(360, 640, 720, 1280, 0x000000, 0.75).setInteractive(); // swallows taps
    const title = this.add.text(360, 330, 'Paused', { fontFamily: PIXEL_FONT, letterSpacing: 1, fontSize: '72px', color: '#e9d8ff' }).setOrigin(0.5);
    const mode = this.add.text(360, 390, this.rules.name, { fontFamily: READ_FONT, fontSize: '28px', color: this.rules.text }).setOrigin(0.5); // the difficulty level
    const resume = this.makeButton(360, 460, 420, 92, 'Resume', 38, () => this.resume());
    const build = this.makeButton(360, 566, 420, 92, 'Your build', 38, () => this.showBuild());
    const help = this.makeButton(360, 672, 420, 92, 'How to play', 38, () => this.showHelp());
    this.markHelp = helpDot(this, help, 420, 92);
    const quit = this.makeButton(360, 778, 420, 92, practising ? 'Leave practice' : 'Quit to title', 38, () => quitToTitle(this));
    const toggle = (x: number, label: () => string, flip: () => void) => {
      const button = this.makeButton(x, 890, 202, 92, label(), 32, () => {
        flip();
        (button.getAt(1) as Phaser.GameObjects.Text).setText(label());
      });
      return button;
    };
    const toggles = [toggle(251, musicLabel, toggleMusic), toggle(469, soundLabel, toggleSound)];
    const shaking = this.makeButton(360, 996, 420, 92, shakeLabel(), 32, () => {
      toggleShake(this);
      (shaking.getAt(1) as Phaser.GameObjects.Text).setText(shakeLabel());
    });
    // Practice has buttons to hop between floors where a real run has the note about saving.
    const hop = (x: number, to: number) => {
      const button = this.makeButton(x, 1110, 202, 100, to < this.level ? `‹ Floor ${to}` : `Floor ${to} ›`, 30, () => {
        const run = practiceRun(to);
        this.scene.start(floorScene(run), run);
      });
      (button.getAt(1) as Phaser.GameObjects.Text).setFontFamily(READ_FONT).setLetterSpacing(0);
      return button;
    };
    const hops = practising ? [...(this.level > 1 ? [hop(251, this.level - 1)] : []), ...(this.level < LAST_FLOOR ? [hop(469, this.level + 1)] : [])] : [];
    const note = this.add
      .text(360, 1070, practising ? '' : 'Your run is saved. When you come back,\nyou start this floor over.', { fontFamily: READ_FONT, fontSize: '28px', color: '#cbbbe8', align: 'center' })
      .setOrigin(0.5, 0);
    const twist = this.strange.kind && strangeInfo(this.strange.kind);
    const strange = this.add
      .text(360, 185, twist ? `${twist.name}\n${twist.about}` : '', { fontFamily: READ_FONT, fontSize: '24px', color: twist ? twist.text : '#ffffff', align: 'center', wordWrap: { width: 620 } })
      .setOrigin(0.5);
    this.pauseMenu = this.add.container(0, 0, [shade, title, mode, ...(twist ? [frame(this, 360, 185, 672, strange.height + 30, DULL, PANEL)] : []), strange, resume, build, help, quit, ...toggles, shaking, ...hops, note]).setDepth(DEPTH_MENU).setVisible(false);
  }

  private pause() {
    if (this.paused || this.done) return;
    this.setFrozen(true);
    this.save(); // for the run log: you may be about to quit
    noteRun(this.carry());
    this.markHelp?.();
    this.pauseMenu.setVisible(true);
  }

  private markHelp?: () => void; // the dot on its button

  private showHelp() {
    this.closePage = openHelp(this, { depth: DEPTH_MENU + 1, onClose: () => (this.markHelp?.(), (this.closePage = undefined)) });
  }

  private showBuild() {
    this.closePage = openBuild(this, { run: { level: this.level, ...this.carry() }, depth: DEPTH_MENU + 1, onClose: () => (this.closePage = undefined) });
  }

  // Stops input, enemies, tweens and the clock (pause menu and shop).
  private setFrozen(on: boolean) {
    // The clock's `now` runs on even while it's paused, so whatever ends at a set time is moved along with it.
    if (on && !this.paused) this.frozenAt = this.time.now;
    else if (!on && this.paused) {
      const gone = this.time.now - this.frozenAt;
      this.invulnUntil += gone;
      this.shelterUntil += gone;
      for (const e of this.enemies) {
        e.spared += gone;
        e.runs += gone;
      }
    }
    this.paused = on;
    this.recalling = false;
    this.blowing = null;
    if (on) {
      this.forget();
      const p = this.input.activePointer;
      if (p.isDown && this.swipes.swiped(p)) {
        this.spentFinger = p;
        this.spentTime = p.downTime;
        this.input.enabled = false;
      }
    }
    if (on) this.tweens.pauseAll();
    else this.tweens.resumeAll();
    this.time.paused = on;
  }

  // ---- First meetings (src/bestiary.ts) ----

  // Whatever is in your sight for the first time ever, nearest first. Being shown through the fog doesn't count, except for a rogue
  // or a wizard about to strike from just past your light.
  private strangers(): Met[] {
    const found = new Map<MeetKey, Met & { far: number }>();
    const add = (key: MeetKey, x: number, y: number, look: Partial<Met> = {}) => {
      const far = this.sight.get(`${x},${y}`) ?? Infinity;
      if (far < (found.get(key)?.far ?? Infinity) || !found.has(key)) found.set(key, { key, far, ...look });
    };
    for (const key of this.sprung) if (isNew(key)) add(key, this.px, this.py);
    for (const e of this.enemies) {
      if (e.dead || e.hidden) continue;
      const clear = this.sight.has(`${e.x},${e.y}`) || (e.stepping && this.sight.has(`${e.fx},${e.fy}`));
      if (!clear && !(e.kind === 'rogue' && e.hunt) && e.kind !== 'mage') continue;
      if (isNew(e.kind)) add(e.kind, e.x, e.y);
      if (e.champ && isNew('champion')) add('champion', e.x, e.y, { sprite: e.kind, glow: trickInfo(e.champ).color });
    }
    const spots: [MeetKey, Iterable<string>][] = [
      ['spikes', this.spikes.keys()],
      ['arrows', this.slits.map((s) => `${s.x},${s.y}`)],
      ['vents', this.vents.keys()],
      ['mirrors', this.glasses.keys()],
      ['shiftRune', this.runes.keys()],
      ['brimstone', this.brimstone.keys()],
      ['trader', [`${this.traderX},${this.traderY}`]],
      ['smith', this.smith ? [`${this.smithX},${this.smithY}`] : []],
      [this.fuser.key, this.twins ? [`${this.twinsX},${this.twinsY}`] : []],
      ['outcast', this.outcast ? [`${this.outcastX},${this.outcastY}`] : []],
      ['vault', this.vault ? [`${this.vaultX},${this.vaultY}`] : []],
      ['chest', this.chest ? [`${this.chestX},${this.chestY}`] : []],
      ['hawker', this.stalls.map((s) => `${s.x},${s.y}`)],
    ];
    for (const [key, cells] of spots) {
      if (!isNew(key)) continue;
      for (const cell of cells) if (this.sight.has(cell)) add(key, ...(cell.split(',').map(Number) as [number, number]));
    }
    if (this.terrain.size) for (const cell of this.sight.keys()) {
      const key = this.terrain.get(cell);
      if (key && isNew(key)) add(key, ...(cell.split(',').map(Number) as [number, number]));
    }
    return [...found.values()].sort((a, b) => a.far - b.far);
  }

  // Stops everything where it is, even in the middle of a glide, for a card about each. True if there was any.
  private greet() {
    const all = this.strangers();
    this.sprung = [];
    if (!all.length) return false;
    const { recalling, blowing, kept } = this;
    this.setFrozen(true);
    this.kept = kept; // a card swallows nothing, but a run ends here
    this.spentFinger = null; // it can still finish a swipe, and a card only closes for a new tap
    this.input.enabled = true;
    this.meeting = openMeetings(this, all, DEPTH_MENU, () => {
      this.meeting = undefined;
      const { kept } = this;
      this.setFrozen(false);
      this.kept = kept;
      this.recalling = recalling;
      this.blowing = blowing;
      this.invulnUntil = Math.max(this.invulnUntil, this.time.now + MEET_GRACE_MS);
    });
    return true;
  }

  private resume() {
    if (!this.paused) return;
    this.setFrozen(false);
    this.pauseMenu.setVisible(false);
  }

  private cellCenter(x: number, y: number) {
    return { x: this.ox + x * this.cell + this.cell / 2, y: this.oy + y * this.cell + this.cell / 2 };
  }

  private spriteScale() {
    return (this.cell * 0.8) / SPRITE_SIZE;
  }

  private updateGold() {
    this.goldText.setText(`${this.gold}`);
  }

  // How many of each kind this floor has: what `who` says, unless it's a strange floor with monsters of its own.
  private whoLives(who: Crowd): Crowd {
    const usual = Object.values(who).reduce((sum, n) => sum + n, 0);
    if (this.is('rats')) return { rat: Math.round(usual * NEST_RATS), ratKing: 1 };
    if (this.is('market')) return { goblin: MARKET_GOBLINS, looter: usual + MARKET_MORE - MARKET_GOBLINS };
    if (this.is('payday')) return { looter: usual };
    if (this.is('lantern')) return this.moreOf(who, Math.round(usual * LANTERN_CROWD));
    if (this.is('wild')) return this.moreOf(who, usual * WILD_CROWD);
    if (this.is('brawl')) return this.moreOf(who, Math.round(usual * BRAWL_CROWD));
    if (this.is('silence')) return this.moreOf(who, Math.round(usual * SILENT_CROWD));
    return who;
  }

  // The same mix of monsters, but this many. What doesn't divide evenly goes to the first kinds in the list, which are the easier ones.
  private moreOf(who: Partial<Record<Kind, number>>, total: number) {
    const kinds = Object.entries(who) as [Kind, number][];
    const times = total / kinds.reduce((sum, [, n]) => sum + n, 0);
    const all: Partial<Record<Kind, number>> = Object.fromEntries(kinds.map(([kind, n]) => [kind, Math.floor(n * times)]));
    let left = total - Object.values(all).reduce((sum, n) => sum + n, 0);
    for (const [kind, n] of kinds) if (left > 0 && n * times > all[kind]!) (all[kind]!++, left--);
    return all;
  }

  /** The gold one drops. */
  private goldOf(kind: Kind) {
    return killGold(kind) * this.killPay() * (this.is('payday') ? PAYDAY_GOLD : 1);
  }

  // What the monsters missing on an easier level would have paid goes to the ones that are here, to one of the same kind if it can.
  private sharePay(gone: Kind[]) {
    for (const kind of gone) {
      const same = this.enemies.filter((e) => e.kind === kind);
      const from = same.length ? same : this.enemies.filter((e) => e.kind !== 'rat' && e.kind !== 'ratKing');
      const least = Math.min(...from.map((e) => e.moreXp));
      const heir = from.find((e) => e.moreXp === least);
      if (!heir) continue;
      heir.gold += this.goldOf(kind);
      heir.moreXp += KILL_XP[kind] * this.killPay();
    }
  }

  // A floor pays for the monsters it had when mazes were bigger (paidOn()), on strange floors too. The ones that are here carry the rest.
  private makeUpPay() {
    const quiet = this.is('silence');
    const goal = { gold: 0, xp: 0 };
    for (const [kind, n] of Object.entries(quiet ? paidOn(this.level) : this.whoLives(paidOn(this.level))) as [Kind, number][]) {
      if (kind === 'ratKing') continue; // his is his own, and he may be dead already
      goal.gold += n * this.goldOf(kind) * (quiet ? SILENT_PAY : 1);
      goal.xp += n * KILL_XP[kind] * this.killPay() * (quiet ? SILENT_PAY : 1);
    }
    if (quiet) this.thinPay(goal);
    const now = this.payOf(this.enemies);
    shareOut(this.enemies, Math.round(goal.gold - now.gold), Math.round(goal.xp - now.xp));
  }

  // The gold and XP these monsters pay in all, but for the rat king.
  private payOf(all: Enemy[]) {
    const paid = all.filter((e) => e.gold > 0 && e.kind !== 'ratKing');
    return { gold: paid.reduce((sum, e) => sum + e.gold, 0), xp: paid.reduce((sum, e) => sum + KILL_XP[e.kind] * this.killPay() + e.moreXp, 0) };
  }

  // Silence pays a share of the floor's usual gold and XP. Gold comes in whole coins, so some monsters pay nothing until that's about right.
  private thinPay(goal: { gold: number; xp: number }) {
    const off = (without?: Enemy) => {
      const { gold, xp } = this.payOf(this.enemies.filter((e) => e !== without));
      return (gold / goal.gold - 1) ** 2 + (xp / goal.xp - 1) ** 2;
    };
    for (;;) {
      const best = this.enemies.filter((e) => e.gold > 0).sort((a, b) => off(a) - off(b))[0];
      if (!best || off(best) >= off()) return;
      best.gold = 0;
    }
  }

  // Never on the goal or within ENEMY_SAFE walking steps of the start (so no goblin can see you at the start).
  private spawnEnemies() {
    const cells: [number, number][] = [];
    const fromStart = this.walkDistances(this.startX, this.startY, Infinity);
    for (const [key, d] of fromStart) {
      const [x, y] = key.split(',').map(Number);
      if (d < ENEMY_SAFE || this.isDoor(x, y) || this.solid(x, y)) continue;
      cells.push([x, y]);
    }
    shuffle(cells, this.dice('monsters'));
    const { who, gone, more } = crowd(this.whoLives(livesOn(this.level)), this.mode, this.dice('crowd'));
    const waits = this.dice('waits');
    const { trick } = this.guests;
    const kinds = (Object.keys(who) as Kind[]).flatMap((k) => Array<Kind>(who[k]!).fill(k));
    const able = kinds.flatMap((k, i) => (CHAMPION_KINDS.includes(k) && !(k === 'rat' && trick === 'fast') && i < cells.length ? [i] : [])); // rats are fast already
    const champ = trick && able.length ? pickFrom(able, this.dice('champion')) : -1;
    cells.slice(0, kinds.length).forEach(([x, y], i) => {
      const kind = kinds[i];
      // Walls don't stop a ghost, so it also has to start out of reach as the crow flies.
      if (kind === 'ghost') [x, y] = cells.slice(kinds.length).find(([gx, gy]) => Math.abs(gx - this.startX) + Math.abs(gy - this.startY) > GHOST_SIGHT + 1 && !this.enemyAt(gx, gy)) ?? [x, y];
      // A dead end, so a rogue never blocks the way for you or the others.
      if (kind === 'rogue') [x, y] = cells.slice(kinds.length).find(([rx, ry]) => this.open[ry][rx].size === 1 && !this.enemyAt(rx, ry)) ?? [x, y];
      if (kind === 'gargoyle') [x, y] = cells.slice(kinds.length).find(([gx, gy]) => this.open[gy][gx].size === 1 && fromStart.get(`${gx},${gy}`)! >= GARGOYLE_SAFE && !this.enemyAt(gx, gy)) ?? [x, y];
      if (kind === 'hellhound') [x, y] = cells.slice(kinds.length).find(([hx, hy]) => fromStart.get(`${hx},${hy}`)! >= HOUND_SAFE && !this.enemyAt(hx, hy)) ?? [x, y];
      if (kind === 'ratKing') [x, y] = cells.find(([kx, ky]) => fromStart.get(`${kx},${ky}`)! >= KING_SAFE && !this.enemyAt(kx, ky)) ?? [x, y];
      if (kind === 'ratKing' && this.strange.done) {
        this.held.add(`${x},${y}`);
        return;
      }
      const e = this.addEnemy(kind, x, y, kind === 'goblin' ? 0 : 600 + waits() * 900, i === champ && this.champion.floor === this.level ? this.champion.trick : null);
      if (i === champ) this.star = e;
    });
    this.sharePay(gone);
    // And the extra ones on a harder level pay nothing, like a skeleton that has risen again.
    for (const kind of more) {
      const extra = this.enemies.find((e) => e.kind === kind && e !== this.star && e.gold > 0);
      if (extra) extra.gold = 0;
    }
    this.makeUpPay();
  }

  // `champ`: the trick, for a champion; `half`: it's what one split into.
  private addEnemy(kind: Kind, x: number, y: number, wait: number, champ: Trick | null = null, half = false) {
    const s = this.spriteScale() * (kind === 'ogre' ? 1.15 : kind === 'ratKing' ? KING_SIZE : half ? HALF_SIZE : champ ? CHAMPION_SIZE : 1);
    const c = this.cellCenter(x, y);
    const img = this.add.image(c.x, c.y, kind === 'double' ? glassKey(savedHero()) : kind).setScale(s).setDepth(DEPTH_ENEMY);
    // Breathing squash (scaleY only, so it doesn't fight the walk tweens on x/y).
    if (kind !== 'gargoyle') this.tweens.add({ targets: img, scaleY: s * 0.93, duration: 500, yoyo: true, repeat: -1, ease: 'Sine.easeInOut', delay: Math.random() * 500 });
    const color = champ ? trickInfo(champ).color : 0xffc83d;
    const aura = champ || kind === 'ratKing' ? this.add.image(c.x, c.y, LIGHT).setBlendMode(Phaser.BlendModes.ADD).setTint(color).setScale(lightScale(this.cell * (half ? 1.2 : 1.9))) : null;
    const ring = champ === 'shield' ? this.add.circle(c.x, c.y, this.cell * 0.56, color, 0.16).setStrokeStyle(Math.max(3, this.cell * 0.06), 0xc4e2ff) : null;
    const gold = this.goldOf(kind);
    const e: Enemy = { scared: false, lives: kind === 'ratKing' ? KING_LIVES : 1, spared: 0, runs: 0, champ, half, guard: champ === 'shield', aura, ring, kind, x, y, fx: x, fy: y, dir: null, hunt: null, wait, stepping: false, dead: false, frozen: 0, glide: null, glided: 0, rising: 0, raised: false, shown: 0, lamp: false, flit: 0, home: { x, y }, stared: 0, scent: -1, called: 0, lost: 0, yelped: false, walk: null, hidden: kind === 'rogue', windup: kind === 'mage' ? MAGE_AIM_MS : 0, stunned: 0, slam: [], marks: [], hexed: 0, ice: null, loot: 0, gold, thief: false, banished: false, moreXp: 0, phase: Math.random() * 10, duel: null, rest: 0, img };
    this.enemies.push(e);
    this.showEnemy(e);
    this.dressChampion(e, 0);
    return e;
  }

  // A dead skeleton rises again SKELETON_RESPAWN_MS later, far from you and out of sight.
  private respawnSkeleton() {
    if (this.done) return;
    const fromPlayer = this.walkDistances(this.px, this.py, Infinity);
    const free = [...fromPlayer].filter(([key]) => {
      const [x, y] = key.split(',').map(Number);
      return !this.sight.has(key) && !this.isDoor(x, y) && !this.solid(x, y) && !this.deadly(x, y) && !this.enemyAt(x, y) && !(this.friend && Math.abs(this.friend.x - x) + Math.abs(this.friend.y - y) < 3);
    });
    if (!free.length) return;
    const far = free.filter(([, d]) => d >= SKELETON_RESPAWN_DIST);
    const [key] = far.length ? (Phaser.Utils.Array.GetRandom(far) as (typeof free)[number]) : free.sort((a, b) => b[1] - a[1])[0];
    const [x, y] = key.split(',').map(Number);
    const e = this.addEnemy('skeleton', x, y, 700); // stands still briefly while it rises
    this.rise(e, [0xe8e4d4, 0xa8a290]);
  }

  // Up out of the floor. Only a monster's first kill pays (gold and XP).
  private rise(e: Enemy, colors: number[]) {
    e.gold = 0;
    const c = this.cellCenter(e.x, e.y);
    const alpha = e.img.alpha;
    e.img.setAlpha(0).setY(c.y + this.cell * 0.3);
    this.tweens.add({ targets: e.img, alpha, y: c.y, duration: 600, ease: 'Cubic.easeOut' });
    if (e.img.visible) this.burst(c.x, c.y, colors, 8);
  }

  // The living necromancer, unless ice or a hex is keeping it from its work.
  private necromancer() {
    return this.enemies.find((e) => e.kind === 'necromancer' && !e.dead && !e.banished && e.frozen <= 0 && e.hexed <= 0);
  }

  // Something died. If a necromancer is near enough, through walls or not, it rises again soon, unless the necromancer is
  // dead, frozen or hexed by then. That works once for each monster, and gives the necromancer away for a moment.
  private raiseDead(e: Enemy) {
    const n = this.necromancer();
    if (e.raised || !n || Math.abs(n.x - e.x) + Math.abs(n.y - e.y) > NECRO_REACH) return;
    const { x, y } = e.img;
    play('raise');
    const ring = this.add.circle(x, y, this.cell * 0.55, 0x9b4dff, 0.35).setStrokeStyle(4, 0xd9a6ff).setDepth(DEPTH_FX);
    this.tweens.add({ targets: ring, scale: 0.1, alpha: 0.9, duration: 500, ease: 'Cubic.easeIn', onComplete: () => ring.destroy() });
    this.burst(x, y, [0x9b4dff, 0xd9a6ff], 10);
    if (!this.necroMet) {
      this.necroMet = true;
      this.flashHint('A necromancer is near! It raises the dead', '#d9a6ff');
    }
    this.time.delayedCall(RAISE_MS, () => {
      const master = this.necromancer();
      if (this.done || !master) return;
      const spot = this.graveBy(e.x, e.y);
      if (!spot) return;
      const again = this.addEnemy(e.kind, ...spot, 0);
      again.rising = RISING_MS;
      again.raised = true;
      this.rise(again, [0x9b4dff, 0xd9a6ff, 0x4a2a7a]);
      this.unmask(master);
    });
  }

  // The necromancer's own magic lights it up, right through the fog.
  private unmask(e: Enemy) {
    e.shown = NECRO_SHOWN_MS;
    this.necroGlow ??= this.add.image(e.img.x, e.img.y, LIGHT).setBlendMode(Phaser.BlendModes.ADD).setTint(0x9b4dff).setScale(lightScale(this.cell * 1.7)).setDepth(DEPTH_FX - 0.05);
    this.showEnemy(e);
  }

  // Runs down that light, which also goes out if the necromancer dies.
  private tickNecroGlow(delta: number) {
    const e = this.enemies.find((o) => o.shown > 0);
    if (e) e.shown -= delta;
    if (e && e.shown > 0) {
      this.necroGlow?.setPosition(e.img.x, e.img.y).setAlpha(0.7 * Math.min(1, e.shown / 500));
      return;
    }
    this.necroGlow?.destroy();
    this.necroGlow = null;
    if (e) this.showEnemy(e);
  }

  // For making the floor: a monster stands here, or stood here until it was gone for good.
  private taken(x: number, y: number) {
    return !!this.enemyAt(x, y) || this.held.has(`${x},${y}`);
  }

  // Once everything has its place, the cells of whoever has left are plain floor again.
  private clearSpots() {
    this.held.clear();
    const here = this.whosHere();
    if (!here.outcast) this.outcastX = this.outcastY = -1;
    if (!here.smith) this.smithX = this.smithY = -1;
    if (!here.twins) this.twinsX = this.twinsY = -1;
    if (!here.vault) this.vaultX = this.vaultY = -1;
    if (!here.chest) this.chestX = this.chestY = -1;
    if (!here.friend) this.friendX = this.friendY = -1;
  }

  private enemyAt(x: number, y: number) {
    return this.enemies.find((e) => !e.dead && e.x === x && e.y === y);
  }

  // A ghost inside the walls glimmers through the fog, so it can't reach you unseen. So do a rogue that has you in its sights, your double, and a wizard.
  private showEnemy(e: Enemy) {
    const near = this.enemyInSight(e);
    if (near && (e.kind === 'moth' || e.kind === 'gargoyle' || e.kind === 'hellhound') && !this.seenKinds.has(e.kind) && this.spellUi.size) {
      this.seenKinds.add(e.kind);
      meet(e.kind);
      if (e.kind === 'gargoyle') this.flashHint('A gargoyle! It moves when you look away', '#ff9a7a', 2600);
    }
    if (!near && this.inTorchlight(e)) {
      e.img.setVisible(true).setDepth(DEPTH_ENEMY).setAlpha(1);
      return;
    }
    const seen = this.trueSight > 0 || this.onString(e) || this.watching || e.shown > 0 || e.loot > 0 || !!e.duel;
    e.img.setVisible(near || seen);
    if (!near && seen) {
      e.img.setDepth(DEPTH_FX).setAlpha(e.shown > 0 ? 0.9 : 0.6); // through the fog: True Sight or a watcher's scroll (even a rogue in hiding), a necromancer at work, or a fight
      return;
    }
    e.img.setDepth(e.lamp && !this.sight.has(`${e.x},${e.y}`) ? DEPTH_FX : DEPTH_ENEMY).setAlpha(1);
    if (e.kind !== 'ghost' && e.kind !== 'rogue' && e.kind !== 'double' && e.kind !== 'mage') return;
    const clear = this.sight.has(`${e.x},${e.y}`);
    e.img.setDepth(clear ? DEPTH_ENEMY : DEPTH_FX).setAlpha(e.kind !== 'ghost' ? (clear ? 1 : 0.7) : clear ? 0.9 : 0.5);
  }

  private steps(e: Enemy) {
    return Math.abs(e.x - this.px) + Math.abs(e.y - this.py);
  }

  // Straight that way or any other, with the Puppeteer trio at work: you see it, and Swap and Tame reach it.
  private onString(e: Enemy) {
    return this.strings > 0 && (e.x === this.px || e.y === this.py || (e.stepping && (e.fx === this.px || e.fy === this.py)));
  }

  private enemyInSight(e: Enemy) {
    if (e.hidden) return false;
    if ((e.kind === 'rogue' && e.hunt) || e.kind === 'mage' || e.lamp) return true;
    if (e.kind === 'ghost' && this.steps(e) <= GHOST_GLIMPSE) return true;
    if (e.kind === 'double' && this.steps(e) <= DOUBLE_REACH) return true;
    return this.sight.has(`${e.x},${e.y}`) || (e.stepping && this.sight.has(`${e.fx},${e.fy}`));
  }

  // A violet torch shows it to you, or a lantern night. That's all it does: for spells, cards, sounds and runs it isn't in sight.
  private inTorchlight(e: Enemy) {
    return !e.hidden && (this.shownAt(`${e.x},${e.y}`) || (e.stepping && this.shownAt(`${e.fx},${e.fy}`)));
  }

  // By a torch, or by the Owl.
  private shownAt(key: string) {
    return this.torchlit.has(key) || this.owlLit.has(key);
  }

  // Looters (and wandering skeletons) get a little quicker each level.
  private looterStepMs() {
    return Math.max(450, 760 - this.level * 30);
  }

  private stepMs(e: Enemy) {
    // Not whatever runs from you, or it could never be caught, nor your double, which has to keep step with you.
    const hastens = !e.lamp && !e.loot && !['treasure', 'necromancer', 'ratKing', 'double'].includes(e.kind);
    // Your double wades as slowly as you do.
    const drag = !this.wades(e) ? 1 : e.kind === 'double' && e.hexed <= 0 ? SAND_STEP_MS / STEP_MS : SAND_DRAG;
    return (this.paceMs(e) * drag * (e.champ === 'fast' ? CHAMPION_PACE : 1)) / (hastens ? this.rules.haste : 1);
  }

  // Whether it's in sand or water, or stepping into it. What floats goes over it.
  private wades(e: Enemy) {
    return this.wet(`${e.x},${e.y}`) && e.kind !== 'ghost' && e.kind !== 'moth';
  }

  private paceMs(e: Enemy) {
    if (e.loot > 0 && e.hexed <= 0) return SACK_RUN_MS;
    if (e.kind === 'goblin' && e.hexed <= 0) return GOBLIN_STEP_MS;
    if (e.kind === 'skeleton' && e.hunt) return SKELETON_HUNT_MS;
    if (e.kind === 'spider' && e.hunt) return SPIDER_RUSH_MS;
    if (e.kind === 'ogre') return OGRE_STEP_MS;
    if (e.kind === 'double' && e.hexed <= 0) return this.ice.has(`${e.x},${e.y}`) ? (DOUBLE_STEP_MS * ICE_STEP_MS) / STEP_MS : DOUBLE_STEP_MS;
    if (e.kind === 'necromancer') return e.hunt ? NECRO_RUN_MS : NECRO_WALK_MS;
    if (e.kind === 'moth' && e.hexed <= 0) return e.flit > 0 ? MOTH_FLIT_MS : e.lamp ? MOTH_FLEE_MS : e.hunt && this.torchLeft > 0 ? MOTH_LIT_MS : MOTH_MS;
    if (e.kind === 'gargoyle' && e.hexed <= 0) return GARGOYLE_STEP_MS;
    if (e.kind === 'hellhound' && e.hexed <= 0 && (e.flit > 0 || e.scent >= 0 || e.lost > 0)) return e.flit > 0 ? HOUND_SPRING_MS : e.scent >= 0 ? HOUND_STEP_MS : e.yelped ? HOUND_FLEE_MS : this.looterStepMs();
    if (e.kind === 'ratKing' && e.hunt) return KING_STEP_MS;
    if (e.kind === 'treasure') return e.hunt ? TREASURE_RUN_MS : TREASURE_WALK_MS;
    if (e.kind === 'ghost') return e.hunt ? GHOST_HUNT_MS : GHOST_DRIFT_MS;
    if (e.kind === 'rat' && e.hexed <= 0) return this.looterStepMs() / 2;
    return this.looterStepMs();
  }

  // A monster's sound, only while you can see it: otherwise it would give away what's in the fog.
  private cue(e: Enemy, sound: Sound) {
    // One that only a watcher's scroll shows stays silent, or the whole floor would be heard at once.
    if (e.img.visible && (this.enemyInSight(e) || this.trueSight > 0 || this.onString(e) || e.shown > 0)) play(sound);
  }

  // Called every frame for each enemy that isn't mid-step.
  private think(e: Enemy, delta: number) {
    if (e.duel) return;
    if (e.rising > 0) {
      e.rising -= delta;
      return;
    }
    if (this.befriends && this.spotsWick(e)) {
      this.befriend(e);
      return;
    }
    if (this.moose && e.kind === 'rat' && this.cower(e)) return;
    if (e.kind === 'double' && e.hexed <= 0) {
      this.thinkDouble(e);
      return;
    }
    if (e.kind === 'mage' && e.hexed <= 0) {
      this.thinkMage(e, delta);
      return;
    }
    if (e.stunned > 0) {
      this.tickStun(e, delta);
      return;
    }
    if (e.kind === 'rogue') {
      this.thinkRogue(e, delta);
      return;
    }
    if (e.kind === 'moth' && !e.lamp && this.chill > 0) return; // likewise
    if (e.kind === 'gargoyle' && e.hexed <= 0) {
      this.thinkGargoyle(e, delta);
      return;
    }
    if (e.kind === 'hellhound' && e.hexed <= 0) {
      this.thinkHound(e, delta);
      return;
    }
    if (e.kind === 'ogre' && this.chill > 0) {
      // While a ghost has you frozen it holds back: a blow you can't dodge isn't fair.
      this.calm(e);
      return;
    }
    if (e.windup > 0) {
      this.tickWindup(e, delta);
      return;
    }
    if (this.is('brawl') && this.seeksFoe(e, delta)) return;
    const called = e.called > 0 && e.hexed <= 0;
    if (called) {
      e.called -= delta;
      e.hunt = e.called > 0 ? this.quarry() : null;
    }
    if (e.hexed > 0) {
      // Wanders like a looter: never looks for you.
    } else if (e.kind === 'goblin') {
      const seen = this.goblinSees(e);
      if (seen && seen !== e.dir) {
        // Spotted you (or spotted you again from a new direction): a "!" and a short windup, then charge.
        e.dir = seen;
        e.wait = GOBLIN_WINDUP;
        this.floatText(e.img.x, e.img.y, '!', '#ffe14d');
        this.cue(e, 'alert');
        this.face(e, seen);
      }
      if (!e.dir && !e.hunt) return;
    } else if (e.kind === 'skeleton' || e.kind === 'ogre') {
      // While it can see you it keeps updating where you are; once it reaches that spot without seeing you, it gives up.
      const seen = this.seesPlayer(e, this.notices(e, SKELETON_SIGHT));
      if (seen) {
        if (!e.hunt) {
          this.floatText(e.img.x, e.img.y, '!', '#ff4d4d');
          this.cue(e, 'alert');
        }
        e.hunt = this.quarry();
      } else if (e.hunt && e.x === e.hunt.x && e.y === e.hunt.y) {
        e.hunt = null;
      }
      const inReach = e.kind === 'ogre' && e.wait - delta <= 0 && this.seesPlayer(e, OGRE_REACH);
      if (inReach) {
        this.windUp(e, inReach);
        return;
      }
    } else if (e.kind === 'spider' && e.hunt) {
      // Only a web sets it off. Then it follows you while it can see you, and gives up where it lost you.
      if (this.seesPlayer(e, SPIDER_SIGHT)) e.hunt = this.quarry();
      else if (e.x === e.hunt.x && e.y === e.hunt.y) e.hunt = null;
    } else if (e.kind === 'necromancer') {
      if (this.seesPlayer(e, this.notices(e, NECRO_SIGHT))) {
        if (!e.hunt) {
          this.floatText(e.img.x, e.img.y, '!', '#d9a6ff');
          this.cue(e, 'alert');
          e.wait = 200; // caught off guard for a moment
        }
        e.hunt = this.quarry();
      } else if (e.hunt && !this.walkDistances(this.quarry().x, this.quarry().y, NECRO_SAFE - 1).has(`${e.x},${e.y}`)) e.hunt = null;
    } else if (e.kind === 'moth') {
      // With your light it keeps away from you. Without, it comes to it, unless another has it already.
      const { x, y } = e.lamp ? { x: this.px, y: this.py } : this.quarry();
      const near = (!this.lampThief || e.lamp) && (e.flit > 0 || this.walkDistances(x, y, e.lamp ? MOTH_SAFE - 1 : this.notices(e, MOTH_SENSE)).has(`${e.x},${e.y}`));
      if (near && !e.hunt && !e.lamp && e.img.visible) this.cue(e, 'alert');
      e.hunt = near ? { x, y } : null;
    } else if (e.kind === 'ghost') {
      // It leaves you be while you're frozen.
      const { x, y } = this.quarry();
      const near = this.chill <= 0 && Math.abs(e.x - x) + Math.abs(e.y - y) <= this.notices(e, GHOST_SIGHT);
      if (near && !e.hunt && e.img.visible) {
        this.floatText(e.img.x, e.img.y, '!', '#bfefff');
        this.cue(e, 'ghost');
      }
      e.hunt = near ? { x, y } : null;
    }
    if (e.loot > 0 && e.hexed <= 0) e.hunt = this.quarry();
    if (e.kind === 'ratKing' && e.hexed <= 0) e.hunt = this.time.now < e.runs ? this.quarry() : null;
    e.wait -= delta;
    if (e.wait > 0) return;
    if (e.kind === 'rat' && !called && e.hexed <= 0 && e.dir && Math.random() < RAT_TURN_CHANCE) {
      const back = OPPOSITE[e.dir];
      if (this.ways(e.x, e.y).has(back)) {
        e.dir = back;
        e.wait = RAT_TURN_MS;
        this.face(e, back);
        return;
      }
    }
    const d = e.kind === 'ghost' ? this.ghostStep(e) : e.hexed > 0 ? (this.flameStep(e) ?? this.looterStep(e)) : (e.kind === 'necromancer' || e.kind === 'treasure' || e.kind === 'ratKing' || e.lamp || e.loot > 0) && e.hunt ? this.fleeStep(e) : e.hunt && (e.kind === 'looter' || e.kind === 'rat' || (e.kind === 'goblin' && !this.goblinSees(e))) ? this.huntStep(e) : e.kind === 'goblin' ? this.goblinStep(e) : (e.kind === 'skeleton' || e.kind === 'ogre' || e.kind === 'spider' || e.kind === 'moth') && e.hunt ? this.huntStep(e) : this.looterStep(e);
    if (e.flit > 0) e.flit = d === 'wait' ? 0 : e.flit - 1;
    if (d === 'wait') e.wait = 150;
    else if (d) {
      if (e.kind === 'spider' && !e.hunt && e.hexed <= 0) this.spin(e);
      this.stepEnemy(e, d);
    }
    else e.dir = null; // a goblin's charge ends at a wall
  }

  // Whether this one has just noticed Wick. Not those that only follow webs, light or your moves, run from you, or never look.
  private spotsWick(e: Enemy) {
    if (this.decoy || e.hexed > 0 || e.stunned > 0 || e.rising > 0) return false;
    if (e.kind === 'ghost') return this.chill <= 0 && Math.abs(e.x - this.px) + Math.abs(e.y - this.py) <= this.notices(e, GHOST_SIGHT);
    const reach = { goblin: GOBLIN_SIGHT, skeleton: SKELETON_SIGHT, ogre: SKELETON_SIGHT, rogue: ROGUE_SIGHT, mage: MAGE_FAR + 1, hellhound: SKELETON_SIGHT }[e.kind as string];
    return !!reach && !!this.seesPlayer(e, this.notices(e, reach));
  }

  // The first to spot Wick on each floor takes him for one of its own, and wanders about as if hexed until he leaves.
  private befriend(e: Enemy) {
    this.befriends = false;
    if (e.hidden) {
      e.hidden = false;
      this.showEnemy(e);
    }
    e.friend = true;
    this.hexAll([e], Infinity, '♥', FRIENDLY_TEXT);
    play('giggle');
  }

  // A rat that sees Moose freezes until he's out of sight, trembling. True if it does.
  private cower(e: Enemy) {
    const sees = e.hexed <= 0 && e.rising <= 0 && !!this.seesPlayer(e, RAT_FEAR);
    if (!sees && !e.scared) return false;
    const { x } = this.cellCenter(e.x, e.y);
    if (!sees) {
      e.scared = false;
      e.img.setX(x);
      return false;
    }
    if (!e.scared) {
      e.scared = true;
      this.floatText(e.img.x, e.img.y, '!', '#ffcf9a');
    }
    e.img.setX(x + Math.sin(this.time.now / 18) * this.cell * 0.025);
    return true;
  }

  // ---- The treasure goblin ----

  private addTreasure() {
    if (!this.guests.treasure) return;
    const free = [...this.walkDistances(this.startX, this.startY, Infinity)]
      .map(([key, d]) => ({ xy: key.split(',').map(Number) as [number, number], d }))
      .filter(({ xy: [x, y] }) => !this.isDoor(x, y) && !this.solid(x, y) && !this.taken(x, y));
    const far = free.filter(({ d }) => d >= TREASURE_SAFE);
    const spot = far.length ? pickFrom(far, this.dice('treasure')) : free[free.length - 1];
    if (spot && this.treasure.here) this.addEnemy('treasure', ...spot.xy, 600);
    else if (spot) this.held.add(`${spot.xy}`);
  }

  // Watches whether you can see him: that sets him running, and losing him for long enough loses him for good.
  // The clock stands still while he's frozen or stunned, or while a ghost has you frozen.
  private tickTreasure(delta: number) {
    const e = this.enemies.find((o) => o.kind === 'treasure');
    if (!e || e.dead) return;
    const seen = this.enemyInSight(e);
    if (seen && this.treasureLost < 0) {
      // From here on he counts as used up in the save, so a reload can't give the chase another try.
      this.treasure.here = this.saved.treasure.here = false;
      this.save();
      if (!isNew('treasure')) this.flashHint('A treasure goblin! Catch him!', '#ffd166', 2400);
    }
    if (seen) this.treasureLost = 0;
    if (e.frozen > 0 || e.stunned > 0 || e.banished) return;
    if (seen && !e.hunt && e.hexed <= 0) {
      this.floatText(e.img.x, e.img.y, this.hero === 'nib' ? 'Cousin!' : '!', '#ffd166'); // which doesn't slow him down
      play('cackle');
      e.wait = TREASURE_START_MS;
      e.hunt = this.quarry();
    } else if (e.hunt && !seen && !this.walkDistances(this.quarry().x, this.quarry().y, TREASURE_CLEAR - 1).has(`${e.x},${e.y}`)) e.hunt = null;
    if (seen || this.treasureLost < 0 || this.trueSight > 0 || this.onString(e) || this.chill > 0) return;
    this.treasureLost += delta;
    if (this.treasureLost < TREASURE_LOST_MS) return;
    this.takeAway(e);
    play('shimmer');
    this.flashHint('The treasure goblin got away', '#cbbbe8', 2000);
    e.img.destroy();
  }

  // Off the floor, without dying: he pays no gold or XP, and nothing raises him.
  private takeAway(e: Enemy) {
    e.dead = true;
    this.enemies = this.enemies.filter((o) => o !== e);
    this.calm(e);
    e.ice?.destroy();
    e.ice = null;
    this.tweens.killTweensOf(e.img);
  }

  // What would kill a monster only stuns him, which is as good as catching him if you're near.
  private daze(e: Enemy) {
    this.unbanish(e);
    this.stun(e);
    if (e.img.visible) this.floatText(e.img.x, e.img.y, 'Stunned!', '#ffe14d');
  }

  // It took a Banish bolt and is still here, so it can move again.
  private unbanish(e: Enemy) {
    if (!e.banished) return;
    e.banished = false;
    if (e.frozen <= 0) for (const t of this.tweens.getTweensOf(e.img)) t.resume();
  }

  // Got him. The prize works at once, and goes into the save too, so a reload can't take it back.
  private catchTreasure(e: Enemy) {
    this.takeAway(e);
    this.treasure.here = this.saved.treasure.here = false;
    const { img } = e;
    img.setVisible(true).setDepth(DEPTH_FX);
    this.tweens.add({ targets: img, alpha: 0, scaleX: 0, y: img.y - this.cell * 0.5, duration: 260, onComplete: () => img.destroy() });
    this.burst(img.x, img.y, TREASURE_COLORS, 18);
    play('loot');
    hitStop(this, 60);
    this.payLoot(img, 'Caught him!');
    if (this.level >= GOBLIN_FLOOR) this.deed('goblins', { x: img.x, y: img.y });
    this.portalDue = hoardOpens(this.level);
  }

  // A room full of gold, in its own scene, with this one paused underneath. The gold is saved as you take it,
  // so a reload keeps it but ends the visit: he's already caught.
  private enterHoard() {
    this.portalDue = false;
    const visit: HoardVisit = {
      floor: this.level,
      x: this.player.x,
      y: this.player.y,
      onGold: (n) => {
        this.gold += n;
        this.log.gold += n;
        this.saved.gold += n;
        this.updateGold();
        this.save();
      },
      onDone: (now) => {
        this.invulnUntil = now + this.safeMs(); // this scene's own clock is still behind
        irisIn(this, this.player.x, this.player.y, 420, DEPTH_IRIS);
      },
    };
    this.scene.launch('HoardScene', visit);
    this.scene.pause();
  }

  // A treasure goblin's prize, or a champion's. It works at once and is saved at once. `at`: where it comes from.
  private payLoot(at: { x: number; y: number }, lead: string) {
    const { msg, color } = this.grantLoot(at);
    this.flashHint(`${lead} ${msg}`, color, 2600);
  }

  // `up`: cells to raise its text by, when there's more than one.
  private grantLoot(at: { x: number; y: number }, up = 0) {
    let said = { msg: '', color: '' };
    const loot = rollLoot({ ...this.carry(), maxHearts: this.maxHearts }, Math.floor((this.level - 1) / ZONE_FLOORS));
    const got = (msg: string, color: string) => {
      this.floatText(this.player.x, this.player.y - up * this.cell, msg, color);
      said = { msg, color };
    };
    if (loot.kind === 'heart') {
      got(this.refill(true), '#ff8a9a');
    } else if (loot.kind === 'shield') {
      this.shield = this.saved.shield = true;
      this.shieldBubble.setVisible(true).setScale(0.2);
      this.tweens.add({ targets: this.shieldBubble, scale: 1, duration: 260, ease: 'Back.easeOut' });
      got('A shield!', '#ffd166');
    } else if (loot.kind === 'gold') {
      this.gold += loot.amount;
      this.log.gold += loot.amount;
      this.saved.gold += loot.amount;
      this.updateGold();
      for (let i = 0; i < loot.amount; i++) {
        const coin = this.add.image(at.x, at.y, 'coin').setScale(2.2).setDepth(DEPTH_FLY);
        flyTo(this, coin, this.goldIcon.x, this.goldIcon.y, 120 + i * 60, () => pop(this, this.goldIcon, 1.4));
      }
      got(`+${loot.amount} gold`, '#ffd166');
    } else {
      const sp = this.lookOf(loot.spell);
      if (loot.kind === 'charges') {
        const n = this.cap(loot.spell) - this.charges[loot.spell];
        this.charges[loot.spell] += n;
        this.saved.charges[loot.spell] = Math.min(this.cap(loot.spell), this.saved.charges[loot.spell] + n);
        got(`${sp.name} is full: +${n}`, sp.text);
      } else {
        for (const list of [this.spells, this.saved.spells]) list.find((k) => k.key === loot.spell)!.rank++;
        got(`${sp.name} is now rank ${knownOf(this.spells, loot.spell)!.rank}!`, sp.text);
      }
      this.refreshSpellBar();
      this.chargeSparks(at.x, at.y, loot.spell);
    }
    this.save();
    return said;
  }

  // ---- The rat king ----

  private tickKing(e: Enemy, time: number) {
    this.dressChampion(e, time);
    if (this.kingMet || !this.enemyInSight(e) || !this.spellUi.size) return;
    this.kingMet = true;
    this.cue(e, 'squeal');
    if (!isNew('ratKing')) this.flashHint(`The rat king! Hit him ${KING_LIVES} times`, strangeInfo('rats').text, 2600);
  }

  // Something hit him, but not for the last time: he shakes off ice, calls more rats and runs. For a moment after that nothing counts.
  private hitKing(e: Enemy) {
    this.unbanish(e);
    if (this.time.now < e.spared) {
      play('bump');
      return;
    }
    e.lives--;
    e.spared = this.time.now + KING_SPARED_MS;
    e.runs = this.time.now + KING_RUNS_MS;
    e.wait = 0;
    this.calm(e);
    if (e.frozen > 0) this.tickIce(e, e.frozen);
    this.callRats(e);
    play('squeal');
    this.burst(e.img.x, e.img.y, KING_COLORS, 14);
    this.tweens.add({ targets: e.img, alpha: 0.35, duration: 100, yoyo: true, repeat: 5 });
    this.floatText(e.img.x, e.img.y, `${e.lives} more hit${e.lives === 1 ? '' : 's'}!`, '#ffd166');
    shake(this, 100, 0.006);
    hitStop(this, 45);
  }

  // Out of the walls near him, never beside you. They stand still for a moment first.
  private callRats(e: Enemy) {
    const you = this.walkDistances(this.px, this.py, 1);
    const spots = [...this.walkDistances(e.x, e.y, SPLIT_REACH).keys()].filter((key) => {
      const [x, y] = key.split(',').map(Number);
      return !you.has(key) && !this.isDoor(x, y) && !this.solid(x, y) && !this.deadly(x, y) && !this.vents.has(key) && !this.enemyAt(x, y);
    });
    for (const key of (Phaser.Utils.Array.Shuffle(spots) as string[]).slice(0, KING_RATS)) {
      const [x, y] = key.split(',').map(Number);
      const rat = this.addEnemy('rat', x, y, 0);
      rat.rising = RISING_MS;
      const c = this.cellCenter(x, y);
      if (rat.img.visible) this.burst(c.x, c.y, [0x9a7b62, 0x6b5242], 6);
    }
  }

  // His hoard goes back to you, with two prizes on top. All of it is saved at once, and so is his death, so a reload can't pay it twice.
  private fellKing(e: Enemy) {
    this.strange.done = this.saved.strange.done = true;
    const back = this.hoard;
    this.gold += back;
    this.saved.gold += this.hoardSaved;
    this.hoard = this.hoardSaved = 0;
    this.updateGold();
    play('loot');
    hitStop(this, 60);
    this.burst(e.img.x, e.img.y, TREASURE_COLORS, 22);
    const first = this.grantLoot(e.img, 0.5);
    const second = this.grantLoot(e.img, -0.2);
    this.flashHint(`${first.msg} · ${second.msg}${back ? ` · ${back} stolen gold` : ''}`, '#ffd166', 4000);
  }

  // ---- Champions ----

  private tickChampion(time: number) {
    for (const e of this.enemies) {
      if (e.kind === 'ratKing') this.tickKing(e, time);
      if (!e.champ) continue;
      this.dressChampion(e, time);
      if (this.championMet || !this.enemyInSight(e) || !this.spellUi.size) continue;
      this.championMet = true;
      const { hint, text } = trickInfo(e.champ);
      this.flashHint(hint, text, 2600);
    }
  }

  // Keeps the glow and the shield on it, for as long as you can see it.
  private dressChampion({ img, aura, ring }: Enemy, time: number) {
    const { x, y, visible, depth, alpha } = img;
    aura?.setVisible(visible).setPosition(x, y).setDepth(depth - 0.05).setAlpha((0.8 + Math.sin(time / 170) * 0.2) * alpha);
    ring?.setVisible(visible).setPosition(x, y).setDepth(depth + 0.05).setAlpha(alpha).setScale(1 + Math.sin(time / 240) * 0.04);
  }

  // The shield takes the hit. It reels for a moment, which nothing but the next hit can use: fire waits until it's over.
  private breakGuard(e: Enemy) {
    e.guard = false;
    e.ring?.destroy();
    e.ring = null;
    this.unbanish(e);
    this.stun(e, GUARD_STUN_MS);
    if (!e.img.visible) return;
    const { color, text } = trickInfo('shield');
    play('glass');
    this.burst(e.img.x, e.img.y, [color, 0xc4e2ff, 0xffffff], 14);
    this.floatText(e.img.x, e.img.y, 'Shield broken!', text);
    hitStop(this, 45);
  }

  // You touched a shielded champion, or it walked into you. That hurts when it usually would, but only the shield breaks.
  private hitGuard(e: Enemy, playerMoving: boolean) {
    const costs = e.frozen <= 0 && (!playerMoving || (e.hexed <= 0 && this.bites(e)));
    this.breakGuard(e);
    if (costs) this.hurt(e.kind, 1, e);
    if (e.dead || this.done || e.stepping || e.x !== this.px || e.y !== this.py) return;
    if (!this.shove(e)) this.killEnemy(e);
  }

  // Back the way it came, so you never share a cell. Says whether it had room to.
  private shove(e: Enemy) {
    if (e.frozen <= 0) this.backOff(e);
    return e.x !== this.px || e.y !== this.py;
  }

  // Two smaller ones land nearby, never beside you, and stand still for a moment first. They pay nothing until both are dead.
  private splitUp(e: Enemy) {
    const you = this.walkDistances(this.px, this.py, 1);
    const spots = [...this.walkDistances(e.x, e.y, SPLIT_REACH)].flatMap(([key, d]) => {
      const [x, y] = key.split(',').map(Number);
      const fits = d > 0 && !you.has(key) && !this.isDoor(x, y) && !this.solid(x, y) && !this.deadly(x, y) && !this.vents.has(key) && !this.enemyAt(x, y);
      return fits ? [[x, y]] : [];
    });
    for (const [x, y] of spots.slice(0, 2)) {
      const half = this.addEnemy(e.kind, x, y, 0, 'split', true);
      half.gold = 0;
      half.rising = RISING_MS;
      const c = this.cellCenter(x, y);
      half.img.setPosition(e.img.x, e.img.y);
      this.tweens.add({ targets: half.img, x: c.x, y: c.y, duration: 280, ease: 'Cubic.easeOut' });
    }
    if (spots.length && e.img.visible) this.floatText(e.img.x, e.img.y - this.cell * 0.4, 'It split in two!', trickInfo('split').text);
  }

  // A champion fell. One that splits pays once its last half is dead, or at once if it was banished whole.
  private fellChampion(e: Enemy) {
    if (e.champ === 'split' && !e.half && !e.banished) this.splitUp(e);
    if (this.enemies.some((o) => o.champ && !o.dead)) return;
    this.champion.trick = this.saved.champion.trick = null;
    play('loot');
    this.burst(e.img.x, e.img.y, TREASURE_COLORS, 18);
    this.payLoot(e.img, 'Champion beaten!');
  }

  // Counts down to the wizard's next visit, then picks a cell in line with you. It waits for you to stand still, and for a ghost's ice to melt.
  private tickMage(delta: number) {
    this.mageWait -= delta;
    if (this.mageWait > 0 || this.moving || this.veiled || this.chill > 0) return;
    this.mageWait = MAGE_RETRY_MS;
    const spots = (Object.keys(DELTA) as Dir[]).flatMap((d) =>
      this.lineFrom(this.quarry().x, this.quarry().y, d)
        .slice(MAGE_NEAR, MAGE_FAR + 1)
        .map((c) => ({ ...c, d: OPPOSITE[d] }))
        .filter((c) => this.mageFits(c.x, c.y)),
    );
    if (!spots.length) return;
    const { x, y, d } = Phaser.Utils.Array.GetRandom(spots) as (typeof spots)[number];
    this.mageWait = Infinity;
    const c = this.cellCenter(x, y);
    play('shimmer');
    this.spotted = true;
    const ring = this.add.circle(c.x, c.y, this.cell * 0.7, 0xff7b29, 0.25).setStrokeStyle(4, 0xffcf4a).setDepth(DEPTH_FX);
    this.tweens.add({ targets: ring, scale: 0.35, alpha: { from: 0.2, to: 1 }, duration: MAGE_SHIMMER_MS, onComplete: () => ring.destroy() });
    this.time.delayedCall(MAGE_SHIMMER_MS, () => {
      if (this.done) return;
      // Something got there first: it tries again elsewhere.
      if (!this.mageFits(x, y) || (x === this.px && y === this.py)) {
        this.mageWait = MAGE_RETRY_MS;
        return;
      }
      const e = this.addEnemy('mage', x, y, 0);
      e.gold = this.mageGold;
      e.dir = d;
      e.img.setTexture('mageCast');
      this.face(e, d);
      this.burst(c.x, c.y, [0xff7b29, 0xffcf4a, 0x8f2334], 10);
    });
  }

  private mageFits(x: number, y: number) {
    return !this.solid(x, y) && !this.deadly(x, y) && !this.vents.has(`${x},${y}`) && !this.isDoor(x, y) && !this.enemyAt(x, y);
  }

  // It aims, throws, lingers, and is gone. Ice holds it here, and a hex makes it forget its spell and wander.
  private thinkMage(e: Enemy, delta: number) {
    if (this.chill > 0) return; // like the others, it holds back while you're frozen
    if (e.windup > 0) {
      const seen = this.seesPlayer(e, MAGE_FAR + 1);
      if (seen) {
        e.dir = seen;
        this.face(e, seen);
      }
      e.windup -= delta;
      if (e.windup > 0) return;
      e.windup = 0;
      e.wait = MAGE_LINGER_MS;
      e.img.setTexture('mage');
      if (e.dir) this.launch('fireball', e.x, e.y, e.dir, FIREBALL_MS, -0.6, e);
      return;
    }
    e.wait -= delta;
    if (e.wait > 0) return;
    // Gone without dying, so it pays nothing yet and will be back.
    e.dead = true;
    this.enemies = this.enemies.filter((o) => o !== e);
    this.mageGold = e.gold;
    this.mageWait = Phaser.Math.Between(...(MAGE_AWAY_MS as [number, number]));
    play('shimmer');
    this.burst(e.img.x, e.img.y, [0x8f2334, 0xff7b29], 8);
    this.tweens.killTweensOf(e.img);
    this.tweens.add({ targets: e.img, alpha: 0, scaleX: 0, duration: 220, onComplete: () => e.img.destroy() });
  }

  // You started a glide: a double near enough starts its own. A new swipe turns it at the next cell.
  private mirror(d: Dir) {
    for (const e of this.enemies) {
      if (e.kind !== 'double' || e.frozen > 0 || e.hexed > 0 || e.rising > 0 || e.banished || this.steps(e) > DOUBLE_REACH) continue;
      e.glide = MIRRORED[d];
      e.glided = 0;
      if (this.doubleMet || isNew('double')) continue;
      this.doubleMet = true;
      this.flashHint('Your double! It mirrors every glide', '#c9d2ff');
    }
  }

  // It glides by your rules: on until a wall, a side opening, or something in the way.
  // You've reached this cell. Hellhounds follow the list of them; anything but a step to the next cell starts it afresh, and they lose you.
  private tread(x: number, y: number) {
    this.scout(x, y);
    this.extendPath(x, y);
    const [lx, ly] = this.trail[this.trail.length - 1];
    if (lx === x && ly === y) return;
    if ([...this.open[ly][lx]].some((d) => lx + DELTA[d][0] === x && ly + DELTA[d][1] === y)) {
      this.trail.push([x, y]);
      return;
    }
    this.trail = [[x, y]];
    for (const e of this.enemies) {
      if (e.kind !== 'hellhound') continue;
      if (e.scent >= 0) this.flashHint('The hellhound loses your scent!', '#ffb36b');
      this.dropScent(e, HOUND_LOST_MS);
    }
  }

  private dropScent(e: Enemy, ms: number) {
    if (e.windup > 0) e.img.clearTint();
    e.windup = 0;
    e.hunt = null;
    e.scent = -1;
    e.lost = Math.max(e.lost, ms);
  }

  // Wanders until it's near somewhere you've walked, goes there, then follows your steps one by one. Beside you it crouches, and springs.
  // It holds back while a ghost has you frozen, and waits at your decoy while that stands.
  private thinkHound(e: Enemy, delta: number) {
    if (this.chill > 0) return;
    e.lost -= delta;
    if (e.windup > 0) {
      e.windup -= delta;
      if (e.windup > 0) return;
      e.img.clearTint();
      const d = this.wayTo(e, this.px, this.py);
      if (!d || this.moving) return; // you've gone: back onto your trail
      e.flit = 1; // how fast stepMs() makes it
      this.stepEnemy(e, d);
      e.flit = 0;
      e.scent = this.trail.length - 1; // where you stand
      return;
    }
    e.wait -= delta;
    if (e.wait > 0) return;
    if (e.scent < 0) {
      if (e.lost <= 0) this.sniff(e);
      if (e.scent < 0) {
        // It came out beside you rather than behind you.
        const beside = e.hunt && e.hunt.x === this.px && e.hunt.y === this.py && this.wayTo(e, this.px, this.py);
        if (beside) {
          if (!this.moving && !this.decoy) this.crouch(e, beside);
          return;
        }
        const d = e.lost > 0 && e.yelped ? this.fleeStep(e) : e.hunt ? this.huntStep(e) : this.looterStep(e);
        if (d === 'wait') e.wait = 150;
        else this.stepEnemy(e, d);
        return;
      }
    }
    if (this.decoy && e.x === this.decoy.x && e.y === this.decoy.y) {
      e.wait = 150;
      return;
    }
    if (e.scent >= this.trail.length - 1) return; // right behind you as you set off
    const [x, y] = this.trail[e.scent];
    const [nx, ny] = this.trail[e.scent + 1];
    const d = x === e.x && y === e.y ? this.wayTo(e, nx, ny) : undefined;
    if (d) {
      if (nx === this.px && ny === this.py) {
        if (this.moving || this.decoy) return; // you'll be gone before it lands, or it takes you for the copy
        this.crouch(e, d);
        return;
      }
      if (this.enemyAt(nx, ny)) {
        e.wait = 150;
        return;
      }
      e.scent++;
      this.stepEnemy(e, d);
      this.leavePaw(nx, ny, d);
      return;
    }
    // Your steps lead where it can't go (a wall has moved, or brambles grew), or a hex led it astray.
    this.dropScent(e, HOUND_LOST_MS);
  }

  // The way from it to the cell beside it, if it can walk there.
  private wayTo(e: Enemy, x: number, y: number) {
    return this.solid(x, y) ? undefined : [...this.open[e.y][e.x]].find((d) => e.x + DELTA[d][0] === x && e.y + DELTA[d][1] === y);
  }

  // Looks for the nearest place you've walked. There, it has your scent, from the last time you came by.
  private sniff(e: Enemy) {
    const near = this.walkDistances(e.x, e.y, this.notices(e, HOUND_NOSE), true);
    let at = -1;
    let best = Infinity;
    // Your steps since you left a decoy don't count while it stands.
    const end = this.decoy ? this.trail.map(([x, y]) => x === this.decoy!.x && y === this.decoy!.y).lastIndexOf(true) : this.trail.length - 1;
    this.trail.slice(0, end + 1).forEach(([x, y], i) => {
      const d = near.get(`${x},${y}`) ?? Infinity;
      if (d <= best && d < Infinity) [at, best] = [i, d];
    });
    // Just setting foot on a floor leaves no trail worth following.
    if (at < 0 || this.trail.length < 3) {
      e.hunt = this.decoy && near.has(`${this.decoy.x},${this.decoy.y}`) ? this.quarry() : null;
      return;
    }
    if (best > 0) {
      e.hunt = { x: this.trail[at][0], y: this.trail[at][1] };
      return;
    }
    e.hunt = null;
    e.scent = at;
    this.howl(e);
  }

  private howl(e: Enemy) {
    play('howl');
    this.floatText(e.img.x, e.img.y, '!', '#ff8a2a');
    this.flashHint(e.yelped ? 'A hellhound has your scent again!' : 'A hellhound has your scent! Turn and glide into it', '#ff9a5c', 2800);
  }

  private crouch(e: Enemy, d: Dir) {
    e.windup = HOUND_CROUCH_MS;
    e.img.setTint(0xff9a7a);
    this.face(e, d);
    this.floatText(e.img.x, e.img.y, '!', '#ff4d4d');
    play('growl');
  }

  // A glowing print where it's about to be, even through the fog.
  private leavePaw(x: number, y: number, d: Dir) {
    const c = this.cellCenter(x, y);
    const paw = this.add.image(c.x, c.y, 'paw').setScale(this.spriteScale() * 0.8).setAngle(DIR_ANGLE[d] + 90).setDepth(this.sight.has(`${x},${y}`) ? DEPTH_GROUND : DEPTH_FX);
    this.tweens.add({ targets: paw, alpha: { from: 1, to: 0 }, duration: PAW_MS, ease: 'Quad.easeIn', onComplete: () => paw.destroy() });
  }

  // You ran into one. The first time it yelps, turns tail and loses your scent.
  private yelp(e: Enemy) {
    e.yelped = true;
    this.dropScent(e, 0);
    e.lost = HOUND_YELP_MS;
    e.wait = 0;
    play('yelp');
    shake(this, 110, 0.005);
    hitStop(this, 45);
    this.burst(e.img.x, e.img.y, [0xff8a2a, 0xffe27a, 0x6b3a44], 8);
    this.flashHint('It yelps and runs! Catch it again to kill it', '#ffb36b', 2200);
    if (!e.stepping || e.x !== this.px || e.y !== this.py) return;
    // It was on its way to the cell you've been thrown back to: it goes back too.
    e.walk?.stop();
    [e.x, e.y] = [e.fx, e.fy];
    const c = this.cellCenter(e.x, e.y);
    e.walk = this.tweens.add({ targets: e.img, x: c.x, y: c.y, duration: BOUNCE_MS, onComplete: () => (e.stepping = false) });
  }

  private thinkDouble(e: Enemy) {
    if (!e.glide) return;
    const d = e.glide;
    const x = e.x + DELTA[d][0];
    const y = e.y + DELTA[d][1];
    const sideExit = !this.ice.has(`${e.x},${e.y}`) && [...this.ways(e.x, e.y)].some((o) => o !== d && o !== OPPOSITE[d]);
    if ((e.glided > 0 && (sideExit || this.facesDoor(e.x, e.y, d) || this.awaited(e.x, e.y))) || !this.ways(e.x, e.y).has(d) || this.solid(x, y) || this.enemyAt(x, y)) {
      e.glide = null;
      return;
    }
    e.glided++;
    this.stepEnemy(e, d);
  }

  // You're facing it: your last swipe points its way, and nothing stands between you.
  private watched(e: Enemy) {
    return !!this.facing && this.lineFrom(this.px, this.py, this.facing).some((c, i) => i > 0 && c.x === e.x && c.y === e.y);
  }

  // Stone while you face it. Otherwise it creeps up on you a cell at a time, rears once it's beside you, then strikes.
  // Out of reach it goes back to its dead end, so it never holds a corridor for good.
  private thinkGargoyle(e: Enemy, delta: number) {
    if (this.watched(e)) {
      if (e.windup > 0) this.calm(e);
      e.wait = GARGOYLE_WAIT_MS;
      if (!this.enemyInSight(e)) return; // far down a dark corridor
      if (!e.stared && e.hunt) this.cue(e, 'bump');
      e.stared += delta;
      if (e.stared < GARGOYLE_STARE_MS) return;
      e.gold = 0; // patience pays nothing
      this.killEnemy(e);
      return;
    }
    e.stared = 0;
    if (this.chill > 0) {
      this.calm(e); // like the ogre
      return;
    }
    if (e.windup > 0) {
      const [at] = e.slam;
      if (at.x !== this.px || at.y !== this.py) {
        this.calm(e);
        e.wait = GARGOYLE_WAIT_MS;
        return;
      }
      e.windup -= delta;
      for (const m of e.marks) m.setAlpha(0.25 + 0.45 * (1 - Math.max(0, e.windup) / GARGOYLE_REAR_MS));
      if (e.windup > 0) return;
      this.calm(e);
      this.stepEnemy(e, e.dir!);
      return;
    }
    const you = this.quarry();
    const near = this.walkDistances(you.x, you.y, this.notices(e, GARGOYLE_SENSE)).has(`${e.x},${e.y}`);
    e.hunt = near ? you : e.x === e.home.x && e.y === e.home.y ? null : { ...e.home };
    e.wait -= delta;
    if (!e.hunt || e.wait > 0) return;
    const d = this.huntStep(e);
    if (d === 'wait') {
      e.wait = 150;
      return;
    }
    const x = e.x + DELTA[d][0];
    const y = e.y + DELTA[d][1];
    if (x === this.px && y === this.py) {
      e.dir = d;
      e.windup = GARGOYLE_REAR_MS;
      e.slam = [{ x, y }];
      const c = this.cellCenter(x, y);
      e.marks.push(this.add.rectangle(c.x, c.y, this.cell * 0.9, this.cell * 0.9, 0xff3b3b).setAlpha(0.25).setDepth(DEPTH_GROUND + 0.1));
      this.face(e, d);
      this.floatText(e.img.x, e.img.y, '!', '#ff4d4d');
      this.cue(e, 'alert');
      return;
    }
    e.wait = near ? GARGOYLE_WAIT_MS : GARGOYLE_WAIT_MS / 3;
    this.stepEnemy(e, d);
    this.cue(e, 'scrape');
  }

  // A rogue never moves. Spotting you reveals it ("!"), then it raises an arm, throws, and leaves a gap before the next one.
  private thinkRogue(e: Enemy, delta: number) {
    if (e.hexed > 0) return;
    if (this.chill > 0) {
      // Like the ogre, it holds back while a ghost has you frozen.
      this.calm(e);
      e.wait = ROGUE_ALERT_MS;
      return;
    }
    e.wait -= delta;
    if (e.windup > 0) {
      e.windup -= delta;
      if (e.windup > 0) return;
      this.calm(e);
      this.throwDagger(e);
      e.wait = ROGUE_GAP_MS;
      return;
    }
    const seen = this.seesPlayer(e, this.notices(e, ROGUE_SIGHT));
    if (!seen) {
      if (e.hunt) {
        e.hunt = null;
        this.showEnemy(e);
      }
      return;
    }
    this.face(e, seen);
    e.dir = seen;
    if (!e.hunt) {
      e.hunt = this.quarry();
      e.wait = Math.max(e.wait, ROGUE_ALERT_MS);
      if (e.hidden) this.burst(e.img.x, e.img.y, [0x45a08f, 0x2b6a5f, 0x8fa8a4], 10);
      e.hidden = false;
      this.showEnemy(e);
      this.floatText(e.img.x, e.img.y, '!', '#ff4d4d');
      this.cue(e, 'alert');
    }
    if (e.wait > 0) return;
    e.windup = ROGUE_WINDUP_MS;
    e.img.setTexture('rogueThrow');
    this.cue(e, 'aim');
    // Red means danger, as with the ogre's slam.
    e.marks.push(this.add.rectangle(e.img.x, e.img.y, this.cell * 0.9, this.cell * 0.9, 0xff3b3b).setAlpha(0.6).setDepth(e.img.depth - 0.1));
  }

  // Flies down the corridor to the first wall (or the trader), whoever is in the way.
  private throwDagger(e: Enemy) {
    this.launch('dagger', e.x, e.y, e.dir!, DAGGER_MS, 0, e);
  }

  // `back`: how far behind the cell's centre it starts, in cells.
  private launch(key: 'dagger' | 'arrow' | 'fireball', x: number, y: number, d: Dir, ms: number, back: number, by?: Enemy, slit?: Slit) {
    const cells = this.lineFrom(x, y, d).length - 1;
    const c = this.cellCenter(x, y);
    const img = this.add.image(c.x - DELTA[d][0] * back * this.cell, c.y - DELTA[d][1] * back * this.cell, key).setScale(this.spriteScale() * 0.8).setDepth(DEPTH_FX);
    img.setAngle(DIR_ANGLE[d]);
    play(key); // it's drawn over the fog, so you can always see it
    this.daggers.push({ img, dir: d, left: (cells + 0.4 + back) * this.cell, ms, arrow: key !== 'dagger', by, slit });
  }

  // Moved here rather than by tweens, so contact is checked against where you really are, even mid-glide.
  private tickDaggers(delta: number) {
    for (const k of [...this.daggers]) {
      const go = Math.min(k.left, (this.cell * delta) / k.ms);
      k.left -= go;
      k.img.x += DELTA[k.dir][0] * go;
      k.img.y += DELTA[k.dir][1] * go;
      const near = (o: Phaser.GameObjects.Image) => Phaser.Math.Distance.Between(k.img.x, k.img.y, o.x, o.y) < this.cell * 0.5;
      // Fojo leans out of an arrow's way, and it flies on to whoever is behind him.
      const past = !!k.slit && this.trapproof;
      if (past && !k.missed && near(this.player)) {
        k.missed = true;
        this.foil('arrow', 'Missed!');
      }
      const hit = !past && near(this.player);
      // An arrow or a fireball also takes out the first monster in its way; ghosts let it through, and it can't give away an unseen rogue.
      const struck = !hit && k.arrow ? this.enemies.find((e) => !e.dead && !e.banished && !e.hidden && e.kind !== 'ghost' && e.kind !== 'mage' && near(e.img)) : undefined;
      if (!hit && !struck && k.left > 0) continue;
      this.daggers = this.daggers.filter((o) => o !== k);
      this.burst(k.img.x, k.img.y, k.img.texture.key === 'fireball' ? [0xff7b29, 0xffcf4a, 0xd9381e] : [0xcfd6dd, 0x8d96a6], 5);
      k.img.destroy();
      if (struck && struck.kind === 'gargoyle' && this.repels(struck)) play('clang'); // off the stone
      else if (struck) this.killEnemy(struck);
      if (!hit || this.chill > 0) continue; // a ghost's ice stops it
      const { slit } = k;
      if (slit && this.time.now >= this.invulnUntil && this.stepSure(() => this.dropSlit(slit))) continue;
      this.hurt(k.by?.kind ?? 'arrow', 1, k.by);
    }
  }

  // The ogre raises its club: the cells it will hit glow red, brighter as the blow gets closer.
  private windUp(e: Enemy, d: Dir) {
    this.face(e, d);
    e.dir = d;
    e.windup = OGRE_WINDUP_MS;
    e.slam = [];
    let { x, y } = e;
    while (e.slam.length < OGRE_REACH && this.ways(x, y).has(d) && !this.isNpc(x + DELTA[d][0], y + DELTA[d][1])) {
      x += DELTA[d][0];
      y += DELTA[d][1];
      e.slam.push({ x, y });
      const c = this.cellCenter(x, y);
      e.marks.push(this.add.rectangle(c.x, c.y, this.cell * 0.9, this.cell * 0.9, 0xff3b3b).setAlpha(0.2).setDepth(DEPTH_GROUND + 0.1));
    }
    this.floatText(e.img.x, e.img.y, '!', '#ff4d4d');
    this.cue(e, 'windup');
  }

  private tickWindup(e: Enemy, delta: number) {
    e.windup -= delta;
    const done = 1 - Math.max(0, e.windup) / OGRE_WINDUP_MS;
    e.img.setAngle((e.img.flipX ? 1 : -1) * 18 * done); // leans back
    for (const m of e.marks) m.setAlpha(0.2 + 0.5 * done);
    if (e.windup > 0) return;
    const hit = e.slam.some((c) => c.x === this.px && c.y === this.py);
    for (const c of e.slam) {
      const p = this.cellCenter(c.x, c.y);
      if (this.sight.has(`${c.x},${c.y}`)) this.burst(p.x, p.y, [0xff3b3b, 0x8a8296, 0xd9c7a0], 8);
    }
    this.calm(e);
    this.cue(e, 'slam');
    if (this.enemyInSight(e)) shake(this, 140, 0.007);
    if (hit) {
      e.wait = OGRE_REST_MS;
      this.hurt(e.kind, this.rules.ogre, e);
      return;
    }
    this.stun(e);
  }

  private stun(e: Enemy, ms = OGRE_STUN_MS) {
    this.calm(e);
    e.stunned = ms;
    const c = this.cellCenter(e.x, e.y);
    e.marks.push(this.add.text(c.x, c.y - this.cell * 0.6, '★ ★ ★', { fontFamily: READ_FONT, fontSize: `${Math.round(this.cell * 0.3)}px`, color: '#ffe14d', stroke: '#14101f', strokeThickness: 4 }).setOrigin(0.5).setDepth(DEPTH_FX).setVisible(e.img.visible));
  }

  private tickStun(e: Enemy, delta: number) {
    e.stunned -= delta;
    e.img.setAngle(Math.sin(e.stunned / 90) * 8); // sways
    for (const m of e.marks) m.setVisible(e.img.visible).setPosition(e.img.x, e.img.y - this.cell * 0.6);
    if (e.stunned > 0) return;
    this.calm(e);
    if (e.kind === 'goblin') e.dir = null; // it has to spot you again
  }

  // Ends an ogre's or a gargoyle's windup, or a stun, or lowers a rogue's arm.
  private calm(e: Enemy) {
    e.windup = 0;
    e.stunned = 0;
    e.slam = [];
    for (const m of e.marks) m.destroy();
    e.marks = [];
    if (e.kind === 'ogre') e.img.setAngle(0);
    if (e.kind === 'rogue') e.img.setTexture('rogue');
  }

  // How near you have to be before it notices you, with the relics, the curse and the sand that change that. They all add up, but it always
  // notices you right beside it. Once it's after you, it sees as far as ever. Where you are is quarry(), so your decoy's steps are muffled too.
  private notices(e: Enemy, range: number) {
    if (this.veiled && !this.decoy) return -1;
    const after = e.hunt || (e.kind === 'goblin' && e.dir);
    const far = range + (e.kind === 'ghost' && this.relics.includes('moth') ? MOTH_REACH : 0);
    if (after) return far;
    const { x, y } = this.quarry();
    return Math.max(1, far - (this.relics.includes('shoes') ? QUIET : 0) + (this.under('steps') ? LOUD : 0) - (this.sand.has(`${x},${y}`) ? SAND_HUSH : 0));
  }

  private goblinSees(e: Enemy) {
    return this.seesPlayer(e, this.notices(e, GOBLIN_SIGHT));
  }

  // Where monsters think you are: at your decoy, while it stands. Use it for anything that makes one look for you.
  // Traps and your double aren't fooled.
  private quarry() {
    return this.decoy ? { x: this.decoy.x, y: this.decoy.y } : { x: this.px, y: this.py };
  }

  // The direction you're in, if you (or your decoy, instead) are within `range` cells straight down an open corridor.
  private seesPlayer(e: Enemy, range: number): Dir | null {
    if (this.veiled && !this.decoy) return null;
    const you = this.quarry();
    for (const d of Object.keys(DELTA) as Dir[]) {
      let x = e.x;
      let y = e.y;
      // One that charges or slams doesn't bother if a gate would stop it. The rest see through the bars, and come round.
      const barred = e.kind === 'goblin' || e.kind === 'ogre';
      for (let i = 0; i < range && (barred ? this.ways(x, y) : this.open[y][x]).has(d); i++) {
        x += DELTA[d][0];
        y += DELTA[d][1];
        if (this.isNpc(x, y)) break; // he blocks the view
        if (x === you.x && y === you.y) return d;
      }
    }
    return null;
  }

  // Goblins charge straight: stop at a wall, wait behind another enemy.
  private goblinStep(e: Enemy): Dir | 'wait' | null {
    const d = e.dir!;
    if (!this.ways(e.x, e.y).has(d) || this.solid(e.x + DELTA[d][0], e.y + DELTA[d][1])) return null;
    return this.enemyAt(e.x + DELTA[d][0], e.y + DELTA[d][1]) ? 'wait' : d;
  }

  // Looters keep walking: random pick at junctions, never turning back unless it's a dead end or the way is blocked.
  // Anything wandering keeps off flame vents; only a chase makes a monster careless.
  private looterStep(e: Enemy): Dir | 'wait' {
    const free = [...this.ways(e.x, e.y)].filter((d) => {
      const x = e.x + DELTA[d][0];
      const y = e.y + DELTA[d][1];
      return !this.enemyAt(x, y) && !this.solid(x, y) && !this.vents.has(`${x},${y}`) && !(e.kind === 'treasure' && (this.deadly(x, y) || this.isDoor(x, y) || this.givesSlip(e, d)));
    });
    const forward = free.filter((d) => !e.dir || d !== OPPOSITE[e.dir]);
    const pick = forward.length ? forward : free;
    return pick.length ? (Phaser.Utils.Array.GetRandom(pick) as Dir) : 'wait';
  }

  // Moth to the Flame: a hexed monster's next step to the nearest fire. Null if none burns near enough to draw it.
  private flameStep(e: Enemy): Dir | 'wait' | null {
    if (!this.fires.size || e.kind === 'treasure' || e.kind === 'ratKing' || !trioed(this.spells, 'mothFlame')) return null;
    const been = new Set([`${e.x},${e.y}`]);
    let edge: { x: number; y: number; first: Dir | null }[] = [{ x: e.x, y: e.y, first: null }];
    for (let far = 0; far < FLAME_REACH && edge.length; far++) {
      const next: typeof edge = [];
      for (const { x, y, first } of edge) for (const d of this.ways(x, y)) {
        const [nx, ny] = [x + DELTA[d][0], y + DELTA[d][1]];
        const key = `${nx},${ny}`;
        if (been.has(key) || this.solid(nx, ny)) continue;
        been.add(key);
        const way = first ?? d;
        if (!this.fires.has(key)) {
          next.push({ x: nx, y: ny, first: way });
          continue;
        }
        if (!e.drawn && e.img.visible) this.floatPair('mothFlame', e.img);
        e.drawn = true;
        return this.enemyAt(e.x + DELTA[way][0], e.y + DELTA[way][1]) ? 'wait' : way;
      }
      edge = next;
    }
    return null;
  }

  // Ghosts ignore walls, fire and brambles. They drift mostly straight, or close in along the longer side.
  private ghostStep(e: Enemy): Dir | 'wait' {
    const free = (Object.keys(DELTA) as Dir[]).filter((d) => {
      const x = e.x + DELTA[d][0];
      const y = e.y + DELTA[d][1];
      return this.inBounds(x, y) && !this.isNpc(x, y) && !this.glasses.has(`${x},${y}`) && !this.enemyAt(x, y);
    });
    if (!e.hunt) {
      if (e.dir && free.includes(e.dir) && Math.random() < 0.7) return e.dir;
      return free.length ? (Phaser.Utils.Array.GetRandom(free) as Dir) : 'wait';
    }
    const dx = e.hunt.x - e.x;
    const dy = e.hunt.y - e.y;
    const across: Dir[] = dx ? [dx > 0 ? 'E' : 'W'] : [];
    const down: Dir[] = dy ? [dy > 0 ? 'S' : 'N'] : [];
    const want = Math.abs(dx) >= Math.abs(dy) ? [...across, ...down] : [...down, ...across];
    return want.find((d) => free.includes(d)) ?? 'wait';
  }

  // Through a fading wall or a gate the treasure goblin would be harder to catch, so he never takes either.
  private givesSlip(e: Enemy, d: Dir) {
    return !!this.fadeAt(e.x, e.y, d) || !!this.gateAt(e.x, e.y, d);
  }

  // A necromancer runs whichever way takes it farthest from you, without thinking ahead, so a dead end traps it.
  // So does the treasure goblin, but he keeps out of fire, and out of doors: catching him in the exit would take you off the floor.
  private fleeStep(e: Enemy): Dir | 'wait' {
    const you = e.lamp ? { x: this.px, y: this.py } : this.quarry();
    const dist = this.walkDistances(you.x, you.y, Infinity);
    const far = (x: number, y: number) => dist.get(`${x},${y}`) ?? 0;
    let best: Dir | 'wait' = 'wait';
    let most = far(e.x, e.y);
    for (const d of this.ways(e.x, e.y)) {
      const x = e.x + DELTA[d][0];
      const y = e.y + DELTA[d][1];
      if (far(x, y) <= most || this.solid(x, y) || this.enemyAt(x, y) || (e.kind === 'treasure' && (this.deadly(x, y) || this.isDoor(x, y) || this.givesSlip(e, d)))) continue;
      best = d;
      most = far(x, y);
    }
    return best;
  }

  // Next step on the shortest walk to where the skeleton last saw you.
  private huntStep(e: Enemy): Dir | 'wait' {
    const dist = this.walkDistances(e.hunt!.x, e.hunt!.y, Infinity, true);
    const here = dist.get(`${e.x},${e.y}`) ?? Infinity;
    const d = [...this.ways(e.x, e.y)].find((d) => {
      const x = e.x + DELTA[d][0];
      const y = e.y + DELTA[d][1];
      return !this.solid(x, y) && (dist.get(`${x},${y}`) ?? Infinity) < here;
    });
    if (!d) {
      if (!this.seesPlayer(e, SKELETON_SIGHT)) e.hunt = null; // brambles cut it off: give up once you're out of sight
      return 'wait';
    }
    return this.enemyAt(e.x + DELTA[d][0], e.y + DELTA[d][1]) ? 'wait' : d;
  }

  // Rats also turn to point up and down, so you can always tell their back from their front.
  private face(e: Enemy, d: Dir) {
    if (d === 'W') e.img.setFlipX(true);
    if (d === 'E') e.img.setFlipX(false);
    if (e.kind !== 'rat') return;
    if (d === 'N' || d === 'S') e.img.setFlipX(false);
    e.img.setAngle(d === 'N' ? -90 : d === 'S' ? 90 : 0);
  }

  private stepEnemy(e: Enemy, d: Dir) {
    e.fx = e.x;
    e.fy = e.y;
    e.x += DELTA[d][0];
    e.y += DELTA[d][1];
    e.stepping = true;
    this.swing(e.fx, e.fy, d, () => this.cue(e, 'gate'));
    e.dir = d;
    this.face(e, d);
    this.showEnemy(e);
    if (this.wades(e) && this.enemyInSight(e)) this.kickSand(e.img, 3);
    const c = this.cellCenter(e.x, e.y);
    e.walk = this.tweens.add({
      targets: e.img,
      x: c.x,
      y: c.y,
      duration: this.stepMs(e),
      onComplete: () => {
        e.stepping = false;
        e.fx = e.x;
        e.fy = e.y;
        this.showEnemy(e);
        // Fire and deadly brambles get it before it gets you.
        if (!e.dead && this.burns(e)) this.killEnemy(e, null, this.burnedBy(e.x, e.y));
        // A hellhound that springs as you leave lands on nothing.
        if (e.kind === 'hellhound' && this.moving && e.hexed <= 0 && e.frozen <= 0) return;
        // Its shield broke on its way onto your cell: back it goes, still reeling.
        if (!e.dead && e.champ && e.stunned > 0 && e.x === this.px && e.y === this.py && this.shove(e)) return;
        // Walked into you. If you're mid-slide it counts as your hit instead, except for a ghost or a gargoyle: it came at you.
        if (!e.dead && !this.done && e.x === this.px && e.y === this.py) this.collide(e, this.moving && e.kind !== 'ghost' && !(e.kind === 'gargoyle' && e.hexed <= 0));
      },
    });
  }

  // An enemy you'd run into moving from (prevX, prevY) to (x, y): one on that cell, one swapping cells with you,
  // or one frozen halfway out of that cell.
  private enemyMeeting(x: number, y: number, prevX: number, prevY: number) {
    return this.enemies.find((e) => {
      if (e.dead) return false;
      if (e.x === x && e.y === y) return true;
      return e.stepping && e.fx === x && e.fy === y && (e.frozen > 0 || (e.x === prevX && e.y === prevY));
    });
  }

  // Contact always kills the enemy (a ghost vanishes after its touch). It costs a heart unless it was frozen, or you slid into it.
  // Sliding into a goblin still costs one,
  // a rogue one if its arm is raised, and your double one if you meet head-on. Hexed, all are safe.
  // A stunned ogre can always be hit for free. Meeting a rat head-on costs a gold instead of a heart.
  // An ogre survives unless it's stunned, frozen, or hexed when you slide into it. Slides bounce off it before they get here (see `bumpOgre()`).
  private collide(e: Enemy, playerMoving: boolean) {
    if (e.kind === 'treasure') {
      this.catchTreasure(e);
      return;
    }
    if (e.friend && !playerMoving) return; // Wick's friend only passes by
    if (this.rams(e)) {
      this.killEnemy(e, this.slideDir);
      play('smash');
      hitStop(this, 60);
      shake(this, 140, 0.008);
      this.floatText(e.img.x, e.img.y, 'Rammed!', relicInfo('ram').text);
      return;
    }
    if (e.guard) {
      this.hitGuard(e, playerMoving);
      return;
    }
    if (e.kind === 'ratKing' && (!playerMoving || this.repels(e))) {
      if (playerMoving) this.hitKing(e);
      else if (e.frozen <= 0) this.hurt(e.kind, 1, e);
      if (!e.dead && !e.stepping && e.x === this.px && e.y === this.py) this.shove(e);
      return;
    }
    if (e.kind === 'ogre' && e.frozen <= 0 && e.stunned <= 0 && !e.duel && !(playerMoving && e.hexed > 0)) {
      if (!playerMoving) this.hurt(e.kind, this.rules.ogre, e);
      if (!e.dead) this.backOff(e);
      if (playerMoving && this.petra) this.stun(e);
      return;
    }
    if (e.kind === 'ghost' && e.frozen <= 0 && !(playerMoving && e.hexed > 0)) {
      this.haunt(e);
      return;
    }
    if (e.kind === 'moth' && !playerMoving && !e.lamp && !this.lampThief && e.frozen <= 0 && e.hexed <= 0) {
      this.stealLight(e);
      return;
    }
    const headOn = playerMoving && !!this.slideDir && e.dir === OPPOSITE[this.slideDir];
    if (e.kind === 'rat' && headOn && !this.petra && !this.moose && e.frozen <= 0 && e.hexed <= 0 && !e.duel) this.snatch(e);
    const costs = e.kind !== 'moth' && e.frozen <= 0 && e.stunned <= 0 && !e.duel && (!playerMoving || (e.hexed <= 0 && this.bites(e)));
    this.killEnemy(e, playerMoving ? this.slideDir : null);
    hitStop(this, 45);
    if (!costs) return;
    const had = this.hearts;
    this.hurt(e.kind);
    if (this.is('market') && this.hearts < had && !this.done) this.robbed();
  }

  // A long enough glide with the Ram's horn goes through anything but the rat king and a shield.
  private rams(e: Enemy) {
    return this.relics.includes('ram') && this.moving && this.glided >= RAM_CELLS && !e.guard && e.kind !== 'ratKing' && e.kind !== 'treasure';
  }

  // An ogre, a gargoyle, the rat king, a champion with its shield up, or a hellhound the first time: you bounce off rather than kill it.
  private repels(e: Enemy) {
    if (e.guard) return true;
    if (e.kind === 'ratKing') return e.lives > 1 || this.time.now < e.spared; // until the last hit
    return (e.kind === 'ogre' || e.kind === 'gargoyle' || (e.kind === 'hellhound' && !e.yelped)) && e.frozen <= 0 && e.stunned <= 0 && e.hexed <= 0 && !e.duel;
  }

  // You ran into an ogre that repels you, and are on your way back. Into its face, when you could see it coming, costs hearts, and it rests as it does after a slam.
  // From behind or the side, or out of the fog, you're unhurt, but it wakes and starts its slam as soon as it can.
  // A gargoyle is only stone: it stops you, and that's all.
  private bumpOgre(e: Enemy, faceOn: boolean) {
    if (e.guard) {
      this.hitGuard(e, true);
      return;
    }
    if (e.kind === 'ratKing') {
      this.hitKing(e);
      return;
    }
    if (e.kind === 'hellhound') {
      this.yelp(e);
      return;
    }
    if (e.kind === 'gargoyle') {
      e.wait = Math.max(e.wait, GARGOYLE_WAIT_MS);
      play('bump');
      shake(this, 90, 0.004);
      this.flashHint('Solid stone! It moves when you look away', '#ff9a7a', 2200);
      return;
    }
    if (this.petra) {
      play('smash');
      shake(this, 120, 0.006);
      hitStop(this, 60);
      this.burst(e.img.x, e.img.y, [0xa39b90, 0xff5fb0, 0xffffff], 12);
      this.stun(e);
      this.flashHint('The ogre reels! Hit it again', '#ffa6d6');
      return;
    }
    e.hunt = { x: this.px, y: this.py };
    if (faceOn) {
      this.calm(e);
      e.wait = OGRE_REST_MS;
      this.hurt(e.kind, this.rules.ogre, e);
      return;
    }
    e.wait = 0;
    play('bump');
    shake(this, 120, 0.006);
    hitStop(this, 45);
    this.flashHint('You woke an ogre! Get out of its reach', '#ff8a80');
  }

  // Thrown back to the centre of a cell.
  private bounceTo(x: number, y: number, then: () => void) {
    this.px = x;
    this.py = y;
    this.tread(x, y);
    const c = this.cellCenter(x, y);
    this.tweens.add({ targets: this.player, x: c.x, y: c.y, duration: BOUNCE_MS, ease: 'Cubic.easeOut', onComplete: then });
  }

  // An ogre that walked onto your cell goes back the way it came, so you never share one.
  private backOff(e: Enemy) {
    if (!e.dir) return;
    const back = OPPOSITE[e.dir];
    const x = e.x + DELTA[back][0];
    const y = e.y + DELTA[back][1];
    e.wait = OGRE_REST_MS;
    if (this.open[e.y][e.x].has(back) && !this.solid(x, y) && !this.enemyAt(x, y)) this.stepEnemy(e, back);
  }

  // A rat met head-on takes a gold as it dies, and pays none. Wards and shields don't stop it, and aren't used up.
  // The theft goes into the save at once, so a reload can't undo it.
  private snatch(e: Enemy) {
    e.thief = true;
    if (this.gold <= 0) return;
    this.gold--;
    if (this.is('rats') && !this.strange.done) {
      if (!this.hoard) this.flashHint('The rats bring your gold to their king', strangeInfo('rats').text, 2600);
      this.hoard++;
      if (this.saved.gold > 0) this.hoardSaved++;
    }
    this.saved.gold = Math.max(0, this.saved.gold - 1);
    this.save();
    play('snatch');
    this.updateGold();
    this.floatText(this.player.x, this.player.y, '-1 gold', '#ff8a80');
  }

  // A ghost's touch: no heart lost, but you're frozen and the spell with the most charges loses one. Then it's gone.
  // A ward or shield takes it like any hit. The theft goes into the save at once, so a reload can't undo it.
  private haunt(e: Enemy) {
    const safe = this.time.now < this.shelterUntil; // the Shelter rune
    if (!safe && this.wardLeft > 0 && paired(this.spells, 'bristle')) {
      this.forget();
      this.block(e);
      return;
    }
    e.dead = true;
    this.enemies = this.enemies.filter((o) => o !== e);
    const img = e.img;
    this.tweens.killTweensOf(img);
    img.setVisible(true).setDepth(DEPTH_FX);
    this.tweens.add({ targets: img, alpha: 0, scale: img.scale * 1.8, y: img.y - this.cell * 0.6, duration: 600, onComplete: () => img.destroy() });
    this.forget();
    if (safe || this.block() || this.tuckIn(e.kind)) return;
    play('haunt');
    this.freezePlayer();
    const held = this.spells.filter((k) => this.charges[k.key] > 0);
    if (!held.length) {
      this.flashHint('Frozen! The ghost found no charges to steal', '#bfefff');
      return;
    }
    const most = Math.max(...held.map((k) => this.charges[k.key]));
    const { key } = Phaser.Utils.Array.GetRandom(held.filter((k) => this.charges[k.key] === most)) as Known;
    const sp = { ...this.lookOf(key), key };
    this.charges[sp.key]--;
    this.saved.charges[sp.key] = Math.max(0, this.saved.charges[sp.key] - 1);
    this.save();
    if (this.armed === sp.key && !this.charges[sp.key]) this.armed = null;
    this.flashHint(`Frozen! The ghost stole a ${sp.name} charge`, '#bfefff');
    this.floatText(this.player.x, this.player.y, `-1 ${sp.name}`, sp.text);
    this.refreshSpellBar();
  }

  // A moth reached you: it dashes off with your light, and your torch goes out. A ward burns it instead, but it isn't worth a shield.
  private stealLight(e: Enemy) {
    this.forget();
    if (this.time.now < this.shelterUntil) {
      this.killEnemy(e);
      return;
    }
    if (this.wardLeft > 0 && this.block(e)) {
      this.killEnemy(e);
      return;
    }
    play('lampOut');
    e.lamp = true;
    e.flit = MOTH_FLIT;
    e.wait = 0;
    e.hunt = { x: this.px, y: this.py };
    this.lampThief = e;
    this.torchLeft = 0;
    this.lampGlow = this.add.image(e.img.x, e.img.y, LIGHT).setBlendMode(Phaser.BlendModes.ADD).setTint(0xffc27a).setScale(lightScale(this.cell * 1.7)).setAlpha(0.6).setDepth(DEPTH_FX - 0.05);
    e.img.setTint(0xffe2a0);
    this.burst(this.player.x, this.player.y, [0xffc27a, 0xfff3a0, 0xffffff], 14);
    this.updateTorchHud();
    this.updateFog(this.px, this.py);
    this.floatText(this.player.x, this.player.y, 'Your light!', '#ffd98a');
    this.flashHint('A moth stole your light! Chase its glow', '#ffd98a', 3200);
  }

  // Your light comes back to you, from the moth or a new torch.
  private relight() {
    const e = this.lampThief;
    if (!e) return;
    this.lampThief = null;
    e.lamp = false;
    e.flit = 0;
    if (!e.dead && e.frozen <= 0 && e.hexed <= 0) e.img.clearTint();
    const glow = this.lampGlow;
    this.lampGlow = null;
    if (glow) this.tweens.add({ targets: glow, x: this.player.x, y: this.player.y, alpha: 0, duration: 300, onComplete: () => glow.destroy() });
    play('lampBack');
    this.updateTorchHud();
    this.updateFog(this.px, this.py);
  }

  // No moves, spells or items until it wears off or something hits you.
  private freezePlayer() {
    this.forget();
    this.chill = CHILL_MS * chillTimes(this.boons);
    this.player.setTint(0x9cc4ff);
    const size = this.cell * 0.9;
    this.chillIce ??= this.add.rectangle(this.player.x, this.player.y, size, size, 0x8ab4ff, 0.4).setStrokeStyle(4, 0xe3f0ff).setDepth(DEPTH_PLAYER + 0.2);
    this.burst(this.player.x, this.player.y, [0x8ab4ff, 0xe3f0ff], 12);
  }

  private tickChill(delta: number) {
    this.chill -= delta;
    if (this.chill <= 0) {
      this.thawPlayer();
      return;
    }
    const flicker = this.chill < THAW_WARN_MS && Math.floor(this.chill / 110) % 2 === 0;
    this.chillIce?.setPosition(this.player.x, this.player.y).setAlpha(flicker ? 0.35 : 1);
  }

  private thawPlayer() {
    if (!this.chillIce) return;
    this.chill = 0;
    this.chillIce.destroy();
    this.chillIce = null;
    this.player.clearTint();
    this.burst(this.player.x, this.player.y, [0x8ab4ff, 0xe3f0ff], 8);
  }

  // Whether sliding into it hurts you.
  private bites(e: Enemy) {
    if (this.petra) return false;
    if (this.trained('duel', 3) && this.calling.n >= DUEL_SAFE) return false;
    if (e.kind === 'goblin') return true;
    if (e.kind === 'double') return !!e.glide && !!this.slideDir && e.glide === OPPOSITE[this.slideDir];
    return e.kind === 'rogue' && e.windup > 0;
  }

  // What it had of yours, or of the vault's, once it's dead or tamed.
  private giveBack(e: Enemy) {
    if (e.loot > 0) {
      this.gold += e.loot;
      this.updateGold();
      play('gold');
      this.flashHint(`You got your ${e.loot} gold back!`, '#ffd166');
    }
    if (this.bearer?.e === e) this.dropKey(e);
    if (e.lamp) {
      this.relight();
      this.flashHint('You have your light back!', '#ffd98a');
    }
  }

  // `way`: the way you were gliding when you hit it, if you did; the debris flies on that way.
  // `by`: the spell that killed it, if one did, for the Greed rune.
  private killEnemy(e: Enemy, way: Dir | null = null, by?: Spell) {
    if (e.dead) return;
    if (e.kind === 'treasure') {
      this.daze(e);
      return;
    }
    if (e.guard) {
      this.breakGuard(e);
      return;
    }
    if (e.kind === 'ratKing' && this.repels(e)) {
      this.hitKing(e);
      return;
    }
    e.dead = true;
    this.log.kills[e.kind] = (this.log.kills[e.kind] ?? 0) + 1;
    e.aura?.destroy();
    e.ring?.destroy();
    this.enemies = this.enemies.filter((o) => o !== e);
    this.calm(e);
    const img = e.img;
    this.tweens.killTweensOf(img);
    img.setVisible(true);
    play(e.kind === 'double' ? 'shatter' : e.kind === 'gargoyle' ? 'crumble' : 'kill');
    if (e.ice) {
      e.ice.destroy();
      e.ice = null;
      this.burst(img.x, img.y, [0x8ab4ff, 0xe3f0ff], 8);
    }
    // Every kill feeds the Ember Rogue's torch, while it burns.
    if (this.hero === 'emberRogue' && this.torchLeft > 0) {
      this.torchLeft += KILL_TORCH;
      this.updateTorchHud();
      this.floatText(img.x, img.y - this.cell * 0.4, `Torch +${KILL_TORCH}`, heroInfo('emberRogue').text);
    }
    if (e.gold > 0) {
      const xp = (KILL_XP[e.kind] * this.killPay() + e.moreXp) * (this.under('eyes') ? DIM_XP : 1);
      const pay = e.thief ? 0 : (e.gold + (this.moose && e.kind === 'rat' ? RAT_CATCH : 0)) * (this.under('steps') ? LOUD_GOLD : 1) * (by ? Math.max(...this.halves(by).map((s) => runeOn(this.carved, s, 'greed')?.greed ?? 1)) : 1);
      this.gold += pay;
      this.log.gold += pay;
      if (pay) play('gold');
      this.updateGold();
      for (let i = 0; i < pay; i++) {
        const coin = this.add.image(img.x, img.y, 'coin').setScale(2.2).setDepth(DEPTH_FLY);
        flyTo(this, coin, this.goldIcon.x, this.goldIcon.y, 120 + i * 90, () => pop(this, this.goldIcon, 1.4));
      }
      this.floatText(img.x, img.y + this.cell * 0.5, `${pay ? `+${pay} gold  ` : ''}+${xp} XP`, '#ffd166');
      this.gainXp(xp);
      if (this.under('wound')) this.bleed(img);
      this.callingKill(e, !!way && !by);
    }
    this.drainHeal(e);
    this.giveBack(e);
    img.setVisible(true);
    img.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
    this.tweens.add({ targets: img, alpha: 0, scale: img.scale * 1.4, duration: 220, onComplete: () => img.destroy() });
    const colors: Record<Kind, number[]> = {
      goblin: [0x6abf4b, 0x4c9a35, 0xffe14d],
      looter: [0x8c3b3b, 0x4a4458, 0xc9a227],
      skeleton: [0xe8e4d4, 0xa8a290, 0xff4d4d],
      spider: [0x9a5ab0, 0x5a3566, 0xa8f05a],
      rat: [0x9a7b62, 0x6b5242, 0xf2a0a8],
      ghost: [0xdff6ff, 0x9fd4e8, 0x5f8fb0],
      ogre: [0xc08a4e, 0x8a5c30, 0x6b4a8a],
      rogue: [0x45a08f, 0x2b6a5f, 0xcfd6dd],
      mage: [0x8f2334, 0xff7b29, 0xffcf4a],
      double: [0xc9d2ff, 0x9fc4ff, 0xffffff],
      moth: [0xcfd8ff, 0x8f9be0, 0xffd98a],
      necromancer: [0x4a3563, 0x9b4dff, 0xe8e4d4],
      gargoyle: [0x96909c, 0x6a6472, 0xff5a3c],
      hellhound: [0x6b3a44, 0xff8a2a, 0xffe27a],
      treasure: TREASURE_COLORS,
      ratKing: KING_COLORS,
    };
    this.burst(img.x, img.y, colors[e.kind], way ? 14 : 10, way);
    shake(this, 80, 0.004);
    if (this.is('wild')) this.chargeAll(img);
    if (e.kind === 'mage') this.flashHint('You caught the wizard!', '#ff9a5c');
    if (e.kind === 'necromancer') this.flashHint('The necromancer is dead. Its magic fades', '#d9a6ff');
    // Halves, and what split into them, are gone for good, or there would be no end to them.
    if (e.champ === 'split') {
      this.fellChampion(e);
      return;
    }
    if (e.kind === 'ratKing') {
      this.fellKing(e);
      return;
    }
    if (this.is('restless') && !e.banished && !e.raised) {
      this.walkAgain(e);
      if (e.champ) this.fellChampion(e);
      return;
    }
    // Banish is for good. Skeletons rise by themselves, so a necromancer has nothing to add.
    if (e.kind === 'necromancer') return;
    if (e.kind === 'skeleton' && this.relics.includes('dust')) this.burst(img.x, img.y, [0xb7b2c4, 0xdfe3f5], 8);
    else if (e.kind === 'skeleton' && !e.banished) this.time.delayedCall(SKELETON_RESPAWN_MS, () => this.respawnSkeleton());
    else if (!e.banished && e.kind !== 'gargoyle') this.raiseDead(e); // rubble was never alive
    if (e.champ) this.fellChampion(e); // what rises again is an ordinary one
  }

  // ---- Traps ----

  private spawnTraps() {
    const what = trapsOn(this.level);
    // Never near the start, in a dead end, on the exit, the trader, an item, ice or sand.
    const cells: [number, number][] = [];
    for (const [key, d] of this.walkDistances(this.startX, this.startY, Infinity)) {
      const [x, y] = key.split(',').map(Number);
      if (d < TRAP_SAFE || this.open[y][x].size < 2 || this.isGoal(x, y) || this.isNpc(x, y) || this.torches.has(key) || this.orbs.has(key) || this.ice.has(key) || this.sand.has(key)) continue;
      cells.push([x, y]);
    }
    shuffle(cells, this.dice('traps'));
    // The first spikes go on the shortest way to the exit, so you're likely to meet them: only a loop leads round them.
    const fromStart = this.walkDistances(this.startX, this.startY, Infinity);
    const toGoal = this.walkDistances(this.goalX, this.goalY, Infinity);
    const onRoute = ([x, y]: [number, number]) => fromStart.get(`${x},${y}`)! + toGoal.get(`${x},${y}`)! === fromStart.get(`${this.goalX},${this.goalY}`);
    for (let i = 0; i < (what.spikes ?? 0) && cells.length; i++) {
      const at = i === 0 ? Math.max(0, cells.findIndex(onRoute)) : 0;
      const [x, y] = cells.splice(at, 1)[0];
      const c = this.cellCenter(x, y);
      const img = this.add.image(c.x, c.y, 'spikesDown').setScale(this.spriteScale()).setDepth(DEPTH_GROUND);
      this.spikes.set(`${x},${y}`, { img, up: 0 });
    }
    this.spawnSlits(what.arrows ?? 0, fromStart);
    for (let i = 0; i < (what.runes ?? 0) && cells.length; i++) {
      const [x, y] = cells.splice(i === 0 ? Math.max(0, cells.findIndex(onRoute)) : 0, 1)[0];
      this.addRune(x, y);
    }
    for (const [x, y] of cells.splice(0, what.smoke ?? 0)) this.bombs.add(`${x},${y}`);
    // So does the first vent. None under a monster, since a goblin or a rogue would stand there until it burned.
    const grates = cells.filter(([x, y]) => !this.taken(x, y));
    const lead = grates.findIndex(onRoute);
    if (lead > 0) grates.unshift(...grates.splice(lead, 1));
    const beats = this.dice('beats');
    for (const [x, y] of grates.slice(0, what.vents ?? 0)) this.addVent(x, y, beats());
    this.layBrimstone(what.brimstone ?? 0, cells);
    // The first web goes on the way to the exit too.
    const spots = cells.filter(([x, y]) => this.canHoldWeb(x, y));
    const first = spots.findIndex(onRoute);
    if (first > 0) spots.unshift(...spots.splice(first, 1));
    const spiders = this.enemies.filter((e) => e.kind === 'spider').length;
    for (const [x, y] of spots.slice(0, spiders * WEBS_AT_START)) this.addWeb(x, y);
  }

  // Dead ends only, so a mirror never stands in the way of anything. None on the rare maze without two to spare.
  private addMirrors() {
    const pairs = TRAPS.filter((t) => t.from <= this.level).pop()!.what.mirrors ?? 0;
    const random = this.dice('mirrors');
    for (let i = 0; i < pairs; i++) {
      const ends = [...this.walkDistances(this.startX, this.startY, Infinity)]
        .map(([key, d]) => ({ key, xy: key.split(',').map(Number) as [number, number], d }))
        .filter(({ xy: [x, y], d }) => d >= TRAP_SAFE && this.open[y][x].size === 1 && !this.isGoal(x, y) && !this.solid(x, y))
        .sort((a, b) => a.d - b.d);
      if (ends.length < 2) return;
      const one = pickFrom(ends.slice(0, MIRROR_NEAR), random);
      const from = this.walkDistances(...one.xy, Infinity);
      const others = ends.filter((e) => e !== one).sort((a, b) => from.get(b.key)! - from.get(a.key)!);
      const apart = others.filter((e) => from.get(e.key)! >= MIRROR_APART);
      const two = apart.length ? pickFrom(apart, random) : others[0];
      for (const [here, there] of [[one, two], [two, one]]) {
        const c = this.cellCenter(...here.xy);
        const light = this.halo(c.x, c.y, 0x9fc4ff);
        const img = this.add.image(c.x, c.y, 'mirror').setScale(this.spriteScale()).setDepth(DEPTH_GROUND);
        this.halos.push({ of: img, light, alpha: 0.5 });
        this.glasses.set(here.key, { img, to: there.xy });
      }
    }
  }

  // In dead ends, like the exit, and not too near the start.
  private addFalseDoors() {
    const count = TRAPS.filter((t) => t.from <= this.level).pop()!.what.doors ?? 0;
    const dist = [...this.walkDistances(this.startX, this.startY, Infinity)];
    const longest = Math.max(...dist.map(([, d]) => d));
    const ends = dist.filter(([key, d]) => {
      const [x, y] = key.split(',').map(Number);
      return d >= longest * DOOR_NEAR && this.open[y][x].size === 1 && !this.isGoal(x, y) && !this.solid(x, y);
    });
    for (const [key] of shuffle(ends, this.dice('doors')).slice(0, count)) {
      const c = this.cellCenter(...(key.split(',').map(Number) as [number, number]));
      const light = this.halo(c.x, c.y, 0xffc766);
      const img = this.add.image(c.x, c.y, 'falseDoor').setScale(this.spriteScale());
      this.halos.push({ of: img, light, alpha: 0.4 });
      this.fakes.set(key, img);
    }
  }

  // The exit, or something that looks like it.
  private isDoor(x: number, y: number) {
    return this.isGoal(x, y) || this.fakes.has(`${x},${y}`);
  }

  // You went through a false door: it bites, then falls to pieces.
  private tryDoor(x: number, y: number) {
    const key = `${x},${y}`;
    const img = this.fakes.get(key);
    if (!img || this.done) return;
    this.fakes.delete(key);
    play('bite');
    const s = this.spriteScale();
    img.setTexture('falseDoorBite').setVisible(true).setAlpha(1).setDepth(DEPTH_PLAYER + 0.3).setScale(s * 1.5, s * 0.9);
    this.tweens.add({ targets: img, scaleX: s * 1.25, scaleY: s * 1.35, duration: 110, yoyo: true });
    this.time.delayedCall(240, () => {
      this.burst(img.x, img.y, [0x8a8496, 0x3d3850, 0xffb347], 14);
      this.tweens.add({ targets: img, alpha: 0, y: img.y + this.cell * 0.4, scaleY: s * 0.2, duration: 260, ease: 'Cubic.easeIn', onComplete: () => img.destroy() });
    });
    this.time.delayedCall(DOOR_CARD_MS, () => this.sprung.push('falseDoor'));
    if (this.trapproof) {
      this.foil('door', 'Missed!');
      this.flashHint('A false door! It bites, but not fast enough', '#ffb347', 2600);
      return;
    }
    if (this.stepSure(() => {})) return;
    this.flashHint('A false door! Its flames hung upside down', '#ffb347', 2600);
    this.hurt('falseDoor');
  }

  // You're on a linked mirror: you narrow into the glass and come out of its twin. To go back, step off and glide in again.
  private stepThrough() {
    const [x, y] = this.glasses.get(`${this.px},${this.py}`)!.to;
    this.moving = true;
    this.settle();
    this.pose?.stop();
    const s = this.spriteScale();
    const glint = [0xffffff, 0xc9d2ff, 0x9fc4ff];
    play('glass');
    this.player.setAngle(0).setScale(s);
    this.burst(this.player.x, this.player.y, glint, 8);
    this.tweens.add({
      targets: this.player,
      scaleX: 0,
      duration: MIRROR_MS,
      ease: 'Sine.easeIn',
      onComplete: () => {
        const c = this.cellCenter(x, y);
        this.px = x;
        this.py = y;
        this.player.setPosition(c.x, c.y);
        this.invulnUntil = Math.max(this.invulnUntil, this.time.now + MIRROR_MS + MIRROR_GRACE_MS);
        this.tread(x, y);
        this.updateFog(x, y);
        this.burst(c.x, c.y, glint, 8);
        this.tweens.add({ targets: this.player, scaleX: s, duration: MIRROR_MS, ease: 'Sine.easeOut', onComplete: () => (this.moving = false) });
        if (this.glassUsed) return;
        this.glassUsed = true;
        this.flashHint('You step out of its twin. Glide back in to return', '#c9d2ff');
      },
    });
  }

  private addRune(x: number, y: number) {
    const c = this.cellCenter(x, y);
    const light = this.halo(c.x, c.y, 0xff9fc6);
    const img = this.add.image(c.x, c.y, 'shiftRune').setScale(this.spriteScale()).setDepth(DEPTH_GROUND).setAlpha(0.95);
    this.halos.push({ of: img, light, alpha: 0.4 });
    this.tweens.add({ targets: img, scale: this.spriteScale() * 0.88, duration: 1100, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    this.runes.set(`${x},${y}`, img);
  }

  // You're on a rune: the walls around you move, and you lose your bearings. Call updateFog() after it. True if it caught you.
  private tripRune(x: number, y: number) {
    const key = `${x},${y}`;
    const img = this.runes.get(key);
    if (!img || this.done) return false;
    this.runes.delete(key);
    this.tweens.killTweensOf(img);
    this.tweens.add({ targets: img, alpha: 0, scale: img.scale * 2.4, angle: 120, duration: 450, onComplete: () => img.destroy() });
    if (this.trapproof) {
      this.foil('rune', 'Fizzled!');
      this.flashHint('A shifting rune! Not a wall moves', '#ffb3d4', 2600);
      return false;
    }
    if (this.stepSure(() => {})) return false;
    this.forget();
    // Nothing moves that anyone or anything is standing on, or hangs from.
    const held = new Set([...this.glasses, ...this.webs, ...this.torches, ...this.orbs, ...this.spikes, ...this.vents, ...this.runes, ...this.fakes, ...this.brimstone].map(([k]) => k));
    for (const c of [{ x: this.goalX, y: this.goalY }, { x: this.traderX, y: this.traderY }, { x: this.outcastX, y: this.outcastY }, { x: this.smithX, y: this.smithY }, { x: this.twinsX, y: this.twinsY }, { x: this.vaultX, y: this.vaultY }, { x: this.chestX, y: this.chestY }, ...(this.friend ? [this.friend] : []), ...(this.keyDrop ? [this.keyDrop] : []), ...this.slits]) held.add(`${c.x},${c.y}`);
    for (const e of this.enemies) for (const c of [e, { x: e.fx, y: e.fy }, e.home, ...e.slam]) held.add(`${c.x},${c.y}`);
    const moved = shiftWalls(this.open, x, y, RUNE_REACH, RUNE_SHIFTS, held, () => this.canReachExit());
    play('runeShift');
    for (let cy = y - RUNE_REACH; cy <= y + RUNE_REACH; cy++) {
      for (let cx = x - RUNE_REACH; cx <= x + RUNE_REACH; cx++) if (this.inBounds(cx, cy)) this.explored[cy][cx] = false;
    }
    this.art.draw();
    this.fog.repaint();
    for (const m of moved) {
      const c = this.cellCenter(m.x, m.y);
      this.burst(c.x + (DELTA[m.d][0] * this.cell) / 2, c.y + (DELTA[m.d][1] * this.cell) / 2, [this.theme.capLight, this.theme.cap, this.theme.brick], 6);
    }
    shake(this, 420, 0.009);
    this.flashHint('A shifting rune! The walls have moved', '#ffb3d4', 2600);
    return true;
  }

  // `beat`: where in its rest it starts, from 0 to 1.
  private addVent(x: number, y: number, beat: number) {
    const c = this.cellCenter(x, y);
    const s = this.spriteScale();
    const img = this.add.image(c.x, c.y, 'vent').setScale(s).setDepth(DEPTH_GROUND);
    const light = this.halo(c.x, c.y, 0xff6a2a);
    const flame = this.add.image(c.x, c.y, 'ventFire').setScale(s).setDepth(DEPTH_GROUND).setVisible(false);
    this.halos.push({ of: flame, light, alpha: 0.7 });
    // Each starts somewhere in its rest, so they don't all go off together.
    this.vents.set(`${x},${y}`, { img, flame, t: beat * VENT_REST_MS });
  }

  private erupting(x: number, y: number) {
    return (this.vents.get(`${x},${y}`)?.t ?? 0) >= VENT_REST_MS + VENT_GLOW_MS;
  }

  private tickVents(delta: number) {
    for (const [key, v] of this.vents) {
      const was = v.t;
      v.t = (v.t + delta) % (VENT_REST_MS + VENT_GLOW_MS + VENT_FIRE_MS);
      const hot = v.t >= VENT_REST_MS;
      const [x, y] = key.split(',').map(Number);
      const fire = this.erupting(x, y);
      const clear = this.sight.has(key);
      const depth = hot && !clear ? DEPTH_FX : DEPTH_GROUND;
      // The glow beats faster just before the fire.
      const left = VENT_REST_MS + VENT_GLOW_MS - v.t;
      const lit = hot && (fire || Math.floor(left / (left < 400 ? 70 : 160)) % 2 === 0);
      v.img.setTexture(lit ? 'ventHot' : 'vent').setDepth(depth).setAlpha(hot && !clear ? TRAP_THROUGH_FOG : 1);
      const s = this.spriteScale();
      v.flame.setVisible(fire).setDepth(depth).setAlpha(clear ? 1 : TRAP_THROUGH_FOG).setScale(s * (1 + Math.sin(v.t / 28) * 0.06), s * (1.05 + Math.sin(v.t / 37) * 0.1));
      if (fire && was < VENT_REST_MS + VENT_GLOW_MS && clear) {
        play('vent');
        this.burst(v.img.x, v.img.y, [0xff7b29, 0xffcf4a, 0xd9381e], 7);
      }
      if (fire && !this.moving && x === this.px && y === this.py) this.scorch(x, y);
    }
  }

  // It goes cold for good.
  private dropVent(key: string) {
    const v = this.vents.get(key);
    if (!v) return;
    this.vents.delete(key);
    v.img.setTexture('vent').setDepth(DEPTH_GROUND).setAlpha(0.5);
    v.flame.destroy();
  }

  // Fire from a vent, if you're on one as it erupts. Not while a ghost has you frozen: you couldn't have dodged it.
  private scorch(x: number, y: number) {
    if (!this.erupting(x, y) || this.chill > 0 || this.done || this.time.now < this.invulnUntil) return;
    if (this.trapproof) {
      // Once for each time it spits fire, however long he stands in it.
      const vent = this.vents.get(`${x},${y}`)!;
      if (this.time.now - (vent.foiled ?? -Infinity) < VENT_FIRE_MS * 2) return;
      vent.foiled = this.time.now;
      this.foil('vent', 'Not even warm!');
      return;
    }
    if (this.stepSure(() => this.dropVent(`${x},${y}`))) {
      this.invulnUntil = this.time.now + this.safeMs(); // until the fire dies down
      return;
    }
    this.flashHint('Burned! Cross a vent after its fire dies down', '#ff9a5c');
    this.hurt('vent');
  }

  // Patches of thin crust, each around a cell where a glide would end. None under a monster, for the same reason as vents.
  private layBrimstone(patches: number, cells: [number, number][]) {
    const taken = (key: string) => this.brimstone.has(key) || this.vents.has(key) || this.spikes.has(key) || this.runes.has(key) || this.bombs.has(key);
    const free = new Set(cells.filter(([x, y]) => !this.taken(x, y)).map(([x, y]) => `${x},${y}`).filter((key) => !taken(key)));
    const random = this.dice('brimstone');
    for (let i = 0; i < patches; i++) {
      const seed = [...free].find((key) => {
        const [x, y] = key.split(',').map(Number);
        const [a, b, more] = [...this.open[y][x]];
        return more || b !== OPPOSITE[a];
      });
      if (!seed) return;
      const [sx, sy] = seed.split(',').map(Number);
      const patch = [seed, ...shuffle([...this.open[sy][sx]].map((d) => `${sx + DELTA[d][0]},${sy + DELTA[d][1]}`).filter((key) => free.has(key)), random)].slice(0, 2 + Math.floor(random() * (BRIM_CELLS - 1)));
      for (const key of patch) {
        const [x, y] = key.split(',').map(Number);
        const c = this.cellCenter(x, y);
        const s = this.cell / (SPRITE_SIZE + 1);
        this.add.image(c.x, c.y, 'brimstone').setScale(s).setDepth(DEPTH_GROUND);
        this.brimstone.set(key, { hot: this.add.image(c.x, c.y, 'brimstoneHot').setScale(s).setDepth(DEPTH_GROUND).setAlpha(0), heat: 0 });
      }
      // Keep the next patch clear of this one.
      for (const key of [...free]) {
        const [x, y] = key.split(',').map(Number);
        if (Math.abs(x - sx) + Math.abs(y - sy) < 4) free.delete(key);
      }
    }
  }

  // It heats up under anyone who stands still on it, and cools once they've gone. Gliding over it is safe.
  private tickBrimstone(delta: number) {
    for (const [key, b] of this.brimstone) {
      const you = !this.moving && this.chill <= 0 && key === `${this.px},${this.py}`;
      const e = this.enemies.find((o) => !o.dead && !o.stepping && !o.banished && o.kind !== 'ghost' && o.kind !== 'moth' && `${o.x},${o.y}` === key);
      if (!you && !e && b.heat <= 0) continue;
      const was = b.heat;
      b.heat = you || e ? was + delta : Math.max(0, was - delta * BRIM_COOL);
      const hot = b.heat / BRIM_BURN_MS;
      b.hot.setAlpha(Math.min(1, hot * (hot > 0.65 ? 0.85 + 0.25 * Math.sin(b.heat / 45) : 1)));
      if (you && was < BRIM_GLOW_MS && b.heat >= BRIM_GLOW_MS) {
        play('sizzle');
        if (!this.brimMet && !this.trapproof) this.flashHint('The floor is heating up! Don\'t stand still', '#ff9a5c', 2200);
        this.brimMet = true;
      }
      if (b.heat < BRIM_BURN_MS) continue;
      b.heat = BRIM_GLOW_MS;
      if (this.sight.has(key)) {
        play('vent');
        this.burst(b.hot.x, b.hot.y, [0xff7b29, 0xffcf4a, 0xd9381e], 9);
      }
      if (e) this.killEnemy(e);
      const cool = () => {
        this.brimstone.delete(key);
        b.hot.setAlpha(0);
      };
      if (you && this.trapproof) {
        cool(); // it flares once and goes cold, or it would go on for as long as he stands there
        this.foil('brimstone', 'Not even warm!');
      }
      if (!you || this.trapproof || this.stepSure(cool)) continue;
      this.flashHint('Burned! Brimstone heats up while you stand on it', '#ff9a5c', 2200);
      this.hurt('brimstone');
      if (this.done) return;
    }
  }

  // Webs hang only in straight corridors: you'd stop at a corner or a junction anyway.
  private canHoldWeb(x: number, y: number) {
    const key = `${x},${y}`;
    const [a, b, more] = [...this.open[y][x]];
    if (!b || more || b !== OPPOSITE[a]) return false;
    return !this.isGoal(x, y) && !this.ice.has(key) && !this.wet(key) && !this.webs.has(key) && !this.vents.has(key) && !this.spikes.has(key) && !this.runes.has(key) && !this.brimstone.has(key) && !this.torches.has(key) && !this.orbs.has(key) && !this.fires.has(key) && !this.thorns.has(key);
  }

  private addWeb(x: number, y: number) {
    const c = this.cellCenter(x, y);
    const s = this.spriteScale();
    const img = this.add.image(c.x, c.y, 'web').setScale(s).setDepth(DEPTH_GROUND).setVisible(this.sight.has(`${x},${y}`) || this.torchlit.has(`${x},${y}`));
    this.webs.set(`${x},${y}`, img);
    return img;
  }

  // A wandering spider sometimes leaves a web in the cell it's about to step out of.
  private spin(e: Enemy) {
    const spiders = this.enemies.filter((o) => o.kind === 'spider').length;
    if (this.webs.size >= spiders * WEBS_MAX || !this.canHoldWeb(e.x, e.y) || (e.x === this.px && e.y === this.py)) return;
    if (Math.random() >= SPIN_CHANCE) return;
    const img = this.addWeb(e.x, e.y);
    const s = img.scale;
    img.setScale(s * 0.2);
    this.tweens.add({ targets: img, scale: s, duration: 260, ease: 'Back.easeOut' });
  }

  private clearWeb(key: string) {
    const img = this.webs.get(key);
    if (!img) return false;
    this.webs.delete(key);
    this.tweens.killTweensOf(img);
    this.tweens.add({ targets: img, alpha: 0, scale: img.scale * 1.25, duration: 180, onComplete: () => img.destroy() });
    return true;
  }

  // Fojo's perk: a trap went off and did nothing to him. He leans aside, grey mist stays where he was, and the first of each kind on a floor says so.
  // Asked before stepSure(), so his boots are left for webs, which are the spiders' and not a trap.
  private foil(what: string, say: string) {
    const { x, y } = this.player;
    play('sidestep');
    for (const side of [-1, 1]) {
      const wisp = this.add.circle(x + side * this.cell * 0.12, y, this.cell * 0.3, side < 0 ? 0xc3cde0 : 0x8f9bb3, 0.55).setDepth(DEPTH_FX);
      this.tweens.add({ targets: wisp, x: wisp.x + side * this.cell * 0.35, y: y - this.cell * 0.2, scale: 1.5, alpha: 0, duration: 420, ease: 'Cubic.easeOut', onComplete: () => wisp.destroy() });
    }
    this.afterimage(x, y, 0.5, 320);
    const s = this.spriteScale();
    this.pose?.stop();
    this.pose = this.tweens.add({
      targets: this.player,
      scaleX: s * 0.62,
      scaleY: s * 1.08,
      angle: this.player.flipX ? -16 : 16,
      duration: 90,
      yoyo: true,
      ease: 'Sine.easeOut',
      onComplete: () => {
        if (!this.moving) this.strikePose(1, 1, 0, 90, 'Sine.easeOut');
      },
    });
    if (this.foiled.has(what)) return;
    this.foiled.add(what);
    this.floatText(x, y, say, '#c3cde0');
  }

  // Over raised spikes, on tiptoe between the blades.
  private tiptoe(x: number, y: number) {
    if (!this.trapproof || !this.spikesUp(x, y)) return;
    const c = this.cellCenter(x, y);
    this.burst(c.x, c.y, [0xf4f8fb, 0xb9c3cf], 5);
    this.foil('spikes', 'Tiptoe!');
  }

  // The Sure-footed upgrade shrugs off the first trap or web on each floor, and then a trap kit takes the next few. True if one just did.
  // `disarm` removes the trap for good, if the kit deals with it. Leave it out for what isn't a trap (webs), which the kit ignores.
  private stepSure(disarm?: () => void) {
    if (this.done) return false;
    if (!this.footing) {
      if (!disarm || this.kit <= 0) return false;
      this.hold = null; // a trap went off, even if it did nothing: no running on
      this.kit--;
      disarm();
      play('disarm');
      this.floatText(this.player.x, this.player.y, 'Disarmed!', '#b9d977');
      if (this.kit === 0) this.flashHint('Your trap kit is used up', '#b9d977');
      this.layoutTimers();
      return true;
    }
    this.footing = false;
    this.hold = null;
    play('block');
    this.floatText(this.player.x, this.player.y, 'Sure-footed!', '#ffd166');
    const icon = this.bootsIcon;
    this.bootsIcon = undefined;
    if (icon) this.tweens.add({ targets: icon, y: icon.y - 40, scale: 4, alpha: 0, duration: 600, onComplete: () => icon.destroy() });
    return true;
  }

  // You ran into a web (or blinked onto one): it breaks, but every spider close enough comes for you. True if it caught you.
  private tearWeb(x: number, y: number) {
    if (!this.clearWeb(`${x},${y}`)) return false;
    play('web');
    const c = this.cellCenter(x, y);
    this.burst(c.x, c.y, [0xe9edf5, 0xaab2c4], 8);
    if (this.stepSure()) return false;
    this.forget();
    const near = this.walkDistances(x, y, SPIDER_REACH, true);
    const coming = this.enemies.filter((e) => e.kind === 'spider' && !e.dead && e.hexed <= 0 && e.frozen <= 0 && near.has(`${e.x},${e.y}`));
    for (const e of coming) {
      e.hunt = { x, y };
      e.wait = SPIDER_START_MS;
      if (!e.img.visible) continue;
      this.floatText(e.img.x, e.img.y, '!', '#ff4d4d');
      this.cue(e, 'alert');
    }
    this.flashHint(coming.length ? 'Caught in a web! A spider is coming' : 'Caught in a web!', '#e3e8f2');
    return true;
  }

  // A slit goes in an inner wall (so Blast can break it) facing a straight corridor that stays clear of the start and the trader.
  private spawnSlits(count: number, fromStart: Map<string, number>) {
    const spots: { x: number; y: number; dir: Dir }[] = [];
    for (let y = 0; y < this.rows; y++) {
      for (let x = 0; x < this.cols; x++) {
        for (const dir of Object.keys(DELTA) as Dir[]) {
          const back = OPPOSITE[dir];
          if (this.open[y][x].has(back) || !this.inBounds(x + DELTA[back][0], y + DELTA[back][1])) continue;
          const line = this.lineFrom(x, y, dir);
          if (line.length < ARROW_MIN_LINE || line.some((c) => fromStart.get(`${c.x},${c.y}`)! < TRAP_SAFE) || this.solid(x, y) || this.isGoal(x, y) || (back === 'N' && this.wallTorches.has(`${x},${y}`)) || this.fadeAt(x, y, back)) continue;
          if (this.is('flood') || line.some((c) => this.ice.has(`${c.x},${c.y}`) || this.sand.has(`${c.x},${c.y}`))) continue; // sliding or wading, you couldn't step out of its way
          spots.push({ x, y, dir });
        }
      }
    }
    shuffle(spots, this.dice('arrows'));
    const taken = new Set<string>(); // no two slits cover the same cell, so you never face two at once
    for (const { x, y, dir } of spots) {
      if (this.slits.length >= count) break;
      const line = this.lineFrom(x, y, dir).map((c) => `${c.x},${c.y}`);
      if (line.some((k) => taken.has(k))) continue;
      for (const k of line) taken.add(k);
      const c = this.cellCenter(x, y);
      const img = this.add.image(c.x, c.y, 'slit').setScale(this.cell / SPRITE_SIZE).setAngle(DIR_ANGLE[dir]).setDepth(DEPTH_GROUND);
      this.slits.push({ img, x, y, dir, wait: 0, aim: 0 });
    }
  }

  // The cells from (x, y) straight on to the first wall, or to the trader.
  private lineFrom(x: number, y: number, d: Dir) {
    const line = [{ x, y }];
    while (this.open[y][x].has(d) && !this.isNpc(x + DELTA[d][0], y + DELTA[d][1])) {
      x += DELTA[d][0];
      y += DELTA[d][1];
      line.push({ x, y });
    }
    return line;
  }

  // Stepping into its line makes a slit glow red, then shoot. Like the rogue, it holds back while a ghost has you frozen.
  // It shoots from farther than you see, so the glow shows through the fog, and you always hear it.
  private tickSlits(delta: number) {
    for (const s of this.slits) {
      s.wait = Math.max(0, s.wait - delta);
      if (this.chill > 0) {
        s.aim = 0;
        this.glowSlit(s);
        continue;
      }
      if (s.aim > 0) {
        s.aim = Math.max(0, s.aim - delta);
        this.glowSlit(s);
        if (s.aim > 0) continue;
        s.wait = ARROW_GAP_MS - ARROW_AIM_MS;
        this.launch('arrow', s.x, s.y, s.dir, ARROW_MS, 0.35, undefined, s);
        continue;
      }
      if (s.wait > 0 || !this.lineFrom(s.x, s.y, s.dir).slice(0, ARROW_SIGHT).some((c) => c.x === this.px && c.y === this.py)) continue;
      s.aim = ARROW_AIM_MS;
      this.glowSlit(s);
      play('aim');
    }
  }

  private glowSlit(s: Slit) {
    const unseen = s.aim > 0 && !this.sight.has(`${s.x},${s.y}`);
    s.img.setTexture(s.aim > 0 ? 'slitHot' : 'slit').setDepth(unseen ? DEPTH_FX : DEPTH_GROUND).setAlpha(unseen ? TRAP_THROUGH_FOG : 1);
  }

  private dropSlit(s: Slit) {
    this.slits = this.slits.filter((o) => o !== s);
    s.img.destroy();
  }

  // Blast broke the wall on side `d` of (x, y): a slit in it goes too.
  private breakSlit(x: number, y: number, d: Dir) {
    for (const s of this.slits.filter((o) => o.x === x && o.y === y && OPPOSITE[o.dir] === d)) {
      this.dropSlit(s);
      this.floatText(this.cellCenter(x, y).x, this.cellCenter(x, y).y, 'Trap destroyed!', '#ff8a5c');
    }
  }

  // Stepping on a bomb, or blinking onto one. Call updateFog() after it.
  private tripBomb(x: number, y: number) {
    if (!this.bombs.delete(`${x},${y}`) || this.stepSure(() => {})) return;
    play('smoke');
    for (const key of this.walkDistances(x, y, SMOKE_REACH).keys()) {
      this.smoke.add(key);
      const [sx, sy] = key.split(',').map(Number);
      const c = this.cellCenter(sx, sy);
      const puff = this.add.circle(c.x, c.y, this.cell * 0.5, 0x8a8296, 0.8).setDepth(DEPTH_FX).setScale(0.3);
      this.tweens.add({ targets: puff, scale: 1.5, alpha: 0, duration: 650, ease: 'Cubic.easeOut', onComplete: () => puff.destroy() });
    }
    shake(this, 140, 0.006);
    this.deed('traps');
    this.sprung.push('smoke');
    if (!isNew('smoke')) this.flashHint(this.trapproof ? 'Smoke bomb! You see right through it' : this.torchLeft > 0 ? 'Smoke bomb! Your torch sees through it' : 'Smoke bomb! Only a torch sees through it', '#c9c3d6');
  }

  // What you can see from (cx, cy). Without a torch, and unless you're Fojo, you see one step while in smoke, and only the near edge of it from outside.
  private look(cx: number, cy: number) {
    const all = this.walkDistances(cx, cy, this.vision());
    if (this.torchLeft > 0 || this.trapproof || !this.smoke.size) return all;
    if (this.smoke.has(`${cx},${cy}`)) return this.walkDistances(cx, cy, 1);
    return this.walkDistances(cx, cy, this.vision(), false, true);
  }

  // Raised spikes that stop you. They never stop Fojo, but they do stop whoever walks with him: for them, ask spikesUp().
  private spiked(x: number, y: number) {
    return !this.trapproof && this.spikesUp(x, y);
  }

  private spikesUp(x: number, y: number) {
    return (this.spikes.get(`${x},${y}`)?.up ?? 0) > 0;
  }

  // You just left (x, y): spikes there shoot up, unless that would cut you off from the exit.
  private springSpikes(x: number, y: number) {
    const s = this.spikes.get(`${x},${y}`);
    if (!s || s.up > 0 || this.kit > 0) return; // a trap kit holds them down, at no cost
    s.up = SPIKES_MS;
    if (!this.canReachExit()) {
      s.up = 0;
      return;
    }
    play('spikes');
    const size = this.spriteScale();
    s.img.setTexture('spikesUp').setScale(size, size * 0.3);
    this.tweens.add({ targets: s.img, scaleY: size, duration: 140, ease: 'Back.easeOut' });
    this.burst(s.img.x, s.img.y, [0xcfd6dd, 0x8d96a6], 6);
    shake(this, 80, 0.004);
  }

  private canReachExit() {
    const seen = new Set([`${this.px},${this.py}`]);
    const queue: [number, number][] = [[this.px, this.py]];
    while (queue.length) {
      const [x, y] = queue.shift()!;
      if (this.isGoal(x, y)) return true;
      for (const d of this.ways(x, y)) {
        const nx = x + DELTA[d][0];
        const ny = y + DELTA[d][1];
        if (seen.has(`${nx},${ny}`) || this.isNpc(nx, ny) || this.spiked(nx, ny) || this.fadeAt(x, y, d)) continue; // it may be back any moment
        seen.add(`${nx},${ny}`);
        queue.push([nx, ny]);
      }
    }
    return false;
  }

  private tickSpikes(delta: number) {
    for (const [key, s] of this.spikes) {
      if (s.up <= 0) continue;
      s.up = Math.max(0, s.up - delta);
      const [x, y] = key.split(',').map(Number);
      const c = this.cellCenter(x, y);
      s.img.setX(c.x + (s.up > 0 && s.up < SPIKES_WARN_MS ? Math.sin(s.up / 25) * this.cell * 0.03 : 0));
      if (s.up > 0) continue;
      this.tweens.killTweensOf(s.img);
      s.img.setTexture('spikesDown').setScale(this.spriteScale());
    }
  }

  // ---- XP and level-ups ----

  private updateXp() {
    this.xpText.setText(`Lv ${this.playerLevel}`);
    this.xpBar.setSize(Math.max(1, (XP_W * this.xp) / xpNeeded(this.playerLevel)), 12);
  }

  // Levelling up mid-floor banks a pick; the cards come up at the start of the next floor, so they never interrupt a chase.
  private gainXp(n: number) {
    const c = this.carry();
    const gained = addXp(c, n);
    this.xp = c.xp;
    this.playerLevel = c.playerLevel;
    this.picks = c.picks;
    if (gained) {
      play('levelUp');
      this.burst(this.player.x, this.player.y, [0xc77dff, 0xffd166, 0xf3e8ff], 16);
      this.flashHint(`Level up! Choose your reward ${bossOn(this.level) ? 'before the boss' : 'on the next floor'}`, '#ffd166');
    }
    this.updateXp();
  }

  private openCards() {
    this.choosing = true;
    this.setFrozen(true);
    openLevelUp(this, { cards: this.cards, held: this.spells, hero: this.hero, magic: this.carry(), picks: this.picks, depth: DEPTH_MENU, onPick: (card, replace) => this.takeCard(card, replace), runes: this.carved, rerolls: this.midFloor ? 0 : this.rerolls, onReroll: () => this.reroll(), ...(this.midFloor ? { title: 'A slot is free!', sub: 'Pick a new spell. It starts at rank 1' } : {}) });
  }

  // Saved at once, so a reload can't bring the reroll back.
  private reroll() {
    const c = this.carry();
    rerollCards(c);
    ({ rerolls: this.rerolls, cards: this.cards } = c);
    this.saved = this.carry();
    this.save();
    this.openCards();
  }

  // Saved after every pick, along with the next set of cards if there are more to choose.
  private takeCard(card: Card | null, replace?: Spell) {
    if (this.midFloor) {
      this.fillFreedSlot(card);
      return;
    }
    const c = this.carry();
    const had = combosIn(this.spells);
    applyCard(c, card, replace);
    ({ spells: this.spells, charges: this.charges, picks: this.picks, slotPicks: this.slotPicks, cards: this.cards, boons: this.boons, well: this.well, hearts: this.hearts, gold: this.gold, runes: this.carved, casts: this.casts, spirit: this.spirit } = c);
    if (card?.kind === 'boon') {
      // One that's already burning gets the longer wick too.
      if (card.boon === 'wick' && this.torchLeft > 0) {
        this.torchLeft = this.torchSwipes();
        this.updateTorchHud();
      }
      this.updateHearts();
      this.updateGold();
      const { name, text } = boonInfo(card.boon);
      this.flashHint(`Boon: ${name}`, text);
    }
    this.saved = this.carry();
    this.save();
    this.buildSpellButtons();
    const gained = combosIn(this.spells).find((p) => !had.includes(p));
    if (gained) this.flashHint(`New ${gained.spells.length > 2 ? 'trio' : 'pair'}: ${gained.name}! Pause to see what it does`, gained.text);
    if (this.picks + this.slotPicks > 0) {
      this.openCards();
      return;
    }
    this.choosing = false;
    this.setFrozen(false);
    this.pickSpirit(() => this.announce());
  }

  // Asks which pet comes with Possess, if you've just learned it. Saved at once; the rest of the floor so far isn't.
  private pickSpirit(then?: () => void) {
    if (!needsSpirit({ spells: this.spells, spirit: this.spirit })) {
      then?.();
      return;
    }
    this.choosing = true;
    this.setFrozen(true);
    openSpirits(this, DEPTH_MENU, (key) => {
      this.spirit = this.saved.spirit = key;
      this.save();
      this.choosing = false;
      this.setFrozen(false);
      this.fitBeast();
      this.floatText(this.player.x, this.player.y - this.cell * 0.4, `${spiritInfo(key).name}!`, spiritInfo(key).text);
      then?.();
    });
  }

  // After a fusion. It goes into the save by itself, since the rest of the floor so far mustn't. Level-ups wait for the next floor, as usual.
  private fillFreedSlot(card: Card | null) {
    const c = this.carry();
    const had = combosIn(this.spells);
    applyCard(c, card);
    applyCard(this.saved, card);
    ({ spells: this.spells, charges: this.charges, slotPicks: this.slotPicks } = c);
    this.cards = [];
    this.save();
    this.midFloor = false;
    this.buildSpellButtons();
    this.choosing = false;
    this.setFrozen(false);
    const gained = combosIn(this.spells).find((p) => !had.includes(p));
    if (gained) this.flashHint(`New ${gained.spells.length > 2 ? 'trio' : 'pair'}: ${gained.name}! Pause to see what it does`, gained.text);
    this.pickSpirit();
  }

  private rank(s: Spell) {
    const now = this.channelled && this.time.now < this.channelled.until && this.halves(this.channelled.spell).includes(s);
    return now || this.channelReady() ? MAX_RANK : (knownOf(this.spells, s)?.rank ?? 1);
  }

  /** The spell whose button this one is on: itself, unless it was fused into another. */
  private main(s: Spell) {
    return knownOf(this.spells, s)?.key ?? s;
  }

  /** Whether the Twins or the Tinker fused this pair for you. */
  private fused(pair: PairKey) {
    return this.spells.some((k) => fusionOf(k)?.pair === pair);
  }

  /** The fusion on this button, if it's one. */
  private fusionOn(s: Spell) {
    return fusionOf(this.spells.find((k) => k.key === s))?.pair;
  }

  private lookOf(s: Spell) {
    return lookOf(knownOf(this.spells, s) ?? { key: s, rank: 1 });
  }

  /** Every spell on this button. */
  private halves(s: Spell): Spell[] {
    const k = knownOf(this.spells, s);
    return k?.with ? [k.key, k.with] : [s];
  }

  private cap(s: Spell) {
    return holdsUpTo({ spells: this.spells, well: this.well, hero: this.hero }, s);
  }

  // The spell's strength at its current rank.
  private power(s: Spell) {
    return spellInfo(s).power[this.rank(s) - 1];
  }

  // ---- Hearts ----

  private safeRate() {
    return safeTimes(this.boons) * this.rules.safe;
  }

  /** How long nothing can hurt you after a hit. */
  private safeMs() {
    return INVULN_MS * this.safeRate();
  }

  // The row of hearts, and what stands at its ends. Call it again if you can hold more.
  private layHearts() {
    const gap = Math.min(54, 270 / this.maxHearts); // up to five at full size: more must still fit between the floor and the gold
    const half = (this.maxHearts / 2) * gap;
    this.heartSize = (3 * gap) / 54;
    while (this.heartImgs.length < this.maxHearts) this.heartImgs.push(this.add.image(0, 145, 'heart').setDepth(DEPTH_HUD));
    this.heartImgs.forEach((h, i) => h.setX(360 + (i - (this.maxHearts - 1) / 2) * gap).setScale(this.heartSize));
    this.windIcon?.setX(360 + half + 20);
    this.dodgeIcon?.setPosition(this.wind ? 550 : 360 + half + 20, this.wind ? 106 : 145);
    this.bootsIcon?.setX(360 - half - 16);
  }

  private updateHearts() {
    this.heartImgs.forEach((h, i) => h.setTexture(i < this.hearts ? 'heart' : 'heartEmpty'));
    this.refreshBag(); // it says what a refill gives you now
    this.warnLastHeart(this.hearts === 1);
  }

  // On your last heart it beats, and the edges of the screen glow red.
  private warnLastHeart(on: boolean) {
    if (on === !!this.danger) return;
    if (!on) {
      this.heartbeat?.stop();
      this.heartbeat = undefined;
      this.danger?.destroy();
      this.danger = undefined;
      this.heartImgs[0].setScale(this.heartSize);
      return;
    }
    this.makeDangerTexture();
    this.danger = this.add.image(360, 640, DANGER).setDepth(DEPTH_FX - 0.1).setAlpha(0.35);
    this.heartbeat = this.tweens.add({
      targets: { beat: 0 },
      beat: 1,
      duration: 420,
      yoyo: true,
      repeat: -1,
      repeatDelay: 250,
      ease: 'Sine.easeInOut',
      onUpdate: (t) => {
        const beat = t.getValue() ?? 0;
        this.heartImgs[0].setScale(this.heartSize * (1 + beat * 0.23));
        this.danger?.setAlpha(0.35 + beat * 0.35);
      },
    });
  }

  private makeDangerTexture() {
    if (this.textures.exists(DANGER)) return;
    const tex = this.textures.createCanvas(DANGER, 720, 1280);
    if (!tex) return;
    const ctx = tex.getContext();
    const edge = 56; // narrow, so it barely covers the outer corridors
    for (const [x0, y0, x1, y1] of [[0, 0, edge, 0], [720, 0, 720 - edge, 0], [0, 0, 0, edge], [0, 1280, 0, 1280 - edge]]) {
      const grad = ctx.createLinearGradient(x0, y0, x1, y1);
      grad.addColorStop(0, 'rgba(232, 40, 60, 0.6)');
      grad.addColorStop(1, 'rgba(232, 40, 60, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 720, 1280);
    }
    tex.refresh();
  }

  // Lose a heart (an ogre takes two), unless you were just hit. A ward (first, since it fades) or a shield takes the whole hit instead. Zero hearts ends the run.
  // Losses go into the save at once, so closing the app can't undo them.
  // `how`: what did it, for the run log. `by`: the enemy, for the Bristle pair.
  private hurt(how: Cause, n = 1, by?: Enemy) {
    if (this.done || this.time.now < this.invulnUntil) return;
    if (this.moose && how === 'rat') return;
    this.thawPlayer();
    this.forget();
    if (this.block(by) || this.dodge() || this.tuckIn(how) || this.payOff(how) || this.refuse(n)) return;
    play('hurt');
    const had = this.hearts;
    this.hearts = Math.max(0, had - n);
    countHit(this.log, how, this.level, Math.min(n, had));
    if (how === 'arrow' || how === 'vent') this.deed('traps');
    if (this.hearts === 0 && this.wind) this.secondWind();
    this.saved.hearts = Math.max(1, this.saved.hearts - n);
    if (this.hearts > 0) this.save();
    this.updateHearts();
    const lost = this.heartImgs.slice(this.hearts, had);
    this.tweens.add({ targets: lost, scale: this.heartSize * 1.4, duration: 120, yoyo: true });
    this.invulnUntil = this.time.now + this.safeMs();
    // An ogre's two hearts land much harder than one.
    const big = n > 1;
    this.cameras.main.flash(big ? 320 : 200, big ? 255 : 200, 30, 50);
    shake(this, big ? 300 : 160, big ? 0.018 : 0.008);
    hitStop(this, big ? 110 : 60);
    if (big) this.burst(this.player.x, this.player.y, [0xff3b3b, 0xff8a80, 0xffffff], 18);
    this.tweens.add({ targets: this.player, alpha: 0.25, duration: 100, yoyo: true, repeat: Math.round(5 * this.safeRate()) - 1, onComplete: () => this.player.setAlpha(1) });
    if (this.hearts <= 0) this.gameOver(how);
  }

  // The Miser's coin: gold instead of hearts, however many the hit would cost. Saved at once, like a heart.
  private payOff(how: Cause) {
    if (!this.relics.includes('coin') || this.gold < COIN_GOLD) return false;
    this.gold -= COIN_GOLD;
    this.saved.gold = Math.max(0, this.saved.gold - COIN_GOLD);
    this.save();
    if (how === 'arrow' || how === 'vent') this.deed('traps');
    play('snatch');
    this.updateGold();
    pop(this, this.goldIcon, 1.4);
    this.invulnUntil = this.time.now + this.safeMs();
    this.burst(this.player.x, this.player.y, TREASURE_COLORS, 14);
    this.floatText(this.player.x, this.player.y, `-${COIN_GOLD} gold`, relicInfo('coin').text);
    this.tweens.add({ targets: this.player, alpha: 0.25, duration: 100, yoyo: true, repeat: Math.round(5 * this.safeRate()) - 1, onComplete: () => this.player.setAlpha(1) });
    return true;
  }

  // The blow that would end the run leaves you on one heart instead, once. hurt() saves it.
  private secondWind() {
    this.hearts = 1;
    this.wind = false;
    this.saved.wind = false;
    this.log.wind = this.level;
    play('levelUp');
    this.floatText(this.player.x, this.player.y, 'Second wind!', '#ffd166');
    this.burst(this.player.x, this.player.y, [0xffd166, 0xfff3a0, 0xffffff], 20);
    const icon = this.windIcon;
    this.windIcon = undefined;
    if (icon) this.tweens.add({ targets: icon, y: icon.y - 40, scale: 4, alpha: 0, duration: 600, onComplete: () => icon.destroy() });
  }

  // A ward or shield takes the hit, if you have one up.
  private block(by?: Enemy) {
    if (this.wardLeft > 0) {
      this.wardLeft = 0;
      play('block');
      this.updateWardHud();
      this.invulnUntil = this.time.now + this.safeMs();
      this.burst(this.player.x, this.player.y, [0x4fd69c, 0xd6ffec], 14);
      this.floatText(this.player.x, this.player.y, 'Blocked!', '#7ff0bf');
      if (by && !by.dead && paired(this.spells, 'bristle')) {
        play('thorns');
        this.burst(by.img.x, by.img.y, [0x8bc34a, 0x4fd69c], 14);
        this.floatPair('bristle', by.img);
        this.killEnemy(by, null, 'ward');
      }
      if (this.fused('bristle')) {
        play('thorns');
        this.growAround(BRIAR_REACH);
        shake(this, 120, 0.006);
        if (!by) this.floatPair('bristle', { x: this.player.x, y: this.player.y - this.cell });
      }
      this.wildfire();
      // Fused with Recall, the hit sends you home: as soon as you stop, if you're mid-glide.
      if (this.fused('homeward') && this.mark && !(this.mark.x === this.px && this.mark.y === this.py)) this.recalling = true;
      return true;
    }
    if (this.petTakes() || this.servantTakes()) return true;
    if (this.shield) {
      this.shield = false;
      play('block');
      this.saved.shield = false;
      this.save();
      this.shieldBubble.setVisible(false);
      this.invulnUntil = this.time.now + this.safeMs();
      this.burst(this.player.x, this.player.y, [0xffd166, 0xfff3a0], 14);
      this.floatText(this.player.x, this.player.y, 'Shield broke!', '#ffd166');
      if (this.calling.key === 'ward') this.shockwave(by);
      return true;
    }
    return false;
  }

  private zone() {
    return Math.floor((this.level - 1) / ZONE_FLOORS) + 1;
  }

  private canDodge() {
    return this.hero === 'broomRider' && this.dodged !== this.zone();
  }

  // The Broom Rider swerves clear of the first hit in each zone, even an ogre's. Saved at once, so a reload can't bring it back.
  private dodge() {
    if (!this.canDodge()) return false;
    this.dodged = this.saved.dodged = this.zone();
    this.save();
    this.invulnUntil = this.time.now + this.safeMs();
    play('blink');
    this.burst(this.player.x, this.player.y, [0xb3b7ff, 0xe0b04a, 0xffffff], 14);
    this.floatText(this.player.x, this.player.y, 'Dodged!', '#b3b7ff');
    this.tweens.add({ targets: this.player, alpha: 0.25, duration: 100, yoyo: true, repeat: Math.round(5 * this.safeRate()) - 1, onComplete: () => this.player.setAlpha(1) });
    this.spendDodgeIcon();
    return true;
  }

  // Once a floor, Gibbz's shell takes a monster's hit, if he's standing still. Traps and arrows from the walls get through.
  private tuckIn(how: Cause) {
    if (!this.shellReady || this.moving || !(how in KILL_XP)) return false;
    this.shellReady = false;
    this.invulnUntil = this.time.now + Math.max(this.safeMs(), TUCKED_MS);
    play('tuck');
    this.player.setTexture('gibbzShell');
    this.time.delayedCall(TUCKED_MS, () => this.player.setTexture(heroLook()));
    this.burst(this.player.x, this.player.y, [0x6fa050, 0xb6e08c, 0xffffff], 14);
    this.floatText(this.player.x, this.player.y, 'Into his shell!', heroInfo('gibbz').text);
    this.spendDodgeIcon();
    return true;
  }

  private spendDodgeIcon() {
    const icon = this.dodgeIcon;
    this.dodgeIcon = undefined;
    if (icon) this.tweens.add({ targets: icon, y: icon.y - 40, scale: 4, alpha: 0, duration: 600, onComplete: () => icon.destroy() });
  }

  private gameOver(by: Cause) {
    this.done = true;
    stopMusic();
    play('gameOver');
    endRun({ level: this.level, ...this.saved }, { how: 'died', by });
    this.armed = null;
    this.stopPicking();
    this.refreshSpellBar();
    this.time.delayedCall(700, () =>
      afterDeath(this, { run: this.saved, line: `${killer(by)} got you on floor ${this.level}` }, DEPTH_MENU),
    );
  }

  // Particle puff: small squares flung outward, or in a fan that way if there's a direction.
  private burst(x: number, y: number, colors: number[], count = 10, way: Dir | null = null) {
    for (let i = 0; i < count; i++) {
      const a = way ? Phaser.Math.DegToRad(DIR_ANGLE[way] + (Math.random() - 0.5) * 100) : (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const dist = this.cell * (way ? 0.4 + Math.random() * 1.1 : 0.4 + Math.random() * 0.4);
      const size = Math.max(4, this.cell * 0.08);
      const p = this.add.rectangle(x, y, size, size, colors[i % colors.length]).setDepth(DEPTH_FX);
      this.tweens.add({ targets: p, x: x + Math.cos(a) * dist, y: y + Math.sin(a) * dist, alpha: 0, angle: 180, duration: 350, ease: 'Cubic.easeOut', onComplete: () => p.destroy() });
    }
  }

  // The exit is a random dead end among the 30% of cells farthest from the start (any far cell if none is a dead end).
  private placeExit(tries: number) {
    const cells = [...this.walkDistances(this.startX, this.startY, Infinity)].map(([key, d]) => ({ xy: key.split(',').map(Number) as [number, number], d }));
    cells.sort((a, b) => b.d - a.d);
    const far = cells.slice(0, Math.max(1, Math.ceil(cells.length * 0.3)));
    const deadEnds = far.filter(({ xy: [x, y] }) => this.open[y][x].size === 1);
    const pick = pickFrom(deadEnds.length ? deadEnds : far, this.dice(`exit ${tries}`));
    [this.goalX, this.goalY] = pick.xy;
  }

  private isGoal(x: number, y: number) {
    return x === this.goalX && y === this.goalY;
  }

  // Where a glide in direction d ends: at a wall, a side opening (junction, but not on ice), in front of a door (even on ice), a door, the entrance while somebody follows you there, a linked mirror, raised spikes, or someone to talk to
  // (the trader or the Outcast). Everything that decides it is here, except for what you run into on the way. The path begins where you stand.
  private glideFrom(x: number, y: number, d: Dir): Glide {
    const path = [{ x, y }];
    while (this.ways(x, y).has(d)) {
      const next = { x: x + DELTA[d][0], y: y + DELTA[d][1] };
      if (this.isNpc(next.x, next.y)) return { path, met: next, spikes: null };
      if (this.spiked(next.x, next.y)) return { path, met: null, spikes: next };
      ({ x, y } = next);
      path.push(next);
      if (this.stopsAt(x, y, d)) break;
    }
    return { path, met: null, spikes: null };
  }

  // A door ahead or underfoot, the entrance you're leading somebody to, a mirror or an opening at the side ends a glide here, wall or not.
  private stopsAt(x: number, y: number, d: Dir) {
    return this.isDoor(x, y) || this.facesDoor(x, y, d) || this.awaited(x, y) || this.glasses.has(`${x},${y}`) || (!this.ice.has(`${x},${y}`) && [...this.ways(x, y)].some((e) => e !== d && e !== OPPOSITE[d]));
  }

  // The next cell that way is a door. You stop in front of it, and a swipe of its own asks whether to go in. False ones too, or it would give them away.
  private facesDoor(x: number, y: number, d: Dir) {
    return this.ways(x, y).has(d) && this.isDoor(x + DELTA[d][0], y + DELTA[d][1]);
  }

  // You're leading somebody to the stairs you came in by, and these are the ones. They only leave once you stand still here.
  private awaited(x: number, y: number) {
    return x === this.startX && y === this.startY && !!this.friend?.following && !friendInfo(this.friend.who).leads;
  }

  // Where a run goes from here, or null if it stops: this is the only place that decides. It only goes by what you can see too, so where
  // it stops gives nothing away, and a false door counts as a door. Coming back to a corner stops it, so it always ends.
  private runWay({ d, turned }: Stride): Dir | null {
    const { px, py } = this;
    const here = `${px},${py}`;
    if (this.spotted || (this.smoke.has(here) && !this.trapproof) || this.ice.has(here) || this.awaited(px, py) || turned.has(here)) return null;
    const ways = [...this.ways(px, py)].filter((w) => w !== OPPOSITE[d]);
    if (ways.length !== 1) return null;
    const { path, spikes } = this.glideFrom(px, py, ways[0]);
    if (path.length === 1 || (spikes && this.known(spikes.x, spikes.y))) return null;
    const crust = this.brimstone.has(here); // already on it: better to go on than to stand there
    // Nor through a gate, which you couldn't come back by.
    if (this.gates.length && path.slice(1).some((p, i) => this.gateAt(path[i].x, path[i].y, ways[0]) && (this.known(p.x, p.y) || this.known(path[i].x, path[i].y)))) return null;
    for (const { x, y } of path.slice(1)) if (this.trapSeen(x, y, crust) || (this.endsRun(x, y) && this.known(x, y)) || (this.isGoal(x, y) && this.exitMarked)) return null;
    return ways[0];
  }

  // Doors and mirrors take you somewhere else, so a run never goes in.
  private endsRun(x: number, y: number) {
    return this.isDoor(x, y) || this.glasses.has(`${x},${y}`);
  }

  // In sight, or on the part of the map you've seen.
  private known(x: number, y: number) {
    return this.sight.has(`${x},${y}`) || this.explored[y][x] || this.torchlit.has(`${x},${y}`);
  }

  // A trap you know of would get you in this cell, or there's ice: you choose for yourself when to get on. Sand does no harm, so a run goes on through it. Smoke and a hot vent show through the fog; a web shows once you've had it in sight.
  private trapSeen(x: number, y: number, crust: boolean) {
    const key = `${x},${y}`;
    if (this.trapproof) return !!this.webs.get(key)?.visible || (this.known(x, y) && this.ice.has(key)); // the rest does nothing to him
    if (this.smoke.has(key) || this.webs.get(key)?.visible || (this.vents.get(key)?.t ?? 0) >= VENT_REST_MS) return true;
    if (this.known(x, y) && (this.ice.has(key) || this.vents.has(key) || this.spikes.has(key) || this.runes.has(key) || (!crust && this.brimstone.has(key)))) return true;
    return this.slits.some((s) => this.known(s.x, s.y) && this.lineFrom(s.x, s.y, s.dir).slice(0, ARROW_SIGHT).some((c) => c.x === x && c.y === y));
  }

  // A monster you can see, or something thrown at you. The glow of a stolen light, far off in the fog, isn't one.
  private dangerInView() {
    return (
      this.enemies.some((e) => !e.dead && !e.banished && this.enemyInSight(e) && (!e.lamp || this.sight.has(`${e.x},${e.y}`))) ||
      this.daggers.some(({ img, slit }) => !(slit && this.trapproof) && this.sight.has(`${Math.floor((img.x - this.ox) / this.cell)},${Math.floor((img.y - this.oy) / this.cell)}`))
    );
  }

  // Keep the finger down and you follow the corridor by yourself, a glide at a time, each one a swipe like any other.
  private runOn(ms: number) {
    const { hold, stride } = this;
    if (!hold?.down()) this.hold = null;
    if (!this.hold || !stride || this.chill > 0) return;
    stride.beat -= ms;
    if (stride.beat > 0 || this.hold.ms < HOLD_MS) return;
    const d = this.runWay(stride);
    this.stride = null;
    if (!d) return;
    if (this.level === 1) store.set(RUN_HINT_KEY, '1'); // you've found out
    this.facing = d;
    this.slide(d, stride.turned.add(`${this.px},${this.py}`));
  }

  // New players wouldn't guess it. Once ever.
  private hintRun() {
    if (this.level !== 1 || this.floorLog.swipes < RUN_HINT_SWIPES || this.hintTimer || store.get(RUN_HINT_KEY)) return;
    store.set(RUN_HINT_KEY, '1');
    this.flashHint('Keep your finger down to run', '#ffd166', 3200);
  }

  // Drops the swipe you made ahead of time, and ends a run until your next one.
  private forget() {
    this.kept = null;
    this.hold = null;
    this.stride = null;
  }

  // You swiped as you slid over ice, and here's an opening that way. A swipe back waits until you've stopped, and so does an armed spell.
  private turnsHere(x: number, y: number, d: Dir) {
    const { kept } = this;
    return !!kept && !this.armed && kept !== d && kept !== OPPOSITE[d] && this.ice.has(`${x},${y}`) && this.ways(x, y).has(kept);
  }

  // Glide that way to where glideFrom() says. `turned`: this is part of a run, which opens no menus and stops short of doors and mirrors.
  // Enemies move, so contact is checked cell by cell: hitting one kills it and ends the slide there.
  // `sure`: you've said you want to go through the door.
  private slide(d: Dir, turned?: Set<string>, sure = false) {
    if (this.paused || this.moving || this.done) return;
    if (!this.ways(this.px, this.py).has(d)) {
      if (this.springs(d)) return;
      play('bump');
      this.bumpWall(d);
      if (this.open[this.py][this.px].has(d)) this.flashHint('This gate only opens from the other side', '#8ff0c8');
      return;
    }
    // A false door asks as well, or not asking would give it away.
    if (!sure && this.facesDoor(this.px, this.py, d)) {
      this.askAtDoor(() => this.slide(d, turned, true));
      return;
    }
    const planned = this.glideFrom(this.px, this.py, d);
    let { met } = planned;
    const { path: cells, spikes } = planned;
    const last = cells[cells.length - 1];
    if (turned && this.endsRun(last.x, last.y)) cells.pop();
    const spots = (all: typeof cells) => all.map(({ x, y }) => ({ ...this.cellCenter(x, y), cx: x, cy: y }));
    const path = spots(cells);
    if (d === 'W') this.player.setFlipX(true);
    if (d === 'E') this.player.setFlipX(false);
    if (path.length === 1 && turned) return;
    if (path.length === 1) {
      if (spikes) {
        this.flashHint('Spikes! They sink after a few seconds', '#cfd6dd');
        return;
      }
      this.meet(met); // already standing next to him
      return;
    }
    this.heelAt = '';
    this.moving = true;
    this.spotted = false;
    this.log.swipes++;
    this.floorLog.swipes++;
    this.settle();
    this.leanInto(d);
    this.dust(d, 4);
    const sandy = (i: number) => this.wet(`${path[i].cx},${path[i].cy}`);
    const pace = (i: number) => (sandy(i) ? SAND_STEP_MS : this.ice.has(`${path[i].cx},${path[i].cy}`) ? ICE_STEP_MS : STEP_MS);
    // The whoosh is for bare floor and ice: each step in sand has a sound of its own.
    const swift = path.slice(1).reduce((sum, _, i) => sum + (sandy(i + 1) ? 0 : pace(i + 1)), 0);
    if (swift) play('glide', swift / STEP_MS);
    this.slideDir = d;
    this.mirror(d);
    let grabbed = false;
    const burning = this.emberGlides > 0;
    const growing = this.briarGlides > 0;
    if (growing) this.briarGlides--;
    const lit = new Set<string>(); // fires started on this glide
    const seen = new Set(this.enemies.filter((e) => this.enemyInSight(e))); // an ogre you couldn't see coming doesn't hurt
    // `turning`: on ice, into the opening you swiped at. update() makes that swipe next, like any other.
    const finish = (fought: boolean, turning = false) => {
      this.moving = false;
      this.glided = 0;
      if (this.compassLeft > 0) this.compassLeft--;
      // Cut short, you're not where you meant to be.
      if (fought) this.forget();
      // Nor does a swipe you made on the way bring up the question at a door: that takes one made in front of it.
      // Or past the entrance, when somebody is to leave by it.
      if (this.kept === d && (this.facesDoor(this.px, this.py, d) || this.awaited(this.px, this.py))) this.kept = null;
      if (!fought) this.stride = { d, beat: RUN_BEAT_MS, turned: turned ?? new Set() };
      const hitWall = !fought && !turning && !this.isGoal(this.px, this.py) && !this.ways(this.px, this.py).has(d);
      this.land(d, hitWall);
      if (this.done) return;
      if (hitWall) play('bump');
      // Each swipe burns the torch down; the swipe that grabbed one is free.
      if (!grabbed && this.torchLeft > 0) {
        this.torchLeft--;
        this.updateTorchHud();
        this.updateFog(this.px, this.py);
      }
      if (this.wardLeft > 0) {
        this.wardLeft--;
        this.updateWardHud();
        if (this.wardLeft === 0) this.flashHint('Your ward fades', '#7ff0bf');
      }
      if (this.drainLeft > 0) {
        this.drainLeft--;
        this.layoutTimers();
        if (this.drainLeft === 0) this.flashHint('Your drain fades', spellInfo('drain').text);
      }
      if (this.trueSight > 0) {
        this.trueSight--;
        this.layoutTimers();
        if (this.trueSight === 0) {
          for (const e of this.enemies) this.showEnemy(e);
          if (this.judging) {
            this.judging = false;
            this.armed = null;
            this.refreshSpellBar();
          }
        }
      }
      if (this.strings > 0) {
        this.strings--;
        this.layoutTimers();
        if (this.strings === 0) for (const e of this.enemies) this.showEnemy(e);
      }
      if (burning) {
        this.emberGlides--;
        this.layoutTimers();
      }
      this.burnDown(lit);
      this.creep();
      if (this.isGoal(this.px, this.py)) this.win();
      else if (turning) return;
      else if (met && !fought && !turned) this.meet(met);
      else if (!fought) this.hintRun();
    };
    // path[0] is where you start; step through the rest one cell at a time. Vision follows you as you glide.
    const step = (i: number) => {
      const p = path[i];
      this.glided = i;
      this.swing(path[i - 1].cx, path[i - 1].cy, d, () => play('gate'));
      if (sandy(i)) {
        const splash = this.water.has(`${path[i].cx},${path[i].cy}`);
        this.kickSand(this.player, 6, splash);
        play(splash ? 'paddle' : 'wade');
      } else if (turned) this.afterimage(this.player.x, this.player.y, 0.4, 420);
      else this.afterimage(this.player.x, this.player.y);
      this.tweens.add({
        targets: this.player,
        x: p.x,
        y: p.y,
        duration: pace(i),
        onComplete: () => {
          const ogre = this.enemyMeeting(p.cx, p.cy, path[i - 1].cx, path[i - 1].cy);
          if (ogre && this.repels(ogre) && !this.rams(ogre)) {
            // You never reach its cell, so nothing there happens and no spikes spring behind you.
            this.bounceTo(path[i - 1].cx, path[i - 1].cy, () => finish(true));
            this.bumpOgre(ogre, seen.has(ogre) && ogre.dir === OPPOSITE[d]);
            return;
          }
          this.px = p.cx;
          this.py = p.cy;
          this.tread(p.cx, p.cy);
          this.springSpikes(path[i - 1].cx, path[i - 1].cy);
          if (burning) {
            // Fire fills the cells behind you, not the one you stop on.
            const from = path[i - 1];
            this.ignite(from.cx, from.cy);
            lit.add(`${from.cx},${from.cy}`);
          }
          if (growing) this.grow(path[i - 1].cx, path[i - 1].cy);
          if (this.takeTorch(`${p.cx},${p.cy}`)) grabbed = true;
          this.takeOrb(`${p.cx},${p.cy}`);
          this.takeCoin(`${p.cx},${p.cy}`, i);
          this.takeKey();
          if (this.pull(p.cx, p.cy)) grabbed = true;
          this.tiptoe(p.cx, p.cy);
          this.tripBomb(p.cx, p.cy);
          const shifted = this.tripRune(p.cx, p.cy);
          this.updateFog(p.cx, p.cy);
          const caught = this.tearWeb(p.cx, p.cy);
          this.scorch(p.cx, p.cy);
          this.tryDoor(p.cx, p.cy);
          const e = this.enemyMeeting(p.cx, p.cy, path[i - 1].cx, path[i - 1].cy);
          if (e) this.collide(e, true);
          const held = this.chill > 0; // a ghost caught you mid-glide
          // Fading walls may have come or gone since you set off: from here it goes as they are now. A run never goes farther than it had looked.
          if (this.fading.length) {
            const on = this.stopsAt(p.cx, p.cy, d) ? { path: [], met: null } : this.glideFrom(p.cx, p.cy, d);
            const ahead = spots(on.path.slice(1));
            if (!turned) path.splice(i + 1, path.length, ...ahead);
            else path.length = Math.min(path.length, i + 1 + ahead.length);
            if (path.length > i + 1 || !turned) ({ met } = on);
          }
          const glass = !e && !held && !this.done && this.glasses.has(`${p.cx},${p.cy}`);
          if (e || held || caught || shifted || this.done || i === path.length - 1) finish(!!e || held || caught || shifted || glass);
          else if (this.turnsHere(p.cx, p.cy, d)) finish(false, true);
          else step(i + 1);
          if (glass) this.stepThrough();
        },
      });
    };
    step(1);
  }

  // ---- Light, shadows and idling (looks only) ----

  // A pool of light on the floor under something. Make it before the thing it belongs to, so it lies beneath.
  private halo(x: number, y: number, color: number, reach = 0.95) {
    const light = this.add.image(x, y, LIGHT).setBlendMode(Phaser.BlendModes.ADD).setTint(color).setScale(lightScale(this.cell * reach));
    cropLight(light, this.ox, this.oy, this.cols * this.cell, this.rows * this.cell);
    return light;
  }

  // Redrawn every frame: a shadow at the feet of everything in sight, and the lights, which hide and vanish with their owners.
  private drawShadows(time: number) {
    const g = this.shadows.clear();
    const c = this.cell;
    const under = (x: number, y: number, w: number, alpha: number) => g.fillStyle(0x000000, alpha).fillEllipse(x, y + c * 0.37, c * w, c * w * 0.36, 16);
    for (const e of this.enemies) {
      if (e.dead || !e.img.visible) continue;
      // A ghost floats, so its shadow is fainter; none while it's inside a wall you can't see into.
      if ((e.kind === 'ghost' || e.kind === 'moth') && e.img.depth !== DEPTH_ENEMY) continue;
      under(e.img.x, e.img.y, e.kind === 'ogre' ? 0.8 : e.kind === 'ghost' || e.kind === 'moth' ? 0.4 : 0.6, (e.kind === 'ghost' || e.kind === 'moth' ? 0.25 : 0.45) * e.img.alpha);
    }
    for (const [key, o] of this.orbs) if (this.sight.has(key)) under(o.x, this.cellCenter(...(key.split(',').map(Number) as [number, number])).y, 0.4, 0.4);
    for (const t of this.torches.values()) if (t.visible) under(t.x, t.y, 0.3, 0.4);
    if (this.trader.visible) under(this.trader.x, this.trader.y, 0.7, 0.45 * this.trader.alpha);
    if (this.smith?.visible) under(this.smith.x, this.smith.y, 0.7, 0.45 * this.smith.alpha);
    if (this.friend?.img.visible) under(this.friend.img.x, this.friend.img.y, 0.6, 0.45 * this.friend.img.alpha);
    if (this.beast?.img.visible) under(this.beast.img.x, this.beast.img.y, 0.5, 0.25 * this.beast.img.alpha);
    if (this.twins?.visible) under(this.twins.x, this.twins.y, 0.7, 0.45 * this.twins.alpha);
    if (this.vault?.visible) under(this.vault.x, this.vault.y - this.cell * 0.08, 0.8, 0.45 * this.vault.alpha);
    if (this.chest?.visible) under(this.chest.x, this.chest.y - this.cell * 0.08, 0.75, 0.45 * this.chest.alpha);
    if (this.outcast?.visible) under(this.outcast.x, this.outcast.y, 0.6, 0.45 * this.outcast.alpha);
    const size = this.player.scaleX / this.spriteScale(); // shrinks away as the hero goes through the door
    if (!this.done || this.hearts > 0) under(this.player.x, this.player.y, 0.6 * size, 0.45);
    this.halos = this.halos.filter(({ of, light, alpha }) => {
      if (!of.active) light.destroy();
      else light.setVisible(of.visible && of.alpha > 0.9).setAlpha(alpha * (0.9 + 0.1 * Math.sin(time / 170 + of.x)));
      return of.active;
    });
  }

  // Keeps feet on the floor as a sprite breathes, and lifts it by some art pixels. It moves the origin,
  // which nothing else uses, so it can't fight the tweens on x, y and scale.
  private stand(img: Phaser.GameObjects.Image, lift: number) {
    const feet = SPRITE_SIZE / 2;
    img.setOrigin(0.5, 0.5 + (feet - (feet * img.scaleX) / img.scaleY + lift) / (SPRITE_SIZE + SPRITE_PAD * 2));
  }

  // Small signs of life: blinking, a hop in each step, a ghost's drift.
  private idle(time: number) {
    for (const e of this.enemies) {
      if (e.dead || e.frozen > 0 || !e.img.visible) continue;
      const t = time + e.phase * 1000;
      if (canBlink(e.kind)) {
        const key = t % 3400 < 130 ? blinkKey(e.kind) : e.kind;
        if (e.img.texture.key !== key) e.img.setTexture(key);
      }
      if (e.kind === 'moth') {
        e.img.setTexture(Math.floor(t / (e.lamp || e.stepping ? 70 : 130)) % 2 ? 'mothUp' : 'moth');
        this.stand(e.img, 1.5 + Math.sin(t / 190) * 1.5);
        continue;
      }
      if (e.kind === 'gargoyle') {
        const still = e.hexed <= 0 && !e.stepping && (e.stared > 0 || !e.hunt);
        e.img.setTexture(!still ? 'gargoyle' : e.stared > GARGOYLE_CRACK_MS ? 'gargoyleCracked' : 'gargoyleStone');
        this.stand(e.img, e.windup > 0 ? 3 : e.stepping ? Math.abs(Math.sin(t / 60)) * 1.5 : 0);
        e.img.setAngle(e.windup > 0 ? (e.img.flipX ? 1 : -1) * 10 + Math.sin(t / 40) * 2 : 0);
        continue;
      }
      if (e.kind === 'rat') continue; // turns on its side to run up and down
      if (e.kind === 'ghost') this.stand(e.img, Math.sin(t / 420) * 1.2);
      else {
        const pace = e.kind === 'ogre' ? 150 : 85;
        this.stand(e.img, e.stepping ? Math.abs(Math.sin(t / pace)) * 1.2 : 0);
        // An ogre's and a rogue's angle belong to their attacks.
        if (e.kind !== 'ogre' && e.kind !== 'rogue') e.img.setAngle(e.stepping ? Math.sin(t / pace) * 4 : 0);
      }
    }
    if (this.lampGlow && this.lampThief) this.lampGlow.setPosition(this.lampThief.img.x, this.lampThief.img.y).setAlpha(0.55 + Math.sin(time / 160) * 0.12);
    for (const f of this.fakes.values()) f.setTexture((time + f.x * 13) % DOOR_LOOK_MS < DOOR_EYES_MS ? 'falseDoorEyes' : 'falseDoor');
    for (const [npc, name, every] of [[this.trader, 'trader', 4100], [this.outcast, 'outcast', 2900], [this.smith, 'smith', 3500], [this.twins, this.fuser.key, 3100]] as const) {
      if (!npc) continue;
      const key = time % every < 130 ? blinkKey(name) : name;
      if (npc.texture.key !== key) npc.setTexture(key);
      this.stand(npc, 0);
    }
  }

  // ---- How movement feels (looks only) ----

  // Leans and stretches the hero along the glide.
  private leanInto(d: Dir) {
    const side = d === 'E' || d === 'W';
    this.strikePose(side ? 1.12 : 0.9, side ? 0.92 : 1.12, d === 'E' ? 9 : d === 'W' ? -9 : 0, 70, 'Sine.easeOut');
  }

  // Stands back up, squashed flat for a moment if a wall stopped you.
  private land(d: Dir, hitWall: boolean) {
    if (hitWall) {
      const s = this.spriteScale();
      const side = d === 'E' || d === 'W';
      this.pose?.stop();
      this.player.setScale(s * (side ? 0.74 : 1.2), s * (side ? 1.16 : 0.74)).setAngle(0);
      this.dust(OPPOSITE[d], 4);
    }
    this.strikePose(1, 1, 0, hitWall ? 190 : 110, hitWall ? 'Back.easeOut' : 'Sine.easeOut');
  }

  private strikePose(sx: number, sy: number, angle: number, duration: number, ease: string) {
    this.pose?.stop();
    const s = this.spriteScale();
    this.pose = this.tweens.add({ targets: this.player, scaleX: s * sx, scaleY: s * sy, angle, duration, ease });
  }

  // A swipe into the wall beside you: lean against it and bounce back.
  private bumpWall(d: Dir) {
    this.settle();
    const { x, y } = this.player;
    this.nudge = this.tweens.add({ targets: this.player, x: x + DELTA[d][0] * this.cell * 0.12, y: y + DELTA[d][1] * this.cell * 0.12, duration: 45, yoyo: true, ease: 'Sine.easeOut' });
  }

  // The Spring heel: the second swipe in a row into the same wall breaks it, once a floor. Never the outer wall, nor a gate.
  private springs(d: Dir) {
    const [x, y] = [this.px, this.py];
    if (!this.relics.includes('heel') || this.heelUsed || this.open[y][x].has(d) || !this.inBounds(x + DELTA[d][0], y + DELTA[d][1])) return false;
    const { text } = relicInfo('heel');
    this.bumpWall(d);
    if (this.heelAt !== `${x},${y},${d}`) {
      this.heelAt = `${x},${y},${d}`;
      play('bump');
      this.flashHint('Again, and this wall breaks', text);
      return true;
    }
    this.heelUsed = true;
    this.breakWalls([{ x, y, d }]);
    hitStop(this, 40);
    shake(this, 140, 0.008);
    this.updateFog(x, y);
    this.flashHint('Spring heel! Ready again on the next floor', text, 2000);
    return true;
  }

  // The Old compass: a small needle beside you, pointing straight at the exit.
  private tickNeedle(time: number) {
    if (this.compassLeft <= 0 || this.done) {
      this.needle?.destroy();
      this.needle = undefined;
      return;
    }
    const g = (this.needle ??= this.add.graphics().setDepth(DEPTH_PLAYER + 0.5));
    const to = this.cellCenter(this.goalX, this.goalY);
    const angle = Math.atan2(to.y - this.player.y, to.x - this.player.x);
    const c = this.cell;
    g.clear().setPosition(this.player.x + Math.cos(angle) * c * 0.95, this.player.y + Math.sin(angle) * c * 0.95).setRotation(angle);
    g.setAlpha(0.8 + Math.sin(time / 200) * 0.2);
    g.fillStyle(0x14101f, 1).fillTriangle(-c * 0.3, -c * 0.28, -c * 0.3, c * 0.28, c * 0.42, 0);
    g.fillStyle(relicInfo('compass').color, 1).fillTriangle(-c * 0.22, -c * 0.17, -c * 0.22, c * 0.17, c * 0.28, 0);
  }

  // Ends a bump early, so a quick next move starts from the middle of the cell.
  private settle() {
    if (!this.nudge?.isPlaying()) return;
    this.nudge.stop();
    const c = this.cellCenter(this.px, this.py);
    this.player.setPosition(c.x, c.y);
  }

  // Dust kicked up at your feet, drifting away from the way you're heading.
  private dust(d: Dir, count: number) {
    const { cell, player } = this;
    for (let i = 0; i < count; i++) {
      const puff = this.add.circle(player.x + (Math.random() - 0.5) * cell * 0.4, player.y + cell * 0.3, cell * (0.05 + Math.random() * 0.05), this.theme.capLight, 0.45).setDepth(DEPTH_FX);
      this.tweens.add({
        targets: puff,
        x: puff.x - DELTA[d][0] * cell * (0.2 + Math.random() * 0.3) + (Math.random() - 0.5) * cell * 0.2,
        y: puff.y - DELTA[d][1] * cell * 0.25 - cell * Math.random() * 0.15,
        scale: 1.9,
        alpha: 0,
        duration: 260 + Math.random() * 120,
        ease: 'Cubic.easeOut',
        onComplete: () => puff.destroy(),
      });
    }
  }

  // Sand or water thrown up by whoever wades through it: grains that hop to both sides and fall back.
  private kickSand(at: { x: number; y: number }, count: number, splash = this.is('flood')) {
    const { cell } = this;
    for (let i = 0; i < count; i++) {
      const size = cell * (0.12 + Math.random() * 0.06);
      const grain = this.add.rectangle(at.x, at.y + cell * 0.32, size, size, (splash ? SPLASH_COLORS : SAND_COLORS)[i % 3]).setDepth(DEPTH_FX);
      const [side, ms] = [(i % 2 ? 1 : -1) * (0.3 + Math.random() * 0.35), 260 + Math.random() * 120];
      this.tweens.add({ targets: grain, x: grain.x + side * cell, alpha: { from: 1, to: 0.3 }, duration: ms, onComplete: () => grain.destroy() });
      this.tweens.add({ targets: grain, y: grain.y - cell * (0.3 + Math.random() * 0.3), duration: ms / 2, yoyo: true, ease: 'Quad.easeOut' });
    }
  }

  // Embers rise off your torch, and off one torch or fire in sight at a time. Those out of sight stay dark, so they give nothing away.
  private tickEmbers(delta: number) {
    this.emberWait -= delta;
    if (this.emberWait > 0) return;
    this.emberWait = EMBER_MS;
    const lit = [...[...this.torches].map(([key, img]) => ({ key, img })), ...[...this.fires].map(([key, f]) => ({ key, img: f.img })), ...[...this.vents].filter(([, v]) => v.flame.visible).map(([key, v]) => ({ key, img: v.flame }))].filter((o) => this.sight.has(o.key));
    if (lit.length) {
      const { img } = Phaser.Utils.Array.GetRandom(lit) as (typeof lit)[number];
      this.ember(img.x, img.y);
    }
    if (this.torchLeft > 0 && Math.random() < 0.6) this.ember(this.player.x, this.player.y);
  }

  private ember(x: number, y: number) {
    const { cell } = this;
    const size = Math.max(3, cell * 0.06);
    const e = this.add.rectangle(x + (Math.random() - 0.5) * cell * 0.5, y - cell * 0.1, size, size, Phaser.Utils.Array.GetRandom([0xffb627, 0xff7b29, 0xfff3a0]) as number).setDepth(DEPTH_FX);
    this.tweens.add({ targets: e, x: e.x + (Math.random() - 0.5) * cell * 0.3, y: e.y - cell * (0.4 + Math.random() * 0.35), alpha: 0, duration: 450 + Math.random() * 250, onComplete: () => e.destroy() });
  }

  // Chunks of a broken wall: thrown out both sides, then they drop.
  private rubble(x: number, y: number, way: Dir) {
    const { cell } = this;
    for (let i = 0; i < 12; i++) {
      const a = Phaser.Math.DegToRad(DIR_ANGLE[i % 3 ? way : OPPOSITE[way]] + (Math.random() - 0.5) * 120);
      const far = cell * (0.35 + Math.random() * 0.7);
      const w = cell * (0.08 + Math.random() * 0.1);
      const chunk = this.add.rectangle(x, y, w, w * 0.75, Phaser.Utils.Array.GetRandom([this.theme.capLight, this.theme.cap, this.theme.brick]) as number).setDepth(DEPTH_FX);
      const land = { x: x + Math.cos(a) * far, y: y + Math.sin(a) * far };
      this.tweens.add({ targets: chunk, x: land.x, angle: Math.random() * 360 - 180, duration: 420 });
      this.tweens.add({ targets: chunk, y: land.y - cell * 0.25, duration: 170, ease: 'Sine.easeOut' });
      this.tweens.add({ targets: chunk, y: land.y + cell * 0.15, delay: 170, duration: 250, ease: 'Bounce.easeOut' });
      this.tweens.add({ targets: chunk, alpha: 0, delay: 420, duration: 260, onComplete: () => chunk.destroy() });
    }
  }

  // A fading copy of the hero.
  private afterimage(x: number, y: number, alpha = 0.28, ms = 200) {
    const { player } = this;
    const ghost = this.add.image(x, y, player.texture.key).setScale(player.scaleX, player.scaleY).setAngle(player.angle).setFlipX(player.flipX).setTint(0xb388ff).setAlpha(alpha).setDepth(DEPTH_FX);
    this.tweens.add({ targets: ghost, alpha: 0, duration: ms, onComplete: () => ghost.destroy() });
  }

  private isTap(p: Phaser.Input.Pointer) {
    return !this.swipes.swiped(p) && Phaser.Math.Distance.Between(p.downX, p.downY, p.upX, p.upY) < SWIPE;
  }

  private inBounds(x: number, y: number) {
    return x >= 0 && y >= 0 && x < this.cols && y < this.rows;
  }

  // You swiped, or pressed an arrow. It's made at once, or as soon as you've stopped; the latest wins. `down` says whether the finger or key still is.
  private onSwipe(d: Dir, down: () => boolean) {
    if (this.meeting) {
      if (this.early) this.kept = d;
      return;
    }
    if (this.paused || this.done || this.chill > 0) return;
    this.hold = { ms: 0, down };
    if (this.moving || this.recalling) this.kept = d;
    else this.swipe(d);
  }

  // A swipe casts the armed spell that way, otherwise it moves you.
  private swipe(d: Dir) {
    if (this.paused || this.moving || this.done || this.chill > 0) return;
    this.facing = d;
    this.stride = null;
    if (this.pickingOrb) {
      this.stopPicking();
      this.refreshSpellBar();
    }
    const s = this.armed;
    if (!s) {
      this.slide(d);
      return;
    }
    this.hold = null; // one swipe, one cast
    const had = this.spends;
    if (s === 'blast') this.castBlast(d);
    else if (s === 'blink') this.castBlink(d);
    else if (s === 'lightning' && this.fused('firestorm')) this.castFirestorm(d);
    else if (s === 'lightning') this.castLightning(d);
    else if (s === 'gust' && this.fused('backdraft')) this.castBackdraft([d]);
    else if (s === 'gust') this.castGust([d]);
    else if (s === 'tame') this.castTame(d);
    else if (s === 'swap') this.castSwap(d);
    else if (s === 'flare') this.castFlare(d);
    else this.castBanish(d);
    if (this.spends === had) play('deny');
  }

  // ---- Spell charges ----

  // Orbs grant a random spell you aren't full on, most often an empty one. 3 per level, 4 from level 4, 5 from level 8,
  // and 8 in the big mazes of deep runs.
  // Never within 3 steps of the start, on the goal, an enemy or a torch.
  private spawnOrbs() {
    const count = Math.max(Math.min(3 + Math.floor(this.level / 4), 5), Math.round((this.cols * this.rows) / ORB_CELLS));
    const cells: [number, number][] = [];
    for (const [key, d] of this.walkDistances(this.startX, this.startY, Infinity)) {
      const [x, y] = key.split(',').map(Number);
      if (d < 3 || this.isDoor(x, y) || this.isNpc(x, y) || this.glasses.has(key) || this.taken(x, y) || this.torches.has(key)) continue;
      cells.push([x, y]);
    }
    shuffle(cells, this.dice('orbs'));
    const s = this.spriteScale();
    for (const [x, y] of cells.slice(0, this.relics.includes('twin') ? Math.ceil(count / 2) : count)) {
      const c = this.cellCenter(x, y);
      const light = this.halo(c.x, c.y, 0xb06bff);
      const o = this.add.image(c.x, c.y, 'orb').setScale(s);
      this.halos.push({ of: o, light, alpha: 0.5 });
      this.tweens.add({ targets: o, y: c.y - this.cell * 0.08, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut', delay: Math.random() * 700 });
      this.orbs.set(`${x},${y}`, o);
    }
  }

  // The spells with room for a charge, and one of them at random, most often an empty one.
  private roomy() {
    return this.spells.filter((k) => this.charges[k.key] < this.cap(k.key)).map((k) => ({ ...lookOf(k), key: k.key, weight: spellInfo(k.key).weight }));
  }

  private drawSpell<T extends { key: Spell; weight: number }>(from: T[]): T {
    return Phaser.Utils.Array.GetRandom(from.flatMap((o) => Array<T>(o.weight * (this.charges[o.key] === 0 ? EMPTY_PULL : 1)).fill(o)));
  }

  // If every spell is full, the orb stays put for later.
  private takeOrb(key: string) {
    const o = this.orbs.get(key);
    if (!o) return;
    const open = this.roomy();
    if (!open.length) {
      this.flashHint('Spells full', '#8f7cb3');
      return;
    }
    const sp = this.drawSpell(open);
    // With the Twin orb a second spell gets one too, if another has room.
    const rest = this.relics.includes('twin') ? open.filter((k) => k.key !== sp.key) : [];
    const other = rest.length ? this.drawSpell(rest) : null;
    this.charges[sp.key]++;
    if (other) this.charges[other.key]++;
    play('orb');
    this.orbs.delete(key);
    this.tweens.killTweensOf(o);
    this.tweens.add({ targets: o, alpha: 0, scale: o.scale * 1.5, duration: 240, onComplete: () => o.destroy() });
    this.burst(o.x, o.y, [sp.color, 0xf3e8ff], 8);
    this.floatText(o.x, o.y, `+1 ${sp.name}`, sp.text);
    if (other) this.floatText(o.x, o.y - this.cell * 0.4, `+1 ${other.name}`, other.text);
    this.refreshSpellBar();
    this.chargeSparks(o.x, o.y, sp.key);
    if (other) this.chargeSparks(o.x, o.y, other.key);
  }

  // Sparks that fly to the spell's button, which swells as they land.
  private chargeSparks(x: number, y: number, s: Spell) {
    const box = this.spellUi.get(s)?.box;
    if (!box) return;
    for (let i = 0; i < 4; i++) {
      const spark = this.add.circle(x, y, 9, this.lookOf(s).color).setStrokeStyle(3, 0xf3e8ff).setDepth(DEPTH_FLY);
      flyTo(this, spark, box.x, box.y, i * 50, i === 0 ? () => pop(this, box, 1.12) : undefined);
    }
  }

  private floatText(x: number, y: number, msg: string, color: string) {
    const t = this.add.text(x, y - this.cell * 0.4, msg, { fontFamily: READ_FONT, fontSize: '28px', color, fontStyle: 'bold', stroke: '#14101f', strokeThickness: 5 })
      .setOrigin(0.5)
      .setDepth(DEPTH_PLAYER + 1);
    this.tweens.add({ targets: t, y: t.y - this.cell * 0.8, alpha: 0, duration: 900, ease: 'Cubic.easeOut', onComplete: () => t.destroy() });
  }

  // Names the pair of spells that just worked together.
  private floatPair(key: ComboKey, at: { x: number; y: number }) {
    const { name, text } = comboInfo(key);
    this.floatText(at.x, at.y - this.cell * 0.4, `${name}!`, text);
  }

  // ---- Spell bar ----

  private buildSpellBar() {
    this.hintText = this.add.text(360, BAR_Y - 76, '', { fontFamily: READ_FONT, fontSize: '24px', color: '#e9d8ff', align: 'center' }).setOrigin(0.5).setDepth(DEPTH_HUD);
    this.buildSpellButtons();
  }

  // One button per spell you hold, spread across the bar; rebuilt when a level-up changes them.
  private buildSpellButtons() {
    for (const ui of this.spellUi.values()) ui.box.destroy();
    this.spellUi.clear();
    this.fitBeast();
    const slot = 720 / Math.max(4, this.spells.length);
    const w = slot - 10;
    const h = 116;
    this.spells.forEach((k, i) => {
      const { key, rank } = k;
      const sp = lookOf(k);
      const bg = frame(this, 0, 0, w, h, sp.color, STONE);
      const icon = this.add.image(-w * 0.21, -25, sp.icon).setScale(w < 130 ? 2.6 : 3);
      const rankText = this.add.text(w * 0.2, -25, `Rank\n${rank}`, { fontFamily: READ_FONT, fontSize: '18px', color: '#cbbbe8', align: 'center' }).setOrigin(0.5);
      const name = this.add.text(0, 15, sp.name, { fontFamily: READ_FONT, fontSize: w < 130 ? '24px' : '28px', color: sp.text, fontStyle: 'bold' }).setOrigin(0.5);
      name.setScale(Math.min(1, (w - 14) / name.width));
      const pips = this.add.graphics();
      bg.setInteractive({ useHandCursor: true });
      bg.on('pointerup', (p: Phaser.Input.Pointer) => {
        if (this.isTap(p)) this.tapSpell(key);
      });
      const mark = this.halves(key).flatMap((s) => this.carved[s] ?? []).map((rune, j) => this.add.image(-w / 2 + 14 + j * 24, -h / 2 + 10, runeInfo(rune).icon).setScale(2));
      const box = this.add.container(360 + (i - (this.spells.length - 1) / 2) * slot, BAR_Y, [bg, icon, name, pips, rankText, ...mark]).setDepth(DEPTH_HUD);
      this.spellUi.set(key, { bg, pips, box, rank: rankText });
    });
    this.refreshSpellBar();
  }

  // Blast, Blink, Banish, Lightning, Gust, Tame, Swap and Flare arm on tap and fire on the next swipe; tap again to cancel. The rest cast on tap.
  private tapSpell(s: Spell) {
    if (this.paused || this.done || this.chill > 0) return;
    if (this.pickingOrb) {
      this.useOrb(s);
      return;
    }
    // True Sight's strike is paid for too.
    if (this.judging && this.fusionOn(s) === 'trueSight') {
      this.armed = this.armed === s ? null : s;
      this.forget(); // a swipe made before this wasn't meant for it
      play('tap');
      this.refreshSpellBar();
      return;
    }
    // The mark is already paid for, so jumping back needs no charge.
    if (this.jumps(s) && this.mark) {
      this.armed = null;
      this.jumpBack();
      this.refreshSpellBar();
      return;
    }
    if (this.charges[s] === 0 && !this.free(s)) {
      play('deny');
      const box = this.spellUi.get(s)!.box;
      this.tweens.add({ targets: box, x: box.x + 8, duration: 40, yoyo: true, repeat: 2 });
      this.flashHint('No charges. Find a glowing orb', '#8f7cb3');
      return;
    }
    // Bait and Switch: a second tap. Mid-glide it waits until you stop, still armed.
    if (this.armed === s && this.baits(s)) {
      if (this.moving) {
        this.blowing = s;
        this.forget();
      } else this.switchPlaces();
      this.refreshSpellBar();
      return;
    }
    const fusion = this.fusionOn(s);
    // The Tempest trio blows every way, so there's nothing to aim. What it throws would meet you mid-glide, so it waits until you stop.
    const sweeps = this.halves(s).includes('gust') && fusion !== 'landslide' && trioed(this.spells, 'tempest');
    if ((sweeps || fusion === 'landslide') && this.moving) {
      this.armed = null;
      this.blowing = s;
      this.forget();
    } else if (sweeps) {
      this.armed = null;
      const had = this.spends;
      if (fusion === 'backdraft') this.castBackdraft(EVERY_WAY);
      else this.castGust(EVERY_WAY);
      if (this.spends === had) play('deny');
    } else if (fusion ? fusionInfo(fusion).cast === 'swipe' : s === 'blast' || s === 'blink' || s === 'banish' || s === 'lightning' || s === 'gust' || s === 'tame' || s === 'swap' || s === 'flare') {
      this.armed = this.armed === s ? null : s;
      this.forget(); // a swipe made before this wasn't meant for it
      play('tap');
    } else if (fusion) {
      this.armed = null;
      const had = this.spends;
      if (fusion === 'bristle') this.castBristle();
      else if (fusion === 'siphon') this.castSiphon();
      else if (fusion === 'trueSight') this.castReveal();
      else if (fusion === 'landslide') this.castLandslide();
      else if (fusion === 'daybreak') this.castDaybreak();
      else if (fusion === 'lightningRod') this.castDecoy();
      else if (fusion === 'homeward') this.castHomeward();
      else if (fusion === 'witchlight') this.castWitchlight();
      else if (fusion === 'permafrost') this.castPermafrost();
      else this.castRecall();
      if (this.spends === had) play('deny');
    } else {
      this.armed = null;
      const had = this.spends;
      if (s === 'reveal') this.castReveal();
      else if (s === 'freeze') this.castFreeze();
      else if (s === 'ward') this.castWard();
      else if (s === 'ember') this.castEmber();
      else if (s === 'drain') this.castDrain();
      else if (s === 'thorns') this.castThorns();
      else if (s === 'decoy') this.castDecoy();
      else if (s === 'recall') this.castRecall();
      else if (s === 'quake') this.castQuake();
      else this.castHex();
      if (this.spends === had) play('deny');
    }
    this.refreshSpellBar();
  }

  // Whether this button leaves a mark to jump back to.
  private jumps(s: Spell) {
    return this.halves(s).includes('recall');
  }

  private refreshSpellBar() {
    for (const k of this.spells) {
      const { key } = k;
      const sp = lookOf(k);
      const ui = this.spellUi.get(key);
      if (!ui) continue;
      const n = this.charges[key];
      const marked = (this.jumps(key) && !!this.mark) || (this.judging && k.with === 'reveal'); // ready to jump or strike, even with no charges
      const armed = this.armed === key || marked;
      const free = this.free(key);
      // A row of small gems, lit for each charge.
      const cap = this.cap(key);
      const gap = cap > 5 ? 12 : 18; // Deep well's two extra have to squeeze in
      const w = cap > 5 ? 6 : 10;
      ui.pips.clear();
      for (let i = 0; i < cap; i++) {
        const x = (i - (cap - 1) / 2) * gap;
        ui.pips.fillStyle(0x0b0813).fillRect(x - w / 2 - 2, 31, w + 4, 14);
        ui.pips.fillStyle(i < n ? sp.color : blend(sp.dark, 0x0b0813, 0.3)).fillRect(x - w / 2, 33, w, 10);
        if (i < n) ui.pips.fillStyle(0xffffff, 0.75).fillRect(x - w / 2, 33, 4, 4);
      }
      ui.bg.look({ fill: armed ? sp.dark : STONE, heavy: armed });
      ui.box.setAlpha(this.pickingOrb ? (n < this.cap(key) ? 1 : 0.3) : n > 0 || marked || free ? 1 : 0.45);
      // A rune says when the next cast is free, or how near Echo is to one.
      const giver = this.halves(key).find((s) => freeCast(this.carved, this.casts, this.castHere.get(key) ?? 0, s));
      const echo = this.halves(key).find((s) => runeOn(this.carved, s, 'echo'));
      if (giver) ui.rank.setText('Next\nfree').setColor(runeInfo(this.carved[giver]!).text);
      else if (this.freeFirst) ui.rank.setText('Next\nfree').setColor(heroInfo(this.hero).text);
      else if (echo) ui.rank.setText(`Echo\n${this.casts[echo] ?? 0}/${runeOn(this.carved, echo, 'echo')!.echo - 1}`).setColor(runeInfo('echo').text);
      else ui.rank.setText(k.with && k.rank >= MAX_RANK ? 'Fused' : `Rank\n${this.channelReady() ? MAX_RANK : k.rank}`).setColor(k.with ? sp.text : '#cbbbe8');
    }
    if (!this.hintTimer) this.showArmedHint();
  }

  private showArmedHint() {
    if (this.pickingOrb) {
      this.hintText.setText('Tap a spell to charge it · tap the orb to cancel').setColor('#d9a6ff');
      return;
    }
    const sp = this.armed && this.lookOf(this.armed);
    if (sp && this.baits(this.armed!)) {
      this.hintText.setText('Swipe to aim · tap again to trade with your decoy').setColor(sp.text);
      return;
    }
    this.hintText.setText(sp ? `Swipe to aim ${sp.name} · tap it again to cancel` : '').setColor(sp ? sp.text : '#e9d8ff');
  }

  // A short message in the hint line, then back to the armed hint.
  private flashHint(msg: string, color: string, ms = 1400) {
    this.hintTimer?.remove();
    // A third line goes above the others, clear of the spell buttons.
    this.hintText.setText(msg).setColor(color).setOrigin(0.5, msg.split('\n').length > 2 ? 2 / 3 : 0.5);
    this.hintTimer = this.time.delayedCall(ms, () => {
      this.hintText.setOrigin(0.5);
      this.hintTimer = undefined;
      this.showArmedHint();
    });
  }

  // The next cast of this spell costs no charge, thanks to its rune or to Sitka.
  private free(s: Spell) {
    return this.freeFirst || this.halves(s).some((h) => freeCast(this.carved, this.casts, this.castHere.get(this.main(s)) ?? 0, h));
  }

  // Every cast that does something goes through here, so this is also where the runes work.
  private spend(s: Spell) {
    const main = this.main(s);
    const halves = this.halves(s); // a fused spell sounds like both, and has the runes of both
    const giver = halves.find((h) => freeCast(this.carved, this.casts, this.castHere.get(main) ?? 0, h));
    // A rune that would have made it free anyway leaves Sitka's own for the next.
    const gift = !giver && this.freeFirst;
    const peak = this.channelReady();
    const spared = peak && this.trained('channel', 3);
    if (gift) this.freeFirst = false;
    else if (!giver && !spared) this.charges[main]--;
    if (this.calling.key === 'channel') {
      this.calling.n = peak ? 0 : this.calling.n + 1;
      this.channelled = peak ? { spell: main, until: this.time.now + CHANNEL_MS } : null;
      if (peak) this.floatText(this.player.x, this.player.y - this.cell * 0.4, 'Full power!', callingInfo('channel').text);
      this.layoutTimers();
    }
    this.spends++;
    if (this.calling.key === 'duel') this.setStreak(0);
    countCastIn(this.log, main, false);
    this.castHere.set(main, (this.castHere.get(main) ?? 0) + 1);
    for (const h of halves) {
      this.casts = countCast(this.carved, this.casts, h);
      play(h);
    }
    if (giver) {
      const rune = runeInfo(this.carved[giver]!);
      play('runeGlow');
      this.floatText(this.player.x, this.player.y, `${rune.name}: free!`, rune.text);
    } else if (gift) {
      play('runeGlow');
      this.floatText(this.player.x, this.player.y, 'Free!', heroInfo(this.hero).text);
    }
    const shelter = Math.max(...halves.map((h) => runeOn(this.carved, h, 'shelter')?.shelterMs ?? 0));
    if (shelter) {
      this.shelterUntil = this.time.now + shelter;
      this.invulnUntil = Math.max(this.invulnUntil, this.shelterUntil);
    }
    this.armed = null;
    this.refreshSpellBar();
  }

  // ---- Spells ----

  // The Avalanche trio: breaking one frozen enemy shatters every other one in sight.
  private avalanche(from: Enemy, fallen: Set<Enemy>, by: Spell) {
    return this.sweep('avalanche', from, fallen, (e) => e.frozen > 0, (e, wait) => {
      e.frozen = Math.max(e.frozen, wait + 200); // it can't thaw before its turn
    }, (e) => {
      play('shatter');
      this.burst(e.img.x, e.img.y, [0x8ab4ff, 0xe3f0ff, 0xffffff], 16);
      this.killEnemy(e, null, by);
    });
  }

  // The Reaper trio: banishing one hexed enemy destroys every other one in sight, for good.
  private reap(from: Enemy, fallen: Set<Enemy>) {
    return this.sweep('reaper', from, fallen, (e) => e.hexed > 0, (e, wait) => {
      e.hexed = Math.max(e.hexed, wait + 200);
    }, (e) => {
      e.banished = true;
      play('banish');
      this.burst(e.img.x, e.img.y, [0xff5fa2, 0xffe0ee, 0xcfd3e6], 16);
      this.killEnemy(e, null, 'banish');
    });
  }

  // What those two share: fells every enemy in sight that `fits`, one after another, nearest to `from` first.
  // `fallen` holds the ones this cast already accounts for, and gets the new ones. Says whether there were any.
  private sweep(key: TrioKey, from: Enemy, fallen: Set<Enemy>, fits: (e: Enemy) => boolean, hold: (e: Enemy, wait: number) => void, fell: (e: Enemy) => void) {
    if (!trioed(this.spells, key)) return false;
    fallen.add(from);
    const { x, y } = from.img;
    const far = (e: Enemy) => Phaser.Math.Distance.Between(x, y, e.img.x, e.img.y);
    const rest = this.enemies.filter((e) => !fallen.has(e) && !e.dead && !e.banished && fits(e) && this.enemyInSight(e)).sort((a, b) => far(a) - far(b));
    if (!rest.length) return false;
    this.floatPair(key, from.img);
    const color = Phaser.Display.Color.HexStringToColor(trioInfo(key).text).color;
    const ring = this.add.circle(x, y, this.cell * 0.4, color, 0.2).setStrokeStyle(4, 0xffffff).setDepth(DEPTH_FX);
    this.tweens.add({ targets: ring, scale: 8, alpha: 0, duration: 420, ease: 'Cubic.easeOut', onComplete: () => ring.destroy() });
    shake(this, 220, 0.01);
    rest.forEach((e, i) => {
      fallen.add(e);
      const wait = SWEEP_MS * (i + 1);
      hold(e, wait);
      this.time.delayedCall(wait, () => {
        if (!e.dead && !e.banished && !this.done) fell(e);
      });
    });
    return true;
  }

  // The Wildfire trio: fire bursts out around you, though never under you.
  private wildfire() {
    if (!trioed(this.spells, 'wildfire')) return;
    play('burn');
    for (const key of this.walkDistances(this.px, this.py, WILDFIRE_REACH).keys()) {
      const [x, y] = key.split(',').map(Number);
      if ((x === this.px && y === this.py) || this.isNpc(x, y) || this.isDoor(x, y) || this.glasses.has(key)) continue;
      this.ignite(x, y);
      const c = this.cellCenter(x, y);
      this.burst(c.x, c.y, [0xffb627, 0xff7b29, 0xfff6c2], 6);
    }
    shake(this, 180, 0.008);
    this.floatPair('wildfire', { x: this.player.x, y: this.player.y - this.cell }); // clear of "Blocked!"
  }

  // A bolt flies down the corridor and breaks the first wall it hits, then flies on if its rank lets it break more.
  // The outer wall can't break (no charge spent if that's the first one).
  // With the Shatter pair it also destroys every frozen enemy on its way, even with no wall to break. Gargoyles need no pair.
  private castBlast(d: Dir) {
    const stops: { x: number; y: number; nx: number; ny: number; wall: boolean }[] = [];
    const iced: Enemy[] = [];
    // Fused with Freeze, it ices everything in sight first, and whatever it flies through, seen or not.
    const icy = this.fused('shatter');
    const cold = icy ? this.enemies.filter((e) => this.enemyInSight(e)) : [];
    const pass = (cx: number, cy: number) => {
      const shatters = paired(this.spells, 'shatter');
      const e = this.enemies.find((o) => !o.dead && !o.banished && (icy || (shatters && o.frozen > 0) || o.kind === 'gargoyle') && !iced.includes(o) && ((o.x === cx && o.y === cy) || (o.stepping && o.fx === cx && o.fy === cy)));
      if (e) iced.push(e);
    };
    let x = this.px;
    let y = this.py;
    while (stops.length < this.power('blast')) {
      const before = iced.length;
      while (this.open[y][x].has(d) && !(this.gates.length && this.gateAt(x, y, d))) {
        x += DELTA[d][0];
        y += DELTA[d][1];
        pass(x, y);
      }
      const nx = x + DELTA[d][0];
      const ny = y + DELTA[d][1];
      if (!this.inBounds(nx, ny)) {
        if (iced.length > before) stops.push({ x, y, nx, ny, wall: false }); // nothing to break, but something to hit on the way
        break;
      }
      stops.push({ x, y, nx, ny, wall: true });
      x = nx;
      y = ny;
      if (stops.length < this.power('blast')) pass(x, y);
    }
    if (!stops.length && !cold.length) {
      this.flashHint('The outer wall is too strong', '#ff8a5c');
      return;
    }
    this.spend('blast');
    if (icy) this.iceOver([...new Set([...cold, ...iced])]);
    if (!stops.length) return;
    this.moving = true;
    const bolt = this.add.circle(this.player.x, this.player.y, this.cell * (icy ? 0.22 : 0.16), icy ? 0x9fd8ff : 0xff6b35).setStrokeStyle(3, 0xfff3a0).setDepth(DEPTH_FX);
    const fallen = new Set<Enemy>();
    const struck = new Set<Enemy>(); // hit once each: a champion can outlive it, without its shield
    const shatter = (all: boolean) => {
      for (const e of iced) {
        if (e.dead || struck.has(e) || (!all && Phaser.Math.Distance.Between(bolt.x, bolt.y, e.img.x, e.img.y) > this.cell * 0.6)) continue;
        struck.add(e);
        if (e.frozen <= 0 || !paired(this.spells, 'shatter')) {
          this.killEnemy(e, d, 'blast'); // a gargoyle, blown to bits
          continue;
        }
        play('shatter');
        this.burst(e.img.x, e.img.y, [0x8ab4ff, 0xe3f0ff, 0xffffff], 16, d);
        const swept = fallen.has(e); // already part of an avalanche
        if (!this.avalanche(e, fallen, 'blast') && !swept) this.floatPair('shatter', e.img);
        if (icy) this.throwShards(e, struck);
        this.killEnemy(e, d, 'blast');
      }
    };
    const end = () => {
      shatter(true);
      bolt.destroy();
      this.moving = false;
    };
    const fly = (i: number) => {
      const wall = stops[i];
      const c = this.cellCenter(wall.x, wall.y);
      const hit = { x: c.x + (DELTA[d][0] * this.cell) / 2, y: c.y + (DELTA[d][1] * this.cell) / 2 };
      const cells = (Math.abs(hit.x - bolt.x) + Math.abs(hit.y - bolt.y)) / this.cell;
      this.tweens.add({
        targets: bolt,
        x: hit.x,
        y: hit.y,
        duration: 70 + cells * 40,
        onUpdate: () => shatter(false),
        onComplete: () => {
          if (!wall.wall) {
            end();
            return;
          }
          this.breakWalls([{ x: wall.x, y: wall.y, d }]);
          hitStop(this, 40);
          shake(this, 140, 0.008);
          this.updateFog(this.px, this.py);
          if (i < stops.length - 1) fly(i + 1);
          else end();
        },
      });
    };
    fly(0);
  }

  // Opens these walls, each a cell and a side.
  private breakWalls(walls: { x: number; y: number; d: Dir }[]) {
    if (!walls.length) return;
    play('wallBreak');
    for (const { x, y, d } of walls) {
      const nx = x + DELTA[d][0];
      const ny = y + DELTA[d][1];
      this.open[y][x].add(d);
      this.open[ny][nx].add(OPPOSITE[d]);
      this.breakFading(x, y, d);
      this.breakGate(x, y, d);
      this.breakSlit(x, y, d);
      this.breakSlit(nx, ny, OPPOSITE[d]);
      this.breakWallTorch(x, y, d);
      this.breakWallTorch(nx, ny, OPPOSITE[d]);
      const c = this.cellCenter(x, y);
      const hit = { x: c.x + (DELTA[d][0] * this.cell) / 2, y: c.y + (DELTA[d][1] * this.cell) / 2 };
      this.burst(hit.x, hit.y, [this.theme.capLight, 0xff6b35, 0xfff3a0], 12);
      this.rubble(hit.x, hit.y, d);
    }
    if (this.wallTorches.size || this.torchlit.size) this.spreadTorchlight();
    this.paintMaze();
    this.fog.repaint();
  }

  // Shatter, fused: the ice flies off a monster and kills what's near it. `struck` holds what this cast has hit, and gets the new ones.
  private throwShards(from: Enemy, struck: Set<Enemy>) {
    const near = this.walkDistances(from.x, from.y, SHARD_REACH);
    const { x, y } = from.img;
    for (const e of [...this.enemies]) {
      if (e === from || e.dead || e.banished || struck.has(e) || !near.has(`${e.x},${e.y}`)) continue;
      struck.add(e);
      const shard = this.add.triangle(x, y, 0, this.cell * 0.12, this.cell * 0.34, 0, 0, -this.cell * 0.12, 0xcfeaff).setStrokeStyle(2, 0xffffff).setDepth(DEPTH_FX).setRotation(Math.atan2(e.img.y - y, e.img.x - x));
      this.tweens.add({
        targets: shard,
        x: e.img.x,
        y: e.img.y,
        duration: 130,
        onComplete: () => {
          shard.destroy();
          if (e.dead || this.done) return;
          this.burst(e.img.x, e.img.y, [0x8ab4ff, 0xe3f0ff, 0xffffff], 12);
          this.fell(e, 'blast');
        },
      });
    }
  }

  // What a blast does to whatever it catches: ogres are only stunned, unless they're frozen.
  private fell(e: Enemy, by?: Spell) {
    if (e.kind === 'ogre' && e.frozen <= 0) {
      this.stun(e);
      this.floatText(e.img.x, e.img.y, 'Stunned!', '#ffe14d');
    } else this.killEnemy(e, null, by);
  }

  // Mark the exit: the door pulses through the fog, then stays faintly visible for the rest of the floor.
  // Rank 3 shows the trader too, rank 5 every orb.
  // With the True Sight pair it also shows every enemy for a while, and with Daybreak it sends a Flare every way. It can be cast again for those.
  private castReveal() {
    const sees = paired(this.spells, 'trueSight');
    const fused = this.fused('trueSight');
    const beams = new Map<string, number>();
    if (paired(this.spells, 'daybreak')) for (const d of EVERY_WAY) for (const [key, far] of this.shineDown(d)) beams.set(key, Math.min(far, beams.get(key) ?? Infinity));
    const dawns = !this.litInVain(beams);
    const strings = this.needsStrings();
    if (this.exitMarked && !fused && !dawns && !strings && (!sees || this.trueSight > 0)) {
      this.flashHint(beams.size ? 'It\'s lit already, and nobody\'s there' : sees ? 'You already see everything' : 'The exit is already marked', '#7bdff2');
      return;
    }
    this.spend('reveal');
    if (dawns) {
      play('flare');
      this.floatPair('daybreak', { x: this.player.x, y: this.player.y - (sees ? this.cell * 0.6 : 0) }); // over the other pair's name
      this.tellDazzled(this.shine(beams, spellInfo('flare').color), comboInfo('daybreak'));
    }
    if (sees) {
      this.trueSight = TRUE_SIGHT_SWIPES;
      this.layoutTimers();
      this.floatPair('trueSight', this.player);
      for (const e of this.enemies) this.showEnemy(e);
    }
    if (trioed(this.spells, 'puppeteer')) this.pullStrings(Number(sees) + Number(dawns));
    if (fused) {
      this.judging = true;
      this.flashHint('Now tap it again and swipe to strike', this.lookOf('banish').text, 2600);
      this.refreshSpellBar();
    }
    this.markExit();
  }

  /** Whether Reveal would start the Puppeteer trio's reach now. */
  private needsStrings() {
    return this.strings === 0 && trioed(this.spells, 'puppeteer');
  }

  // Swap and Tame reach through walls for a while. `names`: how many pairs have just been named over you.
  private pullStrings(names: number) {
    this.strings = STRINGS_SWIPES;
    this.layoutTimers();
    this.floatPair('puppeteer', { x: this.player.x, y: this.player.y - names * this.cell * 0.6 });
    for (const e of this.enemies) this.showEnemy(e);
  }

  private markExit() {
    if (this.exitMarked) return;
    this.exitMarked = true;
    this.door.setDepth(DEPTH_FX);
    if (this.power('reveal') >= 1) {
      this.traderSeen = true;
      for (const s of this.stalls) s.seen = true;
    }
    if (this.power('reveal') >= 2) this.orbsMarked = true;
    this.updateFog(this.px, this.py);
    const c = this.cellCenter(this.goalX, this.goalY);
    const pulses = 4;
    for (let i = 0; i < pulses; i++) {
      const ring = this.add.circle(c.x, c.y, this.cell * 0.3).setStrokeStyle(Math.max(3, this.cell * 0.07), 0x7bdff2).setDepth(DEPTH_FX).setAlpha(0);
      this.tweens.add({
        targets: ring,
        scale: { from: 0.6, to: 2.4 },
        alpha: { from: 1, to: 0 },
        duration: REVEAL_MS / pulses + 300,
        delay: (i * REVEAL_MS) / pulses,
        ease: 'Cubic.easeOut',
        onComplete: () => ring.destroy(),
      });
    }
    this.tweens.add({ targets: this.door, scale: this.spriteScale() * 1.25, duration: 220, yoyo: true, repeat: 3, ease: 'Sine.easeInOut' });
  }

  // Teleport up to 3 cells (more at higher ranks) straight, through walls. Landing works like arriving by slide.
  private castBlink(d: Dir) {
    let x = this.px;
    let y = this.py;
    // Fused with Banish, it goes on to the farthest enemy it can reach.
    const prey = this.fused('shadowstep') ? this.enemiesBeyond(d).map((e) => Math.abs(e.x - x) + Math.abs(e.y - y)).filter((far) => far <= STEP_FAR) : [];
    const reach = Math.max(this.power('blink'), ...prey);
    for (let i = 0; i < reach && this.inBounds(x + DELTA[d][0], y + DELTA[d][1]); i++) {
      x += DELTA[d][0];
      y += DELTA[d][1];
    }
    // The trader's and the Outcast's cells are taken, and so are raised spikes: land just short.
    while (this.isNpc(x, y) || this.spiked(x, y)) {
      x -= DELTA[d][0];
      y -= DELTA[d][1];
    }
    if (x === this.px && y === this.py) {
      this.flashHint('Nowhere to blink that way', '#d9a6ff');
      return;
    }
    this.spend('blink');
    this.moving = true;
    this.settle();
    this.pose?.stop();
    this.player.setAngle(0);
    this.slideDir = null; // you drop onto things rather than running into them
    const from = { x: this.px, y: this.py };
    if (d === 'W') this.player.setFlipX(true);
    if (d === 'E') this.player.setFlipX(false);
    const s = this.spriteScale();
    const colors = [0xc77dff, 0xf3e8ff, 0x9b5de5];
    this.burst(this.player.x, this.player.y, colors, 8);
    this.tweens.add({
      targets: this.player,
      alpha: 0,
      scale: s * 0.2,
      duration: 130,
      onComplete: () => {
        const c = this.cellCenter(x, y);
        // A streak from where you were to where you land.
        const was = { x: this.player.x, y: this.player.y };
        const streak = this.add.line(0, 0, was.x, was.y, c.x, c.y, 0xc77dff, 0.8).setOrigin(0).setLineWidth(this.cell * 0.09).setDepth(DEPTH_FX);
        this.tweens.add({ targets: streak, alpha: 0, duration: 320, ease: 'Cubic.easeOut', onComplete: () => streak.destroy() });
        const hops = Math.round(Math.hypot(c.x - was.x, c.y - was.y) / this.cell);
        this.player.setPosition(c.x, c.y).setScale(s);
        for (let i = 0; i < hops; i++) this.afterimage(was.x + ((c.x - was.x) * i) / hops, was.y + ((c.y - was.y) * i) / hops, 0.2 + (0.35 * i) / hops, 220 + i * 60);
        this.player.setScale(s * 0.2);
        this.px = x;
        this.py = y;
        if (paired(this.spells, 'vanish')) {
          this.leaveDecoy(from.x, from.y);
          const phantom = trioed(this.spells, 'phantom') && (!this.mark || this.mark.free);
          if (phantom) {
            this.mark?.img.destroy();
            this.placeMark(from.x, from.y, 1, true);
          }
          this.floatPair(phantom ? 'phantom' : 'vanish', this.decoy!.img);
        }
        this.burst(c.x, c.y, colors, 8);
        if (paired(this.spells, 'shadowstep')) this.cutDown(from, { x, y }, d);
        this.arriveAt(x, y);
        this.tweens.add({
          targets: this.player,
          alpha: 1,
          scale: s,
          duration: 160,
          onComplete: () => {
            const e = this.enemyMeeting(x, y, x, y);
            if (e && this.repels(e)) {
              // Back along the way you came, to the first cell you can stand in.
              let [bx, by] = [x, y];
              do {
                bx -= DELTA[d][0];
                by -= DELTA[d][1];
              } while ((bx !== from.x || by !== from.y) && (this.isNpc(bx, by) || this.spiked(bx, by) || this.enemyAt(bx, by)));
              this.bounceTo(bx, by, () => {
                this.moving = false;
                this.arriveAt(bx, by);
                if (!this.done && this.isGoal(bx, by)) this.landAtExit();
              });
              this.bumpOgre(e, false);
              return;
            }
            this.moving = false;
            if (e) this.collide(e, true); // landing on an enemy works like sliding into it
            if (!this.done && this.isGoal(x, y)) this.landAtExit();
            else if (!this.done && this.glasses.has(`${x},${y}`)) this.stepThrough();
          },
        });
      },
    });
  }

  // Shadowstep: whatever you jumped through or land on is gone for good. Fused, so is what stood right beside your way.
  private cutDown(from: { x: number; y: number }, to: { x: number; y: number }, d: Dir) {
    const cut = new Set<string>();
    const wide = this.fused('shadowstep');
    for (let { x, y } = from; x !== to.x || y !== to.y; ) {
      x += DELTA[d][0];
      y += DELTA[d][1];
      cut.add(`${x},${y}`);
      if (wide) for (const [dx, dy] of Object.values(DELTA)) cut.add(`${x + dx},${y + dy}`);
    }
    const caught = this.enemies.filter((e) => !e.dead && !e.banished && (cut.has(`${e.x},${e.y}`) || (e.stepping && cut.has(`${e.fx},${e.fy}`))));
    if (!caught.length) return;
    play('banish');
    hitStop(this, 50);
    this.floatPair('shadowstep', { x: this.player.x, y: this.player.y - this.cell * 0.6 }); // over Vanish's name
    const fallen = new Set(caught);
    for (const e of caught) {
      if (e.dead) continue;
      const at = { x: e.img.x, y: e.img.y };
      if (e.hexed > 0) this.reap(e, fallen);
      e.banished = true;
      this.burst(at.x, at.y, [0xff5fa2, 0xc77dff, 0xffffff], 14, d);
      this.killEnemy(e, d, 'blink');
    }
  }

  // Ice over every enemy in sight, stopping it mid-step. Frozen ones can be hit for free, even goblins.
  private castFreeze() {
    const targets = this.enemies.filter((e) => this.enemyInSight(e));
    if (!targets.length) {
      this.flashHint('No enemies in sight', '#8ab4ff');
      return;
    }
    this.spend('freeze');
    this.iceOver(targets);
  }

  private iceOver(targets: Enemy[]) {
    const ring = this.add.circle(this.player.x, this.player.y, this.cell * 0.4, 0x8ab4ff, 0.25).setStrokeStyle(4, 0xe3f0ff).setDepth(DEPTH_FX);
    this.tweens.add({ targets: ring, scale: 9, alpha: 0, duration: 420, ease: 'Cubic.easeOut', onComplete: () => ring.destroy() });
    this.encase(targets, this.power('freeze'));
  }

  private encase(targets: Enemy[], ms: number) {
    for (const e of targets) {
      if (e.windup > 0) this.calm(e); // the ice stops the slam
      if (e.kind === 'mage') e.img.setTexture('mage'); // or the fireball
      e.frozen = ms;
      for (const t of this.tweens.getTweensOf(e.img)) t.pause();
      e.img.setTint(0x9cc4ff);
      const size = this.cell * 0.86;
      e.ice ??= this.add.rectangle(e.img.x, e.img.y, size, size, 0x8ab4ff, 0.35).setStrokeStyle(3, 0xe3f0ff).setDepth(DEPTH_ENEMY + 0.1);
      this.burst(e.img.x, e.img.y, [0x8ab4ff, 0xe3f0ff], 6);
    }
  }

  // Permafrost, fused: ice creeps onto whatever stands next to a frozen monster, and melts when that one's does.
  private spreadIce() {
    const icy = this.enemies.filter((e) => !e.dead && !e.banished && e.frozen > 0);
    for (const from of icy) {
      const near = this.walkDistances(from.x, from.y, 1);
      const caught = this.enemies.filter((e) => !e.dead && !e.banished && !e.hidden && !e.prey && e.frozen <= 0 && e.rising <= 0 && this.time.now >= e.spared && near.has(`${e.x},${e.y}`));
      if (!caught.length) continue;
      if (caught.some((e) => e.img.visible)) play('freeze');
      this.encase(caught, from.frozen);
    }
  }

  // Quake and Freeze, fused: everything in sight and everything near, walls or no walls. Like Quake, it costs a charge even if nothing's there.
  private castPermafrost() {
    const reach = this.quakeReach();
    const caught = [...new Set([...this.shaken(reach), ...this.enemies.filter((e) => !e.dead && !e.banished && this.enemyInSight(e))])];
    const look = this.lookOf('quake');
    this.spend('quake');
    this.rumble(reach, look.color);
    this.floatText(this.player.x, this.player.y - this.cell * 0.4, `${look.name}!`, look.text);
    this.iceOver(caught);
    this.tellShaken(caught.length, 'iced');
  }

  // Runs the ice down each frame: it flickers near the end, then the enemy carries on where it stopped.
  private tickIce(e: Enemy, delta: number) {
    e.frozen -= delta;
    const flicker = e.frozen < THAW_WARN_MS && Math.floor(e.frozen / 110) % 2 === 0;
    e.ice?.setVisible(e.img.visible).setDepth(e.img.depth + 0.1).setAlpha(flicker ? 0.35 : 1);
    if (e.frozen > 0) return;
    e.frozen = 0;
    e.ice?.destroy();
    e.ice = null;
    if (e.hexed > 0) e.img.setTint(HEX_TINT);
    else e.img.clearTint();
    if (e.kind === 'goblin') e.dir = null; // it has to spot you (and wind up) again
    for (const t of this.tweens.getTweensOf(e.img)) t.resume();
  }

  // A bolt destroys the first enemy you can see down the corridor, for good (skeletons don't rise again). Higher ranks hit more.
  // Only enemies in sight count, so a free miss can't be used to scan the fog.
  private castBanish(d: Dir) {
    // Fused with Reveal, it was paid for when you looked, and no wall stops it.
    const judges = this.judging && this.fused('trueSight');
    const targets = judges ? this.enemiesBeyond(d) : this.enemiesInLine(d, this.power('banish'), this.trueSight > 0);
    if (!targets.length) {
      this.flashHint(judges ? 'Nothing stands in that line' : 'No enemy in sight that way', '#ff8fbf');
      return;
    }
    if (judges) {
      this.spends++;
      this.judging = false;
      this.armed = null;
      play('banish');
      this.refreshSpellBar();
      const far = this.cellCenter(DELTA[d][0] ? (d === 'E' ? this.cols - 1 : 0) : this.px, DELTA[d][1] ? (d === 'S' ? this.rows - 1 : 0) : this.py);
      const beam = this.add.line(0, 0, this.player.x, this.player.y, far.x, far.y, 0xd9a0ff, 0.75).setOrigin(0).setLineWidth(this.cell * 0.16).setDepth(DEPTH_FX);
      this.tweens.add({ targets: beam, alpha: 0, duration: 520, ease: 'Cubic.easeIn', onComplete: () => beam.destroy() });
      shake(this, 160, 0.008);
    } else this.spend('banish');
    this.moving = true;
    let left = targets.length;
    const fallen = new Set(targets);
    for (const e of targets) {
      e.banished = true; // stops it thinking; the pause below stops it mid-step
      for (const t of this.tweens.getTweensOf(e.img)) t.pause();
      const bolt = this.add.circle(this.player.x, this.player.y, this.cell * 0.18, 0xff5fa2).setStrokeStyle(3, 0xffe0ee).setDepth(DEPTH_FX);
      const cells = (Math.abs(e.img.x - bolt.x) + Math.abs(e.img.y - bolt.y)) / this.cell;
      this.tweens.add({
        targets: bolt,
        x: e.img.x,
        y: e.img.y,
        duration: 90 + cells * 40,
        onComplete: () => {
          bolt.destroy();
          const at = { x: e.img.x, y: e.img.y };
          if (e.hexed > 0) this.reap(e, fallen);
          this.killEnemy(e, null, 'banish');
          // A ring closes in on the spot: gone, not just knocked down.
          const ring = this.add.circle(at.x, at.y, this.cell).setStrokeStyle(4, 0xff5fa2).setDepth(DEPTH_FX);
          this.tweens.add({ targets: ring, scale: 0.05, duration: 320, ease: 'Cubic.easeIn', onComplete: () => ring.destroy() });
          if (e.dead) this.floatText(at.x, at.y, 'Banished!', '#ff8fbf');
          if (--left === 0) this.moving = false;
        },
      });
    }
  }

  // Every enemy straight that way, nearest first, walls or no walls.
  private enemiesBeyond(d: Dir) {
    const [dx, dy] = DELTA[d];
    const along = (x: number, y: number) => (dx ? (y === this.py ? (x - this.px) * dx : -1) : x === this.px ? (y - this.py) * dy : -1);
    const far = (e: Enemy) => Math.max(along(e.x, e.y), e.stepping ? along(e.fx, e.fy) : -1);
    return this.enemies.filter((e) => !e.dead && !e.banished && far(e) > 0).sort((a, b) => far(a) - far(b));
  }

  // What Swap and Tame can reach that way: the Puppeteer trio goes through walls and fog.
  private inReach(d: Dir) {
    return (this.strings > 0 ? this.enemiesBeyond(d) : this.enemiesInLine(d, Infinity)).filter((e) => !e.banished);
  }

  // The first enemies down the corridor, up to `max`. Only ones in sight count, unless you can hit them through the fog. `lit`: what Flare lit counts as well.
  private enemiesInLine(d: Dir, max: number, throughFog = false, lit = false) {
    let x = this.px;
    let y = this.py;
    const found: Enemy[] = [];
    while (found.length < max && this.open[y][x].has(d)) {
      x += DELTA[d][0];
      y += DELTA[d][1];
      if (!this.sight.has(`${x},${y}`) && !throughFog && !(lit && this.flared.has(`${x},${y}`))) break;
      const e = this.enemies.find((o) => !o.dead && (!o.hidden || throughFog) && !found.includes(o) && ((o.x === x && o.y === y) || (o.stepping && o.fx === x && o.fy === y)));
      if (e) found.push(e);
    }
    return found;
  }

  // Strikes the first enemy in line, then jumps along the corridors to the nearest one within reach, seen or not
  // (but it can't find a rogue in hiding). What it kills can rise again. Ogres are only stunned.
  private castLightning(d: Dir) {
    const [first] = this.enemiesInLine(d, 1);
    // With the Lightning Rod pair a decoy takes it whichever way you aim. It costs a charge even if nothing's there, or it would scan the fog for free.
    const rod = paired(this.spells, 'lightningRod') ? this.decoy : null;
    if (!first && !rod) {
      this.flashHint('No enemy in sight that way', spellInfo('lightning').text);
      return;
    }
    this.spend('lightning');
    const struck = new Set<Enemy>();
    if (rod) {
      const at = this.cellCenter(rod.x, rod.y);
      zap(this, [{ x: this.player.x, y: this.player.y }, at], this.cell * 0.13, DEPTH_FX);
      this.floatPair('lightningRod', at);
      const n = this.strikeAround(rod.x, rod.y, struck);
      if (!n && !first) this.flashHint('Nothing was near your decoy', spellInfo('lightning').text);
    }
    if (!first || struck.has(first) || first.dead) return;
    this.moving = true;
    const reach = this.power('lightning');
    let jumps = this.rank('lightning') >= 5 ? 3 : 1;
    let named = false; // the pair, once a cast
    const strike = (e: Enemy, path: { x: number; y: number }[]) => {
      const { x, y } = e;
      const at = { x: e.img.x, y: e.img.y };
      zap(this, [...path, at], this.cell * 0.09, DEPTH_FX);
      named = this.shock(e, struck, named);
      this.time.delayedCall(LIGHTNING_HOP_MS, () => {
        const next = !this.done && jumps-- > 0 ? this.nearestTo(x, y, reach, struck) : null;
        if (!next) {
          this.moving = false;
          return;
        }
        play('lightning');
        strike(next.e, [at, ...next.path]);
      });
    };
    strike(first, [{ x: this.player.x, y: this.player.y }]);
  }

  // What a bolt does to what it hits. `named`: the Firestorm pair has been, this cast. Says whether it has now.
  private shock(e: Enemy, struck: Set<Enemy>, named: boolean) {
    struck.add(e);
    const { x, y } = e;
    const at = { x: e.img.x, y: e.img.y };
    this.burst(at.x, at.y, [0xfff04d, 0xffffff], 10);
    hitStop(this, 40);
    const shatters = e.frozen > 0 && trioed(this.spells, 'avalanche');
    if (shatters) {
      play('shatter');
      this.avalanche(e, struck, 'lightning');
    }
    if (e.kind === 'ogre' && !shatters) {
      this.stun(e);
      this.floatText(at.x, at.y, 'Stunned!', spellInfo('lightning').text);
    } else if (e.kind === 'treasure') this.daze(e);
    else {
      this.killEnemy(e, null, 'lightning');
      if (e.dead && paired(this.spells, 'firestorm') && !this.isNpc(x, y) && !this.isDoor(x, y)) {
        this.ignite(x, y);
        if (!named) this.floatPair('firestorm', at);
        return true;
      }
    }
    return named;
  }

  // Lightning strikes a cell, and from there everything within ROD_REACH steps of it, or only the nearest. Says how many that was.
  private strikeAround(x: number, y: number, struck: Set<Enemy>, max = Infinity) {
    const near = this.walkDistances(x, y, ROD_REACH);
    const far = (e: Enemy) => Math.min(near.get(`${e.x},${e.y}`) ?? Infinity, e.stepping ? (near.get(`${e.fx},${e.fy}`) ?? Infinity) : Infinity);
    // One that's only going to be stunned needn't be hit again while it is.
    const caught = this.enemies.filter((e) => !e.dead && !e.banished && !e.hidden && !e.prey && !struck.has(e) && e.rising <= 0 && far(e) < Infinity && this.time.now >= e.spared && (max === Infinity || (e.kind !== 'treasure' && !(e.kind === 'ogre' && e.stunned > 0 && e.frozen <= 0)))).sort((a, b) => far(a) - far(b)).slice(0, max);
    const from = this.cellCenter(x, y);
    let named = false;
    for (const e of caught) {
      if (e.dead || struck.has(e)) continue;
      zap(this, [from, { x: e.img.x, y: e.img.y }], this.cell * 0.09, DEPTH_FX);
      named = this.shock(e, struck, named);
    }
    return caught.length;
  }

  // Fused with Ember: it runs down the corridor to the first enemy, seen or not, or else to the end, then on from enemy to enemy,
  // and everywhere it went burns.
  private castFirestorm(d: Dir) {
    const run: [number, number][] = [];
    let [x, y] = [this.px, this.py];
    let first: Enemy | null = null;
    while (this.open[y][x].has(d) && !this.isNpc(x + DELTA[d][0], y + DELTA[d][1]) && !first) {
      x += DELTA[d][0];
      y += DELTA[d][1];
      run.push([x, y]);
      first = this.enemies.find((e) => !e.dead && !e.banished && ((e.x === x && e.y === y) || (e.stepping && e.fx === x && e.fy === y))) ?? null;
    }
    if (!run.length) {
      this.flashHint('There\'s a wall in the way', this.lookOf('lightning').text);
      return;
    }
    this.spend('lightning');
    this.moving = true;
    const struck = new Set<Enemy>();
    const look = this.lookOf('lightning');
    let jumps = STORM_JUMPS;
    const strike = (e: Enemy | null, cells: [number, number][], from: { x: number; y: number }) => {
      const at = e ? { x: e.img.x, y: e.img.y } : this.cellCenter(...cells[cells.length - 1]);
      zap(this, [from, ...cells.slice(0, e ? -1 : undefined).map(([cx, cy]) => this.cellCenter(cx, cy)), at], this.cell * 0.13, DEPTH_FX);
      this.burst(at.x, at.y, [0xffa62b, 0xfff04d, 0xffffff], 14);
      hitStop(this, 40);
      shake(this, 90, 0.005);
      if (e) {
        struck.add(e);
        if (e.frozen > 0 && trioed(this.spells, 'avalanche')) {
          play('shatter');
          this.avalanche(e, struck, 'lightning');
        }
        if (e.kind === 'treasure') this.daze(e);
        else this.killEnemy(e, null, 'lightning');
      }
      play('burn');
      for (const [cx, cy] of cells) if (!(cx === this.px && cy === this.py) && !this.isNpc(cx, cy) && !this.isDoor(cx, cy) && !this.glasses.has(`${cx},${cy}`)) this.ignite(cx, cy);
      const [lx, ly] = cells[cells.length - 1];
      this.time.delayedCall(LIGHTNING_HOP_MS, () => {
        const next = !this.done && jumps-- > 0 ? this.nearestTo(lx, ly, this.power('lightning'), struck) : null;
        if (!next) {
          this.moving = false;
          return;
        }
        play('lightning');
        strike(next.e, next.cells, at);
      });
    };
    strike(first, run, { x: this.player.x, y: this.player.y });
    this.floatText(this.player.x, this.player.y - this.cell * 0.4, `${look.name}!`, look.text);
  }

  // Blows every enemy in sight that way down the corridor. Fire, spikes, a vent or another monster in the way kills them, and at rank 5
  // so does a wall; the rest land dazed. With the Backdraft pair it carries fire along: from the first flames in its way, or from you if Ember is lit.
  // The Tempest trio blows every way at once, down what Flare has lit too, and nothing stops short.
  private castGust(ways: Dir[]) {
    const storm = ways.length > 1;
    if (this.hasHounds()) {
      if (!ways.some((d) => this.lineFrom(this.px, this.py, d).length > 1)) {
        this.flashHint('There\'s a wall in the way', spellInfo('gust').text);
        return;
      }
      this.spend('gust');
      this.moving = true;
      this.hunt(ways, () => (this.moving = false));
      return;
    }
    const fans = paired(this.spells, 'backdraft');
    const lit = fans && this.emberGlides > 0;
    const gusts = ways.map((d) => {
      const line = this.lineFrom(this.px, this.py, d).slice(1);
      const from = !fans ? -1 : lit ? 0 : line.findIndex((c) => this.fires.has(`${c.x},${c.y}`));
      const carried = from < 0 ? [] : line.slice(from).filter((c) => !this.isDoor(c.x, c.y) && !this.glasses.has(`${c.x},${c.y}`));
      return { d, line, carried, targets: this.enemiesInLine(d, Infinity, false, storm).filter((e) => !e.banished) };
    });
    const burning = gusts.flatMap((g) => g.carried);
    const spreads = burning.some((c) => !this.fires.has(`${c.x},${c.y}`));
    if (!gusts.some((g) => g.targets.length) && !spreads) {
      const where = storm ? 'any way' : 'that way';
      this.flashHint(fans ? `No enemy or fire in sight ${where}` : `No enemy in sight ${where}`, spellInfo('gust').text);
      return;
    }
    this.spend('gust');
    this.moving = true;
    for (const { line } of gusts) this.windStreaks(line);
    if (storm) {
      shake(this, 260, 0.007);
      this.floatPair('tempest', { x: this.player.x, y: this.player.y - this.cell * 0.6 }); // over a pair's name
    }
    if (spreads) {
      play('burn');
      for (const c of burning) this.ignite(c.x, c.y);
      this.floatPair('backdraft', this.player);
      if (lit) {
        this.emberGlides--;
        this.layoutTimers();
      }
    }
    const flights = gusts.flatMap(({ d, targets }) => {
      const [dx, dy] = DELTA[d];
      const along = (x: number, y: number) => (x - this.px) * dx + (y - this.py) * dy;
      const inLine = (x: number, y: number) => (dx ? y === this.py : x === this.px) && along(x, y) > 0;
      return targets.map((e) => {
        const at = inLine(e.x, e.y) ? { x: e.x, y: e.y } : { x: e.fx, y: e.fy };
        return { e, at, d, order: along(at.x, at.y) };
      });
    });
    // With Landslide, nothing that was already stunned survives a crash.
    // Permafrost ices what Quake would have stunned, so that counts too.
    const icy = paired(this.spells, 'permafrost');
    const doomed = new Set(paired(this.spells, 'landslide') ? this.enemies.filter((e) => e.stunned > 0 || (icy && e.frozen > 0)) : []);
    if (this.fling(flights, storm ? Infinity : this.power('gust'), doomed, 'gust', GUST_DAZE_MS)) this.floatPair('landslide', this.player);
  }

  /** Whether the Wild Hunt trio has a pet to send. */
  private hasHounds() {
    return trioed(this.spells, 'wildHunt') && this.pets.some((p) => p.kills > 0 && !p.prey && !p.hunting);
  }

  // The Wild Hunt: your pets run down these corridors from where you stand, the ones with the most to catch first, and fell all they meet.
  // It costs them none of their kills. tickPets() brings them back. It goes step by step rather than by tween, so a pet that leaves
  // halfway (Familiar) can't hold up `then`.
  private hunt(ways: Dir[], then?: () => void) {
    const here = (x: number, y: number) => this.enemies.filter((e) => !e.dead && !e.banished && !e.prey && e.rising <= 0 && e.kind !== 'treasure' && ((e.x === x && e.y === y) || (e.stepping && e.fx === x && e.fy === y)));
    const lines = ways.map((d) => ({ d, line: this.lineFrom(this.px, this.py, d).slice(1) })).filter(({ line }) => line.length);
    const crowd = (line: { x: number; y: number }[]) => line.reduce((n, c) => n + here(c.x, c.y).length, 0);
    lines.sort((a, b) => crowd(b.line) - crowd(a.line));
    const pack = this.pets.filter((p) => p.kills > 0 && !p.prey && !p.hunting);
    if (!lines.length || !pack.length) {
      then?.();
      return;
    }
    this.floatPair('wildHunt', { x: this.player.x, y: this.player.y - this.cell * 0.6 });
    for (const { line } of lines) this.windStreaks(line);
    const start = { x: this.px, y: this.py };
    let left = pack.length;
    pack.forEach((p, i) => {
      const { d, line } = lines[i % lines.length];
      p.hunting = true;
      const end = () => {
        p.hunting = p.busy = false;
        if (--left === 0) then?.();
      };
      const run = (j: number) => {
        if (j >= line.length || p.kills <= 0 || this.done || !this.pets.includes(p)) {
          end();
          return;
        }
        const { x, y } = line[j];
        const c = this.cellCenter(x, y);
        if (DELTA[d][0]) p.img.setFlipX(d === 'W');
        this.tweens.add({ targets: p.img, x: c.x, y: c.y, duration: HUNT_CELL_MS });
        this.time.delayedCall(HUNT_CELL_MS, () => {
          if (this.done || !this.pets.includes(p)) {
            end();
            return;
          }
          [p.x, p.y] = [x, y];
          this.lightOwl();
          for (const e of here(x, y)) {
            const at = { x: e.img.x, y: e.img.y };
            play('pounce');
            this.petFells(e, 'gust');
            if (e.dead && p.bond) {
              p.bond = false;
              this.bondHeal(at);
            }
          }
          run(j + 1);
        });
      };
      // It finishes the step it's on, and starts from your side.
      this.time.delayedCall((p.busy ? FRIEND_STEP_MS : 0) + i * 70, () => {
        if (this.done || !this.pets.includes(p)) {
          end();
          return;
        }
        p.busy = true;
        const c = this.cellCenter(start.x, start.y);
        this.tweens.add({ targets: p.img, x: c.x, y: c.y, duration: 80 });
        this.time.delayedCall(80, () => run(0));
      });
    });
  }

  // Sends monsters flying, up to `far` cells each. Traps on the way kill them, and so does crashing into each other, or into a wall at Gust's
  // rank 5. `doomed` ones die of any crash, ogres too. The rest are dazed for `daze` ms. Says whether any doomed one crashed.
  private fling(flights: { e: Enemy; at: { x: number; y: number }; d: Dir; order: number }[], far: number, doomed: Set<Enemy>, by: Spell, daze: number) {
    // The farthest land first, so the ones behind run into them.
    flights.sort((a, b) => b.order - a.order);
    const falling = new Set<Enemy>(); // won't be in anyone's way
    // Whether it outlives a crash, or (without `crash`) a trap.
    const sturdy = (e: Enemy, crash = true) => e.guard || e.kind === 'treasure' || e.kind === 'ratKing' || (crash && e.kind === 'ogre' && e.frozen <= 0 && !doomed.has(e));
    const smashes = (e: Enemy) => this.rank('gust') >= 5 || doomed.has(e);
    let crashed = false;
    let left = flights.length;
    const last = new Map<string, number>(); // when the latest one in each line lands
    const done = () => {
      if (--left <= 0) this.moving = false;
    };
    for (const { e, at, d, order } of flights) {
      // Stone and the rat king stand fast.
      if (ROOTED.includes(e.kind)) {
        done();
        continue;
      }
      const [dx, dy] = DELTA[d];
      let { x, y } = at;
      let end: Peril | 'wall' | Enemy | null = this.trapFor(e, x, y) === 'burn' ? 'burn' : null; // it's blown off a vent or spikes
      for (let i = 0; !end && i < far; i++) {
        const [nx, ny] = [x + dx, y + dy];
        if (!this.ways(x, y).has(d) || this.solid(nx, ny) || this.isDoor(nx, ny)) {
          end = 'wall';
          break;
        }
        const other = this.enemies.find((o) => o !== e && !o.dead && !o.banished && !falling.has(o) && o.x === nx && o.y === ny);
        if (other) {
          end = other;
          break;
        }
        [x, y] = [nx, ny];
        end = this.trapFor(e, x, y);
      }
      const trapped = end === 'burn' || end === 'spikes' || end === 'vent';
      const hit = end !== null && typeof end === 'object' ? end : null;
      if (trapped ? !sturdy(e, false) : (hit || (end === 'wall' && smashes(e))) && !sturdy(e)) falling.add(e);
      if (hit && !sturdy(hit)) falling.add(hit);
      if (!trapped && end && doomed.has(e)) crashed = true;
      e.walk?.stop();
      [e.fx, e.fy] = [at.x, at.y];
      [e.x, e.y] = [x, y];
      e.stepping = true;
      const c = this.cellCenter(x, y);
      const cells = Math.abs(x - at.x) + Math.abs(y - at.y);
      // One that hits something goes a little further, and bounces back.
      const reach = hit || end === 'wall' ? this.cell * 0.28 : 0;
      const delay = order * 20;
      // Never before the one ahead of it has landed.
      const line = `${d} ${dx ? y : x}`;
      const ms = Math.max(cells * GUST_CELL_MS + 60, (last.get(line) ?? 0) - delay + 10);
      last.set(line, delay + ms);
      this.tweens.add({
        targets: e.ice ? [e.img, e.ice] : e.img,
        x: c.x + dx * reach,
        y: c.y + dy * reach,
        duration: ms,
        delay,
        ease: 'Quad.easeIn',
        onComplete: () => {
          this.flungLands(e, end, d, doomed, by, daze);
          done();
        },
      });
    }
    if (left <= 0) this.moving = false;
    return crashed;
  }

  // What would kill it if a spell put it on this cell.
  private trapFor(e: Enemy, x: number, y: number): Peril | null {
    if (e.kind === 'ghost' || e.kind === 'treasure') return null;
    if (this.deadly(x, y)) return 'burn';
    if (this.vents.has(`${x},${y}`)) return 'vent';
    return this.spikes.has(`${x},${y}`) && this.kit <= 0 ? 'spikes' : null;
  }

  // And there it is.
  private trapKills(e: Enemy, trap: Peril, d: Dir, by: Spell) {
    if (trap !== 'burn') play(trap);
    this.burst(e.img.x, e.img.y, trap === 'spikes' ? [0xcfd6dd, 0x8d96a6] : [0xffb627, 0xff7b29, 0xfff6c2], 8);
    this.killEnemy(e, d, by);
  }

  // Dazed by a spell, and with no idea where you are.
  private reel(e: Enemy, ms: number) {
    if (e.dead || e.stunned >= ms) return;
    e.dir = null;
    e.hunt = null;
    e.glide = null;
    // These never reel, and a ghost's touch would still freeze you.
    if (e.kind === 'ghost' || e.kind === 'double' || e.kind === 'mage') e.wait = Math.max(e.wait, ms);
    else this.stun(e, ms);
  }

  // One that was sent flying arrives: at what kills it, or dazed.
  private flungLands(e: Enemy, end: Peril | 'wall' | Enemy | null, d: Dir, doomed: Set<Enemy>, by: Spell, daze: number) {
    e.stepping = false;
    [e.fx, e.fy] = [e.x, e.y];
    if (e.dead || this.done) return;
    this.showEnemy(e);
    const c = this.cellCenter(e.x, e.y);
    const settle = () => {
      if (!e.dead) this.tweens.add({ targets: e.ice ? [e.img, e.ice] : e.img, x: c.x, y: c.y, duration: 90, ease: 'Sine.easeOut' });
    };
    if (end === 'burn' || end === 'spikes' || end === 'vent') {
      this.trapKills(e, end, d, by);
      settle();
      return;
    }
    const smash = (o: Enemy) => (doomed.has(o) ? this.killEnemy(o, null, by) : this.fell(o, by));
    if (end) {
      play('gustCrash');
      shake(this, 100, 0.006);
      hitStop(this, 40);
      if (end !== 'wall') {
        if (!end.dead && !end.banished) smash(end);
        smash(e);
      } else if (this.rank('gust') >= 5 || doomed.has(e)) smash(e);
    }
    settle();
    this.reel(e, daze);
  }

  private quakeReach() {
    return this.rank('quake') >= 5 ? QUAKE_FAR : QUAKE_NEAR;
  }

  // The ground shakes, and dust rises from every cell it reaches.
  private rumble(reach: number, color: number) {
    shake(this, 380, 0.009);
    for (let y = Math.max(0, this.py - reach); y <= Math.min(this.rows - 1, this.py + reach); y++) {
      for (let x = Math.max(0, this.px - reach); x <= Math.min(this.cols - 1, this.px + reach); x++) {
        const far = Math.abs(x - this.px) + Math.abs(y - this.py);
        if (far > reach) continue;
        const c = this.cellCenter(x, y);
        const dust = this.add.rectangle(c.x, c.y, this.cell * 0.9, this.cell * 0.9, color, 0.5).setDepth(DEPTH_FX).setAlpha(0);
        this.tweens.add({ targets: dust, alpha: { from: 1, to: 0 }, scale: { from: 0.6, to: 1.05 }, duration: 320, delay: far * 55, ease: 'Quad.easeOut', onComplete: () => dust.destroy() });
      }
    }
  }

  // Everything it can shake, seen or not, but not a rogue in hiding or bones that are getting up.
  private shaken(reach: number) {
    const near = (x: number, y: number) => Math.abs(x - this.px) + Math.abs(y - this.py) <= reach;
    return this.enemies.filter((e) => !e.dead && !e.banished && !e.hidden && !e.prey && e.rising <= 0 && (near(e.x, e.y) || (e.stepping && near(e.fx, e.fy))));
  }

  // Stuns everything near, through walls. It costs a charge even if nothing's there, or it would scan the fog for free.
  private castQuake() {
    const reach = this.quakeReach();
    const caught = this.shaken(reach);
    this.spend('quake');
    this.rumble(reach, spellInfo('quake').color);
    const ices = paired(this.spells, 'permafrost');
    if (ices && caught.length) {
      play('freeze');
      this.floatPair('permafrost', this.player);
      this.iceOver(caught);
    } else for (const e of caught) this.jolt(e);
    this.tellShaken(caught.length, ices ? 'iced' : 'stunned');
  }

  private jolt(e: Enemy, ms = this.power('quake'), colors = [0xb0a040, 0x8d8794, 0xffe14d]) {
    // It stops a fireball too, as ice does.
    if (e.kind === 'mage') {
      this.calm(e);
      e.img.setTexture('mage');
    }
    this.reel(e, ms);
    this.burst(e.img.x, e.img.y, colors, 8);
  }

  private tellShaken(n: number, how: string) {
    this.flashHint(n ? `${n} monster${n === 1 ? '' : 's'} ${how}` : 'Nothing was near enough', this.lookOf('quake').text);
  }

  // Fused with Gust: everything near flies away from you until it hits something, and dies of it.
  private castLandslide() {
    const reach = this.quakeReach();
    // The Tempest trio throws what stands in Flare's light as well.
    const lit = trioed(this.spells, 'tempest') ? this.litUp(new Map([...this.flared].map((key) => [key, 0]))) : [];
    const near = this.shaken(reach);
    const caught = [...new Set([...near, ...lit])];
    const look = this.lookOf('quake');
    this.spend('quake');
    if (caught.length > near.length) this.floatPair('tempest', { x: this.player.x, y: this.player.y - this.cell });
    this.rumble(reach, look.color);
    this.floatText(this.player.x, this.player.y - this.cell * 0.4, `${look.name}!`, look.text);
    this.tellShaken(caught.length, 'caught');
    if (this.hasHounds()) this.hunt(EVERY_WAY);
    if (!caught.length) return;
    this.moving = true;
    for (const e of caught) if (ROOTED.includes(e.kind)) this.jolt(e);
    this.fling(caught.map((e) => ({ e, at: { x: e.x, y: e.y }, d: this.awayFrom(e), order: this.steps(e) })), Infinity, new Set(caught), 'quake', this.power('quake'));
  }

  // The way that takes it farthest from you: an open one if it can, or else into the wall behind it.
  private awayFrom(e: Enemy): Dir {
    const [dx, dy] = [e.x - this.px, e.y - this.py];
    const flat: Dir[] = dx ? [dx > 0 ? 'E' : 'W'] : [];
    const tall: Dir[] = dy ? [dy > 0 ? 'S' : 'N'] : [];
    const ways = Math.abs(dx) >= Math.abs(dy) ? [...flat, ...tall] : [...tall, ...flat];
    return ways.find((d) => this.ways(e.x, e.y).has(d)) ?? ways[0] ?? 'N';
  }

  // Where a Flare that way shines, and how many steps off each cell is. Walls and smoke stop it. From rank 5 it goes into side passages too.
  private shineDown(d: Dir) {
    const cells = new Map<string, number>();
    let [x, y] = [this.px, this.py];
    while (this.open[y][x].has(d)) {
      x += DELTA[d][0];
      y += DELTA[d][1];
      if (this.smoke.has(`${x},${y}`)) break;
      cells.set(`${x},${y}`, cells.size + 1);
    }
    if (this.rank('flare') < 5) return cells;
    const queue = [...cells.keys()].map((key) => ({ key, aside: 0 }));
    for (const { key, aside } of queue) {
      if (aside === FLARE_ASIDE) continue;
      const [cx, cy] = key.split(',').map(Number);
      for (const way of this.open[cy][cx]) {
        const next = `${cx + DELTA[way][0]},${cy + DELTA[way][1]}`;
        if (cells.has(next) || this.smoke.has(next) || next === `${this.px},${this.py}`) continue;
        cells.set(next, cells.get(key)! + 1);
        queue.push({ key: next, aside: aside + 1 });
      }
    }
    return cells;
  }

  // Everything standing in this light that it can dazzle, seen or not: not stone, the rat king, a rogue in hiding or bones that are getting up.
  private litUp(cells: Map<string, number>) {
    return this.enemies.filter((e) => !e.dead && !e.banished && !e.hidden && !e.prey && e.rising <= 0 && !ROOTED.includes(e.kind) && (cells.has(`${e.x},${e.y}`) || (e.stepping && cells.has(`${e.fx},${e.fy}`))));
  }

  /** Whether you see all of this already, and nobody's there to dazzle. */
  private litInVain(cells: Map<string, number>) {
    return [...cells.keys()].every((key) => this.torchlit.has(key)) && !this.litUp(cells).length;
  }

  // Lights these cells for the rest of the floor, and dazzles whatever is in them, or with `burns` turns the undead to dust. Says how many it caught.
  private shine(cells: Map<string, number>, color: number, burns = false) {
    const caught = this.litUp(cells);
    for (const [key, far] of cells) {
      this.flared.add(key);
      const c = this.cellCenter(...(key.split(',').map(Number) as [number, number]));
      const flash = this.add.rectangle(c.x, c.y, this.cell, this.cell, color, 0.8).setDepth(DEPTH_FX).setAlpha(0);
      this.tweens.add({ targets: flash, alpha: { from: 1, to: 0 }, duration: 420, delay: far * 28, ease: 'Quad.easeOut', onComplete: () => flash.destroy() });
    }
    this.spreadTorchlight();
    if (burns) for (const e of caught) if (UNDEAD.includes(e.kind)) {
      if (!e.guard) e.banished = true; // a skeleton doesn't rise from this
      this.killEnemy(e, null, 'flare');
      if (e.dead) this.floatText(e.img.x, e.img.y, 'Dust!', this.lookOf('flare').text);
    }
    for (const e of caught) if (!e.dead) this.jolt(e, this.power('flare'), [0xffe9a8, 0xffffff, 0xffc04d]);
    this.updateFog(this.px, this.py);
    return caught.length;
  }

  private tellDazzled(n: number, look: { text: string }) {
    this.flashHint(n ? `${n} monster${n === 1 ? '' : 's'} dazzled` : 'Nothing there to dazzle', look.text);
  }

  // Light runs down the corridor, and stays. It costs a charge even if nobody's there, since it shows you that.
  private castFlare(d: Dir) {
    const look = spellInfo('flare');
    const cells = this.shineDown(d);
    if (!cells.size || this.litInVain(cells)) {
      this.flashHint(cells.size ? 'It\'s lit already, and nobody\'s there' : this.open[this.py][this.px].has(d) ? 'The smoke is too thick' : 'There\'s a wall in the way', look.text);
      return;
    }
    this.spend('flare');
    this.tellDazzled(this.shine(cells, look.color), look);
  }

  // Fused with Reveal: the sun comes up. Light goes round every bend near you, and Reveal does all it can.
  private castDaybreak() {
    const look = this.lookOf('flare');
    const cells = this.walkDistances(this.px, this.py, DAWN_REACH, false, true);
    cells.delete(`${this.px},${this.py}`);
    if (this.exitMarked && this.litInVain(cells) && !this.needsStrings()) {
      this.flashHint('It\'s lit already, and nobody\'s there', look.text);
      return;
    }
    this.spend('flare');
    this.floatText(this.player.x, this.player.y - this.cell * 0.4, `${look.name}!`, look.text);
    this.cameras.main.flash(300, 255, 226, 122);
    const n = this.shine(cells, look.color, true);
    this.markExit();
    if (trioed(this.spells, 'puppeteer')) this.pullStrings(1);
    this.flashHint(n ? `${n} monster${n === 1 ? '' : 's'} caught in the light` : 'Nothing there to dazzle', look.text);
  }

  // Fused with Hex: a pale light round every bend near you, which creeps on as you go. bewitched() does the hexing.
  private castWitchlight() {
    const look = this.lookOf('flare');
    const cells = this.walkDistances(this.px, this.py, WITCH_NEAR, false, true);
    cells.delete(`${this.px},${this.py}`);
    if (this.litInVain(cells)) {
      this.flashHint('It\'s lit already, and nobody\'s there', look.text);
      return;
    }
    this.spend('flare');
    this.floatText(this.player.x, this.player.y - this.cell * 0.4, `${look.name}!`, look.text);
    this.creeping = { x: this.px, y: this.py, reach: WITCH_NEAR };
    const n = this.shine(cells, look.color);
    this.flashHint(n ? `${n} monster${n === 1 ? '' : 's'} caught in the light` : 'Nothing there yet. The light creeps on', look.text);
  }

  // Each swipe takes Witchlight a step further.
  private creep() {
    const c = this.creeping;
    if (!c || this.done) return;
    c.reach++;
    const look = this.lookOf('flare');
    let more = false;
    for (const [key, far] of this.walkDistances(c.x, c.y, c.reach, false, true)) {
      if (far < c.reach || this.flared.has(key)) continue;
      more = true;
      this.flared.add(key);
      const at = this.cellCenter(...(key.split(',').map(Number) as [number, number]));
      const flash = this.add.rectangle(at.x, at.y, this.cell, this.cell, look.color, 0.5).setDepth(DEPTH_FX);
      this.tweens.add({ targets: flash, alpha: 0, duration: 420, onComplete: () => flash.destroy() });
    }
    if (c.reach >= WITCH_FAR) this.creeping = null;
    if (!more) return;
    this.spreadTorchlight();
    this.updateFog(this.px, this.py);
  }

  /** Whether the Witchlight pair has this one hexed: it stands in Flare's light. */
  private bewitched(e: Enemy) {
    return this.flared.size > 0 && !e.hidden && e.rising <= 0 && e.kind !== 'treasure' && !ROOTED.includes(e.kind) && this.flared.has(`${e.x},${e.y}`) && paired(this.spells, 'witchlight');
  }

  // Its hex doesn't run down in the light. Outside it, what's left is the last flicker of one.
  private holdHex(e: Enemy) {
    if (e.hexed <= 0) this.hexAll([e], HEX_WARN_MS);
    else if (e.hexed < HEX_WARN_MS) {
      e.hexed = HEX_WARN_MS;
      e.img.setTint(HEX_TINT);
    }
  }

  /** Whether a second tap on this armed spell would trade places with your decoy: the Bait and Switch trio. */
  private baits(s: Spell) {
    return !!this.decoy && this.halves(s).includes('swap') && trioed(this.spells, 'baitSwitch');
  }

  // You take your decoy's place, it takes yours, and lightning strikes all that had gathered round you.
  private switchPlaces() {
    const { x, y } = this.decoy!;
    const from = { x: this.px, y: this.py };
    const here = x === from.x && y === from.y;
    const look = this.lookOf('swap');
    if (here || this.spiked(x, y)) {
      play('deny');
      this.armed = null;
      this.flashHint(here ? 'You\'re standing on your decoy' : 'Spikes cover your decoy', look.text);
      return;
    }
    this.spend('swap');
    this.warpTo(x, y, [look.color, 0xffd166, 0xffffff], () => {
      const c = this.cellCenter(from.x, from.y);
      if (this.decoy) {
        [this.decoy.x, this.decoy.y] = [from.x, from.y];
        this.decoy.img.setPosition(c.x, c.y);
      }
      play('lightning');
      zap(this, [{ x: c.x + this.cell * 0.3, y: c.y - this.cell * 3 }, { x: c.x - this.cell * 0.2, y: c.y - this.cell * 1.4 }, c], this.cell * 0.14, DEPTH_FX);
      this.floatPair('baitSwitch', c);
      this.strikeAround(from.x, from.y, new Set());
    });
  }

  // You and the first enemy in sight that way trade places. It lands dazed, or dead if you stood somewhere deadly. Rank 5 dazes the rest of the line.
  private castSwap(d: Dir) {
    const look = this.lookOf('swap');
    const line = this.inReach(d).filter((o) => !o.prey);
    const [e] = line;
    if (!e || ROOTED.includes(e.kind) || e.rising > 0) {
      this.flashHint(e ? 'That one won\'t budge' : this.strings > 0 ? 'Nothing stands in that line' : 'No enemy in sight that way', look.text);
      return;
    }
    // Mid-step it can be half round a corner: then you get the cell it's leaving, which is the one in line.
    const [dx, dy] = DELTA[d];
    const inLine = (dx ? e.y === this.py : e.x === this.px) && (e.x - this.px) * dx + (e.y - this.py) * dy > 0;
    const to = inLine ? { x: e.x, y: e.y } : { x: e.fx, y: e.fy };
    if (this.spiked(to.x, to.y)) {
      this.flashHint('It stands on raised spikes', look.text);
      return;
    }
    this.spend('swap');
    this.moving = true;
    this.settle();
    this.pose?.stop();
    this.player.setAngle(0);
    this.slideDir = null;
    const from = { x: this.px, y: this.py };
    if (this.rank('swap') >= 5) for (const o of line.slice(1)) if (!ROOTED.includes(o.kind) && o.rising <= 0) this.reel(o, this.power('swap'));
    // Both cells are taken from now on, so nothing else steps into them.
    this.calm(e);
    e.walk?.stop();
    [e.x, e.y] = [from.x, from.y];
    [e.fx, e.fy] = [to.x, to.y];
    e.stepping = true;
    [this.px, this.py] = [to.x, to.y];
    const you = { x: this.player.x, y: this.player.y };
    const it = { x: e.img.x, y: e.img.y };
    const [yours, its] = [this.cellCenter(to.x, to.y), this.cellCenter(from.x, from.y)];
    const colors = [look.color, 0xffd166, 0xffffff];
    this.burst(you.x, you.y, colors, 8);
    this.burst(it.x, it.y, colors, 8);
    // They pass on either side of each other.
    const pass = (img: Phaser.GameObjects.Image | Phaser.GameObjects.Rectangle, a: { x: number; y: number }, b: { x: number; y: number }, t: number, side: number) => {
      const out = Math.sin(t * Math.PI) * this.cell * 0.32 * side;
      img.setPosition(a.x + (b.x - a.x) * t + dy * out, a.y + (b.y - a.y) * t + dx * out);
    };
    let ghosts = 0;
    this.tweens.addCounter({
      from: 0,
      to: 1,
      duration: 150 + (Math.abs(to.x - from.x) + Math.abs(to.y - from.y)) * SWAP_CELL_MS,
      ease: 'Sine.easeInOut',
      onUpdate: (tween) => {
        const t = tween.getValue() ?? 1;
        pass(this.player, you, yours, t, 1);
        if (!e.dead) for (const img of e.ice ? [e.img, e.ice] : [e.img]) pass(img, it, its, t, -1);
        if (t * 4 > ghosts + 1) this.afterimage(this.player.x, this.player.y, 0.4, 220 + 40 * ghosts++);
      },
      onComplete: () => {
        this.player.setPosition(yours.x, yours.y);
        e.stepping = false;
        [e.fx, e.fy] = [e.x, e.y];
        this.springSpikes(from.x, from.y);
        this.arriveAt(to.x, to.y);
        if (!e.dead) {
          for (const img of e.ice ? [e.img, e.ice] : [e.img]) img.setPosition(its.x, its.y);
          this.swapLands(e, d);
        }
        this.moving = false;
        if (this.done) return;
        // Something may have been on its way into that cell already.
        const other = this.enemyMeeting(to.x, to.y, to.x, to.y);
        if (other && !this.repels(other)) this.collide(other, true);
        if (this.done) return;
        if (this.isGoal(to.x, to.y)) this.landAtExit();
        else if (this.glasses.has(`${to.x},${to.y}`)) this.stepThrough();
      },
    });
  }

  // What you traded places with is where you were.
  private swapLands(e: Enemy, d: Dir) {
    this.showEnemy(e);
    // Fused with Tame, it's yours, unless you have one already.
    if (this.fused('familiar') && !this.pets.length && this.tameable(e)) {
      play('tame');
      this.tame(e, this.power('tame'), paired(this.spells, 'bloodBond'));
      return;
    }
    const trap = this.trapFor(e, e.x, e.y);
    if (trap) this.trapKills(e, trap, OPPOSITE[d], 'swap');
    // They hold what's already on them, and at Thorns' last rank they kill it.
    const snares = paired(this.spells, 'ensnare');
    if (snares && (!e.dead || this.fused('ensnare'))) {
      play('thorns');
      this.growAround(this.fused('ensnare') ? BRIAR_REACH : 0, e);
      this.floatPair('ensnare', this.cellCenter(e.x, e.y));
    }
    if (e.dead) return;
    this.reel(e, this.power('swap') * (snares ? SNARE_TIMES : 1));
  }

  // Wind down these cells.
  private windStreaks(line: { x: number; y: number }[], colors = [0xb5e8d5, 0xffffff]) {
    if (!line.length) return;
    const from = this.cellCenter(this.px, this.py);
    const to = this.cellCenter(line[line.length - 1].x, line[line.length - 1].y);
    const flat = from.y === to.y;
    for (let i = 0; i < 8; i++) {
      const off = ((i % 5) - 2) * this.cell * 0.15;
      const streak = this.add.rectangle(from.x + (flat ? 0 : off), from.y + (flat ? off : 0), flat ? this.cell * 0.8 : 5, flat ? 5 : this.cell * 0.8, colors[i % colors.length], 0.75).setDepth(DEPTH_FX);
      this.tweens.add({ targets: streak, x: to.x + (flat ? 0 : off), y: to.y + (flat ? off : 0), alpha: { from: 0.75, to: 0.1 }, duration: 160 + line.length * 45, delay: i * 35, ease: 'Sine.easeIn', onComplete: () => streak.destroy() });
    }
  }

  // Fused with Ember: a wall of fire rolls down the corridor. It goes straight on while it can, and at a wall turns every way that's open.
  // It kills whatever it meets, and the cells behind it burn.
  private castBackdraft(ways: Dir[]) {
    type Front = { x: number; y: number; d: Dir };
    const free = ({ x, y }: { x: number; y: number }, way: Dir) => {
      const [nx, ny] = [x + DELTA[way][0], y + DELTA[way][1]];
      return this.open[y][x].has(way) && !this.isNpc(nx, ny) && !this.isDoor(nx, ny) && !this.glasses.has(`${nx},${ny}`);
    };
    const look = this.lookOf('gust');
    const starts = ways.filter((d) => free({ x: this.px, y: this.py }, d));
    if (!starts.length) {
      this.flashHint('There\'s a wall in the way', look.text);
      return;
    }
    this.spend('gust');
    this.moving = true;
    const met = new Set<Enemy>();
    const been = new Set([`${this.px},${this.py}`]);
    this.floatText(this.player.x, this.player.y - this.cell * 0.4, `${look.name}!`, look.text);
    const roll = (fronts: Front[], left: number) => {
      const next: Front[] = [];
      for (const f of fronts) {
        const ways = free(f, f.d) ? [f.d] : ([...this.open[f.y][f.x]] as Dir[]).filter((w) => w !== OPPOSITE[f.d] && free(f, w));
        for (const w of ways) {
          const to = { x: f.x + DELTA[w][0], y: f.y + DELTA[w][1], d: w };
          if (been.has(`${to.x},${to.y}`)) continue;
          been.add(`${to.x},${to.y}`);
          next.push(to);
        }
      }
      if (!next.length || left <= 0 || this.done) {
        this.moving = false;
        return;
      }
      play('burn');
      for (const f of next) {
        this.ignite(f.x, f.y);
        const c = this.cellCenter(f.x, f.y);
        this.burst(c.x, c.y, [0xffb627, 0xff7b29, 0xfff6c2], 7, f.d);
        for (const e of [...this.enemies]) {
          if (e.dead || e.banished || met.has(e) || !((e.x === f.x && e.y === f.y) || (e.stepping && e.fx === f.x && e.fy === f.y))) continue;
          met.add(e);
          this.killEnemy(e, f.d, 'gust');
        }
      }
      this.time.delayedCall(ROLL_CELL_MS, () => roll(next, left - 1));
    };
    shake(this, 200, 0.006);
    if (ways.length > 1) this.floatPair('tempest', { x: this.player.x, y: this.player.y - this.cell * 0.6 });
    if (this.hasHounds()) this.hunt(starts); // ahead of the fire
    roll(starts.map((d) => ({ x: this.px, y: this.py, d })), ROLL_REACH);
  }

  // The enemy fewest steps from a cell, and the way there.
  private nearestTo(x: number, y: number, reach: number, not: Set<Enemy>) {
    const dist = this.walkDistances(x, y, reach);
    const far = (e: Enemy) => dist.get(`${e.x},${e.y}`) ?? Infinity;
    const [e] = this.enemies.filter((o) => !o.dead && !o.hidden && !o.banished && !not.has(o) && far(o) < Infinity).sort((a, b) => far(a) - far(b));
    if (!e) return null;
    const path: { x: number; y: number }[] = []; // on screen, without its own cell
    const cells: [number, number][] = [[e.x, e.y]]; // with it
    let [cx, cy] = [e.x, e.y];
    for (let left = far(e) - 1; left > 0; left--) {
      const back = [...this.open[cy][cx]].find((d) => dist.get(`${cx + DELTA[d][0]},${cy + DELTA[d][1]}`) === left)!;
      cx += DELTA[back][0];
      cy += DELTA[back][1];
      path.unshift(this.cellCenter(cx, cy));
      cells.unshift([cx, cy]);
    }
    return { e, path, cells };
  }

  // A bubble that takes the next hit for you. Fades after 10 swipes (more at higher ranks) or at the end of the floor.
  private castWard() {
    if (this.wardLeft > 0) {
      this.flashHint('Your ward is already up', '#7ff0bf');
      return;
    }
    this.spend('ward');
    this.raiseWard();
  }

  private raiseWard() {
    this.wardLeft = this.power('ward') + this.goldSwipes(GOLD_WARD);
    this.updateWardHud();
    this.wardBubble.setScale(0.2);
    this.tweens.add({ targets: this.wardBubble, scale: 1, duration: 260, ease: 'Back.easeOut' });
  }

  // Your next glide (two at rank 5) leaves fire on every cell you pass.
  private castEmber() {
    if (this.emberGlides > 0) {
      this.flashHint('Already lit. Glide to leave fire', spellInfo('ember').text);
      return;
    }
    this.spend('ember');
    this.emberGlides = this.rank('ember') >= 5 ? 2 : 1;
    this.layoutTimers();
    this.burst(this.player.x, this.player.y, [0xffb627, 0xff7b29, 0xfff6c2], 12);
  }

  private ignite(x: number, y: number) {
    const key = `${x},${y}`;
    this.clearWeb(key);
    const old = this.fires.get(key);
    if (old) {
      old.left = this.power('ember');
      return;
    }
    const c = this.cellCenter(x, y);
    const s = this.spriteScale();
    const img = this.add.image(c.x, c.y, 'fire').setScale(s).setDepth(DEPTH_GROUND);
    this.tweens.add({ targets: img, scaleX: s * 0.88, scaleY: s * 1.06, duration: 160, yoyo: true, repeat: -1, delay: Math.random() * 160 });
    this.fires.set(key, { img, left: this.power('ember') });
  }

  // Each swipe burns the fires down, except the ones it just lit. They shrink near the end.
  private burnDown(lit: Set<string>) {
    for (const [key, f] of this.fires) {
      if (lit.has(key)) continue;
      f.left--;
      if (f.left <= 2) f.img.setAlpha(0.55);
      if (f.left > 0) continue;
      this.fires.delete(key);
      this.tweens.killTweensOf(f.img);
      this.tweens.add({ targets: f.img, alpha: 0, scale: 0, duration: 200, onComplete: () => f.img.destroy() });
    }
  }

  // Your next kill (two at rank 5) restores a heart. A kill at full hearts doesn't use it up.
  private castDrain() {
    if (this.drainLeft > 0) {
      this.flashHint('Drain is already active', spellInfo('drain').text);
      return;
    }
    this.spend('drain');
    this.drainLeft = this.power('drain');
    this.drainKills = this.rank('drain') >= 5 ? 2 : 1;
    this.layoutTimers();
    this.burst(this.player.x, this.player.y, [0xd62246, 0xff6f8b], 12);
  }

  // With the Siphon pair, a hexed one restores two.
  private drainHeal(e: Enemy) {
    if (this.drainLeft <= 0 || this.hearts >= this.maxHearts || this.done) return;
    if (--this.drainKills <= 0) this.drainLeft = 0;
    this.layoutTimers();
    const from = e.img;
    const had = this.hearts;
    this.hearts = Math.min(this.maxHearts, had + (e.hexed > 0 && paired(this.spells, 'siphon') ? 2 : 1));
    this.deed('heals', this.player, this.hearts - had);
    play('heal');
    this.updateHearts();
    this.tweens.add({ targets: this.heartImgs.slice(had, this.hearts), scale: this.heartSize * 1.4, duration: 120, yoyo: true });
    this.floatText(this.player.x, this.player.y, this.hearts - had > 1 ? '+2 hearts' : '+1 heart', '#ff8a9a');
    if (this.hearts - had > 1) this.floatPair('siphon', from);
    // The life flows from the kill to you.
    for (let i = 0; i < 5; i++) {
      const drop = this.add.circle(from.x, from.y, this.cell * 0.09, 0xd62246).setDepth(DEPTH_FX);
      this.tweens.add({ targets: drop, x: this.player.x, y: this.player.y, duration: 260, delay: i * 45, onComplete: () => drop.destroy() });
    }
  }

  // Brambles on your cell for the rest of the floor: you pass, enemies can't. Rank 3 fills the cells next to you too.
  private castThorns() {
    const cells: [number, number][] = [[this.px, this.py]];
    if (this.power('thorns') >= 1) for (const d of this.open[this.py][this.px]) cells.push([this.px + DELTA[d][0], this.py + DELTA[d][1]]);
    const free = cells.filter(([x, y]) => !this.thorns.has(`${x},${y}`) && !this.isNpc(x, y) && !this.isGoal(x, y));
    if (!free.length) {
      this.flashHint('Brambles already grow here', spellInfo('thorns').text);
      return;
    }
    this.spend('thorns');
    for (const [x, y] of free) this.grow(x, y);
  }

  private grow(x: number, y: number) {
    const key = `${x},${y}`;
    if (this.thorns.has(key) || this.isNpc(x, y) || this.isGoal(x, y) || this.glasses.has(key)) return;
    const c = this.cellCenter(x, y);
    const img = this.add.image(c.x, c.y, 'bramble').setScale(0).setAlpha(0.6).setDepth(DEPTH_GROUND);
    this.tweens.add({ targets: img, scale: this.spriteScale() * 1.15, duration: 260, ease: 'Back.easeOut' });
    this.thorns.set(key, img);
  }

  // Brambles on every cell within `reach` steps of you, or of somewhere else.
  private growAround(reach: number, { x, y } = { x: this.px, y: this.py }) {
    for (const key of this.walkDistances(x, y, reach).keys()) this.grow(...(key.split(',').map(Number) as [number, number]));
  }

  // Ward and Thorns, fused: block() has what happens when something hits you, slide() the trail.
  private castBristle() {
    if (this.wardLeft > 0) {
      this.flashHint('Your ward is already up', this.lookOf('ward').text);
      return;
    }
    this.spend('ward');
    this.raiseWard();
    this.briarGlides = BRIAR_GLIDES;
    this.growAround(1);
    this.burst(this.player.x, this.player.y, [0x7fdc6a, 0x4fd69c, 0xd6ffec], 14);
  }

  // Drain and Hex, fused: a heart for each, no kill needed, and what you can't hold becomes a shield. A monster pays once, and one that
  // rose from the dead has nothing left to give.
  private castSiphon() {
    const pays = (e: Enemy) => !e.sipped && e.gold > 0;
    const targets = this.enemies.filter((e) => e.kind !== 'treasure' && !e.dead && this.enemyInSight(e) && (pays(e) || (e.hexed < Infinity && e.kind !== 'looter')));
    const look = this.lookOf('drain');
    if (!targets.length) {
      this.flashHint('No enemy to drain in sight', look.text);
      return;
    }
    this.spend('drain');
    const givers = targets.filter(pays);
    this.hexAll(targets, Infinity);
    for (const e of givers) {
      e.sipped = true;
      const from = { x: e.img.x, y: e.img.y };
      for (let i = 0; i < 6; i++) {
        const drop = this.add.circle(from.x, from.y, this.cell * 0.09, i % 2 ? 0xd62246 : 0xff8fb0).setDepth(DEPTH_FX);
        this.tweens.add({ targets: drop, x: this.player.x, y: this.player.y, duration: 300, delay: i * 45, ease: 'Sine.easeIn', onComplete: () => drop.destroy() });
      }
    }
    if (!givers.length) return;
    const had = this.hearts;
    this.hearts = Math.min(this.maxHearts, had + givers.length);
    const healed = this.hearts - had;
    const spare = givers.length > healed && !this.shield;
    if (healed) {
      this.deed('heals', this.player, healed);
      play('heal');
      this.updateHearts();
      this.tweens.add({ targets: this.heartImgs.slice(had, this.hearts), scale: this.heartSize * 1.4, duration: 120, yoyo: true });
    }
    if (spare) {
      this.shield = true;
      this.shieldBubble.setVisible(true).setScale(0.2);
      this.tweens.add({ targets: this.shieldBubble, scale: 1, duration: 260, ease: 'Back.easeOut' });
    }
    const got = [healed && `+${healed} heart${healed === 1 ? '' : 's'}`, spare && 'a shield'].filter(Boolean).join(' and ');
    if (got) this.floatText(this.player.x, this.player.y, healed ? got : '+1 shield', '#ff8a9a');
  }

  // Cells enemies can't enter: the trader's, the Outcast's, linked mirrors, and brambles (until rank 5, when they walk in and die).
  private solid(x: number, y: number) {
    return this.isNpc(x, y) || this.glasses.has(`${x},${y}`) || (this.thorns.has(`${x},${y}`) && !this.briars());
  }

  // Cells that kill an enemy: fire, an erupting vent, and rank 5 brambles.
  // Whether brambles kill: from Thorns' last rank, and always once they're part of a fused spell.
  private briars() {
    return this.power('thorns') >= 2 || this.fused('bristle') || this.fused('ensnare');
  }

  private deadly(x: number, y: number) {
    const key = `${x},${y}`;
    return this.fires.has(key) || this.erupting(x, y) || (this.thorns.has(key) && this.briars());
  }

  // Whether what's under it kills it now. A champion whose shield just broke gets that moment to live.
  private burns(e: Enemy) {
    return e.kind !== 'ghost' && e.kind !== 'treasure' && this.time.now >= e.spared && !(e.champ && e.stunned > 0) && this.deadly(e.x, e.y);
  }

  // Which spell made this cell deadly, if one did.
  private burnedBy(x: number, y: number): Spell | undefined {
    const key = `${x},${y}`;
    return this.fires.has(key) ? 'ember' : this.thorns.has(key) && this.briars() ? 'thorns' : undefined;
  }

  // The first enemy in sight that way joins you. Fused with Drain, up to three do.
  private castTame(d: Dir) {
    const bound = this.fused('bloodBond');
    const room = (bound ? PACK : 1) - this.pets.length;
    const look = this.lookOf('tame');
    if (room <= 0) {
      this.flashHint(`Your ${this.pet().name} is still in ${bound ? 'all of them' : 'a monster'}`, look.text);
      return;
    }
    const line = this.inReach(d);
    const targets = line.filter((e) => this.tameable(e)).slice(0, room);
    if (!targets.length) {
      this.flashHint(line.length ? 'That one can\'t be taken over' : this.strings > 0 ? 'Nothing stands in that line' : 'No enemy in sight that way', look.text);
      return;
    }
    this.spend('tame');
    this.moving = true;
    this.diving = true;
    let left = targets.length;
    targets.forEach((e, i) => {
      e.banished = true; // held in place until your pet gets there
      for (const t of this.tweens.getTweensOf(e.img)) t.pause();
      // It leaps from wherever it is, or out of you if that's far off.
      const from = this.beast?.img.visible && this.beast.img.alpha > 0.5 ? this.beast.img : this.player;
      const dive = this.add.image(from.x, from.y, spiritFrame(this.pet().key, 0, 'leap')).setScale(this.spriteScale()).setAlpha(SPIRIT_ALPHA).setDepth(DEPTH_FX).setFlipX(e.img.x < from.x);
      this.tweens.add({
        targets: dive,
        x: e.img.x,
        y: e.img.y,
        scale: this.spriteScale() * 0.7,
        ease: 'Quad.easeIn',
        duration: 140 + (Math.hypot(e.img.x - this.player.x, e.img.y - this.player.y) / this.cell) * 35,
        delay: i * 60,
        onComplete: () => {
          dive.destroy();
          if (!e.dead && !this.done) this.tame(e, bound ? 1 : this.power('tame'), paired(this.spells, 'bloodBond'));
          if (--left === 0) this.moving = this.diving = false;
        },
      });
    });
  }

  private tameable(e: Enemy) {
    return !WILD.includes(e.kind) && !e.champ && !e.half && e.rising <= 0;
  }

  // Your spirit pet is in it now: it leaves `enemies`, with nothing of what it was up to.
  private tame(e: Enemy, kills: number, bond: boolean) {
    const { img } = e;
    e.dead = true; // for whatever still holds on to it
    this.enemies = this.enemies.filter((o) => o !== e);
    this.calm(e);
    e.ice?.destroy();
    e.ice = null;
    this.giveBack(e);
    this.tweens.killTweensOf(img);
    const s = img.scaleX;
    img.setTexture(possessedKey(this, e.kind, this.pet().key, this.pet().color)).setScale(s).setAngle(0).setAlpha(1).clearTint();
    this.tweens.add({ targets: img, scaleY: s * 0.93, duration: 500, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    const look = this.pet();
    const ring = this.add.ellipse(img.x, img.y, this.cell * 0.8, this.cell * 0.32, look.color, 0.35).setStrokeStyle(3, look.color);
    const marks = this.add.text(img.x, img.y, '', { fontFamily: READ_FONT, fontSize: `${Math.round(this.cell * 0.28)}px`, color: look.text, stroke: '#14101f', strokeThickness: 4 }).setOrigin(1, 0.5);
    const p: Pet = { img, ring, marks, x: e.x, y: e.y, busy: true, wait: 0, kills, bond };
    this.pets.push(p);
    this.burst(img.x, img.y, [look.color, 0xffe9dc], 12);
    this.dressPet(p);
    this.lightOwl();
    const c = this.cellCenter(e.x, e.y);
    this.tweens.add({ targets: img, x: c.x, y: c.y, duration: 120, onComplete: () => (p.busy = false) });
  }

  // Its hearts, and the ring under it. Out of your sight it shows faintly through the fog, as a lost hero does.
  private dressPet(p: Pet) {
    const near = this.sight.has(`${p.x},${p.y}`);
    p.img.setVisible(true).setAlpha(near ? 1 : 0.6).setDepth(near ? DEPTH_ENEMY - 0.05 : DEPTH_FX);
    p.ring.setPosition(p.img.x, p.img.y + this.cell * 0.36).setDepth(p.img.depth - 0.1).setAlpha(near ? 1 : 0.5);
    p.marks.setText('♥'.repeat(p.kills)).setPosition(p.img.x + this.cell * 0.5, p.img.y - this.cell * 0.32).setDepth(DEPTH_FX).setAlpha(near ? 1 : 0.6); // in its own corner, off whoever walks ahead
  }

  // They walk one behind the other at your heels, and leap at the first monster that comes near them or you.
  private tickPets(time: number, delta: number) {
    [...this.pets, ...this.servants].forEach((p, i) => {
      if (p.kills <= 0) return; // on its way out
      this.stand(p.img, p.busy ? Math.abs(Math.sin(time / 70)) * 1.4 : 0);
      this.dressPet(p);
      p.wait -= delta;
      if (p.busy || p.hunting) return;
      const prey = this.preyOf(p);
      if (prey) {
        this.leap(p, prey);
        return;
      }
      if (p.wait > 0) return;
      const path = this.walkToYou(p.x, p.y);
      if (path.length <= i + 1) {
        p.wait = PET_IDLE_MS;
        return;
      }
      const [x, y] = path[0];
      if (x !== p.x) p.img.setFlipX(x < p.x);
      [p.x, p.y] = [x, y];
      p.busy = true;
      this.lightOwl();
      const c = this.cellCenter(x, y);
      this.tweens.add({ targets: p.img, x: c.x, y: c.y, duration: path.length > PET_HEEL ? FRIEND_HURRY_MS : FRIEND_STEP_MS, onComplete: () => (p.busy = false) });
    });
  }

  // The nearest monster it would leap at. Not at stone, one that's reeling already but wouldn't die of it, or one that can't be hit now.
  private preyOf(p: Pet) {
    const near = this.walkDistances(p.x, p.y, PET_HEEL);
    const { reach, key: who } = p.servant ? { reach: SERVANT_REACH, key: null } : this.pet();
    const heels = near.has(`${this.px},${this.py}`) ? this.walkDistances(this.px, this.py, reach) : null;
    const far = (e: Enemy) => {
      const d = near.get(`${e.x},${e.y}`) ?? Infinity;
      return d <= reach ? d : heels?.has(`${e.x},${e.y}`) ? reach + 1 : Infinity;
    };
    const can = (e: Enemy) => !e.dead && !e.banished && !e.prey && !e.hidden && e.rising <= 0 && e.kind !== 'gargoyle' && e.kind !== 'treasure' && this.time.now >= e.spared && !(e.kind === 'ogre' && who !== 'wolf' && e.stunned > 0 && e.frozen <= 0);
    return this.enemies.filter((e) => can(e) && far(e) < Infinity).sort((a, b) => far(a) - far(b))[0];
  }

  private leap(p: Pet, e: Enemy) {
    p.busy = true;
    p.prey = e;
    e.prey = true;
    for (const t of this.tweens.getTweensOf(e.img)) t.pause();
    if (e.img.x !== p.img.x) p.img.setFlipX(e.img.x < p.img.x);
    play('pounce');
    // Your pet shows for a moment, leaping ahead of the monster it's in.
    const ghost = this.add.image(p.img.x, p.img.y, p.servant ? p.img.texture.key : spiritFrame(this.pet().key, 0, 'leap')).setScale(this.spriteScale() * 1.15).setAlpha(SPIRIT_ALPHA).setDepth(DEPTH_FX).setFlipX(p.img.flipX);
    this.tweens.add({ targets: ghost, x: e.img.x, y: e.img.y, duration: PET_LEAP_MS * 0.8, ease: 'Quad.easeOut' });
    this.tweens.add({ targets: ghost, alpha: 0, scale: this.spriteScale() * 1.6, delay: PET_LEAP_MS * 0.8, duration: 200, onComplete: () => ghost.destroy() });
    this.tweens.add({
      targets: p.img,
      x: e.img.x,
      y: e.img.y,
      duration: PET_LEAP_MS,
      ease: 'Quad.easeIn',
      onComplete: () => {
        p.busy = false;
        p.prey = undefined;
        e.prey = false;
        if (this.done) return;
        [p.x, p.y] = [e.x, e.y];
        this.lightOwl();
        if (e.dead) return; // something else got it first
        const at = { x: e.img.x, y: e.img.y };
        if (p.servant) {
          this.serving = true; // what it kills doesn't rise, or there would be no end to them
          this.fell(e);
          this.serving = false;
        } else this.petFells(e, 'tame');
        if (!e.dead && e.frozen <= 0) for (const t of this.tweens.getTweensOf(e.img)) t.resume();
        p.kills--;
        if (e.dead && p.bond) {
          p.bond = false;
          this.bondHeal(at);
        }
        if (p.kills <= 0) this.partFrom(p);
      },
    });
  }

  // Blood Bond: a heart for the first kill of each. Fused, one you have no room for becomes a shield.
  private bondHeal(from: { x: number; y: number }) {
    const full = this.hearts >= this.maxHearts;
    if (full && (this.shield || !this.fused('bloodBond'))) return;
    if (full) {
      this.shield = true;
      this.shieldBubble.setVisible(true).setScale(0.2);
      this.tweens.add({ targets: this.shieldBubble, scale: 1, duration: 260, ease: 'Back.easeOut' });
    } else {
      this.hearts++;
      this.deed('heals');
      play('heal');
      this.updateHearts();
      this.tweens.add({ targets: this.heartImgs[this.hearts - 1], scale: this.heartSize * 1.4, duration: 120, yoyo: true });
    }
    this.floatText(this.player.x, this.player.y, full ? '+1 shield' : '+1 heart', '#ff8a9a');
    this.floatPair('bloodBond', from);
    for (let i = 0; i < 5; i++) {
      const drop = this.add.circle(from.x, from.y, this.cell * 0.09, 0xd62246).setDepth(DEPTH_FX);
      this.tweens.add({ targets: drop, x: this.player.x, y: this.player.y, duration: 260, delay: i * 45, onComplete: () => drop.destroy() });
    }
  }

  // Familiar: the pet nearest to you takes the hit, and that's the last you see of it. Before a shield, which would last longer than it.
  private petTakes() {
    if (!paired(this.spells, 'familiar')) return false;
    const far = (o: Pet) => Phaser.Math.Distance.Between(o.img.x, o.img.y, this.player.x, this.player.y);
    const [p] = this.pets.filter((o) => o.kills > 0).sort((a, b) => far(a) - far(b));
    if (!p) return false;
    p.kills = 0; // on its way out
    this.tweens.killTweensOf(p.img);
    this.freePrey();
    const look = this.lookOf('swap');
    play('swap');
    play('block');
    this.invulnUntil = this.time.now + this.safeMs();
    this.burst(p.img.x, p.img.y, [look.color, 0xffffff], 8);
    p.img.setPosition(this.player.x, this.player.y).setVisible(true).setAlpha(1).setDepth(DEPTH_FX);
    this.burst(this.player.x, this.player.y, [look.color, 0xffe9dc, 0xffffff], 14);
    this.floatPair('familiar', this.player);
    this.partFrom(p);
    return true;
  }

  // Lets go of whatever no pet or servant is leaping at any more.
  private freePrey() {
    for (const e of this.enemies) if (e.prey && ![...this.pets, ...this.servants].some((o) => o.prey === e && o.kills > 0)) this.unprey(e);
  }

  // The pet that was in the air won't land on it after all.
  private unprey(e: Enemy) {
    e.prey = false;
    if (!e.dead && e.frozen <= 0) for (const t of this.tweens.getTweensOf(e.img)) t.resume();
  }

  // Its work is done: it goes its own way.
  private partFrom(p: Pet) {
    this.pets = this.pets.filter((o) => o !== p);
    this.servants = this.servants.filter((o) => o !== p);
    p.ring.destroy();
    p.marks.destroy();
    this.tweens.killTweensOf(p.img);
    this.burst(p.img.x, p.img.y, [p.servant ? callingInfo('grave').color : this.pet().color, 0xffffff], 12);
    this.tweens.add({ targets: p.img, alpha: 0, angle: p.img.flipX ? -90 : 90, duration: 380, delay: 60, ease: 'Quad.easeIn', onComplete: () => p.img.destroy() });
    if (!this.pets.length && !p.servant) this.release(p);
    this.lightOwl();
  }

  // ---- Your class (src/calling.ts) ----

  private callingRank() {
    return callingRank(this.level);
  }

  /** Whether you play this class, grown at least this far. */
  private trained(key: CallingState['key'], rank = 1) {
    return this.calling.key === key && this.callingRank() >= rank;
  }

  // What the line of timers says about it.
  private callingCount(): [string, number] {
    const { key, n } = this.calling;
    return key === 'grave' ? ['Souls', n] : key === 'duel' ? ['Streak', n] : key === 'path' ? ['Dead ends', n] : key === 'channel' ? ['Channeled', n] : key === 'ward' ? ['Mending', n] : ['', 0];
  }

  private setStreak(n: number) {
    if (this.calling.n === n) return;
    this.calling.n = n;
    this.layoutTimers();
  }

  // A charge for one of your spells, as an orb gives. False if they're all full.
  private callingCharge(at: { x: number; y: number }, lift = 0) {
    const open = this.roomy();
    if (!open.length) return false;
    const sp = this.drawSpell(open);
    this.charges[sp.key]++;
    play('orb');
    this.chargeSparks(at.x, at.y, sp.key);
    this.floatText(at.x, at.y - this.cell * (0.5 + lift), `+1 ${sp.name}`, sp.text);
    this.refreshSpellBar();
    return true;
  }

  // Call for each kill that pays, since the others could be had without end. `glide`: you killed it by gliding into it.
  private callingKill(e: Enemy, glide: boolean) {
    const rank = this.callingRank();
    const { key } = this.calling;
    if (key === 'rage' && this.hearts <= RAGE_HEARTS) for (let i = 0; i < at(RAGE_CHARGES, rank); i++) this.callingCharge(e.img, i * 0.4);
    if (key === 'duel' && glide) {
      this.setStreak(this.calling.n + 1);
      if (this.calling.n % at(DUEL_KILLS, rank) === 0) this.callingCharge(e.img);
    }
    if (key === 'ward' && rank === 3 && !this.shield) {
      if (++this.calling.n >= WARD_MEND) {
        this.calling.n = 0;
        this.shield = true;
        play('ward');
        this.shieldBubble.setVisible(true).setScale(0.2);
        this.tweens.add({ targets: this.shieldBubble, scale: 1, duration: 260, ease: 'Back.easeOut' });
        this.floatText(this.player.x, this.player.y, 'Shield mended!', callingInfo('ward').text);
      }
      this.layoutTimers();
    }
    if (key !== 'grave' || this.serving) return;
    // With no room for another, the last soul waits for one.
    this.calling.n = Math.min(at(GRAVE_KILLS, rank), this.calling.n + 1);
    if (this.calling.n === at(GRAVE_KILLS, rank) && this.servants.length < SERVANTS) {
      this.calling.n = 0;
      this.raiseServant(e, at(SERVANT_KILLS, rank));
    }
    this.layoutTimers();
  }

  /** Whether the Channeler's next cast works at the top rank. */
  private channelReady() {
    return this.calling.key === 'channel' && this.calling.n >= at(CHANNEL_EVERY, this.callingRank()) - 1;
  }

  /** Goldblood: how many swipes longer a torch or a ward lasts for the gold you hold. */
  private goldSwipes(by: typeof GOLD_TORCH) {
    return this.calling.key === 'gold' ? at(by, this.callingRank()) * Math.min(GOLD_STEPS, Math.floor(this.gold / GOLD_STEP)) : 0;
  }

  // Goldblood, grown all the way: paid as you leave, since a reload brings back what the floor began with.
  private payRent() {
    const n = this.trained('gold', 3) ? Math.min(GOLD_RENT_MOST, Math.floor(this.gold / GOLD_RENT)) : 0;
    if (!n) return;
    this.gold += n;
    this.log.gold += n;
    play('gold');
    this.updateGold();
    this.floatText(this.player.x, this.player.y, `+${n} gold`, callingInfo('gold').text);
  }

  // Shade: stand still for long enough and nothing sees you, until you move or, grown all the way, until your next glide is over.
  private tickShade(ms: number) {
    const cell = `${this.px},${this.py}`;
    const gliding = this.moving && this.veiled && this.trained('shade', 3);
    if (gliding) this.stillAt = '';
    else if (this.moving || cell !== this.stillAt) {
      this.still = 0;
      this.stillAt = this.moving ? '' : cell;
    } else this.still += ms;
    const veiled = gliding || (!this.moving && this.still >= at(SHADE_MS, this.callingRank()));
    if (veiled === this.veiled) return;
    this.veiled = veiled;
    this.player.setAlpha(veiled ? SHADE_ALPHA : 1);
    if (!veiled) return;
    play('smoke');
    this.burst(this.player.x, this.player.y, [callingInfo('shade').color, 0x2a2140], 8);
    if (this.decoy) return;
    // Whatever was after you loses you, or it would still come to where it saw you last.
    for (const e of this.enemies) {
      if (['skeleton', 'ogre', 'spider', 'goblin'].includes(e.kind) && e.windup <= 0) e.hunt = null;
      if (e.kind === 'goblin') e.dir = null;
    }
  }

  // Warden: the shield bursts, and what's near reels from it.
  private shockwave(by?: Enemy) {
    const rank = this.callingRank();
    const near = this.walkDistances(this.px, this.py, at(WARD_REACH, rank));
    const wave = this.add.circle(this.player.x, this.player.y, this.cell * 0.5).setStrokeStyle(6, callingInfo('ward').color).setDepth(DEPTH_FX);
    this.tweens.add({ targets: wave, scale: at(WARD_REACH, rank) * 2, alpha: 0, duration: 420, ease: 'Quad.easeOut', onComplete: () => wave.destroy() });
    for (const e of this.enemies) if (e !== by && !e.dead && !e.hidden && e.rising <= 0 && !['gargoyle', 'treasure'].includes(e.kind) && near.has(`${e.x},${e.y}`)) this.reel(e, at(WARD_STUN_MS, rank));
  }

  // It gets up where it fell, once what's left of it is gone. Stone, ghosts and the like leave a skeleton instead.
  private raiseServant(e: Enemy, kills: number) {
    const { color, text } = callingInfo('grave');
    const [x, y] = [e.x, e.y];
    const kind = WILD.includes(e.kind) || e.kind === 'ghost' || e.champ || e.half ? 'skeleton' : e.kind;
    const c = this.cellCenter(x, y);
    const s = this.spriteScale();
    const img = this.add.image(c.x, c.y, possessedKey(this, kind, 'grave', color)).setScale(s, 0);
    const ring = this.add.ellipse(c.x, c.y, this.cell * 0.8, this.cell * 0.32, color, 0.35).setStrokeStyle(3, color);
    const marks = this.add.text(c.x, c.y, '', { fontFamily: READ_FONT, fontSize: `${Math.round(this.cell * 0.28)}px`, color: text, stroke: '#14101f', strokeThickness: 4 }).setOrigin(1, 0.5);
    const p: Pet = { img, ring, marks, x, y, busy: true, wait: 0, kills, bond: false, servant: true };
    this.servants.push(p);
    this.tweens.add({
      targets: img,
      scaleY: s,
      delay: 260,
      duration: 320,
      ease: 'Back.easeOut',
      onStart: () => {
        play('raise');
        this.burst(c.x, c.y, [color, 0xe8e4d4], 12);
        this.floatText(c.x, c.y - this.cell * 0.5, 'Rise!', text);
      },
      onComplete: () => {
        p.busy = false;
        if (p.kills > 0) this.tweens.add({ targets: img, scaleY: s * 0.93, duration: 500, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      },
    });
  }

  // Grown all the way, the servant nearest to you takes a hit, and falls.
  private servantTakes() {
    if (!this.trained('grave', 3)) return false;
    const far = (o: Pet) => Phaser.Math.Distance.Between(o.img.x, o.img.y, this.player.x, this.player.y);
    const [p] = this.servants.filter((o) => o.kills > 0).sort((a, b) => far(a) - far(b));
    if (!p) return false;
    p.kills = 0; // on its way out
    this.tweens.killTweensOf(p.img);
    this.freePrey();
    play('block');
    this.invulnUntil = this.time.now + this.safeMs();
    p.img.setPosition(this.player.x, this.player.y).setScale(this.spriteScale()).setVisible(true).setAlpha(1).setDepth(DEPTH_FX);
    this.floatText(this.player.x, this.player.y, 'Your servant took it!', callingInfo('grave').text);
    this.partFrom(p);
    return true;
  }

  // Pathfinder: the end of a dead end, the first time you get there on this floor. Not where you start, nor the exit's own.
  private scout(x: number, y: number) {
    const key = `${x},${y}`;
    if (this.calling.key !== 'path' || this.done || this.open[y][x].size !== 1 || this.ends.has(key) || this.isDoor(x, y) || (x === this.startX && y === this.startY)) return;
    this.ends.add(key);
    this.calling.n++;
    const c = this.cellCenter(x, y);
    if (this.trained('path', 3) && this.ends.size === PATH_HEART && this.hearts < this.maxHearts) {
      this.hearts++;
      play('heal');
      this.updateHearts();
      this.floatText(c.x, c.y - this.cell * 0.9, '+1 heart', '#ff8a9a');
    }
    if (this.calling.n % at(PATH_ENDS, this.callingRank()) !== 0 || !this.callingCharge(c)) {
      this.gold += PATH_GOLD;
      this.log.gold += PATH_GOLD;
      play('gold');
      this.updateGold();
      this.floatText(c.x, c.y - this.cell * 0.5, `+${PATH_GOLD} gold`, '#ffd166');
    }
    this.burst(c.x, c.y, [callingInfo('path').color, 0xffffff], 8);
    this.layoutTimers();
  }

  // Berserker, grown all the way: once in each zone, the hit that would end the run doesn't. Saved at once, so a reload can't bring it back.
  private refuse(n: number) {
    if (!this.trained('rage', 3) || this.hearts > n || this.calling.zone === this.zone()) return false;
    this.calling.zone = this.saved.calling.zone = this.zone();
    this.save();
    this.invulnUntil = this.time.now + this.safeMs();
    const { color, text } = callingInfo('rage');
    play('block');
    shake(this, 200, 0.01);
    this.burst(this.player.x, this.player.y, [color, 0xffd166, 0xffffff], 18);
    this.floatText(this.player.x, this.player.y, 'Not yet!', text);
    this.tweens.add({ targets: this.player, alpha: 0.25, duration: 100, yoyo: true, repeat: Math.round(5 * this.safeRate()) - 1, onComplete: () => this.player.setAlpha(1) });
    return true;
  }

  // ---- Your spirit pet (src/spirit.ts) ----

  /** The one you picked. Only a floor opened by hand in testing can have the spell and no pet. */
  private pet() {
    return spiritInfo(this.spirit ?? 'wolf');
  }

  // Puts it at your heels while you hold the spell, and takes it away when you don't.
  private fitBeast() {
    const wanted = !!this.spirit && !!knownOf(this.spells, 'tame');
    if (wanted === !!this.beast) return;
    if (this.beast) {
      this.burst(this.beast.img.x, this.beast.img.y, [0xffffff], 8);
      this.beast.img.destroy();
      this.beast = null;
      return;
    }
    const img = this.add.image(this.player.x, this.player.y, this.spirit!).setScale(this.spriteScale() * 0.9).setAlpha(0);
    this.beast = { img, x: this.px, y: this.py, busy: false, wait: 0 };
  }

  // It jumps out of a monster that's done, and runs back to you.
  private release(from: Pet) {
    const b = this.beast;
    if (!b) return;
    this.tweens.killTweensOf(b.img);
    [b.x, b.y] = [from.x, from.y];
    b.img.setPosition(from.img.x, from.img.y);
    b.busy = false;
    b.wait = 160;
  }

  private tickBeast(time: number, delta: number) {
    const b = this.beast;
    if (!b) return;
    const out = !this.diving && !this.pets.length;
    b.img.setVisible(out);
    if (!out) return;
    const near = this.sight.has(`${b.x},${b.y}`);
    b.img.setTexture(spiritFrame(this.pet().key, time, b.busy ? 'run' : 'stand')).setAlpha(near ? SPIRIT_ALPHA : 0.5).setDepth(near ? DEPTH_ENEMY - 0.06 : DEPTH_FX);
    this.stand(b.img, b.busy ? 0.6 : this.pet().key === 'owl' ? 1.5 + Math.sin(time / 260) : 0);
    b.wait -= delta;
    if (b.busy || b.wait > 0) return;
    const path = this.walkToYou(b.x, b.y);
    if (path.length <= (this.friend?.following ? 2 : 1)) {
      b.wait = PET_IDLE_MS;
      return;
    }
    if (path.length > SPIRIT_LOST) path.splice(0, path.length - 2); // it turns up beside you
    const [x, y] = path[0];
    const c = this.cellCenter(x, y);
    if (Math.abs(b.img.x - c.x) > 1) b.img.setFlipX(c.x < b.img.x);
    if (Math.abs(x - b.x) + Math.abs(y - b.y) > 1) b.img.setPosition(c.x, c.y);
    [b.x, b.y] = [x, y];
    b.busy = true;
    this.tweens.add({ targets: b.img, x: c.x, y: c.y, duration: path.length > PET_HEEL ? FRIEND_HURRY_MS : FRIEND_STEP_MS, onComplete: () => (b.busy = false) });
  }

  // What a monster your pet is in does to another: with the Wolf in it, even an ogre dies.
  private petFells(e: Enemy, by: Spell) {
    if (this.pet().key === 'wolf') this.killEnemy(e, null, by);
    else this.fell(e, by);
  }

  // With the Owl, you see all around the monster it's in.
  private lightOwl() {
    if (this.pet().key !== 'owl' || (!this.pets.length && !this.owlLit.size)) return;
    this.owlLit = new Set(this.pets.filter((p) => p.kills > 0).flatMap((p) => [...this.walkDistances(p.x, p.y, OWL_SIGHT).keys()]));
    this.updateFog(this.px, this.py);
  }

  // Everything in sight but looters (which already wander) forgets you and wanders like one, so gliding into it is safe.
  private castHex() {
    const ms = this.power('hex');
    const targets = this.enemies.filter((e) => e.kind !== 'looter' && e.hexed < ms && this.enemyInSight(e));
    if (!targets.length) {
      this.flashHint('No enemy to hex in sight', spellInfo('hex').text);
      return;
    }
    this.spend('hex');
    this.hexAll(targets, ms);
  }

  private hexAll(targets: Enemy[], ms: number, says = '?', color = spellInfo('hex').text) {
    for (const e of targets) {
      if (e.windup > 0) this.calm(e);
      if (e.kind === 'mage') e.img.setTexture('mage');
      e.hexed = Math.max(e.hexed, ms); // a new hex never cuts a longer one short
      e.glide = null;
      e.hunt = null;
      e.dir = null;
      e.wait = 400;
      if (e.frozen <= 0) e.img.setTint(HEX_TINT);
      this.burst(e.img.x, e.img.y, [0xcfd3e6, HEX_TINT], 8);
      this.floatText(e.img.x, e.img.y, says, color);
    }
  }

  // A copy of you, which every monster takes for you until it falls apart.
  private castDecoy() {
    if (this.decoy) {
      this.flashHint('Your decoy still stands', spellInfo('decoy').text);
      return;
    }
    this.spend('decoy');
    this.leaveDecoy(this.px, this.py);
  }

  private leaveDecoy(x: number, y: number) {
    this.dropDecoy();
    const c = this.cellCenter(x, y);
    const s = this.spriteScale();
    const img = this.add.image(c.x, c.y, heroLook()).setScale(s).setFlipX(this.player.flipX).setTint(DECOY_TINT);
    this.tweens.add({ targets: img, scaleY: s * 0.92, duration: 420, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    this.decoy = { x, y, left: this.power('decoy'), arm: LURE_ARM_MS, zaps: ROD_ZAPS, gap: ROD_GAP_MS, img };
    this.burst(c.x, c.y, [0xd8b27a, 0xf0d79a, 0xa8783a], 12);
    this.tickDecoy(0);
  }

  // It shows through the fog, so you know where they're heading, and flickers near the end.
  private tickDecoy(delta: number) {
    const d = this.decoy!;
    d.left -= delta;
    if (d.left <= 0) {
      this.dropDecoy();
      return;
    }
    // Fused with Blink, it's a trap: it goes off as soon as something is next to it.
    if (this.fused('vanish') && (d.arm -= delta) <= 0) {
      const near = this.walkDistances(d.x, d.y, 1);
      if (this.enemies.some((e) => !e.dead && !e.banished && e.frozen <= 0 && e.kind !== 'treasure' && near.has(`${e.x},${e.y}`))) {
        this.dropDecoy();
        this.explode(d.x, d.y, 'vanish', 'blink');
        return;
      }
    }
    // Fused with Lightning, it strikes what comes near, one at a time, and falls apart with the last.
    if (this.fused('lightningRod') && (d.gap -= delta) <= 0 && this.strikeAround(d.x, d.y, new Set(), 1)) {
      play('lightning');
      d.gap = ROD_GAP_MS;
      if (--d.zaps <= 0) {
        this.dropDecoy();
        return;
      }
    }
    const clear = this.sight.has(`${d.x},${d.y}`);
    const flicker = d.left < THAW_WARN_MS && Math.floor(d.left / 110) % 2 === 0;
    d.img.setDepth(clear ? DEPTH_ENEMY - 0.1 : DEPTH_FX).setAlpha((clear ? 0.85 : 0.55) * (flicker ? 0.4 : 1));
  }

  private dropDecoy() {
    if (!this.decoy) return;
    const { img } = this.decoy;
    this.decoy = null;
    this.tweens.killTweensOf(img);
    this.burst(img.x, img.y, [0xd8b27a, 0xa8783a], 10);
    img.destroy();
  }

  // Leaves a mark on your cell. Tapping the spell again jumps back to it, once or more by rank.
  private castRecall() {
    this.spend('recall');
    this.placeMark(this.px, this.py, this.power('recall'));
    this.flashHint(`Marked. Tap ${this.lookOf('recall').name} again to jump back`, this.lookOf('recall').text);
  }

  // Fused with Ward: block() has what happens when something hits you.
  private castHomeward() {
    const look = this.lookOf('ward');
    this.spend('ward');
    this.placeMark(this.px, this.py, HOME_JUMPS);
    this.raiseWard();
    this.flashHint(`A hit will send you back here. Or tap ${look.name} again`, look.text, 2600);
  }

  // It pulses, and shows through the fog.
  private placeMark(x: number, y: number, jumps: number, free = false) {
    const c = this.cellCenter(x, y);
    const img = this.add.image(c.x, c.y, 'icon-recall').setScale(this.spriteScale() * 0.8);
    this.mark = { x, y, jumps, free, img };
    this.burst(c.x, c.y, [0x1fc7b6, 0xc4fff6], 8);
    this.tickMark(this.time.now);
    this.refreshSpellBar();
  }

  private tickMark(time: number) {
    const m = this.mark!;
    const clear = this.sight.has(`${m.x},${m.y}`);
    m.img.setDepth(clear ? DEPTH_GROUND : DEPTH_FX).setAlpha((clear ? 0.75 : 0.5) + Math.sin(time / 260) * 0.15);
    if (!this.recalling || this.moving) return;
    this.recalling = false;
    if (this.chill <= 0) this.jumpBack();
    this.refreshSpellBar();
  }

  private jumpBack() {
    const m = this.mark!;
    if (this.moving) {
      this.recalling = true;
      this.forget();
      return;
    }
    const { x, y } = m;
    const left = { x: this.px, y: this.py };
    const here = x === this.px && y === this.py;
    if (here || this.spiked(x, y)) {
      play('deny');
      this.flashHint(here ? 'You\'re standing on your mark' : 'Spikes cover your mark', this.lookOf('recall').text);
      return;
    }
    if (--m.jumps <= 0) {
      this.mark = null;
      this.tweens.add({ targets: m.img, alpha: 0, scale: m.img.scale * 1.8, delay: 130, duration: 260, onComplete: () => m.img.destroy() });
    } else this.flashHint(`Your mark is good for ${m.jumps} more jump${m.jumps === 1 ? '' : 's'}`, this.lookOf('recall').text);
    this.warpTo(x, y, [0x1fc7b6, 0xc4fff6, 0x0f7f76], () => {
      if (this.fused('aftershock')) {
        this.breakAround(left.x, left.y);
        this.explode(left.x, left.y, null, 'recall');
        this.breakAround(x, y);
        this.updateFog(x, y);
      }
      if (paired(this.spells, 'aftershock')) this.explode(x, y, 'aftershock', 'recall');
      if (paired(this.spells, 'homeward') && this.wardLeft < this.power('ward')) {
        this.raiseWard();
        this.floatPair('homeward', { x: this.player.x, y: this.player.y - this.cell * 0.6 }); // over Aftershock's name
      }
    });
  }

  // You vanish and turn up on a cell where you, or your decoy, once stood. `there` runs as you arrive, before anything on the cell does.
  private warpTo(x: number, y: number, colors: number[], there: () => void) {
    play('recallBack');
    this.moving = true;
    this.settle();
    this.pose?.stop();
    this.player.setAngle(0);
    this.slideDir = null; // you drop onto things rather than running into them
    this.invulnUntil = Math.max(this.invulnUntil, this.time.now + 290 + RECALL_GRACE_MS);
    const s = this.spriteScale();
    this.burst(this.player.x, this.player.y, colors, 8);
    this.tweens.add({
      targets: this.player,
      alpha: 0,
      scale: s * 0.2,
      duration: 130,
      onComplete: () => {
        const c = this.cellCenter(x, y);
        this.px = x;
        this.py = y;
        this.player.setPosition(c.x, c.y);
        this.burst(c.x, c.y, colors, 10);
        this.updateFog(x, y);
        there();
        this.arriveAt(x, y);
        this.tweens.add({
          targets: this.player,
          alpha: 1,
          scale: s,
          duration: 160,
          onComplete: () => {
            const e = this.enemyMeeting(x, y, x, y);
            if (e && this.repels(e)) {
              // An ogre stands there: off to the side, to a cell that's free.
              const side = [...this.open[y][x]].map((d) => [x + DELTA[d][0], y + DELTA[d][1]]).find(([cx, cy]) => !this.isNpc(cx, cy) && !this.glasses.has(`${cx},${cy}`) && !this.spiked(cx, cy) && !this.enemyAt(cx, cy));
              const [bx, by] = side ?? [x, y];
              this.bounceTo(bx, by, () => {
                this.moving = false;
                this.arriveAt(bx, by);
                if (!this.done && this.isGoal(bx, by)) this.landAtExit();
              });
              this.bumpOgre(e, false);
              return;
            }
            this.moving = false;
            if (e) this.collide(e, true);
          },
        });
      },
    });
  }

  // What landing on a cell sets off, however you got there.
  private arriveAt(x: number, y: number) {
    this.tread(x, y);
    this.takeTorch(`${x},${y}`);
    this.takeOrb(`${x},${y}`);
    this.takeCoin(`${x},${y}`);
    this.takeKey();
    this.pull(x, y);
    this.tripBomb(x, y);
    this.tripRune(x, y);
    this.updateFog(x, y);
    this.tearWeb(x, y);
    this.tryDoor(x, y);
  }

  // Opens every wall of a cell, but never the outer one.
  private breakAround(x: number, y: number) {
    this.breakWalls((Object.keys(DELTA) as Dir[]).filter((d) => (!this.open[y][x].has(d) || this.gateAt(x, y, d)) && this.inBounds(x + DELTA[d][0], y + DELTA[d][1])).map((d) => ({ x, y, d })));
  }

  // Aftershock at your mark, or a fused decoy: kills what's near, but only stuns ogres. Walls stop it.
  private explode(x: number, y: number, pair: PairKey | null, by: Spell) {
    const c = this.cellCenter(x, y);
    const near = this.walkDistances(x, y, AFTERSHOCK_REACH);
    play('blast');
    for (const key of near.keys()) {
      const [cx, cy] = key.split(',').map(Number);
      const p = this.cellCenter(cx, cy);
      this.burst(p.x, p.y, [0xff6b35, 0xfff3a0, 0x1fc7b6], 7);
    }
    const ring = this.add.circle(c.x, c.y, this.cell * 0.5).setStrokeStyle(5, 0xff8a5c).setDepth(DEPTH_FX);
    this.tweens.add({ targets: ring, scale: 4, alpha: 0, duration: 340, ease: 'Cubic.easeOut', onComplete: () => ring.destroy() });
    hitStop(this, 50);
    shake(this, 180, 0.01);
    if (pair) this.floatPair(pair, c);
    for (const e of [...this.enemies]) {
      if (e.dead || e.banished || !(near.has(`${e.x},${e.y}`) || (e.stepping && near.has(`${e.fx},${e.fy}`)))) continue;
      this.fell(e, by);
    }
  }

  private tickHex(e: Enemy, delta: number) {
    // Now and then a heart, so you can tell which one is Wick's friend.
    const beat = (ms: number) => Math.floor(ms / FRIENDLY_BEAT_MS);
    if (e.friend && e.img.visible && beat(this.time.now) !== beat(this.time.now - delta)) this.floatText(e.img.x, e.img.y, '♥', FRIENDLY_TEXT);
    e.hexed -= delta;
    if (e.hexed > 0) {
      if (e.hexed < HEX_WARN_MS) e.img.setTint(Math.floor(e.hexed / 130) % 2 ? HEX_TINT : 0xffffff);
      return;
    }
    e.hexed = 0;
    e.img.clearTint();
    e.dir = null; // it has to spot you again
  }

  // ---- Trader ----

  private placeTrader(tries: number) {
    if (this.level >= NO_TRADER_FROM) return true;
    const spot = this.npcSpot('trader', tries);
    if (spot) [this.traderX, this.traderY] = spot;
    return !!spot;
  }

  // A free dead end (so nobody blocks the way), away from the start if possible, or at a `share` (least and most) of the way to the farthest one. Null if there isn't one.
  // `exit`: measure from the exit instead of from the start.
  private npcSpot(who: string, tries: number, share?: [number, number], exit = false) {
    const ends = [...this.walkDistances(exit ? this.goalX : this.startX, exit ? this.goalY : this.startY, Infinity)]
      .map(([key, d]) => ({ xy: key.split(',').map(Number) as [number, number], d }))
      .filter(({ xy: [x, y] }) => !(x === this.startX && y === this.startY) && !this.isGoal(x, y) && !this.isNpc(x, y) && this.open[y][x].size === 1);
    if (!ends.length) return null;
    const most = Math.max(...ends.map(({ d }) => d));
    const far = ends.filter(({ d }) => (share ? d >= most * share[0] && d <= most * share[1] : d >= TRADER_MIN_DIST));
    const pick = pickFrom(far.length ? far : ends, this.dice(`${who} ${tries}`));
    return pick.xy;
  }

  // The trader, the Outcast, the Runesmith, a vault, a cursed chest, a goblin's stall or a lost hero who's still waiting stands here. Their cells are solid, to you and to enemies.
  private isNpc(x: number, y: number) {
    return (x === this.traderX && y === this.traderY) || (x === this.outcastX && y === this.outcastY) || (x === this.smithX && y === this.smithY) || (x === this.twinsX && y === this.twinsY) || (x === this.vaultX && y === this.vaultY) || (x === this.chestX && y === this.chestY) || (x === this.friendX && y === this.friendY) || this.stalls.some((s) => s.x === x && s.y === y);
  }

  private meet(at: { x: number; y: number } | null) {
    const stall = at && this.stalls.find((s) => s.x === at.x && s.y === at.y);
    if (stall) this.visitStall(stall);
    else if (at && at.x === this.outcastX && at.y === this.outcastY) this.openBet();
    else if (at && at.x === this.smithX && at.y === this.smithY) this.talkToSmith();
    else if (at && at.x === this.twinsX && at.y === this.twinsY) this.meetFuser();
    else if (at && at.x === this.vaultX && at.y === this.vaultY) this.tryVault();
    else if (at && at.x === this.chestX && at.y === this.chestY) this.tryChest();
    else if (at && at.x === this.friendX && at.y === this.friendY) this.talkToFriend();
    else this.openShop();
  }

  private addTrader() {
    const c = this.cellCenter(this.traderX, this.traderY);
    const s = this.spriteScale();
    const light = this.halo(c.x + this.cell * 0.25, c.y + this.cell * 0.1, 0xffc766);
    this.trader = this.add.image(c.x, c.y, 'trader').setScale(s).setDepth(DEPTH_TRADER);
    this.halos.push({ of: this.trader, light, alpha: 0.45 });
    this.tweens.add({ targets: this.trader, scaleY: s * 0.95, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    this.trader.setInteractive({ useHandCursor: true });
    this.trader.on('pointerup', (p: Phaser.Input.Pointer) => {
      if (!this.isTap(p) || this.paused || this.moving || this.done) return;
      if (this.beside(this.traderX, this.traderY)) this.openShop();
      else this.flashHint('Glide into the trader to shop', '#ffd166');
    });
  }

  // You're one open step away.
  private beside(x: number, y: number) {
    return [...this.open[this.py][this.px]].some((d) => this.px + DELTA[d][0] === x && this.py + DELTA[d][1] === y);
  }

  private buildShop() {
    const shade = this.add.rectangle(360, 640, 720, 1280, 0x000000, 0.75).setInteractive(); // swallows taps
    const panel = frame(this, 360, 640, 660, 968, GOLD, PANEL).setInteractive();
    const face = this.add.image(140, 262, 'trader').setScale(8);
    const title = this.add.text(230, 225, 'The Trader', { fontFamily: PIXEL_FONT, letterSpacing: 1, fontSize: '48px', color: '#ffd166' }).setOrigin(0, 0.5);
    const coin = this.add.image(250, 290, 'coin').setScale(3);
    this.shopGold = this.add.text(284, 290, '', { fontFamily: READ_FONT, fontSize: '34px', color: '#ffd166', fontStyle: 'bold' }).setOrigin(0, 0.5);
    const tabbed = this.level >= SPECIALS_FROM;
    this.shopMsg = this.add.text(360, tabbed ? 351 : 380, '', { fontFamily: READ_FONT, fontSize: '28px', color: '#e9d8ff' }).setOrigin(0.5);
    const wares = this.wares();
    const goods = wares.filter((it) => !isSpecial(it.key));
    const gap = 136; // room for four: the level-up card's row is there even without Rare goods
    const top = tabbed ? 508 : 482;
    const rows = wares.map((it) => {
      const special = isSpecial(it.key);
      const i = special ? wares.indexOf(it) - goods.length : goods.indexOf(it);
      const h = gap - 20;
      const bg = frame(this, 0, 0, 588, h, DULL, PANEL);
      const icon = this.add.image(-244, 0, it.key).setScale(4.5);
      const name = this.add.text(-196, -34, it.name, { fontFamily: READ_FONT, fontSize: '30px', color: it.text, fontStyle: 'bold' }).setOrigin(0, 0.5);
      const desc = this.add.text(-196, 0, it.desc, { fontFamily: READ_FONT, fontSize: '24px', color: '#cbb8e8' }).setOrigin(0, 0.5);
      const c = this.add.image(-183, 35, 'coin').setScale(2.2);
      const price = this.add.text(-162, 35, `${it.price}`, { fontFamily: READ_FONT, fontSize: '32px', color: '#ffd166', fontStyle: 'bold' }).setOrigin(0, 0.5);
      // Orbs and hearts can also be used on the spot, so a full bag doesn't stop you.
      const usable = it.key === 'orb' || it.key === 'heart';
      const buy = this.makeButton(usable ? 66 : special ? 216 : 153, 0, usable ? 96 : special ? 140 : 266, h - 28, 'Buy', 25, () => this.buy(it.key));
      const use = usable ? this.makeButton(204, 0, 164, h - 28, 'Use now', 25, () => (it.key === 'orb' ? this.pickShopSpell() : this.healNow())) : undefined;
      const usual = this.add.text(0, 37, '', { fontFamily: READ_FONT, fontSize: '23px', color: '#8f7cb3' }).setOrigin(0, 0.5);
      const row = this.add.container(360, top + i * gap, [bg, icon, name, desc, price, usual, c, buy, ...(use ? [use] : [])]);
      this.shopRows.set(it.key, { row, desc, price, usual, buy, use });
      return row;
    });
    if (!this.perks.trade) rows.push((this.lockedCard = this.lockedCardRow(top + goods.length * gap, gap - 20)));
    if (tabbed) this.shopTabs = this.add.container(0, 0, [this.makeButton(211, 410, 286, 64, 'Goods', 27, () => this.showTab('goods')), this.makeButton(509, 410, 286, 64, 'Specials', 27, () => this.showTab('specials'))]);
    const leave = this.makeButton(360, tabbed ? 1040 : 1020, 420, 100, 'Leave', 38, () => (this.shopSpells ? this.leaveShopSpells('"Changed your mind?"', '#e9d8ff') : this.closeShop()));
    this.shopLeave = leave.getAt(1) as Phaser.GameObjects.Text;
    this.shopMenu = this.add.container(0, 0, [shade, panel, face, title, coin, this.shopGold, this.shopMsg, ...(this.shopTabs ? [this.shopTabs] : []), ...rows, leave]).setDepth(DEPTH_MENU).setVisible(false);
    this.showRows();
  }

  // Where the level-up card would be, so you know there is one. It isn't one of the wares: tapping it only says how to get it.
  private lockedCardRow(y: number, h: number) {
    const { name, costs } = UPGRADES.find((u) => u.key === 'trade')!;
    const bg = frame(this, 0, 0, 588, h, DULL, PANEL).press();
    bg.on('pointerup', (p: Phaser.Input.Pointer) => {
      if (this.isTap(p)) this.refreshShop(`Buy ${name} with shards between runs`, SCROLL.text);
    });
    const icon = this.add.image(-244, 0, SCROLL.key).setScale(4.5);
    const title = this.add.text(-196, -34, SCROLL.name, { fontFamily: READ_FONT, fontSize: '30px', color: SCROLL.text, fontStyle: 'bold' }).setOrigin(0, 0.5);
    const needs = this.add.text(-196, 0, `Needs the ${name} upgrade`, { fontFamily: READ_FONT, fontSize: '24px', color: '#cbb8e8' }).setOrigin(0, 0.5);
    const how = this.add.text(-196, 35, `${costs[0]} shards, from your next run`, { fontFamily: READ_FONT, fontSize: '24px', color: '#cbb8e8' }).setOrigin(0, 0.5);
    return this.add.container(360, y, [bg, icon, title, needs, how]).setAlpha(0.6);
  }

  private showTab(tab: 'goods' | 'specials') {
    this.shopTab = tab;
    if (tab === 'specials') this.specialsSeen = true;
    this.showRows();
    this.refreshShop(tab === 'specials' ? '"One of each per floor. No bag needed."' : '"Gold for goods, young one."', '#e9d8ff');
  }

  // The wares of the open tab.
  private showRows() {
    for (const [key, { row }] of this.shopRows) row.setVisible(isSpecial(key) === (this.shopTab === 'specials'));
    this.lockedCard?.setVisible(this.shopTab === 'goods');
    this.shopTabs?.setVisible(true);
    this.shopTabs?.list.forEach((c, i) => {
      const [bg, text] = (c as Phaser.GameObjects.Container).list as [Frame, Phaser.GameObjects.Text];
      const on = (i === 1) === (this.shopTab === 'specials');
      bg.look({ trim: on ? GOLD : i ? SPECIALS_COLOR : DULL, fill: on ? STONE : PANEL });
      text.setColor(on ? '#ffd166' : i ? SPECIALS_TEXT : '#8f7cb3');
    });
  }

  // The Specials tab flashes until you've opened it. The shop stops all tweens, so update() calls this.
  private flashSpecials(time: number) {
    if (!this.shopOpen || this.specialsSeen || !this.shopTabs?.visible) return;
    const [bg, text] = (this.shopTabs.list[1] as Phaser.GameObjects.Container).list as [Frame, Phaser.GameObjects.Text];
    const lit = Math.floor(time / FLASH_MS) % 2 === 0;
    bg.look({ trim: lit ? 0xffffff : SPECIALS_COLOR, fill: lit ? SPECIALS_COLOR : PANEL });
    text.setColor(lit ? '#14101f' : SPECIALS_TEXT);
  }

  private openShop(greeting = this.level >= SPECIALS_FROM ? '"You\'ve come far. See my specials!"' : '"Gold for goods, young one."') {
    if (this.paused || this.done) return;
    this.shopOpen = true;
    this.setFrozen(true);
    noteSeen('ware:scroll', ...this.wares().flatMap(({ key }) => (isSpecial(key) ? [`ware:${key}` as const] : [])));
    this.refreshShop(greeting, '#e9d8ff');
    this.shopMenu.setVisible(true);
  }

  private closeShop() {
    if (!this.shopOpen) return;
    this.clearShopSpells();
    this.shopOpen = false;
    this.shopMenu.setVisible(false);
    this.setFrozen(false);
  }

  // Buttons dim when they can't work; tapping one anyway says why.
  private refreshShop(msg: string, color: string) {
    this.shopGold.setText(`${this.gold}   ·   Bag ${this.bag.length}/${this.bagSize}`);
    this.shopMsg.setText(msg).setColor(color);
    for (const o of this.halfTag) o.destroy();
    this.halfTag = halfTag(this, 672, 189, this.halfPrice());
    this.shopMenu.add(this.halfTag);
    for (const it of this.wares()) {
      const room = isSpecial(it.key) ? !this.hasSpecial(it.key) : it.key === 'scroll' ? !this.scrollSold : this.bag.length < this.bagSize;
      const { desc, price, usual, buy, use } = this.shopRows.get(it.key)!;
      desc.setText(it.desc); // a refill's goes by the hearts you're missing
      const less = it.price < it.usual;
      price.setText(`${it.price}`).setColor(less ? heroInfo(this.hero).text : this.under('purse') ? '#ff8a80' : '#ffd166'); // a curse can change it on the way
      usual.setText(less ? `usually ${it.usual}` : '').setX(price.x + price.width + 10);
      const rich = this.gold >= it.price;
      buy.setAlpha(rich && room ? 1 : 0.45);
      use?.setAlpha(rich && (it.key === 'heart' ? this.hearts < this.maxHearts : !this.spellsFull()) ? 1 : 0.45);
    }
  }

  // What anyone asks you for something: more, with a Marked purse, and half for the first thing Nib buys on a floor. Every price goes through here once.
  private cost(price: number) {
    return this.forNib(this.usual(price));
  }

  // Without Nib's half price: what it says beside it.
  private usual(price: number) {
    return price * (this.under('purse') ? PURSE : 1);
  }

  private forNib(price: number) {
    return this.halfPrice() === 'ready' ? halved(price) : price;
  }

  private halfPrice(): HalfPrice {
    return this.hero !== 'nib' ? undefined : this.halvedOn === this.level ? 'used' : 'ready';
  }

  // Call it as gold is paid. True if that used up the half price. It's saved or undone together with the purchase: see sellRare().
  private useHalfPrice(price: number) {
    if (price <= 0 || this.halfPrice() !== 'ready') return false;
    this.halvedOn = this.level;
    return true;
  }

  // The rest of what he sells.
  private rares() {
    return [SCROLL, ...SPECIALS].map((w) => ({ ...w, price: this.cost(w.price), usual: this.usual(w.price) }));
  }

  // Everyday items, at this depth's prices.
  private goods() {
    const zone = Math.floor((this.level - 1) / ZONE_FLOORS);
    return ITEMS.map((i) => {
      const price = i.price + Math.round(i.rise * zone);
      return { ...i, desc: i.key === 'heart' ? this.refillText() : i.desc, price: this.cost(price), usual: this.usual(price) };
    });
  }

  private wares(): { key: Ware; name: string; price: number; usual: number; text: string; desc: string }[] {
    return [...this.goods(), ...this.rares().filter(({ key }) => (key === 'scroll' ? this.perks.trade : this.level >= SPECIALS_FROM))];
  }

  private hasSpecial(key: Special) {
    return key === 'brew' ? this.potion : key === 'watch' ? this.watching : this.kitSold || this.trapproof; // Fojo has no use for a trap kit
  }

  // Like everything bought here, it isn't saved until you leave the floor: a reload brings back the gold instead.
  private buySpecial(key: Special) {
    const it = SPECIALS.find((s) => s.key === key)!;
    if (this.hasSpecial(key)) {
      this.refreshShop(key === 'kit' && this.trapproof ? '"A trap kit? For you? Keep your gold."' : it.sold, '#ff8a80');
      return;
    }
    const price = this.cost(it.price);
    if (!this.afford(price)) return;
    this.pay(price);
    this.takeSpecial(key);
    this.refreshShop(it.bought, it.text);
  }

  private takeSpecial(key: Special) {
    if (key === 'brew') this.potion = true;
    else if (key === 'watch') {
      this.watching = true;
      for (const e of this.enemies) this.showEnemy(e);
    } else {
      this.kit = KIT_USES;
      this.kitSold = true;
      this.layoutTimers();
    }
  }

  // ---- The goblin market ----

  // Like placeOutcast(): true once every stall has a dead end, or if this floor has none.
  private placeStalls(tries: number) {
    this.stalls = [];
    const rares = shuffle([...RARES], this.dice('market specials'));
    for (let i = 0; this.is('market') && i < STALLS; i++) {
      const spot = this.npcSpot(`stall ${this.stalls.length}`, tries);
      if (!spot) return false;
      this.stalls.push({ x: spot[0], y: spot[1], rare: rares[i], seen: !!this.perks.map });
    }
    return true;
  }

  private addStalls() {
    const scale = this.spriteScale();
    for (const s of this.stalls) {
      const c = this.cellCenter(s.x, s.y);
      const light = this.halo(c.x, c.y, 0x8fe06a);
      s.img = this.add.image(c.x, c.y, 'hawker').setScale(scale * 1.1).setDepth(DEPTH_TRADER).setInteractive({ useHandCursor: true });
      this.halos.push({ of: s.img, light, alpha: 0.5 });
      // What only he sells hangs above him, or a coin once that's gone.
      s.icon = this.add.image(c.x, c.y - this.cell * 0.42, this.stallIcon(s.rare)).setScale(scale * 0.6).setDepth(DEPTH_TRADER);
      this.tweens.add({ targets: s.icon, y: c.y - this.cell * 0.5, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      s.img.on('pointerup', (p: Phaser.Input.Pointer) => {
        if (!this.isTap(p) || this.paused || this.moving || this.done) return;
        if (this.beside(s.x, s.y)) this.visitStall(s);
        else this.flashHint('Glide into the stall to see what it sells', strangeInfo('market').text);
      });
    }
  }

  // What all the stalls sell right now: only things you can use, besides what you've bought.
  private stock() {
    const useful: Record<Bargain, boolean> = {
      heart: this.hearts < this.maxHearts,
      shield: !this.shield && !this.bag.includes('shield'),
      scroll: true,
      brew: !this.hasSpecial('brew'),
      watch: !this.hasSpecial('watch'),
      kit: !this.hasSpecial('kit'),
    };
    return stockOf(this.strange.deal ?? [], this.bargains, (b) => useful[b]);
  }

  private soldOut() {
    return this.stock().every((b) => this.bargains.includes(b));
  }

  private isSpent(rare: Rare) {
    return !!this.strange.spent?.includes(rare);
  }

  private emptied({ rare }: { rare: Rare }) {
    return this.isSpent(rare) && this.soldOut();
  }

  private stolenHere() {
    return dealStolen({ spells: this.spells, relics: this.relics, floor: this.level, strange: this.strange.kind }, this.dice('stolen relic'));
  }

  private stallIcon(rare: Rare) {
    if (this.isSpent(rare)) return 'coin';
    if (rare !== 'relic') return rare === 'sack' ? 'sack' : 'bloodKnife';
    const deal = this.stolenHere();
    return deal ? relicInfo(deal.relic).icon : 'coin';
  }

  private visitStall(stall: { rare: Rare; x: number; y: number }) {
    if (this.paused || this.done) return;
    if (this.emptied(stall)) {
      this.flashHint('"All gone! Come back never."', strangeInfo('market').text);
      return;
    }
    const { rare } = stall;
    const keys = this.stock(); // the same rows until you leave
    this.stolen = this.isSpent('relic') ? null : this.stolenHere();
    let after = () => {}; // what shows in the maze waits until the menu is closed
    this.setFrozen(true);
    this.closeSmith = openStall(this, {
      wares: () => {
        const all = [...this.goods(), ...this.rares()];
        return keys.map((key) => {
          const ware = all.find((w) => w.key === key)!;
          return { ...ware, key, desc: key === 'heart' ? heartsText(this.refillNow()) : ware.desc, price: this.forNib(Math.ceil(ware.usual / 2)) };
        });
      },
      special: () => this.specialOf(rare),
      spells: () => this.spells,
      hero: this.hero,
      half: () => this.halfPrice(),
      sold: (key) => this.bargains.includes(key),
      gold: () => this.gold,
      depth: DEPTH_MENU,
      onBuy: ({ key, price }) => this.buyBargain(key, price),
      onSpecial: (spell) => {
        const got = rare === 'relic' ? this.buyStolen() : rare === 'sack' ? this.buySack(stall) : this.bleedFor(spell!);
        if (got.after) after = got.after;
        return got.say;
      },
      onClose: () => {
        this.closeSmith = undefined;
        this.setFrozen(false);
        for (const s of this.stalls) s.icon?.setTexture(this.stallIcon(s.rare)).setVisible(s.seen && !this.emptied(s));
        after();
      },
    });
  }

  // This stall's own special as it is now. `no`: why you can't have it.
  private specialOf(rare: Rare): Offer {
    const sold = this.isSpent(rare);
    if (rare === 'relic') {
      const no = this.curse ? `One curse at a time: ${floorsLeft(this.curse.left)}` : this.stolen || sold ? undefined : 'You already have every relic';
      return { key: rare, sold, no, price: this.cost(RELIC_PRICE), usual: this.usual(RELIC_PRICE), deal: this.stolen ?? undefined };
    }
    if (rare === 'sack') return { key: rare, sold, price: this.cost(MYSTERY_PRICE), usual: this.usual(MYSTERY_PRICE) };
    const no = this.spells.every((k) => k.rank >= MAX_RANK) ? 'Your spells are all at the top rank' : this.hearts <= 1 ? 'He won\'t take your last heart' : undefined;
    return { key: rare, sold, no, price: 0, usual: 0 };
  }

  // Unlike the bargains, the specials go into the save at once, with what they cost, so a reload can't take back a catch.
  private sellRare(rare: Rare, price: number, what: string) {
    // Only the half price this purchase used is saved with it. One used on the trader's goods is undone by a reload, like those are.
    if (this.pay(price)) this.saved.halvedOn = this.level;
    this.saved.gold = Math.max(0, this.saved.gold - price);
    this.strange.spent = [...(this.strange.spent ?? []), rare];
    this.saved.strange = { ...this.strange };
    this.log.deals.push({ floor: this.level, what });
  }

  private buyStolen() {
    const { relic, curse } = this.stolen!;
    this.sellRare('relic', this.cost(RELIC_PRICE), `${relic} for ${curse}`);
    this.gainRelic(relic);
    this.curse = { key: curse, left: STOLEN_CURSE, kills: 0 };
    this.saved.curse = { ...this.curse };
    this.save();
    play('curse');
    const { name, text } = curseInfo(curse);
    const after = () => {
      this.wearCurse();
      this.flashHint(`${name}! Clear ${STOLEN_CURSE} floors to lift it`, text, 3200);
    };
    return { say: `The ${relicInfo(relic).name} is yours. So is the curse`, after };
  }

  private buySack(stall: { x: number; y: number }): { say: string; after?: () => void } {
    const price = this.cost(MYSTERY_PRICE);
    const useful: Record<SackPrize, boolean> = { gold: true, card: true, shield: !this.shield, charges: !this.spellsFull() };
    const got = openSack(this.dice('sack'), (p) => useful[p]);
    this.sellRare('sack', price, `sack: ${got}`);
    let say = '';
    let after: (() => void) | undefined;
    if (got === 'looter') {
      play('snatch');
      say = `A looter! He jumps out and grabs your ${price} gold`;
      after = () => this.looseLooter(stall, price);
    } else if (got === 'gold') {
      this.gold += MYSTERY_GOLD;
      this.saved.gold += MYSTERY_GOLD;
      this.log.gold += MYSTERY_GOLD;
      this.updateGold();
      say = `${MYSTERY_GOLD} gold! "Wait, that was in there?"`;
    } else if (got === 'shield') {
      this.shield = this.saved.shield = true;
      this.shieldBubble.setVisible(true).setScale(1);
      say = 'A shield! It\'s up already, and blocks 1 hit';
    } else if (got === 'charges') {
      for (const { key } of this.spells) this.charges[key] = this.saved.charges[key] = this.cap(key);
      this.refreshSpellBar();
      say = 'Bottled magic! All your spells are full';
    } else {
      this.picks++;
      this.saved.picks++;
      say = 'A level-up card! It\'s waiting on the next floor';
    }
    this.save();
    if (got !== 'looter') play('loot');
    return { say, after };
  }

  // He starts a few steps off, on your way out, and runs until something kills him.
  private looseLooter(from: { x: number; y: number }, loot: number) {
    const at = this.cellCenter(from.x, from.y);
    this.burst(at.x, at.y, [0xa8743f, 0xc9975c, 0xffd166], 14);
    const near = [...this.walkDistances(this.px, this.py, 4)]
      .map(([key, d]) => ({ xy: key.split(',').map(Number) as [number, number], d }))
      .filter(({ xy: [x, y], d }) => d > 0 && !this.solid(x, y) && !this.isGoal(x, y) && !this.deadly(x, y) && !this.enemyAt(x, y))
      .sort((a, b) => b.d - a.d)[0];
    if (!near) return;
    const e = this.addEnemy('looter', ...near.xy, 0);
    e.loot = loot;
    this.showEnemy(e);
    this.burst(e.img.x, e.img.y, [0xa8743f, 0xc9975c], 8);
    this.flashHint(`He has your ${loot} gold. Catch him!`, '#ff8a80', 2600);
  }

  // Like a lost bet it isn't a hit, so no ward or shield stops it, and it can't be your last heart.
  private bleedFor(key: Spell) {
    this.sellRare('blood', 0, `${key} +1 for a heart`);
    countHit(this.log, 'stall', this.level, 1);
    this.hearts--;
    this.saved.hearts = Math.max(1, this.saved.hearts - 1);
    for (const list of [this.spells, this.saved.spells]) {
      const known = list.find((k) => k.key === key);
      if (known) known.rank = Math.min(MAX_RANK, known.rank + 1);
    }
    this.save();
    play('hurt');
    this.updateHearts();
    this.buildSpellButtons();
    return { say: `${this.lookOf(key).name} is rank ${this.spells.find((k) => k.key === key)!.rank} now. "Pleasure."`, after: undefined };
  }

  // Like the trader's goods it isn't saved until you leave the floor: a reload brings back the gold instead.
  private buyBargain(key: Bargain, price: number) {
    const no = (say: string) => ({ sold: false, say });
    const special = SPECIALS.find((w) => w.key === key);
    const heals = key === 'heart' && this.hearts < this.maxHearts;
    if (special && this.hasSpecial(special.key)) return no(key === 'kit' ? 'You already had a trap kit on this floor' : special.sold);
    if ((key === 'shield' || (key === 'heart' && !heals)) && this.bag.length >= this.bagSize) return no('Your bag is full. Use something first');
    if (this.gold < price) return no(`You need ${price - this.gold} more gold`);
    this.pay(price);
    this.bargains.push(key);
    let say = 'Added to your bag';
    if (special) {
      this.takeSpecial(special.key);
      say = special.bought;
    } else if (key === 'scroll') {
      this.picks++;
      say = 'Your card is waiting on the next floor';
    } else if (heals) {
      say = `${this.refill()}. You have ${this.hearts} of ${this.maxHearts}`;
      play('heal');
    } else {
      this.bag.push(key as Goods);
      this.refreshBag();
    }
    return { sold: true, say };
  }

  // A hit at the market costs gold too. That goes into the save at once, so a reload can't undo it.
  private robbed() {
    const taken = Math.min(this.gold, MARKET_THEFT);
    if (!taken) return;
    this.gold -= taken;
    this.saved.gold = Math.max(0, this.saved.gold - taken);
    this.save();
    play('snatch');
    this.updateGold();
    this.floatText(this.player.x, this.player.y, `-${taken} gold`, '#ff8a80');
  }

  private buy(key: Ware) {
    if (!this.shopOpen) return;
    if (isSpecial(key)) return this.buySpecial(key);
    const it = this.wares().find((i) => i.key === key)!;
    if (key === 'scroll' && this.scrollSold) {
      this.refreshShop('"Only the one, I\'m afraid."', '#ff8a80');
      return;
    }
    if (key !== 'scroll' && this.bag.length >= this.bagSize) {
      this.refreshShop('Your bag is full. Use something first', '#ff8a80');
      return;
    }
    if (!this.afford(it.price)) return;
    this.pay(it.price);
    if (key === 'scroll') {
      // Like a level-up, it's picked at the start of the next floor. That also keeps this floor's save as it was.
      this.scrollSold = true;
      this.picks++;
      this.refreshShop('Your card is waiting on the next floor', it.text);
      return;
    }
    this.bag.push(key);
    this.refreshBag();
    this.refreshShop(`${it.name} added to your bag`, it.text);
  }

  private afford(price: number) {
    if (this.gold >= price) return true;
    this.refreshShop(`You need ${price - this.gold} more gold`, '#ff8a80');
    return false;
  }

  // True if it was at Nib's half price.
  private pay(price: number) {
    const half = this.useHalfPrice(price);
    this.gold -= price;
    play('gold');
    this.updateGold();
    return half;
  }

  // Bought and used in one go. Like the rest of the shop it isn't saved: a reload brings back the gold instead.
  private healNow() {
    const { price, text } = this.wares().find((i) => i.key === 'heart')!;
    if (this.hearts >= this.maxHearts) {
      this.refreshShop('Your hearts are already full', '#ff8a80');
      return;
    }
    if (!this.afford(price)) return;
    this.pay(price);
    play('heal');
    this.refreshShop(`${this.refill()}. You have ${this.hearts} of ${this.maxHearts}`, text);
  }

  // The wares make way for your spells. You pay once you've picked one, so backing out is free.
  private pickShopSpell() {
    if (this.spellsFull()) {
      this.refreshShop('Your spells are already full', '#ff8a80');
      return;
    }
    if (!this.afford(this.wares().find((i) => i.key === 'orb')!.price)) return;
    for (const { row } of this.shopRows.values()) row.setVisible(false);
    this.lockedCard?.setVisible(false);
    this.shopTabs?.setVisible(false);
    this.shopLeave.setText('Back');
    this.refreshShop('Which spell gets the charge?', '#d9a6ff');
    const spells = this.spells.map((k, i) => {
      const { key } = k;
      const sp = lookOf(k);
      const n = this.charges[key];
      const bg = frame(this, 0, 0, 286, 136, VIOLET, STONE).press();
      bg.on('pointerup', (p: Phaser.Input.Pointer) => {
        if (this.isTap(p)) this.chargeNow(key);
      });
      const icon = this.add.image(-92, 0, sp.icon).setScale(4);
      const name = this.add.text(-38, -22, sp.name, { fontFamily: READ_FONT, fontSize: '32px', color: sp.text, fontStyle: 'bold' }).setOrigin(0, 0.5);
      const count = this.add.text(-38, 22, n < this.cap(key) ? `${n} of ${this.cap(key)}` : 'Full', { fontFamily: READ_FONT, fontSize: '26px', color: '#cbb8e8' }).setOrigin(0, 0.5);
      return this.add.container(i % 2 ? 511 : 209, 500 + Math.floor(i / 2) * 156, [bg, icon, name, count]).setAlpha(n < this.cap(key) ? 1 : 0.45);
    });
    this.shopSpells = this.add.container(0, 0, spells);
    this.shopMenu.add(this.shopSpells);
  }

  private chargeNow(s: Spell) {
    if (!this.shopSpells) return;
    const sp = this.lookOf(s);
    if (this.charges[s] >= this.cap(s)) {
      this.refreshShop(`${sp.name} is full. Pick another`, '#ff8a80');
      return;
    }
    this.pay(this.wares().find((i) => i.key === 'orb')!.price);
    this.charges[s]++;
    play('orb');
    this.refreshSpellBar();
    this.leaveShopSpells(`+1 ${sp.name}. You have ${this.charges[s]} of ${this.cap(s)}`, sp.text);
  }

  private leaveShopSpells(msg: string, color: string) {
    this.clearShopSpells();
    this.refreshShop(msg, color);
  }

  private clearShopSpells() {
    this.shopSpells?.destroy();
    this.shopSpells = null;
    this.shopLeave.setText('Leave');
    this.showRows();
  }

  private spellsFull() {
    return this.spells.every((k) => this.charges[k.key] >= this.cap(k.key));
  }

  // ---- The Outcast ----

  // True if he wasn't on this floor when you reached it, or has a dead end to stand in. Forgets his last try first, as the maze may be a new one.
  private placeOutcast(tries: number) {
    this.outcastX = this.outcastY = -1;
    if (!this.guests.outcast) return true;
    const spot = this.npcSpot('outcast', tries);
    if (spot) [this.outcastX, this.outcastY] = spot;
    return !!spot;
  }

  private addOutcast() {
    if (this.outcastX < 0 || !this.whosHere().outcast) return;
    const c = this.cellCenter(this.outcastX, this.outcastY);
    const s = this.spriteScale();
    const light = this.halo(c.x, c.y, 0x9a78dc);
    const img = this.add.image(c.x, c.y, 'outcast').setScale(s).setDepth(DEPTH_TRADER).setInteractive({ useHandCursor: true });
    this.halos.push({ of: img, light, alpha: 0.4 });
    this.tweens.add({ targets: img, scaleY: s * 0.94, duration: 1200, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    img.on('pointerup', (p: Phaser.Input.Pointer) => {
      if (!this.isTap(p) || this.paused || this.moving || this.done) return;
      if (this.beside(this.outcastX, this.outcastY)) this.openBet();
      else this.flashHint('Glide into the stranger to talk', '#d9a6ff');
    });
    this.outcast = img;
  }

  // His bet plays out in its own scene, with this one paused underneath.
  private openBet() {
    if (this.paused || this.done) return;
    const before = this.saved.hearts;
    let undo = () => {};
    const played: Bet = { floor: this.level, game: this.spot.game };
    const bet: BetData = {
      game: this.spot.game,
      floor: this.level,
      hearts: this.hearts,
      // The save counts it as lost until you win, so closing the app can't undo a bet that's going badly.
      onBet: () => {
        markPlayed(this.spot.game);
        this.spot.played = this.saved.outcast.played = true;
        this.log.bets.push(played);
        undo = countHit(this.log, 'outcast', this.level, 1);
        this.saved.hearts = Math.max(1, before - 1);
        this.save();
      },
      onResult: (won) => {
        played.won = won;
        if (won) {
          this.bets++;
          undo();
          this.saved.bets = this.bets;
          this.saved.hearts = before;
        }
        this.save();
      },
      onDone: (won) => {
        if (won === null) return;
        if (won) {
          this.floatText(this.player.x, this.player.y, `+${SHARDS_BET} shards`, '#9be8ff');
        } else this.payBet();
        this.outcastLeaves();
      },
    };
    this.scene.launch('OutcastScene', bet);
    this.scene.pause();
  }

  // A lost bet isn't a hit: no ward or shield stops it. He never plays for your last heart, so it can't end the run.
  private payBet() {
    play('hurt');
    this.hearts--;
    this.updateHearts();
    this.tweens.add({ targets: this.heartImgs[this.hearts], scale: this.heartSize * 1.4, duration: 120, yoyo: true });
    this.cameras.main.flash(200, 200, 30, 50);
    this.floatText(this.player.x, this.player.y, '-1 heart', '#ff8a9a');
  }

  // One bet each: he goes up in smoke, and his cell is free to walk on.
  private outcastLeaves() {
    const img = this.outcast;
    if (!img) return;
    this.outcast = null;
    this.outcastX = this.outcastY = -1;
    this.burst(img.x, img.y, [0x9a78dc, 0x4a445b, 0xcbbbe8], 14);
    img.destroy();
  }

  // ---- The Runesmith ----

  // Like placeOutcast(): true if he isn't on this floor, or has a dead end to stand in.
  private placeRunesmith(tries: number) {
    this.smithX = this.smithY = -1;
    if (!this.guests.smith) return true;
    const spot = this.npcSpot('smith', tries);
    if (spot) [this.smithX, this.smithY] = spot;
    return !!spot;
  }

  private addSmith() {
    if (this.smithX < 0 || !this.whosHere().smith) return;
    const c = this.cellCenter(this.smithX, this.smithY);
    const s = this.spriteScale();
    const light = this.halo(c.x + this.cell * 0.2, c.y + this.cell * 0.2, 0xff8a3c);
    const img = this.add.image(c.x, c.y, 'smith').setScale(s).setDepth(DEPTH_TRADER).setInteractive({ useHandCursor: true });
    this.halos.push({ of: img, light, alpha: 0.6 });
    this.tweens.add({ targets: img, scaleY: s * 0.94, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    img.on('pointerup', (p: Phaser.Input.Pointer) => {
      if (!this.isTap(p) || this.paused || this.moving || this.done) return;
      if (this.beside(this.smithX, this.smithY)) this.talkToSmith();
      else this.flashHint('Glide into the Runesmith to talk', '#ffb066');
    });
    this.smith = img;
  }

  // One rune a visit. Like the trader's goods it isn't saved until you leave the floor: a reload brings back the gold instead.
  private talkToSmith() {
    if (this.paused || this.done) return;
    if (this.smithDone) {
      this.flashHint('"One rune a visit. Good hunting."', '#ffb066', 2200);
      return;
    }
    const price = this.cost(smithPrice(this.level, this.runesBought));
    this.setFrozen(true);
    const offers = smithOffers(this.smithSpot, this.spells, this.carved);
    const offer = countOffer(this.log, 'rune', this.level, offers);
    this.closeSmith = openSmith(this, {
      offers,
      price,
      half: () => this.halfPrice(),
      gold: this.gold,
      held: this.spells,
      runes: this.carved,
      depth: DEPTH_MENU,
      onBuy: (rune, on) => {
        this.useHalfPrice(price);
        this.gold -= price;
        this.updateGold();
        this.smithDone = true;
        offer.took = rune;
        this.runesBought++;
        const c = this.carry();
        carve(c, rune, on);
        ({ runes: this.carved, casts: this.casts } = c);
        play('carve');
        this.buildSpellButtons();
      },
      onClose: () => {
        this.closeSmith = undefined;
        this.setFrozen(false);
      },
    });
  }

  // ---- The Twins and the Tinker ----

  private get fuser() {
    return FUSERS[this.level <= TINKER_LAST ? 'tinker' : 'twins'];
  }

  private meetFuser() {
    if (this.fuser.key === 'tinker') this.meetTinker();
    else this.meetTwins();
  }

  // Like placeOutcast(): true if they aren't on this floor, or have a dead end to stand in.
  private placeTwins(tries: number) {
    this.twinsX = this.twinsY = -1;
    if (!this.guests.twins) return true;
    const spot = this.npcSpot('twins', tries);
    if (spot) [this.twinsX, this.twinsY] = spot;
    return !!spot;
  }

  private addTwins() {
    if (this.twinsX < 0 || !this.whosHere().twins) return;
    const c = this.cellCenter(this.twinsX, this.twinsY);
    const s = this.spriteScale();
    const light = this.halo(c.x, c.y, this.fuser.glow);
    const img = this.add.image(c.x, c.y, this.fuser.key).setScale(s).setDepth(DEPTH_TRADER).setInteractive({ useHandCursor: true });
    this.halos.push({ of: img, light, alpha: 0.5 });
    this.tweens.add({ targets: img, scaleY: s * 0.94, duration: 1000, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    img.on('pointerup', (p: Phaser.Input.Pointer) => {
      if (!this.isTap(p) || this.paused || this.moving || this.done) return;
      if (this.beside(this.twinsX, this.twinsY)) this.meetFuser();
      else this.flashHint(this.fuser.far, this.fuser.text);
    });
    this.twins = img;
  }

  // Their talk and their game play out in a scene of their own, with this one paused underneath. Each try is saved as lost until it's won, like
  // the Outcast's bets, and a fusion is saved at once: into the floor's starting state, so a reload can't undo it or repeat anything else.
  private meetTwins() {
    if (this.paused || this.done) return;
    let undo = () => {};
    const visit: TwinsVisit = {
      visit: this.twinsSpot.visit,
      goOn: twinsGoOn(this.level, this.deep),
      hearts: this.hearts,
      held: this.spells.map((k) => ({ ...k })),
      hero: this.hero,
      runes: { ...this.carved },
      gifted: !!this.twinsSpot.gifted,
      onReady: () => {
        this.twinsSpot.turned = this.saved.twins.turned = true;
        this.save();
      },
      onTry: () => {
        undo = countHit(this.log, 'twins', this.level, 1);
        this.saved.hearts = Math.max(1, this.saved.hearts - 1);
        this.save();
      },
      onLost: () => {
        this.hearts--;
        this.updateHearts();
      },
      onFused: (pair, paid) => {
        undo();
        this.saved.hearts = paid;
        const c = this.carry();
        for (const run of [c, this.saved]) {
          fuse(run, pair);
          run.twins = twinsDone(this.level, this.twinsSpot);
        }
        ({ spells: this.spells, charges: this.charges, runes: this.carved, casts: this.casts, well: this.well, slotPicks: this.slotPicks, twins: this.twinsSpot } = c);
        nextCards(this.saved);
        this.save();
      },
      onGift: (gift) => {
        const c = this.carry();
        for (const run of [c, this.saved]) takeGift(run, gift);
        ({ spells: this.spells, charges: this.charges, runes: this.carved, casts: this.casts, well: this.well, twins: this.twinsSpot, spirit: this.spirit } = c);
        this.save();
        if (gift.replace) this.forgetCasts([gift.replace]);
        this.buildSpellButtons();
      },
      startHearts: () => this.saved.hearts,
      onDone: (pair) => (pair ? this.fusedHere(pair) : this.pickSpirit()),
    };
    this.scene.launch('TwinsScene', visit);
    this.scene.pause();
  }

  // The same with the Tinker, but what's at stake is the charges of the two spells, and her one try on this floor.
  private meetTinker() {
    if (this.paused || this.done) return;
    let before = this.saved.charges;
    const emptied = (charges: Charges, pair: PairKey): Charges => ({ ...charges, [fusionInfo(pair).key]: 0, [fusionInfo(pair).with]: 0 });
    const visit: TinkerVisit = {
      hero: this.hero,
      goOn: tinkerFor(this.level + 1, tinkerNext(this.level), [this.spot.floor, this.chestSpot.floor, this.friendSpot.floor]).floor > 0,
      held: this.spells.map((k) => ({ ...k })),
      runes: { ...this.carved },
      onTry: (pair) => {
        before = this.saved.charges;
        this.saved.charges = emptied(before, pair);
        this.saved.tinker = this.tinkerSpot = tinkerNext(this.level);
        this.save();
      },
      onLost: (pair) => {
        this.charges = emptied(this.charges, pair);
        this.armed = this.blowing = null;
        this.refreshSpellBar();
      },
      onFused: (pair) => {
        this.saved.charges = before;
        const c = this.carry();
        for (const run of [c, this.saved]) {
          weld(run, pair);
          run.tinker = { floor: 0 };
        }
        ({ spells: this.spells, charges: this.charges, runes: this.carved, casts: this.casts, well: this.well, slotPicks: this.slotPicks, tinker: this.tinkerSpot } = c);
        nextCards(this.saved);
        this.save();
      },
      onDone: (end, pair) => {
        if (pair) this.fusedHere(pair);
        else if (end === 'lost') this.twinsLeave();
      },
    };
    this.scene.launch('TinkerScene', visit);
    this.scene.pause();
  }

  // Back in the maze with a new fused spell, and a slot to fill.
  private fusedHere(pair: PairKey) {
    const { key, with: joined } = fusionInfo(pair);
    this.forgetCasts([key, joined]);
    this.buildSpellButtons();
    this.twinsLeave();
    this.cards = [...this.saved.cards];
    this.midFloor = true;
    this.openCards();
  }

  // What spells that lost their button had going on, which nothing could finish.
  private forgetCasts(gone: Spell[]) {
    this.armed = this.blowing = null;
    if (gone.includes('recall')) {
      this.mark?.img.destroy();
      this.mark = null;
      this.recalling = false;
    }
  }

  private twinsLeave() {
    const img = this.twins;
    if (!img) return;
    this.twins = null;
    this.twinsX = this.twinsY = -1;
    this.burst(img.x, img.y, [...this.fuser.sparks], 18);
    img.destroy();
  }

  // ---- A lost hero (src/friend.ts) ----

  // Like placeOutcast(): true if there's none on this floor, or a dead end to wait in.
  private placeFriend(tries: number) {
    this.friendX = this.friendY = -1;
    if (!this.guests.friend) return true;
    const leads = !!friendInfo(this.friendSpot.who).leads;
    const spot = this.npcSpot('friend', tries, leads ? LEAD_AWAY : FRIEND_AWAY, leads);
    if (spot) [this.friendX, this.friendY] = spot;
    return !!spot;
  }

  private addFriend() {
    if (this.friendX < 0 || !this.whosHere().friend) return;
    const { who } = this.friendSpot;
    const { color, text, name } = friendInfo(who);
    const [x, y] = [this.friendX, this.friendY];
    const c = this.cellCenter(x, y);
    const s = this.spriteScale();
    const light = this.halo(c.x, c.y, color);
    const img = this.add.image(c.x, c.y, who).setScale(s).setDepth(DEPTH_TRADER).setInteractive({ useHandCursor: true });
    this.halos.push({ of: img, light, alpha: 0.45 });
    this.tweens.add({ targets: img, scaleY: s * 0.94, duration: 1000, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    img.on('pointerup', (p: Phaser.Input.Pointer) => {
      if (!this.isTap(p) || this.paused || this.moving || this.done || this.friend?.following) return;
      if (this.beside(x, y)) this.talkToFriend();
      else this.flashHint(`Glide into ${this.friend?.asked ? name : 'them'} to talk`, text);
    });
    this.friend = { who, img, x, y, path: [], following: false, stepping: false, seen: false, asked: false, wait: 0, shell: 0, hid: false, away: 0, there: false };
  }

  private talkToFriend() {
    const f = this.friend;
    if (!f || f.following || this.paused || this.done) return;
    const { talk, again, rule, later, text, sounds, leads } = friendInfo(f.who);
    const end = () => {
      this.closeTalk = undefined;
      this.setFrozen(false);
    };
    const no = () => {
      end();
      f.asked = true;
      this.flashHint(later, text, 2200);
    };
    this.setFrozen(true);
    play(sounds.near);
    const close = openFriend(this, {
      who: f.who,
      say: f.asked ? again : talk,
      rule,
      depth: DEPTH_MENU,
      choices: [
        {
          label: leads ? 'Lead on!' : 'Follow me',
          act: () => {
            end();
            this.beginEscort(f);
          },
        },
        { label: 'Not now', act: no },
      ],
    });
    this.closeTalk = () => {
      close();
      no();
    };
  }

  private beginEscort(f: Follower) {
    const { follow, text, leads } = friendInfo(f.who);
    f.following = true;
    this.friendX = this.friendY = -1; // the cell is free to walk on
    this.tweens.killTweensOf(f.img);
    f.img.setScale(this.spriteScale()).disableInteractive();
    if (leads) {
      play('smash');
      f.path = this.wayOut(f.x, f.y);
      f.wait = LEAD_SMASH_MS;
      this.makeNoise(f);
      this.showFriend();
      this.flashHint(follow, text, 2600);
      return;
    }
    f.path = this.walkToYou(f.x, f.y);
    const c = this.cellCenter(this.startX, this.startY);
    const glow = this.add.image(c.x, c.y, LIGHT).setBlendMode(Phaser.BlendModes.ADD).setTint(0xffe2a0).setScale(lightScale(this.cell * 1.3)).setAlpha(0.3);
    this.tweens.add({ targets: glow, alpha: 0.65, duration: 800, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    this.stairs = { glow, img: this.add.image(c.x, c.y, 'stairs').setScale(this.spriteScale()) };
    this.showFriend();
    this.flashHint(follow, text, 2600);
  }

  // Always on the map once found: they and the way out show faintly through the fog.
  private showFriend() {
    const f = this.friend;
    if (f) {
      const near = this.sight.has(`${f.x},${f.y}`) || this.flared.has(`${f.x},${f.y}`);
      if ((near || this.is('lantern')) && !f.seen) {
        f.seen = true;
        this.countMet(f.who);
        if (this.spellUi.size) this.flashHint(friendInfo(f.who).sight, friendInfo(f.who).text, 2400);
      }
      const gone = f.following && !!friendInfo(f.who).leads && !f.there && !near && f.away > 0; // too far ahead
      f.img.setVisible(f.seen && !gone).setAlpha(near ? 1 : 0.6).setDepth(near ? (f.following ? DEPTH_ENEMY - 0.1 : DEPTH_TRADER) : DEPTH_FX);
    }
    if (!this.stairs) return;
    const near = this.sight.has(`${this.startX},${this.startY}`);
    this.stairs.glow.setDepth(near ? 0 : DEPTH_FX - 0.1);
    this.stairs.img.setAlpha(near ? 1 : 0.7).setDepth(near ? 0 : DEPTH_FX);
  }

  // ---- Heroes who join for something you've done often enough (src/deeds.ts) ----

  // Call it once it has really happened. It's saved at once, and starting the floor over can't make it count twice. If it brings someone, they come from `at`.
  private deed(what: Deed, at: { x: number; y: number } = this.player, n = 1) {
    if (this.done || n <= 0) return;
    countDeed(this.deedSpot, this.deedsNow, what, n);
    this.saved.deeds = deedsOn(this.level, this.deedSpot);
    this.save();
    const who = cameFor(what, this.countedOn(), this.hero);
    if (who) this.callHero({ who, at });
  }

  // For a hero with a moment of their own. True if they're coming: the maze stops for them on its next frame, or once the menu you're in closes.
  private callHero(coming: Coming) {
    if (this.done || this.coming || !mayJoin(coming.who, this.countedOn(), this.hero)) return false;
    this.coming = coming;
    return true;
  }

  // The new heroes this run has met. One who waits on this floor counts before you see them, or there could be a second.
  private countedOn(): Found[] {
    const { friend, heroesMet } = this;
    return friend && !heroesMet.includes(friend.who) ? [...heroesMet, friend.who] : heroesMet;
  }

  // They join before a word is said, so closing the app can't lose them. If it closes before you've read their line, they come again.
  private introduceHero({ who, at, hide, after }: Coming) {
    this.coming = undefined;
    joinNow(who);
    this.countMet(who);
    this.setFrozen(true);
    this.choosing = true; // the keys are theirs
    hide?.setVisible(false);
    const joining: Joining = {
      who,
      from: { x: at.x, y: at.y, scale: this.spriteScale() },
      onDone: () => {
        noteIntroduced(who);
        this.choosing = false;
        this.setFrozen(false);
        this.invulnUntil = Math.max(this.invulnUntil, this.time.now + MEET_GRACE_MS);
        after?.();
      },
    };
    this.scene.launch('JoinScene', joining);
  }

  // Seeing them is meeting them. Saved at once, so a reload can't make room for another.
  private countMet(who: Found) {
    if (this.heroesMet.includes(who)) return;
    this.heroesMet.push(who);
    this.saved.heroesMet = [...this.heroesMet];
    this.save();
  }

  // The shortest walk from here to you, without the first cell. Round anyone in the way, if it can be done.
  private walkToYou(x: number, y: number): [number, number][] {
    const walk = (solid: boolean) => {
      const from = new Map<string, string>([[`${x},${y}`, '']]);
      const queue: [number, number][] = [[x, y]];
      for (let q = queue.shift(); q; q = queue.shift()) {
        const [cx, cy] = q;
        if (cx === this.px && cy === this.py) {
          const path: [number, number][] = [];
          for (let k = `${cx},${cy}`; from.get(k); k = from.get(k)!) path.unshift(k.split(',').map(Number) as [number, number]);
          return path;
        }
        for (const d of this.ways(cx, cy)) {
          const [nx, ny] = [cx + DELTA[d][0], cy + DELTA[d][1]];
          if (from.has(`${nx},${ny}`) || (solid && this.solid(nx, ny) && !(nx === this.px && ny === this.py))) continue;
          from.set(`${nx},${ny}`, `${cx},${cy}`);
          queue.push([nx, ny]);
        }
      }
      return null;
    };
    return walk(true) ?? walk(false) ?? [];
  }

  // You've come to this cell: it joins the path they follow. Doubling back shortens the path instead, so they never walk a detour you've undone.
  private extendPath(x: number, y: number) {
    const f = this.friend;
    if (!f?.following || friendInfo(f.who).leads) return;
    if (f.x === x && f.y === y) {
      f.path = [];
      return;
    }
    const at = f.path.findIndex(([cx, cy]) => cx === x && cy === y);
    if (at >= 0) f.path.length = at + 1;
    else f.path.push([x, y]); // tickFriend() finds a way round if this was a jump
  }

  // Whether every step of their path can still be walked: a jump breaks it, and so can a wall that moved.
  private pathHolds(f: Follower) {
    let [x, y] = [f.x, f.y];
    for (const [nx, ny] of f.path) {
      if (![...this.ways(x, y)].some((d) => x + DELTA[d][0] === nx && y + DELTA[d][1] === ny)) return false;
      [x, y] = [nx, ny];
    }
    return x === this.px && y === this.py;
  }

  private tickFriend(time: number, delta: number) {
    const f = this.friend;
    if (!f) return;
    if (!f.following) {
      this.stand(f.img, 0);
      return;
    }
    this.stand(f.img, f.stepping ? Math.abs(Math.sin(time / 70)) * 1.4 : 0);
    if (friendInfo(f.who).leads) {
      this.tickLeader(f, delta);
      return;
    }
    // Only a monster that could hurt you scares them: not one that's frozen, reeling, hiding or still rising, nor the ones that aren't after anybody.
    const near = this.enemies.find((e) => !e.dead && !e.banished && !e.hidden && e.frozen <= 0 && e.stunned <= 0 && e.rising <= 0 && e.kind !== 'treasure' && e.kind !== 'mage' && Phaser.Math.Distance.Between(e.img.x, e.img.y, f.img.x, f.img.y) < this.cell * FRIEND_TOUCH);
    if (f.shell > 0) {
      f.shell -= delta;
      if (f.shell > 0) return;
      if (near) f.shell = 1; // he stays in until it has moved off, or the second touch would come at once
      else f.img.setTexture(f.who);
      return;
    }
    if (near) {
      if (friendInfo(f.who).shell && !f.hid) this.hideInShell(f);
      else this.scareFriend(f, near);
      return;
    }
    if (f.stepping) return;
    const home = this.px === this.startX && this.py === this.startY && !this.moving;
    if (!this.moving && !this.pathHolds(f)) f.path = this.walkToYou(f.x, f.y);
    if (home && f.path.length <= 1) {
      this.sayGoodbye(f);
      return;
    }
    if (f.path.length <= (home ? 1 : FRIEND_GAP)) return;
    const [x, y] = f.path[0];
    if (![...this.ways(f.x, f.y)].some((d) => f.x + DELTA[d][0] === x && f.y + DELTA[d][1] === y)) return; // you're mid-jump
    const hurry = f.path.length > FRIEND_GAP + 4;
    f.path.shift();
    this.stepFriend(f, x, y, hurry ? FRIEND_HURRY_MS : FRIEND_STEP_MS, () => (f.stepping = false));
  }

  // ---- One who leads: Petra, on her way to the exit ----

  // The shortest walk to the cell in front of the exit, without the first. Null while spikes shut every way.
  private wayOut(x: number, y: number): [number, number][] {
    const from = new Map<string, string>([[`${x},${y}`, '']]);
    const queue: [number, number][] = [[x, y]];
    for (let q = queue.shift(); q; q = queue.shift()) {
      const [cx, cy] = q;
      if (this.isGoal(cx, cy)) {
        const path: [number, number][] = [];
        for (let k = from.get(`${cx},${cy}`)!; k && from.get(k); k = from.get(k)!) path.unshift(k.split(',').map(Number) as [number, number]);
        return path;
      }
      for (const d of this.ways(cx, cy)) {
        const [nx, ny] = [cx + DELTA[d][0], cy + DELTA[d][1]];
        if (from.has(`${nx},${ny}`) || this.isNpc(nx, ny) || this.spikesUp(nx, ny) || this.glasses.has(`${nx},${ny}`)) continue;
        from.set(`${nx},${ny}`, `${cx},${cy}`);
        queue.push([nx, ny]);
      }
    }
    return [];
  }

  private besideExit(x: number, y: number) {
    return [...this.open[y][x]].some((d) => this.isGoal(x + DELTA[d][0], y + DELTA[d][1]));
  }

  // She doesn't wait for you, except at the exit, and for a moment at each monster she fells.
  private tickLeader(f: Follower, delta: number) {
    if (f.there) {
      if (!this.moving && this.walkDistances(this.px, this.py, 1).has(`${f.x},${f.y}`)) this.sayGoodbye(f);
      return;
    }
    if (this.outOfSight(f, delta)) return;
    f.wait -= delta;
    if (f.stepping || f.wait > 0) return;
    if (this.besideExit(f.x, f.y)) {
      f.there = true;
      f.away = 0;
      this.showFriend();
      return;
    }
    const held = ([x, y]: [number, number]) => this.spikesUp(x, y) || ![...this.ways(f.x, f.y)].some((d) => f.x + DELTA[d][0] === x && f.y + DELTA[d][1] === y);
    if (!f.path.length || held(f.path[0])) f.path = this.wayOut(f.x, f.y); // spikes, or a wall that moved
    if (!f.path.length) return;
    const [x, y] = f.path[0];
    const foe = this.enemies.find((e) => !e.dead && e.kind !== 'treasure' && e.rising <= 0 && ((e.x === x && e.y === y) || (e.stepping && e.fx === x && e.fy === y) || Phaser.Math.Distance.Between(e.img.x, e.img.y, f.img.x, f.img.y) < this.cell * 0.7));
    if (foe) {
      this.leaderHits(f, foe);
      return;
    }
    f.path.shift();
    this.clearWeb(`${x},${y}`);
    for (const key of this.walkDistances(x, y, LEAD_CLEARS).keys()) {
      const [cx, cy] = key.split(',').map(Number);
      this.explored[cy][cx] = true;
    }
    // She wades too, or she'd leave you behind in the sand.
    this.stepFriend(f, x, y, LEAD_STEP_MS * (this.wet(`${x},${y}`) ? SAND_DRAG : 1), () => (f.stepping = false));
    this.updateFog(this.px, this.py);
  }

  // Counts how long you've been too far behind to see her. True once she's gone. Not while a ghost holds you, which you can't help.
  private outOfSight(f: Follower, delta: number) {
    const { leads, scared, text, sounds } = friendInfo(f.who);
    if (this.walkDistances(this.px, this.py, LEAD_REACH).has(`${f.x},${f.y}`)) {
      if (f.away > 0) {
        f.away = 0;
        this.flashHint('', text, 1);
        this.showFriend();
      }
      return false;
    }
    if (this.chill > 0) return false;
    const left = (ms: number) => Math.ceil((LEAD_LOST_MS - ms) / 1000);
    const before = f.away ? left(f.away) : Infinity;
    f.away += delta;
    if (f.away < LEAD_LOST_MS) {
      if (left(f.away) < before) {
        this.showFriend();
        this.flashHint(`${leads!.lag} ${left(f.away)}`, text, 1100);
      }
      return false;
    }
    this.partWays();
    play(sounds.scared);
    this.flashHint(scared, text, 3200);
    this.tweens.killTweensOf(f.img);
    f.img.destroy();
    return true;
  }

  private leaderHits(f: Follower, e: Enemy) {
    f.wait = LEAD_SMASH_MS;
    if (e.img.x !== f.img.x) f.img.setFlipX(e.img.x < f.img.x);
    const [x, y] = [f.img.x, f.img.y];
    this.tweens.add({ targets: f.img, x: x + (e.img.x - x) * 0.35, y: y + (e.img.y - y) * 0.35, duration: 80, yoyo: true, ease: 'Quad.easeOut' });
    play('smash');
    shake(this, 120, 0.006);
    this.makeNoise(f);
    this.killEnemy(e);
  }

  // Monsters near her that she doesn't fell come after you.
  private makeNoise(f: Follower) {
    const near = this.walkDistances(f.x, f.y, LEAD_NOISE);
    for (const e of this.enemies) {
      if (e.dead || e.hidden || e.hexed > 0 || !CALLABLE.includes(e.kind) || !near.has(`${e.x},${e.y}`)) continue;
      if (e.called <= 0 && e.img.visible) this.floatText(e.img.x, e.img.y, '!', '#ff4d4d');
      e.called = CALLED_MS;
    }
  }

  private stepFriend(f: Follower, x: number, y: number, ms: number, then: () => void) {
    if (x !== f.x) f.img.setFlipX(x < f.x);
    f.x = x;
    f.y = y;
    if (f.img.visible && this.wet(`${x},${y}`)) this.kickSand(f.img, 3);
    f.stepping = true;
    this.showFriend();
    const c = this.cellCenter(x, y);
    this.tweens.add({ targets: f.img, x: c.x, y: c.y, duration: ms, onComplete: then });
  }

  private hideInShell(f: Follower) {
    const { shell, text } = friendInfo(f.who);
    f.hid = true;
    f.shell = SHELL_MS;
    f.img.setTexture(shell!.sprite);
    play(shell!.sound);
    this.floatText(f.img.x, f.img.y, '!', '#ffd166');
    this.flashHint(shell!.hides, text, 3000);
  }

  // One touch and they're gone for the rest of the run. Saved at once, so a reload can't bring them back.
  private scareFriend(f: Follower, e: Enemy) {
    const { scared, text, sounds } = friendInfo(f.who);
    this.partWays();
    play(sounds.scared);
    this.floatText(f.img.x, f.img.y, '!', '#ff8a80');
    this.flashHint(scared, text, 3200);
    this.tweens.killTweensOf(f.img);
    // Off they go, away from whatever it was, and into the dark.
    const danger = this.walkDistances(e.x, e.y, Infinity);
    const run = (left: number) => {
      const next = [...this.ways(f.x, f.y)].map((d): [number, number] => [f.x + DELTA[d][0], f.y + DELTA[d][1]]).sort((a, b) => danger.get(b.join())! - danger.get(a.join())!)[0];
      const flees = left > 0 && next && danger.get(next.join())! > danger.get(`${f.x},${f.y}`)!;
      if (!flees) {
        this.tweens.add({ targets: f.img, alpha: 0, duration: 250, onComplete: () => f.img.destroy() });
        return;
      }
      if (next[0] !== f.x) f.img.setFlipX(next[0] < f.x);
      [f.x, f.y] = next;
      const c = this.cellCenter(...next);
      this.tweens.add({ targets: f.img, x: c.x, y: c.y, alpha: this.sight.has(next.join()) ? 1 : 0.4, duration: 70, onComplete: () => run(left - 1) });
    };
    run(9);
  }

  // Nobody is following you any more, whatever the reason.
  private partWays() {
    this.friend = null;
    this.friendSpot = { ...this.friendSpot, floor: 0 };
    this.saved.friend = { ...this.friendSpot };
    this.save();
    const { stairs } = this;
    this.stairs = null;
    if (stairs) this.tweens.add({ targets: [stairs.img, stairs.glow], alpha: 0, delay: 900, duration: 400, onComplete: () => [stairs.img, stairs.glow].forEach((o) => o.destroy()) });
  }

  // Safe at the stairs. They count as rescued before they say a word, so closing the app can't lose them. Then they tell their story, in JoinScene.
  // `then` runs once they've left.
  private sayGoodbye(f: Follower, then?: () => void) {
    const { gone, text, sounds, leads } = friendInfo(f.who);
    rescue(f.who);
    this.setFrozen(true);
    this.choosing = true; // the keys are theirs
    play(sounds.bye);
    const leave = () => {
      this.choosing = false;
      this.setFrozen(false);
      this.partWays();
      this.flashHint(gone, text, 3000);
      f.img.setDepth(DEPTH_PLAYER + 0.05);
      const c = leads ? this.cellCenter(this.goalX, this.goalY) : this.cellCenter(this.startX, this.startY);
      if (leads) play('smash');
      this.tweens.killTweensOf(f.img);
      f.img.setVisible(true).setAlpha(1);
      if (c.x !== f.img.x) f.img.setFlipX(c.x < f.img.x);
      this.tweens.add({ targets: f.img, x: c.x, y: c.y - this.cell * 0.15, duration: 420, ease: 'Sine.easeInOut' });
      this.tweens.add({ targets: f.img, scale: this.spriteScale() * 0.45, alpha: 0, delay: 420, duration: 450, onComplete: () => f.img.destroy() });
      then?.();
    };
    const from = { x: f.img.x, y: f.img.y, scale: this.spriteScale() };
    f.img.setVisible(false); // JoinScene draws them now
    this.scene.launch('JoinScene', { who: f.who, from, onDone: leave } satisfies Joining);
  }

  // Somebody is following you, and this way down would leave them here: asks first. False if there's nobody to ask about.
  // Petra wants you to take the exit, so only a ladder asks about her.
  private askToLeave(by: 'door' | 'ladder', go: () => void, stay?: () => void) {
    const f = this.friend;
    if (!f?.following || (by === 'door' && friendInfo(f.who).leads)) return false;
    const { name, down } = friendInfo(f.who);
    const end = (then?: () => void) => () => {
      this.closeTalk = undefined;
      this.setFrozen(false);
      then?.();
    };
    this.setFrozen(true);
    const close = openFriend(this, {
      who: f.who,
      say: down,
      rule: `If you go down now, you leave ${name} behind. Maybe next run.`,
      depth: DEPTH_MENU,
      choices: [
        { label: 'Stay', act: end(stay) },
        { label: 'Go down', act: end(go) },
      ],
    });
    this.closeTalk = () => {
      close();
      end(stay)();
    };
    return true;
  }

  // Nobody goes through a door by accident: it always asks, and only a tap answers. Whoever you'd leave behind asks instead.
  private askAtDoor(go: () => void, stay?: () => void) {
    if (this.askToLeave('door', go, stay)) return;
    const end = (then?: () => void) => () => {
      this.closeTalk = undefined;
      this.setFrozen(false);
      then?.();
    };
    this.setFrozen(true);
    const close = openDown(this, { depth: DEPTH_MENU, onGo: end(go), onStay: end(stay) });
    this.closeTalk = () => {
      close();
      end(stay)();
    };
  }

  // A spell put you in the doorway, so nobody asked on the way in. If you stay, you step back out in front of the door.
  private landAtExit() {
    const back = () => {
      const cells = [...this.ways(this.px, this.py)].map((d): [number, number] => [this.px + DELTA[d][0], this.py + DELTA[d][1]]);
      const [x, y] = cells.find(([cx, cy]) => !this.solid(cx, cy) && !this.enemyAt(cx, cy)) ?? cells[0];
      this.moving = true;
      this.bounceTo(x, y, () => {
        this.moving = false;
        this.arriveAt(x, y);
      });
    };
    this.askAtDoor(() => this.win(), back);
  }

  // A line for the way down, when you leave a floor with somebody behind you.
  private leftBehind() {
    return this.friend?.following ? `\n${friendInfo(this.friend.who).leave}` : '';
  }

  // ---- Cursed chests ----

  // After everyone else, so that floors from before there were chests stay as they were.
  private placeChest(tries: number) {
    this.chestX = this.chestY = -1;
    if (!this.guests.chest) return true;
    const spot = this.npcSpot('chest', tries);
    if (spot) [this.chestX, this.chestY] = spot;
    return !!spot;
  }

  private addChest() {
    if (this.chestX < 0 || !this.whosHere().chest) return;
    const c = this.cellCenter(this.chestX, this.chestY);
    const light = this.halo(c.x, c.y, 0x8a5cc2);
    const img = this.add.image(c.x, c.y, 'chestShut').setScale(this.spriteScale()).setDepth(DEPTH_TRADER).setInteractive({ useHandCursor: true });
    this.halos.push({ of: img, light, alpha: 0.6 });
    img.on('pointerup', (p: Phaser.Input.Pointer) => {
      if (!this.isTap(p) || this.paused || this.moving || this.done) return;
      if (this.beside(this.chestX, this.chestY)) this.tryChest();
      else this.flashHint('Glide into the chest to look inside', CHEST_TEXT);
    });
    this.chest = img;
  }

  // Looking costs nothing. What it shows is saved, so neither coming back nor a reload changes the deal, unless you can't use one of the prizes any more.
  private tryChest() {
    if (this.paused || this.done || !this.chest) return;
    const spot = this.chestSpot;
    if (spot.taken) {
      this.flashHint('The chest is empty', '#8f7cb3');
      return;
    }
    if (this.curse) {
      play('rattle');
      this.flashHint(`It won't open. One curse at a time: ${floorsLeft(this.curse.left)}`, CHEST_TEXT, 2600);
      return;
    }
    // After enough curses, the next one you open is somebody. Until this moment it's a chest like any other.
    const { chest } = this;
    if (this.callHero({ who: 'latch', at: chest, hide: chest, after: () => this.latchOpens() })) return;
    this.openDeal();
  }

  // Meeting him costs nothing: what's in him is what the chest would have had, and you choose as at any other. He's off once you've taken something.
  private latchOpens() {
    this.chestIsLatch = true;
    this.openDeal();
  }

  private openDeal() {
    const latch = this.chestIsLatch;
    const spot = this.chestSpot;
    const you = { ...this.carry(), floor: this.level, strange: this.strange.kind };
    if (!spot.shown?.prizes.every((p) => fits(p, you))) {
      spot.shown = dealChest(you, this.dice('chest deal'));
      this.saveChest();
    }
    const deal = spot.shown!;
    play('unlock');
    this.chest!.setTexture(latch ? 'latch' : 'chestOpen').setVisible(true);
    this.setFrozen(true);
    this.choosing = true;
    const close = () => {
      this.choosing = false;
      this.setFrozen(false);
    };
    openChest(this, {
      deal,
      all: this.hero === 'latch' ? haul(deal, you) : undefined,
      face: latch ? 'latch' : undefined,
      spells: this.spells,
      hero: this.hero,
      depth: DEPTH_MENU,
      onLeave: () => {
        close();
        this.chest?.setTexture('chestShut');
      },
      onTake: (prizes) => {
        close();
        this.takeBoth(prizes, deal.curse);
        if (latch) this.latchLeaves();
      },
    });
  }

  private saveChest() {
    this.saved.chest = { ...this.chestSpot };
    this.save();
  }

  // He's yours now, so he doesn't stay here. A reload has nobody on that cell either.
  private latchLeaves() {
    const chest = this.chest!;
    this.chest = null;
    this.chestX = this.chestY = -1;
    chest.disableInteractive();
    this.tweens.add({ targets: chest, y: chest.y - this.cell * 0.5, duration: 130, yoyo: true, repeat: 1, ease: 'Quad.easeOut' });
    this.tweens.add({
      targets: chest,
      scale: 0,
      delay: 520,
      duration: 160,
      onComplete: () => {
        this.burst(chest.x, chest.y, [0x8a5cc2, 0xc3cde0]);
        chest.destroy();
      },
    });
  }

  // Prizes, curse and empty chest go into the save together, so a reload can't part them. Only Latch gets more than one prize.
  private takeBoth(prizes: ChestPrize[], curse: Curse) {
    const won: { name: string; text: string }[] = [];
    for (const prize of prizes) {
      won.push(prizeRow(prize, this.spells, this.hero));
      if (prize.kind === 'relic') {
        this.gainRelic(prize.relic);
        continue;
      }
      for (const list of [this.spells, this.saved.spells]) {
        const known = list.find((k) => k.key === prize.spell);
        if (known) known.rank = Math.min(MAX_RANK, known.rank + RANKS);
      }
      this.refreshSpellBar();
      this.chargeSparks(this.chest!.x, this.chest!.y, prize.spell);
    }
    this.curse = { key: curse, left: CURSE_FLOORS, kills: 0 };
    this.saved.curse = { ...this.curse };
    this.chestSpot.taken = true;
    this.log.chests.push({ floor: this.level, prize: prizes.map((p) => (p.kind === 'relic' ? p.relic : `${p.spell} +${RANKS}`)).join(' and '), curse });
    this.saveChest();
    play('loot');
    this.time.delayedCall(450, () => play('curse'));
    const { name, text, color } = curseInfo(curse);
    this.burst(this.chest!.x, this.chest!.y, [color, 0x8a5cc2, 0x8dff6a], 18);
    this.wearCurse();
    for (const [i, { name, text }] of won.entries()) this.floatText(this.player.x, this.player.y - i * 34, name, text);
    this.flashHint(`${name}! Clear ${CURSE_FLOORS} floors to lift it`, text, 3200);
  }

  // What a new curse changes on screen.
  private wearCurse() {
    this.showCurse();
    if (this.curseUi) pop(this, this.curseUi, 1.6);
    if (this.under('purse')) {
      this.torchLeft = this.torchSwipes();
      this.relight();
      this.updateTorchHud();
    }
    this.updateFog(this.px, this.py);
  }

  // One found on the way works at once, but isn't one of your picks. The Twin orb leaves this floor's orbs as they are.
  private gainRelic(key: Relic) {
    this.relics.push(key);
    this.saved.relics = [...this.relics];
    if (key === 'compass') this.compassLeft = COMPASS_SWIPES;
    if (key !== 'glass') return;
    this.maxHearts = maxHearts(this.perks, this.mode, this.relics);
    this.hearts += GLASS_HEARTS;
    this.saved.hearts += GLASS_HEARTS;
    this.warnLastHeart(false);
    this.layHearts();
    this.updateHearts();
  }

  private under(key: Curse) {
    return isCursed({ curse: this.curse }, key);
  }

  // An Open wound: every few kills charge a spell. If they're all full, the charge waits for the next kill.
  private bleed(at: { x: number; y: number }) {
    const c = this.curse!;
    c.kills = Math.min(WOUND_KILLS, (c.kills ?? 0) + 1);
    const open = this.roomy();
    if (c.kills < WOUND_KILLS || !open.length) return;
    c.kills = 0;
    const sp = this.drawSpell(open);
    this.charges[sp.key]++;
    play('orb');
    this.refreshSpellBar();
    this.floatText(at.x, at.y - this.cell * 0.4, `+1 ${sp.name}`, sp.text);
    this.chargeSparks(at.x, at.y, sp.key);
  }

  // Beside the floor's number: the curse, and the floors it has left. A tap says what it does.
  private showCurse() {
    this.curseUi?.destroy();
    this.curseUi = undefined;
    if (!this.curse) return;
    const { key, left } = this.curse;
    const { icon, name, bad, good, text } = curseInfo(key);
    const img = this.add.image(0, 0, icon).setScale(2.4).setInteractive({ useHandCursor: true });
    img.on('pointerup', (p: Phaser.Input.Pointer) => {
      if (this.isTap(p) && !this.paused && !this.done) this.flashHint(`${name}, ${floorsLeft(left)}\n${bad}\n${good}`, text, 4200);
    });
    const count = this.add.text(20, 9, `${left}`, { fontFamily: READ_FONT, fontSize: '22px', color: text, fontStyle: 'bold', stroke: '#14101f', strokeThickness: 6 }).setOrigin(0.5);
    this.curseUi = this.add.container(40, 134, [img, count]).setDepth(DEPTH_HUD);
  }

  // ---- The locked vault ----

  // Like placeOutcast(): true if there's none on this floor, or a dead end to put it in.
  private placeVault(tries: number) {
    this.vaultX = this.vaultY = -1;
    if (!this.guests.vault) return true;
    const spot = this.npcSpot('vault', tries);
    if (spot) [this.vaultX, this.vaultY] = spot;
    return !!spot;
  }

  private addVault() {
    if (this.vaultX < 0 || !this.whosHere().vault) return;
    const c = this.cellCenter(this.vaultX, this.vaultY);
    const light = this.halo(c.x, c.y, 0xffd166);
    const img = this.add.image(c.x, c.y, this.vaultSpot.beaten ? 'vaultOpen' : 'vaultShut').setScale(this.spriteScale() * 1.1).setDepth(DEPTH_TRADER).setInteractive({ useHandCursor: true });
    this.halos.push({ of: img, light, alpha: 0.6 });
    img.on('pointerup', (p: Phaser.Input.Pointer) => {
      if (!this.isTap(p) || this.paused || this.moving || this.done) return;
      if (this.beside(this.vaultX, this.vaultY)) this.tryVault();
      else this.flashHint(this.hasKey ? 'Glide into the vault to open it' : 'Find the glowing monster. It has the key', KEY_COLOR);
    });
    this.vault = img;
    if (!this.vaultSpot.fake) return;
    // The one thing that gives a fake away before you open it, apart from the cheer: bones by its door.
    const [d] = this.open[this.vaultY][this.vaultX];
    const by = this.cellCenter(this.vaultX + DELTA[d][0], this.vaultY + DELTA[d][1]);
    this.add.image(by.x + this.cell * 0.14, by.y + this.cell * 0.14, 'bones').setScale(this.spriteScale() * 0.62).setAlpha(0.85).setDepth(DEPTH_GROUND);
  }

  // One of the floor's ordinary monsters gets the key, and glows with it.
  private giveKey() {
    if (!this.vault) return;
    if (this.vaultSpot.beaten) {
      this.hasKey = true; // it already stands open
      return;
    }
    const able = this.enemies.filter((e) => KEY_KINDS.includes(e.kind) && e !== this.star);
    if (!able.length) {
      this.hasKey = true; // nobody to carry it: never leave a vault that can't be opened
      return;
    }
    const e = pickFrom(able, this.dice('key'));
    const glow = this.add.image(e.img.x, e.img.y, LIGHT).setBlendMode(Phaser.BlendModes.ADD).setTint(0xffc83d).setScale(lightScale(this.cell * 1.7)).setDepth(DEPTH_ENEMY - 0.05);
    const icon = this.add.image(e.img.x, e.img.y, 'key').setScale(this.spriteScale() * 0.75).setDepth(DEPTH_ENEMY + 0.2);
    this.bearer = { e, glow, icon, met: false };
    this.tickKey(0);
  }

  // Keeps the glow and the little key on whoever carries it, for as long as you can see them.
  private tickKey(time: number) {
    if (!this.bearer) return;
    const { e, glow, icon, met } = this.bearer;
    const { x, y, visible, depth, alpha } = e.img;
    glow.setVisible(visible).setPosition(x, y).setDepth(depth - 0.05).setAlpha((0.75 + Math.sin(time / 180) * 0.2) * alpha);
    icon.setVisible(visible).setPosition(x, y - this.cell * (0.5 + Math.sin(time / 260) * 0.05)).setDepth(depth + 0.2).setAlpha(alpha);
    if (met || !this.enemyInSight(e) || !this.spellUi.size) return;
    this.bearer.met = true;
    this.flashHint(this.vaultSeen ? 'There! It has the key to the vault' : 'That one carries a golden key! Take it', KEY_COLOR, 2600);
  }

  // Its bearer died, whatever killed it. The key stays where that was, and shines through the fog so it can't get lost.
  private dropKey({ x, y }: Enemy) {
    this.bearer?.glow.destroy();
    this.bearer?.icon.destroy();
    this.bearer = null;
    const c = this.cellCenter(x, y);
    const glow = this.add.image(c.x, c.y, LIGHT).setBlendMode(Phaser.BlendModes.ADD).setTint(0xffc83d).setScale(lightScale(this.cell)).setDepth(DEPTH_FX - 0.05).setAlpha(0.7);
    const img = this.add.image(c.x, c.y, 'key').setScale(this.spriteScale() * 0.9).setDepth(DEPTH_FX);
    this.tweens.add({ targets: img, y: c.y - this.cell * 0.08, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    this.keyDrop = { x, y, img, glow };
    play('key');
    this.takeKey();
    if (this.keyDrop) this.flashHint('It dropped the golden key! Glide over it', KEY_COLOR, 2600);
  }

  // The Magnet stone brings you what lies near, but never through a wall. Orbs you have no use for stay put, and so do torches while
  // yours burns, or it would waste them. True if it brought a torch.
  private pull(x: number, y: number) {
    if (!this.relics.includes('magnet') || this.done) return false;
    let torch = false;
    const fly = (img: Phaser.GameObjects.Image) => {
      const { x: fromX, y: fromY, texture, scale } = img;
      img.setVisible(false);
      const it = this.add.image(fromX, fromY, texture.key).setScale(scale).setDepth(DEPTH_FX);
      this.tweens.add({ targets: it, x: this.player.x, y: this.player.y, scale: scale * 0.5, duration: 170, ease: 'Cubic.easeIn', onComplete: () => it.destroy() });
    };
    for (const key of this.walkDistances(x, y, PULL).keys()) {
      const orb = this.orbs.get(key);
      if (orb && this.spells.some((k) => this.charges[k.key] < this.cap(k.key))) {
        this.takeOrb(key);
        fly(orb);
      }
      this.takeCoin(key);
      const light = this.torches.get(key);
      if (light && this.torchLeft <= 0 && this.takeTorch(key)) {
        torch = true;
        fly(light);
      }
      if (this.keyDrop && key === `${this.keyDrop.x},${this.keyDrop.y}`) this.takeKey(true);
    }
    return torch;
  }

  // `pulled`: the Magnet stone brought it, so you needn't stand on it.
  private takeKey(pulled = false) {
    const k = this.keyDrop;
    if (!k || (!pulled && (k.x !== this.px || k.y !== this.py)) || this.done) return;
    this.keyDrop = null;
    this.hasKey = true;
    k.glow.destroy();
    this.tweens.killTweensOf(k.img);
    play('key');
    this.burst(k.img.x, k.img.y, TREASURE_COLORS, 12);
    this.keyUi = this.add.image(690, 170, 'key').setScale(2.6).setDepth(DEPTH_HUD);
    const { keyUi } = this;
    keyUi.setVisible(false);
    flyTo(this, k.img.setDepth(DEPTH_FLY), keyUi.x, keyUi.y, 0, () => {
      if (!keyUi.active) return;
      keyUi.setVisible(true);
      pop(this, keyUi, 1.4);
    });
    this.flashHint(this.vaultSeen ? 'You have the key! Take it to the vault' : 'You have the key! Now find its vault', KEY_COLOR, 2600);
  }

  // You're at the bars.
  private tryVault() {
    if (this.paused || this.done || !this.vault) return;
    if (!vaultLeft(this.vaultSpot)) {
      this.flashHint(this.vaultSpot.shut ? 'The colosseum is closed to you' : 'The vault is empty', '#8f7cb3');
      return;
    }
    if (!this.hasKey) {
      play('rattle');
      const { x } = this.cellCenter(this.vaultX, this.vaultY);
      this.tweens.add({ targets: this.vault, x: x + this.cell * 0.05, duration: 45, yoyo: true, repeat: 3, onComplete: () => this.vault?.setX(x) });
      this.flashHint('Locked. A glowing monster on this floor has the key', KEY_COLOR, 2600);
      return;
    }
    if (this.vaultSpot.fake && !this.vaultSpot.beaten) {
      this.enterArena();
      return;
    }
    play('unlock');
    this.keyUi?.destroy();
    this.keyUi = undefined;
    this.vault.setTexture('vaultOpen');
    this.burst(this.vault.x, this.vault.y, TREASURE_COLORS, 18);
    this.choosePrize();
  }

  // A fake: the door slams behind you. The save counts it as lost until you win, as with the Outcast's bets.
  private enterArena() {
    const spot = this.vaultSpot;
    const before = this.saved.hearts;
    this.keyUi?.destroy();
    this.keyUi = undefined;
    spot.shut = true;
    noteMet('arena');
    const undo = countHit(this.log, 'arena', this.level, Math.min(ARENA_HEARTS, this.hearts - 1));
    this.saved.hearts = Math.max(1, before - ARENA_HEARTS);
    this.saveVault();
    play('bossDoor');
    shake(this, 260, 0.012);
    const fight: ArenaRun = {
      ...this.carry(),
      level: this.level,
      spells: arenaSpells(this.spells),
      onDone: (won) => {
        playMusic('maze', this.level);
        this.vault?.setTexture('vaultOpen');
        if (won) {
          spot.shut = false;
          spot.beaten = true;
          undo();
          this.saved.hearts = before;
          this.saveVault();
          this.choosePrize();
          return;
        }
        const lost = Math.min(ARENA_HEARTS, this.hearts - 1);
        if (!lost) return;
        play('hurt');
        this.hearts -= lost;
        this.updateHearts();
        this.cameras.main.flash(200, 200, 30, 50);
        this.floatText(this.player.x, this.player.y, `-${lost} heart${lost === 1 ? '' : 's'}`, '#ff8a9a');
      },
    };
    this.scene.launch('ArenaScene', fight);
    this.scene.pause();
  }

  private choosePrize() {
    this.setFrozen(true);
    this.choosing = true;
    openVault(this, {
      offers: vaultOffers(this.vaultSpot, { hearts: this.hearts, maxHearts: this.maxHearts, shield: this.shield, spells: this.spells, runes: this.carved }),
      say: !this.vaultSpot.beaten ? 'Take one of its treasures' : this.vaultSpot.taken.length ? 'And one more' : 'You earned it. Take two!',
      depth: DEPTH_MENU,
      onTake: (key) => {
        this.choosing = false;
        if (key === 'rune') this.freeRune();
        else this.takePrize(key);
      },
    });
  }

  // The Runesmith's menu, for nothing. Leaving it without a rune goes back to the other prizes.
  private freeRune() {
    let got = false;
    const offers = RUNES.map((r) => r.key).filter((r) => runeTargets(r, this.spells, this.carved).length > 0);
    const offer = countOffer(this.log, 'rune', this.level, offers);
    this.closeSmith = openSmith(this, {
      offers,
      price: 0,
      gold: this.gold,
      held: this.spells,
      runes: this.carved,
      depth: DEPTH_MENU,
      onBuy: (rune, on) => {
        got = true;
        offer.took = rune;
        for (const c of [this.saved, this.carry()]) {
          carve(c, rune, on);
          if (c !== this.saved) ({ runes: this.carved, casts: this.casts } = c);
        }
        this.countPrize('rune');
        play('carve');
        this.buildSpellButtons();
      },
      onClose: () => {
        this.closeSmith = undefined;
        if (got && !vaultLeft(this.vaultSpot)) this.setFrozen(false);
        else this.choosePrize();
      },
    });
  }

  // It goes into the save too, along with the empty vault, so a reload can neither take it back nor give it twice.
  private countPrize(key: PrizeKey) {
    this.vaultSpot.taken.push(key);
    this.saveVault();
  }

  private saveVault() {
    this.saved.vault = { ...this.vaultSpot, taken: [...this.vaultSpot.taken] };
    this.save();
  }

  private takePrize(key: PrizeKey) {
    this.setFrozen(false);
    const { name, text } = prizeInfo(key);
    if (key === 'level') {
      this.picks++;
      this.saved.picks++;
    } else if (key === 'gold') {
      this.gold += VAULT_GOLD;
      this.log.gold += VAULT_GOLD;
      this.saved.gold += VAULT_GOLD;
      this.updateGold();
      for (let i = 0; i < 10; i++) {
        const coin = this.add.image(this.vault!.x, this.vault!.y, 'coin').setScale(2.2).setDepth(DEPTH_FLY);
        flyTo(this, coin, this.goldIcon.x, this.goldIcon.y, i * 50, () => pop(this, this.goldIcon, 1.4));
      }
    } else if (key === 'heal') {
      this.hearts = this.saved.hearts = this.maxHearts;
      this.shield = this.saved.shield = true;
      this.updateHearts();
      this.shieldBubble.setVisible(true).setScale(0.2);
      this.tweens.add({ targets: this.shieldBubble, scale: 1, duration: 260, ease: 'Back.easeOut' });
    } else if (key === 'shards') {
      this.hoards++;
      this.saved.hoards = this.hoards;
    }
    this.countPrize(key);
    play('loot');
    this.floatText(this.player.x, this.player.y, key === 'shards' ? `+${VAULT_SHARDS} shards` : key === 'gold' ? `+${VAULT_GOLD} gold` : key === 'level' ? 'Level-up!' : 'Healed!', text);
    this.flashHint(key === 'level' ? 'Choose your level-up card when you leave this floor' : `From the vault: ${name.toLowerCase()}`, text, 2600);
    if (vaultLeft(this.vaultSpot)) this.choosePrize();
  }

  // The Shelter rune's ring, which flickers just before it ends.
  private showShelter() {
    const left = this.shelterUntil - this.time.now;
    const on = left > 0 && !this.done;
    this.shelterRing.setVisible(on);
    if (on) this.shelterRing.setPosition(this.player.x, this.player.y).setAlpha(left < 500 && Math.floor(left / 90) % 2 ? 0.25 : 0.9);
  }

  // ---- Ladder ----

  // Its button, if this run came with any. It takes a second tap, so you can't waste one by accident.
  private buildLadder() {
    if (!this.perks.ladder) return;
    const bg = frame(this, 652, 66, 92, 92, DULL, STONE).setInteractive({ useHandCursor: true }).setDepth(DEPTH_HUD);
    bg.on('pointerup', (p: Phaser.Input.Pointer) => {
      if (this.isTap(p)) this.tapLadder();
    });
    const icon = this.add.image(644, 62, 'ladder').setScale(4).setDepth(DEPTH_HUD);
    const count = this.add.text(686, 94, '', { fontFamily: READ_FONT, fontSize: '28px', color: '#ffd166', fontStyle: 'bold', stroke: '#14101f', strokeThickness: 6 }).setOrigin(1, 0.5).setDepth(DEPTH_HUD);
    this.ladderUi = { bg, icon, count };
    this.refreshLadder();
  }

  private refreshLadder() {
    if (!this.ladderUi) return;
    const { bg, icon, count } = this.ladderUi;
    const usable = this.ladders > 0 && !bossOn(this.level);
    bg.look({ trim: usable ? GOLD : DULL, fill: this.climbing ? 0x5e3f0a : usable ? STONE : PANEL, heavy: this.climbing });
    icon.setAlpha(usable ? 1 : 0.35);
    count.setText(String(this.ladders));
  }

  private tapLadder() {
    if (this.paused || this.moving || this.chill > 0 || this.done) return;
    if (this.ladders <= 0) return this.flashHint('No ladders left this run', '#8f7cb3');
    if (bossOn(this.level)) return this.flashHint("Ladders can't get you past a boss", '#8f7cb3');
    this.climbTimer?.remove();
    // With somebody following you, this question stands in for the second tap.
    if (this.friend?.following) {
      this.climbing = false;
      this.refreshLadder();
      play('tap');
      this.askToLeave('ladder', () => this.climb());
      return;
    }
    if (!this.climbing) {
      this.climbing = true;
      this.refreshLadder();
      play('tap');
      this.flashHint('Tap again to climb down to the next floor', '#ffd166');
      this.climbTimer = this.time.delayedCall(CLIMB_SURE_MS, () => {
        this.climbing = false;
        this.refreshLadder();
      });
      return;
    }
    this.climb();
  }

  // Down through a hatch in the floor. The floor doesn't count as cleared, so it pays no XP and no shards, but you do get the heart.
  private climb() {
    this.done = true;
    this.climbing = false;
    this.ladders--;
    this.refreshLadder();
    this.armed = null;
    this.stopPicking();
    this.refreshSpellBar();
    this.hintTimer?.remove();
    play('exit');
    const run: Run = { level: this.level, ...this.carry() };
    run.level++;
    run.hearts = Math.min(this.maxHearts, run.hearts + LADDER_HEARTS);
    arrive(run);
    nextCards(run);
    saveRun(run); // at once, so closing the app here doesn't undo it
    this.hintText.setText(`Down the ladder to floor ${run.level}!${this.leftBehind()}`).setColor('#ffd166').setDepth(DEPTH_IRIS + 1);
    this.settle();
    const { x, y } = this.player;
    const hatch = this.add.rectangle(x, y, this.cell * 0.86, this.cell * 0.86, 0x07050d).setStrokeStyle(Math.max(4, this.cell * 0.08), 0x8a5a2b).setDepth(DEPTH_PLAYER - 0.2);
    const ladder = this.add.image(x, y, 'ladder').setScale(this.spriteScale() * 0.8).setDepth(DEPTH_PLAYER - 0.1);
    this.tweens.add({ targets: hatch, scaleX: { from: 0, to: 1 }, duration: 130, ease: 'Cubic.easeOut' });
    this.tweens.add({ targets: ladder, alpha: { from: 0, to: 1 }, duration: 130 });
    this.tweens.add({ targets: this.player, scale: this.player.scale * 0.35, y: y + this.cell * 0.12, alpha: 0, delay: 160, duration: 380, ease: 'Sine.easeIn' });
    this.tweens.add({ targets: [this.wardBubble, this.shieldBubble, this.glow], alpha: 0, duration: 200 });
    this.time.delayedCall(400, () => irisOut(this, x, y, 260, DEPTH_IRIS));
    const left = !!this.leftBehind();
    this.time.delayedCall(680, () => this.scene.start('DescentScene', { run, by: 'ladder', note: this.hintText.text, wait: left } satisfies Descent));
  }

  // ---- Bag ----

  // The Trader's bell shares the row, so everything in it shrinks a little to stay clear of the pause and ladder buttons.
  private buildBag() {
    const bell = !!this.perks.bell;
    const boxes = this.bagSize + (bell ? 1 : 0);
    const size = bell ? 88 : 92;
    const at = (i: number) => (bell ? 348 : 360) + (i - (boxes - 1) / 2) * (bell ? 96 : 104);
    if (bell) this.buildBell(at(this.bagSize), size);
    for (let i = 0; i < this.bagSize; i++) {
      const x = at(i);
      const bg = frame(this, x, 66, size, size, DULL, STONE).setInteractive({ useHandCursor: true }).setDepth(DEPTH_HUD);
      bg.on('pointerup', (p: Phaser.Input.Pointer) => {
        if (this.isTap(p)) this.tapBag(i);
      });
      const icon = this.add.image(x, 66, 'orb').setScale(4.5).setDepth(DEPTH_HUD);
      const gives = this.add.text(x + size / 2 - 6, 66 + size / 2 - 3, '', { fontFamily: READ_FONT, fontSize: '26px', color: '#ffffff', fontStyle: 'bold' }).setOrigin(1, 1).setStroke('#14101f', 7).setDepth(DEPTH_HUD);
      this.bagUi.push({ bg, icon, gives });
    }
    this.refreshBag();
  }

  private refreshBag() {
    const picked = this.pickingOrb ? this.bag.indexOf('orb') : -1;
    const doubles = refillHearts(this.hero) > 1;
    this.bagUi.forEach(({ bg, icon, gives }, i) => {
      const item = this.bag[i];
      bg.look({ fill: i === picked ? 0x45246b : item ? STONE : PANEL, trim: i === picked ? 0xc77dff : item ? GOLD : DULL, heavy: i === picked });
      icon.setVisible(!!item);
      if (item) icon.setTexture(item);
      gives.setText(doubles && item && item !== 'orb' && item !== 'shield' ? `+${this.refillNow()}` : ''); // only for Sasha: everyone else's give 1
    });
  }

  private tapBag(i: number) {
    if (this.paused || this.chill > 0 || this.done) return;
    const item = this.bag[i];
    const wasPicking = this.pickingOrb;
    this.stopPicking();
    this.armed = null;
    if (!item) this.flashHint('Empty. The trader sells items for gold', '#8f7cb3');
    else if (item === 'shield') this.useShield(i);
    else if (item !== 'orb') this.useRefill(i, item);
    else if (this.spellsFull()) this.flashHint('Spells full', '#8f7cb3');
    else if (!wasPicking) {
      this.pickingOrb = true;
      this.forget();
      this.hintTimer?.remove();
      this.hintTimer = undefined;
    }
    this.refreshBag();
    this.refreshSpellBar();
  }

  // ---- Trader's bell ----

  private buildBell(x: number, size: number) {
    const bg = frame(this, x, 66, size, size, DULL, STONE).setInteractive({ useHandCursor: true }).setDepth(DEPTH_HUD);
    bg.on('pointerup', (p: Phaser.Input.Pointer) => {
      if (this.isTap(p)) this.ringBell();
    });
    this.bellUi = { bg, icon: this.add.image(x, 66, 'bell').setScale(4).setDepth(DEPTH_HUD) };
    this.refreshBell();
  }

  private refreshBell() {
    if (!this.bellUi) return;
    const ready = this.traderMet && !this.bellRung;
    this.bellUi.bg.look({ trim: ready ? GOLD : DULL, fill: ready ? STONE : PANEL });
    this.bellUi.icon.setAlpha(ready ? 1 : 0.35);
  }

  // Opens the shop from anywhere, once a floor. Like the bag, it works in the middle of a glide.
  private ringBell() {
    if (this.paused || this.chill > 0 || this.done) return;
    if (this.traderX < 0) return this.flashHint('No trader hears it down here', '#8f7cb3');
    if (this.bellRung) return this.flashHint('The bell works once per floor', '#8f7cb3');
    if (!this.traderMet) return this.flashHint('Find the trader first, then ring for him', '#8f7cb3');
    this.bellRung = true;
    this.armed = null;
    this.stopPicking();
    this.refreshSpellBar();
    this.refreshBell();
    play('bell');
    this.openShop('"You rang, young one?"');
  }

  private stopPicking() {
    this.pickingOrb = false;
    this.refreshBag();
  }

  // Takes a used item out of the save too, if you arrived on this floor with one. Otherwise a reload would hand it back.
  private spendSaved(item: Item) {
    const i = this.saved.bag.indexOf(item);
    if (i >= 0) this.saved.bag.splice(i, 1);
    return i >= 0;
  }

  // A heart refill, or one of Sasha's foods.
  private useRefill(i: number, item: 'heart' | Food) {
    const food = isFood(item);
    if (this.hearts >= this.maxHearts) {
      this.flashHint(food ? `Your hearts are already full. Keep the ${item} for later` : 'Your hearts are already full', '#ff8a9a');
      return;
    }
    this.bag.splice(i, 1);
    const got = this.refill(this.spendSaved(item));
    this.save();
    play(food ? 'munch' : 'heal');
    if (food) this.time.delayedCall(300, () => play('heal'));
    this.burst(this.player.x, this.player.y, food ? CRUMBS[item] : [0xe8384f, 0xffb3bf], 10);
    this.floatText(this.player.x, this.player.y, got, '#ff8a9a');
  }

  // Hearts from a refill or treasure, never past the most you can have. `kept`: they go into the save too, because what they came from is
  // gone from it. Returns what you really got, in words.
  private refill(kept = false) {
    const had = this.hearts;
    const n = refillHearts(this.hero);
    this.hearts = Math.min(this.maxHearts, had + n);
    if (kept) this.saved.hearts = Math.min(this.maxHearts, this.saved.hearts + n);
    this.updateHearts();
    this.tweens.add({ targets: this.heartImgs.slice(had, this.hearts), scale: this.heartSize * 1.4, duration: 120, yoyo: true });
    this.deed('heals', this.player, this.hearts - had);
    return heartsText(this.hearts - had);
  }

  // What one would give you right now. With full hearts, what it gives once you need it.
  private refillNow() {
    const each = refillHearts(this.hero);
    return Math.min(each, this.maxHearts - this.hearts || each);
  }

  // The same for the shop, where you can also keep it for later.
  private refillText() {
    const each = refillHearts(this.hero);
    const now = this.refillNow();
    return heartsText(each) + (now < each ? `, ${now} now` : '');
  }

  // Unlike a ward it never fades: it stays up, even between floors, until something hits you.
  private useShield(i: number) {
    if (this.shield) {
      this.flashHint('Your shield is already up', '#ffd166');
      return;
    }
    this.bag.splice(i, 1);
    this.shield = true;
    play('ward');
    if (this.spendSaved('shield')) this.saved.shield = true;
    this.save();
    this.shieldBubble.setVisible(true).setScale(0.2);
    this.tweens.add({ targets: this.shieldBubble, scale: 1, duration: 260, ease: 'Back.easeOut' });
  }

  private useOrb(s: Spell) {
    const sp = this.lookOf(s);
    if (this.charges[s] >= this.cap(s)) {
      this.flashHint(`${sp.name} is full. Pick another`, '#8f7cb3');
      return;
    }
    this.bag.splice(this.bag.indexOf('orb'), 1);
    this.charges[s]++;
    play('orb');
    this.stopPicking();
    this.refreshSpellBar();
    this.floatText(this.player.x, this.player.y, `+1 ${sp.name}`, sp.text);
    this.chargeSparks(this.player.x, this.player.y, s);
  }

  private win() {
    // You're through the door with Petra still in reach: that counts as keeping up, whichever of you got here first.
    const f = this.friend;
    if (f?.following && friendInfo(f.who).leads) {
      this.sayGoodbye(f, () => this.win());
      return;
    }
    this.done = true;
    this.armed = null;
    this.stopPicking();
    this.refreshSpellBar();
    this.gainXp(XP_FLOOR);
    this.payRent();
    this.hintTimer?.remove();
    const boss = bossOn(this.level);
    play(boss ? 'bossDoor' : 'exit');
    if (boss) stopMusic();
    const run: Run = { level: this.level, ...this.carry() };
    if (boss) {
      // The door leads to the boss; the floor only counts once it's beaten.
      run.atBoss = true;
      this.hintText.setText(`${named(foeOf(run)!)} awaits...${this.leftBehind()}`).setColor('#ff8a80');
    } else {
      recordFloor(run);
      run.hearts = heartsAfter(run, run.level);
      run.curse = curseAfter(run.curse);
      run.level++;
      run.cleared++;
      splitStairs(run);
      arrive(run);
      this.hintText.setText(`Floor ${this.level} cleared! +${XP_FLOOR} XP${this.picks > 0 ? ' · Level up!' : ''}${this.leftBehind()}`).setColor('#ffd166');
    }
    nextCards(run); // after the heart and the charge, since boons only offer what you can use
    // The hero steps through the door, then the floor closes around it. The message stays readable on top.
    this.pose?.stop();
    this.tweens.add({ targets: this.player, x: this.door.x, y: this.door.y, scale: 0, angle: 0, duration: 300, ease: 'Back.easeIn' });
    this.tweens.add({ targets: [this.wardBubble, this.shieldBubble, this.glow], alpha: 0, duration: 200 });
    if (!boss) {
      this.hintText.setDepth(DEPTH_IRIS + 1);
      this.time.delayedCall(300, () => irisOut(this, this.door.x, this.door.y, 260, DEPTH_IRIS));
    }
    // Saved now rather than after the delay, so closing the app here doesn't cost you the floor.
    saveRun(run);
    const left = !!this.leftBehind();
    if (!boss) {
      this.time.delayedCall(580, () => this.scene.start('DescentScene', { run, note: this.hintText.text, wait: left } satisfies Descent));
      return;
    }
    const enter = () => {
      this.cameras.main.fadeOut(900, 60, 0, 10);
      this.time.delayedCall(1000, () => this.scene.start('BattleScene', run));
    };
    if (!left) return enter();
    // Somebody didn't come along: that waits for a tap, since a boss is no time to read.
    this.time.delayedCall(400, () => {
      const [awaits, ...rest] = this.hintText.text.split('\n');
      this.hintText.setText(awaits);
      this.meeting = openNotice(this, [{ msg: rest.join('\n'), color: friendInfo(f!.who).text }], DEPTH_MENU, () => {
        this.meeting = undefined;
        enter();
      });
    });
  }
}
