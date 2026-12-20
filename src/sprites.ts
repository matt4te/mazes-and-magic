import Phaser from 'phaser';

// Pixel-art sprites defined as 16x16 character grids. '.' is transparent;
// every other character looks up a colour in the sprite's palette.

type SpriteDef = { rows: string[]; palette: Record<string, string> };

const SKIN = '#f2c29b';
const EYE = '#2a1d14';

export const SPRITES: Record<string, SpriteDef> = {
  // Playable heroes. The title screen picks one; MazeScene loads it by key.
  wizard: {
    palette: { h: '#8d8d99', H: '#5e5e6b', s: SKIN, e: EYE, w: '#e8e8e8', W: '#b8b8c2', r: '#7a7a88', R: '#55556a', b: '#6b4220', B: '#9a6b3a', k: '#3d2a1c', g: '#fff3a0' },
    rows: [
      '......h.......g.',
      '......hh.....BbB',
      '.....hhhh.....b.',
      '.....hhhhh....b.',
      '..HHHHHHHHHH..b.',
      '....sesses....b.',
      '....swwwws....b.',
      '....wwwwww...sb.',
      '...rrwwwwrrrrrb.',
      '..rrrwwwwrr...b.',
      '..s.rrwwrr....b.',
      '....rrrwrr....b.',
      '...rrrrrrrr...b.',
      '...RRRRRRRR...b.',
      '....kk..kk....b.',
      '................',
    ],
  },
  moonGirl: {
    palette: { h: '#ffe066', H: '#e0b83a', s: SKIN, e: '#3a6fd8', m: '#e8607a', c: '#2f5fd0', w: '#ffffff', r: '#e8384f', S: '#2f5fd0', b: '#ff8fb1', y: '#fff3a0', k: '#e8384f' },
    rows: [
      '.hh........hh...',
      'hhhh.hhhh.hhhh..',
      'hhhhhhhhhhhhhh..',
      '.hhhhhhhhhhhh.y.',
      '.HhsesssesshH.yy',
      '.Hhsssssssh.H.b.',
      'HH..ssmsss..HHb.',
      'HH.cwwrrwwc.HHb.',
      'HH.wcwrrwcw..sb.',
      'HH.s.wwwwww.HH..',
      'HH...wwwwww.HH..',
      'H...SSSSSSSS.H..',
      'H...SSSSSSSS..H.',
      '.....ss..ss.....',
      '.....ss..ss.....',
      '....kkk..kkk....',
    ],
  },
  emberRogue: {
    palette: { o: '#40384f', O: '#5d5274', f: '#0c0812', e: '#ff5a2a', w: '#f4ead8', t: '#8a5632', r: '#c4283a', s: '#d8b8a4', g: '#cfd6dd', p: '#2c2a3c', F: '#ff6b35', Y: '#ffe27a', R: '#a81f2c', k: '#6b4530' },
    rows: [
      '......oooo......',
      '.....oOOOOo.....',
      '....oOOOOOOo....',
      '....oOffffOo....',
      '....ofeffefo....',
      '....ofwwwwfo....',
      '...ttoffffott...',
      '..tttorssrottt..',
      '..OO.ogssgo.OO..',
      '..OO.orssro.OO..',
      '.RFR.ogttgo.RFR.',
      '.FYF.oppppo.FYF.',
      '..F.roppppor.F..',
      '...rrop..porr...',
      '...r..p..p..r...',
      '....kkk..kkk....',
    ],
  },
  // Drawn side-on facing right; MazeScene flips her when she heads west.
  broomRider: {
    palette: { n: '#5b5f9e', r: '#e0506a', y: '#e0b04a', b: '#7a4a38', s: '#fbdcc4', e: '#b3283c', w: '#ffffff', t: '#a8703e', k: '#8a5a38' },
    rows: [
      '....nnn.........',
      '...nnnnn........',
      '..nn.nnnn.......',
      '.....rrrry......',
      '..nnnnnnnnnn....',
      '...bbbbbsss.....',
      '..bbbbssses.....',
      '..bbbbsssss.....',
      '..bb.nnwwn......',
      '..b.nnnnnnn.....',
      '.b..nnrrrnsn....',
      'yyy.nnnnnnns....',
      'yyyyrttttttttttt',
      'yyy...nnnn......',
      '........nnk.....',
      '.........kk.....',
    ],
  },
  goblin: {
    palette: { g: '#6abf4b', G: '#4c9a35', y: '#ffe14d', m: '#2b1a10', w: '#f4f0d8', r: '#8a5a2b', k: '#3b2a1a' },
    rows: [
      '................',
      '................',
      '.....gggggg.....',
      '.G..gggggggg..G.',
      '.GG.gyyggyyg.GG.',
      '..GggmyggmygggG.',
      '....gggggggg....',
      '.....gmwwmg.....',
      '......gggg......',
      '....rrrrrrrr....',
      '...grrrrrrrrg...',
      '...g.rrrrrr.g...',
      '.....rrrrrr.....',
      '.....gg..gg.....',
      '.....gg..gg.....',
      '....kkk..kkk....',
    ],
  },
  looter: {
    palette: { o: '#4a4458', s: SKIN, e: EYE, n: '#1f1d26', v: '#8c3b3b', L: '#c9a227', p: '#3b3542', k: '#241f1a', d: '#cfd6dd' },
    rows: [
      '................',
      '......oooo......',
      '.....oooooo.....',
      '....oooooooo....',
      '....oossssoo....',
      '....oseesseo....',
      '....onnnnnno....',
      '....oonnnnoo....',
      '...vvvvvvvvvv...',
      '..svvvvvvvvvvs..',
      '..s.vvvvvvvv.sd.',
      '....vvLLvvvv..d.',
      '....vvvvvvvv....',
      '.....pp..pp.....',
      '.....pp..pp.....',
      '....kkk..kkk....',
    ],
  },
  skeleton: {
    palette: { b: '#e8e4d4', B: '#a8a290', k: '#1a1420', r: '#ff4d4d' },
    rows: [
      '................',
      '.....bbbbbb.....',
      '....bbbbbbbb....',
      '....bkkbbkkb....',
      '....bkrbbrkb....',
      '....bbbkkbbb....',
      '.....bBbBbB.....',
      '......bbbb......',
      '....bBbbbbBb....',
      '...b.bBbbBb.b...',
      '...B.bbbbbb.B...',
      '.....BbBBbB.....',
      '......bbbb......',
      '.....bb..bb.....',
      '.....bB..Bb.....',
      '....bbb..bbb....',
    ],
  },
  // The old man who sells items: hooded robe, long beard, a pack on his back and a lantern.
  trader: {
    palette: { h: '#3f6b5c', H: '#2c4d42', s: SKIN, e: EYE, w: '#f0ece0', W: '#c9c3b4', b: '#8a5a2b', B: '#6b4220', y: '#ffd166', Y: '#fff3a0', k: '#3d2a1c' },
    rows: [
      '................',
      '......hhhh......',
      '.....hhhhhh.....',
      '....hhHHHHhh....',
      '....hHssssHh....',
      '.BB.hsesseshh...',
      'BbbBhwwsswwh....',
      'BbbbHwwwwwwHBBB.',
      'BbbbhhwwwwhhB.B.',
      'BbbbhhwWwwhhsyy.',
      'Bbbbhhhwwhhh.YY.',
      '.BBBhhhwWhhh.yy.',
      '...hhhhhhhhhh...',
      '...hHhhhhhhHh...',
      '...HHHHHHHHHH...',
      '....kkk..kkk....',
    ],
  },
  coin: {
    palette: { k: '#7a5210', y: '#ffd166', Y: '#fff3a0', o: '#d99a2b' },
    rows: [
      '................',
      '................',
      '.....kkkkkk.....',
      '...kkyyyyyykk...',
      '...kyYYyyyyok...',
      '..kyYyyooyyyok..',
      '..kyYyoyyyyyok..',
      '..kyyyoyyyyyok..',
      '..kyyyoyyyyyok..',
      '..kyyyoyyyyyok..',
      '..kyyyyooyyyok..',
      '...kyyyyyyook...',
      '...kkooooookk...',
      '.....kkkkkk.....',
      '................',
      '................',
    ],
  },
  shield: {
    palette: { k: '#4a3410', y: '#ffd166', b: '#3f6fd8', B: '#2a4a99', w: '#fff3a0' },
    rows: [
      '................',
      '..kkkkkkkkkkkk..',
      '..kyyyyyyyyyyk..',
      '..kybbbwwBBByk..',
      '..kybbbwwBBByk..',
      '..kybbbwwBBByk..',
      '..kywwwwwwwwyk..',
      '..kywwwwwwwwyk..',
      '..kybbbwwBBByk..',
      '..kybbbwwBBByk..',
      '...kybbwwBByk...',
      '...kybbwwBByk...',
      '....kybwwByk....',
      '.....kyyyyk.....',
      '......kkkk......',
      '................',
    ],
  },
  torch: {
    palette: { y: '#fff3a0', o: '#ffb347', r: '#ff6b35', m: '#6e6e78', b: '#8a5a2b', B: '#6b4220' },
    rows: [
      '................',
      '.......yy.......',
      '......yyyy......',
      '.....yyooyy.....',
      '.....yooooy.....',
      '....yorrrroy....',
      '....yorrrroy....',
      '.....orrrro.....',
      '......oooo......',
      '.....mmmmmm.....',
      '......bbbb......',
      '......bBbb......',
      '......bbBb......',
      '......bBbb......',
      '......bbBb......',
      '.......bb.......',
    ],
  },
  orb: {
    palette: { k: '#5a2a8a', p: '#9b5de5', P: '#c77dff', w: '#f3e8ff', y: '#fff3a0' },
    rows: [
      '..............y.',
      '.............yyy',
      '..............y.',
      '......kkkk......',
      '....kkppppkk....',
      '...kppPPPPppk...',
      '...kpPwwPPPpk...',
      '..kpPwwPPPPPpk..',
      '..kpPwPPPPPPpk..',
      '..kpPPPPPPPPpk..',
      '..kppPPPPPPppk..',
      '...kppPPPPppk...',
      '...kkppppppkk...',
      '.....kkkkkk.....',
      '................',
      '................',
    ],
  },
  door: {
    palette: { s: '#4a4458', S: '#8a8496', k: '#0d0a14', '1': '#c9b38a', '2': '#8f7c5c', '3': '#5e513e', '4': '#3a3228' },
    rows: [
      '................',
      '....sSSSSSSs....',
      '...sSSkkkkSSs...',
      '..sSSkkkkkkSSs..',
      '..sSkkkkkkkkSs..',
      '.sSSkkkkkkkkSSs.',
      '.sSSkkkkkkkkSSs.',
      '.sSSkk4444kkSSs.',
      '.sSSkkkkkkkkSSs.',
      '.sSSk333333kSSs.',
      '.sSSkkkkkkkkSSs.',
      '.sSS22222222SSs.',
      '.sSkkkkkkkkkkSs.',
      '.sS1111111111Ss.',
      '.sS1111111111Ss.',
      'ssssssssssssssss',
    ],
  },
  heart: {
    palette: { k: '#3a0f17', r: '#e8384f', R: '#a8203a', w: '#ffb3bf' },
    rows: [
      '................',
      '................',
      '...kkkk..kkkk...',
      '..krrrrkkrrrrk..',
      '.krwwrrrrrrrrRk.',
      '.krwrrrrrrrrrRk.',
      '.krrrrrrrrrrrRk.',
      '.krrrrrrrrrrrRk.',
      '..krrrrrrrrrRk..',
      '...krrrrrrrRk...',
      '....krrrrrRk....',
      '.....krrrRk.....',
      '......krRk......',
      '.......kk.......',
      '................',
      '................',
    ],
  },
  fire: {
    palette: { r: '#d9381e', o: '#ff7b29', y: '#ffcf4a', w: '#fff6c2' },
    rows: [
      '................',
      '................',
      '.......r........',
      '......rr...r....',
      '..r...ror.......',
      '......roor......',
      '.....rooor..r...',
      '....rooyoor.r...',
      '..r.royyyorrr...',
      '..rrooyyyooor...',
      '..rooyywyyoor...',
      '..rooywwwyoor...',
      '..rooywwwyoor...',
      '...rooywyoor....',
      '....rrooorr.....',
      '................',
    ],
  },
  bramble: {
    palette: { g: '#5f8f2e', G: '#3c5e1c', l: '#9ccc52', t: '#d8e8a8', r: '#c4375a' },
    rows: [
      '................',
      '..t....gg....t..',
      '..gg..gGGg..gg..',
      '...ggGG..GGgg.t.',
      '.t..gG.r..Gg.gg.',
      '.gggGgg..ggGgg..',
      '...G..GggG..G...',
      '..gG.l.GG.r.Gg..',
      '..gG...GG...Gg..',
      '...G..GggG..G.t.',
      '.tggGgg..ggGggg.',
      '..g.gG..l.Gg....',
      '....ggGGGGgg.t..',
      '..tgg..gg..ggg..',
      '..g....t....g...',
      '................',
    ],
  },
  heartEmpty: {
    palette: { k: '#5a4a6e', d: '#261d36' },
    rows: [
      '................',
      '................',
      '...kkkk..kkkk...',
      '..kddddkkddddk..',
      '.kddddddddddddk.',
      '.kddddddddddddk.',
      '.kddddddddddddk.',
      '.kddddddddddddk.',
      '..kddddddddddk..',
      '...kddddddddk...',
      '....kddddddk....',
      '.....kddddk.....',
      '......kddk......',
      '.......kk.......',
      '................',
      '................',
    ],
  },
};

export const SPRITE_SIZE = 16;

export const HEROES = ['wizard', 'moonGirl', 'emberRogue', 'broomRider'] as const;
export type Hero = (typeof HEROES)[number];
export const HERO_KEY = 'mm.hero';

/** The hero picked on the title screen (saved between visits). */
export function savedHero(): Hero {
  const v = localStorage.getItem(HERO_KEY);
  return (HEROES as readonly string[]).includes(v ?? '') ? (v as Hero) : 'wizard';
}

export function makeSpriteTextures(scene: Phaser.Scene) {
  for (const [key, def] of Object.entries(SPRITES)) {
    if (scene.textures.exists(key)) continue;
    const tex = scene.textures.createCanvas(key, SPRITE_SIZE, SPRITE_SIZE);
    if (!tex) continue;
    const ctx = tex.getContext();
    def.rows.forEach((row, y) => {
      [...row].forEach((ch, x) => {
        const color = def.palette[ch];
        if (!color) return;
        ctx.fillStyle = color;
        ctx.fillRect(x, y, 1, 1);
      });
    });
    tex.refresh();
    tex.setFilter(Phaser.Textures.FilterMode.NEAREST);
  }
}
