#!/bin/bash
# renders 60 fps frames in 3 workers (restartable), then encodes with the song
cd "$(dirname "$0")"; F=frames; mkdir -p $F; [ -f public/song.mp3 ] || { echo "missing public/song.mp3"; exit 1; }; npm run -s build || exit 1
node render.mjs range 1920 60 0 480 $F & node render.mjs range 1920 60 480 1000 $F & node render.mjs range 1920 60 1000 1789 $F & wait
echo "frames: $(ls $F | wc -l)"
ffmpeg -y -v error -framerate 60 -i $F/%05d.jpg -i public/song.mp3 -t 29.81 -c:v libx264 -preset medium -crf 18 -pix_fmt yuv420p -vf "scale=out_color_matrix=bt709:out_range=tv" -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:a aac -b:a 192k -af "afade=t=out:st=29.3:d=0.5" -movflags +faststart final.mp4 && ls -l final.mp4
