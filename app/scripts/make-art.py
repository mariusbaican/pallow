"""Draws Pallow's cushions, sofa and icons as SVG and renders them with headless Chrome.

Run from the app folder:  python3 scripts/make-art.py
Needs Google Chrome and Pillow. The output in assets/images is committed.
"""
import base64, io, os, re, subprocess, sys, tempfile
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
shoot(items[:12]); shoot(items[12:])

# The plus button is a cushion too.
btn = lambda bg, fg, edge: cushion(1, 1, 98, 88, 'plain', bg, bg, edge, fg, .9, extra=plus(50, 45, 13, fg, 6.5))
back = f'<path d="M30 206V92a70 70 0 0 1 70-70H260a70 70 0 0 1 70 70V206Z" fill="#3C4296"/><path d="M180 30V200" stroke="#4A50A8" stroke-width="3" stroke-dasharray="7 6" stroke-linecap="round"/>'
front = ('<path d="M42 264h22v30a7 7 0 0 1-7 7h-8a7 7 0 0 1-7-7zM296 264h22v30a7 7 0 0 1-7 7h-8a7 7 0 0 1-7-7z" fill="#B9773F"/>'
         '<rect x="28" y="190" width="304" height="86" rx="14" fill="#2E3378"/><path d="M56 192H304" stroke="#6E74C8" stroke-width="3" stroke-dasharray="7 6" stroke-linecap="round"/>'
         '<rect x="1.5" y="112" width="56" height="164" rx="27" fill="#262A66" stroke="#3A4090" stroke-width="3"/><rect x="302.5" y="112" width="56" height="164" rx="27" fill="#262A66" stroke="#3A4090" stroke-width="3"/>')
shoot([('plus.png', 100, 90, uniq(btn(IN, BU, IN), 'b1'), 4), ('plus-dark.png', 100, 90, uniq(btn(BU, IN, BU), 'b2'), 4),
       ('sofa-back.webp', 360, 302, back, 3), ('sofa-front.webp', 360, 302, front, 3)])

# Icons. The adaptive foreground keeps the cushion inside the 66% safe zone.
mark = lambda s, size=108: cushion((size - 100 * s) / 2, (size - 90 * s) / 2, 100 * s, 90 * s, 'plain', BU, BU, BU, IN, .82 * s, extra=plus(size / 2, size / 2, 13 * s, IN, 7 * s))
solid = f'<path d="{path(4, 8, 88, 80, .9)}" fill="#fff" />'
notif = f'<defs><mask id="m"><rect width="96" height="96" fill="#000"/>{solid}{plus(48, 48, 15, "#000", 9)}</mask></defs><rect width="96" height="96" fill="#fff" mask="url(#m)"/>'
mono = f'<defs><mask id="n"><rect width="108" height="108" fill="#000"/><path d="{path(28, 30.6, 52, 46.8, .48)}" fill="#fff"/>{plus(54, 54, 7, "#000", 4.4)}</mask></defs><rect width="108" height="108" fill="#fff" mask="url(#n)"/>'
shoot([('icon.png', 108, 108, f'<rect width="108" height="108" fill="{IN}"/>' + uniq(mark(.76), 'i1'), 1024 / 108),
       ('icon-foreground.png', 108, 108, uniq(mark(.52), 'i2'), 1024 / 108), ('icon-mono.png', 108, 108, mono, 1024 / 108),
       ('splash.png', 108, 108, uniq(cushion(8, 13, 92, 82, 'plain', IN, IN, IN, BU, .78, extra=plus(54, 54, 12, BU, 6.4)), 'i3'), 6),
       ('notification.png', 96, 96, notif, 1), ('favicon.png', 108, 108, uniq(mark(1), 'i4'), 96 / 108)])
# What the widget list shows before the widget is added.
line = lambda y, a, b: f'<text x="20" y="{y}" font-size="15" font-weight="700">{a}</text><text x="108" y="{y}" font-size="15">{b}</text>'
wid = (f'<rect width="330" height="180" rx="24" fill="{BU}"/><g fill="#20234F" font-family="Roboto, Helvetica Neue, sans-serif"><text x="20" y="38" font-size="18" font-weight="700">Coming up</text>'
       + line(70, 'Fri 12 Mar', 'Ana’s birthday') + line(98, 'Sun 14 Mar', 'Tom: Ask about the marathon') + line(126, 'Tue 16 Mar', 'Mihai’s birthday') + '</g>')
shoot([('widget.png', 330, 180, wid, 2)])
print('art written to', os.path.normpath(OUT))
