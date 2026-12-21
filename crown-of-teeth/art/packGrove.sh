#!/bin/bash
# Pack alpha with diffuse for one texture fetch and resize the normal maps for WebGL.
set -eu
dst=dist/grove
for id in grass_medium_01 fern_02 shrub_03; do
 convert "$1/${id}_Diffuse.jpg" "$1/${id}_Alpha.jpg" -alpha off -compose CopyOpacity -composite -quality 88 "$dst/$id.webp"
done
for id in rock_07 palm_tree_bark coast_sand_02; do
 convert "$1/${id}_Diffuse.jpg" -quality 87 "$dst/$id.webp"
 convert "$1/${id}_nor_gl.jpg" -resize 768x768 -quality 90 "$dst/${id}_n.webp"
done
for id in tree0 tree1; do
 convert "$1/$id.png" -quality 88 "$dst/$id.webp"
done
