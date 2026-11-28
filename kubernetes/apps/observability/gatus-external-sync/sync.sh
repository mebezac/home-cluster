#!/bin/sh
set -eu

. /work/sftp.env

export RCLONE_CONFIG_CALIBER_TYPE=sftp
export RCLONE_CONFIG_CALIBER_HOST="$SFTP_HOST"
export RCLONE_CONFIG_CALIBER_PORT="$SFTP_PORT"
export RCLONE_CONFIG_CALIBER_USER="$SFTP_USER"
export RCLONE_CONFIG_CALIBER_PASS="$(rclone obscure "$SFTP_PASS")"

LOCAL_FILE=/work/cluster-routes.yaml
REMOTE_FILE=caliber:/data/cluster-routes.yaml

LOCAL_SHA="$(sha256sum "$LOCAL_FILE" | awk '{print $1}')"
REMOTE_SHA="$(rclone cat "$REMOTE_FILE" 2>/dev/null | sha256sum | awk '{print $1}' || true)"

if [ "$LOCAL_SHA" = "$REMOTE_SHA" ]; then
  echo "No change in /data/cluster-routes.yaml (sha256=$LOCAL_SHA); skipping upload"
  exit 0
fi

echo "Uploading updated /data/cluster-routes.yaml (sha256=$LOCAL_SHA)..."
rclone copyto "$LOCAL_FILE" "$REMOTE_FILE"
echo "Upload complete; Gatus will auto-reload within 30s"
