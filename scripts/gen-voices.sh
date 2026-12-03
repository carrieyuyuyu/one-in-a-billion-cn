#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
OUT_DIR="$ROOT_DIR/public/audio"
TMP_DIR="$(mktemp -d)"
trap 'rm -rf "$TMP_DIR"' EXIT

mkdir -p "$OUT_DIR"

PYTHON_BIN="${PYTHON_BIN:-/opt/homebrew/Caskroom/miniconda/base/bin/python3}"
if ! "$PYTHON_BIN" -m edge_tts --version >/dev/null 2>&1; then
  PYTHON_BIN="$(command -v python3 || true)"
fi

VOICE="${EDGE_VOICE:-zh-CN-YunxiaNeural}"
EXCL_RATE="${EDGE_EXCL_RATE:-+8%}"
EXCL_PITCH="${EDGE_EXCL_PITCH:-+20Hz}"
BODY_RATE="${EDGE_BODY_RATE:-+16%}"
BODY_PITCH="${EDGE_BODY_PITCH:-+12Hz}"

generate_clip() {
  local key="$1"
  local excl_text="$2"
  local body_text="$3"
  local excl_mp3="$TMP_DIR/${key}-excl.mp3"
  local body_mp3="$TMP_DIR/${key}-body.mp3"
  local excl_wav="$TMP_DIR/${key}-excl.wav"
  local body_wav="$TMP_DIR/${key}-body.wav"
  local merged_wav="$TMP_DIR/${key}-merged.wav"
  local out_file="$OUT_DIR/voice-${key}.mp3"

  echo "Generating voice-${key}.mp3 (${VOICE}): ${excl_text} + ${body_text}"
  if [ -n "$PYTHON_BIN" ] && "$PYTHON_BIN" -m edge_tts --version >/dev/null 2>&1; then
    if "$PYTHON_BIN" -m edge_tts \
      --voice "$VOICE" \
      --rate="$EXCL_RATE" \
      --pitch="$EXCL_PITCH" \
      --text "$excl_text" \
      --write-media "$excl_mp3" >/dev/null 2>&1 \
      && "$PYTHON_BIN" -m edge_tts \
      --voice "$VOICE" \
      --rate="$BODY_RATE" \
      --pitch="$BODY_PITCH" \
      --text "$body_text" \
      --write-media "$body_mp3" >/dev/null 2>&1; then
      ffmpeg -y -hide_banner -loglevel error -i "$excl_mp3" \
        -af "silenceremove=start_periods=1:start_silence=0.02:start_threshold=-42dB,areverse,silenceremove=start_periods=1:start_silence=0.02:start_threshold=-42dB,areverse" \
        -ac 1 -ar 44100 "$excl_wav"
      ffmpeg -y -hide_banner -loglevel error -i "$body_mp3" \
        -af "silenceremove=start_periods=1:start_silence=0.02:start_threshold=-42dB,areverse,silenceremove=start_periods=1:start_silence=0.02:start_threshold=-42dB,areverse" \
        -ac 1 -ar 44100 "$body_wav"
      ffmpeg -y -hide_banner -loglevel error \
        -i "$excl_wav" -i "$body_wav" -f lavfi -t 0.06 -i "anullsrc=r=44100:cl=mono" \
        -filter_complex "[0:a][2:a][1:a]concat=n=3:v=0:a=1[out]" \
        -map "[out]" "$merged_wav"
    else
      echo "edge-tts split failed for ${key}, falling back to macOS say..."
      local fallback_aiff="$TMP_DIR/${key}-raw.aiff"
      say -v Tingting -r 215 -o "$fallback_aiff" "${excl_text}${body_text}"
      ffmpeg -y -hide_banner -loglevel error -i "$fallback_aiff" \
        -af "silenceremove=start_periods=1:start_silence=0.02:start_threshold=-42dB,areverse,silenceremove=start_periods=1:start_silence=0.02:start_threshold=-42dB,areverse" \
        -ac 1 -ar 44100 "$merged_wav"
    fi
  else
    local fallback_aiff="$TMP_DIR/${key}-raw.aiff"
    say -v Tingting -r 215 -o "$fallback_aiff" "${excl_text}${body_text}"
    ffmpeg -y -hide_banner -loglevel error -i "$fallback_aiff" \
      -af "silenceremove=start_periods=1:start_silence=0.02:start_threshold=-42dB,areverse,silenceremove=start_periods=1:start_silence=0.02:start_threshold=-42dB,areverse" \
      -ac 1 -ar 44100 "$merged_wav"
  fi

  # Presence EQ, punchy compression, subtle doubling warmth, tavern hall reverb, loudnorm -13 LUFS
  ffmpeg -y -hide_banner -loglevel error \
    -i "$merged_wav" \
    -af "highpass=f=95,equalizer=f=3000:t=q:w=1.3:g=3.5,acompressor=threshold=-20dB:ratio=3.5:attack=4:release=55,aecho=0.85:0.88:16|46|92:0.18|0.24|0.12,loudnorm=I=-13:TP=-1.2:LRA=11" \
    -ac 1 -ar 44100 -b:a 128k \
    "$out_file"
}

generate_clip "ssr" "哇！" "风云人物！"
generate_clip "ur" "哇！" "绝世无双！"
generate_clip "foil" "天呐！" "异彩降世！"

echo "Done. Generated files:"
ls -lh "$OUT_DIR"/voice-*.mp3
