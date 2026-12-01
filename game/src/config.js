// EMBERFALL — Survive the Long Night: every tuning number and colour in one place.
// The playfield is a fixed 1280x800 logical island; the renderer scales it to the window,
// so no rule below depends on the screen size. One full day lasts DAY_LENGTH seconds.

export const FIELD = { width: 1280, height: 800 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Seconds in one full day/night cycle. Day is phase < 0.55, dusk to 0.65, night after. */
export const DAY_LENGTH = 120;
export const NIGHT_START = 0.65;

export const PLAYER = {
  radius: 16,
  speed: 230,
  maxHealth: 100,
  maxHunger: 100,
  /** Hunger lost per second; faster at night. */
  hungerDrain: 0.55,
  nightHungerDrain: 0.9,
  /** Health lost per second while starving or freezing. */
  starveDamage: 2.5,
  coldDamage: 2.0,
  /** Warmth regained per second beside a lit campfire. */
  fireWarmth: 3.0,
  gatherRange: 78,
  attackRange: 92,
  spearRange: 150,
  attackDamage: 34,
  spearDamage: 55,
  attackCooldown: 0.45,
};

export const WOLF = {
  radius: 15,
  speed: 165,
  health: 60,
  damage: 9,
  attackCooldown: 1.1,
  /** Wolves will not come closer than this to a lit campfire. */
  fireKeepOut: 150,
  nightSpawnInterval: 7,
  maxWolves: 6,
};

/** What each resource gives per gather, and how many gathers it holds. */
export const RESOURCE = {
  tree: { yield: 2, stock: 2, kind: 'wood', label: 'Pohon' },
  rock: { yield: 2, stock: 2, kind: 'stone', label: 'Batu' },
  bush: { yield: 2, stock: 2, kind: 'berry', label: 'Semak Berry' },
};

/** Crafting recipes: what each build costs and what it gives. */
export const RECIPES = {
  campfire: { wood: 5, stone: 3, label: 'Api Unggun', hint: 'Zona aman + cahaya malam' },
  shelter: { wood: 8, stone: 4, label: 'Shelter', hint: 'Pulihkan health tiap malam' },
  spear: { wood: 3, stone: 2, label: 'Tombak', hint: 'Serang lebih jauh & kuat' },
};

/** Score: the number the judge sees on the HUD and the game-over panel. */
export const SCORE = { gather: 2, craft: 10, wolf: 15, daySurvived: 50, berryEaten: 3 };

/** How many resources and wolves can exist at once; pools are allocated once, at boot. */
export const POOL = { resources: 28, wolves: 6 };

export const PALETTE = {
  backdrop: '#0d1420',
  grass: '#4a7c3a',
  grassDark: '#3e6b31',
  grassLight: '#5a8f47',
  lake: '#2f6f8f',
  lakeEdge: '#7fb8c9',
  sand: '#c9b078',
  treeTrunk: '#6b4423',
  treeLeaf: '#2d5a1e',
  treeLeafLight: '#3f7a28',
  rock: '#8d9299',
  rockDark: '#6e737a',
  berry: '#c94f6d',
  bushLeaf: '#2f6b2a',
  fire: '#ff9a2a',
  fireCore: '#ffd23e',
  ember: '#ff5a1e',
  shelterWood: '#8a6a3f',
  shelterRoof: '#5d4a2e',
  playerCloak: '#d97b2b',
  playerSkin: '#e8b98a',
  wolf: '#5a5f6b',
  wolfDark: '#3c4048',
  wolfEye: '#ff3b30',
  night: '#060a18',
  panel: '#1c2433',
  panelEdge: '#3a4a63',
  text: '#f4f1e6',
  muted: '#aab3c0',
  health: '#e5484d',
  hunger: '#f2a93b',
  barBack: '#232c3d',
  gold: '#ffd23e',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'emberfall.best';
