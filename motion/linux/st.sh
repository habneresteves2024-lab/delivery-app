#!/bin/bash
# bash st.sh width cols t... : builds, renders stills in 3 workers, makes a sheet
cd "$(dirname "$0")"; W=$1; COL=$2; shift 2; S=stills; rm -rf $S; mkdir -p $S
npm run -s build || exit 1
A=("$@"); n=${#A[@]}; for k in 0 1 2; do L=(); for ((i=k;i<n;i+=3)); do L+=(${A[i]}); done; [ ${#L[@]} -gt 0 ] && timeout 200 node render.mjs still $W $S ${L[@]} | tail -4 & done; wait
ffmpeg -y -v error -pattern_type glob -i "$S/*.jpg" -vf "scale=${SC:-480}:-1,tile=${COL}x$(( (n+COL-1)/COL ))" -frames:v 1 stills.jpg
