#!/bin/bash
# usage: shoot.sh name url [w h]
n=$1; u=$2; w=${3:-1440}; h=${4:-900}
timeout 60 google-chrome --headless=new --no-sandbox --disable-gpu --hide-scrollbars --window-size=$w,$h --virtual-time-budget=9000 --force-device-scale-factor=1 --user-agent="Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/124 Safari/537.36" --screenshot=$n.png "$u" >/dev/null 2>&1
echo "$n $(stat -c %s $n.png 2>/dev/null)"
