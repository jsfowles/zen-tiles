#!/bin/zsh
# Check the sidebar groups in a hidden test Zen, across a restart.
# check-groups.sh [name] [chrome folder]   (defaults to "live" and extras/chrome)
# The test pages are served on $WEB_PORT, 3000 by default.
T=${0:A:h}; O=$T/out; mkdir -p $O
name=${1:-live}; chrome=${2:-${T:h}/chrome}
web=${WEB_PORT:-3000}
nc -z 127.0.0.1 $web 2>/dev/null && { echo "Port $web is busy. Free it or set WEB_PORT." >&2; exit 1; }
P=$(mktemp -d -t zen-groups); port=2958
mkdir -p $P/chrome
cp -RL "$chrome"/. $P/chrome/
sed -e 's|schemeIs("https")|spec.startsWith("http")|g' -e 's|=== "github.com"|=== "github.test"|' "$chrome/JS/dev-previews.uc.js" > $P/chrome/JS/dev-previews.uc.js
{ echo 'user_pref("toolkit.legacyUserProfileCustomizations.stylesheets", true);'
  echo 'user_pref("zen.welcome-screen.seen", true);'
  echo 'user_pref("browser.aboutwelcome.enabled", false);'
  echo 'user_pref("browser.startup.page", 3);'
  echo 'user_pref("browser.sessionstore.restore_on_demand", true);'
  echo 'user_pref("layout.css.devPixelsPerPx", "2");'
  echo 'user_pref("network.dns.localDomains", "plain.test,deploy-preview-12--tiles.netlify.app,tiles-git-main-team.vercel.app,github.test,linear.app");'
  echo "user_pref(\"marionette.port\", $port);"
  [ -n "$EXTRA" ] && echo "$EXTRA"; } > $P/user.js
(cd $T/pages && exec python3 -I -m http.server $web --bind 127.0.0.1 >/dev/null 2>&1) &
server=$!
for n in 1 2; do
  MOZ_REMOTE_ALLOW_SYSTEM_ACCESS=1 /Applications/Zen.app/Contents/MacOS/zen --headless --marionette -remote-allow-system-access -no-remote -profile $P > $O/groups-$name-$n.log 2>&1 &
  pid=$!
  for i in $(seq 1 30); do nc -z 127.0.0.1 $port 2>/dev/null && break; sleep 1; done
  sleep 4
  if [ $n = 1 ]; then
    sed "s|:3000|:$web|g" $T/groups1.js > $O/groups1-$name.js
    python3 -I $T/mn.py $port $O/groups1-$name.js >/dev/null 2>&1
    for i in $(seq 1 20); do kill -0 $pid 2>/dev/null || break; sleep 1; done
  else
    sed -e "s|__OUT__|$O/groups-$name.png|" -e "s|:3000|:$web|g" $T/groups2.js > $O/groups2-$name.js
    python3 -I $T/mn.py $port $O/groups2-$name.js > $O/groups-$name.out
  fi
  kill $pid 2>/dev/null; wait $pid 2>/dev/null
done
kill $server 2>/dev/null; rm -rf $P
python3 -I $T/check-groups.py $O/groups-$name.out $web
