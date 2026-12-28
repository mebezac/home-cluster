"""Keep the Connect database small: delete old rows of its activity log.

Connect writes one row in activity_events per API request and never deletes any
(github.com/1Password/connect/issues/90), about 13 MB a day here, so the 1Gi cache
volume would fill. Rows older than KEEP_DAYS go. (Their "reported" flag does not help: it
was 0 on all 964,541 rows after 23 days.) SQLite reuses the free pages, so the file stops
growing; it does not shrink.

An error ends the script on purpose: the container then restarts, and a lasting fault
(a new table layout, for example) shows as KubePodCrashLooping.
"""

import os
import signal
import sqlite3
import sys
import time

DB = os.environ.get("DB", "/config/.op/data/1password.sqlite")
KEEP_DAYS = int(os.environ.get("KEEP_DAYS", "7"))
INTERVAL = int(os.environ.get("INTERVAL", "86400"))
BATCH = 2000


def prune():
    # mode=rw: never create the file. On a new volume Connect makes it first.
    db = sqlite3.connect(f"file:{DB}?mode=rw", uri=True, timeout=30, isolation_level=None)
    try:
        first, last = db.execute(
            "SELECT min(id), max(id) FROM activity_events WHERE timestamp < datetime('now', ?)",
            (f"-{KEEP_DAYS} days",),
        ).fetchone()
        deleted = 0
        # Small transactions, with a pause, so Connect never waits long for the write lock.
        while first is not None and first <= last:
            deleted += db.execute(
                "DELETE FROM activity_events WHERE id BETWEEN ? AND ?",
                (first, min(first + BATCH - 1, last)),
            ).rowcount
            first += BATCH
            time.sleep(0.1)
        total = db.execute("PRAGMA page_count").fetchone()[0]
        free = db.execute("PRAGMA freelist_count").fetchone()[0]
        size = db.execute("PRAGMA page_size").fetchone()[0]
        print(f"deleted {deleted} events; file {total * size / 1e6:.0f} MB, free inside {free * size / 1e6:.0f} MB", flush=True)
    finally:
        db.close()


signal.signal(signal.SIGTERM, lambda *_: sys.exit(0))
while True:
    if os.path.exists(DB):
        prune()
        delay = INTERVAL
    else:
        delay = 60
    if INTERVAL == 0:
        break
    time.sleep(delay)
