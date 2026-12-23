"""The LED indicator: latest pushes, redrawn every day."""
import re
from datetime import date

from content import HIDE_REPOS
from skyline import streaks
from svgkit import Svg, led, led_width, n

LANG = {"Jupyter Notebook": "Notebook", "TypeScript": "TypeScript", "": "Mixed"}
AMBER, GREEN, RED = "#FFB02E", "#5BE37D", "#FF5A4D"


def ago(iso, today):
    d = (today - date.fromisoformat(iso[:10])).days
    return "today" if d <= 0 else f"{d}d ago" if d < 60 else f"{d // 30}mo ago"


def fit(text, chars):
    return text if len(text) <= chars else text[:chars - 2].rstrip("-_ ") + ".."


def render(data, mobile=False):
    today = date.fromisoformat(data["updated"])
    repos = [r for r in data["repos"] if not re.match(HIDE_REPOS, r[0])][:5]
    if mobile:
        W, pitch, cols = 420, 3, 132
    else:
        W, pitch, cols = 840, 4, 200
    rows = len(repos)
    line_h = 11
    head = 46
    dots_h = rows * line_h + 13
    H = head + dots_h * pitch + 18
    x0, y0 = (W - cols * pitch) / 2, head
    listing = "; ".join(f"{r[0]} ({r[1] or 'mixed'}), {ago(r[2], today)}" for r in repos)
    recent = sum(data["counts"][-30:])
    ticker = [f"{data['total']:,} contributions in the last year", f"{recent} in the last 30 days",
              f"longest streak {streaks(data['counts'])} days", f"{data['merged_prs']} pull requests merged",
              f"{data['public_repos']} public repos"]
    s = Svg(W, H, "Departure board of latest pushes", f"{listing}. {'. '.join(ticker)}.")
    s.rect(0, 0, W, H, "#23272E", 12)
    s.rect(3, 3, W - 6, H - 6, "#2E343D", 10)
    s.rect(x0 - 6, y0 - 4, cols * pitch + 12, dots_h * pitch + 8, "#0B0A08", 4)
    s.defs.append(f'<pattern id="d" width="{pitch}" height="{pitch}" patternUnits="userSpaceOnUse">'
                  f'<circle cx="{pitch / 2}" cy="{pitch / 2}" r="{pitch * .34:.2f}" fill="#1F1A12"/></pattern>')
    s.add(f'<g transform="translate({n(x0)} {n(y0)})">')
    s.rect(0, 0, cols * pitch, dots_h * pitch, "url(#d)")

    def dots(text, x, y, col):
        s.path(led(text, x, y, pitch), stroke=col, sw=pitch * .8, extra=' stroke-linecap="round"')

    lang_x = None if mobile else 94
    for i, (name, lang, pushed) in enumerate(repos):
        y = 1 + i * line_h
        when = ago(pushed, today)
        dots(fit(name, 14 if mobile else 15), 1, y, AMBER)
        if not mobile:
            dots(fit(LANG.get(lang, lang), 10), lang_x, y, GREEN)
        dots(when, cols - led_width(when) - 1, y, AMBER if i else RED)
    ty = rows * line_h + 4
    s.path(f"M0 {n((ty - 2.5) * pitch)}H{cols * pitch}", stroke="#3A3225", sw=1.5)
    msg = "   *   ".join(ticker) + "   *   "
    mw = len(msg) * 6 * pitch
    s.defs.append(f'<clipPath id="tk"><rect y="{n((ty - 1) * pitch)}" width="{cols * pitch}" height="{10 * pitch}"/></clipPath>')
    s.css.append(f"@keyframes tk{{to{{transform:translateX(-{mw}px)}}}}.tk{{animation:tk {len(msg) * .2:.0f}s linear infinite}}"
                 "@media(prefers-reduced-motion:reduce){.tk{animation:none}}")
    s.defs.append(f'<path id="msg" d="{led(msg, 1, ty, pitch)}"/>')
    s.add(f'<g clip-path="url(#tk)"><g class="tk" fill="none" stroke="{AMBER}" stroke-width="{n(pitch * .8)}" stroke-linecap="round">'
          f'<use href="#msg"/><use href="#msg" x="{mw}"/></g></g>')
    s.add("</g>")
    paint = "#D9DEE7"
    s.text(x0 - 4, 30, "Latest pushes", 18 if mobile else 17, paint, "bold")
    if not mobile:
        s.text(x0 + lang_x * pitch, 30, "Mostly", 17, paint, "bold")
    s.text(x0 + cols * pitch + 4, 30, "When", 18 if mobile else 17, paint, "bold", "end")
    return s.render()
