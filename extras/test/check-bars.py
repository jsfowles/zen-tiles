# Check that every bar button has the one Tiles look: python3 -I check-bars.py states.out
import json, re, sys

INK, DISABLED, HOVER, PRESS = 138, 95, (12, 12, 13), (19, 19, 20)
d = json.load(open(sys.argv[1]))
if isinstance(d, str):
    raise SystemExit(d)

def parse(v):
    s = v["seen"] if isinstance(v, dict) else v
    m = re.match(r"ink (\d+) bg ([\d,]+) corner ([\d,]+)", s)
    rgb = lambda x: tuple(int(n) for n in x.split(",")) if "," in x else (int(x),) * 3
    return int(m[1]), rgb(m[2]), rgb(m[3])

near = lambda a, b, tol=2: all(abs(x - y) <= tol for x, y in zip(a, b))
fails, rows = [], []
for bar in ("topBar", "devBar"):
    for name, s in d[bar]["buttons"].items():
        ext = name.startswith("_") or name.startswith("password-manager")
        ink, bg, corner = parse(s["rest"])
        want = DISABLED if s.get("disabled") else INK
        got = [f"rest {ink}"]
        if not ext and abs(ink - want) > 2:
            fails.append(f"{bar} {name}: icon {ink}, want {want}")
        for state, tile in (("hover", HOVER), ("press", PRESS), ("open", PRESS)):
            if state not in s:
                continue
            _, bg, corner = parse(s[state])
            got.append(f"{state} {bg[0]}")
            if not near(bg, tile):
                fails.append(f"{bar} {name}: {state} tile {bg}, want {tile}")
            if not near(corner, bg):
                fails.append(f"{bar} {name}: {state} corner {corner} vs tile {bg} (rounded?)")
        rows.append(f"{bar:6} {name:34} {' | '.join(got)}{' | disabled' if s.get('disabled') else ''}")

print("\n".join(rows))
print(f"\n{len(fails)} differences" + ("" if fails else ": every bar button has the Tiles look"))
for f in fails:
    print("  -", f)
sys.exit(1 if fails else 0)
