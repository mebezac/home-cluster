"""Return the Victoria bearer header for Codex's MCP client."""

import json
import os
import subprocess
from pathlib import Path


repo = Path(__file__).resolve().parents[1]
age_key = repo / "age.key"
if not age_key.is_file():
    # Linked worktrees share the primary checkout's untracked key.
    git_dir = subprocess.check_output(
        ["git", "-C", str(repo), "rev-parse", "--path-format=absolute", "--git-common-dir"],
        text=True,
    ).strip()
    age_key = Path(git_dir).parent / "age.key"

token = subprocess.check_output(
    [
        "sops",
        "decrypt",
        "--extract",
        '["VICTORIA_MCP_TOKEN"]',
        str(repo / "mcp-secrets.sops.json"),
    ],
    env={**os.environ, "SOPS_AGE_KEY_FILE": str(age_key)},
    text=True,
).strip()
if not token:
    raise SystemExit("VICTORIA_MCP_TOKEN is empty in mcp-secrets.sops.json")

print(json.dumps({"Authorization": f"Bearer {token}"}))
