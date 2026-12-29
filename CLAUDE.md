# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Overview

This is a home Kubernetes cluster repository using ArgoCD for GitOps. Applications are deployed using Helm charts with custom values. Secrets come from 1Password (vault `homelab`) through External Secrets; SOPS/ksops is frozen and being removed.

## Repository Structure

### Application Layout
```
kubernetes/apps/<namespace>/<app-name>/
├── values.yaml                 # Helm chart values
├── kustomization.yaml          # Kustomize configuration (if secrets or extra manifests exist)
└── <secret-name>.externalsecret.yaml  # ExternalSecret: a Secret from 1Password (if needed)
```

### ArgoCD Applications
```
kubernetes/argo/apps/<namespace>/<app-name>.yaml
```

## Creating New Applications

### 0. Documentation Research
When translating an application to ArgoCD, use the claude.ai Context7 connector (`mcp__claude_ai_Context7__resolve-library-id`, `mcp__claude_ai_Context7__query-docs`) to fetch current documentation (the local `context7` MCP server is gone):
- Always retrieve ArgoCD documentation for application structure and best practices
- Use BJW-S Labs Helm Charts documentation when using the `app-template` chart
- This ensures up-to-date configuration patterns and syntax

### 1. Application Directory Structure
- Each app gets its own namespace (same name as the app unless specified otherwise)
- Create directory: `kubernetes/apps/<app-name>/<app-name>/`
- Multi-component apps (like Immich) can have subdirectories for each component

### 2. Helm Values Configuration
Create `values.yaml` with the chart values. Key patterns:

**Routing (HTTPRoutes, never Ingress):**
- ingress-nginx is gone; apps expose HTTP via Gateway API HTTPRoutes on Envoy Gateway (app-template top-level `route:` key)
- Always use domain `laboratory.casa`
- Choose appropriate subdomain based on service function
- Attach to `envoy-internal` for internal access (see Gateways below)
- No TLS configuration needed (the Gateway terminates TLS with wildcard certs from `network`)
- No timeout/body-size config needed (gateway-wide policy: no request timeout, no body limit)
- Authelia forward auth: add `labels: { auth: authelia }` to the route (see Gateways below)
- Example:
```yaml
route:
  app:
    hostnames:
      - <subdomain>.laboratory.casa
    parentRefs:
      - name: envoy-internal
        namespace: network
        sectionName: https
    rules:
      - backendRefs:
          - identifier: app   # must match the service key
            port: http        # port name or number
```

**Chart Repository Changes:**
- Replace `https://bjw-s.github.io/helm-charts/` with `ghcr.io/bjw-s-labs/helm`

### 3. Secret Management (External Secrets + 1Password)
Secret values live in 1Password, vault `homelab`, never in git. External Secrets
(ClusterSecretStore `onepassword-connect`) makes each Kubernetes Secret from one item.
**SOPS is frozen (2026-12-04): never create or add values to a `*.sops.yaml` file.** See
"Secret Patterns" below for the few files that still use it.

One Secret = one 1Password item (Secure Note, title = the Secret name, one concealed field per
key with the key as its label). Make both with the tool (it needs PyYAML through `uv`):
```bash
OP_SERVICE_ACCOUNT_TOKEN="$(cat ~/.config/op/claude-workstation.token)" \
  .taskfiles/secrets/op-secret.py new --name <app>-secret --namespace <namespace> \
  --dir kubernetes/apps/<namespace>/<app> \
  --field SECRET_KEY=gen:64 --field API_KEY=env:API_KEY --rotation manual
```
- `KEY=gen[:LEN]` makes a new random value. `KEY=env:VAR` takes a value you were given (a
  third-party key) from an environment variable. Never put a value on the command line.
- `--rotation`: the class of the `env:` values. `manual` = only the owner can rotate it
  (third-party keys, keys that encrypt data or pair devices). `gen` values are always `agent`.
- It writes `<name>.externalsecret.yaml` in `--dir`. Add that file to the app's
  `kustomization.yaml` under `resources:`.

Item tags: `k8s`, `ns/<namespace>`, `repo/<repo>`, and the rotation tags `rotation/agent`
(an agent can rotate at least one value alone), `rotation/manual` (at least one value needs the
owner) and `rotated/<yyyy-mm>` (every agent value has a new value since the move off SOPS).

Change a value: `.taskfiles/secrets/op-secret.py set <title> --field KEY=gen[:LEN]` (or
`KEY=env:VAR`; `--tag rotated/<yyyy-mm>` adds a tag). External Secrets updates the Secret
within `refreshInterval` (1h); to update at once:
`kubectl -n <ns> annotate externalsecret <name> force-sync=$(date +%s) --overwrite`.
Restart the app if it reads the value only at start (reloader does this for annotated apps).

A value built from other secrets (a `DATABASE_URL` with the role password) uses a template in
the ExternalSecret, so the password exists in one item only:
```yaml
  target:
    name: <app>-secret
    template:
      engineVersion: v2
      data:
        DATABASE_URL: "postgresql://<app>:{{ .pg_password }}@postgres-17-cluster-rw.database.svc.cluster.local:5432/<app>"
        API_KEY: "{{ .API_KEY }}"
  data:
    - secretKey: pg_password
      remoteRef: { key: pg-role-<app>, property: password }
    - secretKey: API_KEY
      remoteRef: { key: <app>-secret, property: API_KEY }
```

### 3b. Backups (Kopiur) — house rule

**Every PVC that holds state gets a Kopiur backup, from the first commit.** Skip only for the
special cases below, and say why. Restores come only from Kopiur (Longhorn backups were retired
2026-11-16), so a PVC with no Kopiur source has no backup at all.

Per PVC, add one source to the app's Argo Application (chart `kubernetes/charts/kopiur-backup`,
read its `values.yaml` for tier, mover user and restore). Example: `kubernetes/argo/apps/lubelog/lubelog.yaml`.

```yaml
    # Kopiur backups of <pvc> (kubernetes/charts/kopiur-backup).
    - repoURL: https://github.com/mebezac/home-cluster.git
      path: kubernetes/charts/kopiur-backup
      targetRevision: main
      helm:
        releaseName: <pvc>-backup
        valuesObject:
          pvc: <pvc>
          tier: standard        # the default; critical (every 6 h) only for core services, see below
          mover:
            runAsUser: 3000     # the user that owns the files
          restore:
            enabled: true
```

and give the PVC in values.yaml the matching populator, so a lost PVC refills from the latest
snapshot (a first install comes up empty):

```yaml
    dataSourceRef:
      apiGroup: kopiur.home-operations.com
      kind: Restore
      name: <pvc>
```

- Tier: `standard` (daily) is the default. `critical` (every 6 h) is only for core services where
  6 h of loss hurts: Forgejo, Home Assistant, immich, OpenCloud. Hobby and nice-to-have apps
  stay `standard` (calibre-nextgen, BirdNET-Go). Ask the user before you pick `critical`.
- `dataSourceRef` is immutable. Add it when the PVC is **created**. For a PVC that already exists,
  add only the backup source; the populator cutover needs a PVC replacement (`task kopiur:cutover`).
- Identity is `<pvc>@<namespace>`: never rename a PVC or move its namespace without a restore first.
- **Skip only** for: CNPG volumes (barman backs them up), metrics and logs (VictoriaMetrics/Logs,
  InfluxDB, app log volumes) and alert state, valkey (sessions, queues, caches), caches the app
  rebuilds, scratch volumes, and bulk media that lives on the NAS. Say why in a comment
  in the Argo app, and add the PVC to the skip list in
  `kubernetes/apps/kopiur-system/kopiur/backup-coverage-rule.yaml`.
- Alert `PVCNotBackedUp` fires for any PVC that has had no Kopiur backup for 24 h and is not on that list.
- **NAS volumes are the exception to `dataSourceRef`** (see "NAS volumes" below): a static PV has no
  populator. Their Kopiur source has `copyMethod: Direct` and `restore.enabled: false`; restore in
  place with `task kopiur:rollback` (whole volume) or `task kopiur:restore-path`.

### 3c. NAS volumes (TrueNAS NFS)

The NAS (TrueNAS, `10.25.30.36`, `nas.laboratory.casa`) has **no StorageClass** in the cluster
(democratic-csi was removed 2026-11-28). Nothing in the cluster can create or delete NAS data.
Pick the case that fits:

| Need | How |
|---|---|
| Existing media on the NAS (`/mnt/data/10tb/...`: Media, Audiobooks, romm, ...) | app-template `type: nfs` persistence, no PVC (AGENTS.md "NFS mounts"). Read-only when the app only reads. |
| A PVC another app in the **same namespace** already has | `existingClaim: <pvc>` |
| The same NAS data in **another namespace** (PVCs are namespaced) | its own static PV + PVC pair on the same path, `ReadOnlyMany` + `readOnly: true` where it only reads. Model: home-cluster-private `ps5/ps5upload/nfs-pvs.yaml` |
| New bulk data that belongs to one app (photos, recordings, downloads) | a **new NAS volume**: the steps below |

**New NAS volume** (one dataset + one NFS share per PVC):

1. In `~/projects/truenas-terraform`, `k8s-volumes.tf`: add `"<namespace>/<pvc>"` to
   `k8s_volumes` (dataset `data/k8s/pv/<namespace>/<pvc>`, or `fast/k8s-fast/pv/...` for the
   SSD pool; `refquota` in bytes; `uid`/`gid`/`mode` for the owner, step 5) and the namespace
   to `k8s_parents` if it is new. `bin/tf plan` must only add the dataset, its share and the
   owner; `bin/tf apply`; commit and push. The share is open only to the node IPs
   (`k8s_nodes`): update that list when a node is added or removed.
2. In the app directory, `nfs-pv.yaml` (copy `kubernetes/apps/lychee/lychee/nfs-pv.yaml`): the
   PV `<namespace>-<pvc>` (`nfs:` server `10.25.30.36`, path `/mnt/<dataset>`,
   `mountOptions: ["noatime", "nfsvers=4.2"]`, reclaim `Retain`, `storageClassName: ""`,
   `accessModes: ["ReadWriteMany"]`, `claimRef`, capacity = the refquota) and the PVC
   (`volumeName`, `storageClassName: ""`, **no `dataSourceRef`**), both annotated
   `argocd.argoproj.io/sync-options: Prune=false,Delete=false`. List it under `resources:` in
   the app's `kustomization.yaml`.
3. In `values.yaml`, the persistence entry is `existingClaim: <pvc>`, never a chart-made PVC.
4. Backup: data worth restoring (photos) gets a Kopiur source with `copyMethod: Direct` and
   `restore.enabled: false`; media that can be fetched again goes on the skip list (3b).
5. Owner: a new dataset is root-owned, and the kubelet applies no `fsGroup` to NFS. Set the
   owner in step 1 with the entry's optional `uid`, `gid` and `mode` (for example 3000, 3000,
   `"0750"`), so the app can write.

**Manage:**
- Grow: change `refquota` in tofu and apply, and the PV `capacity` in git to match. Leave the
  PVC request as it is: Kubernetes refuses to resize a PVC with no StorageClass, and NFS
  ignores both numbers (the pod sees the refquota).
- Restore: `task kopiur:rollback` (whole volume, in place) or `task kopiur:restore-path`.
  `refill` and `cutover` refuse a static PV. immich-library also has daily ZFS snapshots
  (14 days) on the NAS.
- Remove: removing the app leaves the dataset (Retain). Ask the user whether to keep the data.
  `prevent_destroy` covers the whole `truenas_dataset.k8s` resource, and a `removed` block
  cannot name one entry. Keep the data: `bin/tf state rm 'truenas_dataset.k8s["<ns>/<pvc>"]'`,
  then remove the entry and apply (only the share goes). Delete the data: remove the entry, set
  `prevent_destroy = false` for that one apply, check that the plan destroys only that dataset
  and its share, apply, and set it back to `true` in the same commit.
- Move or rename: a PV path and a PVC binding are immutable, so it is a cutover: stop the
  consumers, delete PVC + PV (the data stays), rename the dataset on the NAS
  (`pool.dataset.rename`, JSON-RPC, needs `force`), import it in tofu, push the new
  `nfs-pv.yaml`. Queue an explicit Argo sync to the new commit BEFORE you release a held app:
  a plain release auto-syncs the old commit.

### 4. ArgoCD Application Definition
Create application at `kubernetes/argo/apps/<namespace>/<app-name>.yaml`:

**Single Chart Application:**
```yaml
apiVersion: argoproj.io/v1alpha1
kind: Application
metadata:
  name: <app-name>
  namespace: argo-system
  annotations:
    argocd.argoproj.io/sync-wave: "0"
spec:
  project: kubernetes
  sources:
    - repoURL: https://github.com/mebezac/home-cluster.git
      path: kubernetes/apps/<app-name>/<app-name>
      targetRevision: main
      ref: <app-name>-repo
    - repoURL: <helm-repo-url>
      chart: <chart-name>
      targetRevision: <chart-version>
      helm:
        releaseName: <app-name>
        valueFiles:
          - $<app-name>-repo/kubernetes/apps/<app-name>/<app-name>/values.yaml
  destination:
    name: in-cluster
    namespace: <app-name>
  syncPolicy:
    automated:
      allowEmpty: true
      prune: true
      selfHeal: true
    syncOptions:
      - CreateNamespace=true
```

**PodSecurity labels:** the cluster default is enforce `baseline`, warn and audit `restricted`.
If the app's pods do not pass `restricted` (test with
`kubectl label --dry-run=server --overwrite ns <ns> pod-security.kubernetes.io/enforce=restricted`),
give ONE app per namespace a `managedNamespaceMetadata` block at the real level (copy
`kubernetes/argo/apps/trek/trek.yaml`), or every Argo diff logs a PodSecurity warning. All apps
apply the namespace with the same field manager, so never set it in two apps of one namespace.

**Multi-Component Application (like Immich):**
```yaml
spec:
  sources:
    - repoURL: https://github.com/mebezac/home-cluster.git
      path: kubernetes/apps/<app>/component1
      targetRevision: main
      ref: component1-repo
    - repoURL: <helm-repo>
      chart: <chart>
      targetRevision: <version>
      helm:
        releaseName: <app>-component1
        valueFiles:
          - $component1-repo/kubernetes/apps/<app>/component1/values.yaml
    - repoURL: https://github.com/mebezac/home-cluster.git
      path: kubernetes/apps/<app>/component2
      targetRevision: main
      ref: component2-repo
    - repoURL: <helm-repo>
      chart: <chart>
      targetRevision: <version>
      helm:
        releaseName: <app>-component2
        valueFiles:
          - $component2-repo/kubernetes/apps/<app>/component2/values.yaml
```

## Common Helm Repositories

- **bjw-s app-template**: `ghcr.io/bjw-s-labs/helm`
- **Prometheus Community**: `ghcr.io/prometheus-community/charts`
- Prefer a chart's OCI registry when upstream publishes one; in an Argo `repoURL` write it with
  no `oci://` (as above). Do not use Bitnami charts: the free Bitnami catalog ended in Aug 2025.

## Gateways

Three Gateways, all in `network`, GatewayClass `envoy` (Envoy Gateway, Argo app `envoy-gateway`, config in `kubernetes/apps/network/envoy-gateway/`):
- **`envoy-internal`** (10.25.30.117): LAN only. k8s-gateway answers internal DNS for every attached route hostname.
- **`envoy-external`** (10.25.30.122): internet via the cloudflared tunnels. external-dns creates the Cloudflare CNAME automatically; routes need NO annotations.
- **`envoy-guest`** (10.25.30.119): friends over the tailnet (`tag:k8s-guest`). Every route on it goes through Authelia (a Gateway-wide SecurityPolicy), HTTPS only. Give a guest hostname its own route; never put a hostname on `envoy-internal` and `envoy-guest` both.
- Never attach one route to two Gateways.
- **Authelia**: `labels: { auth: authelia }` on the route; a label-selected `authelia` SecurityPolicy in the route's namespace does the check. Exists in `network` (`envoy-gateway/authelia.yaml`) and private `downloads`. A NEW namespace needs its own copy of that SecurityPolicy AND an entry in `kubernetes/apps/security/authelia/referencegrant.yaml`, or auth routes fail closed (500).
- **Login: OIDC first, always.** If an app supports OIDC (or OAuth2 login), it logs in through Authelia OIDC: a client in `kubernetes/apps/security/authelia/authelia-config.yaml` with a random 72-character `client_id` (`authelia crypto rand --length 72 --charset rfc3986`; never a readable name like `web`, even when the app has defaults: point the app at the random ID), an `authorization_policy` from the lldap groups, and the app's own built-in login or IdP turned off. Use forward auth (`auth: authelia` label) only for apps with no OIDC support. A migration or replacement re-checks this too: never copy an old app's local login just because the old app had it.
- **lldap users and groups** (who can log in through Authelia) are declared in git: change them only in the encrypted `kubernetes/apps/security/lldap/lldap-bootstrap-{users,groups}.sops.yaml` and push. A job deletes anything made in the lldap UI or API within 30 minutes. Rules: AGENTS.md "Authelia Users and Groups (lldap)".
- **heremag.free / zac.pizza** (non-laboratory.casa) hosts attach to `envoy-external`, but DNS is NOT automatic: external-dns only takes the CNAME target from the Gateway (`external.laboratory.casa`). For every new/removed hostname, edit `kubernetes/apps/network/cloudflared-{heremag-free,zac-pizza}/config/dnsendpoint.sops.yaml` with `sops` and add/remove a CNAME to `external.heremag.free` / `external.zac.pizza`. Intentional (no wildcard, no per-domain Gateway). Full details: AGENTS.md "Other Domains".
- **LAN devices outside the cluster**: copy a file in `kubernetes/apps/network/external-services/` (Service + EndpointSlice + HTTPRoute) and list it in its kustomization.
- **Charts with their own Gateway API values** (argo-cd `server.httproute`, longhorn `httproute`, grafana `route.main`, victoria `route`) use those with the same parentRefs.
- **Non-HTTP LoadBalancers** wanting a laboratory.casa name: annotate the Service `coredns.io/hostname: <name>.laboratory.casa` (k8s-gateway), e.g. mosquitto.

## Secret Patterns

- **Never commit a secret value**, encrypted or not. Values go into 1Password only (see 3.).
- **SOPS is frozen.** Do not create a `*.sops.yaml` file or add a value to one. The files that
  still exist are moved by `.taskfiles/secrets/op-secret.py migrate` and then deleted. Until
  they move, you may edit only these, with `sops <file>` (`SOPS_AGE_KEY_FILE` comes from
  `.mise.human.toml`, which loads only with `MISE_ENV=human`): the lldap bootstrap users and
  groups, the DNSEndpoints, the `config.sops.yaml` of cloudflared-heremag-free and
  cloudflared-zac-pizza and the ClusterIssuers (config kept private, not Secrets), the
  `argo-system` Secrets, `kubernetes/bootstrap/talos/secrets.sops.yaml` (the Talos machine
  secrets, needed before the cluster exists) and `mcp-secrets.sops.json` (tokens of the MCP
  servers on the workstation).
- **NEVER commit or push the age PRIVATE key** (`age.key`, `*.agekey`, `*.key`) or any
  decrypted key material. These are gitignored.
- The 1Password Connect credentials and token are the only secrets outside the `homelab`
  vault: `task bootstrap:apps` makes them from the owner's Private vault with `op`.

## Development Notes

- Each application is automatically deployed by ArgoCD when changes are pushed
- Sync waves can be used to control deployment order (`argocd.argoproj.io/sync-wave`)
- The root app-of-apps is at `kubernetes/argo/apps.yaml`
- Applications use the `kubernetes` project in ArgoCD
- When making secrets, don't use Opaque, always just do stringData and don't set a type
- when possible run containers as user 3000
- I use a central PG database (CNPG `postgres-17-cluster`) where possible. CNPG creates each app's role and database (`managed.roles` + a `Database` CR in `kubernetes/apps/database/postgres-17-cluster/`); do NOT add a postgres-init init container or put the superuser password in an app namespace. See @kubernetes/apps/lubelog/lubelog/ and the add-argo-app skill Phase 3
- I use a central valkey deployment as my redis equivalent. Each app gets its own DB index and its own
  ACL user limited to that index (`user` lines in the `valkey.conf` field of the 1Password item
  `valkey-secret`); there is no shared password. See the add-argo-app skill Phase 3
- ALWAYS pin container images to a concrete version-number tag plus sha256 digest (e.g. `tag: 3.1.2@sha256:...`). NEVER use `latest` — it breaks Renovate version tracking and makes rollbacks ambiguous. Only fall back to `latest@sha256:...` when the image publishes no versioned tags at all.