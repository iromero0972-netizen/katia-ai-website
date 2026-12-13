#!/bin/sh
# Run from the repository root. Keep the desktop masters and the optional UHD sources.
set -eu
cd assets/industrial
for name in robot-cell aisle motion order servers logistics assembly lift; do
  case "$name" in
    robot-cell|aisle)
      # Short, closed GOPs for fast reverse seeking and precise scroll frames.
      filter='scale=1600:900:flags=lanczos'
      gop=6; bframes=0; crf=19;;
    *)
      # Keep room for portrait framing around each film's main subject.
      case "$name" in
        motion) focus=0.73;;
        order) focus=0.40;;
        servers|logistics) focus=0.60;;
        assembly) focus=0.50;;
        lift) focus=0.53;;
      esac
      filter="crop=1260:1080:(iw-ow)*$focus:0,scale=1008:864:flags=lanczos"
      gop=48; bframes=3; crf=21;;
  esac
  ffmpeg -y -v error -i "$name-1920.mp4" -map 0:v:0 -an -vf "$filter,setsar=1" \
    -c:v libx264 -profile:v high -level:v 4.0 -pix_fmt yuv420p -preset slow -threads 6 \
    -crf "$crf" -g "$gop" -bf "$bframes" -sc_threshold 0 -movflags +faststart "$name-mobile.mp4"
  ls -lh "$name-mobile.mp4"
done
