// IRON TEMPEST — configuration: arena size, stages, and the four fighters.
// Every fighter is an original character with a genuinely different moveset:
// reach, speed, damage and special behaviour all differ, so match-ups play
// differently. Numbers are in pixels / frames at 60 steps a second.
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const GROUND_Y = 600;
export const STEP = 1 / 60;
export const ROUND_TIME = 60;
export const ROUNDS_TO_WIN = 2;
export const ARENA_LEFT = 70;
export const ARENA_RIGHT = 1210;

// A move: startup frames before it can hit, active frames where it can hit,
// recovery frames after, reach in pixels, damage, knockback, hit-stop freeze.
function move(name, startup, active, recovery, range, dmg, push, hitstop, kind) {
  return { name, startup, active, recovery, range, dmg, push, hitstop, kind };
}

export const FIGHTERS = [
  {
    id: 'bram',
    name: 'BRAM',
    title: 'THE ANVIL',
    archetype: 'Grappler',
    desc: 'Slow, huge, unstoppable up close. His command grab beats blocks.',
    color: '#e2701d',      // molten orange
    dark: '#7a3410',
    spark: '#ffb347',
    height: 168,
    width: 78,
    walk: 2.1,
    jump: 10.2,
    hp: 115,
    weapon: 'hammer',
    moves: {
      jab: move('Anvil Jab', 7, 3, 9, 78, 5, 3, 3, 'strike'),
      heavy: move('Hammer Fall', 15, 4, 20, 102, 12, 9, 7, 'strike'),
      special: move('Iron Embrace', 10, 4, 26, 66, 19, 12, 9, 'grab'),
      super: move('ANVIL QUAKE', 18, 6, 30, 320, 26, 16, 12, 'quake'),
    },
    superDesc: 'Slams the floor — a shockwave rolls the whole arena.',
    quote: '"The forge does not bend. Neither do I."',
  },
  {
    id: 'volta',
    name: 'VOLTA',
    title: 'SPARKWITCH',
    archetype: 'Zoner',
    desc: 'Keeps you away with storm bolts. Fragile — do not let anyone in.',
    color: '#a55cff',      // storm violet
    dark: '#4a1e8f',
    spark: '#d9a7ff',
    height: 148,
    width: 58,
    walk: 3.0,
    jump: 11.4,
    hp: 88,
    weapon: 'staff',
    moves: {
      jab: move('Spark Tap', 5, 3, 7, 58, 4, 2, 2, 'strike'),
      heavy: move('Staff Sweep', 11, 4, 16, 92, 8, 6, 5, 'strike'),
      special: move('Storm Bolt', 13, 2, 22, 0, 9, 5, 5, 'bolt'),
      super: move('TEMPEST CHAIN', 16, 3, 26, 0, 23, 10, 10, 'chain'),
    },
    superDesc: 'Three chained storm bolts that hunt across the arena.',
    quote: '"Stand back. The sky listens to me."',
  },
  {
    id: 'kestrel',
    name: 'KESTREL',
    title: 'SWIFTFANG',
    archetype: 'Rushdown',
    desc: 'Fastest feet in the foundry. Short reach, endless pressure.',
    color: '#2ee6a8',      // gale teal
    dark: '#0d6b4a',
    spark: '#a7ffdd',
    height: 132,
    width: 54,
    walk: 4.3,
    jump: 12.2,
    hp: 96,
    weapon: 'blades',
    moves: {
      jab: move('Fang Flick', 4, 2, 5, 56, 4, 2, 2, 'strike'),
      heavy: move('Gale Spin', 10, 5, 14, 84, 9, 7, 5, 'strike'),
      special: move('Fang Dash', 6, 6, 16, 0, 10, 8, 6, 'dash'),
      super: move('HURRICANE FLURRY', 8, 18, 22, 0, 25, 12, 10, 'flurry'),
    },
    superDesc: 'A blurring dash-combo: seven cuts before you can blink.',
    quote: '"Blink and the round is already over."',
  },
  {
    id: 'seren',
    name: 'SEREN',
    title: 'DAWNBLADE',
    archetype: 'Swordfighter',
    desc: 'Balanced, with the longest blade. Spacing is everything.',
    color: '#ffd23e',      // dawn gold
    dark: '#8a6d00',
    spark: '#fff3a0',
    height: 156,
    width: 60,
    walk: 3.4,
    jump: 11.0,
    hp: 100,
    weapon: 'sword',
    moves: {
      jab: move('Dawn Poke', 6, 3, 8, 96, 5, 3, 3, 'strike'),
      heavy: move('Sunfall Slash', 13, 4, 18, 118, 11, 8, 6, 'strike'),
      special: move('Moon Lunge', 9, 5, 18, 0, 11, 9, 6, 'lunge'),
      super: move('DAWN CLEAVE', 14, 5, 26, 150, 26, 14, 12, 'cleave'),
    },
    superDesc: 'One huge arcing cleave — the longest reach in the game.',
    quote: '"My blade greets the dawn before you do."',
  },
];

export const STAGES = [
  {
    id: 'foundry',
    name: 'FOUNDRY FLOOR',
    sub: 'The heart of the ironworks — molten light, drifting embers',
    sky: ['#1a0b06', '#2b1208', '#3d1c0a'],
    floor: '#241610',
    floorLine: '#ff7a1a',
    accent: '#ff7a1a',
  },
  {
    id: 'gantry',
    name: 'RAIN GANTRY',
    sub: 'A rooftop walkway in the storm — rain, neon, lightning',
    sky: ['#050814', '#0b1230', '#16224d'],
    floor: '#12141f',
    floorLine: '#4da6ff',
    accent: '#4da6ff',
  },
];

export function fighterById(id) {
  return FIGHTERS.find((f) => f.id === id) ?? FIGHTERS[0];
}
export function stageById(id) {
  return STAGES.find((s) => s.id === id) ?? STAGES[0];
}
