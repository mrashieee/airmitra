#!/usr/bin/env bash
# Regenerate the AirMitra favicon and PWA icon set from the SVG sources.
# Requires ImageMagick 7 (`magick`).
set -euo pipefail
cd "$(dirname "$0")/.."

magick -background none -density 768 public/icon.svg -resize 192x192 -depth 8 -strip public/icon-192.png
magick -background none -density 768 public/icon.svg -resize 512x512 -depth 8 -strip public/icon-512.png
magick -background none -density 768 public/icon-maskable.svg -resize 512x512 -depth 8 -strip public/icon-maskable-512.png
magick -background none -density 768 public/icon-maskable.svg -resize 180x180 -depth 8 -strip public/apple-touch-icon.png

tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
magick -background none -density 768 public/icon-maskable.svg -resize 256x256 -depth 8 "$tmp/favicon-256.png"
magick "$tmp/favicon-256.png" -define icon:auto-resize=64,48,32,16 app/favicon.ico

echo "Regenerated icon-192.png, icon-512.png, icon-maskable-512.png, apple-touch-icon.png, favicon.ico"
