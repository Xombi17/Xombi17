"""Play every open move, then reply and close.

    python scripts/play.py move     # apply open "c4|<column>" issues, redraw, queue the replies
    python scripts/play.py reply    # post the replies and close the issues (after the push)

It works through all open moves rather than only the one that triggered it, so
nothing is lost when several people play at once."""
import json
import os
import re
import sys
import urllib.request

import build
import game

REPO = os.environ.get("GITHUB_REPOSITORY", "")
QUEUE = os.path.join(os.environ.get("RUNNER_TEMP", "/tmp"), "replies.json")
USER = re.compile(r"[A-Za-z0-9][A-Za-z0-9_-]{0,60}(\[bot\])?")


def api(method, path, body=None):
    req = urllib.request.Request(f"https://api.github.com/repos/{REPO}{path}", json.dumps(body).encode() if body else None, {
        "Authorization": f"Bearer {os.environ['GH_TOKEN']}", "Accept": "application/vnd.github+json"}, method=method)
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.load(r)


def move():
    state, replies = game.load(), []
    for issue in api("GET", "/issues?state=open&sort=created&direction=asc&per_page=50"):
        m = game.TITLE.fullmatch(issue["title"].strip())   # titles are untrusted: only c4|1 to c4|7 gets through
        user = issue["user"]["login"]
        if "pull_request" in issue or not m or not USER.fullmatch(user):
            continue
        replies.append([issue["number"], game.play(state, int(m[1]) - 1, user)])
    if replies:
        game.save(state)
        build.draw_game(state)
    with open(QUEUE, "w") as f:
        json.dump(replies, f)
    print(f"{len(replies)} move(s) handled, turn {state['turn']}, {state['status']}")


def reply():
    with open(QUEUE) as f:
        for number, text in json.load(f):
            api("POST", f"/issues/{number}/comments", {"body": text})
            api("PATCH", f"/issues/{number}", {"state": "closed"})


if __name__ == "__main__":
    {"move": move, "reply": reply}[sys.argv[1]]()
