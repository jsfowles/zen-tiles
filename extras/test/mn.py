# Tiny Marionette client: python3 mn.py <port> <script.js> [out.png]
import json, socket, sys, base64
port, script = int(sys.argv[1]), open(sys.argv[2]).read()
s = socket.create_connection(("127.0.0.1", port), timeout=60)
buf = b""
def recv():
    global buf
    while b":" not in buf: buf += s.recv(65536)
    n, rest = buf.split(b":", 1); n = int(n)
    while len(rest) < n: rest += s.recv(1 << 20)
    buf = rest[n:]; return json.loads(rest[:n])
mid = 0
def cmd(name, params):
    global mid; mid += 1
    msg = json.dumps([0, mid, name, params]).encode()
    s.sendall(str(len(msg)).encode() + b":" + msg)
    r = recv()
    if r[2]: raise SystemExit(f"{name}: {r[2]}")
    return r[3]
recv()
cmd("WebDriver:NewSession", {"capabilities": {"alwaysMatch": {"moz:accessibilityChecks": False}}})
cmd("WebDriver:SetTimeouts", {"script": 120000})
cmd("Marionette:SetContext", {"value": "chrome"})
for h in cmd("WebDriver:GetWindowHandles", {}):
    cmd("WebDriver:SwitchToWindow", {"handle": h, "focus": True})
    little = cmd("WebDriver:ExecuteScript", {"script": "return document.documentElement.hasAttribute('zen-little-window')", "args": []})["value"]
    if not little: break
cmd("WebDriver:SetWindowRect", {"x": 0, "y": 0, "width": 1440, "height": 900})
out = cmd("WebDriver:ExecuteAsyncScript", {"script": script, "args": [], "scriptTimeout": 60000})
print(json.dumps(out.get("value"), indent=1))
if len(sys.argv) > 3:
    png = cmd("WebDriver:TakeScreenshot", {"full": False})
    open(sys.argv[3], "wb").write(base64.b64decode(png["value"]))
cmd("WebDriver:DeleteSession", {})
