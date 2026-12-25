"""Draws Pallow's cushions, sofa and icons as SVG and renders them with headless Chrome.

Run from the app folder:  python3 scripts/make-art.py
Needs Google Chrome and Pillow. The output in assets/images is committed.
"""
import os, re, subprocess, tempfile
from concurrent.futures import ThreadPoolExecutor
from PIL import Image

CHROME = os.environ.get('CHROME', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome')
OUT = os.path.join(os.path.dirname(__file__), '..', 'assets', 'images')
IN, BU, RO, SK, WH = '#262A66', '#FFD65C', '#F59BAD', '#A9C8F0', '#FFFFFF'
LV, BR, MI, CO = '#4A50A8', '#FFE3E8', '#BFE3CF', '#F4845F'


def path(x, y, w, h, k):
    """A cushion: sides pulled in, corners rounded to soft points."""
    a, b, c, d = 8 * k, 14 * k, 5 * k, 2 * k
    p = [('M', a, b), ('Q', d, d, b, c), ('Q', w / 2, b, w - b, c), ('Q', w - d, d, w - a, b),
         ('Q', w - a - b * .6, h / 2, w - a, h - b), ('Q', w - d, h - d, w - b, h - c),
         ('Q', w / 2, h - b, b, h - c), ('Q', d, h - d, a, h - b), ('Q', a + b * .6, h / 2, a, b)]
    return ' '.join(s[0] + ' '.join(f'{v + (x if i % 2 == 0 else y):.1f}' for i, v in enumerate(s[1:])) for s in p) + 'Z'


def pat(kind, a, b, c=None):
    """The fabric, as an SVG pattern body on a 40 unit tile."""
    r = lambda x, y, w, h, f, o=1: f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="{f}" fill-opacity="{o}"/>'
    base = r(0, 0, 40, 40, a)
    return {
        'plain': base,
        'stripe': base + r(0, 0, 24, 40, b),
        'pin': base + r(17, 0, 6, 40, b),
        'line': base + r(0, 17, 40, 6, b),
        'gingham': base + r(0, 0, 20, 40, b, .5) + r(0, 0, 40, 20, b, .5),
        'dot': base + f'<circle cx="10" cy="10" r="5.5" fill="{b}"/><circle cx="30" cy="30" r="5.5" fill="{b}"/>',
        'diag': base + f'<path d="M-10 10L10 -10M-10 50L50 -10M30 50L50 30" stroke="{b}" stroke-width="13"/>',
        'zig': base + f'<path d="M-2 12L10 24L20 14L30 24L42 12" stroke="{b}" stroke-width="7" fill="none"/>',
        'check': base + r(0, 0, 20, 20, b) + r(20, 20, 20, 20, b),
        'plus': base + r(16, 8, 8, 24, b) + r(8, 16, 24, 8, b),
        'flower': base + ''.join(f'<circle cx="{20 + dx}" cy="{20 + dy}" r="6" fill="{b}"/>' for dx, dy in ((0, -8), (8, 0), (0, 8), (-8, 0))) + f'<circle cx="20" cy="20" r="5" fill="{c or a}"/>',
        'scallop': base + f'<path d="M0 6a10 10 0 0 0 20 0a10 10 0 0 0 20 0M-10 26a10 10 0 0 0 20 0a10 10 0 0 0 20 0a10 10 0 0 0 20 0" stroke="{b}" stroke-width="5" fill="none"/>',
    }[kind]


# name: fabric, colour, second colour, piping, thread
CUSHIONS = [
    ('rose-stripe', 'stripe', BR, RO, IN, IN), ('ink-gingham', 'gingham', WH, IN, IN, IN),
    ('butter-dot', 'dot', BU, IN, IN, IN), ('ink-diag', 'diag', LV, IN, RO, BU),
    ('sky-line', 'line', SK, WH, IN, IN), ('rose-plain', 'plain', RO, RO, IN, WH),
    ('butter-stripe', 'stripe', '#FFF0C2', BU, IN, IN), ('rose-gingham', 'gingham', WH, RO, IN, IN),
    ('sky-dot', 'dot', SK, WH, IN, IN), ('ink-pin', 'pin', IN, SK, BU, BU),
    ('mint-line', 'line', MI, WH, IN, IN), ('coral-plain', 'plain', CO, CO, IN, WH),
    ('ink-dot', 'dot', IN, RO, BU, BU), ('sky-zig', 'zig', SK, IN, IN, WH),
    ('mint-gingham', 'gingham', WH, '#4FA57D', IN, IN), ('butter-flower', 'flower', BU, WH, IN, IN),
    ('rose-zig', 'zig', BR, CO, IN, IN), ('sky-check', 'check', SK, '#DCE9FB', IN, IN),
    ('ink-flower', 'flower', LV, BU, RO, WH), ('mint-dot', 'dot', MI, IN, IN, IN),
    ('coral-stripe', 'stripe', '#FFE1D6', CO, IN, IN), ('butter-check', 'check', BU, '#FFF0C2', IN, IN),
    ('rose-scallop', 'scallop', BR, RO, IN, IN), ('sky-plain', 'plain', SK, SK, IN, IN),
]


def cushion(x, y, w, h, kind, a, b, edge, thread, k=1.0, tile=.62, extra='', c=None, uid='p'):
    e, m = 5 * k, 12.5 * k
    return f'''<defs><pattern id="{uid}" width="40" height="40" patternUnits="userSpaceOnUse" patternTransform="translate({x + w / 2} {y + h / 2}) scale({tile * k})">{pat(kind, a, b, c)}</pattern></defs>
<path d="{path(x, y, w, h, k)}" fill="{edge}"/><path d="{path(x + e, y + e, w - 2 * e, h - 2 * e, k)}" fill="url(#{uid})"/>
<path d="{path(x + m, y + m, w - 2 * m, h - 2 * m, k)}" fill="none" stroke="{thread}" stroke-width="{2.1 * k}" stroke-dasharray="{5.5 * k} {4.5 * k}" stroke-linecap="round"/>{extra}'''


def plus(cx, cy, s, color, width):
    return f'<path d="M{cx} {cy - s}V{cy + s}M{cx - s} {cy}H{cx + s}" stroke="{color}" stroke-width="{width}" stroke-linecap="round"/>'


def shoot(items):
    """Render [(file, w, h, svg body, scale)] on one tall transparent page, then cut it up."""
    width = max(int(w * s) for _, w, h, _, s in items)
    y, spots, parts = 0, [], []
    for name, w, h, body, s in items:
        W, H = round(w * s), round(h * s)
        parts.append(f'<svg xmlns="http://www.w3.org/2000/svg" style="position:absolute;left:0;top:{y}px" width="{W}" height="{H}" viewBox="0 0 {w} {h}">{body}</svg>')
        spots.append((name, y, W, H)); y += H + 4
    with tempfile.TemporaryDirectory() as t:
        open(f'{t}/a.html', 'w').write(f'<!doctype html><body style="margin:0;background:transparent">{"".join(parts)}')
        subprocess.run([CHROME, '--headless=new', '--disable-gpu', '--hide-scrollbars', '--default-background-color=00000000',
                        f'--user-data-dir={t}/c', f'--window-size={width},{y}', f'--screenshot={t}/a.png', f'file://{t}/a.html'],
                       check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        im = Image.open(f'{t}/a.png').convert('RGBA')
    for name, top, W, H in spots:
        dest = os.path.join(OUT, name); os.makedirs(os.path.dirname(dest), exist_ok=True)
        cut = im.crop((0, top, W, top + H))
        cut.save(dest, **({'quality': 90, 'method': 6} if dest.endswith('.webp') else {}))


def uniq(body, uid):
    return body.replace('id="p"', f'id="{uid}"').replace('url(#p)', f'url(#{uid})')


items = [(f'cushions/{n}.webp', 120, 108, uniq(cushion(1, 1, 118, 106, f, a, b, e, t), f'c{i}'), 3) for i, (n, f, a, b, e, t) in enumerate(CUSHIONS)]
jobs = [items[:12], items[12:]]

# The plus button is a cushion too.
btn = lambda bg, fg, edge: cushion(1, 1, 98, 88, 'plain', bg, bg, edge, fg, .9, extra=plus(50, 45, 13, fg, 6.5))
# One sofa for the app and the website. Cushions sit on the seat at y=200, between x=76 and x=324.
def sofa(shadow=True):
    B, L, S, D, E = '#4E56B8', '#6A73D6', '#3D449C', '#2B307C', '#262A66'
    T, W, WD = '#FFD65C', '#C98549', '#9A5F2E'
    st = lambda d, c=T, w=2.6: f'<path d="{d}" fill="none" stroke="{c}" stroke-width="{w}" stroke-dasharray="7 6" stroke-linecap="round"/>'
    ln = lambda d, c, w=3: f'<path d="{d}" fill="none" stroke="{c}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round"/>'
    button = lambda x, y: (f'<path d="M{x-15} {y-9}Q{x-6} {y-6} {x} {y}Q{x+6} {y-6} {x+15} {y-9}M{x} {y}V{y+15}" fill="none" stroke="{S}" stroke-width="3.500" stroke-linecap="round"/>'
                           f'<circle cx="{x}" cy="{y+1.500}" r="6" fill="{D}"/><circle cx="{x}" cy="{y}" r="5.200" fill="{T}"/><circle cx="{x-1.600}" cy="{y-1.800}" r="1.500" fill="#FFF0C2"/>')
    leg = lambda x, dx: f'<path d="M{x-10} 252H{x+10}L{x+dx+5} 283a5 5 0 0 1-10 0Z" fill="{W}"/><path d="M{x+3} 252H{x+10}L{x+dx+5} 283a5 5 0 0 1-5 5Z" fill="{WD}"/>'
    floor = '<ellipse cx="200" cy="284" rx="176" ry="7" fill="#262A66" opacity=".16"/>' if shadow else ''
    back = f'''{floor}{leg(62,-8)}{leg(338,8)}
<path d="M40 214C27 150 30 88 50 58C66 34 98 38 120 27C146 13 178 12 200 25C222 12 254 13 280 27C302 38 334 34 350 58C370 88 373 150 360 214Z" fill="{B}"/>
<path d="M50 58C66 34 98 38 120 27C146 13 178 12 200 25C222 12 254 13 280 27C302 38 334 34 350 58C334 47 304 51 282 41C256 29 224 30 200 42C176 30 144 29 118 41C96 51 66 47 50 58Z" fill="{L}"/>
{ln("M200 27C195 70 195 130 200 196", S, 4.5)}
{st("M67 84C80 62 106 65 124 56C144 46 168 45 186 53M214 53C232 45 256 46 276 56C294 65 320 62 333 84")}
{button(103,100)}{button(155,91)}{button(245,91)}{button(297,100)}
<path d="M44 238H356V248Q356 260 342 260H58Q44 260 44 248Z" fill="{D}"/>
<path d="M56 198C54 180 66 173 86 171C130 166 168 166 200 172C232 166 270 166 314 171C334 173 346 180 344 198V212H56Z" fill="{L}"/>
<path d="M50 206C50 196 57 192 70 193C112 198 158 200 200 196V246C156 251 108 250 68 246C54 245 50 240 50 228Z" fill="{B}"/>
<path d="M350 206C350 196 343 192 330 193C288 198 242 200 200 196V246C244 251 292 250 332 246C346 245 350 240 350 228Z" fill="{B}"/>
<path d="M50 224C86 236 156 240 200 235C244 240 314 236 350 224V228C350 240 346 245 332 246C292 250 244 251 200 246C156 251 108 250 68 246C54 245 50 240 50 228Z" fill="{S}"/>
{ln("M200 174V246", D, 4.5)}
{st("M78 206C116 211 156 212 188 209M212 209C244 212 284 211 322 206")}
'''
    arm = f'''<path d="M10 150C1 119 18 99 41 99C64 99 80 115 77 142C74 162 74 200 74 234C74 252 65 260 47 260H31C16 260 12 252 13 238C14 206 16 178 10 150Z" fill="{B}"/>
<path d="M58 105C74 112 80 125 77 142C74 162 74 200 74 234C74 252 65 260 47 260H39C55 258 61 250 61 236C61 200 62 170 64 148C66 130 66 116 58 105Z" fill="{S}"/>
<circle cx="41" cy="131" r="25.500" fill="{L}"/><circle cx="41" cy="131" r="25.500" fill="none" stroke="{S}" stroke-width="3"/>
{ln("M41 131c-3-5 4-8 7-3c4 7-5 13-12 9c-9-5-6-19 6-20c13-1 19 12 13 22", S, 3)}
{st("M26 170C28 192 26 216 25 244")}'''
    patch = '''<g transform="rotate(9 352 214)"><rect x="336" y="198" width="32" height="32" rx="6" fill="#F59BAD"/><path d="M337 208.500h30M337 219.500h30M346.500 199v30M357.500 199v30" stroke="#fff" stroke-width="4.500" opacity=".5"/><rect x="336" y="198" width="32" height="32" rx="6" fill="none" stroke="#FFE3E8" stroke-width="2.600" stroke-dasharray="5 4"/></g>'''
    return back, arm, f'<g>{arm}</g><g transform="translate(400 0) scale(-1 1)">{arm}</g>{patch}'


back, arm, front = sofa()
for name, art in (('sofa-back', back), ('sofa-front', front)):
    with open(os.path.join(OUT, '..', '..', '..', 'website', 'img', f'{name}.svg'), 'w') as f:
        f.write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 292">{re.sub(chr(10), "", art)}</svg>')
jobs.append([('plus.png', 100, 90, uniq(btn(IN, BU, IN), 'b1'), 4), ('plus-dark.png', 100, 90, uniq(btn(BU, IN, BU), 'b2'), 4),
       ('sofa-back.webp', 400, 292, back, 3), ('sofa-front.webp', 400, 292, front, 3),
       # The sofa on the People page stretches with the screen, so only its arm is a picture.
       ('sofa-arm.webp', 84, 166, f'<g transform="translate(-5 -97)">{arm}</g>', 2)])

# Icons. The adaptive foreground keeps the cushion inside the 66% safe zone.
mark = lambda s, size=108: cushion((size - 100 * s) / 2, (size - 90 * s) / 2, 100 * s, 90 * s, 'plain', BU, BU, BU, IN, .82 * s, extra=plus(size / 2, size / 2, 13 * s, IN, 7 * s))
solid = f'<path d="{path(4, 8, 88, 80, .9)}" fill="#fff" />'
notif = f'<defs><mask id="m"><rect width="96" height="96" fill="#000"/>{solid}{plus(48, 48, 15, "#000", 9)}</mask></defs><rect width="96" height="96" fill="#fff" mask="url(#m)"/>'
mono = f'<defs><mask id="n"><rect width="108" height="108" fill="#000"/><path d="{path(28, 30.6, 52, 46.8, .48)}" fill="#fff"/>{plus(54, 54, 7, "#000", 4.4)}</mask></defs><rect width="108" height="108" fill="#fff" mask="url(#n)"/>'
jobs.append([('icon.png', 108, 108, f'<rect width="108" height="108" fill="{IN}"/>' + uniq(mark(.76), 'i1'), 1024 / 108),
       ('icon-foreground.png', 108, 108, uniq(mark(.52), 'i2'), 1024 / 108), ('icon-mono.png', 108, 108, mono, 1024 / 108),
       ('splash.png', 108, 108, uniq(cushion(8, 13, 92, 82, 'plain', IN, IN, IN, BU, .78, extra=plus(54, 54, 12, BU, 6.4)), 'i3'), 6),
       ('notification.png', 96, 96, notif, 1), ('favicon.png', 108, 108, uniq(mark(1), 'i4'), 96 / 108)])
# What the widget list shows before the widget is added.
line = lambda y, a, b: f'<text x="20" y="{y}" font-size="15" font-weight="700">{a}</text><text x="108" y="{y}" font-size="15">{b}</text>'
wid = (f'<rect width="330" height="180" rx="24" fill="{BU}"/><g fill="#20234F" font-family="Roboto, Helvetica Neue, sans-serif"><text x="20" y="38" font-size="18" font-weight="700">Coming up</text>'
       + line(70, 'Fri 12 Mar', 'Ana’s birthday') + line(98, 'Sun 14 Mar', 'Tom: Ask about the marathon') + line(126, 'Tue 16 Mar', 'Mihai’s birthday') + '</g>')
jobs.append([('widget.png', 330, 180, wid, 2)])
with ThreadPoolExecutor(3) as pool:
    list(pool.map(shoot, jobs))
print('art written to', os.path.normpath(OUT))
