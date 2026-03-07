#!/usr/bin/env bash
set -euo pipefail

# Download the full Arabic Qur'an JSON (Uthmani / Qurandoori minified)
URL="https://cdn.jsdelivr.net/gh/fawazahmed0/quran-api@1/editions/ara-qurandoori.min.json"
OUT="src/data/quran-ar.json"

mkdir -p "$(dirname "$OUT")"
echo "Downloading $URL → $OUT..."
curl -fsSL "$URL" -o "$OUT"
echo "Download complete: $(wc -c < "$OUT") bytes"

# Try to count chapters (requires python3)
if command -v python3 >/dev/null 2>&1; then
  CHAPTERS=$(python3 - <<PY
import json
o=json.load(open("$OUT"))
items=o.get("quran", o)
chapters=sorted({int(i.get("chapter")) for i in items})
print(len(chapters))
PY
  )
  echo "Chapters found: $CHAPTERS"
else
  echo "python3 not found — to verify chapters run: python3 -c \"import json; o=json.load(open('$OUT')); print(len({int(i.get('chapter')) for i in o.get('quran', o)}))\""
fi

echo "Done."
