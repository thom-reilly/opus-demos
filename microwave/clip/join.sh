#!/bin/sh
# joins out/a..h.mp4 into out/film.mp4 (no sound). len.json says how much of the start of each shot to skip, and its full length
cd "$(dirname "$0")/../out" || exit 1
F=$(python3 -c "
import json;N=json.load(open('../clip/len.json'));k=sorted(N)
print(';'.join(f'[{i}:v]trim=start_frame={round(N[n][0]*60)},setpts=PTS-STARTPTS[v{i}]' for i,n in enumerate(k))+';'+''.join(f'[v{i}]' for i in range(len(k)))+f'concat=n={len(k)}[v]')")
ffmpeg -y -loglevel error $(for n in a b c d e f g h; do echo "-i $n.mp4"; done) -filter_complex "$F" -map '[v]' -c:v libx264 -preset slow -crf 19 -maxrate 14M -bufsize 28M -pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 -r 60 film.mp4
