"""Placeholder pixel art for sprites that don't exist yet.

    python tools/placeholder-sprites.py

Creates ONLY missing files — your own sprites are never overwritten.
Replace the generated files with your own art (same size / frame layout):
  assets/game/car/bonus/star/star.png   4 frames 10×10 (strip 40×10) — ramp bonus in the car game
  assets/game/car/wheels/folk/folk.png  4 frames 8×8   (strip 32×8)  — folk wheels (easter egg)
"""
import pathlib
from PIL import Image

ROOT = pathlib.Path('assets/game')


def rgb(h):
    h = h.lstrip('#')
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4)) + (255,)


def paint(frames, pal, size):
    """frames: list of row-lists of characters; pal: char → colour; '.' = transparent"""
    w, h = size
    img = Image.new('RGBA', (w * len(frames), h), (0, 0, 0, 0))
    for f, rows in enumerate(frames):
        for y, row in enumerate(rows):
            for x, ch in enumerate(row):
                if ch != '.':
                    img.putpixel((f * w + x, y), rgb(pal[ch]))
    return img


def save_if_missing(img, path):
    path = ROOT / path
    if path.exists():
        print('skip (exists):', path)
        return
    path.parent.mkdir(parents=True, exist_ok=True)
    img.save(path)
    print('created:', path)


# ---------- ramp bonus: spinning star (gold, not the red M coin) ----------
STAR_PAL = {'o': '#7a4a00', 'y': '#ffc83d', 'l': '#fff3b0', 'd': '#e0951a'}
STAR = [
    ['....oo....', '....oy....', '...oyyo...', 'ooooylyooo', 'oyyyllyyyo',
     '.oyyyyyyo.', '..oyyyyo..', '.oyydoyyo.', '.oydo.oydo', '.oo....oo.'],
    ['....oo....', '....oy....', '....oyo...', '..ooylyo..', '..oyllyo..',
     '..oyyyyo..', '...oyyo...', '..oydoyo..', '..odo.odo.', '..oo...o..'],
    ['....oo....', '....oo....', '....oy....', '....ol....', '....oy....',
     '....oy....', '....oy....', '....od....', '....od....', '....oo....'],
    ['....oo....', '....yo....', '...oyo....', '..oylyoo..', '..oyllyo..',
     '..oyyyyo..', '...oyyo...', '..oyodyo..', '.odo.odo..', '..o...oo..'],
]
save_if_missing(paint(STAR, STAR_PAL, (10, 10)), 'car/bonus/star/star.png')

# ---------- folk wheels: dark tyre, red hub with green/yellow "Łowicz" petals ----------
W_PAL = {'t': '#141414', 'g': '#2e2e2e', 'r': '#d11717', 'y': '#ffc83d', 'e': '#2f9e44', 'w': '#ffffff'}
FOLK = [
    ['..tttt..', '.tgyygt.', 'tgeyyegt', 'tyyrryyt', 'tyyrryyt', 'tgeyyegt', '.tgyygt.', '..tttt..'],
    ['..tttt..', '.tegyet.', 'teggyyet', 'tgyrrygt', 'tgyrrygt', 'teyyggut'.replace('u', 'e'), '.teyget.', '..tttt..'],
    ['..tttt..', '.tyggyt.', 'tyegeeyt', 'tggrrggt', 'tggrrggt', 'tyeegeyt', '.tyggyt.', '..tttt..'],
    ['..tttt..', '.tegyet.', 'teyyggut'.replace('u', 'e'), 'tgyrrygt', 'tgyrrygt', 'teggyyet', '.teyget.', '..tttt..'],
]
save_if_missing(paint(FOLK, W_PAL, (8, 8)), 'car/wheels/folk/folk.png')
