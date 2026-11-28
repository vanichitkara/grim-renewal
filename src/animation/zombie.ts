/**
 * Zombie draw function for one subscription slot.
 */

import type { DoorSlotState } from './door.ts';
import { getSprite, stripRect, frameIndex } from './sprites.ts';
import type { Sprite } from './sprites.ts';
import { mixHex } from './rot.ts';

const FLOOR = 184;

/** Sprite frame anchor: feet, body centre of the 24x40 frame. */
const ANCHOR_X = 17;
const ANCHOR_Y = 40;

type RGB = [number, number, number];

// Marker colours in zombie_idle.png (see scripts/make-sprites.ts).
const M_SKIN = '8fc25a', M_DARK = '5f8a35', M_SHIRT = 'a59cbc', M_EYE = 'f5e663';
const M_HEAD_SPOT = '5d7a35', M_BODY_SPOT = '4b5530';

const tintCache = new Map<string, HTMLCanvasElement>();

/**
 * Recolour the zombie strip: shirt colour, rot (skin goes sickly, spots appear),
 * eye colour, or all-white for the hit flash. Cached by quantised rot level.
 */
function tintedZombie(
  s: Sprite,
  shirt: string,
  rot: number,
  eye: string,
  flash: boolean,
): HTMLCanvasElement | null {
  const key = `${flash ? `flash|${rot}` : `${shirt}|${rot}|${eye}`}`;
  const hit = tintCache.get(key);
  if (hit) return hit;

  const cv = document.createElement('canvas');
  cv.width = s.bitmap.width;
  cv.height = s.bitmap.height;
  const c = cv.getContext('2d');
  if (!c) return null;
  c.drawImage(s.bitmap, 0, 0);
  const img = c.getImageData(0, 0, cv.width, cv.height);
  const d = img.data;

  const sk = skinFor(rot);
  const skin = hex(sk.skin);
  const dark = hex(sk.dark);
  const shirtRGB = hex(shirt);
  const eyeRGB = hex(eye);
  const spots = [0, 1, 3, 4][rot] ?? 0;
  const to = (n: string): RGB => hex(`#${n}`);
  const SK = to(M_SKIN), DK = to(M_DARK), SH = to(M_SHIRT), EY = to(M_EYE);
  const HS = to(M_HEAD_SPOT), BS = to(M_BODY_SPOT);
  const eq = (a: RGB, r: number, g: number, b: number) => a[0] === r && a[1] === g && a[2] === b;

  for (let p = 0; p < d.length; p += 4) {
    if (d[p + 3] === 0) continue;
    const r = d[p]!, g = d[p + 1]!, b = d[p + 2]!;
    const px = (p / 4) % cv.width, py = Math.floor(p / 4 / cv.width);
    const spotOn = (px * 7 + py * 3) % 5 < spots;
    let out: RGB | null = null;
    if (flash) out = [255, 255, 255];
    else if (eq(SK, r, g, b)) out = skin;
    else if (eq(DK, r, g, b)) out = dark;
    else if (eq(SH, r, g, b)) out = shirtRGB;
    else if (eq(EY, r, g, b)) out = eyeRGB;
    else if (eq(HS, r, g, b)) out = spotOn ? dark : skin;
    else if (eq(BS, r, g, b)) out = spotOn ? dark : shirtRGB;
    if (out) { d[p] = out[0]; d[p + 1] = out[1]; d[p + 2] = out[2]; }
  }
  c.putImageData(img, 0, 0);
  if (!flash && rot >= 2) rotOverlay(c, s.bitmap.width / 24, rot, shirt, sk.dark);
  tintCache.set(key, cv);
  return cv;
}


/** Skin and shadow per rot level. Derived by mixing palette colours. */
function skinFor(rot: number): { skin: string; dark: string } {
  const skin = [mixHex('#8fc25a', '#ece6d6', 0.55), '#8fc25a', mixHex('#8fc25a', '#120e1c', 0.25), mixHex('#8fc25a', '#a59cbc', 0.4)][rot] ?? '#8fc25a';
  return { skin, dark: mixHex(skin, '#120e1c', 0.4) };
}

/**
 * Baked pixel overlays (frame is 24x40). Level 2: torn hem and patches. Level 3: ribs,
 * bare cheek bone, and the lower arm gone. Drawn per frame, so both idle frames match.
 */
function rotOverlay(c: CanvasRenderingContext2D, frames: number, rot: number, shirt: string, dark: string): void {
  const bone = '#ece6d6', night = '#120e1c';
  const patch = mixHex(shirt, '#ece6d6', 0.4);
  const patch2 = mixHex(shirt, '#2a2240', 0.5);
  for (let f = 0; f < frames; f++) {
    const o = f * 24;
    const px = (x: number, y: number, w: number, h: number, col: string) => { c.fillStyle = col; c.fillRect(o + x, y, w, h); };
    const cut = (x: number, y: number, w: number, h: number) => c.clearRect(o + x, y, w, h);
    // Level 3 first: the missing arm, then torn hem on top of it.
    if (rot >= 3) {
      cut(0, 20, 10, 6);
      px(10, 20, 2, 5, shirt);       // empty sleeve
      px(8, 21, 2, 2, bone);         // bone stump
      px(7, 22, 1, 1, bone);
    }
    // Torn hem: notches show the dark behind, skin through the holes.
    cut(10, 27, 2, 1); cut(14, 27, 1, 1); cut(17, 27, 2, 1); cut(22, 27, 2, 1);
    px(12, 27, 2, 1, dark);
    // Patches (stitched) and a skin tear.
    px(12, 17, 4, 3, patch);
    px(12, 17, 4, 1, patch2);
    px(19, 21, 3, 3, patch2);
    px(19, 21, 3, 1, patch);
    px(16, 24, 1, 1, dark);
    if (rot >= 3) {
      // Ribs showing through the shirt.
      px(13, 15, 8, 8, night);
      for (const y of [16, 18, 20, 22]) px(14, y, 6, 1, bone);
      px(16, 15, 1, 8, bone);
      // Bare cheekbone and jaw.
      px(20, 5, 3, 4, bone);
      px(21, 6, 1, 1, night);
      px(14, 11, 6, 1, night);
    }
  }
}

const reduced = (): boolean => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Level 3: 3 flies circling the head. 1px dots; none when reduced motion. */
function drawFlies(ctx: CanvasRenderingContext2D, t: number, cx: number): void {
  if (reduced()) return;
  for (let k = 0; k < 3; k++) {
    const a = t * (3.1 + k * 0.9) + k * 2.1 + cx;
    const x = Math.round(Math.cos(a) * (9 + k * 2));
    const y = Math.round(-33 + Math.sin(a * 1.3) * (5 + k));
    ctx.fillStyle = '#ece6d6';
    ctx.fillRect(x, y - 1, 1, 1);
    ctx.fillStyle = '#120e1c';
    ctx.fillRect(x, y, 1, 1);
  }
}

/** Revenant: a soft --spirit halo behind the body. Pulses slowly; a still glow under reduced motion. */
function drawSpiritGlow(ctx: CanvasRenderingContext2D, t: number): void {
  const a = 0.38 + (reduced() ? 0 : 0.12 * Math.sin(t * 4));
  const g = ctx.createRadialGradient(0, -20, 3, 0, -20, 26);
  g.addColorStop(0, `rgba(201,155,255,${a})`);
  g.addColorStop(1, 'rgba(201,155,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(-28, -48, 56, 56);
}

function hex(c: string): [number, number, number] {
  const n = parseInt(c.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export interface ZombieConfig {
  forgotten: number;   // 0–1; more forgotten = more decayed
  shirt: string;       // hex colour for shirt
  phoneOnly?: boolean;
}

/** Where and how big to draw. Defaults are the door pose (feet on the floor, steps left as it comes out). */
export interface ZombiePose {
  /** Y of the feet. */
  y?: number;
  /** Pixels it slides left when fully out (0 for a window). */
  slide?: number;
  /** Replaces z.scale (window zombies are drawn smaller). */
  scale?: number;
}

/** Draw the zombie for one slot. No-op when z.alive is false. */
export function drawZombieFor(
  ctx: CanvasRenderingContext2D,
  cx: number,
  slot: DoorSlotState,
  config: ZombieConfig,
  t: number,
  pose: ZombiePose = {},
): void {
  const { z } = slot;
  if (!z.alive) return;

  const { forgotten, shirt } = config;
  const rot = slot.rot ?? 0;
  const sc = (pose.scale ?? z.scale) * z.grow;
  const { skin, dark } = skinFor(rot);

  ctx.save();
  ctx.globalAlpha = 1 - z.dissolve;
  ctx.translate(cx + 2 - z.out * (pose.slide ?? 9), pose.y ?? FLOOR);
  ctx.scale(sc, sc * (1 - 0.35 * z.dissolve));
  ctx.rotate(Math.sin(t * 2.2 + cx) * 0.035 * (1 + forgotten));
  if (slot.revenant) drawSpiritGlow(ctx, t);

  const flashColor = z.hit > 0.4 ? '#ffffff' : null;

  const sheet = getSprite('zombie_idle');
  if (sheet) {
    const eye = slot.revenant ? '#e0574f' : config.phoneOnly && slot.status === 'boss' ? '#e0574f' : '#f2b84b';
    const img = tintedZombie(sheet, shirt, rot, eye, flashColor !== null);
    if (img) {
      ctx.imageSmoothingEnabled = false;
      const r = stripRect(sheet.def, frameIndex(t + cx / 50, 2.5, sheet.def.frames, true));
      ctx.drawImage(img, r.sx, r.sy, r.sw, r.sh, -ANCHOR_X, -ANCHOR_Y, r.sw, r.sh);
      if (rot >= 3 && z.dissolve < 0.5) drawFlies(ctx, t, cx);
      ctx.restore();
      return;
    }
  }

  const fill = (x: number, y: number, w: number, h: number, c: string) => {
    ctx.fillStyle = flashColor ?? c;
    ctx.fillRect(x, y, w, h);
  };

  const step = Math.sin(t * 3 + cx);

  // Legs
  fill(-6, -12, 4, 12, '#3d3550');
  fill(2, -12, 4, 12, '#3d3550');
  fill(-7, -1, 5, 1, '#241f30');
  fill(1, -1, 5, 1, '#241f30');

  // Torso
  fill(-7, -26, 14, 14, shirt);

  // Shirt peek / detail
  fill(-7, -14, 3, 2, skin);
  fill(3, -16, 2, 3, skin);
  fill(-2, -20, 2, 2, skin);

  // Arms (alternating bob)
  const ab = Math.round(step);
  fill(-18, -24 + ab, 12, 3, skin);
  fill(-18, -19 - ab, 12, 3, skin);
  fill(-20, -24 + ab, 2, 3, dark);
  fill(-20, -19 - ab, 2, 3, dark);

  // Head
  fill(-6, -36, 12, 10, skin);
  fill(-6, -37, 12, 2, dark);
  fill(3, -36, 3, 1, dark);

  // Eyes — red when boss/phone-only
  const eye =
    slot.revenant ? '#e0574f' : config.phoneOnly && slot.status === 'boss' ? '#e0574f' : '#f2b84b';
  fill(-4, -33, 2, 2, eye);
  fill(1, -33, 2, 2, eye);

  // Mouth
  fill(-3, -29, 6, 1, '#2a1a1a');
  fill(-2, -30, 1, 1, '#e9e9e9');
  fill(1, -30, 1, 1, '#e9e9e9');

  // Rot spots (count scales with forgotten)
  const spots: [number, number][] = [[3, -31], [-5, -28], [4, -22], [-4, -18], [0, -35]];
  for (let k = 0; k < ([0, 1, 3, 5][rot] ?? 0); k++) {
    fill(spots[k]![0], spots[k]![1], 2, 2, dark);
  }
  if (rot >= 3) drawFlies(ctx, t, cx);

  ctx.restore();
}
