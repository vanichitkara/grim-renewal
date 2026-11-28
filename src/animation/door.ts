/**
 * Door and tombstone drawing for one slot in the hallway.
 * Also draws the torch flame above each door position.
 */

import { getSprite, drawFrame, stripRect } from './sprites.ts';
import { ease } from './ease.ts';
import { mixHex } from './rot.ts';
import { crackJitter } from './revenant-fx.ts';

const FLOOR = 184;

/** Per-door mutable state tracked by hallway.ts */
export interface DoorState {
  open: number;    // 0 = closed, 1 = fully open
  shake: number;   // 0–1 knock shake magnitude
}

/** Per-zombie mutable state tracked by hallway.ts */
export interface ZombieState {
  out: number;      // 0 = behind door, 1 = fully emerged
  scale: number;    // size relative to max
  grow: number;     // boss-swell multiplier (1 = normal)
  dissolve: number; // 0 = solid, 1 = fully dissolved
  hit: number;      // 0–1 flash intensity
  alive: boolean;
}

export interface DoorSlotState {
  door: DoorState;
  z: ZombieState;
  tomb: number;     // 0 = no tombstone, 1 = fully risen
  status: string;
  /** Rot level 0..3 (rot.ts). Set by hallway.ts; missing = 0. */
  rot?: number;
  /** Revenant: tombstone crack progress 0..1 (revenant-fx.ts). Missing = 0. */
  crack?: number;
  /** Revenant: red eyes and a spirit glow until the user marks the dispute sent. */
  revenant?: boolean;
}

/** Torch flicker drawn above a door position. */
export function drawTorch(
  ctx: CanvasRenderingContext2D,
  x: number,
  t: number,
  floor = FLOOR,
): void {
  const f =
    Math.sin(t * 13 + x) * 0.5 + Math.sin(t * 7.3 + x * 2) * 0.5;

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(x, floor - 54, 2, x, floor - 54, 38);
  g.addColorStop(0, `rgba(255,160,70,${0.22 + 0.05 * f})`);
  g.addColorStop(1, 'rgba(255,160,70,0)');
  ctx.fillStyle = g;
  ctx.fillRect(x - 40, floor - 94, 80, 80);
  ctx.restore();

  // Bracket
  ctx.fillStyle = '#5a4630';
  ctx.fillRect(x - 2, floor - 48, 5, 2);
  ctx.fillStyle = '#4a3826';
  ctx.fillRect(x - 1, floor - 50, 3, 6);

  // Flame
  const fy = Math.round(f);
  ctx.fillStyle = '#ff9a3c';
  ctx.fillRect(x - 1, floor - 56 - fy, 3, 6 + fy);
  ctx.fillStyle = '#ffe08a';
  ctx.fillRect(x, floor - 58 - fy, 1, 4);
}

/** Seconds the boards take to fall once the Reaper opens the door. */
const BOARD_FALL_S = 0.45;
/** When each door's boards started to fall (draw time). Once set they never come back. */
const boardFall = new WeakMap<DoorSlotState, number>();

/** One cobweb: threads fan out from a corner (dx, dy = +1 or -1, into the door), joined by arcs. */
function drawWeb(ctx: CanvasRenderingContext2D, x: number, y: number, dx: number, dy: number, size: number): void {
  ctx.fillStyle = '#ece6d6';
  ctx.globalAlpha = 0.55;
  const dot = (i: number, j: number) =>
    ctx.fillRect(x + dx * i - (dx < 0 ? 1 : 0), y + dy * j - (dy < 0 ? 1 : 0), 1, 1);
  for (let i = 0; i < size; i++) { dot(i, 0); dot(0, i); dot(i, Math.round(i * 0.9)); }
  // Arcs between the threads.
  for (let r = 3; r < size; r += 3) {
    for (let a = 0; a <= r; a++) dot(a, Math.max(0, r - a));
  }
  ctx.globalAlpha = 1;
}

/** Rot decor: dust (1+), cobweb (2+), boards and a deeper web (3). Gone once the slot has a tombstone. */
function drawRot(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  floor: number,
  slot: DoorSlotState,
  t: number,
): void {
  const rot = slot.rot ?? 0;
  if (rot < 1 || slot.tomb > 0) return;
  // Dust: specks on the lintel and a drift along the floor.
  ctx.fillStyle = '#a59cbc';
  ctx.globalAlpha = 0.5;
  for (let i = 0; i < 10 + rot * 2; i++) ctx.fillRect(x0 - 3 + ((i * 7 + rot) % 38), y0 - 4 + (i % 2), 1, 1);
  ctx.globalAlpha = 0.35;
  for (let i = 0; i < 12 + rot * 3; i++) ctx.fillRect(x0 - 3 + ((i * 5) % 38), floor - 1 - (i % 3 === 0 ? 1 : 0), 2, 1);
  ctx.globalAlpha = 1;
  if (rot >= 2) drawWeb(ctx, x0, y0, 1, 1, rot >= 3 ? 14 : 9);
  if (rot < 3) return;
  drawWeb(ctx, x0 + 34, y0, -1, 1, 9);
  drawWeb(ctx, x0, floor - 1, 1, -1, 6);
  // Boards only while the door is shut: the first open frame starts them falling.
  if (slot.door.open > 0.02 && !boardFall.has(slot)) boardFall.set(slot, t);
  const t0 = boardFall.get(slot);
  const p = t0 === undefined ? 0 : Math.min(1, Math.max(0, (t - t0) / BOARD_FALL_S));
  if (p >= 1) return;
  const drop = Math.round(ease['in']!(p) * 40);
  ctx.globalAlpha = 1 - p;
  const wood = mixHex('#f2b84b', '#120e1c', 0.72);
  const lit = mixHex('#f2b84b', '#120e1c', 0.58);
  for (const [yA, yB] of [[10, 40], [46, 16]] as const) {
    for (let i = -2; i < 36; i++) {
      const y = y0 + Math.round(yA + ((yB - yA) * (i + 2)) / 38) + drop;
      ctx.fillStyle = wood;
      ctx.fillRect(x0 + i, y, 1, 5);
      ctx.fillStyle = lit;
      ctx.fillRect(x0 + i, y, 1, 1);
    }
    ctx.fillStyle = '#a59cbc';
    ctx.fillRect(x0 + 1, y0 + yA + 2 + drop, 1, 1);
    ctx.fillRect(x0 + 31, y0 + yB + 2 + drop, 1, 1);
  }
  ctx.globalAlpha = 1;
}

/**
 * Draw the door, zombie-reveal peek, and tombstone for one slot.
 * Zombie drawing is deferred to zombie.ts; pass a drawZombie callback
 * so this module stays independent.
 */
export function drawDoor(
  ctx: CanvasRenderingContext2D,
  cx: number,
  slot: DoorSlotState,
  t: number,
  drawZombieCallback: (cx: number, slot: DoorSlotState, t: number) => void,
  /** Y of the floor this door stands on (the ground line, or the upper landing). */
  floor = FLOOR,
): void {
  const { door, z, tomb } = slot;
  const sh = door.shake > 0.02
    ? Math.round(Math.sin(t * 90) * 2 * door.shake)
    : 0;
  const x0 = cx - 17 + sh;
  const y0 = floor - 58;

  const frameS = getSprite('door_frame');
  const panelS = getSprite('door_panel');
  const tombS = getSprite('tombstone');

  if (frameS) {
    // Frame + doorway void in one sprite
    drawFrame(ctx, frameS, 0, x0 - 3, y0 - 4);
  } else {
    // Door frame
    ctx.fillStyle = '#3b2a20';
    ctx.fillRect(x0 - 3, y0 - 4, 40, 62);
    ctx.fillStyle = '#4d382a';
    ctx.fillRect(x0 - 3, y0 - 4, 40, 2);

    // Doorway void
    ctx.fillStyle = '#07050c';
    ctx.fillRect(x0, y0, 34, 58);
  }

  // Zombie peek (behind door, only while partially open)
  if (door.open > 0.25 && z.out <= 0.5) {
    drawZombieCallback(cx, slot, t);
  }

  // Door panel (slides right as it opens)
  const w = Math.max(3, Math.round(34 * (1 - 0.9 * door.open)));
  const px = x0 + 34 - w;
  if (panelS) {
    // Squeezed horizontally as it slides open
    const r = stripRect(panelS.def, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(panelS.bitmap, r.sx, r.sy, r.sw, r.sh, px, y0, w, 58);
  } else {
  ctx.fillStyle = '#6e4a2f';
  ctx.fillRect(px, y0, w, 58);

  if (w > 10) {
    ctx.fillStyle = '#5e3f28';
    ctx.fillRect(px + 3, y0 + 4, w - 6, 20);
    ctx.fillRect(px + 3, y0 + 30, w - 6, 24);
    ctx.fillStyle = '#6e4a2f';
    ctx.fillRect(px + 4, y0 + 5, w - 8, 18);
    ctx.fillRect(px + 4, y0 + 31, w - 8, 22);
    // Doorknob
    ctx.fillStyle = '#d9b25a';
    ctx.fillRect(px + 4, y0 + 28, 2, 3);
  } else {
    // Door edge sliver
    ctx.fillStyle = '#4e3420';
    ctx.fillRect(px, y0, 1, 58);
  }
  }

  drawRot(ctx, x0, y0, floor, slot, t);

  // Tombstone (rises after kill)
  if (tomb > 0) {
    const h = Math.round(16 * tomb);
    const crack = slot.crack ?? 0;
    const tx = cx - 7 + (crack > 0 ? crackJitter(crack, false) : 0);
    const ty = floor - h;
    if (tombS) {
      // Rises out of the floor: top h rows, bottom clipped at the floor line
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(tombS.bitmap, 0, 0, 14, h, tx, ty, 14, h);
    } else {
    ctx.fillStyle = '#6f6a80';
    ctx.fillRect(tx, ty + 2, 14, h - 2);
    ctx.fillRect(tx + 2, ty, 10, 2);
    ctx.fillStyle = '#8a85a0';
    ctx.fillRect(tx + 1, ty + 2, 1, h - 2);
    if (tomb > 0.8) {
      // Cross
      ctx.fillStyle = '#3f3b4f';
      ctx.fillRect(tx + 6, ty + 4, 2, 8);
      ctx.fillRect(tx + 4, ty + 6, 6, 2);
    }
    }
    if (crack > 0 && h > 6) {
      // Red crack down the stone, longer as it breaks.
      ctx.fillStyle = '#e0574f';
      const n = Math.round(h * 0.7 * crack);
      for (let k = 0; k < n; k++) ctx.fillRect(tx + 7 + (k % 4 < 2 ? 0 : 1), ty + 2 + k, 1, 1);
    }
  }
}
