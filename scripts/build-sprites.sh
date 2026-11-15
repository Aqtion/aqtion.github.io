#!/bin/bash
# Turns the flat vector art in art/sprites/ into pencil-drawn sprites in
# public/sprites/, using the same stroke renderer as the main drawing.
#
#   scripts/build-sprites.sh
#
# Needs Google Chrome, ImageMagick (magick) and cwebp.
set -euo pipefail
cd "$(dirname "$0")/.."
CHROME="${CHROME:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"
TMP="$(mktemp -d)"
SIZE=540   # drawn at this size...
OUT=420    # ...and saved at this one
mkdir -p public/sprites

for svg in art/sprites/*.svg; do
  name="$(basename "$svg" .svg)"
  # the colour art, and a silhouette of it to cut the sprite out with
  "$CHROME" --headless=new --disable-gpu --hide-scrollbars --user-data-dir="$TMP/profile-a-$name" --window-size=600,600 \
    --screenshot="$TMP/$name.png" "file://$PWD/$svg" 2>/dev/null
  sed 's|</style>|#bg{fill:#000!important;stroke:#000!important}:not(.line):not(#bg):not(svg):not(style):not(g){fill:#fff!important;fill-opacity:1!important;opacity:1!important}:not(#bg){stroke:#fff!important;opacity:1!important}</style>|' \
    "$svg" > "$TMP/$name-mask.svg"
  "$CHROME" --headless=new --disable-gpu --hide-scrollbars --user-data-dir="$TMP/profile-b-$name" --window-size=600,600 \
    --screenshot="$TMP/$name-mask.png" "file://$TMP/$name-mask.svg" 2>/dev/null

  magick "$TMP/$name.png" -resize ${SIZE}x${SIZE}! -depth 8 "rgb:$TMP/$name.raw"
  FADE=none STROKE=1.5 LIFT=1 SAT=1.08 QUALITY=1.2 CONTOUR=0.35 \
    node scripts/pencil-from-photo.mjs "$TMP/$name.raw" $SIZE $SIZE "$TMP/$name-out.raw" >/dev/null
  magick -size ${SIZE}x${SIZE} -depth 8 "rgb:$TMP/$name-out.raw" \
    \( "$TMP/$name-mask.png" -resize ${SIZE}x${SIZE}! -colorspace Gray -morphology Dilate Disk:2 -blur 0x1 \) \
    -alpha off -compose CopyOpacity -composite -resize ${OUT}x${OUT} "$TMP/$name-cut.png"
  cwebp -quiet -q 86 -alpha_q 90 "$TMP/$name-cut.png" -o "public/sprites/$name.webp"
  echo "public/sprites/$name.webp"
done
rm -rf "$TMP"
