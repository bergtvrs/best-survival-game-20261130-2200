// EMBERFALL's rules and state, with no drawing and no browser in it: a seeded island of
// trees, rocks and berry bushes, a day/night cycle, gathering, crafting (campfire, shelter,
// spear), hunger and cold, and wolves that hunt at night but fear firelight. step() advances
// one fixed step and returns what happened as bit flags, so the caller can react without the
// world knowing about screens or sound. Nothing here allocates after createWorld returns.

import { DAY_LENGTH, FIELD, NIGHT_START, PLAYER, POOL, RECIPES, RESOURCE, SCORE, WOLF } from './config.js';

export const KIND_TREE = 0;
export const KIND_ROCK = 1;
export const KIND_BUSH = 2;

export const EVENT_HIT = 1;
export const EVENT_GATHER = 2;
export const EVENT_CRAFT = 4;
export const EVENT_OVER = 8;
export const EVENT_DAY = 16;
export const EVENT_WOLF_DOWN = 32;
export const EVENT_EAT = 64;

const LAKE = { x: 205, y: 640, rx: 165, ry: 78 };

function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

function inLake(x, y) {
  const dx = (x - LAKE.x) / LAKE.rx;
  const dy = (y - LAKE.y) / LAKE.ry;
  return dx * dx + dy * dy < 1;
}

export function createWorld(random) {
  const player = { x: FIELD.width / 2, y: FIELD.height / 2, health: 100, hunger: 100, attackTimer: 0, hurtTimer: 0, facing: 1 };
  const inv = { wood: 0, stone: 0, berry: 0, spear: 0 };
  const resources = [];
  for (let i = 0; i < POOL.resources; i += 1) resources.push({ active: false, kind: KIND_TREE, x: 0, y: 0, stock: 0 });
  const wolves = [];
  for (let i = 0; i < POOL.wolves; i += 1) {
    wolves.push({ active: false, x: 0, y: 0, health: 0, attackTimer: 0, hurtTimer: 0 });
  }
  const state = {
    player, inv, resources, wolves,
    day: 1, phase: 0.12, elapsed: 0, score: 0,
    campfire: null, shelter: null, shelterProgress: 0,
    craftOpen: false, craftMessage: '', gatherMessage: '',
    wolfTimer: WOLF.nightSpawnInterval, gathered: 0, wolvesDown: 0,
  };

  function scatterResources() {
    let placed = 0;
    let guard = 0;
    while (placed < POOL.resources && guard < 900) {
      guard += 1;
      const x = 70 + random() * (FIELD.width - 140);
      const y = 130 + random() * (FIELD.height - 260);
      if (inLake(x, y) || dist(x, y, FIELD.width / 2, FIELD.height / 2) < 90) continue;
      let clash = false;
      for (let i = 0; i < placed; i += 1) {
        if (dist(x, y, resources[i].x, resources[i].y) < 74) { clash = true; break; }
      }
      if (clash) continue;
      const roll = random();
      const r = resources[placed];
      r.active = true;
      r.x = x; r.y = y;
      r.kind = roll < 0.45 ? KIND_TREE : roll < 0.72 ? KIND_ROCK : KIND_BUSH;
      r.stock = r.kind === KIND_TREE ? RESOURCE.tree.stock : r.kind === KIND_ROCK ? RESOURCE.rock.stock : RESOURCE.bush.stock;
      placed += 1;
    }
  }

  function reset() {
    player.x = FIELD.width / 2;
    player.y = FIELD.height / 2;
    player.health = PLAYER.maxHealth;
    player.hunger = PLAYER.maxHunger;
    player.attackTimer = 0;
    player.hurtTimer = 0;
    player.facing = 1;
    inv.wood = 0; inv.stone = 0; inv.berry = 0; inv.spear = 0;
    state.day = 1; state.phase = 0.12; state.elapsed = 0; state.score = 0;
    state.campfire = null; state.shelter = null; state.shelterProgress = 0;
    state.craftOpen = false; state.craftMessage = ''; state.gatherMessage = '';
    state.wolfTimer = WOLF.nightSpawnInterval; state.gathered = 0; state.wolvesDown = 0;
    for (const w of wolves) w.active = false;
    scatterResources();
  }

  function isNight() {
    return state.phase >= NIGHT_START;
  }

  function isDusk() {
    return state.phase >= 0.55 && state.phase < NIGHT_START;
  }

  function nearFire(x, y) {
    const f = state.campfire;
    return f !== null && dist(x, y, f.x, f.y) < WOLF.fireKeepOut;
  }

  function nearestResource(range) {
    let best = null;
    let bestD = range;
    for (const r of resources) {
      if (!r.active || r.stock <= 0) continue;
      const d = dist(player.x, player.y, r.x, r.y);
      if (d < bestD) { bestD = d; best = r; }
    }
    return best;
  }

  function gather() {
    const r = nearestResource(PLAYER.gatherRange);
    if (r === null) {
      state.gatherMessage = 'Tidak ada resource di dekatmu — dekati pohon / batu / semak!';
      return 0;
    }
    const def = r.kind === KIND_TREE ? RESOURCE.tree : r.kind === KIND_ROCK ? RESOURCE.rock : RESOURCE.bush;
    r.stock -= 1;
    inv[def.kind] += def.yield;
    state.gathered += 1;
    state.score += SCORE.gather;
    state.gatherMessage = `+${def.yield} ${def.kind === 'wood' ? 'Kayu' : def.kind === 'stone' ? 'Batu' : 'Berry'}!`;
    if (r.stock <= 0) r.active = false; // felled / depleted: a stump stays behind in the render
    return EVENT_GATHER;
  }

  function canAfford(recipe) {
    return inv.wood >= recipe.wood && inv.stone >= recipe.stone;
  }

  function craft(name) {
    const recipe = RECIPES[name];
    if (!recipe) return 0;
    if (name === 'spear' && inv.spear > 0) {
      state.craftMessage = 'Tombak sudah kamu miliki!';
      return 0;
    }
    if (name === 'campfire' && state.campfire !== null) {
      state.craftMessage = 'Api unggun sudah menyala!';
      return 0;
    }
    if (name === 'shelter' && state.shelter !== null) {
      state.craftMessage = 'Shelter sudah berdiri!';
      return 0;
    }
    if (!canAfford(recipe)) {
      state.craftMessage = `Butuh ${recipe.wood} kayu + ${recipe.stone} batu (kamu: ${inv.wood} kayu, ${inv.stone} batu)`;
      return 0;
    }
    inv.wood -= recipe.wood;
    inv.stone -= recipe.stone;
    if (name === 'campfire') {
      state.campfire = { x: player.x + 56 * player.facing, y: player.y + 30 };
    } else if (name === 'shelter') {
      state.shelter = { x: player.x - 70, y: player.y - 60 };
      state.shelterProgress = 1;
    } else {
      inv.spear = 1;
    }
    state.score += SCORE.craft;
    state.craftMessage = `${recipe.label} jadi! (+${SCORE.craft} poin)`;
    return EVENT_CRAFT;
  }

  function eatBerry() {
    if (inv.berry <= 0) {
      state.gatherMessage = 'Tidak ada berry — petik dari semak berry!';
      return 0;
    }
    inv.berry -= 1;
    player.hunger = Math.min(PLAYER.maxHunger, player.hunger + 34);
    player.health = Math.min(PLAYER.maxHealth, player.health + 6);
    state.score += SCORE.berryEaten;
    state.gatherMessage = 'Berry dimakan: +34 Hunger, +6 Health';
    return EVENT_EAT;
  }

  function spawnWolf() {
    for (const w of wolves) {
      if (w.active) continue;
      const edge = Math.floor(random() * 4);
      w.x = edge === 0 ? 40 : edge === 1 ? FIELD.width - 40 : 60 + random() * (FIELD.width - 120);
      w.y = edge === 2 ? 130 : edge === 3 ? FIELD.height - 40 : 130 + random() * (FIELD.height - 220);
      w.health = WOLF.health;
      w.attackTimer = 0;
      w.hurtTimer = 0;
      w.active = true;
      return;
    }
  }

  function attack() {
    if (player.attackTimer > 0) return 0;
    player.attackTimer = PLAYER.attackCooldown;
    const range = inv.spear > 0 ? PLAYER.spearRange : PLAYER.attackRange;
    const damage = inv.spear > 0 ? PLAYER.spearDamage : PLAYER.attackDamage;
    let events = 0;
    for (const w of wolves) {
      if (!w.active) continue;
      if (dist(player.x, player.y, w.x, w.y) > range + WOLF.radius) continue;
      w.health -= damage;
      w.hurtTimer = 0.25;
      if (w.health <= 0) {
        w.active = false;
        state.wolvesDown += 1;
        state.score += SCORE.wolf;
        events |= EVENT_WOLF_DOWN;
      }
    }
    return events;
  }

  /**
   * One fixed step. `move` is a normalised {x, y}. `acts` is a bitmask of one-shot
   * actions (interact / attack / craft toggle / eat), and `craftChoice` names a recipe
   * to build when set. With `harmless` set (the title screen's backdrop) the clock
   * runs and wolves prowl, but nothing can hurt the player.
   */
  function step(dt, move, acts, craftChoice, harmless) {
    let events = 0;
    state.elapsed += dt;
    const prevPhase = state.phase;
    state.phase += dt / DAY_LENGTH;
    if (state.phase >= 1) {
      state.phase -= 1;
      state.day += 1;
      state.score += SCORE.daySurvived;
      events |= EVENT_DAY;
    }
    const night = isNight();
    const wasDay = prevPhase < NIGHT_START;

    // Movement, kept inside the island and out of the lake.
    const nx = Math.min(FIELD.width - 30, Math.max(30, player.x + move.x * PLAYER.speed * dt));
    const ny = Math.min(FIELD.height - 30, Math.max(120, player.y + move.y * PLAYER.speed * dt));
    if (!inLake(nx, ny)) {
      player.x = nx;
      player.y = ny;
    } else if (!inLake(nx, player.y)) player.x = nx;
    else if (!inLake(player.x, ny)) player.y = ny;
    if (move.x !== 0) player.facing = move.x > 0 ? 1 : -1;

    if (player.attackTimer > 0) player.attackTimer -= dt;
    if (player.hurtTimer > 0) player.hurtTimer -= dt;

    // Hunger drains; starving or freezing at night costs health.
    player.hunger = Math.max(0, player.hunger - (night ? PLAYER.nightHungerDrain : PLAYER.hungerDrain) * dt);
    const warm = nearFire(player.x, player.y);
    const sheltered = state.shelter !== null && dist(player.x, player.y, state.shelter.x + 40, state.shelter.y + 30) < 110;
    if (!harmless) {
      if (player.hunger <= 0) player.health -= PLAYER.starveDamage * dt;
      if (night && !warm && !sheltered) player.health -= PLAYER.coldDamage * dt;
      if ((warm || sheltered) && player.health < PLAYER.maxHealth) {
        player.health = Math.min(PLAYER.maxHealth, player.health + PLAYER.fireWarmth * dt);
      }
      if (player.health <= 0) {
        player.health = 0;
        return events | EVENT_OVER;
      }
    }

    // Wolves hunt only at night (and at dusk, one early scout).
    if (night || isDusk()) {
      state.wolfTimer -= dt;
      if (state.wolfTimer <= 0) {
        let active = 0;
        for (const w of wolves) if (w.active) active += 1;
        if (active < WOLF.maxWolves) spawnWolf();
        state.wolfTimer = WOLF.nightSpawnInterval;
      }
    }
    for (const w of wolves) {
      if (!w.active) continue;
      if (w.hurtTimer > 0) w.hurtTimer -= dt;
      if (w.attackTimer > 0) w.attackTimer -= dt;
      const d = dist(w.x, w.y, player.x, player.y);
      const fire = nearFire(w.x, w.y);
      if (fire && d > 60) {
        // Firelight drives wolves back: they circle the fire, never through it.
        const away = { x: (w.x - (state.campfire?.x ?? player.x)) / Math.max(1, d), y: (w.y - (state.campfire?.y ?? player.y)) / Math.max(1, d) };
        w.x += away.x * WOLF.speed * 0.6 * dt;
        w.y += away.y * WOLF.speed * 0.6 * dt;
      } else if (d > PLAYER.radius + WOLF.radius + 2) {
        w.x += ((player.x - w.x) / d) * WOLF.speed * dt;
        w.y += ((player.y - w.y) / d) * WOLF.speed * dt;
      } else if (!harmless && w.attackTimer <= 0) {
        w.attackTimer = WOLF.attackCooldown;
        player.health = Math.max(0, player.health - WOLF.damage);
        player.hurtTimer = 0.4;
        events |= EVENT_HIT;
        if (player.health <= 0) return events | EVENT_OVER;
      }
    }
    if (wasDay && night) state.gatherMessage = 'MALAM TIBA — serigala keluar! Dekati api unggun!';

    if (acts & 4) events |= gather(); // ACTION_INTERACT
    if (acts & 16) events |= attack(); // ACTION_ATTACK
    if (acts & 32) events |= eatBerry(); // ACTION_EAT
    if (craftChoice) events |= craft(craftChoice);
    return events;
  }

  reset();
  return { state, reset, step, gather, craft, eatBerry, attack, isNight, isDusk, nearFire, nearestResource, LAKE };
}
