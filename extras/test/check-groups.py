# Check the sidebar groups as drawn: python3 -I check-groups.py groups-<name>.out [web port]
import json, re, sys

GROUPS = [("LOCALHOST", "LH"), ("PREVIEW", "PV"), ("REVIEW", "RV"), ("TICKETS", "TK")]
PORT = sys.argv[2] if len(sys.argv) > 2 else "3000"
raw = open(sys.argv[1]).read()
try:
    d = json.loads(raw)
except ValueError:
    raise SystemExit("no result:\n" + raw[-800:])
if isinstance(d, str):
    raise SystemExit(d)


def group_of(row):
    if row["where"] != "open":
        return None
    url = row["url"] or ""
    if url.startswith("localhost:"):
        return 0
    if "netlify.app" in url or "vercel.app" in url:
        return 1
    if "/pull/" in url:
        return 2
    if "/issue/" in url:
        return 3
    return None


def tag_of(row):
    url = row["url"] or ""
    if url.startswith("localhost:"):
        return f":{PORT}"
    if (m := re.match(r"deploy-preview-(\d+)--", url)):
        return f"#{m[1]}"
    if (m := re.search(r"/pull/(\d+)", url)):
        return f"#{m[1]}"
    if (m := re.search(r"/issue/([A-Z]+-\d+)", url)):
        return m[1]
    return ""


def check(rows, fails, when, tags=True):
    groups = [[r for r in rows if group_of(r) == i] for i in range(len(GROUPS))]
    opened = [r for r in rows if r["where"] == "open"]
    order = [4 if group_of(r) is None else group_of(r) for r in opened]
    if order != sorted(order):
        fails.append(f"{when}: groups not drawn in order: {order}")
    last_group = max((i for i, g in enumerate(groups) if g), default=None)
    for i, members in enumerate(groups):
        name, prefix = GROUPS[i]
        for n, r in enumerate(members):
            want_label = f"{name} {len(members)}" if n == 0 else ""
            if r["label"] != want_label:
                fails.append(f"{when}: {r['url']} label {r['label']!r}, want {want_label!r}")
            if r["number"] != f"{prefix}{n + 1}":
                fails.append(f"{when}: {r['url']} number {r['number']!r}, want {prefix}{n + 1}")
            if (r["top"] == "22px") != (n == 0):
                fails.append(f"{when}: {r['url']} space above {r['top']}")
            if (r["bottom"] == "17px") != (n == len(members) - 1):
                fails.append(f"{when}: {r['url']} space below {r['bottom']}")
            if r["line"] != (i == last_group and n == len(members) - 1):
                fails.append(f"{when}: {r['url']} line under groups {r['line']}")
    plain = [r for r in rows if group_of(r) is None]
    for n, r in enumerate(plain):
        if r["label"] or r["number"] != f"{n + 1:02d}":
            fails.append(f"{when}: {r['where']} {r['url']} shows {r['label']!r} {r['number']!r}, want plain {n + 1:02d}")
        if r["line"] or r["top"] == "22px" or r["bottom"] == "17px":
            fails.append(f"{when}: {r['where']} {r['url']} has group spacing or the line")
    if tags:
        copies = {}
        for r in rows:
            copies[r["url"]] = copies.get(r["url"], 0) + 1
        for r in rows:
            want = " ".join(x for x in [tag_of(r), f"{copies[r['url']]}×" if copies[r["url"]] > 1 else ""] if x)
            if r["tag"] != want:
                fails.append(f"{when}: {r['url']} tag {r['tag']!r}, want {want!r}")


fails = []
check(d["restored"], fails, "after restart", tags=False)
check(d["final"], fails, "final")
# Not part of the groups: restored pinned tabs keep a blank address in the
# script until they load, so they count as copies of each other.
known = [f for f in fails if re.search(rf"/(issues|sheet)\.html tag '\d+×', want ':{PORT}'", f)]
fails = [f for f in fails if f not in known]
if not any(r["pending"] and group_of(r) is not None for r in d["restored"]):
    fails.append("after restart: no unloaded tab was in a group, so that case wasn't tested")
if not d["flagged"]:
    fails.append("Zen never flagged the background tab, so the leaving-localhost case wasn't tested")

for when in ("restored", "final"):
    print(f"## {when}")
    for r in d[when]:
        print(f"  {r['where']:6} {'·' if r['pending'] else ' '} {(r['url'] or '')[:46]:46} {r['label']:12} {r['number']:5} {r['tag']}")
print(f"\n{len(fails)} problems" + ("" if fails else ": groups, labels, numbers, spacing and tags all match"))
for f in fails:
    print("  -", f)
for f in known:
    print("  known, not groups:", f)
sys.exit(1 if fails else 0)
