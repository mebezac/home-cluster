#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.12"
# dependencies = ["pyyaml"]
# ///
"""Secrets in 1Password (vault "homelab") for External Secrets.

Item convention (one item per Kubernetes Secret):
  category  SECURE_NOTE
  title     the Secret name (an override for a name used twice)
  fields    one CONCEALED field per Secret key, label = the key
  tags      k8s, ns/<namespace>, repo/<repo>, and the rotation tags:
              rotation/agent   - at least one value an agent can rotate alone
              rotation/manual  - at least one value only the owner can rotate
                                 (a third-party key, or a data/device key)
              rotated/<yyyy-mm> - every rotation/agent value has a new value
  notes     where the Secret is used and the class of each field

Subcommands
  new      create an item with new random values and write its ExternalSecret
  set      change values in an existing item (KEY=gen[:LEN] or KEY=env:VAR), add tags
  migrate  move the Secrets of one ksops generator from SOPS to 1Password, as-is
           (values unchanged), and rewrite the kustomization to ExternalSecrets

Auth: OP_SERVICE_ACCOUNT_TOKEN (a service account with write access to homelab), or
a signed-in `op`. Values go only through pipes to `op`; nothing is printed or written
to disk except the ExternalSecret manifests (which hold no values).
"""
import argparse, base64, datetime, json, os, re, secrets, subprocess, sys

VAULT = "homelab"
STORE = "onepassword-connect"


def op(args, stdin=None):
    r = subprocess.run(["op", *args], input=stdin, capture_output=True, text=True)
    if r.returncode:
        raise SystemExit(f"FAIL: op {' '.join(args[:3])}: {r.stderr.strip()}")
    return r.stdout


def item_exists(title):
    r = subprocess.run(["op", "item", "get", title, "--vault", VAULT, "--format", "json"],
                       capture_output=True, text=True)
    return json.loads(r.stdout) if r.returncode == 0 else None


def create_item(title, fields, tags, notes):
    """fields: list of (label, value). Returns the item id."""
    body = {"title": title, "category": "SECURE_NOTE", "tags": sorted(set(tags)),
            "fields": [{"id": "notesPlain", "type": "STRING", "purpose": "NOTES",
                        "label": "notesPlain", "value": notes}]
            + [{"id": re.sub(r"[^A-Za-z0-9]", "_", k)[:60] or "f", "type": "CONCEALED",
                "label": k, "value": v} for k, v in fields]}
    out = json.loads(op(["item", "create", "--vault", VAULT, "--format", "json", "-"],
                        stdin=json.dumps(body)))
    got = {f.get("label"): f.get("value") for f in out.get("fields", [])}
    for k, v in fields:
        if (got.get(k) or "") != v:
            raise SystemExit(f"FAIL: item {title}: field {k} did not round-trip")
    return out["id"]


def yaml_str(s):
    return json.dumps(s)  # a JSON string is a valid YAML scalar


def externalsecret(name, namespace, title, keys, b64keys, stype, labels, annotations, comment):
    L = ["---", *[f"# {c}" for c in comment],
         "apiVersion: external-secrets.io/v1", "kind: ExternalSecret", "metadata:",
         f"  name: {name}"]
    if namespace:
        L.append(f"  namespace: {namespace}")
    L += ["spec:", "  secretStoreRef:", "    kind: ClusterSecretStore", f"    name: {STORE}",
          "  refreshInterval: 1h", "  target:", f"    name: {name}"]
    if stype or labels or annotations:
        L += ["    template:", "      engineVersion: v2"]
        if stype:
            L.append(f"      type: {stype}")
        if labels or annotations:
            L.append("      metadata:")
            for kind, d in (("labels", labels), ("annotations", annotations)):
                if d:
                    L.append(f"        {kind}:")
                    L += [f"          {yaml_str(k)}: {yaml_str(str(v))}" for k, v in d.items()]
    L.append("  data:")
    for k in keys:
        L += [f"    - secretKey: {yaml_str(k)}", "      remoteRef:",
              f"        key: {yaml_str(title)}", f"        property: {yaml_str(k)}"]
        if k in b64keys:
            L.append("        decodingStrategy: Base64")
    return "\n".join(L) + "\n"


def sops_decrypt(path):
    r = subprocess.run(["sops", "decrypt", path], capture_output=True, text=True)
    if r.returncode:
        raise SystemExit(f"FAIL: sops decrypt {path}: {r.stderr.strip()}")
    import yaml
    return [d for d in yaml.safe_load_all(r.stdout) if d]


def tags_for(classes, namespace, repo):
    t = ["k8s", f"ns/{namespace or 'none'}", f"repo/{repo}"]
    if "agent" in classes.values():
        t.append("rotation/agent")
    if "manual" in classes.values():
        t.append("rotation/manual")
    return t


def notes_for(namespace, name, where, classes, extra=""):
    by = {c: [k for k, v in classes.items() if v == c] for c in ("agent", "manual", "none")}
    lines = [f"Kubernetes Secret {namespace or '(app namespace)'}/{name}, from ExternalSecret {where}."]
    if by["agent"]:
        lines.append("Agent can rotate: " + ", ".join(by["agent"]))
    if by["manual"]:
        lines.append("Owner must rotate: " + ", ".join(by["manual"]))
    if by["none"]:
        lines.append("Not secret (config): " + ", ".join(by["none"]))
    if extra:
        lines.append(extra)
    return "\n".join(lines)


# --- kustomization text edits (keeps comments and layout) -------------------------

def add_resources(kpath, entries):
    s = open(kpath).read()
    if re.search(r"^resources:\s*\[\]\s*$", s, re.M):
        s = re.sub(r"^resources:\s*\[\]\s*$", "resources:", s, flags=re.M)
    if not re.search(r"^resources:\s*$", s, re.M):
        s = s.rstrip("\n") + "\nresources:\n"
    m = re.search(r"^resources:\s*\n((?:[ \t]*(?:-.*|#.*)?\n)*)", s, re.M)
    block = m.group(1)
    indent = (re.search(r"^([ \t]*)-", block, re.M) or [None, "  "])[1]
    have = set(re.findall(r"^[ \t]*-\s*(\S+)", block, re.M))
    new = "".join(f"{indent}- {e}\n" for e in entries if e not in have and f"./{e}" not in have)
    s = s[:m.end(1)] + new + s[m.end(1):] if block.endswith("\n") or not block else s
    open(kpath, "w").write(s)


def drop_generator(kpath, genfile):
    s = open(kpath).read()
    s = re.sub(rf"^[ \t]*-\s*(\./)?{re.escape(genfile)}[ \t]*(\n|\Z)", "", s, flags=re.M)
    # a generators: key with no items left
    s = re.sub(r"^generators:\s*\n(?=(?:[ \t]*#.*\n)*(?:[A-Za-z]|\Z))", "", s, flags=re.M)
    s = re.sub(r"^generators:\s*\Z", "", s, flags=re.M)
    open(kpath, "w").write(s)


def drop_from_generator(gpath, files):
    s = open(gpath).read()
    for f in files:
        s = re.sub(rf"^[ \t]*-\s*(\./)?{re.escape(f)}[ \t]*(\n|\Z)", "", s, flags=re.M)
    open(gpath, "w").write(s)
    import yaml
    left = [d for d in yaml.safe_load_all(s) if d]
    return sum(len(d.get("files") or []) for d in left)


# --- subcommands --------------------------------------------------------------------

def cmd_migrate(a):
    import yaml
    classes_all = json.load(open(a.classes))
    titles = json.load(open(a.titles)) if a.titles else {}
    gdir = os.path.dirname(os.path.abspath(a.generator))
    gname = os.path.basename(a.generator)
    kpath = os.path.join(gdir, "kustomization.yaml")
    repo_root = subprocess.run(["git", "-C", gdir, "rev-parse", "--show-toplevel"],
                               capture_output=True, text=True).stdout.strip()
    repo = os.path.basename(repo_root)
    gen = [d for d in yaml.safe_load_all(open(a.generator)) if d]
    files = [f for d in gen for f in (d.get("files") or [])]
    moved, new_res = [], []
    for f in files:
        if any(f.endswith(x) for x in (a.skip or [])):
            print(f"SKIP {f}: --skip")
            continue
        fpath = os.path.normpath(os.path.join(gdir, f))
        docs = sops_decrypt(fpath)
        if any(d.get("kind") != "Secret" for d in docs):
            print(f"SKIP {f}: holds a {','.join(sorted({d.get('kind') for d in docs}))}, not only Secrets")
            continue
        es_docs = []
        for d in docs:
            m = d.get("metadata") or {}
            name, ns = m["name"], m.get("namespace")
            fields, b64 = [], set()
            for k, v in (d.get("stringData") or {}).items():
                fields.append((k, "" if v is None else str(v)))
            for k, v in (d.get("data") or {}).items():
                raw = base64.b64decode(v or "")
                try:
                    fields.append((k, raw.decode("utf-8")))
                except UnicodeDecodeError:
                    fields.append((k, v)); b64.add(k)
            key = f"{ns or ''}/{name}"
            classes = classes_all.get(key) or classes_all.get(f"/{name}")
            if classes is None:
                raise SystemExit(f"FAIL: no rotation classes for {key} in {a.classes}")
            missing = [k for k, _ in fields if k not in classes]
            if missing:
                raise SystemExit(f"FAIL: {key}: no class for keys {missing}")
            title = titles.get(key, name)
            es_rel = os.path.relpath(fpath, repo_root).replace(".sops.yaml", ".externalsecret.yaml")
            have = item_exists(title)
            if have:
                labels = {x.get("label") for x in have.get("fields", [])}
                if not {k for k, _ in fields} <= labels:
                    raise SystemExit(f"FAIL: item {title} exists without all keys")
                print(f"KEEP item {title} (exists)")
            elif not a.dry_run:
                create_item(title, fields, tags_for(classes, ns, repo),
                            notes_for(ns, name, f"{repo}:{es_rel}", classes))
                print(f"ITEM {title}: {len(fields)} fields, tags {','.join(tags_for(classes, ns, repo)[3:])}")
            labels = dict(m.get("labels") or {})
            ann = {k: v for k, v in (m.get("annotations") or {}).items()
                   if not k.startswith("argocd.argoproj.io/")}
            stype = d.get("type") if d.get("type") not in (None, "Opaque") else None
            es_docs.append(externalsecret(
                name, ns, title, [k for k, _ in fields], b64, stype, labels, ann,
                [f"From 1Password (vault {VAULT}, item \"{title}\"), not SOPS. Moved as-is on "
                 f"{datetime.date.today()}; see the item's tags for rotation."]))
        es_path = fpath.replace(".sops.yaml", ".externalsecret.yaml")
        if not a.dry_run:
            open(es_path, "w").write("".join(es_docs))
            subprocess.run(["git", "-C", repo_root, "rm", "-q", fpath], check=True)
        moved.append(f)
        new_res.append(os.path.relpath(es_path, gdir))
    if a.dry_run or not moved:
        print(f"{'DRY ' if a.dry_run else ''}moved {len(moved)}/{len(files)}")
        return
    left = drop_from_generator(a.generator, moved)
    add_resources(kpath, new_res)
    if left == 0:
        os.remove(a.generator)
        subprocess.run(["git", "-C", repo_root, "rm", "-q", "--cached", "--ignore-unmatch",
                        a.generator], check=False)
        drop_generator(kpath, gname)
    print(f"moved {len(moved)}/{len(files)}; generator {'removed' if left == 0 else f'keeps {left}'}")


def cmd_new(a):
    fields, classes = [], {}
    for spec in a.field:
        k, _, how = spec.partition("=")
        if how.startswith("gen"):
            n = int(how.split(":")[1]) if ":" in how else 48
            fields.append((k, secrets.token_urlsafe(n)[:n])); classes[k] = "agent"
        elif how.startswith("env:"):
            fields.append((k, os.environ[how[4:]])); classes[k] = a.rotation
        else:
            raise SystemExit(f"FAIL: --field {k}=gen[:N] or {k}=env:VAR")
    repo_root = subprocess.run(["git", "-C", a.dir, "rev-parse", "--show-toplevel"],
                               capture_output=True, text=True).stdout.strip()
    title = a.title or a.name
    if item_exists(title):
        raise SystemExit(f"FAIL: item {title} exists")
    out = os.path.join(a.dir, f"{a.name}.externalsecret.yaml")
    rel = os.path.relpath(os.path.abspath(out), repo_root)
    create_item(title, fields, tags_for(classes, a.namespace, os.path.basename(repo_root)),
                notes_for(a.namespace, a.name, f"{os.path.basename(repo_root)}:{rel}", classes, a.note or ""))
    open(out, "w").write(externalsecret(a.name, None, title, [k for k, _ in fields], set(),
                                        a.type, {}, {}, [f"From 1Password (vault {VAULT}, item \"{title}\"), not SOPS."]))
    print(f"ITEM {title}: {len(fields)} fields; wrote {rel} (add it to the kustomization resources)")


def cmd_set(a):
    r = subprocess.run(["op", "item", "get", a.title, "--vault", VAULT, "--format", "json", "--reveal"],
                       capture_output=True, text=True)
    if r.returncode:
        raise SystemExit(f"FAIL: op item get {a.title}: {r.stderr.strip()}")
    item = json.loads(r.stdout)
    fields = item.setdefault("fields", [])
    changed = []
    for spec in a.field or []:
        k, _, how = spec.partition("=")
        if how.startswith("gen"):
            n = int(how.split(":")[1]) if ":" in how else 48
            val = secrets.token_urlsafe(n)[:n]
        elif how.startswith("env:"):
            val = os.environ[how[4:]]
        else:
            raise SystemExit(f"FAIL: --field {k}=gen[:N] or {k}=env:VAR")
        f = next((x for x in fields if x.get("label") == k), None)
        if f is None:
            fields.append({"id": re.sub(r"[^A-Za-z0-9]", "_", k)[:60], "type": "CONCEALED", "label": k, "value": val})
        else:
            f["value"] = val
        changed.append(k)
    item["tags"] = sorted(set(item.get("tags", [])) | set(a.tag or []))
    out = json.loads(op(["item", "edit", item["id"], "--vault", VAULT, "--format", "json",
                         "--template", "/dev/stdin"], stdin=json.dumps(item)))
    print(f"SET {a.title}: changed {','.join(changed) or '-'}; tags {','.join(out.get('tags', []))}")


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sp = p.add_subparsers(dest="cmd", required=True)
    m = sp.add_parser("migrate")
    m.add_argument("generator")
    m.add_argument("--classes", required=True, help="JSON: {\"ns/name\": {\"KEY\": agent|manual|none}}")
    m.add_argument("--titles", help="JSON: {\"ns/name\": \"item title\"} for names used twice")
    m.add_argument("--skip", action="append", help="leave this file (suffix match) in SOPS")
    m.add_argument("--dry-run", action="store_true")
    n = sp.add_parser("new")
    n.add_argument("--name", required=True, help="the Kubernetes Secret name (and item title)")
    n.add_argument("--namespace", required=True)
    n.add_argument("--dir", required=True, help="the app directory for the ExternalSecret")
    n.add_argument("--field", action="append", required=True, help="KEY=gen[:LEN] or KEY=env:VAR")
    n.add_argument("--rotation", choices=["agent", "manual"], default="manual",
                   help="class of env: values (gen values are always agent)")
    n.add_argument("--title")
    n.add_argument("--type", help="Secret type, if not Opaque")
    n.add_argument("--note")
    st = sp.add_parser("set")
    st.add_argument("title")
    st.add_argument("--field", action="append", help="KEY=gen[:LEN] or KEY=env:VAR")
    st.add_argument("--tag", action="append", help="add a tag, e.g. rotated/2026-12")
    a = p.parse_args()
    {"migrate": cmd_migrate, "new": cmd_new, "set": cmd_set}[a.cmd](a)


if __name__ == "__main__":
    main()
