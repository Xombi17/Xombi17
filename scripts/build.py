"""Redraw the profile. With GH_TOKEN set it fetches fresh data first.

    python scripts/build.py           # fetch if possible, then draw
    python scripts/build.py --draw    # draw from data/profile.json only

If GitHub cannot be reached the script stops before touching any image, so the
profile keeps yesterday's drawings instead of showing broken ones."""
import json
import os
import re
import sys
import urllib.request
from datetime import datetime, timedelta, timezone

import departures
import game
import railmap
import skyline
import tickets
from content import LOGIN, SIGNS, TICKETS, listed

ROOT = game.ROOT
DATA = ROOT / "data" / "profile.json"
README = ROOT / "readme.md"
ASSETS = ROOT / "assets"
IST = timezone(timedelta(hours=5, minutes=30))

QUERY = """query($login:String!,$prs:String!){
  user(login:$login){
    followers{totalCount}
    pullRequests(states:MERGED){totalCount}
    repositories(first:40,ownerAffiliations:OWNER,privacy:PUBLIC,isFork:false,orderBy:{field:PUSHED_AT,direction:DESC}){
      totalCount nodes{name pushedAt primaryLanguage{name}}}
    contributionsCollection{contributionCalendar{totalContributions weeks{contributionDays{date contributionCount}}}}
  }
  search(query:$prs,type:ISSUE,first:30){nodes{... on PullRequest{title url mergedAt repository{nameWithOwner stargazerCount}}}}
}"""


def fetch(token):
    body = {"query": QUERY, "variables": {
        "login": LOGIN, "prs": f"author:{LOGIN} is:pr is:merged is:public -user:{LOGIN} sort:updated-desc"}}
    req = urllib.request.Request("https://api.github.com/graphql", json.dumps(body).encode(), {"Authorization": f"Bearer {token}"})
    with urllib.request.urlopen(req, timeout=30) as r:
        out = json.load(r)
    if out.get("errors"):
        raise SystemExit(f"GitHub API: {out['errors'][0]['message']}")
    u = out["data"]["user"]
    cal = u["contributionsCollection"]["contributionCalendar"]
    days = [d for w in cal["weeks"] for d in w["contributionDays"]]
    prs = [p for p in out["data"]["search"]["nodes"] if p]
    return {
        "updated": datetime.now(IST).date().isoformat(),
        "total": cal["totalContributions"], "start": days[0]["date"],
        "counts": [d["contributionCount"] for d in days],
        "followers": u["followers"]["totalCount"], "merged_prs": u["pullRequests"]["totalCount"],
        "public_repos": u["repositories"]["totalCount"],
        "repos": [[r["name"], (r["primaryLanguage"] or {}).get("name", ""), r["pushedAt"]]
                  for r in u["repositories"]["nodes"] if listed(r["name"])],   # hidden repos never reach the saved data
        "upstream": [[p["repository"]["nameWithOwner"], p["repository"]["stargazerCount"], p["title"], p["url"], p["mergedAt"][:10]]
                     for p in prs if p["repository"]["stargazerCount"] >= 25][:3],
    }


def put(text, name, block):
    a, b = f"<!-- {name}:start -->", f"<!-- {name}:end -->"
    if a not in text or b not in text:
        raise SystemExit(f"readme.md has lost its {name} markers")
    return text[:text.index(a) + len(a)] + "\n" + block + "\n" + text[text.index(b):]


def upstream_line(data):
    if not data["upstream"]:
        return ""
    repo, stars, title, url, _ = data["upstream"][0]
    title = re.sub(r"([\\`*_\[\]<>|])", r"\\\1", title.strip())
    return f"Latest pull request merged into someone else's project: [{title}]({url}) in **{repo.split('/')[1]}** ({stars:,} stars)."


def draw_game(st):
    game.write_images(st)
    README.write_text(put(README.read_text("utf-8"), "game", game.readme_block(st)), "utf-8")


def draw(data):
    ASSETS.mkdir(exist_ok=True)
    out = {}
    for theme in ("light", "dark"):
        for small in (False, True):
            end = f"{theme}{'-small' if small else ''}.svg"
            out[f"skyline-{end}"] = skyline.render(data, theme, small)
            out[f"map-{end}"] = railmap.render(theme, small)
    out["departures.svg"] = departures.render(data)
    out["departures-small.svg"] = departures.render(data, True)
    for p in TICKETS:
        out[f"ticket-{p['id']}.svg"] = tickets.ticket(p)
    for key, label, icon in SIGNS:
        out[f"sign-{key}.svg"] = tickets.sign(label, icon)
    for name, svg in out.items():
        (ASSETS / name).write_text(svg, "utf-8")
    README.write_text(put(README.read_text("utf-8"), "upstream", upstream_line(data)), "utf-8")


if __name__ == "__main__":
    token = os.environ.get("GH_TOKEN")
    if token and "--draw" not in sys.argv:
        DATA.write_text(json.dumps(fetch(token), indent=1) + "\n")
    draw(json.loads(DATA.read_text()))
    state = game.load()
    game.save(state)
    draw_game(state)
