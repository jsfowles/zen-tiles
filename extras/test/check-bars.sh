#!/bin/zsh
# Check that every bar button has the one Tiles look, in a hidden test Zen.
# check-bars.sh [chrome folder]   (defaults to extras/chrome)
# The test pages are served on $WEB_PORT, 3000 by default.
T=${0:A:h}; O=$T/out; mkdir -p $O
source ${T:h}/profile.zsh; P=$(zen_profile) || exit 1
chrome=${1:-${T:h}/chrome}
web=${WEB_PORT:-3000}
nc -z 127.0.0.1 $web 2>/dev/null && { echo "Port $web is busy. Free it or set WEB_PORT." >&2; exit 1; }
JS=$(mktemp -d -t zen-js)
sed -e 's|schemeIs("https")|schemeIs("http")|g' -e 's|=== "github.com"|=== "github.test"|' "$chrome/JS/dev-previews.uc.js" > $JS/dev-previews.uc.js
sed -e "s|__OUT__|$O/states-check.png|" -e "s|:3000|:$web|g" $T/states.js > $O/states-check.js
(cd $T/pages && exec python3 -I -m http.server $web --bind 127.0.0.1 >/dev/null 2>&1) &
server=$!
sleep 1
UI=$(grep 'browser.uiCustomization.state' "$P/prefs.js"); ST=$(grep 'zen.view.use-single-toolbar' "$P/prefs.js")
JS=$JS EXT="$P/extensions" CHROME="$chrome" PROBE=$O/states-check.js $T/run-zen.sh bars-check 2956 \
  'user_pref("layout.css.devPixelsPerPx", "2");' 'user_pref("network.dns.localDomains", "plain.test");' \
  'user_pref("extensions.autoDisableScopes", 0);' 'user_pref("extensions.startupScanScopes", 15);' "$UI" "$ST" > $O/states-check.out
kill $server 2>/dev/null; rm -rf $JS
python3 -I $T/check-bars.py $O/states-check.out
