#!/bin/bash
set -eu
mkdir -p public/tex/low
for f in public/tex/core/{asphalt*,lay*,wear}.webp public/tex/city/*.webp; do
  case "$f" in
    *walls*) size=1536; quality=68 ;;
    *signs*) size=2048; quality=74 ;;
    *) size=512; quality=77 ;;
  esac
  magick "$f" -resize "$size" -quality "$quality" "public/tex/low/${f##*/}"
done
