// EMBERFALL boot and the one loop: input is read every frame, the world advances in fixed
// 1/60 s steps (several in a slow frame, none in a fast one), and the renderer paints what
// is there. One-shot actions (gather, attack, craft) are fed to exactly one step per frame,
// so a single press never gathers twice. The game moves between four screens: title, play,
// paused and game over.
//
// ?seed=N fixes the island. ?shot=day|night|craft|title (with &seed=N) stages that scene
// instead of running the loop, paints it twice and sets window.__shotReady for a screenshot.

import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_CRAFT, EVENT_DAY, EVENT_GATHER, EVENT_HIT, EVENT_OVER, EVENT_WOLF_DOWN } from './world.js';
import { ACTION_ATTACK, ACTION_CONFIRM, ACTION_CRAFT, ACTION_EAT, ACTION_INTERACT, ACTION_PAUSE, createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best, world.state.elapsed);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  let craftKey = null;

  // Number keys 1/2/3 pick a recipe while the craft menu is open.
  window.addEventListener('keydown', (event) => {
    if (event.code === 'Digit1') craftKey = 'campfire';
    else if (event.code === 'Digit2') craftKey = 'shelter';
    else if (event.code === 'Digit3') craftKey = 'spear';
  });

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Playing. Gather wood, stone and berries before night falls.');
  }

  function endGame() {
    screen = SCREEN_OVER;
    if (world.state.score > best) {
      best = world.state.score;
      saveBest(best);
    }
    announce(`Game over. Survived to day ${world.state.day}, score ${world.state.score}. Best ${best}.`);
  }

  function handleActions(actions) {
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) startGame();
    else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    }
  }

  function step(actions, craftChoice) {
    if (screen === SCREEN_TITLE) {
      world.step(STEP, { x: 0, y: 0 }, 0, null, true);
      return;
    }
    const events = world.step(STEP, input.direction(), actions, craftChoice, false);
    if (events & EVENT_OVER) endGame();
    else if (events & EVENT_HIT) announce(`A wolf bit you! Health ${Math.ceil(world.state.player.health)}.`);
    else if (events & EVENT_GATHER) announce(world.state.gatherMessage);
    else if (events & EVENT_CRAFT) announce(world.state.craftMessage);
    else if (events & EVENT_DAY) announce(`Day ${world.state.day}! You survived the night.`);
    else if (events & EVENT_WOLF_DOWN) announce('Wolf driven off!');
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    const actions = input.takeActions();
    const click = input.takeClick();
    handleActions(actions);
    if (screen === SCREEN_PLAY) {
      if (actions & ACTION_CRAFT) world.state.craftOpen = !world.state.craftOpen;
      const craftChoice = world.state.craftOpen ? craftKey : null;
      craftKey = null;
      // A click on a nearby resource gathers it (the world still checks the range).
      if (click) {
        const rect = canvas.getBoundingClientRect();
        const wx = (click.x / rect.width) * 1280;
        const wy = (click.y / rect.height) * 800;
        const near = world.nearestResource(110);
        if (near && Math.hypot(near.x - wx, near.y - wy) < 70) world.gather();
      }
      let first = true;
      while (accumulator >= STEP && screen === SCREEN_PLAY) {
        step(first ? actions : 0, first ? craftChoice : null);
        accumulator -= STEP;
        first = false;
      }
    } else if (screen === SCREEN_TITLE) {
      while (accumulator >= STEP) {
        step(0, null);
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, screen, best, world.state.elapsed);
  }

  // Leaving the tab pauses a running game rather than letting wolves hunt unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Emberfall. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
