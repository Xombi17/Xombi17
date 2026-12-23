"""The header: a year of commits drawn as Mumbai's skyline, seen from a station platform."""
import random
from datetime import date, timedelta

from svgkit import Svg, measure, n

THEMES = {
    "dark": dict(
        sky=["#071120", "#0E2140", "#28406B", "#7A5468"], orb="#F3E9CF", orb_glow="#F3E9CF", stars=True,
        far="#152B4D", bridge="#5C79A6", tower=["#13233F", "#172A4A", "#1B3156"], edge="#2A4470",
        lit=["#FFD27A", "#FFE3A8", "#FFB454"], dim="#22375C", sea=["#101F39", "#0A1628"], glint="#6E8FC2",
        palm="#0C2B33", steel="#0A1322", steel2="#24375A", roof="#22365A", text="#F2F6FC", soft="#A9BCD8", platform="#0B1424",
        note="#A9BCD8", crane="#8FA8CE", flag="#FFD27A"),
    "light": dict(
        sky=["#8FC1EA", "#BCDCF2", "#F3E3CB", "#FBD3A6"], orb="#FFF6DC", orb_glow="#FFFFFF", stars=False,
        far="#A9C3DA", bridge="#6D8FB2", tower=["#3F6188", "#4A6E97", "#355579"], edge="#2C4866",
        lit=["#FFE9A6", "#FFF4CC", "#FFD97A"], dim="#5B7FA8", sea=["#86B4D6", "#6FA1C7"], glint="#EAF5FD",
        palm="#2F6B57", steel="#24374F", steel2="#3C5472", roof="#24374F", text="#0E2440", soft="#28456A", platform="#24374F",
        note="#E3EDF8", crane="#2C4866", flag="#B4400F"),
}


def weeks_of(data):
    start = date.fromisoformat(data["start"])
    c = data["counts"]
    return [(start + timedelta(days=i), c[i:i + 7]) for i in range(0, len(c), 7)]


def streaks(counts):
    best = run = 0
    for v in counts:
        run = run + 1 if v else 0
        best = max(best, run)
    return best


def nice(d):
    return f"{d.day} {d:%b}"


def tower(s, t, x, base, w, h, days, rng):
    """One week. Height is the commit count, share of lit windows is days active out of seven."""
    top = base - h
    s.rect(x, top, w, h, rng.choice(t["tower"]))
    s.rect(x + w - 1.2, top, 1.2, h, t["edge"], extra=' opacity=".55"')
    roof = rng.randrange(5)
    c = t["tower"][0]
    if h > 34:
        if roof == 0:      # water tank, the real Mumbai skyline
            s.rect(x + w * .2, top - 5, w * .5, 4, c)
            s.rect(x + w * .3, top - 1.5, 1, 2, c)
            s.rect(x + w * .55, top - 1.5, 1, 2, c)
        elif roof == 1:    # stepped crown
            s.rect(x + w * .18, top - 4, w * .64, 4.2, c)
            s.rect(x + w * .36, top - 8, w * .28, 4.2, c)
        elif roof == 2:    # antenna
            s.rect(x + w * .5, top - 12, 1, 12, t["edge"])
        elif roof == 3:    # dome
            s.path(f"M{n(x + 1)} {n(top + .3)}a{n(w / 2 - 1)} {n(w / 2 - 1)} 0 0 1 {n(w - 2)} 0z", c)
    rows = max(1, int((h - 5) // 7))
    cols = max(2, int((w - 2) // 4.6))
    gap = (w - 1.2 - cols * 2.6) / (cols + 1)
    cells = [(r, k) for r in range(rows) for k in range(cols)]
    rng.shuffle(cells)
    lit = max(1, round(len(cells) * sum(1 for d in days if d) / 7))
    groups = {}
    for i, (r, k) in enumerate(cells):
        col = rng.choice(t["lit"]) if i < lit else t["dim"]
        px, py = x + gap + k * (2.6 + gap), top + 4 + r * 7
        groups.setdefault(col, []).append(f"M{n(px)} {n(py)}h2.6v3.6h-2.6z")
    for col, ds in groups.items():
        s.path("".join(ds), col)
    if lit > 3 and rng.random() < .5:   # someone switches a light off and on
        r, k = cells[0]
        s.rect(x + gap + k * (2.6 + gap), top + 4 + r * 7, 2.6, 3.6, t["dim"], extra=f' class="w{rng.randrange(4)}"')


def palm(s, t, x, base, k):
    s.path(f"M{n(x)} {n(base)}q{n(1.5 * k)} {n(-8 * k)} 0 {n(-14 * k)}", stroke=t["palm"], sw=1.4)
    y = base - 14 * k
    d = "".join(f"M{n(x)} {n(y)}q{n(dx * .5)} {n(-4 * k)} {n(dx)} {n(dy)}"
                for dx, dy in ((-6 * k, 1), (-4.5 * k, 4 * k), (6 * k, 1), (4.5 * k, 4 * k), (1, -5 * k)))
    s.path(d, stroke=t["palm"], sw=1.6, extra=' stroke-linecap="round"')


def sea_link(s, t, x0, x1, deck):
    """Bandra-Worli Sea Link, behind the towers."""
    c = t["bridge"]
    s.rect(x0, deck, x1 - x0, 2.4, c, extra=' opacity=".8"')
    for px in (x0 + (x1 - x0) * .3, x0 + (x1 - x0) * .7):
        top = deck - 72
        s.path(f"M{n(px - 9)} {n(deck + 14)}L{n(px)} {n(top)}L{n(px + 9)} {n(deck + 14)}", stroke=c, sw=2.6, extra=' opacity=".9"')
        d = "".join(f"M{n(px)} {n(top + 5 + i * 3)}L{n(px + side * (80 - i * 8.4))} {n(deck)}" for side in (-1, 1) for i in range(9))
        s.path(d, stroke=c, sw=.8, extra=' opacity=".65"')


def duck(s, x, y):
    """The profile picture, commuting."""
    s.path(f"M{n(x - 5)} {n(y + 15)}q-1-9 0-13a5.4 5.6 0 0 1 10.6 0q1 5 0 13z", "#F2C94C")
    s.path(f"M{n(x - 2.6)} {n(y + 3)}q3-3.4 6 0q.6 3.6-3 3.8q-3.6-.2-3-3.8z", "#E08E45")
    s.circle(x - 3.2, y + .6, .9, "#2A1E12")
    s.circle(x + 4, y + .6, .9, "#2A1E12")
    s.path(f"M{n(x + .4)} {n(y - 3)}v-4", stroke="#2E9E4F", sw=1.1)
    s.path(f"M{n(x + .4)} {n(y - 6.6)}q-5-3.6-6 .8q3.6 2 6-.8q5-3.6 6 .8q-3.6 2-6-.8z", "#37B45C")


def train(s, y, lit, coaches=6):
    """A Mumbai local. Doors open, as always."""
    cw, h = 118, 34
    for i in range(coaches):
        x = i * (cw + 3)
        nose = i == 0
        body = (f"M{x + 12} {y}H{x + cw}V{y + h}H{x}V{y + 13}Q{x + 1} {y} {x + 12} {y}z" if nose
                else f"M{x} {y}h{cw}v{h}h-{cw}z")
        s.path(body, "#E9E6F0")
        s.rect(x + (1 if nose else 0), y + 22, cw - (1 if nose else 0), 5, "#7A3E9D")
        s.rect(x, y + h - 3, cw, 3, "#4B4458")
        s.rect(x + 10, y - 3, cw - 20, 3, "#8E889C", 1)
        if nose:
            s.path(f"M{x + 4.5} {y + 17}q.5-11 8-12h6v12z", "#1E2B45")
            s.circle(x + 5, y + 25, 1.8, "#FFE9A6")
        for dx in (32, 82):
            s.rect(x + dx, y + 5, 15, h - 8, "#2A2438")
            s.rect(x + dx + 7, y + 5, 1.2, h - 8, "#B9B3C6")
        for wx in ((51, 61.5, 72, 101) if nose else (6, 17, 51, 61.5, 72, 101)):
            s.rect(x + wx, y + 7, 8.5, 9, lit, 1)
        s.circle(x + 18, y + h + 1.5, 3.2, "#3A3448")
        s.circle(x + cw - 18, y + h + 1.5, 3.2, "#3A3448")
        if i == 0:
            duck(s, x + 89, y + 11)
        if i == 3:
            px = x + 45
            s.path(f"M{px} {y - 3}l6-7l6 7M{px - 2} {y - 10}h16", stroke="#6B6479", sw=1.4)


def station_sign(s, x, y, w, h, line, roof):
    for rx in (x + w * .16, x + w * .84):
        s.rect(rx - 2, roof, 4, y - roof, "#5A6A84")
    s.rect(x, y, w, h, "#15130C", 5)
    s.rect(x + 3, y + 3, w - 6, h - 6, "#FFD21A", 3)
    s.rect(x + 7, y + 7, w - 14, h - 14, "none", 2, ' stroke="#15130C" stroke-width="1.6"')
    cx = x + w / 2
    k = w / 372
    s.run(cx, y + 41 * k, "varad_joshi_mr", 36 * k, "#15130C", "middle")
    s.text(cx, y + 87 * k, "VARAD JOSHI", 50 * k, "#15130C", "display", "middle", 12)
    s.text(cx, y + 108 * k, line, 13.2 * k if w > 330 else 14 * k, "#3B3210", "bold", "middle")


def render(data, theme, mobile=False):
    t = THEMES[theme]
    W, H = (420, 520) if mobile else (840, 460)
    weeks = weeks_of(data)
    if mobile:
        weeks = weeks[-27:]
    base = H - 118
    total = data["total"]
    busiest = max(weeks, key=lambda w: sum(w[1]))
    peak = max(1, sum(busiest[1]))
    s = Svg(W, H, "Varad Joshi. I build multi-agent AI and the apps around it.",
            f"A Mumbai skyline where each tower is one week of commits. {total:,} contributions in the last year, "
            f"longest streak {streaks(data['counts'])} days, busiest week {peak} contributions from {nice(busiest[0])}.")
    rng = random.Random(17)
    s.defs.append('<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">' + "".join(
        f'<stop offset="{o}" stop-color="{c}"/>' for o, c in zip((0, .4, .8, 1), t["sky"])) + "</linearGradient>")
    s.defs.append(f'<linearGradient id="sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{t["sea"][0]}"/>'
                  f'<stop offset="1" stop-color="{t["sea"][1]}"/></linearGradient>')
    s.defs.append(f'<radialGradient id="glow"><stop offset="0" stop-color="{t["orb_glow"]}" stop-opacity=".5"/>'
                  f'<stop offset="1" stop-color="{t["orb_glow"]}" stop-opacity="0"/></radialGradient>')
    s.defs.append(f'<clipPath id="card"><rect width="{W}" height="{H}" rx="14"/></clipPath>')
    span = 6 * 121
    s.css.append(
        f"@keyframes run{{0%{{transform:translateX({W + 20}px)}}62%,100%{{transform:translateX(-{span + 20}px)}}}}"
        "@keyframes off{0%,86%,100%{opacity:0}88%,97%{opacity:1}}@keyframes tw{50%{opacity:.25}}"
        "@keyframes sway{50%{transform:translateX(9px)}}@keyframes red{50%{opacity:.15}}"
        f".tr{{animation:run {13 if mobile else 17}s linear infinite}}"
        ".w0{animation:off 9s infinite}.w1{animation:off 13s 2s infinite}.w2{animation:off 17s 5s infinite}.w3{animation:off 21s 1s infinite}"
        ".st{animation:tw 5s ease-in-out infinite}.sb{animation:tw 7s 2s ease-in-out infinite}"
        ".gl{animation:sway 6s ease-in-out infinite}.rd{animation:red 1.6s steps(1) infinite}"
        f"@media(prefers-reduced-motion:reduce){{*{{animation:none!important}}.w0,.w1,.w2,.w3{{opacity:0}}.tr{{transform:translateX({W * .2:.0f}px)}}}}")
    s.add('<g clip-path="url(#card)">')
    s.rect(0, 0, W, base + 4, "url(#sky)")
    if t["stars"]:
        for i in range(34 if mobile else 60):
            s.circle(rng.uniform(0, W), rng.uniform(26, base * .62), rng.choice((.6, .8, 1.1)), "#DCE8FA",
                     f' class="{rng.choice(("st", "sb", ""))}" opacity="{rng.choice((.5, .7, .9))}"')
    ox, oy, r = (366, 214, 17) if mobile else (786, 66, 19)
    s.circle(ox, oy, r * 3.4, "url(#glow)")
    s.circle(ox, oy, r, t["orb"])

    # far city, then the bridge
    x = 0
    while x < W:
        w = rng.uniform(16, 44)
        h = rng.uniform(18, 58)
        s.rect(x, base - h, w + 1, h, t["far"], extra=' opacity=".75"')
        x += w
    sea_link(s, t, *((40, 330) if mobile else (215, 545)), base - 40)

    # the data
    step = W / len(weeks)
    max_h = 118 if mobile else 126
    tag = None
    for i, (d0, days) in enumerate(weeks):
        v, x = sum(days), i * step
        wr = random.Random(d0.isoformat())
        last = i == len(weeks) - 1
        if v:
            h = 13 + (max_h - 13) * (v / peak) ** .55
            tower(s, t, x + .6, base, step - 1.2, h, days, wr)
            if d0 == busiest[0]:
                tag = (x + step / 2, base - h)
        else:
            for k in range(2):
                palm(s, t, x + step * (.3 + .42 * k), base, wr.uniform(.75, 1.1))
        if last:   # this week is still going up
            h = 13 + (max_h - 13) * (v / peak) ** .55 if v else 0
            cx, cy = x + step * .5, base - max(h, 8) - 30
            s.path(f"M{n(cx)} {n(base - h)}V{n(cy)}M{n(cx - 30)} {n(cy + 4)}H{n(cx + 7)}M{n(cx)} {n(cy - 3)}L{n(cx - 28)} {n(cy + 4)}"
                   f"M{n(cx - 24)} {n(cy + 4)}v14", stroke=t["crane"], sw=1.3)
            s.circle(cx, cy - 3, 1.7, "#FF4D4D", ' class="rd"')
    if tag:
        tx, ty = tag
        s.path(f"M{n(tx)} {n(ty)}v-20", stroke=t["flag"], sw=1.2)
        s.path(f"M{n(tx)} {n(ty - 20)}l9 3.4l-9 3.4z", t["flag"])
        label = f"{peak} in one week"
        size = 16 if mobile else 12.5
        side = "start" if tx + 12 + measure(label, size, "bold") < W - 8 else "end"
        s.text(tx + (12 if side == "start" else -5), ty - 12, label, size, t["text"], "bold", side,
               halo=t["sky"][1] if theme == "dark" else None, halo_w=3)

    # water
    s.rect(0, base, W, 76, "url(#sea)")
    for i in range(22 if mobile else 44):
        s.rect(rng.uniform(0, W), base + rng.uniform(4, 30), rng.uniform(8, 34), 1.1, t["glint"], .5,
               f' opacity="{rng.uniform(.15, .5):.2f}"' + (' class="gl"' if i % 2 else ""))

    # viaduct, overhead line, train
    ry = base + 74
    s.rect(0, ry, W, 5, t["steel2"])
    s.rect(0, ry + 5, W, H, t["steel"])
    s.path(f"M0 {n(base + 21)}H{W}", stroke=t["steel"], sw=1)
    for px in range(60, W, 180):
        s.rect(px, base + 16, 2.6, 60, t["steel"])
        s.rect(px - 12, base + 19, 26, 1.8, t["steel"])
    s.add('<g class="tr">')
    train(s, base + 35, "#FFE9A6" if theme == "dark" else "#BFDDF2")
    s.add("</g>")

    # platform edge and the legend
    s.rect(0, ry + 8, W, 4, "#FFD21A")
    s.rect(0, ry + 12, W, H, t["platform"])
    upd = date.fromisoformat(data["updated"])
    if mobile:
        s.text(W / 2, H - 14, "Each tower is a week of my commits.", 16.5, t["note"], "body", "middle")
    else:
        s.text(20, H - 11, "Each tower is one week of my commits. More lit windows, more days pushed.", 14, t["note"])
        s.text(W - 20, H - 11, f"Redrawn {nice(upd)} {upd.year}", 14, t["note"], "body", "end")

    # platform canopy, sign, tagline
    s.rect(0, 0, W, 17, t["roof"])
    s.path("M0 17" + "".join(f"l7 8l7-8" for _ in range(W // 14 + 1)) + "V0H0z", t["roof"])
    line = f"{total:,} contributions above sea level"
    if mobile:
        station_sign(s, 26, 44, 368, 124, line, 17)
        s.text(26, 206, "I build multi-agent AI", 25, t["text"], "display")
        s.text(26, 236, "and the apps around it.", 25, t["text"], "display")
    else:
        station_sign(s, 34, 44, 372, 124, line, 17)
        s.text(438, 82, "I build multi-agent AI", 27, t["text"], "display")
        s.text(438, 114, "and the apps around it.", 27, t["text"], "display")
        s.text(438, 143, "Computer Engineering at Fr. CRCE, Bandra", 15, t["soft"], "bold")
    s.add("</g>")
    return s.render()
