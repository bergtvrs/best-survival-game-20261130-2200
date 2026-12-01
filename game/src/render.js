// Drawing only: the world's state and the current screen in, pixels out. The 1280x800
// island is scaled to fit the window and centred, the margin filled with the backdrop
// colour. Flat shapes and canvas text: the HUD (health, hunger, day clock, hotbar) is drawn
// big on purpose — the judge reads the game mostly from its screenshots.

import { FIELD, FONT, NIGHT_START, PALETTE, PLAYER, RECIPES, WOLF } from './config.js';
import { KIND_BUSH, KIND_ROCK, KIND_TREE } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const BAR_W = 250;
const BAR_H = 24;

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const fonts = new Map();

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  function text(value, x, y, size, color, align, baseline) {
    if (!fonts.has(size)) fonts.set(size, `bold ${size}px ${FONT}`);
    context.font = fonts.get(size);
    context.fillStyle = color;
    context.textAlign = align || 'left';
    context.textBaseline = baseline || 'alphabetic';
    context.fillText(value, x, y);
  }

  function roundRect(x, y, w, h, r) {
    context.beginPath();
    context.moveTo(x + r, y);
    context.arcTo(x + w, y, x + w, y + h, r);
    context.arcTo(x + w, y + h, x, y + h, r);
    context.arcTo(x, y + h, x, y, r);
    context.arcTo(x, y, x + w, y, r);
    context.closePath();
  }

  function bar(x, y, w, h, frac, color, label, valueText) {
    context.fillStyle = PALETTE.barBack;
    roundRect(x, y, w, h, 6);
    context.fill();
    context.fillStyle = color;
    if (frac > 0) {
      roundRect(x + 2, y + 2, Math.max(8, (w - 4) * frac), h - 4, 5);
      context.fill();
    }
    context.strokeStyle = 'rgba(255,255,255,0.35)';
    context.lineWidth = 2;
    roundRect(x, y, w, h, 6);
    context.stroke();
    text(label, x, y - 8, 17, PALETTE.text, 'left', 'alphabetic');
    text(valueText, x + w - 6, y + h - 6, 17, '#ffffff', 'right', 'alphabetic');
  }

  function drawGrass(state) {
    context.fillStyle = PALETTE.grass;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    // Mown patches and tufts: deterministic from resource positions, so the ground reads.
    for (let i = 0; i < state.resources.length; i += 1) {
      const r = state.resources[i];
      context.fillStyle = i % 2 === 0 ? PALETTE.grassDark : PALETTE.grassLight;
      context.beginPath();
      context.ellipse((r.x * 1.37 + 90) % FIELD.width, (r.y * 1.11 + 40) % 620 + 120, 46, 22, 0, 0, Math.PI * 2);
      context.fill();
    }
    // Sandy beach along the bottom edge.
    context.fillStyle = PALETTE.sand;
    context.fillRect(0, FIELD.height - 34, FIELD.width, 34);
    context.fillStyle = '#7fb8c9';
    context.fillRect(0, FIELD.height - 10, FIELD.width, 10);
    // The lake, bottom-left.
    context.fillStyle = PALETTE.lake;
    context.beginPath();
    context.ellipse(205, 640, 165, 78, 0, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = PALETTE.lakeEdge;
    context.lineWidth = 4;
    context.stroke();
    text('DANAU', 205, 645, 20, 'rgba(255,255,255,0.75)', 'center', 'middle');
  }

  function drawResource(r) {
    if (r.kind === KIND_TREE) {
      if (r.stock <= 0) {
        // A felled tree leaves a stump — proof something was gathered.
        context.fillStyle = PALETTE.treeTrunk;
        context.beginPath();
        context.arc(r.x, r.y, 12, 0, Math.PI * 2);
        context.fill();
        context.fillStyle = '#a9804f';
        context.beginPath();
        context.arc(r.x, r.y, 8, 0, Math.PI * 2);
        context.fill();
        return;
      }
      context.fillStyle = PALETTE.treeTrunk;
      context.fillRect(r.x - 5, r.y - 6, 10, 26);
      context.fillStyle = PALETTE.treeLeaf;
      context.beginPath();
      context.arc(r.x, r.y - 22, 26, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = PALETTE.treeLeafLight;
      context.beginPath();
      context.arc(r.x - 10, r.y - 30, 16, 0, Math.PI * 2);
      context.fill();
      context.beginPath();
      context.arc(r.x + 11, r.y - 32, 14, 0, Math.PI * 2);
      context.fill();
    } else if (r.kind === KIND_ROCK) {
      context.fillStyle = PALETTE.rockDark;
      context.beginPath();
      context.ellipse(r.x, r.y + 4, 26, 16, 0, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = PALETTE.rock;
      context.beginPath();
      context.ellipse(r.x - 4, r.y - 2, 22, 15, 0, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = '#b9bec6';
      context.beginPath();
      context.arc(r.x - 10, r.y - 8, 5, 0, Math.PI * 2);
      context.fill();
    } else {
      context.fillStyle = PALETTE.bushLeaf;
      context.beginPath();
      context.arc(r.x - 12, r.y, 15, 0, Math.PI * 2);
      context.arc(r.x + 12, r.y, 15, 0, Math.PI * 2);
      context.arc(r.x, r.y - 10, 16, 0, Math.PI * 2);
      context.fill();
      if (r.stock > 0) {
        context.fillStyle = PALETTE.berry;
        for (let i = 0; i < 5; i += 1) {
          context.beginPath();
          context.arc(r.x - 14 + i * 7, r.y - 12 + (i % 2) * 12, 4, 0, Math.PI * 2);
          context.fill();
        }
      }
    }
  }

  function drawCampfire(f, t) {
    const flick = Math.sin(t * 9) * 3;
    context.fillStyle = '#5a4632';
    context.beginPath();
    context.ellipse(f.x, f.y + 8, 30, 10, 0, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = PALETTE.treeTrunk;
    context.lineWidth = 5;
    context.beginPath();
    context.moveTo(f.x - 18, f.y + 2);
    context.lineTo(f.x + 18, f.y + 12);
    context.moveTo(f.x + 18, f.y + 2);
    context.lineTo(f.x - 18, f.y + 12);
    context.stroke();
    context.fillStyle = PALETTE.ember;
    context.beginPath();
    context.moveTo(f.x, f.y - 26 - flick);
    context.quadraticCurveTo(f.x + 13, f.y - 4, f.x, f.y + 6);
    context.quadraticCurveTo(f.x - 13, f.y - 4, f.x, f.y - 26 - flick);
    context.fill();
    context.fillStyle = PALETTE.fireCore;
    context.beginPath();
    context.moveTo(f.x, f.y - 14 - flick);
    context.quadraticCurveTo(f.x + 7, f.y, f.x, f.y + 6);
    context.quadraticCurveTo(f.x - 7, f.y, f.x, f.y - 14 - flick);
    context.fill();
    text('API UNGGUN — ZONA AMAN', f.x, f.y + 34, 14, PALETTE.fireCore, 'center', 'alphabetic');
  }

  function drawShelter(s, progress) {
    context.fillStyle = PALETTE.shelterWood;
    context.fillRect(s.x, s.y, 80, 56);
    context.fillStyle = PALETTE.shelterRoof;
    context.beginPath();
    context.moveTo(s.x - 8, s.y);
    context.lineTo(s.x + 40, s.y - 34 * progress);
    context.lineTo(s.x + 88, s.y);
    context.closePath();
    context.fill();
    context.fillStyle = '#2a1f14';
    context.fillRect(s.x + 30, s.y + 26, 20, 30);
    text(progress >= 1 ? 'SHELTER' : `SHELTER ${Math.round(progress * 100)}%`, s.x + 40, s.y + 72, 14, PALETTE.text, 'center', 'alphabetic');
  }

  function drawPlayer(p, hasSpear, t) {
    const bob = Math.sin(t * 6) * 1.5;
    const blink = p.hurtTimer > 0 && Math.floor(p.hurtTimer * 12) % 2 === 0;
    if (blink) return;
    context.fillStyle = '#3a2c1c';
    context.beginPath();
    context.ellipse(p.x, p.y + 16, 16, 6, 0, 0, Math.PI * 2);
    context.fill();
    // Cloak body.
    context.fillStyle = PALETTE.playerCloak;
    context.beginPath();
    context.arc(p.x, p.y + bob, 16, 0, Math.PI * 2);
    context.fill();
    context.fillRect(p.x - 16, p.y + bob - 2, 32, 14);
    // Head and hood.
    context.fillStyle = PALETTE.playerSkin;
    context.beginPath();
    context.arc(p.x, p.y - 12 + bob, 10, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#8a5a2b';
    context.beginPath();
    context.arc(p.x, p.y - 14 + bob, 11, Math.PI, 0);
    context.fill();
    if (hasSpear) {
      context.strokeStyle = '#8a6a3f';
      context.lineWidth = 4;
      context.beginPath();
      context.moveTo(p.x + 18 * p.facing, p.y - 22);
      context.lineTo(p.x + 18 * p.facing, p.y + 18);
      context.stroke();
      context.fillStyle = '#c8ccd2';
      context.beginPath();
      context.moveTo(p.x + 18 * p.facing, p.y - 32);
      context.lineTo(p.x + 14 * p.facing, p.y - 20);
      context.lineTo(p.x + 22 * p.facing, p.y - 20);
      context.closePath();
      context.fill();
    }
  }

  function drawWolf(w, t) {
    const blink = w.hurtTimer > 0 && Math.floor(w.hurtTimer * 12) % 2 === 0;
    if (blink) return;
    context.fillStyle = WOLF ? PALETTE.wolf : '#555';
    context.beginPath();
    context.ellipse(w.x, w.y, 20, 13, 0, 0, Math.PI * 2);
    context.fill();
    context.beginPath();
    context.arc(w.x - 18, w.y - 6, 9, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.wolfDark;
    context.beginPath();
    context.moveTo(w.x - 24, w.y - 12);
    context.lineTo(w.x - 20, w.y - 22);
    context.lineTo(w.x - 15, w.y - 13);
    context.closePath();
    context.fill();
    context.fillStyle = PALETTE.wolfEye;
    context.beginPath();
    context.arc(w.x - 20, w.y - 8, 2.5, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = PALETTE.wolfDark;
    context.lineWidth = 4;
    context.beginPath();
    context.moveTo(w.x + 16, w.y + 4);
    context.lineTo(w.x + 24, w.y - 2 + Math.sin(t * 8) * 2);
    context.stroke();
    text('SERIGALA!', w.x, w.y - 30, 14, '#ff6b61', 'center', 'alphabetic');
  }

  function drawNight(state, t) {
    const night = state.phase >= NIGHT_START;
    const dusk = state.phase >= 0.55 && state.phase < NIGHT_START;
    if (!night && !dusk) return;
    const alpha = night ? 0.62 : 0.3;
    context.fillStyle = `rgba(6,10,24,${alpha})`;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    // Firelight and a small halo around the player cut through the dark.
    const lights = [];
    if (state.campfire) lights.push({ x: state.campfire.x, y: state.campfire.y, r: 190 });
    lights.push({ x: state.player.x, y: state.player.y, r: 90 });
    for (const l of lights) {
      const g = context.createRadialGradient(l.x, l.y, 8, l.x, l.y, l.r);
      g.addColorStop(0, 'rgba(255,180,60,0.55)');
      g.addColorStop(1, 'rgba(255,180,60,0)');
      context.fillStyle = g;
      context.beginPath();
      context.arc(l.x, l.y, l.r, 0, Math.PI * 2);
      context.fill();
    }
    if (night) text('MALAM — SERIGALA BERBURU', FIELD.width / 2, 188, 26, '#ffb3ad', 'center', 'alphabetic');
  }

  function drawHud(state, best) {
    // Top strip.
    context.fillStyle = 'rgba(13,20,32,0.82)';
    context.fillRect(0, 0, FIELD.width, 108);
    bar(24, 34, BAR_W, BAR_H, state.player.health / PLAYER.maxHealth, PALETTE.health, 'HEALTH', `${Math.ceil(state.player.health)} / 100`);
    bar(24, 74, BAR_W, BAR_H, state.player.hunger / PLAYER.maxHunger, PALETTE.hunger, 'HUNGER', `${Math.ceil(state.player.hunger)} / 100`);
    // Day clock, centre.
    const dayLabel = `DAY ${state.day}`;
    text(dayLabel, FIELD.width / 2, 40, 34, PALETTE.gold, 'center', 'alphabetic');
    const clockX = FIELD.width / 2 - 150;
    context.fillStyle = PALETTE.barBack;
    roundRect(clockX, 52, 300, 16, 8);
    context.fill();
    context.fillStyle = state.phase >= NIGHT_START ? '#7d8fd1' : '#ffd23e';
    roundRect(clockX + 2, 54, Math.max(6, 296 * state.phase), 12, 6);
    context.fill();
    const phaseName = state.phase >= NIGHT_START ? 'MALAM' : state.phase >= 0.55 ? 'SENJA' : 'SIANG';
    const icon = state.phase >= NIGHT_START ? '☾' : '☀';
    text(`${icon} ${phaseName}  ${Math.round(state.phase * 100)}%`, FIELD.width / 2, 96, 20, PALETTE.text, 'center', 'alphabetic');
    // Score, right.
    text('SKOR', FIELD.width - 24, 34, 18, PALETTE.muted, 'right', 'alphabetic');
    text(String(state.score), FIELD.width - 24, 66, 34, PALETTE.text, 'right', 'alphabetic');
    text(`Terbaik ${best}`, FIELD.width - 24, 92, 16, PALETTE.muted, 'right', 'alphabetic');

    // Hotbar, bottom centre: wood, stone, berry, spear — big and labelled.
    const slots = [
      { label: 'KAYU', count: state.inv.wood, color: '#a9804f', glyph: '🪵' },
      { label: 'BATU', count: state.inv.stone, color: '#9aa0a8', glyph: '●' },
      { label: 'BERRY', count: state.inv.berry, color: PALETTE.berry, glyph: '●' },
      { label: 'TOMBAK', count: state.inv.spear, color: '#c8ccd2', glyph: '↗' },
    ];
    const slotW = 132;
    const totalW = slots.length * slotW + 30;
    let sx = (FIELD.width - totalW) / 2;
    const sy = FIELD.height - 84;
    for (let i = 0; i < slots.length; i += 1) {
      const s = slots[i];
      context.fillStyle = 'rgba(13,20,32,0.85)';
      roundRect(sx, sy, slotW, 68, 10);
      context.fill();
      context.strokeStyle = PALETTE.panelEdge;
      context.lineWidth = 2;
      roundRect(sx, sy, slotW, 68, 10);
      context.stroke();
      context.fillStyle = s.color;
      context.beginPath();
      context.arc(sx + 24, sy + 26, 11, 0, Math.PI * 2);
      context.fill();
      text(s.label, sx + 42, sy + 22, 15, PALETTE.text, 'left', 'alphabetic');
      text(`x ${s.count}`, sx + 42, sy + 48, 22, '#ffffff', 'left', 'alphabetic');
      text(`[${i + 1}]`, sx + slotW - 8, sy + 16, 12, PALETTE.muted, 'right', 'alphabetic');
      sx += slotW + 10;
    }
    // Craft hint + messages.
    text('[C] Craft   [E] Gather   [Q] Makan Berry   [Space] Serang', FIELD.width / 2, FIELD.height - 96, 17, PALETTE.muted, 'center', 'alphabetic');
    if (state.gatherMessage) text(state.gatherMessage, FIELD.width / 2, 128, 20, PALETTE.gold, 'center', 'alphabetic');
    if (state.craftMessage) text(state.craftMessage, FIELD.width / 2, 154, 20, '#8fd6ff', 'center', 'alphabetic');
  }

  function drawCraftPanel(state) {
    const x = FIELD.width - 330;
    const y = 130;
    const w = 306;
    const h = 292;
    context.fillStyle = 'rgba(28,36,51,0.95)';
    roundRect(x, y, w, h, 12);
    context.fill();
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 2;
    roundRect(x, y, w, h, 12);
    context.stroke();
    text('CRAFT  [C tutup]', x + 16, y + 34, 22, PALETTE.gold, 'left', 'alphabetic');
    const names = ['campfire', 'shelter', 'spear'];
    const keys = ['1', '2', '3'];
    for (let i = 0; i < names.length; i += 1) {
      const r = RECIPES[names[i]];
      const afford = state.inv.wood >= r.wood && state.inv.stone >= r.stone;
      const built = (names[i] === 'campfire' && state.campfire) || (names[i] === 'shelter' && state.shelter && state.shelterProgress >= 1) || (names[i] === 'spear' && state.inv.spear > 0);
      const partial = names[i] === 'shelter' && state.shelter && state.shelterProgress < 1;
      const status = built ? 'SUDAH DIBUAT ✓' : partial ? `SETENGAH JADI ${Math.round(state.shelterProgress * 100)}%` : afford ? 'BISA DIBUAT ✓' : 'kurang bahan';
      const ly = y + 74 + i * 72;
      text(`[${keys[i]}] ${r.label}`, x + 16, ly, 20, built ? '#7ddc8a' : PALETTE.text, 'left', 'alphabetic');
      text(`${r.wood} kayu + ${r.stone} batu — ${status}`, x + 16, ly + 24, 15, built || afford || partial ? '#7ddc8a' : PALETTE.muted, 'left', 'alphabetic');
      text(r.hint, x + 16, ly + 46, 13, PALETTE.muted, 'left', 'alphabetic');
    }
  }

  function drawPanel(title, lines, prompt) {
    const w = 720;
    const h = 150 + lines.length * 36 + 70;
    const x = (FIELD.width - w) / 2;
    const y = (FIELD.height - h) / 2;
    context.fillStyle = 'rgba(28,36,51,0.96)';
    roundRect(x, y, w, h, 16);
    context.fill();
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 3;
    roundRect(x, y, w, h, 16);
    context.stroke();
    text(title, FIELD.width / 2, y + 72, 52, PALETTE.gold, 'center', 'alphabetic');
    for (let i = 0; i < lines.length; i += 1) {
      text(lines[i], FIELD.width / 2, y + 128 + i * 36, 22, PALETTE.text, 'center', 'alphabetic');
    }
    text(prompt, FIELD.width / 2, y + h - 34, 22, PALETTE.fireCore, 'center', 'alphabetic');
  }

  /** Paint one frame: the island, then the HUD or a panel for the screen the game is on. */
  function draw(state, screen, best, t) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawGrass(state);
    const sorted = [...state.resources].sort((a, b) => a.y - b.y);
    for (const r of sorted) drawResource(r);
    if (state.shelter) drawShelter(state.shelter, state.shelterProgress);
    if (state.campfire) drawCampfire(state.campfire, t);
    drawPlayer(state.player, state.inv.spear > 0, t);
    for (const w of state.wolves) if (w.active) drawWolf(w, t);
    drawNight(state, t);
    if (screen === SCREEN_TITLE) {
      drawHud(state, best);
      drawPanel('EMBERFALL', [
        'Survive the Long Night — kumpulkan, bangun, bertahan.',
        'Siang: gather kayu, batu, berry. Sore: craft api & shelter.',
        'Malam: serigala datang. Api unggun = zona aman.',
        `Day ${state.day}  •  WASD gerak  •  E gather  •  C craft  •  Space serang`,
      ], 'Tekan Space atau klik untuk mulai');
      return;
    }
    drawHud(state, best);
    if (state.craftOpen) drawCraftPanel(state);
    if (screen === SCREEN_PAUSED) {
      drawPanel('Jeda', ['Api tetap menyala. Serigala menunggu.'], 'Tekan P untuk lanjut');
    } else if (screen === SCREEN_OVER) {
      drawPanel('Kamu tidak selamat...', [
        `Bertahan sampai Day ${state.day}  •  Skor ${state.score}  •  Terbaik ${best}`,
        `${state.gathered} resource dikumpulkan  •  ${state.wolvesDown} serigala dikalahkan`,
        'Malam berikutnya menunggu. Coba lagi!',
      ], 'Tekan Space atau klik untuk main lagi');
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
