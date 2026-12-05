---
description: Guidelines for developing and maintaining applications in the home-cluster
---

# Home Cluster Application Guidelines

This document provides comprehensive guidelines for developing, deploying, and maintaining applications in the home-cluster using Argo CD and the bjw-s app-template Helm chart.

## Important: GitOps Workflow

**This cluster uses a GitOps approach with Argo CD.**

- **NEVER** attempt to deploy changes directly to the Kubernetes cluster (no `kubectl apply`, `helm install`, etc.)
- You **MAY** however use the kubernetes mcp to interact with the cluster to investigate issues when directed to
- All changes are made by editing files in the repository, committing, and pushing
- Argo CD automatically detects changes and reconciles the cluster state

**Workflow:**

1. Edit the necessary files (values.yaml, Application definitions, secrets, etc.)
2. Commit the changes to Git
3. Push to the repository
4. Argo CD will automatically sync and deploy the changes

## Table of Contents

1. [Directory Structure](#directory-structure)
2. [Argo CD Application Definition](#argo-cd-application-definition)
3. [Values.yaml Configuration](#valuesyaml-configuration)
4. [Secrets Management (External Secrets + 1Password)](#secrets-management-external-secrets--1password)
5. [Routing (HTTPRoutes)](#routing-httproutes)
6. [Persistence Configuration](#persistence-configuration)
7. [Security Context](#security-context)
8. [Common Patterns](#common-patterns)
9. [Anti-patterns to Avoid](#anti-patterns-to-avoid)

---

## Directory Structure

Each application follows a consistent directory structure:

```
kubernetes/apps/<namespace>/<app-name>/
├── kustomization.yaml          # Required if using secrets or configmaps
├── values.yaml                 # Helm chart values
├── <app-name>-secret.externalsecret.yaml  # a Secret from 1Password (if secrets needed)
└── <config-file>.yaml          # Additional configs (configmaps, etc.)

kubernetes/argo/apps/<namespace>/<app-name>.yaml  # Argo CD Application definition
```

**Notes:**

- Each app typically has its own namespace with the same name as the app (e.g., `lubelog` app in `lubelog` namespace)
- Apps can be grouped by function (e.g., `homeassistant/`, `database/`, `security/`, `network/`)
- The inner directory name should match the app name

**Examples:**

- Simple app: `kubernetes/apps/lubelog/lubelog/`
- Grouped apps: `kubernetes/apps/homeassistant/zigbee2mqtt/`
- System apps: `kubernetes/apps/security/authelia/`

---

## Argo CD Application Definition

Every app needs an Argo CD Application resource at `kubernetes/argo/apps/<namespace>/<app-name>.yaml`:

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
      path: kubernetes/apps/<namespace>/<app-name>
      targetRevision: main
      ref: <app-name>-repo
    - repoURL: ghcr.io/bjw-s-labs/helm
      chart: app-template
      targetRevision: 5.3.0
      helm:
        releaseName: <app-name>
        valueFiles:
          - $<app-name>-repo/kubernetes/apps/<namespace>/<app-name>/values.yaml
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

**Key points:**

- Always use `ghcr.io/bjw-s-labs/helm` as the chart repository (NOT `https://bjw-s.github.io/helm-charts/`)
- Standard app-template version is **5.3.0** (confirm with `grep -rh 'chart: app-template' -A1 kubernetes/argo/apps/`)
- The `ref` name must match the pattern `<app-name>-repo`
- Value files are referenced using `$<app-name>-repo/...` syntax

---

## Values.yaml Configuration

### Basic Structure

```yaml
# Optional: Default pod options applied to all pods
defaultPodOptions:
  securityContext:
    runAsNonRoot: true
    runAsUser: 3000
    runAsGroup: 3000
    fsGroup: 3000
    fsGroupChangePolicy: OnRootMismatch
    seccompProfile: { type: RuntimeDefault }

controllers:
  <controller-name>: # Usually 'main' or the app name
    annotations:
      reloader.stakater.com/auto: "true" # Auto-reload on secret/configmap changes
    containers:
      app: # Container name, usually 'app' or 'main'
        image:
          repository: ghcr.io/example/app
          tag: 1.0.0@sha256:abc123... # Pin with SHA for reproducibility
        env:
          TZ: America/New_York # Always use explicit timezone, not variables
        resources:
          requests:
            cpu: 10m
            memory: 128Mi
          limits:
            memory: 512Mi

service:
  app:
    controller: <controller-name>
    ports:
      http:
        port: 8080

route:
  app:
    hostnames:
      - <app-name>.laboratory.casa
    parentRefs:
      - name: envoy-internal
        namespace: network
        sectionName: https
    rules:
      - backendRefs:
          - identifier: app
            port: http

persistence:
  data:
    type: persistentVolumeClaim
    storageClass: longhorn
    accessMode: ReadWriteOnce
    size: 1Gi
    globalMounts:
      - path: /data
```

### Image Tags

Prefer pinning images with SHA256 digests for reproducibility:

```yaml
image:
  repository: ghcr.io/example/app
  tag: 1.0.0@sha256:abc123def456...
```

For frequently updated apps where you want automatic updates, a simple tag is acceptable:

```yaml
image:
  repository: ghcr.io/example/app
  tag: 1.0.0
```

### Environment Variables

**DO:**

- Use explicit values for timezone: `TZ: America/New_York`
- Reference secrets via `envFrom`:

  ```yaml
  envFrom:
    - secretRef:
        name: <app-name>-secret
  ```

- Use YAML anchors for reuse:

  ```yaml
  envFrom: &envFrom
    - secretRef:
        name: app-secret
  # Later in the file:
  envFrom: *envFrom
  ```

**DON'T:**

- Use variable substitution like `${TIMEZONE}` or `${VOLSYNC_CLAIM}` - these are Flux patterns
- Hardcode secrets in values.yaml

### Port References

Use YAML anchors for port consistency:

```yaml
containers:
  app:
    env:
      PORT: &port 8080
service:
  app:
    ports:
      http:
        port: *port
```

---

## Secrets Management (External Secrets + 1Password)

Secret values live in 1Password, vault `homelab`, never in git. External Secrets (Argo app
`external-secrets`, ClusterSecretStore `onepassword-connect`, through the
`onepassword-connect` app) makes each Kubernetes Secret from one 1Password item.

**SOPS is frozen (2026-12-04).** Never create a `*.sops.yaml` file or add a value to one.
The files that remain move with `.taskfiles/secrets/op-secret.py migrate` and are then
deleted. Until then you may edit only the lldap bootstrap users/groups, the DNSEndpoints and
ClusterIssuers (config kept private, not Secrets) and the `argo-system` Secrets, with `sops`.
**NEVER commit the age private key** (`age.key`, `*.agekey`, `*.key`) or any decrypted value.

### New Secret

One Secret = one item: a Secure Note, title = the Secret name, one concealed field per key
(label = the key). The tool makes the item and the ExternalSecret:

```bash
OP_SERVICE_ACCOUNT_TOKEN="$(cat ~/.config/op/claude-workstation.token)" \
  .taskfiles/secrets/op-secret.py new --name <app>-secret --namespace <namespace> \
  --dir kubernetes/apps/<namespace>/<app> \
  --field SECRET_KEY=gen:64 --field API_KEY=env:API_KEY --rotation manual
```

- `KEY=gen[:LEN]`: a new random value. `KEY=env:VAR`: a value you were given, read from an
  environment variable. Never put a value on a command line.
- `--rotation` is the class of the `env:` values: `manual` (only the owner can rotate it: a
  third-party key, or a key that encrypts data or pairs devices) or `agent`.
- Add the written `<name>.externalsecret.yaml` to `kustomization.yaml` `resources:`.

```yaml
apiVersion: kustomize.config.k8s.io/v1beta1
kind: Kustomization
resources:
  - <app-name>-secret.externalsecret.yaml
```

Tags on every item: `k8s`, `ns/<namespace>`, `repo/<repo>`, plus `rotation/agent` (an agent
can rotate at least one value alone), `rotation/manual` (at least one value needs the owner)
and `rotated/<yyyy-mm>` (every agent value is new since the move off SOPS). The item's note
lists the class of each field.

### Change or rotate a value

```bash
.taskfiles/secrets/op-secret.py set <title> --field KEY=gen:64 [--tag rotated/2026-12]
kubectl -n <ns> annotate externalsecret <name> force-sync=$(date +%s) --overwrite  # else within 1h
```

Restart the app if it reads the value only at start (reloader does it for annotated apps).

### Values built from other secrets

A `DATABASE_URL` that holds the role password uses an ExternalSecret template, so the
password lives in one item (`pg-role-<app>`) for both the CNPG role and the app:

```yaml
  target:
    name: <app>-secret
    template:
      engineVersion: v2
      data:
        DATABASE_URL: "postgresql://<app>:{{ .pg_password }}@postgres-17-cluster-rw.database.svc.cluster.local:5432/<app>"
  data:
    - secretKey: pg_password
      remoteRef: { key: pg-role-<app>, property: password }
```

A Secret with a `type` or labels (CNPG `cnpg.io/reload`, Argo repository secrets) sets them
under `target.template.type` and `target.template.metadata.labels`.

### ConfigMaps

For non-sensitive configuration files, use kustomize configMapGenerator:

```yaml
# kustomization.yaml
apiVersion: kustomize.config.k8s.io/v1beta1
kind: Kustomization
configMapGenerator:
  - name: <app-name>-config
    files:
      - configuration.yaml=./<app-name>-config.yaml
    options:
      disableNameSuffixHash: true
```

---

## Routing (HTTPRoutes)

ingress-nginx is gone. Apps are exposed through Gateway API HTTPRoutes on Envoy Gateway (Argo app `envoy-gateway`, config in `kubernetes/apps/network/envoy-gateway/`). In app-template use the top-level `route:` key. **Never write an `ingress:` block or an Ingress resource.**

Three Gateways, all in namespace `network`, GatewayClass `envoy`:

| Gateway          | IP           | Reach                                                                                                                                                        |
| ---------------- | ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `envoy-internal` | 10.25.30.117 | LAN only. k8s-gateway answers internal DNS for every attached hostname. IP shared with the forgejo SSH LoadBalancer.                                         |
| `envoy-external` | 10.25.30.122 | Internet, via the cloudflared tunnels. external-dns (gateway-httproute source) creates the Cloudflare CNAME from the Gateway's annotation; routes need NO annotations. |
| `envoy-guest`    | 10.25.30.119 | Friends over the tailnet (`tag:k8s-guest`, Tailscale operator). Every route goes through Authelia (Gateway-wide SecurityPolicy in `authelia.yaml`), HTTPS only. A guest hostname gets its own route. |

**Never attach one route to two Gateways** (k8s-gateway would answer with both IPs; HTTP/2 connection coalescing then yields 404/421s).

### Internal Route (Default)

For apps only accessible within the network:

```yaml
route:
  app:
    hostnames:
      - <app-name>.laboratory.casa
    parentRefs:
      - name: envoy-internal
        namespace: network
        sectionName: https
    rules:
      - backendRefs:
          - identifier: app # must match the service key
            port: http # port name or number
```

### External Route

For apps accessible from the internet, swap the parentRef; nothing else changes:

```yaml
route:
  app:
    hostnames:
      - <app-name>.laboratory.casa
    parentRefs:
      - name: envoy-external
        namespace: network
        sectionName: https
    rules:
      - backendRefs:
          - identifier: app
            port: http
```

### With Authelia Authentication

Add the `auth: authelia` label to the route (works on either Gateway):

```yaml
route:
  app:
    labels:
      auth: authelia
    hostnames:
      - <app-name>.laboratory.casa
    parentRefs:
      - name: envoy-internal
        namespace: network
        sectionName: https
    rules:
      - backendRefs:
          - identifier: app
            port: http
```

A label-selected Envoy Gateway `SecurityPolicy` named `authelia` **in the route's namespace** makes the ext-authz call. It exists in `network` (`kubernetes/apps/network/envoy-gateway/authelia.yaml`) and in the private repo's `downloads` namespace. For any other namespace, add a copy of that SecurityPolicy to the app AND add the namespace to the ReferenceGrant at `kubernetes/apps/security/authelia/referencegrant.yaml`; otherwise the auth routes fail closed with 500. There are no nginx auth annotations anymore.

### Authelia Users and Groups (lldap)

Authelia's users and groups live in lldap, and lldap is **declared in git**. lldap's own `/app/bootstrap.sh` runs as an Argo PostSync hook and every 30 minutes (CronJob `lldap-bootstrap-cron`, `DO_CLEANUP=true`) and makes lldap match git exactly: it deletes every user, group and membership git does not declare (only `admin` and the built-in `lldap_*` groups are exempt). A user made in the lldap web UI or GraphQL API vanishes within 30 minutes, taking its password and 2FA with it. Every change is a commit:

- **Users**: `sops kubernetes/apps/security/lldap/lldap-bootstrap-users.sops.yaml`, one JSON object per user in `users.json`. Give every field (`id`, `email`, `displayName`, `firstName`, `lastName`, `groups`; `""` for empty), because an omitted field is cleared in lldap. `groups` is the user's complete membership, built-ins (`lldap_admin`, `lldap_password_manager`, `lldap_strict_readonly`) included.
- **Groups**: `sops kubernetes/apps/security/lldap/lldap-bootstrap-groups.sops.yaml`, one `{"name": "<group>"}` per line in `groups.json`. Built-in `lldap_*` groups need no entry.
- **Privacy**: this repo is public. Names, emails and person-named groups live only inside those two encrypted files; commit messages, comments and `values.yaml` stay generic.
- **Passwords**: human users have no `password` key, so the script never touches their passwords. A new user sets one through Authelia "Reset password" at https://login.laboratory.casa. A service account gets `"password_file": "/bootstrap/passwords/<name>"`, backed by a key of the consumer's own secret mounted in `persistence.bootstrap-passwords` (`authelia` reads `authelia-secret`), so the consumer's secret is the single source of truth.
- **Verify**: after the sync, read `kubectl -n security logs job/lldap-bootstrap`. The script prints a failed mutation and carries on, so the Job can show Complete with an error in its log. Authelia sees LDAP changes within 1 minute (`refresh_interval: 1m`).
- **Access**: membership of group `<g>` opens `<app>-<g>.laboratory.casa` with two_factor (regex rule in `kubernetes/apps/security/authelia/authelia-config.yaml`); `apps_admin` opens every `*.laboratory.casa`. Adding `password_only` to a user's groups drops their per-group hosts to one_factor (password alone) and opens nothing extra. Check a rule change with `authelia access-control check-policy --config <file> --url <url> --username <u> --groups <g1,g2>` before pushing; a bad Authelia config is an SSO outage.

### Timeouts, Upload Size, TLS

- No per-app config: a gateway-wide `BackendTrafficPolicy` sets `requestTimeout: 0s` and `streamIdleTimeout: 1h`, and Envoy has no request body size limit.
- The Gateways terminate TLS with wildcard certs in `network` (`kubernetes/apps/network/envoy-gateway/certificates/`). Apps never configure TLS.

### Special Cases

- **heremag.free / zac.pizza hosts**: need one manual DNS step; see [Other Domains](#other-domains-heremagfree-zacpizza) below.
- **LAN devices outside the cluster**: add a file to `kubernetes/apps/network/external-services/` (selector-less Service + EndpointSlice + HTTPRoute; copy an existing one) and list it in that kustomization.
- **Charts with their own Gateway API values** (argo-cd `server.httproute`, longhorn `httproute`, grafana `route.main`, victoria charts `route`): use those, with the same parentRefs.
- **Non-HTTP LoadBalancer Services** that want a laboratory.casa name: annotate the Service with `coredns.io/hostname: <name>.laboratory.casa` (k8s-gateway), e.g. mosquitto.

### Other Domains (heremag.free, zac.pizza)

Everything except `laboratory.casa` is **half-automatic on purpose** (decided 2026-10-02: no wildcard CNAMEs, no per-domain Gateways).

What already works with no per-app setup:
- Routes attach to `envoy-external` like any external app. Its HTTPS listener already carries the `heremag-free-production-tls` and `zac-pizza-production-tls` wildcard certs (Envoy picks by SNI).
- Each domain has its own cloudflared tunnel (`cloudflared-heremag-free`, `cloudflared-zac-pizza`) whose catch-all already sends `*.<domain>` to `envoy-external`.

The manual step — **every new hostname needs a CNAME entry**:
- external-dns only reads the CNAME target from the *Gateway*, never from a route, and `envoy-external` says `external.laboratory.casa` (the laboratory.casa tunnel). So routes on these domains get no record automatically.
- Add an endpoint to that domain's DNSEndpoint, pointing at the domain's own tunnel record (`sops kubernetes/apps/network/cloudflared-heremag-free/config/dnsendpoint.sops.yaml`, or the `cloudflared-zac-pizza` one):
  ```yaml
      - dnsName: newapp.heremag.free
        recordType: CNAME
        targets:
          - external.heremag.free   # external.zac.pizza for zac.pizza
  ```
  The `external-dns-heremag-free` / `external-dns-zac-pizza` instances (CRD source only) publish it. Remove the entry when the route goes away.
- Internal DNS: k8s-gateway serves `heremag.free` (and `laboratory.casa`) from route hostnames automatically; `zac.pizza` is not in its zone list, so LAN clients resolve it publicly through Cloudflare.

A brand-new domain needs: a cert-manager Certificate in `kubernetes/apps/network/envoy-gateway/certificates/` + its secret in `envoy-external`'s `certificateRefs`, a cloudflared tunnel app with its own `external.<domain>` DNSEndpoint, an external-dns instance with that `domainFilters`, and (optionally) the domain in k8s-gateway's `domain` list.

### Domain Guidelines

- Primary domain: `laboratory.casa` (fully automatic DNS). `heremag.free` / `zac.pizza` need a manual CNAME per host — see Other Domains above
- Use descriptive subdomains: `lubelog.laboratory.casa`, `ha.laboratory.casa`
- Do NOT include TLS configuration - it's handled at the Gateway

---

## Persistence Configuration

### Standard Longhorn PVC (Most Common)

```yaml
persistence:
  data:
    type: persistentVolumeClaim
    storageClass: longhorn
    accessMode: ReadWriteOnce
    size: 1Gi
    suffix: data # Required: pins the PVC name to <app>-data (see below)
    dataSourceRef: # Kopiur populator: a new PVC fills from its latest snapshot
      apiGroup: kopiur.home-operations.com
      kind: Restore
      name: <app>-data
    globalMounts:
      - path: /data
```

### Backups (Kopiur) — every stateful PVC, from the first commit

Each PVC that holds state gets a `kubernetes/charts/kopiur-backup` source in the
app's Argo Application (one source per PVC; example `kubernetes/argo/apps/lubelog/lubelog.yaml`)
and the `dataSourceRef` above. `dataSourceRef` is immutable, so set it when the PVC
is created (NAS volumes are static PVs with no `dataSourceRef`: CLAUDE.md "NAS volumes").
Skip only caches, scratch, CNPG volumes, metrics and logs, valkey and bulk NAS media,
and add a skipped PVC to `kubernetes/apps/kopiur-system/kopiur/backup-coverage-rule.yaml`.
Alert `PVCNotBackedUp` fires for any other PVC with no Kopiur backup for 24 h.
Full rule: CLAUDE.md "Backups".

### Always pin chart-managed PVC names

Every chart-managed PVC (`type: persistentVolumeClaim` without `existingClaim`)
must set `suffix: <key>`. Without it, app-template names the PVC `<release>` while it is
the only chart-managed PVC and `<release>-<key>` once there are two or more. So
adding, removing, or converting another PVC to `existingClaim` renames this one.
Argo then creates an empty PVC and prunes the old one, and with reclaim
`Delete` the data is gone. This wiped jdownloader2's config once.

- New PVC: `suffix: <key>`.
- Existing PVC that is already named bare `<release>`: use
  `forceRename: <release>`. Adding `suffix` would itself rename it.
- Before any change that drops or renames a PVC, render with `helm template` and
  diff the PVC names. Multi-PVC renders come out in random order, so compare
  sorted docs.
- Moving data to a new PVC (e.g. changing the storage class, which is
  immutable): create the new PVC, copy, and annotate the old live PVC
  `argocd.argoproj.io/sync-options: Prune=false` before switching, so the old
  one survives until the copy is verified. Then delete it by hand.

### Multiple Mount Points from Single PVC

```yaml
persistence:
  config:
    type: persistentVolumeClaim
    storageClass: longhorn
    accessMode: ReadWriteOnce
    size: 500Mi
    suffix: config
    globalMounts:
      - path: /config
        subPath: config
      - path: /metadata
        subPath: metadata
```

### EmptyDir (Temporary Data)

```yaml
persistence:
  tmp:
    type: emptyDir
    globalMounts:
      - path: /tmp
  cache:
    type: emptyDir
    globalMounts:
      - path: /app/.cache
```

### NFS Mounts (Media, Large Files)

Existing NAS media (`/mnt/data/10tb/...`), no PVC. For a NEW volume that belongs to one app
(a dataset in truenas-terraform + a static PV/PVC in `nfs-pv.yaml`), and for the other NAS
cases, see CLAUDE.md "NAS volumes".

```yaml
persistence:
  media:
    type: nfs
    server: nas.laboratory.casa
    path: /mnt/data/10tb/Media
    globalMounts:
      - path: /media
```

### Mounting Secrets as Files

```yaml
persistence:
  secrets:
    type: secret
    name: <app-name>-secret
    globalMounts:
      - path: /config/secrets.yaml
        subPath: secrets.yaml
        readOnly: true
```

### Mounting ConfigMaps as Files

```yaml
persistence:
  config-file:
    type: configMap
    name: <app-name>-config
    advancedMounts:
      main:
        app:
          - path: /config/configuration.yaml
            subPath: configuration.yaml
```

### Advanced Mounts (Per-Controller/Container)

For different mounts per container:

```yaml
persistence:
  data:
    type: persistentVolumeClaim
    storageClass: longhorn
    accessMode: ReadWriteOnce
    size: 1Gi
    advancedMounts:
      <controller-name>:
        <container-name>:
          - path: /data
            subPath: data
            readOnly: false
```

### Storage Classes

| Storage Class             | Use Case                                          |
| ------------------------- | ------------------------------------------------- |
| `longhorn`                | Default for all persistent data (replicated)      |
| `longhorn-single-replica` | Less critical data, saves space                   |
| `emptyDir` (no PVC)       | Scratch the app can lose (e.g., transcodes)       |
| (none: static NFS PV)     | Bulk data on the NAS: see CLAUDE.md "NAS volumes" |

---

## Security Context

### Standard Security Context (Recommended)

```yaml
defaultPodOptions:
  securityContext:
    runAsNonRoot: true
    runAsUser: 3000
    runAsGroup: 3000
    fsGroup: 3000
    fsGroupChangePolicy: OnRootMismatch
    seccompProfile: { type: RuntimeDefault }
```

### Container-Level Security

```yaml
containers:
  app:
    securityContext:
      allowPrivilegeEscalation: false
      readOnlyRootFilesystem: true
      capabilities:
        drop:
          - ALL
```

### Common User IDs

| UID   | Use Case                              |
| ----- | ------------------------------------- |
| 3000  | Default for most apps                 |
| 568   | Apps from k8s-at-home/bjw-s ecosystem |
| 1000  | Generic unprivileged user             |
| 65534 | nobody user (most restrictive)        |

### Privileged Containers

Only use when absolutely necessary (e.g., Home Assistant with USB devices):

```yaml
containers:
  app:
    securityContext:
      privileged: true
```

---

## Common Patterns

### Apps with Database (PostgreSQL)

The central CNPG cluster (`postgres-17-cluster`, namespace `database`) owns every
app role and database: `managed.roles` in
`kubernetes/apps/database/postgres-17-cluster/postgres-17-cluster.yaml`, a
`Database` per app in `databases.yaml`, and the role password in the 1Password
item `pg-role-<app>` (fields `username`/`password`), which an ExternalSecret in
`roles/` turns into Secret `pg-role-<app>` with label `cnpg.io/reload: "true"`.
There is no postgres-init container and no superuser password in app namespaces.
The app's own ExternalSecret builds its connection string from the same item
(template, see "Values built from other secrets"):

```yaml
controllers:
  app:
    annotations:
      reloader.stakater.com/auto: "true"
    containers:
      app:
        envFrom:
          - secretRef:
              name: <app-name>-secret   # e.g. DATABASE_URL=postgresql://<app>:<pw>@postgres-17-cluster-rw.database.svc.cluster.local:5432/<app>
```

Full steps: `.claude/skills/add-argo-app/SKILL.md` Phase 3.

### Sidecar Containers

```yaml
controllers:
  main:
    containers:
      app:
        image:
          repository: ghcr.io/example/app
          tag: 1.0.0
      browser: # Sidecar container
        image:
          repository: ghcr.io/browserless/chrome
          tag: v2.38.3
        env:
          SCREEN_WIDTH: "1920"
```

### CronJobs

```yaml
controllers:
  ip-rotator:
    type: cronjob
    cronjob:
      schedule: "15 * * * *"
      successfulJobsHistory: 1
      failedJobsHistory: 1
    containers:
      rotate:
        image:
          repository: curlimages/curl
          tag: 8.18.0
        command: ["/bin/sh", "-c"]
        args:
          - |
            echo "Running task..."
```

### LoadBalancer Services

```yaml
service:
  main:
    annotations:
      lbipam.cilium.io/ips: 10.25.30.56
    controller: main
    type: LoadBalancer
    ports:
      http:
        port: 8123
```

### Custom Health Probes

```yaml
containers:
  app:
    probes:
      startup:
        enabled: true
        custom: true
        spec:
          httpGet:
            path: /healthz
            port: 8080
          initialDelaySeconds: 10
          periodSeconds: 5
          failureThreshold: 30
      liveness:
        enabled: true
        custom: true
        spec:
          httpGet:
            path: /healthz
            port: 8080
          periodSeconds: 10
          failureThreshold: 3
      readiness:
        enabled: true
        custom: true
        spec:
          httpGet:
            path: /healthz
            port: 8080
          periodSeconds: 10
          failureThreshold: 3
```

### Reloader Annotations

Enable automatic pod restarts when secrets/configmaps change:

```yaml
controllers:
  main:
    annotations:
      reloader.stakater.com/auto: "true" # Auto-detect all secrets/configmaps
      # OR be specific:
      secret.reloader.stakater.com/reload: <secret-name>
      configmap.reloader.stakater.com/reload: <configmap-name>
```

---

## Anti-patterns to Avoid

### 1. Flux Variable Substitution

**Bad:**

```yaml
env:
  TZ: ${TIMEZONE}
persistence:
  config:
    existingClaim: "${VOLSYNC_CLAIM}"
```

**Good:**

```yaml
env:
  TZ: America/New_York
persistence:
  config:
    type: persistentVolumeClaim
    storageClass: longhorn
    accessMode: ReadWriteOnce
    size: 1Gi
```

### 2. Old Helm Chart Repository

**Bad:**

```yaml
repoURL: https://bjw-s.github.io/helm-charts/
```

**Good:**

```yaml
repoURL: ghcr.io/bjw-s-labs/helm
```

### 3. Missing Security Context

**Bad:**

```yaml
controllers:
  main:
    containers:
      app:
        image: ...
        # No security context
```

**Good:**

```yaml
defaultPodOptions:
  securityContext:
    runAsNonRoot: true
    runAsUser: 3000
    runAsGroup: 3000
    fsGroup: 3000
```

### 4. Hardcoded Secrets

**Bad:**

```yaml
env:
  DATABASE_PASSWORD: mysecretpassword
```

**Good:**

```yaml
envFrom:
  - secretRef:
      name: app-secret
```

### 5. Missing Resource Limits

**Bad:**

```yaml
containers:
  app:
    image: ...
    # No resources defined
```

**Good:**

```yaml
containers:
  app:
    image: ...
    resources:
      requests:
        cpu: 10m
        memory: 128Mi
      limits:
        memory: 512Mi
```

### 6. Inconsistent Naming

**Bad:**

```yaml
service:
  myservice:
    controller: main
route:
  myroute:
    # ...
    rules:
      - backendRefs:
          - identifier: differentname # Doesn't match
```

**Good:**

```yaml
service:
  app:
    controller: main
route:
  app:
    # ...
    rules:
      - backendRefs:
          - identifier: app # Matches service name
```

---

## Additional Resources

- See `.agents/workflows/translate-flux-to-argo.md` for migrating Flux apps
- bjw-s app-template documentation: <https://bjw-s-labs.github.io/helm-charts/>
- Argo CD documentation: <https://argo-cd.readthedocs.io/>
