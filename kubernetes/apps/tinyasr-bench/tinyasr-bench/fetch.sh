#!/bin/sh
# Init step: the tinyasr source and English model at a pinned commit, and 10 minutes of audio.
set -eu
base="https://raw.githubusercontent.com/dkaraush/tinyasr/${TINYASR_COMMIT}"
mkdir -p /work/tinyasr/src/lid /work/models /work/bench/src
get() { curl -fsSL --retry 3 "$base/$1" -o "$2"; }

get Cargo.toml /work/tinyasr/Cargo.toml
for f in compat context fbank ffi file kernels lib model no_std_runtime onnx par pool session text \
  tinypar vad zapformer lid/ffi lid/gemm lid/mod; do
  get "src/$f.rs" "/work/tinyasr/src/$f.rs"
done
for f in en-ru-uk.tzf silero_vad.onnx; do
  get "models/$f.gz" "/work/models/$f.gz"
  gzip -d "/work/models/$f.gz"
done
ffmpeg -nostdin -v error -y -i "$AUDIO_URL" -vn -ac 1 -ar 16000 -t 600 -f s16le /work/audio.raw
