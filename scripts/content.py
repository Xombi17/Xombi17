"""Everything you would edit by hand lives here."""
import hashlib
import re

LOGIN = "Xombi17"

# Repos that never show on the departures board: coursework and this one.
HIDE_REPOS = re.compile(r"(?i)^(xombi17|css-.*|dwm|fsd.*|.*(lab|practical|practicall|experiment|assignment|exp\d+|submissions?|-qb).*)$")
# Hidden without naming them here, since this file is public. To add one:
#   python3 -c "import hashlib; print(hashlib.sha256(b'repo-name').hexdigest()[:12])"
HIDE_QUIETLY = {"b00ab5f332b1"}


def listed(repo):
    return not HIDE_REPOS.match(repo) and hashlib.sha256(repo.lower().encode()).hexdigest()[:12] not in HIDE_QUIETLY


LINES = {
    "ai": ("AI and ML", "#E8503A"),
    "be": ("Backend", "#2F7DE1"),
    "fe": ("Frontend", "#18A071"),
    "cl": ("Data and cloud", "#E0A100"),
}

# Tickets: title, two-line pitch, big number, what it measures, stamp, lines it runs on, link
TICKETS = [
    dict(id="soi", title="Soi", pitch="Pay Thai shop QR codes straight from your own crypto wallet.",
         stat="8s", label="from paid to settled, on testnet", stamp=("PRIZE WINNER", "ETHCHIANGMAI 2026"),
         lines=["be", "fe", "cl"]),
    dict(id="wellsync", title="WellSync AI", pitch="Four agents negotiate your day. Any of them can veto the plan.",
         stat="<1.5s", label="for the agents to agree", stamp=("4TH NATIONALLY", "INNOV-AI, IIT HYDERABAD"),
         lines=["ai", "be", "fe", "cl"]),
    dict(id="fintel", title="FinTel AI", pitch="Stock research from SEC filings and live market data.",
         stat="15+", label="specialised agents", stamp=("FINALIST", "MUMBAI HACKS 2025"), lines=["ai", "be"]),
    dict(id="ulpin", title="3D ULPIN", pitch="Turns a flat floor plan into a 3D building on a real map.",
         stat="0.57", label="wall IoU, up from a 0.39 baseline", stamp=None, lines=["ai", "be", "fe"]),
    dict(id="beluga", title="Beluga", pitch="Spots wrecks, pipelines and lost fishing gear in sonar.",
         stat="6,820", label="held-out sonar images tested", stamp=None, lines=["ai", "be", "fe"]),
    dict(id="vyaparflow", title="VyaparFlow", pitch="Shopkeepers update stock by talking, in Hindi or Hinglish.",
         stat="Voice", label="first, on Android and web", stamp=None, lines=["be", "fe"]),
]

SIGNS = [
    ("portfolio", "Portfolio", None), ("resume", "Resume", None), ("linkedin", "LinkedIn", "linkedin"),
    ("contact", "Contact", None), ("instagram", "Instagram", "instagram"),
]
