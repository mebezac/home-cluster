#!/usr/bin/env python3
"""selfh.st data for the cluster-audit discovery sweep (SKILL.md section 4, "Discoveries").

  selfhst.py directory        every app in the selfh.st directory, one TSV row each, sorted by
                              selfh.st's "trending" score (high first). Columns: name, tags,
                              description, sso, license, stars, last_commit, trending, created,
                              added, repository, website.
  selfhst.py weekly [N]       the New Software, Weekly Trending and Project Updates cards of the
                              last N Self-Host Weekly issues (default 8). Columns: issue, section,
                              name, tag, editors_pick, ai, description, url.

Sources: https://r2.selfh.st/directory/software.json and metrics.json (the data behind
https://selfh.st/apps), and the issue pages https://selfh.st/weekly/YYYY-MM-DD (Fridays).
sso is the directory's own field: yes (built in), plugin, enterprise (paid tier only) or no.
"ai" is the newsletter card's data-ai attribute, copied as is (its meaning is not documented).
Run it with `python3 -I`. It only reads public pages; it writes nothing but stdout.
"""
import datetime
import html
import json
import re
import sys
import urllib.error
import urllib.request

UA = {"User-Agent": "Mozilla/5.0 (compatible; feed-reader)"}


def get(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60) as r:
        return r.read().decode("utf-8", "replace")


def clean(s):
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", s or ""))).strip()


def directory():
    soft = json.loads(get("https://r2.selfh.st/directory/software.json"))
    met = {a["id"]: a for a in json.loads(get("https://r2.selfh.st/directory/metrics.json"))["apps"]}
    tags = soft["tags"]
    rows = []
    for e in soft["entries"]:
        m = met.get(e["id"], {})
        rows.append([
            e["name"], ",".join(tags.get(str(t), str(t)) for t in e.get("tags", [])),
            e.get("description", ""), e.get("sso", ""), e.get("license", ""),
            m.get("stars", ""), m.get("commit", ""), m.get("trending", 0),
            e.get("created", ""), e.get("added", ""), e.get("repository", ""), e.get("website", ""),
        ])
    rows.sort(key=lambda r: -(r[7] or 0))
    print("\t".join(["name", "tags", "description", "sso", "license", "stars", "last_commit",
                     "trending", "created", "added", "repository", "website"]))
    for r in rows:
        print("\t".join(clean(str(x)) for x in r))


CARD = re.compile(r'<figure class="activity-card([^"]*)"([^>]*)>(.*?)</figure>', re.S)


def weekly(n):
    print("\t".join(["issue", "section", "name", "tag", "editors_pick", "ai", "description", "url"]))
    day = datetime.date.today()
    day -= datetime.timedelta(days=(day.weekday() - 4) % 7)  # the last Friday
    found = tries = 0
    while found < n and tries < n + 6:
        tries += 1
        issue = day.isoformat()
        day -= datetime.timedelta(days=7)
        try:
            page = get(f"https://selfh.st/weekly/{issue}/")
        except urllib.error.HTTPError:
            continue  # no issue that week
        found += 1
        for cls, attrs, body in CARD.findall(page):
            sec = re.search(r'data-section="([^"]+)"', attrs)
            sec = sec.group(1) if sec else ""
            if sec not in ("new_software", "trending", "project_updates"):
                continue
            name = re.search(r'data-project="([^"]*)"', attrs)
            ai = re.search(r'data-ai="([^"]*)"', attrs)
            url = re.search(r'class="activity-card-link" href="([^"]+)"', body)
            tag = re.search(r'class="activity-tag[^"]*"[^>]*>(.*?)</a>', body, re.S)
            desc = re.search(r'class="activity-text-container">(.*?)</div>', body, re.S)
            print("\t".join(clean(x) for x in [
                issue, sec, name.group(1) if name else "", tag.group(1) if tag else "",
                "yes" if "editors-pick" in cls else "", ai.group(1) if ai else "",
                desc.group(1) if desc else "", url.group(1) if url else ""]))


if __name__ == "__main__":
    if len(sys.argv) > 1 and sys.argv[1] == "directory":
        directory()
    elif len(sys.argv) > 1 and sys.argv[1] == "weekly":
        weekly(int(sys.argv[2]) if len(sys.argv) > 2 else 8)
    else:
        sys.exit(__doc__)
