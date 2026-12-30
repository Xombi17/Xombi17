"""The stack as a rail map. Every capsule is a real project sitting on the lines it uses.

The layout is written once as (along, across) and transposed for phones."""
from content import LINES
from svgkit import Svg, n

ORDER = ["ai", "be", "fe", "cl"]
ROUTES = {   # (along, across) corner points
    "ai": [(34, 50), (256, 50), (292, 86), (416, 86), (482, 152), (650, 152), (704, 98), (806, 98)],
    "be": [(34, 145), (257, 145), (292, 110), (416, 110), (482, 176), (806, 176)],
    "fe": [(34, 240), (442, 240), (482, 200), (806, 200)],
    "cl": [(34, 335), (371, 335), (482, 224), (806, 224)],
}
STATIONS = [  # line, along, name, icon
    ("ai", 60, "Python", "python"), ("ai", 135, "scikit-learn", "sklearn"), ("ai", 210, "OpenCV", "opencv"),
    ("ai", 714, "YOLO", "yolo"), ("ai", 760, "LangGraph", "langgraph"), ("ai", 806, "MCP", "mcp"),
    ("be", 60, "FastAPI", "fastapi"), ("be", 135, "Node.js", "node"), ("be", 210, "Django", "django"),
    ("fe", 60, "TypeScript", "ts"), ("fe", 135, "React", "react"), ("fe", 210, "Next.js", "next"),
    ("fe", 285, "Tailwind", "tailwind"), ("fe", 360, "three.js", "three"),
    ("cl", 60, "PostgreSQL", "postgres"), ("cl", 135, "Supabase", "supabase"), ("cl", 210, "Redis", "redis"),
    ("cl", 285, "Docker", "docker"), ("cl", 360, "AWS", None),
]
STOPS = [  # project, along, lines it runs on, label tier (desktop), side
    ("FinTel AI", 354, ["ai", "be"], 0, -1),
    ("WellSync AI", 512, ["ai", "be", "fe", "cl"], 1, -1), ("3D ULPIN", 570, ["ai", "be", "fe"], 0, -1),
    ("Beluga", 628, ["ai", "be", "fe"], 1, -1), ("Soi", 599, ["be", "fe", "cl"], 0, 1),
    ("Vaxi Babu", 682, ["be", "fe", "cl"], 0, 1), ("Bidstand", 735, ["be", "fe", "cl"], 1, 1),
    ("VyaparFlow", 782, ["be", "fe"], 0, 1),
]
THEMES = {
    "light": dict(bg="#FBF8F1", grid="#EFE9DC", ink="#1B2433", soft="#5B6678", cap="#FFFFFF", capline="#1B2433"),
    "dark": dict(bg="#0F1826", grid="#17233A", ink="#EAF0FA", soft="#93A4C0", cap="#F4F7FC", capline="#05090F"),
}


def across_at(line, a):
    pts = ROUTES[line]
    for (a0, c0), (a1, c1) in zip(pts, pts[1:]):
        if a0 <= a <= a1:
            return c0 + (c1 - c0) * (a - a0) / (a1 - a0 or 1)
    raise ValueError(f"{line} does not reach {a}")


def smooth(pts, r=14):
    d = f"M{n(pts[0][0])} {n(pts[0][1])}"
    for p0, p, p1 in zip(pts, pts[1:], pts[2:]):
        def towards(q):
            dx, dy = q[0] - p[0], q[1] - p[1]
            ln = (dx * dx + dy * dy) ** .5
            k = min(r, ln / 2) / ln
            return p[0] + dx * k, p[1] + dy * k
        a, b = towards(p0), towards(p1)
        d += f"L{n(a[0])} {n(a[1])}Q{n(p[0])} {n(p[1])} {n(b[0])} {n(b[1])}"
    return d + f"L{n(pts[-1][0])} {n(pts[-1][1])}"


def render(theme, mobile=False):
    t = THEMES[theme]
    if mobile:
        W, H = 420, 1184
        def P(a, c):
            return 50 + (c - 50) * 1.07, 46 + a * 1.27 + max(0, a - 714) * .5
    else:
        W, H = 840, 400
        def P(a, c):
            return a, c + 18
    names = ", ".join(s[2] for s in STATIONS)
    s = Svg(W, H, "Tech stack drawn as a rail map",
            f"Four lines: {', '.join(v[0] for v in LINES.values())}. Stations: {names}. "
            f"Projects sit where lines meet: {'; '.join(p[0] + ' (' + ', '.join(LINES[x][0] for x in p[2]) + ')' for p in STOPS)}.")
    s.css.append("@media(prefers-reduced-motion:reduce){.mv{display:none}}")
    s.defs.append(f'<pattern id="gr" width="28" height="28" patternUnits="userSpaceOnUse"><path d="M28 0H0V28" fill="none" stroke="{t["grid"]}"/></pattern>')
    s.rect(0, 0, W, H, t["bg"], 14)
    s.rect(0, 0, W, H, "url(#gr)", 14)

    for key in ORDER:
        pts = [P(*p) for p in ROUTES[key]]
        d = smooth(pts)
        s.path(d, stroke=t["bg"], sw=14, extra=' stroke-linecap="round"')
        s.path(d, stroke=LINES[key][1], sw=9 if not mobile else 10, extra=' stroke-linecap="round" stroke-linejoin="round"')
    # little trains, one per line
    for i, key in enumerate(ORDER):
        d = smooth([P(*p) for p in ROUTES[key]])
        s.add(f'<g class="mv"><rect x="-13" y="-2.5" width="26" height="5" rx="2.5" fill="#fff"/>'
              f'<animateMotion dur="{17 + i * 3}s" begin="-{i * 5}s" repeatCount="indefinite" rotate="auto" calcMode="linear" '
              f'keyPoints="0.025;0.975;0.025" keyTimes="0;0.5;1" path="{d}"/></g>')

    fs = 16 if mobile else 12.5
    r = 19 if mobile else 14
    for key, a, name, icon in STATIONS:
        x, y = P(a, across_at(key, a))
        col = LINES[key][1]
        s.circle(x, y, r, t["cap"], f' stroke="{col}" stroke-width="{3.4 if mobile else 3}"')
        if icon:
            s.icon(icon, x, y, r * 1.12, "#16202F")
        else:
            s.text(x, y + r * .22, name, r * .68, "#16202F", "bold", "middle")
        if name == "LangGraph" and not mobile:
            s.text(x, y + r + 15, name, fs, t["ink"], "bold", "middle", halo=t["bg"])
        elif key == "ai" and a > 600 and not mobile:
            s.text(x, y - r - 7, name, fs, t["ink"], "bold", "middle", halo=t["bg"])
        else:
            s.text(x, y + r + (19 if mobile else 15), name, fs, t["ink"], "bold", "middle", halo=t["bg"], halo_w=7)

    for name, a, lines, tier, side in STOPS:
        pts = [P(a, across_at(k, a)) for k in lines]
        (x0, y0), (x1, y1) = pts[0], pts[-1]
        k = 9.5 if mobile else 8
        s.rect(x0 - k, y0 - k, x1 - x0 + 2 * k, y1 - y0 + 2 * k, t["cap"], k, f' stroke="{t["capline"]}" stroke-width="3"')
        for (x, y), ln in zip(pts, lines):
            s.circle(x, y, 3.6, LINES[ln][1])
        if mobile:
            right_edge = P(a, max(across_at(ln, a) for ln in ORDER if ln in lines or a > 640))[0]
            if side < 0 and a > 450:
                s.text(x0 - k - 8, y0 + 6, name, 18, t["ink"], "display", "end", halo=t["bg"], halo_w=6)
            else:
                s.text(right_edge + k + 8, y0 + 6, name, 17, t["ink"], "display", halo=t["bg"], halo_w=6)
        elif side < 0:
            ty = y0 - 16 - tier * 17
            if tier:
                s.path(f"M{n(x0)} {n(y0 - k - 1)}V{n(ty + 4)}", stroke=t["soft"], sw=1)
            s.text(x0, ty, name, 14, t["ink"], "display", "middle", halo=t["bg"])
        else:
            low = P(a, across_at("cl", a))[1]
            ty = low + 27 + tier * 18
            s.path(f"M{n(x0)} {n(y1 + k + 1)}V{n(ty - 13)}", stroke=t["soft"], sw=1) if tier or len(lines) == 2 else None
            s.text(x0, ty, name, 14, t["ink"], "display", "middle", halo=t["bg"])

    if mobile:
        for i, key in enumerate(ORDER):
            x, _ = P(0, 50 + 95 * i)
            label = {"cl": "Cloud"}.get(key, LINES[key][0].replace(" and ML", ""))
            s.rect(x - 42, 20, 84, 28, LINES[key][1], 6)
            s.text(x, 40, label, 16, "#fff" if key != "cl" else "#1B1503", "bold", "middle")
    else:
        # legend in the open space at the bottom right
        lx, ly = 470, 322
        for i, key in enumerate(ORDER):
            x, y = lx + (i % 2) * 150, ly + (i // 2) * 24
            s.rect(x, y - 4, 24, 8, LINES[key][1], 4)
            s.text(x + 33, y + 5, LINES[key][0], 14, t["ink"], "bold")
        s.rect(lx + 2, ly + 40, 20, 14, t["cap"], 7, f' stroke="{t["capline"]}" stroke-width="2.4"')
        s.text(lx + 33, ly + 52, "A project, on the lines it runs on", 14, t["soft"])
    return s.render()
