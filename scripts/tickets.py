"""Project cards drawn as old card-stock railway tickets, plus the sign buttons."""
from content import LINES
from svgkit import Svg, balance, measure, n

W, H = 415, 186


def ticket(p):
    names = ", ".join(LINES[k][0] for k in p["lines"])
    stamp = f" {p['stamp'][0].capitalize()}, {p['stamp'][1].title()}." if p["stamp"] else ""
    s = Svg(W, H, f"{p['title']}: {p['pitch']}", f"{p['stat']} {p['label']}.{stamp} Runs on {names}.")
    ink, soft, paper = "#1F1A12", "#5D5240", "#F7EBCF"
    # paper with punched sides
    r, notch, ny = 10, 9, 121
    d = (f"M{r} 0H{W - r}a{r} {r} 0 0 1 {r} {r}V{ny - notch}a{notch} {notch} 0 0 0 0 {2 * notch}V{H - r}a{r} {r} 0 0 1-{r} {r}"
         f"H{r}a{r} {r} 0 0 1-{r}-{r}V{ny + notch}a{notch} {notch} 0 0 0 0-{2 * notch}V{r}a{r} {r} 0 0 1 {r}-{r}z")
    s.defs.append(f'<clipPath id="p"><path d="{d}"/></clipPath>')
    s.defs.append('<pattern id="gl" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(28)">'
                  '<path d="M0 3H6" stroke="#E9D7AC" stroke-width="1"/></pattern>')
    s.add('<g clip-path="url(#p)">')
    s.rect(0, 0, W, H, paper)
    s.rect(0, 0, W, ny, "url(#gl)", extra=' opacity=".55"')
    x = 0
    step = W / len(p["lines"])
    for k in p["lines"]:
        s.rect(x, 0, step + 1, 9, LINES[k][1])
        x += step
    s.path(f"M{notch + 7} {ny}H{W - notch - 7}", stroke="#C9B78D", sw=1.6, extra=' stroke-dasharray="2 6" stroke-linecap="round"')
    s.text(22, 45, p["title"], 28, ink, "display")
    for i, ln in enumerate(balance(p["pitch"], 15.5, W - 48, "bold")):
        s.text(22, 71 + i * 21, ln, 15.5, soft, "bold")
    s.text(22, 164, p["stat"], 33, ink, "display")
    lx = 22 + measure(p["stat"], 33, "display") + 12
    room = W - lx - (62 if not p["stamp"] else 172)
    rows = balance(p["label"], 14, room)
    for i, ln in enumerate(rows):
        s.text(lx, (159 if len(rows) == 1 else 150 + i * 17), ln, 14, soft)
    if p["stamp"]:
        a, b = p["stamp"]
        w = max(measure(a, 17, "display", 30), measure(b, 9.6, "bold", 20)) + 22
        s.add(f'<g transform="rotate(-5 {n(W - 28 - w / 2)} 153)" opacity=".88">')
        s.rect(W - 20 - w, 134, w, 40, "none", 5, ' stroke="#B3261E" stroke-width="2.4"')
        s.text(W - 20 - w / 2, 153.5, a, 17, "#B3261E", "display", "middle", 30)
        s.text(W - 20 - w / 2, 167, b, 9.6, "#B3261E", "bold", "middle", 20)
        s.add("</g>")
    else:
        s.path(f"M{W - 46} 153h22m-8-8l8 8l-8 8", stroke=ink, sw=2.6, extra=' stroke-linecap="round" stroke-linejoin="round"')
    s.add("</g>")
    return s.render()


def sign(label, icon):
    """Platform-style direction sign."""
    size, h = 17, 40
    iw = 28 if icon else 26
    w = round(measure(label, size, "bold") + iw + 28)
    s = Svg(w, h, label)
    s.rect(0, 0, w, h, "#15130C", 7)
    s.rect(2, 2, w - 4, h - 4, "#FFD21A", 5.5)
    if icon:
        s.icon(icon, 23, h / 2, 18, "#15130C")
    elif label == "Resume":
        s.path("M16 11h9l5 5v13h-14zM25 11v5h5M19 20h8M19 24.500h8", stroke="#15130C", sw=2, extra=' stroke-linejoin="round" stroke-linecap="round"')
    elif label == "Contact":
        s.path("M14 13h18v14h-18zM14 14l9 7l9-7", stroke="#15130C", sw=2, extra=' stroke-linejoin="round"')
    else:
        s.circle(23, 20, 8.5, "none", ' stroke="#15130C" stroke-width="2"')
        s.path("M14.5 20h17M23 11.500q-7 8.5 0 17q7-8.5 0-17", stroke="#15130C", sw=1.7)
    s.text(12 + iw, 26, label, size, "#15130C", "bold")
    return s.render()
