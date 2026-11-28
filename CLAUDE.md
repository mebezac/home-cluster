# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Overview

This is a home Kubernetes cluster repository using ArgoCD for GitOps. Applications are deployed using Helm charts with custom values, and secrets are managed using SOPS encryption with ksops.

## Repository Structure

### Application Layout
```
kubernetes/apps/<namespace>/<app-name>/
├── values.yaml                 # Helm chart values
├── kustomization.yaml          # Kustomize configuration (if secrets exist)
├── secret-generator.yaml       # ksops secret generator (if secrets exist)
└── <secret-name>.sops.yaml     # SOPS-encrypted secrets (if needed)
```

### ArgoCD Applications
```
kubernetes/argo/apps/<namespace>/<app-name>.yaml
```

## Creating New Applications

### 0. Documentation Research
When translating an application to ArgoCD, use the `context7` MCP server to fetch current documentation:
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

### 3. Secret Management
When secrets are needed, create three files:

**secret-generator.yaml:**
```yaml
apiVersion: viaduct.ai/v1
kind: ksops
metadata:
  name: <app-name>-secret-generator
  annotations:
    config.kubernetes.io/function: |
      exec:
        path: ksops
files:
  - ./<secret-file>.sops.yaml
```

**kustomization.yaml:**
```yaml
apiVersion: kustomize.config.k8s.io/v1beta1
kind: Kustomization
generators:
  - secret-generator.yaml
```

**<secret-file>.sops.yaml:** (write plaintext values, then `sops --encrypt --in-place` it yourself before committing)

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
  6 h of loss hurts: Forgejo, Home Assistant, immich, oCIS. Hobby and nice-to-have apps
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

Bulk data on the NAS (media, photos, downloads) uses a **static NFS PV**, not a StorageClass
(democratic-csi was removed 2026-11-28). Nothing in the cluster can create or delete a NAS dataset.

1. In `~/projects/truenas-terraform`, `k8s-volumes.tf`: add the volume to `k8s_volumes`
   (dataset `data/k8s/pv/<namespace>/<pvc>`, `refquota` in bytes) and the namespace to
   `k8s_parents` if it is new. `bin/tf plan`, `bin/tf apply`, commit. This makes the dataset and
   an NFS share open only to the node IPs.
2. In the app directory, `nfs-pv.yaml` with the PV (`<namespace>-<pvc>`, `nfs:` server
   `10.25.30.36`, path `/mnt/<dataset>`, `mountOptions: ["noatime", "nfsvers=4.2"]`, reclaim
   `Retain`, `storageClassName: ""`, `claimRef`) and the PVC (`volumeName`, `storageClassName: ""`,
   no `dataSourceRef`), both annotated `argocd.argoproj.io/sync-options: Prune=false,Delete=false`.
   List it under `resources:` in the kustomization. Copy `kubernetes/apps/lychee/lychee/nfs-pv.yaml`.
3. In `values.yaml`, the persistence entry is `existingClaim: <pvc>`.

Removing a NAS volume: the dataset stays (Retain). Delete it on purpose in tofu (take
`prevent_destroy` off first). Growing one: change `refquota` in tofu; the PV size is a label.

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
- **Bitnami**: `registry-1.docker.io/bitnamicharts`
- **Prometheus Community**: `oci://ghcr.io/prometheus-community/charts`

## Gateways

Both live in `network`, GatewayClass `envoy` (Envoy Gateway, Argo app `envoy-gateway`, config in `kubernetes/apps/network/envoy-gateway/`):
- **`envoy-internal`** (10.25.30.117): LAN only. k8s-gateway answers internal DNS for every attached route hostname.
- **`envoy-external`** (10.25.30.122): internet via the cloudflared tunnels. external-dns creates the Cloudflare CNAME automatically; routes need NO annotations.
- Never attach one route to both Gateways.
- **Authelia**: `labels: { auth: authelia }` on the route; a label-selected `authelia` SecurityPolicy in the route's namespace does the check. Exists in `network` (`envoy-gateway/authelia.yaml`) and private `downloads`. A NEW namespace needs its own copy of that SecurityPolicy AND an entry in `kubernetes/apps/security/authelia/referencegrant.yaml`, or auth routes fail closed (500).
- **Login: OIDC first, always.** If an app supports OIDC (or OAuth2 login), it logs in through Authelia OIDC: a client in `kubernetes/apps/security/authelia/authelia-config.yaml` with a random 72-character `client_id` (`authelia crypto rand --length 72 --charset rfc3986`; never a readable name like `web`, even when the app has defaults: point the app at the random ID), an `authorization_policy` from the lldap groups, and the app's own built-in login or IdP turned off. Use forward auth (`auth: authelia` label) only for apps with no OIDC support. A migration or replacement re-checks this too: never copy an old app's local login just because the old app had it.
- **lldap users and groups** (who can log in through Authelia) are declared in git: change them only in the encrypted `kubernetes/apps/security/lldap/lldap-bootstrap-{users,groups}.sops.yaml` and push. A job deletes anything made in the lldap UI or API within 30 minutes. Rules: AGENTS.md "Authelia Users and Groups (lldap)".
- **heremag.free / zac.pizza** (non-laboratory.casa) hosts attach to `envoy-external`, but DNS is NOT automatic: external-dns only takes the CNAME target from the Gateway (`external.laboratory.casa`). For every new/removed hostname, edit `kubernetes/apps/network/cloudflared-{heremag-free,zac-pizza}/config/dnsendpoint.sops.yaml` with `sops` and add/remove a CNAME to `external.heremag.free` / `external.zac.pizza`. Intentional (no wildcard, no per-domain Gateway). Full details: AGENTS.md "Other Domains".
- **LAN devices outside the cluster**: copy a file in `kubernetes/apps/network/external-services/` (Service + EndpointSlice + HTTPRoute) and list it in its kustomization.
- **Charts with their own Gateway API values** (argo-cd `server.httproute`, longhorn `httproute`, grafana `route.main`, victoria `route`) use those with the same parentRefs.
- **Non-HTTP LoadBalancers** wanting a laboratory.casa name: annotate the Service `coredns.io/hostname: <name>.laboratory.casa` (k8s-gateway), e.g. mosquitto.

## Secret Patterns

- Never commit unencrypted secrets — encrypt with `sops --encrypt --in-place <file>.sops.yaml` before `git add`, and verify `stringData` values show `ENC[...]`
- Encrypt/edit secrets directly yourself: `.sops.yaml` creation rules auto-match `kubernetes/**/*.sops.yaml` and `SOPS_AGE_KEY_FILE` is exported via mise (`.mise.human.toml`, loaded only with `MISE_ENV=human`; agents use `MISE_ENV=agent`), so no flags are needed (`sops <file>` to edit, `sops decrypt <file>` to read)
- **NEVER commit or push the age PRIVATE key** (`age.key`, `*.agekey`, `*.key`) or any decrypted key material — these are gitignored; only the public age recipient goes in `.sops.yaml`
- Use descriptive names for secret files (e.g., `authelia-initdb-secret.sops.yaml`)
- Multiple secrets can be referenced in one secret-generator

## Development Notes

- Each application is automatically deployed by ArgoCD when changes are pushed
- Sync waves can be used to control deployment order (`argocd.argoproj.io/sync-wave`)
- The root app-of-apps is at `kubernetes/argo/apps.yaml`
- Applications use the `kubernetes` project in ArgoCD
- When making secrets, don't use Opaque, always just do stringData and don't set a type
- when possible run containers as user 3000
- I use a central PG database (CNPG `postgres-17-cluster`) where possible. CNPG creates each app's role and database (`managed.roles` + a `Database` CR in `kubernetes/apps/database/postgres-17-cluster/`); do NOT add a postgres-init init container or put the superuser password in an app namespace. See @kubernetes/apps/lubelog/lubelog/ and the add-argo-app skill Phase 3
- I use a central valkey deployment as my redis equivalent
- ALWAYS pin container images to a concrete version-number tag plus sha256 digest (e.g. `tag: 3.1.2@sha256:...`). NEVER use `latest` — it breaks Renovate version tracking and makes rollbacks ambiguous. Only fall back to `latest@sha256:...` when the image publishes no versioned tags at all.