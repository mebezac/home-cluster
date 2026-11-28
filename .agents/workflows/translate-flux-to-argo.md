---
description: Translate a flux helm release to argo app
---

To translate a Flux HelmRelease to an Argo CD Application in the home-cluster:

1. Create app directory structure:

   ```
   kubernetes/apps/<app-name>/<app-name>/
   ```

   Note: Unless specified otherwise, each app should have its own namespace with the same name as the app itself.

2. Create values.yaml with the Helm chart values from the Flux HelmRelease

3. For secrets, create:

   - `<secret-name>.sops.yaml` - Contains encrypted sensitive data
   - `secret-generator.yaml` - ksops configuration referencing the sops file
   - `kustomization.yaml` - References the secret generator

In the home-cluster project, secrets are managed using ksops with the following pattern:

A. Create a `secret-generator.yaml` file with:
`yaml
    apiVersion: viaduct.ai/v1
    kind: ksops
    metadata:
      name: [app-name]-secret-generator
      annotations:
        config.kubernetes.io/function: |
          exec:
            path: ksops
    files:
      - ./[secret-file].sops.yaml
    `

B. Create a SOPS-encrypted secret file (e.g., `[secret-file].sops.yaml`) with the actual secret data.

C. Include the secret generator in a `kustomization.yaml` file:
`yaml
    apiVersion: kustomize.config.k8s.io/v1beta1
    kind: Kustomization
    generators:
      - secret-generator.yaml
    `

This pattern is used throughout the cluster for managing sensitive configuration data securely.
Write the secret file with plaintext values, then encrypt it yourself in place with `sops --encrypt --in-place <file>.sops.yaml` before committing (`.sops.yaml` creation rules + `SOPS_AGE_KEY_FILE` via mise mean no flags are needed). NEVER commit a plaintext secret, and NEVER commit/push the age private key (`age.key`/`*.key`) — only the public recipient lives in `.sops.yaml`.
Also note whenever you see https://bjw-s.github.io/helm-charts/ change it to ghcr.io/bjw-s-labs/helm

4. Create Argo CD Application definition:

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
           releaseName: <release-name>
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

5. Place the Application definition at:

   ```
   kubernetes/argo/apps/<app-name>/<app-name>.yaml
   ```

6. For HTTP routing (HTTPRoutes, never Ingress):

   - Flux app-template "route" blocks map almost 1:1 onto app-template's top-level `route:` key; keep `hostnames`, `parentRefs` and `rules`, fixing only these:
   - Always change the domain to `laboratory.casa` (if the user wants `heremag.free` / `zac.pizza` instead, the route still uses `envoy-external` but needs a hand-added CNAME in that domain's `cloudflared-*/config/dnsendpoint.sops.yaml`; see AGENTS.md "Other Domains")
   - Choose an appropriate subdomain based on the service function (e.g., `speedtest` for OpenSpeedTest, `photos` for photo services)
   - Point `parentRefs` at `envoy-internal` (default, LAN only) or `envoy-external` (internet via cloudflared), namespace `network`, `sectionName: https`. Never both on one route
   - Drop route annotations (external-dns, nginx, etc.); none are needed
   - For Authelia forward auth, add `labels: { auth: authelia }` to the route (works in `network`; other namespaces need their own `authelia` SecurityPolicy copy plus an entry in `kubernetes/apps/security/authelia/referencegrant.yaml`)
   - Do not include TLS, timeout or body-size configuration (handled at the Gateway)
   - Make sure the backendRef `identifier` matches the service name (usually `app`)
   - Ensure the port matches the name (or number) of the port in the service (usually `http`)
   - Flux "ingress" blocks get converted to the same `route:` shape
   - Example route configuration in values.yaml:

   ```yaml
   route:
     app:
       hostnames:
         - <appropriate-subdomain>.laboratory.casa
       parentRefs:
         - name: envoy-internal
           namespace: network
           sectionName: https
       rules:
         - backendRefs:
             - identifier: app
               port: http
   ```

Key differences from Flux:

- Uses Argo CD's Application resource instead of Flux's HelmRelease
- References values from Git repo using the `$<app-name>-repo` syntax
- Uses ksops for secret management instead of Flux's valuesFrom
- No need to add Helm repositories in the repositories directory as they're referenced directly in the Application
- Standardizes on `laboratory.casa` domain with appropriate subdomains
- Exposes apps via Envoy Gateway HTTPRoutes (no Ingress, no route annotations)

7. For persistence configuration:

   Most apps require persistent storage. The standard pattern is to create a PVC using Longhorn with ReadWriteOnce access mode.

   A. Basic PVC with Longhorn (most common):

   ```yaml
   persistence:
     <name>:
       type: persistentVolumeClaim
       storageClass: longhorn
       accessMode: ReadWriteOnce
       size: <size>  # e.g., 1Gi, 5Gi
       suffix: <name>  # Optional: appended to PVC name for clarity
       globalMounts:
         - path: /mount/path
           subPath: subfolder  # Optional: creates subfolder in PVC
   ```

   B. emptyDir (for temporary data that doesn't need persistence):

   ```yaml
   persistence:
     <name>:
       type: emptyDir
       globalMounts:
         - path: /tmp
   ```

   C. Mounting secrets as files (for sensitive configuration):

   ```yaml
   persistence:
     <name>:
       type: secret
       name: <secret-name>
       globalMounts:
         - path: /path/to/file
           subPath: <key-name>  # The secret key to mount as file
           readOnly: true
   ```

   D. Mounting ConfigMaps as files:

   ```yaml
   persistence:
     <name>:
       type: configMap
       name: <configmap-name>
       globalMounts:
         - path: /path/to/file
           subPath: <key-name>
           readOnly: true
   ```

   E. Advanced mounts (per-controller/per-container):

   Use `advancedMounts` instead of `globalMounts` when you need different mounts for different containers:

   ```yaml
   persistence:
     <name>:
       type: persistentVolumeClaim
       storageClass: longhorn
       accessMode: ReadWriteOnce
       size: 1Gi
       advancedMounts:
         <controller-name>:
           <container-name>:
             - path: /path
               subPath: subfolder
               readOnly: true
               mountPropagation: HostToContainer  # Optional: for host path access
   ```

   Notes:
   - Always use `storageClass: longhorn` and `accessMode: ReadWriteOnce` unless specifically required otherwise
   - Flux NFS volumes or a NAS StorageClass: there is none here. Use `type: nfs` for existing NAS media, or a new NAS volume (CLAUDE.md "NAS volumes")
   - Use `suffix` to make PVC names more descriptive (e.g., `suffix: config` → `appname-config`)
   - Use `subPath` to organize data within a single PVC
   - Multiple persistence entries can be defined for different data types (e.g., `config`, `data`, `cache`)
