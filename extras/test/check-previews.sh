#!/bin/zsh
# Check which addresses the script treats as previews, in a hidden test Zen.
# check-previews.sh [chrome folder]   (defaults to extras/chrome)
# Every test host resolves to this Mac, so nothing loads from the internet.
# The probe sets tiles.preview-hosts while Zen runs, so the setting's live
# update is checked too. Vercel codes with no digit are missed on purpose
# (app-rautpzeac-team), so live names like my-portfolio-site stay out.
T=${0:A:h}; O=$T/out; mkdir -p $O
chrome=${1:-${T:h}/chrome}
previews=(deploy-preview-12--site.netlify.app main--site.netlify.app 6b2036938609fa87d6fb15c0--site.netlify.app
  app-git-fix-menu-team.vercel.app app-hff65jjxu-team-projects.vercel.app
  me.ngrok.app me.ngrok-free.app app.pr-blue-fox.example.dev api.main.example.dev)
others=(site.netlify.app fancy-site.vercel.app my-app-r2.vercel.app shop-front.vercel.app
  my-portfolio-site.vercel.app acme-dashboard-web.vercel.app my-git-tool.vercel.app shop-front-team.vercel.app
  app-rautpzeac-team.vercel.app meet.example.dev example.dev ngrok.com github.com)
json="{$(printf '"%s":true,' $previews)$(printf '"%s":false,' $others)"
json="${json%,}}"
JS=$(mktemp -d -t zen-js); cp $chrome/JS/*.uc.js $JS/
sed "s|__HOSTS__|$json|" $T/previews.js > $O/previews-check.js
CHROME=$chrome JS=$JS PROBE=$O/previews-check.js $T/run-zen.sh previews-check 2957 \
  "user_pref(\"network.dns.localDomains\", \"${(j:,:)previews},${(j:,:)others}\");" > $O/previews-check.out
rm -rf $JS
python3 -I - $O/previews-check.out <<'PY'
import json, sys
d = json.load(open(sys.argv[1]))
if isinstance(d, str):
    raise SystemExit(d)
wrong = [r for r in d if r["got"] != r["want"]]
for r in d:
    print(f'{"ok   " if r["got"] == r["want"] else "WRONG"} {r["host"]:45} {"preview" if r["got"] else "not a preview"}')
print(f"\n{len(wrong)} wrong" + ("" if wrong else ": every address sorts as expected"))
sys.exit(1 if wrong else 0)
PY
