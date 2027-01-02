#!/bin/sh
# Builds tinyasr on the node and prints one RESULT line per run.
# RUNS: "threads:beam:seconds" entries, separated by spaces.
set -eu
cp /config/main.rs /work/bench/src/main.rs
cp /config/Cargo.toml /work/bench/Cargo.toml
cd /work/bench
cargo build --release --offline
grep -m1 'model name' /proc/cpuinfo
echo "avx flags: $(grep -m1 '^flags' /proc/cpuinfo | tr ' ' '\n' | grep -E '^(avx|fma)' | tr '\n' ' ')"
for run in $RUNS; do
  echo "load average: $(cat /proc/loadavg)"
  ./target/release/bench /work/models /work/audio.raw $(echo "$run" | tr ':' ' ')
done
echo DONE
