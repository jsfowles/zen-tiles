#!/bin/zsh
# Run the probe $PROBE in a hidden test Zen with a copy of the chrome folder
# $CHROME (links followed), the scripts in $JS and, if set, the extensions in $EXT.
# run-zen.sh <name> <port> [user_pref lines...]
T=${0:A:h}; O=$T/out; name=$1; port=$2; shift 2
P=$(mktemp -d -t zen-$name); mkdir -p $P/chrome; [ -n "$EXT" ] && cp -R "$EXT" $P/extensions
cp -RL "$CHROME"/. $P/chrome/; rm -rf $P/chrome/JS; mkdir -p $P/chrome/JS; cp $JS/*.uc.js $P/chrome/JS/
{ echo 'user_pref("toolkit.legacyUserProfileCustomizations.stylesheets", true);'
  echo 'user_pref("zen.welcome-screen.seen", true);'
  echo 'user_pref("browser.aboutwelcome.enabled", false);'
  echo "user_pref(\"marionette.port\", $port);"
  for l in "$@"; do echo "$l"; done; } > $P/user.js
MOZ_REMOTE_ALLOW_SYSTEM_ACCESS=1 /Applications/Zen.app/Contents/MacOS/zen --headless --marionette -remote-allow-system-access -no-remote -profile $P > $O/$name.log 2>&1 &
pid=$!
for i in $(seq 1 30); do nc -z 127.0.0.1 $port 2>/dev/null && break; sleep 1; done
sleep 4
python3 -I $T/mn.py $port $PROBE $O/$name.png
kill $pid 2>/dev/null; wait $pid 2>/dev/null; rm -rf $P
