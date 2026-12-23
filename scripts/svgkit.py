"""Small SVG toolkit. Text is drawn from pre-outlined glyphs, so every image
looks the same on every machine and never needs to load a font."""
import json
import re
from pathlib import Path
from xml.sax.saxutils import escape

HERE = Path(__file__).resolve().parent
FONTS = json.loads((HERE / "glyphs.json").read_text("utf-8"))
ICONS = json.loads((HERE / "icons.json").read_text("utf-8"))


def n(v):
    """Shortest sensible number."""
    s = f"{v:.2f}".rstrip("0").rstrip(".")
    return "0" if s in ("-0", "") else s


def measure(text, size, font="body", track=0):
    f = FONTS[font]
    w = 0
    for i, c in enumerate(text):
        w += f["glyphs"].get(c, f["glyphs"]["?"])[0] + track
        w += f["kern"].get(text[i:i + 2], 0)
    return (w - track) * size / 1000 if text else 0


def wrap(text, size, width, font="body"):
    lines, cur = [], ""
    for word in text.split():
        trial = f"{cur} {word}".strip()
        if cur and measure(trial, size, font) > width:
            lines.append(cur)
            cur = word
        else:
            cur = trial
    return lines + [cur] if cur else lines


def balance(text, size, width, font="body"):
    """Wrap to the fewest lines, then even them out so no word is left alone."""
    lines = wrap(text, size, width, font)
    while len(lines) > 1:
        width -= 4
        tighter = wrap(text, size, width, font)
        if len(tighter) > len(lines):
            break
        lines = tighter
    return lines


class Svg:
    def __init__(self, w, h, title, desc=""):
        self.w, self.h, self.title, self.desc = w, h, title, desc
        self.body, self.defs, self.css, self.used = [], [], [], {}

    def add(self, *parts):
        self.body.extend(parts)

    def rect(self, x, y, w, h, fill, rx=0, extra=""):
        r = f' rx="{n(rx)}"' if rx else ""
        self.add(f'<rect x="{n(x)}" y="{n(y)}" width="{n(w)}" height="{n(h)}"{r} fill="{fill}"{extra}/>')

    def path(self, d, fill="none", stroke=None, sw=1, extra=""):
        s = f' stroke="{stroke}" stroke-width="{n(sw)}"' if stroke else ""
        self.add(f'<path d="{d}" fill="{fill}"{s}{extra}/>')

    def circle(self, x, y, r, fill, extra=""):
        self.add(f'<circle cx="{n(x)}" cy="{n(y)}" r="{n(r)}" fill="{fill}"{extra}/>')

    def text(self, x, y, text, size, fill, font="body", anchor="start", track=0, halo=None, halo_w=5):
        """Baseline-positioned text. Returns its width."""
        f = FONTS[font]
        w = measure(text, size, font, track)
        x -= {"start": 0, "middle": w / 2, "end": w}[anchor]
        out, pen = [], 0
        for i, c in enumerate(text):
            if c not in f["glyphs"]:
                c = "?"
            if c != " ":
                gid = self.used.setdefault((font, c), f"g{len(self.used)}")
                out.append(f'<use href="#{gid}" x="{round(pen)}"/>')
            pen += f["glyphs"][c][0] + track + f["kern"].get(text[i:i + 2], 0)
        tf = f'transform="translate({n(x)} {n(y)}) scale({size / 1000:.4f})"'
        uses = "".join(out)
        if halo:   # drawn first and separately, so one letter's outline never covers the next letter
            self.add(f'<g {tf} fill="{halo}" stroke="{halo}" stroke-width="{n(halo_w * 1000 / size)}" stroke-linejoin="round">{uses}</g>')
        self.add(f'<g {tf} fill="{fill}">{uses}</g>')
        return w

    def run(self, x, y, name, size, fill, anchor="start"):
        """A pre-shaped run, used for the Devanagari name."""
        adv, d = FONTS["runs"][name]
        w = adv * size / 1000
        x -= {"start": 0, "middle": w / 2, "end": w}[anchor]
        self.add(f'<path transform="translate({n(x)} {n(y)}) scale({size / 1000:.4f})" fill="{fill}" d="{d}"/>')
        return w

    def icon(self, name, cx, cy, size, fill):
        s = size / 24
        self.add(f'<path transform="translate({n(cx - size / 2)} {n(cy - size / 2)}) scale({s:.4f})" '
                 f'fill="{fill}" d="{ICONS[name]}"/>')

    def render(self, width=None):
        glyphs = "".join(f'<path id="{gid}" d="{FONTS[f]["glyphs"][c][1]}"/>' for (f, c), gid in self.used.items())
        css = "".join(self.css)
        k = (width or self.w) / self.w
        return (
            f'<svg xmlns="http://www.w3.org/2000/svg" width="{n(self.w * k)}" height="{n(self.h * k)}" '
            f'viewBox="0 0 {n(self.w)} {n(self.h)}" role="img">'
            f"<title>{escape(self.title)}</title>" + (f"<desc>{escape(self.desc)}</desc>" if self.desc else "")
            + (f"<style>{css}</style>" if css else "")
            + f'<defs>{"".join(self.defs)}{glyphs}</defs>{"".join(self.body)}</svg>\n'
        )


# 5x7 dot-matrix characters, one byte per column, lowest bit on top.
_DOTS = """
0000000000 00005F0000 0007000700 147F147F14 242A7F2A12 2313086462 3649562050 0008070300 001C224100 0041221C00
2A1C7F1C2A 08083E0808 0080703000 0808080808 0000606000 2010080402 3E5149453E 00427F4000 7249494946 2141494D33
1814127F10 2745454539 3C4A494931 4121110907 3649494936 464949291E 0000140000 0040340000 0008142241 1414141414
0041221408 0201590906 3E415D594E 7C1211127C 7F49494936 3E41414122 7F4141413E 7F49494941 7F09090901 3E41415173
7F0808087F 00417F4100 2040413F01 7F08142241 7F40404040 7F021C027F 7F0408107F 3E4141413E 7F09090906 3E4151215E
7F09192946 2649494932 03017F0103 3F4040403F 1F2040201F 3F4038403F 6314081463 0304780403 6159494D43 007F414141
0204081020 004141417F 0402010204 4040404040 0003070800 2054547840 7F28444438 3844444428 384444287F 3854545418
00087E0902 18A4A49C78 7F08040478 00447D4000 2040403D00 7F10284400 00417F4000 7C04780478 7C08040478 3844444438
FC18242418 18242418FC 7C08040408 4854545424 04043F4424 3C4040207C 1C2040201C 3C4030403C 4428102844 4C9090907C
4464544C44 0008364100 0000770000 0041360800 0201020402
""".split()


def led_width(text):
    return len(text) * 6 - 1 if text else 0


def led(text, x, y, pitch):
    """Path data for dot-matrix text; x and y are in dots. Stroke it with a round cap."""
    out, last = [], None
    for ci, ch in enumerate(text):
        code = ord(ch) - 32
        cols = bytes.fromhex(_DOTS[code] if 0 <= code < len(_DOTS) else _DOTS[31])
        for cx, bits in enumerate(cols):
            for cy in range(8):
                if bits >> cy & 1:
                    px, py = (x + ci * 6 + cx + .5) * pitch, (y + cy + .5) * pitch
                    out.append(f"M{n(px)} {n(py)}h0" if last is None else f"m{n(px - last[0])} {n(py - last[1])}h0")
                    last = (px, py)
    return re.sub(r" -", "-", "".join(out))
