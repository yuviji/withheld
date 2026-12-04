#!/bin/bash
# usage: ./render.sh <html-file>[#hash] <out.png> <width> <height>   -> 2x PNG via headless Chrome, transparent bg off
# --allow-file-access-from-files lets a page load the JSON file beside it.
set -e
google-chrome --headless=new --disable-gpu --no-sandbox --hide-scrollbars --allow-file-access-from-files --force-device-scale-factor=2 \
  --window-size=$3,$4 --virtual-time-budget=4000 --screenshot="$2" "file://$(realpath "$1")" 2>/dev/null
python3 -c "from PIL import Image; im=Image.open('$2'); print('$2', im.size)"
