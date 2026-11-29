# Discovery brief (template, cluster-audit §4 "Discoveries")

The parent copies this file into each discovery researcher's prompt (or points at it), with
`<scratchpad>` filled in, the researcher's sources (A or B below) named, and the "declined before"
list from the baseline report appended.

You are one of two parallel discovery researchers. Goal: find apps, tools and processes that do a
job this cluster does **not** do yet, and that this household would be glad to have. The owner
asked to be *delighted*: find things they likely do not know, not only the famous ones. A better
tool for a job we already do is a successor, not a discovery: list it at the end under "Successor
candidates" (one line each) and move on. **Do NOT change anything** in the repo or the cluster.

## What the cluster already does

- `<scratchpad>/apps.txt`: every Argo Application (public and private repos).
- `<scratchpad>/images-by-ns.txt`: every live image, by namespace.
- Repo: /home/zac/projects/home-cluster (`kubernetes/apps/<ns>/<app>/`, `CLAUDE.md`), private apps
  in ../home-cluster-private. Read an app's values when its job is unclear from the name.
Before you propose something, check that no app above already does its job. A media server is not
new because ours is Jellyfin; a photo app is not new because we run Immich and Lychee.

## Sources

**A: selfh.st and the web**
- `python3 -I .claude/skills/cluster-audit/selfhst.py directory > <scratchpad>/selfhst-dir.tsv`:
  all ~1,300 apps of https://selfh.st/apps with tags, description, `sso` (yes / plugin /
  enterprise / no), licence, stars, last commit and selfh.st's trending score. Filter with
  `awk -F'\t'` or Python, never read the whole file into your context. Start from trending,
  recently created (`created` in the last 18 months) and `sso=yes` rows, then walk the tags for
  jobs the cluster lacks.
- `python3 -I .claude/skills/cluster-audit/selfhst.py weekly 8`: the New Software, Weekly
  Trending and Project Updates cards of the last 8 Self-Host Weekly issues. `editors_pick=yes`
  is the editor's pick.
- One or two Tavily searches (`mcp__claude_ai_Tavily__tavily_search`) for "new self-hosted apps
  <month> <year>" and r/selfhosted "what I added to my homelab", to catch what selfh.st missed.

**B: peers and the owner's own bookmarks**
- `.claude/skills/cluster-audit/popular-images.sh images 400` and `... charts 300`: what the ~305
  home-ops repos on kubesearch run most, by repo count. Map each image or chart to its job and
  keep the jobs we lack. One product can appear under several registry names: sum them.
- The 3 most-starred active home-ops repos (`kubesearch.sh repo_grep_all` ranks them; `repo_clone`
  + `repo_list_files` to read the app list): what they run that we do not. Also take the peer
  survey's "capabilities we lack" if the parent pastes it.
- **Raindrop.io** (`mcp__claude_ai_Raindrop_io__find_collections`, `find_bookmarks`,
  `find_highlights`): the owner's own bookmarks, the strongest signal there is, because they
  already showed interest. Find the collections by name at run time (the IDs can change):
  Homelab and its children (Self-hosted, k8s cluster, home assistant), Dev › cli_tools,
  Dev › AI Coding, Tech › web tools, Blogs › To Try, and Unsorted. `find_bookmarks` returns up to
  150 per call: page through with `page`. Read the bookmark note and any highlight: they say why
  it was saved. A bookmarked app that is still not deployed is a top candidate; say when it was
  saved. If the Raindrop tools are missing in your session, say so: the parent runs them.
  **Privacy:** bookmarks are personal. Put bookmark titles, notes and dates only in your report,
  which goes into the private Artifact; the parent never writes them into repo files.

## Kinds of discovery (look for all three)

1. **Apps** for the household: things a person opens (recipes, a family calendar, a wiki, a
   flight tracker, a book tracker).
2. **Tools** for the cluster and the repo: operators, controllers, exporters, CLI tools,
   dashboards (for example a controller that a repo's procedure now does by hand).
3. **Processes**: a practice peers run that would remove a defect or a manual step here (a
   restore drill, a CI check, a Renovate rule, a chaos test), with a link to a peer file.

## Check each candidate with hard data

- `gh api repos/<o>/<r>`: stars, `pushed_at`, `archived`, licence; its releases (last date); commits
  and distinct authors in the last 90 days. Drop archived projects and projects with no commit in
  12 months. Flag a single maintainer, an "open core" or "fair code" licence, and a paid-only SSO.
- Fit with this repo (`CLAUDE.md`): OIDC built in is a strong plus (the house rule is "OIDC first";
  `sso=enterprise` means OIDC is paid). Central Postgres or valkey support, a non-root image, an
  official versioned image (we pin `tag@sha256`), amd64. Hobby apps get no alerts and the standard
  Kopiur tier, which makes them cheap.
- Cost: memory (compare with node headroom if the parent gives it), a PVC with a Kopiur backup, a
  GPU share, a new external dependency, data that only lives in the app.
- Delight: why would the owner smile? Name the moment it helps ("the kids' school calendar on the
  fridge tablet", "every flight you took on one globe").

## Report (your final message, text only)

One block per candidate, 10 to 15 candidates, the best first:

```
NAME: <name> (<repo or website link>) — kind: app | tool | process
does: <one sentence: what it does for THIS household or cluster>
why it fits: <house fit: OIDC, Postgres, valkey, image, no new job overlap>
found in: <selfh.st directory (trending N) | weekly <date> | kubesearch <n> repos | peer <repo> | Raindrop <collection>, saved <date>>
maturity: <stars>★, last release <date>, commits 90d <n>/<authors>, licence <id>
cost: <S|M|L> — <memory, PVC, GPU, external dependency>
delight: <one line>
verdict: try | consider | maybe later
```

Then "Successor candidates" (one line each: `our app → candidate | why`), then "Searches that
found nothing useful". Every number must come from a tool call you made in this session. If a
tool failed, say so. Keep the whole report under ~1500 words.
