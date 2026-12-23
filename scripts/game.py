"""Connect Four state, drawing, and the README block. Visitors are yellow, the agents are red."""
import json
import re
from pathlib import Path
from urllib.parse import quote

from agents import COLS, ROWS, Board, negotiate
from content import LOGIN
from svgkit import Svg, measure, n

ROOT = Path(__file__).resolve().parent.parent
STATE = ROOT / "data" / "game.json"
OUT = ROOT / "assets" / "game"
FRESH = {"turn": 0, "game": 1, "moves": [], "status": "playing", "talk": None,
         "score": {"visitors": 0, "agents": 0, "draws": 0}, "recent": [], "players": {}}
TITLE = re.compile(r"c4\|([1-7])")
YELLOW, RED = "#FFD21A", "#F0503C"
FRAME, HOLE = "#1F4E9E", "#0D1B33"


def load():
    return json.loads(STATE.read_text()) if STATE.exists() else json.loads(json.dumps(FRESH))


def save(st):
    STATE.write_text(json.dumps(st, indent=1) + "\n")


def play(st, col, user):
    """One visitor move and the agents' reply. Returns the message for the issue."""
    if st["status"] != "playing":
        st.update(game=st["game"] + 1, moves=[], status="playing", talk=None)
    b = Board(st["moves"])
    if col not in b.legal():
        return f"Column {col + 1} is full, so nothing changed. Pick another one on [the board](https://github.com/{LOGIN})."
    st["turn"] += 1
    st["moves"].append(col)
    st["talk"] = None
    me = st["players"].setdefault(user, {"moves": 0, "wins": 0})
    me["moves"] += 1
    st["recent"] = ([[user, col]] + st["recent"])[:3]
    b.drop(col, 0)
    link = f"[See the board](https://github.com/{LOGIN})."
    if b.won(0):
        st["status"] = "visitors"
        st["score"]["visitors"] += 1
        me["wins"] += 1
        return f"Four in a row. You beat all three agents. {link}"
    if b.legal():
        reply, st["talk"] = negotiate(st["moves"])
        st["moves"].append(reply)
        b.drop(reply, 1)
        t = st["talk"]
        said = (f"You played column {col + 1}.\n\n"
                f"- Attack wanted {t['attack'][0] + 1}: {t['attack'][1]}\n"
                f"- Defence wanted {t['defence'][0] + 1}: {t['defence'][1]}\n"
                f"- Manager played {reply + 1}. {t['manager'][1]}\n\n")
        if b.won(1):
            st["status"] = "agents"
            st["score"]["agents"] += 1
            return said + f"That is four in a row for the agents. The next move starts a new game. {link}"
        if b.legal():
            return said + link
    else:
        said = f"You played column {col + 1}.\n\n"
    st["status"] = "draw"
    st["score"]["draws"] += 1
    return said + f"The board is full, so it is a draw. The next move starts a new game. {link}"


# drawing

C, HEAD, FOOT = 52, 44, 14
BH = HEAD + ROWS * C + FOOT


def column(st, c, width):
    b = Board(st["moves"])
    who_won = {"visitors": 0, "agents": 1}.get(st["status"])
    win = b.winning_cells(who_won) if who_won is not None else set()
    last = {}   # newest visitor and agent discs get to fall in
    h = [0] * COLS
    for i, m in enumerate(st["moves"]):
        last[i % 2] = (m, h[m])
        h[m] += 1
    full = h[c] >= ROWS and st["status"] == "playing"
    s = Svg(C, BH, f"Column {c + 1}" + (", full" if full else ""))
    left, right = c == 0, c == COLS - 1
    s.rect(0, 0, C, HEAD - 6, "none")
    col = "#8A94A6" if full else "#15130C"
    s.rect(5, 3, C - 10, 32, "#C9CED8" if full else YELLOW, 7, "" if full else ' stroke="#15130C" stroke-width="2"')
    s.text(18.5, 25.5, str(c + 1), 18, col, "display", "middle")
    s.path("M35 11v13m-5-5l5 5l5-5" if not full else "M30 14l9 9m0-9l-9 9", stroke=col, sw=2.4,
           extra=' stroke-linecap="round" stroke-linejoin="round"')
    r = 12
    y0, y1 = HEAD - 2, BH - 4
    s.path(f"M{r if left else 0} {y0}H{C - r if right else C}" + (f"a{r} {r} 0 0 1 {r} {r}V{y1 - r}a{r} {r} 0 0 1-{r} {r}" if right else f"V{y1}")
           + (f"H{r}a{r} {r} 0 0 1-{r}-{r}V{y0 + r}a{r} {r} 0 0 1 {r}-{r}" if left else "H0") + "z", FRAME)
    for x in ([] if left else [0]) + ([] if right else [C - 1.5]):   # slot edges, so zoomed-in seams look intended
        s.rect(x, y0, 1.5, y1 - y0, "#173E80")
    css = []
    for row in range(ROWS):
        cx, cy = C / 2, HEAD + 4 + (ROWS - 1 - row) * C + C / 2
        s.circle(cx, cy, 21, HOLE)
        mask = b.side[0] >> (c * 7 + row) & 1, b.side[1] >> (c * 7 + row) & 1
        if not any(mask):
            continue
        who = 0 if mask[0] else 1
        fill, rim = (YELLOW, "#C99A00") if who == 0 else (RED, "#A92A1B")
        cls = ""
        if last.get(who) == (c, row):
            cid = f"clip{row}"
            s.defs.append(f'<clipPath id="{cid}">' + "".join(
                f'<circle cx="{cx}" cy="{HEAD + 4 + k * C + C / 2}" r="21"/>' for k in range(ROWS)) + "</clipPath>")
            fall = cy - HEAD + 30
            css.append(f"@keyframes f{who}{{from{{transform:translateY(-{n(fall)}px)}}}}"
                       f".f{who}{{animation:f{who} {.35 + fall / 900:.2f}s {.4 if who == 0 else 1.7}s cubic-bezier(.5,0,.9,.6) backwards}}")
            s.add(f'<g clip-path="url(#{cid})">')
            cls = f' class="f{who}"'
        s.add(f"<g{cls}>")
        s.circle(cx, cy, 21, fill)
        s.circle(cx, cy, 14.5, "none", f' stroke="{rim}" stroke-width="2.4" opacity=".7"')
        s.add("</g>" + ("</g>" if cls else ""))
        if (c, row) in win:
            s.circle(cx, cy, 19.5, "none", ' stroke="#fff" stroke-width="4" class="win"')
            css.append("@keyframes win{50%{opacity:.2}}.win{animation:win 1.4s 3s infinite}")
    s.css = sorted(set(css)) + (["@media(prefers-reduced-motion:reduce){*{animation:none!important}}"] if css else [])
    return s.render(width)


def panel(st, mobile=False):
    W, H = (420, 452) if mobile else (466, BH)
    s = Svg(W, H, "How the agents picked their last move")
    ink, soft, line = "#EAF0FA", "#9FB0CC", "#24385C"
    s.rect(0, 0, W, H, "#0F1A2E", 14)
    k = 1.14 if mobile else 1
    pad = 22
    head = {"playing": "Your move. Yellow drops next.", "visitors": "A visitor beat the agents.",
            "agents": "The agents took that one.", "draw": "Full board. A draw."}[st["status"]]
    s.text(pad, 40 * k, head, 21.5 if not mobile else 23, ink, "display")
    t = st["talk"]
    y = 76 * k
    idle = {"attack": "looks for its own four", "defence": "looks for yours", "manager": "reads ahead and can veto either one"}
    for name, col in (("attack", "#F0503C"), ("defence", "#5AA2F5"), ("manager", "#FFD21A")):
        vetoed = bool(t) and name in t["vetoed"]
        s.rect(pad, y - 17 * k, 5, 40 * k, col, 2.5)
        s.text(pad + 16, y, name.capitalize(), 16 * k, ink, "bold")
        say = t[name][1] if t else idle[name]
        s.text(pad + 16, y + 20 * k, say[0].upper() + say[1:], 14 * k, soft)
        if t:
            tag = f"{'plays' if name == 'manager' else 'wants'} {t[name][0] + 1}"
            tw = measure(tag, 14 * k, "bold") + 20
            x = W - pad - tw
            s.rect(x, y - 15 * k, tw, 26 * k, col if name == "manager" else "none", 13 * k, f' stroke="{col}" stroke-width="1.6"')
            s.text(x + tw / 2, y + 3 * k, tag, 14 * k, "#15130C" if name == "manager" else col, "bold", "middle")
            if vetoed:
                s.path(f"M{n(x - 6)} {n(y + 6 * k)}L{n(x + tw + 6)} {n(y - 10 * k)}", stroke="#fff", sw=2.6, extra=' stroke-linecap="round"')
        y += 58 * k
    y -= 12 * k
    s.path(f"M{pad} {n(y)}H{W - pad}", stroke=line, sw=1.5)
    sc = st["score"]
    cw = (W - 2 * pad) / 3
    for i, (lab, v, col) in enumerate((("Visitors", sc["visitors"], YELLOW), ("Agents", sc["agents"], RED), ("Draws", sc["draws"], ink))):
        s.text(pad + i * cw, y + 40 * k, str(v), 30 * k, col, "display")
        s.text(pad + i * cw + measure(str(v), 30 * k, "display") + 8, y + 39 * k, lab, 14 * k, soft)
    y += 62 * k
    s.path(f"M{pad} {n(y)}H{W - pad}", stroke=line, sw=1.5)
    if st["recent"]:
        s.text(pad, y + 27 * k, "Last to play", 14 * k, soft)
        for i, (u, c) in enumerate(st["recent"][:2]):
            name = u if len(u) <= 22 else u[:20] + ".."
            s.text(pad + 100 * k, y + (27 + i * 21) * k, f"@{name} in {c + 1}", 14 * k, ink, "bold")
    else:
        s.text(pad, y + 27 * k, "Nobody has played yet. Be the first.", 14.5 * k, ink, "bold")
    return s.render()


def write_images(st):
    OUT.mkdir(parents=True, exist_ok=True)
    for f in OUT.glob("*.svg"):
        f.unlink()
    v = st["turn"]   # a new name every turn, so no cache can show an old board
    for c in range(COLS):
        (OUT / f"{v}-{c + 1}.svg").write_text(column(st, c, C))
        (OUT / f"{v}-{c + 1}-s.svg").write_text(column(st, c, 38))
    (OUT / f"{v}-talk.svg").write_text(panel(st))
    (OUT / f"{v}-talk-s.svg").write_text(panel(st, True))


def pic(src, small, alt):
    return f'<picture><source media="(max-width: 700px)" srcset="{small}"><img src="{src}" alt="{alt}"></picture>'


def readme_block(st):
    v, h, cells = st["turn"], [0] * COLS, []
    for m in st["moves"]:
        h[m] += 1
    body = quote("Press the green button to make this move. A bot plays it, replies here and closes the issue in under a minute.")
    for c in range(COLS):
        full = st["status"] == "playing" and h[c] >= ROWS
        img = pic(f"assets/game/{v}-{c + 1}.svg", f"assets/game/{v}-{c + 1}-s.svg", f"Column {c + 1} is full" if full else f"Drop in column {c + 1}")
        url = f"https://github.com/{LOGIN}/{LOGIN}/issues/new?title={quote(f'c4|{c + 1}')}&amp;body={body}"
        cells.append(img if full else f'<a href="{url}">{img}</a>')
    t = st["talk"]
    alt = ("The agents have not moved yet." if not t else
           f"Attack wanted {t['attack'][0] + 1}, defence wanted {t['defence'][0] + 1}, the manager played {t['manager'][0] + 1}. {t['manager'][1]}")
    return "".join(cells) + "\n" + pic(f"assets/game/{v}-talk.svg", f"assets/game/{v}-talk-s.svg", alt)
