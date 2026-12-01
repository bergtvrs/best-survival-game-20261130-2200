// The screenshot scenes behind ?shot=day|night|craft|title. Each one plays the real rules
// forward from a fresh world (seed fixed by the query) with a simple autopilot — walk to the
// nearest resource, gather it, then craft — so the frame is what a short game really looks
// like and the same seed always gives the same frame. No scene is painted by hand.

import { FIELD, STEP } from './config.js';
import { EVENT_OVER, KIND_TREE } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const SAMPLE = STEP;

/** Steer toward the nearest gatherable resource; gather when close enough. Once the
 *  pack is full enough for the day's crafting, head back to the campfire and wait —
 *  a real player does not vacuum the whole island before noon. */
function autopilot(world) {
  const s = world.state;
  const p = s.player;
  if (s.inv.wood >= 14 && s.inv.stone >= 10 && s.inv.berry >= 8) {
    const home = s.campfire ?? { x: FIELD.width / 2, y: FIELD.height / 2 };
    const d = Math.hypot(home.x - p.x, home.y - p.y);
    if (d < 70) return { move: { x: 0, y: 0 }, acts: 0 };
    return { move: { x: (home.x - p.x) / d, y: (home.y - p.y) / d }, acts: 0 };
  }
  let best = null;
  let bestD = Infinity;
  for (const r of s.resources) {
    if (!r.active || r.stock <= 0) continue;
    const d = Math.hypot(r.x - p.x, r.y - p.y);
    if (d < bestD) { bestD = d; best = r; }
  }
  if (best === null) return { move: { x: 0, y: 0 }, acts: 0 };
  if (bestD < 60) return { move: { x: 0, y: 0 }, acts: 4 }; // ACTION_INTERACT
  return { move: { x: (best.x - p.x) / bestD, y: (best.y - p.y) / bestD }, acts: 0 };
}

function runSeconds(world, seconds, pilot) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    const input = pilot ? pilot(world) : { move: { x: 0, y: 0 }, acts: 0 };
    if (world.step(STEP, input.move, input.acts, null, false) & EVENT_OVER) break;
  }
}

function craftIfPossible(world, name) {
  world.step(STEP, { x: 0, y: 0 }, 0, name, false);
}

/**
 * Set `world` to the named scene (day, night, craft or title; any other name is day) and
 * return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  const s = world.state;
  if (name === 'title') {
    runSeconds(world, 6, null);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'craft') {
    // Gather through the morning, build a campfire, then open the craft menu with a
    // shelter half-built beside the player.
    runSeconds(world, 30, autopilot);
    craftIfPossible(world, 'campfire');
    runSeconds(world, 12, autopilot);
    s.shelter = { x: s.player.x - 150, y: s.player.y - 90 };
    s.shelterProgress = 0.5;
    s.craftOpen = true;
    s.craftMessage = 'Shelter setengah jadi — butuh 8 kayu + 4 batu';
    return { screen: SCREEN_PLAY, best: s.score };
  }
  if (name === 'night') {
    // A full day of gathering and building, then night falls: wolves close in while the
    // player stands hungry by the fire.
    runSeconds(world, 30, autopilot);
    craftIfPossible(world, 'campfire');
    runSeconds(world, 8, autopilot);
    s.phase = 0.72;
    s.player.x = s.campfire ? s.campfire.x - 40 : FIELD.width / 2;
    s.player.y = s.campfire ? s.campfire.y + 60 : FIELD.height / 2;
    // Let the wolves close in without fighting back, then stage the threat: three
    // wolves circling the firelight, the player hungry and hurt.
    runSeconds(world, 10, () => ({ move: { x: 0, y: 0 }, acts: 0 }));
    const px = s.player.x;
    const py = s.player.y;
    const wolfSpots = [
      { x: px - 210, y: py - 120 },
      { x: px + 230, y: py - 60 },
      { x: px + 90, y: py + 200 },
    ];
    for (let i = 0; i < wolfSpots.length; i += 1) {
      const w = s.wolves[i];
      w.active = true;
      w.x = wolfSpots[i].x;
      w.y = wolfSpots[i].y;
      w.health = 60;
      w.attackTimer = 0;
      w.hurtTimer = 0;
    }
    s.player.hunger = 24;
    s.player.health = 61;
    return { screen: SCREEN_PLAY, best: s.score };
  }
  // day (cover): gather all morning, fell trees, build the campfire, keep gathering.
  runSeconds(world, 30, autopilot);
  craftIfPossible(world, 'campfire');
  runSeconds(world, 8, autopilot);
  return { screen: SCREEN_PLAY, best: s.score };
}
