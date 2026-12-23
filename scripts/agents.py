"""Three agents that play Connect Four by arguing about it.

Attack and defence each propose a column. The manager looks a few moves ahead
and vetoes any proposal that loses by force, the same idea as WellSync AI."""
COLS, ROWS = 7, 6
ORDER = [3, 2, 4, 1, 5, 0, 6]
WIN = 100_000
DEPTH = 3   # moves the manager reads past its own. At 5 it almost never loses, which is no fun


def bit(c, r):
    return 1 << (c * 7 + r)


WINDOWS = [
    sum(bit(c + dc * i, r + dr * i) for i in range(4))
    for c in range(COLS) for r in range(ROWS) for dc, dr in ((1, 0), (0, 1), (1, 1), (1, -1))
    if c + 3 * dc < COLS and 0 <= r + 3 * dr < ROWS
]


class Board:
    """moves[0], moves[2], ... are the visitors'. The rest are the agents'."""

    def __init__(self, moves=()):
        self.side = [0, 0]   # visitors, agents
        self.height = [0] * COLS
        for i, c in enumerate(moves):
            self.drop(c, i % 2)

    def legal(self):
        return [c for c in ORDER if self.height[c] < ROWS]

    def drop(self, c, who):
        self.side[who] |= bit(c, self.height[c])
        self.height[c] += 1

    def lift(self, c, who):
        self.height[c] -= 1
        self.side[who] ^= bit(c, self.height[c])

    def won(self, who):
        b = self.side[who]
        for step in (1, 7, 6, 8):   # up, across, and the two diagonals
            pairs = b & (b >> step)
            if pairs & (pairs >> 2 * step):
                return True
        return False

    def winning_cells(self, who):
        b, cells = self.side[who], set()
        for w in WINDOWS:
            if b & w == w:
                cells |= {(c, r) for c in range(COLS) for r in range(ROWS) if w & bit(c, r)}
        return cells

    def lines(self, who, size):
        """Open lines of four holding exactly `size` of my discs and none of theirs."""
        me, them = self.side[who], self.side[1 - who]
        return sum(1 for w in WINDOWS if not them & w and (me & w).bit_count() == size)

    def potential(self, who):
        return self.lines(who, 3) * 12 + self.lines(who, 2) * 3 + self.lines(who, 1)


WEIGHT = (0, 1, 3, 12, 0)


def lead(b, who):
    """potential(who) minus potential(other), in one pass."""
    me, them, total = b.side[who], b.side[1 - who], 0
    for w in WINDOWS:
        x, y = me & w, them & w
        if x:
            if not y:
                total += WEIGHT[x.bit_count()]
        elif y:
            total -= WEIGHT[y.bit_count()]
    return total


def search(b, who, depth, alpha, beta, seen):
    """Negamax from `who`'s side, with alpha-beta and a table of positions already read."""
    if b.won(1 - who):
        return -(WIN + depth)
    moves = b.legal()
    if not moves:
        return 0
    key = (b.side[0], b.side[1], depth)
    if key in seen:
        kind, v = seen[key]
        if kind == 0 or (kind < 0 and v <= alpha) or (kind > 0 and v >= beta):
            return v
    if depth == 0:
        v = lead(b, who)
        seen[key] = (0, v)
        return v
    best, floor = -10 * WIN, alpha
    for c in moves:
        b.drop(c, who)
        v = -search(b, 1 - who, depth - 1, -beta, -alpha, seen)
        b.lift(c, who)
        best = max(best, v)
        alpha = max(alpha, v)
        if alpha >= beta:
            break
    seen[key] = (-1 if best <= floor else 1 if best >= beta else 0, best)
    return best


def after(b, c, who, fn):
    b.drop(c, who)
    v = fn()
    b.lift(c, who)
    return v


def attack(b):
    c = max(b.legal(), key=lambda c: (after(b, c, 1, lambda: b.won(1)), after(b, c, 1, lambda: b.potential(1))))
    if after(b, c, 1, lambda: b.won(1)):
        return c, "that wins it"
    if after(b, c, 1, lambda: b.lines(1, 3)) > b.lines(1, 3):
        return c, "makes a three"
    if after(b, c, 1, lambda: b.lines(1, 2)) > b.lines(1, 2):
        return c, "lines up a pair"
    return c, "best open ground"


def defence(b):
    threats = [c for c in b.legal() if after(b, c, 0, lambda: b.won(0))]
    if threats:
        return threats[0], "they win there next"
    c = min(b.legal(), key=lambda c: after(b, c, 1, lambda: b.potential(0)))
    if after(b, c, 1, lambda: b.lines(0, 3)) < b.lines(0, 3):
        return c, "breaks up their three"
    if after(b, c, 1, lambda: b.lines(0, 2)) < b.lines(0, 2):
        return c, "breaks up their pair"
    return c, "crowds them out"


def negotiate(moves):
    """Returns the column to play and a truthful record of how it was chosen."""
    b = Board(moves)
    a, a_why = attack(b)
    d, d_why = defence(b)
    seen = {}
    scores = {c: after(b, c, 1, lambda: -search(b, 0, DEPTH, -10 * WIN, 10 * WIN, seen)) for c in b.legal()}
    best = max(scores, key=lambda c: scores[c])   # ties go to the middle, because legal() is ordered that way

    def bad(c):
        if scores[c] <= -WIN < scores[best]:
            return "loses by force"
        if scores[c] < WIN <= scores[best]:
            return "misses a win"
        return None

    vetoes = {name: why for name, c in (("attack", a), ("defence", d)) if (why := bad(c))}
    ok = [c for name, c in (("attack", a), ("defence", d)) if name not in vetoes]
    pick = max(ok, key=lambda c: scores[c]) if ok else best
    if len(vetoes) == 2:
        verdict = f"Vetoed both. Playing {pick + 1}."
    elif vetoes:
        who, why = next(iter(vetoes.items()))
        verdict = f"Vetoed {who}: {why}."
    elif a == d:
        verdict = "Both agree, so no argument."
    else:
        verdict = f"Sided with {'attack' if pick == a else 'defence'}."
    if scores[best] <= -WIN:
        verdict = "Every move loses. Well played."
    return pick, {"attack": [a, a_why], "defence": [d, d_why], "vetoed": sorted(vetoes), "manager": [pick, verdict]}
