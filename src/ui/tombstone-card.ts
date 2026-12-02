/**
 * Tombstone card: a 600 x 340 picture of one cancelled subscription's grave, with its epitaph and
 * the yearly saving. Drawn by script on an offscreen canvas (original pixel art, palette colours only),
 * shown in a small accessible dialog, saved as a PNG, or shared when the browser can share files.
 *
 * Privacy: the card holds only the merchant name, the saving, the cancel date and the rot word.
 * No email address, no card digits, no message text. Merchant names come from email, so all DOM text
 * is set with textContent and canvas text is drawn, never parsed.
 */
import type { Subscription } from '../types.ts';
import type { Assessment } from '../savings/assess.ts';
import { epitaph, type Epitaph } from '../kit/epitaph.ts';
import { rotLevel, rotLabel, mixHex } from '../animation/rot.ts';

export const CARD_W = 600;
export const CARD_H = 340;

const NIGHT = '#120e1c';
const CRYPT = '#1c162b';
const STONE = '#2a2240';
const BONE = '#ece6d6';
const MIST = '#a59cbc';
const COIN = '#f2b84b';
const ROT = '#8fc25a';
const SPIRIT = '#c99bff';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export interface TombstoneModel extends Epitaph {
  rot: string;
  /** "Cancelled 3 Oct 2026" */
  dateText: string;
  /** Plain words for the image alt text and the live region. */
  alt: string;
  fileName: string;
}

/** "2026-10-03..." -> "3 Oct 2026". Empty when the date is missing or bad. */
export function dayText(iso: string | null | undefined): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso ?? '');
  if (!m) return '';
  const mon = MONTHS[Number(m[2]) - 1];
  return mon ? `${Number(m[3])} ${mon} ${m[1]}` : '';
}

/** Pure: everything the card says. `cancelledOn` is an ISO date; falls back to the assessment's start, then today. */
export function buildTombstone(
  sub: Subscription,
  assessment: Assessment,
  cancelledOn: string | null | undefined,
  now: Date = new Date(),
): TombstoneModel {
  const level = rotLevel(sub, now.getTime());
  const e = epitaph(sub, assessment, level, sub.id);
  const rot = rotLabel(level);
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const when = dayText(cancelledOn) || dayText(assessment.since) || dayText(today);
  const dateText = `Cancelled ${when}`;
  const slug = sub.merchant.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase() || 'subscription';
  return {
    ...e, rot, dateText,
    alt: `Tombstone. ${e.title}. ${e.line} ${e.saved}. ${dateText}. Rot level: ${rot}.`,
    fileName: `tombstone-${slug}.png`,
  };
}

/** The app's display font if it is set, else a fallback. */
function fontFamily(): string {
  try {
    const v = getComputedStyle(document.documentElement).getPropertyValue('--display').trim();
    if (v) return v;
  } catch { /* no DOM */ }
  return 'system-ui, sans-serif';
}

/** Shrink the font until the text fits `maxW`. */
function fit(ctx: CanvasRenderingContext2D, text: string, family: string, weight: string, start: number, min: number, maxW: number): number {
  let size = start;
  for (; size > min; size -= 1) {
    ctx.font = `${weight} ${size}px ${family}`;
    if (ctx.measureText(text).width <= maxW) break;
  }
  ctx.font = `${weight} ${size}px ${family}`;
  return size;
}

/** Break `text` into lines no wider than `maxW` (current font). */
function wrap(ctx: Pick<CanvasRenderingContext2D, 'measureText'>, text: string, maxW: number): string[] {
  const out: string[] = [];
  let cur = '';
  for (const w of text.split(/\s+/)) {
    const next = cur ? `${cur} ${w}` : w;
    if (cur && ctx.measureText(next).width > maxW) { out.push(cur); cur = w; } else cur = next;
  }
  if (cur) out.push(cur);
  return out;
}

const PX = 4; // one art pixel

/** Space between the text and the stone's edge, in canvas pixels (the edge bands are 8 px of that). */
export const TOMB_PAD_X = 22;
/** Space below the carved cross and above the moss, in canvas pixels. */
export const TOMB_PAD_TOP = 18;
export const TOMB_PAD_BOTTOM = 14;

export interface StoneShape { tx0: number; tx1: number; top: number; archR: number; cx: number; bottomRow: number }
export interface PlacedLine { text: string; font: string; size: number; color: string; x: number; y: number; maxW: number }
type Measurer = Pick<CanvasRenderingContext2D, 'measureText'> & { font: string };

/** Inner width of the stone (canvas px) over the band of rows [yTop, yBottom], minus the side padding. */
export function stoneInnerWidth(s: StoneShape, yTop: number, yBottom: number): number {
  let w = Infinity;
  for (let yp = Math.floor(yTop); yp <= Math.ceil(yBottom); yp++) {
    const row = yp / PX;
    const dy = s.archR - (row - s.top);
    const half = dy > 0 ? Math.sqrt(Math.max(0, s.archR * s.archR - dy * dy)) : s.archR;
    w = Math.min(w, half * 2 * PX);
  }
  return Math.max(0, w - 2 * TOMB_PAD_X);
}

/**
 * Pure layout: where every line of text goes so it stays inside the stone with padding.
 * The block is centred in the safe area (below the cross, above the moss); each line shrinks to the stone's
 * width at its own height, and the epitaph wraps to at most two lines.
 */
export function layoutTombstoneText(ctx: Measurer, m: TombstoneModel, family: string, s: StoneShape): PlacedLine[] {
  const x = (s.cx * PX) | 0;
  const safeTop = (s.top + 11) * PX + TOMB_PAD_TOP;
  const safeBottom = s.bottomRow * PX - TOMB_PAD_BOTTOM;
  const spec = [
    { text: m.title, weight: '700', size: 26, min: 13, color: BONE, gap: 10, maxLines: 2 },
    { text: m.line, weight: '400', size: 17, min: 12, color: MIST, gap: 12, maxLines: 2 },
    { text: m.saved, weight: '700', size: 22, min: 12, color: COIN, gap: 8, maxLines: 1 },
    { text: `${m.dateText} · ${m.rot}`, weight: '400', size: 14, min: 10, color: MIST, gap: 0, maxLines: 1 },
  ];
  // The band a line may use: from just above its glyph tops to the bottom of its line box.
  const band = (top: number, lineH: number): number => stoneInnerWidth(s, top - 2, top + lineH);
  /** Last resort at the smallest size: cut the line and end it with "…" so it still fits. */
  const clip = (t: string, maxW: number): string => {
    if (ctx.measureText(t).width <= maxW) return t;
    let cut = t;
    while (cut.length > 1 && ctx.measureText(cut + '…').width > maxW) cut = cut.slice(0, -1);
    return cut.trimEnd() + '…';
  };

  // Two passes: the first finds the block height, the second centres it and fits each line to its own row.
  let placed: PlacedLine[] = [];
  let startY = safeTop;
  for (let pass = 0; pass < 2; pass++) {
    placed = [];
    let y = startY;
    for (const p of spec) {
      let size = p.size;
      let texts: string[] = [p.text];
      for (; ; size--) {
        ctx.font = `${p.weight} ${size}px ${family}`;
        const lineH = Math.round(size * 1.25);
        const oneFits = ctx.measureText(p.text).width <= band(y, lineH);
        // Shrink a little on one line first (up to 6 px); wrap only when that is not enough.
        texts = oneFits || p.maxLines === 1 || size > p.size - 6 ? [p.text] : wrap(ctx, p.text, band(y, lineH * p.maxLines));
        const fits = texts.length <= p.maxLines && texts.every((t, i) => ctx.measureText(t).width <= band(y + i * lineH, lineH));
        if (fits || size <= p.min) break;
      }
      const lineH = Math.round(size * 1.25);
      if (texts.length > p.maxLines) {
        texts = [...texts.slice(0, p.maxLines - 1), texts.slice(p.maxLines - 1).join(' ')];
      }
      texts.forEach((t, i) => {
        const top = y + i * lineH;
        const maxW = band(top, lineH);
        placed.push({ text: clip(t, maxW), font: `${p.weight} ${size}px ${family}`, size, color: p.color, x, y: top + Math.round(size * 0.95), maxW });
      });
      y += texts.length * lineH + p.gap;
    }
    const blockH = y - startY;
    startY = Math.max(safeTop, safeTop + Math.floor((safeBottom - safeTop - blockH) / 2));
  }
  return placed;
}

function px(ctx: CanvasRenderingContext2D, color: string, x: number, y: number, w = 1, h = 1): void {
  ctx.fillStyle = color;
  ctx.fillRect(x * PX, y * PX, w * PX, h * PX);
}

/** Draw the whole card. Pure drawing: needs only a 2D context. */
export function drawTombstone(ctx: CanvasRenderingContext2D, m: TombstoneModel, family: string = fontFamily()): void {
  ctx.imageSmoothingEnabled = false;
  const cols = CARD_W / PX; // 150
  const rows = CARD_H / PX; // 85

  // Night sky and a few fixed stars (same every time).
  px(ctx, NIGHT, 0, 0, cols, rows);
  const stars = [[8, 6], [22, 14], [40, 5], [58, 11], [104, 7], [122, 16], [138, 6], [14, 30], [132, 32], [96, 22]];
  for (const [x, y] of stars) px(ctx, MIST, x!, y!);
  // Moon: a bone disc with a night bite taken out (a crescent).
  const mx = 124, my = 22, mr = 9;
  for (let y = -mr; y <= mr; y++) for (let x = -mr; x <= mr; x++) {
    if (x * x + y * y <= mr * mr) px(ctx, x * x + y * y > (mr - 2) * (mr - 2) ? mixHex(BONE, NIGHT, 0.35) : BONE, mx + x, my + y);
  }
  for (let y = -mr; y <= mr; y++) for (let x = -mr; x <= mr; x++) {
    const bx = x - 4, by = y - 2;
    if (bx * bx + by * by <= 7 * 7 && x * x + y * y <= mr * mr) px(ctx, NIGHT, mx + x, my + y);
  }

  // Ground: grass band with tufts.
  const grassTop = 72;
  px(ctx, mixHex(ROT, NIGHT, 0.55), 0, grassTop, cols, rows - grassTop);
  px(ctx, mixHex(ROT, NIGHT, 0.3), 0, grassTop, cols, 1);
  for (let x = 1; x < cols; x += 5) { px(ctx, ROT, x, grassTop - 1); px(ctx, ROT, x + 1, grassTop - 2); px(ctx, ROT, x + 2, grassTop - 1); }

  // Tombstone: stone slab with an arched top, a lighter left edge and a darker right edge.
  const tx0 = 38, tx1 = 112, top = 6, bottom = grassTop + 2;
  const archR = (tx1 - tx0) / 2;
  const cx = (tx0 + tx1) / 2;
  const edgeLit = mixHex(STONE, MIST, 0.35);
  const edgeDark = mixHex(STONE, NIGHT, 0.5);
  for (let y = top; y < bottom; y++) {
    let x0 = tx0, x1 = tx1;
    const dy = archR - (y - top);
    if (dy > 0) { const half = Math.floor(Math.sqrt(Math.max(0, archR * archR - dy * dy))); x0 = Math.ceil(cx - half); x1 = Math.floor(cx + half); }
    px(ctx, STONE, x0, y, x1 - x0, 1);
    px(ctx, edgeLit, x0, y, 2, 1);
    px(ctx, edgeDark, x1 - 2, y, 2, 1);
  }
  // Moss at the foot and a small cross cut into the arch.
  for (let x = tx0; x < tx1; x += 3) px(ctx, mixHex(ROT, STONE, 0.4), x, bottom - 1, 2, 1);
  px(ctx, MIST, cx - 0.5, top + 4, 1, 6);
  px(ctx, MIST, cx - 2.5, top + 6, 5, 1);

  // Text: laid out inside the stone's safe area, each line fitted to the stone's width at its own height.
  const lines = layoutTombstoneText(ctx, m, family, { tx0, tx1, top, archR, cx, bottomRow: grassTop - 2 });
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  for (const l of lines) {
    ctx.font = l.font;
    ctx.fillStyle = l.color;
    ctx.fillText(l.text, l.x, l.y);
  }
  const mid = (cx * PX) | 0;

  // Footer on the grass.
  ctx.fillStyle = BONE;
  ctx.font = `700 12px ${family}`;
  ctx.fillText('Grim Renewal', mid, CARD_H - 8);

  // A small spirit floats over the grave (palette accent).
  for (const [x, y2] of [[22, 40], [23, 40], [22, 41], [23, 41], [21, 42], [24, 42], [22, 43], [23, 43]]) px(ctx, SPIRIT, x!, y2!);
  px(ctx, CRYPT, 22, 40); px(ctx, CRYPT, 24, 40);
  ctx.textAlign = 'start';
}

/** Render the card on an offscreen canvas. */
export function renderTombstone(m: TombstoneModel): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = CARD_W; c.height = CARD_H;
  const ctx = c.getContext('2d');
  if (ctx) drawTombstone(ctx, m);
  return c;
}

export const toPngBlob = (c: HTMLCanvasElement): Promise<Blob | null> => new Promise((res) => c.toBlob((b) => res(b), 'image/png'));

const FOCUSABLE = 'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';

const css = (el: HTMLElement, s: string): void => { el.style.cssText = s; };

/**
 * Open the preview dialog. Focus moves into it, Tab stays inside, Escape or Close returns focus to
 * whatever opened it. Resolves when it closes.
 */
export async function openTombstoneDialog(m: TombstoneModel): Promise<void> {
  const previous = document.activeElement as HTMLElement | null;
  const blob = await toPngBlob(renderTombstone(m));
  if (!blob) { announce('The tombstone picture could not be made in this browser.'); return; }
  const url = URL.createObjectURL(blob);
  const file = new File([blob], m.fileName, { type: 'image/png' });

  const overlay = document.createElement('div');
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-labelledby', 'tomb-title');
  css(overlay, 'position:fixed;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(18,14,28,0.85);z-index:9999');

  const box = document.createElement('div');
  css(box, 'background:#1c162b;border:1px solid #2a2240;border-radius:8px;padding:1.25rem;max-width:40rem;width:calc(100% - 2rem);max-height:calc(100% - 2rem);overflow:auto;color:#ece6d6;font-family:var(--body, system-ui, sans-serif)');

  const h = document.createElement('h2');
  h.id = 'tomb-title';
  h.textContent = `Tombstone for ${m.title.replace(/^Here lies /, '')}`;
  css(h, 'margin:0 0 0.75rem;font-size:1.1rem;font-family:var(--display, system-ui, sans-serif)');

  const img = document.createElement('img');
  img.src = url; img.alt = m.alt; img.width = CARD_W; img.height = CARD_H;
  css(img, 'display:block;width:100%;height:auto;image-rendering:pixelated;border:1px solid #2a2240');

  const note = document.createElement('p');
  note.textContent = 'This picture holds only the company name, the saving, the date and the rot word. No email, no card numbers.';
  css(note, 'margin:0.75rem 0;font-size:0.9rem;color:#a59cbc');

  const row = document.createElement('div');
  css(row, 'display:flex;gap:0.75rem;justify-content:flex-end;flex-wrap:wrap');

  const mkBtn = (label: string, primary: boolean): HTMLButtonElement => {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = label;
    css(b, `padding:0.5rem 1.25rem;border-radius:4px;cursor:pointer;font-weight:600;font-size:0.95rem;outline-offset:2px;${primary ? 'background:#f2b84b;color:#120e1c;border:none' : 'background:transparent;color:#a59cbc;border:1px solid #2a2240'}`);
    b.addEventListener('focus', () => { b.style.outline = '2px solid #f2b84b'; });
    b.addEventListener('blur', () => { b.style.outline = ''; });
    return b;
  };
  const close = mkBtn('Close', false);
  const download = mkBtn('Download', true);
  const buttons = [close, download];
  let share: HTMLButtonElement | null = null;
  let canShare = false;
  try { canShare = typeof navigator.canShare === 'function' && typeof navigator.share === 'function' && navigator.canShare({ files: [file] }); } catch { canShare = false; }
  if (canShare) { share = mkBtn('Share', true); buttons.push(share); }
  row.append(...buttons);
  box.append(h, img, note, row);
  overlay.append(box);

  return new Promise<void>((resolve) => {
    const done = (): void => {
      overlay.remove();
      URL.revokeObjectURL(url);
      previous?.focus();
      resolve();
    };
    download.addEventListener('click', () => {
      const a = document.createElement('a');
      a.href = url; a.download = m.fileName;
      document.body.append(a); a.click(); a.remove();
      announce(`Tombstone picture saved as ${m.fileName}.`);
    });
    share?.addEventListener('click', () => {
      void navigator.share({ files: [file], title: m.title, text: `${m.line} ${m.saved}.` }).catch(() => { /* user closed the share sheet */ });
    });
    close.addEventListener('click', done);
    overlay.addEventListener('click', (e) => { if (e.target === overlay) done(); });
    overlay.addEventListener('keydown', (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); done(); return; }
      if (e.key !== 'Tab') return;
      const f = Array.from(box.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((el) => !el.hasAttribute('disabled'));
      const first = f[0], last = f[f.length - 1];
      if (!first || !last) { e.preventDefault(); return; }
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
    document.body.append(overlay);
    download.focus();
    announce(`Tombstone for ${m.title.replace(/^Here lies /, '')} opened. ${m.line} ${m.saved}.`);
  });
}

function announce(text: string): void {
  const live = document.getElementById('ariaLive');
  if (live) live.textContent = text;
}
