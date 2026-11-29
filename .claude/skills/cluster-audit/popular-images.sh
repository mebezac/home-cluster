#!/usr/bin/env bash
# The most-run images and charts across the ~305 home-ops repos that kubesearch indexes, for the
# cluster-audit discovery sweep (SKILL.md section 4, "Discoveries"). Diff the output against what
# this cluster runs to find jobs we do not cover.
# Usage: popular-images.sh images [N]    top N image repositories by repo count (default 400)
#        popular-images.sh charts [N]    top N charts by deployment count, app-template left out
# Output TSV: count <TAB> name <TAB> one versioned tag seen (the last in text order, a hint only)
# for images, or the chart source for charts.
set -euo pipefail
here=$(dirname "$0")
mode=${1:-images}; n=${2:-400}
case $mode in
  images)
    # search_images ranks by usage (files), not by repos: fetch pages, then sort by repo_count.
    for ((off = 0; off < n + 200; off += 100)); do
      "$here/kubesearch.sh" search_images "{\"query\":\"/\",\"limit\":100,\"offset\":$off}" |
        jq -r '.results[] | [.repo_count, .repository, (.tags | map(select(test("^v?[0-9]"))) | last // "")] | @tsv'
    done | sort -u | sort -t$'\t' -k1,1nr | head -n "$n" ;;
  charts)
    for ((off = 0; off < n + 100; off += 100)); do
      "$here/kubesearch.sh" search_releases "{\"query\":\"/\",\"limit\":100,\"offset\":$off}" |
        jq -r '.results[] | select(.chart != "app-template") | [.deployment_count, .chart, .chart_source_url] | @tsv'
    done | sort -u | sort -t$'\t' -k1,1nr | head -n "$n" ;;
  *) sed -n '2,8p' "$0"; exit 1 ;;
esac
