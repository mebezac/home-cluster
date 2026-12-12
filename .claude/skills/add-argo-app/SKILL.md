---
name: add-argo-app
description: >-
  Add a NEW application to this home-cluster repo as an ArgoCD Application using
  the bjw-s app-template Helm chart. Use whenever the user wants to add, create,
  onboard, deploy, "set up", or "stand up" a new app, point at a GitHub repo /
  README / project URL to "run this in the cluster", or translate a Flux
  HelmRelease / docker-compose / plain manifests into this repo's GitOps layout,
  or says "add <app> to argo" / "deploy <app>" / "I want to run <app>" / "make
  an app for <x>". Spawns subagents to deep-read the upstream project's FULL
  README/docs (installation, every env/config knob, and optional add-ons that
  fit this repo's style), presents the optional choices via the question tool
  for a fully-fleshed-out — not bare-bones — deploy, then scaffolds the full
  directory (values.yaml + Argo Application,
  plus ExternalSecrets from 1Password when needed), wires the house patterns (internal
  Envoy Gateway HTTPRoute on laboratory.casa, Longhorn persistence, runAs 3000 security context,
  central Postgres (CNPG-managed role + Database), central valkey, a Kopiur
  backup for every stateful PVC), pins images to tag@sha256,
  commits GitOps-first, and verifies the app synced Healthy via the argocd +
  kubernetes MCP. Reach for this any time a new workload needs to exist in the
  cluster. If the user wants the app kept private (in ../home-cluster-private),
  use add-private-argo-app instead.
---

# Add a new ArgoCD app (bjw-s app-template, GitOps-first)

Scaffold a new application so ArgoCD deploys it: an app directory with
`values.yaml` (+ ExternalSecrets if needed) and an Argo `Application`
manifest. **Never** `kubectl apply` / `helm install` — edit files, commit, push;
the app-of-apps parent picks it up and ArgoCD reconciles. Use the kubernetes +
argocd MCP only to *verify* the result.

`AGENTS.md` at the repo root is the exhaustive values.yaml cookbook (every
persistence/route/security/probe/sidecar/cronjob pattern). This skill is the
workflow + the facts that drift; open `AGENTS.md` for any pattern not covered
here.

## Resolving unknowns — the escalation ladder

You will hit things you're unsure how to express in this repo's conventions (an
odd env var, a chart quirk, where a mount goes, how another app handled a DB).
**Do not guess and do not jump straight to asking the user.** Climb this ladder
in order, stopping at the first rung that answers it:

1. **Search this repo first.** Almost every pattern already exists here. `grep`
   / `ls` for a similar app (`grep -rl "<thing>" kubernetes/apps/`), read its
   `values.yaml` and Argo manifest, and copy the shape. Consult `AGENTS.md`.
   This repo is the source of truth — match it over any external "best practice".
2. **Only if it's genuinely novel here**, research externally:
   - **Context7 connector** (`mcp__claude_ai_Context7__resolve-library-id`, then
     `mcp__claude_ai_Context7__query-docs`) — for the upstream app's / Helm chart's /
     library's own docs (config keys, required env, ports).
   - **Tavily connector** (`mcp__claude_ai_Tavily__tavily_search`, Exa as the
     fallback) — for the general web (the project's README, docker-hub page,
     GitHub issues, "how to run X in kubernetes").
   - **git-grep MCP** (`mcp__git-grep__searchGitHub`) — to see how *other people*
     run the same image (search their compose files / Helm values / k8s manifests).
3. **Still lost → ask the user.** Only after the repo and research come up empty.
   Ask a specific, narrow question (the one fact you're missing), not an open one.

Note in your reasoning which rung answered each unknown, so the user can see
what was derived vs. what was assumed.

## Phase 0a — Deep-read the source (ALWAYS via subagents)

The goal is a **fully fleshed-out** app on the first go, not a bare-bones one.
Bare-minimum installs that miss the optional-but-obvious config (SSO, metrics,
a second volume the app really wants) are a failure of this skill.

Assume a **container image exists** (this repo only runs containers) — if you
truly can't find one, that's a stop-and-ask.

**Always spawn subagents** to read the FULL documentation — not just the first
screen of the README. Fan out (single message, parallel `Agent` calls) with
**three research tracks**; give each the project URL/repo and this repo's house
patterns (`AGENTS.md` + the Repo-facts table above) so they know what "fits our
style" means:

1. **Installation** — the complete run story: official image(s) + registry, all
   exposed **ports**, every **volume/path** that must persist, required
   **backing services** (Postgres/redis/etc.), health endpoint, run-as-user /
   capability requirements, and any first-run/bootstrap steps. Read the README
   end-to-end plus `docker-compose.yml` / `Dockerfile` / `helm/` / `docs/`.
2. **Env vars / config** — the EXHAUSTIVE list of configuration knobs (env vars,
   config-file keys, CLI flags). For each: name, purpose, default, required vs
   optional, and secret vs non-secret. Chase the dedicated config/reference doc,
   not just the quickstart.
3. **Optional configs / add-ons that fit THIS repo** — first, a yes/no with
   evidence: **does the app support OIDC / OAuth2 login?** If yes, Authelia OIDC is
   MANDATORY, not an option (CLAUDE.md "Login: OIDC first"): the brief must give the
   exact OIDC settings, the redirect URIs, how to turn the built-in login off, and
   whether the app can take a custom client_id (we always use a random 72-char ID).
   Then the real options that fit our conventions: Prometheus metrics + ServiceMonitor,
   external-vs-internal Gateway, central Postgres/valkey instead of bundled,
   extra persistence, sidecars, cron/maintenance jobs, backups. The subagent
   should return each as a concrete "we could also enable X (needs Y)" option
   with the config it requires.

Tell each subagent: read the FULL docs (follow links into `docs/`), and return a
compact structured brief — **outcomes not process, under ~2000 chars**. Cite
where each fact came from. If a subagent hits an unknown, it climbs the
escalation ladder (repo → Context7/Tavily/git-grep) before giving up.

Then resolve the **image version → sha256 digest** yourself (subagents may not
have registry access) and merge the three briefs into one derived shape:
image, ports, env (secret vs not), volumes, backing services, plus the menu of
optional add-ons.

## Phase 0a.1 — Present options, get the user's call

Do NOT silently pick the fleshed-out config — surface the choices. Use the
**AskUserQuestion** tool to let the user opt into the add-ons track #3 surfaced
(and any genuine forks: which optional datastore, expose externally or keep
internal, which optional volumes). **OIDC is not one of the questions**: if the
app supports it, wire Authelia OIDC (random client_id, built-in login off); ask
only which lldap groups may log in. Forward auth is the fallback for apps with no
OIDC. Group related toggles; offer a
sensible default per the Repo-facts patterns. Anything the docs left ambiguous
that research couldn't settle goes here too.

Bare essentials (image/ports/required env/required volumes/required DB) don't
need a question — they're mandatory. Ask only about the **optional** dimensions,
so the user shapes how fleshed-out it gets. Then carry their answers into
Phase 0b.

## Repo facts (verify before trusting — some drift)

| Fact | Value |
|-|-|
| App dir | `kubernetes/apps/<namespace>/<app>/` |
| Argo Application | `kubernetes/argo/apps/<namespace>/<app>.yaml` |
| Chart repo | `ghcr.io/bjw-s-labs/helm` (NOT the github.io URL) |
| app-template version | **5.3.0** (all apps as of 2026-11-14; ALWAYS confirm with `grep -rh 'chart: app-template' -A1 kubernetes/argo/apps/`) |
| Git repoURL | `https://github.com/mebezac/home-cluster.git` |
| Argo app namespace / project | `argo-system` / `kubernetes` |
| Domain | `laboratory.casa` (no TLS block — the Gateway terminates TLS). `heremag.free` / `zac.pizza` also work on `envoy-external` but need a hand-added CNAME (see Gotchas) |
| Gateways (ns `network`) | `envoy-internal` (LAN, default) / `envoy-external` (internet via cloudflared). HTTPRoutes only — ingress-nginx is gone |
| Authelia | route label `auth: authelia`; needs an `authelia` SecurityPolicy in the route's namespace (exists in `network`) |
| Central Postgres (CNPG) | host `postgres-17-cluster-rw.database.svc.cluster.local` |
| Central PG roles + DBs | CNPG-managed: `managed.roles` in `kubernetes/apps/database/postgres-17-cluster/postgres-17-cluster.yaml`, `Database` CRs in its `databases.yaml` (NO postgres-init, NO superuser password in app namespaces) |
| Central valkey (redis) | `valkey.valkey.svc.cluster.local:6379`; one ACL user + DB index per app (Phase 3) |
| Default run-as user | `3000` |
| Backups | Kopiur: one `kubernetes/charts/kopiur-backup` source per PVC + `dataSourceRef` to its Restore (CLAUDE.md "Backups"; NAS volumes: `copyMethod: Direct`, no populator). Alert `PVCNotBackedUp` catches a PVC with none |
| NAS (TrueNAS NFS) | no StorageClass: `type: nfs` for existing media, or a dataset in `~/projects/truenas-terraform/k8s-volumes.tf` + static PV/PVC (`nfs-pv.yaml`). CLAUDE.md "NAS volumes" |

The app-of-apps parent (`kubernetes/argo/apps.yaml`, app `apps`) directory-
recurses `kubernetes/argo/apps/**` and auto-syncs — dropping a new
`Application` file there is all it takes to register the app.

## Phase 0b — Settle the deployment decisions

With the runtime shape from 0a and the user's add-on choices from 0a.1 in hand,
pin down the repo-side choices:

1. **App name + namespace.** Namespace = app name unless it belongs to an
   existing functional group (e.g. `observability/`, `security/`, `media/`,
   `database/`). Check `ls kubernetes/apps/` for an existing group.
2. **Chart.** Default is bjw-s `app-template` (a single container/workload). If
   the app ships its own upstream Helm chart the user prefers, note its
   repoURL + chart + version (see the multi-source note below) — but most apps
   here use app-template even for third-party images.
3. **Image pin.** ALWAYS an explicit released version — **never `latest`** (or
   any moving tag) if it can be avoided. Where possible **pin the digest too**:
   `tag: X.Y.Z@sha256:...`. Only fall back to `latest@sha256:` if the image
   publishes no versioned tags at all. Resolve the digest yourself.
4. **Route?** `envoy-internal` (default) vs `envoy-external`, optionally +
   Authelia (`auth: authelia` label); pick a subdomain by function. Map 0a's
   port to the service/route. Never attach one route to both Gateways.
   A non-`laboratory.casa` hostname (`heremag.free`, `zac.pizza`) adds a
   manual DNSEndpoint step — see Gotchas.
5. **Persistence.** Turn 0a's volume paths into `persistence` entries. Almost
   always **Longhorn** (`storageClass: longhorn`, `ReadWriteOnce`) — reach for
   anything else only with a specific reason (see the storage-class table in
   `AGENTS.md`: `longhorn-single-replica` for throwaway data, `emptyDir` for scratch
   the app can lose, the NAS for bulk media: existing media shares as
   `type: nfs`, or a new NAS volume = a dataset in truenas-terraform plus a
   static PV/PVC in `nfs-pv.yaml` and `existingClaim`, no `dataSourceRef`.
   Follow CLAUDE.md "NAS volumes": there is no NAS StorageClass).
   **Size small — smaller than you think.** Expanding a Longhorn PVC later is
   trivial; shrinking is not. Plenty of apps here live happily on 128Mi. Size by
   what's actually stored:
   - config / SQLite / small state → `128Mi`–`1Gi`
   - app data that grows slowly (docs, uploads) → a few Gi
   - media / recordings / backups → tens of Gi+, and consider a NAS volume
     instead of Longhorn for genuinely large bulk data (CLAUDE.md "NAS volumes").
   When unsure, pick the smaller number.
   **Every chart-managed PVC gets `suffix: <key>`** (see Gotchas).
5b. **Backups (Kopiur) — the default, not an option.** Every PVC that holds
   state gets a `kopiur-backup` source in the Argo app AND a `dataSourceRef` to
   its Restore in values.yaml, in the FIRST commit (templates in Phase 1, rule in
   CLAUDE.md "Backups"). Do not ask the user whether they want backups, and do
   not leave them out because the app is a "trial": a trial that holds data needs
   a backup more, and `dataSourceRef` cannot be added once the PVC exists.
   Use tier `standard` (daily). `critical` (every 6 h) is only for core services
   (see CLAUDE.md "Backups"); ask the user before you pick it.
   Skip a PVC only for the special cases in CLAUDE.md (cache, scratch, CNPG,
   metrics and logs, valkey, bulk NAS media). A NAS volume worth restoring gets
   `copyMethod: Direct` and `restore.enabled: false` instead of a `dataSourceRef`.
   For a skip, add a comment in the Argo app that says why, and add the
   PVC to the skip list in `kubernetes/apps/kopiur-system/kopiur/backup-coverage-rule.yaml`;
   otherwise alert `PVCNotBackedUp` fires after 24 h.
6. **Secrets.** 0a's secret env → 1Password + ExternalSecret (Phase 2); non-secret env → `env:`.
7. **Database.** 0a's Postgres dep → **CNPG-managed role + Database on the central cluster** (Phase 3), not
   a bundled DB. redis → central valkey. Any other datastore → confirm with user.

If translating from Flux/compose/manifests, this is where their values land.
(`.agents/workflows/translate-flux-to-argo.md` has the Flux-specific mapping.)

## Phase 1 — Scaffold the files

Create `kubernetes/apps/<namespace>/<app>/values.yaml`:

```yaml
defaultPodOptions:
  securityContext:
    runAsNonRoot: true
    runAsUser: 3000
    runAsGroup: 3000
    fsGroup: 3000
    fsGroupChangePolicy: OnRootMismatch
    seccompProfile: { type: RuntimeDefault }

controllers:
  <app>:                                   # controller name = app name
    annotations:
      reloader.stakater.com/auto: "true"   # restart on secret/configmap change
    containers:
      app:
        image:
          repository: <registry>/<image>
          tag: <X.Y.Z>@sha256:<digest>
        env:
          TZ: America/New_York
        # envFrom: [{ secretRef: { name: <app>-secret } }]   # if secrets
        resources:
          requests: { cpu: 10m, memory: 128Mi }
          limits: { memory: 512Mi }

service:
  app:
    controller: <app>
    ports:
      http:
        port: <container-port>

route:                                     # omit whole block if no HTTP route
  app:
    # labels: { auth: authelia }           # Authelia forward auth — see Gotchas
    hostnames:
      - <subdomain>.laboratory.casa
    parentRefs:
      - name: envoy-internal               # or envoy-external — see AGENTS.md
        namespace: network
        sectionName: https
    rules:
      - backendRefs:
          - identifier: app                # must match the service key above
            port: http                     # port name or number

persistence:                              # omit if stateless
  data:
    type: persistentVolumeClaim
    suffix: data                           # REQUIRED: pins the name to <app>-data
    storageClass: longhorn
    accessMode: ReadWriteOnce
    size: 1Gi                              # right-size DOWN; easy to expand, not shrink (128Mi is common)
    # A new PVC fills from its latest Kopiur snapshot (Restore <app>-data from the
    # kopiur-backup source in the Argo app); a first install comes up empty.
    # Set it NOW: dataSourceRef is immutable once the PVC exists.
    dataSourceRef:
      apiGroup: kopiur.home-operations.com
      kind: Restore
      name: <app>-data
    globalMounts:
      - path: /data
```

Create the Argo Application at
`kubernetes/argo/apps/<namespace>/<app>.yaml`:

```yaml
apiVersion: argoproj.io/v1alpha1
kind: Application
metadata:
  name: <app>
  namespace: argo-system
  annotations:
    argocd.argoproj.io/sync-wave: "0"
spec:
  project: kubernetes
  sources:
    - repoURL: https://github.com/mebezac/home-cluster.git
      path: kubernetes/apps/<namespace>/<app>
      targetRevision: main
      ref: <app>-repo
    - repoURL: ghcr.io/bjw-s-labs/helm
      chart: app-template
      targetRevision: 5.3.0
      helm:
        releaseName: <app>
        valueFiles:
          - $<app>-repo/kubernetes/apps/<namespace>/<app>/values.yaml
    # Kopiur backups of <app>-data (kubernetes/charts/kopiur-backup). One source per
    # PVC that holds state; leave it out only for a skip case (CLAUDE.md "Backups").
    - repoURL: https://github.com/mebezac/home-cluster.git
      path: kubernetes/charts/kopiur-backup
      targetRevision: main
      helm:
        releaseName: <app>-data-backup
        valuesObject:
          pvc: <app>-data
          tier: standard                   # default; critical (every 6 h) only for core services
          mover:
            runAsUser: 3000                # the user that owns the files
          restore:
            enabled: true
  destination:
    name: in-cluster
    namespace: <namespace>
  syncPolicy:
    automated:
      allowEmpty: true
      prune: true
      selfHeal: true
    syncOptions:
      - CreateNamespace=true
```

- The `ref:` name must match `<app>-repo` and be consumed by the
  `$<app>-repo/...` valueFiles path. **Only include `ref:` when a second source
  actually uses `$<app>-repo`** — a single-source Application with an unconsumed
  `ref` nil-panics the app-controller.
- **Different upstream chart** (not app-template): swap the 2nd source's
  `repoURL`/`chart`/`targetRevision`. **Multi-component app** (e.g. app +
  worker): add another repo source (its own `ref`) + chart source per component,
  each with its own `releaseName` — mirror an existing multi-source app like
  `kubernetes/argo/apps/immich/`.

## Phase 2 — Secrets (External Secrets + 1Password, only if needed)

Secret values go into 1Password (vault `homelab`), never into git. **SOPS is frozen: never
create a `*.sops.yaml` file.** One Secret = one item (Secure Note, title = the Secret name,
one concealed field per key). The tool makes the item and the ExternalSecret:

```bash
OP_SERVICE_ACCOUNT_TOKEN="$(cat ~/.config/op/claude-workstation.token)" \
  .taskfiles/secrets/op-secret.py new --name <app>-secret --namespace <namespace> \
  --dir kubernetes/apps/<namespace>/<app> \
  --field SECRET_KEY=gen:64 --field API_KEY=env:API_KEY --rotation manual
```

- `KEY=gen[:LEN]` for values the app only needs to be random (session keys, internal
  tokens, passwords between our own services). These get the tag `rotation/agent`.
- `KEY=env:VAR` for a value the user gave you (a third-party API key): export it, never put
  it on a command line. `--rotation manual` for those, and for any key that encrypts data or
  pairs devices (rotating it breaks something).
- Then list the file in the app's `kustomization.yaml`:
  ```yaml
  apiVersion: kustomize.config.k8s.io/v1beta1
  kind: Kustomization
  resources:
    - <app>-secret.externalsecret.yaml
  ```
- A value that contains another secret (`DATABASE_URL` with the role password, a redis URL
  with the valkey password) is a template in the ExternalSecret, not a copy: see Phase 3.

Wire it into the container with `envFrom: [{ secretRef: { name: <app>-secret } }]`
For non-secret config files use a kustomize `configMapGenerator`
(AGENTS.md → ConfigMaps). Change a value later with
`.taskfiles/secrets/op-secret.py set <title> --field KEY=gen:64`.

## Phase 3 — Central Postgres (only if the app needs a DB)

Don't bundle a per-app Postgres, and **don't add a `postgres-init` init container**:
CNPG creates the role and database itself, so the superuser password never leaves
the `database` namespace (deep-dive 2026-10-23 WEB-1; all apps migrated off
postgres-init). Model = `kubernetes/apps/lubelog/lubelog/` plus its entries in
`kubernetes/apps/database/postgres-17-cluster/`.

The role password lives in ONE 1Password item, `pg-role-<app>`, used twice:

1. **Item + role Secret in the database namespace**:
   ```bash
   OP_SERVICE_ACCOUNT_TOKEN="$(cat ~/.config/op/claude-workstation.token)" APP_NAME=<app> \
     .taskfiles/secrets/op-secret.py new --name pg-role-<app> --namespace database \
     --dir kubernetes/apps/database/postgres-17-cluster/roles \
     --field username=env:APP_NAME --field password=gen:40 --rotation agent
   ```
   Then add the CNPG reload label (CNPG applies password changes only with it) under
   `spec.target.template` of the written `roles/pg-role-<app>.externalsecret.yaml`:
   ```yaml
       template:
         engineVersion: v2
         metadata:
           labels:
             cnpg.io/reload: "true"
   ```
   and list the file in `kubernetes/apps/database/postgres-17-cluster/kustomization.yaml`
   `resources:`.
2. **The app's ExternalSecret** reads the same item and builds what the app reads
   (`DATABASE_URL`, `DB_PASSWORD`, ...) with a template. Host
   `postgres-17-cluster-rw.database.svc.cluster.local`, port 5432, db + user = `<app>`:
   ```yaml
     target:
       name: <app>-secret
       template:
         engineVersion: v2
         data:
           DATABASE_URL: "postgresql://<app>:{{ .pg_password }}@postgres-17-cluster-rw.database.svc.cluster.local:5432/<app>"
           SECRET_KEY: "{{ .SECRET_KEY }}"
     data:
       - secretKey: pg_password
         remoteRef: { key: pg-role-<app>, property: password }
       - secretKey: SECRET_KEY
         remoteRef: { key: <app>-secret, property: SECRET_KEY }
   ```
   A template replaces the whole Secret data: list every key the app needs in it.

Then add the role and database in the same commit:
```yaml
# postgres-17-cluster.yaml, under spec.managed.roles. State login + inherit
# explicitly: CNPG enforces every attribute and login defaults to FALSE.
      - name: <app>
        ensure: present
        login: true
        inherit: true
        passwordSecret:
          name: pg-role-<app>
---
# databases.yaml (retain = removing it from git never drops the data)
apiVersion: postgresql.cnpg.io/v1
kind: Database
metadata:
  name: <app>
spec:
  cluster:
    name: postgres-17-cluster
  name: <app>
  owner: <app>
  ensure: present
  databaseReclaimPolicy: retain
  # CNPG 1.31+ revokes CONNECT from PUBLIC on a database a Database CR creates.
  # The owner can still connect; pgadmin (pg_read_all_data) needs this grant.
  permissions:
    connect:
      - name: pgadmin
```
Needs extensions? List them under the Database's `spec.extensions` (CNPG
creates them as superuser) instead of granting the app more rights.

Order: commit the database side first (or together). A brand-new app may
crash-loop for a few seconds until CNPG has created its role; that is expected
and clears on its own. Check with
`kubectl -n database get cluster postgres-17-cluster -o jsonpath='{.status.managedRolesStatus.byStatus}'`
(the role under `reconciled`) and `kubectl -n database get databases.postgresql.cnpg.io <app>`
(`APPLIED true`).

For redis, don't deploy one — point the app at
`valkey.valkey.svc.cluster.local:6379`, with a free DB index (agent memory `valkey-db-allocation`) and its own ACL user: a `user <app> on
`>pw ~* &* resetdbs db=<n> +@all -@admin -flushall -swapdb +client|list` line in the
`valkey.conf` field of the 1Password item `valkey-secret` (valkey restarts on the change), and the
app logs in with that username, e.g. `redis://<app>:<pw>@valkey.valkey.svc.cluster.local:6379/<n>`.
There is no shared password: `default` is castopod's (DB 2 only).

## Phase 4 — Commit, push, verify

1. Sanity-check the YAML renders (`kustomize build kubernetes/apps/<ns>/<app>`
   if a kustomization.yaml exists; otherwise eyeball indentation).
2. Commit (conventional, e.g. `feat(<app>): add ...`) and **push straight to
   `main`** — that's the default here (single-user homelab, no PR/branch dance);
   pushing is what triggers the live deploy. Omit any Claude/co-author trailer.
3. Verify via MCP (the parent `apps` auto-syncs; nudge it if impatient):
   - `mcp__argocd-mcp__get_application` on `<app>` → `sync=Synced`,
     `health=Healthy`.
   - `kubectl get pods -n <namespace>` → running; if it uses the central DB,
     confirm the role is `reconciled` and the Database `APPLIED` (Phase 3).
   - Hit the route hostname if applicable (`kubectl get httproute -n <namespace>`
     → parent `Accepted`/`ResolvedRefs` True).
   - Backups: `kubectl get snapshotpolicy,restore -n <namespace>` → each PVC has a
     Ready SnapshotPolicy, and each PVC is Bound (its Restore `Completed`). Take a
     first snapshot (`task kopiur:snapshot`) and confirm it `Succeeded`, so the
     `PVCNotBackedUp` alert never fires for the new app.
4. If it doesn't appear at all: the parent may not have reconciled — sync `apps`
   in `argo-system`, and re-check the file path is under
   `kubernetes/argo/apps/**`.

## Gotchas

- **Versions drift.** Always grep the actual current app-template version
  rather than copying a doc.
- **Chart repo.** `ghcr.io/bjw-s-labs/helm`, never `https://bjw-s.github.io/helm-charts/`.
- **HTTPRoutes, never Ingress.** app-template's top-level `route:` key; no
  `ingress:` block, no nginx annotations (they'd do nothing).
- **`identifier` must match the service key** (both `app`), or the route has no
  backend.
- **No TLS block, no timeout/body-size tweaks** — the Gateway terminates TLS
  (wildcard certs in `network`), and a gateway-wide BackendTrafficPolicy already
  disables the request timeout; Envoy has no body limit. External apps just use
  `parentRefs: envoy-external` — external-dns makes the CNAME, no annotations.
- **heremag.free / zac.pizza get NO automatic DNS.** external-dns only reads
  the target from the Gateway (`external.laboratory.casa`). In the same commit
  as the route, `sops` edit
  `kubernetes/apps/network/cloudflared-{heremag-free,zac-pizza}/config/dnsendpoint.sops.yaml`
  and add `- dnsName: <host>` / `recordType: CNAME` / `targets: [external.<domain>]`.
  Deliberate (no wildcard, no per-domain Gateway). See AGENTS.md "Other Domains".
- **Authelia outside `network`.** The `auth: authelia` label only works if the
  route's namespace has its own `authelia` SecurityPolicy (copy
  `kubernetes/apps/network/envoy-gateway/authelia.yaml` into the app) AND is
  listed in `kubernetes/apps/security/authelia/referencegrant.yaml` — otherwise
  the route fails closed with 500.
- **No Flux-isms.** No `${TIMEZONE}` / `${VOLSYNC_CLAIM}` substitution, no
  `existingClaim` templating — use literal values.
- **Pin images** to an explicit version, digest too where possible
  (`tag: X.Y.Z@sha256:...`) — bare `latest`/moving tags break Renovate + rollbacks.
- **Right-size PVCs DOWN.** Longhorn by default; start small (128Mi is common),
  grow later. Expanding is easy, shrinking isn't — never over-provision "to be
  safe". Size by content: config = tiny, media/recordings = big (or a NAS
  volume, CLAUDE.md "NAS volumes").
- **Pin every chart-managed PVC name with `suffix: <key>`.** Without it,
  app-template names a lone PVC `<release>` and switches to `<release>-<key>`
  once there are two or more. A later PVC add or remove then renames it, and
  Argo prunes the old one, which loses its data (see `AGENTS.md` → "Always pin
  chart-managed PVC names").
- **Unconsumed `ref:` panics the app-controller** — only include it when a
  second source references `$<app>-repo`.
- **No secret values in git**, encrypted or not: they go into 1Password (Phase 2).
  SOPS is frozen; never create a `*.sops.yaml` file.
