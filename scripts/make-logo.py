#!/usr/bin/env python3
"""Draws the Grim Renewal mark as pixel art and writes src/ui/favicon.svg and src/ui/logo.svg.

The mark: a tombstone with a dollar sign (a subscription laid to rest), and the Reaper's scythe
whose gold blade curves over the stone like a renewal arrow being cut short.
Palette only (.kiro/steering/animation.md). Run: python3 scripts/make-logo.py
"""
import math
import os

N = 32
P = {
    'n': '#120e1c',  # night
    's': '#2a2240',  # stone
    'b': '#ece6d6',  # bone
    'm': '#a59cbc',  # mist
    'c': '#f2b84b',  # coin
    'g': '#8fc25a',  # rot
    'v': '#c99bff',  # spirit
}
grid = [[None] * N for _ in range(N)]


def put(x, y, k):
    if 0 <= x < N and 0 <= y < N:
        grid[y][x] = k


# Ground: two rows of rot green with grass tufts.
for x in range(2, 30):
    put(x, 28, 'g')
    put(x, 29, 'g')
for x in (4, 9, 15, 22, 27):
    put(x, 27, 'g')

# Scythe handle (bone), a thick diagonal from the top right down behind the stone.
for t in range(0, 23):
    x = round(25 - t * 0.30)
    y = 5 + t
    put(x, y, 'b')
    put(x + 1, y, 'm')

# Tombstone: rounded top, bone outline, stone fill. Columns 8..20, rows 11..27.
L, R, T, B = 8, 20, 11, 27
cx = (L + R) / 2
r = (R - L) / 2
for y in range(T, B + 1):
    for x in range(L, R + 1):
        top = T + r
        if y < top:
            if (x - cx) ** 2 + (y - top) ** 2 > r ** 2 + 0.6:
                continue
        put(x, y, 's')
for y in range(T, B + 1):
    for x in range(L, R + 1):
        if grid[y][x] != 's':
            continue
        edge = any(
            not (0 <= x + dx < N and 0 <= y + dy < N) or grid[y + dy][x + dx] not in ('s', 'b', 'k')
            for dx, dy in ((1, 0), (-1, 0), (0, -1))
        )
        if edge:
            put(x, y, 'b')

# Dollar sign on the stone (coin), 5 wide, 9 tall.
dollar = [
    "..c..",
    ".cccc",
    "c.c..",
    ".ccc.",
    "..c.c",
    "cccc.",
    "..c..",
]
ox, oy = 12, 16
for j, row in enumerate(dollar):
    for i, ch in enumerate(row):
        if ch == 'c':
            put(ox + i, oy + j, 'c')

# Scythe blade (coin): a thick crescent from the handle top, sweeping left over the stone.
hx, hy = 26, 5
for y in range(0, 14):
    for x in range(0, N):
        d = math.hypot(x - 17, y - 13)
        ang = math.degrees(math.atan2(y - 13, x - 17))
        if 9.0 <= d <= 11.6 and -165 <= ang <= -40:
            put(x, y, 'c')
# Taper the tip and give the blade a bright edge.
for (x, y) in ((6, 9), (6, 10), (7, 11)):
    put(x, y, 'c')
for y in range(0, 14):
    for x in range(0, N):
        if grid[y][x] == 'c' and math.hypot(x - 17, y - 13) >= 11.0 and y < 12:
            put(x, y, 'b')

# A small spirit spark: the soul set free.
for (x, y) in ((27, 15), (28, 14), (27, 13), (26, 14)):
    put(x, y, 'v')
put(27, 14, 'b')


def svg(bg: bool) -> str:
    out = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {N} {N}" shape-rendering="crispEdges">']
    if bg:
        out.append(f'<rect width="{N}" height="{N}" rx="6" fill="{P["n"]}"/>')
    for y in range(N):
        x = 0
        while x < N:
            k = grid[y][x]
            if k is None:
                x += 1
                continue
            run = 1
            while x + run < N and grid[y][x + run] == k:
                run += 1
            out.append(f'<rect x="{x}" y="{y}" width="{run}" height="1" fill="{P[k]}"/>')
            x += run
    out.append('</svg>')
    return ''.join(out)


here = os.path.dirname(os.path.abspath(__file__))
ui = os.path.join(here, '..', 'src', 'ui')

# A separate 16x16 drawing for the browser tab: at 16 px the 32-grid scythe blurs,
# so this one keeps only a bold gold blade, a white handle, the stone and a 3-pixel "$".
FAV16 = [
    "................",
    "...ccccccc......",
    ".cc.......cb....",
    "cc.........b....",
    "...........b....",
    "...bbbbbbb.b....",
    "..bsssssssbb....",
    "..bssscsssbb....",
    "..bssscccsbb....",
    "..bsscssssbb....",
    "..bssscccsbb....",
    "..bssssscsbb....",
    "..bsscccssbb....",
    "..bsssscssbb....",
    ".gggggggggggggg.",
    "................",
]


def svg16() -> str:
    out = ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" shape-rendering="crispEdges">',
           f'<rect width="16" height="16" rx="3" fill="{P["n"]}"/>']
    for y, row in enumerate(FAV16):
        x = 0
        while x < 16:
            k = row[x]
            if k == '.':
                x += 1
                continue
            run = 1
            while x + run < 16 and row[x + run] == k:
                run += 1
            out.append(f'<rect x="{x}" y="{y}" width="{run}" height="1" fill="{P[k]}"/>')
            x += run
    out.append('</svg>')
    return ''.join(out)


with open(os.path.join(ui, 'favicon.svg'), 'w') as f:
    f.write(svg16() + '\n')
with open(os.path.join(ui, 'logo.svg'), 'w') as f:
    f.write(svg(False) + '\n')
print('wrote src/ui/favicon.svg (16 px) and src/ui/logo.svg')
