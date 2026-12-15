// Session 2 of the groups check: read the sidebar as drawn, right after the
// restore (open tabs not loaded yet), then after a background localhost tab
// leaves localhost and a second tab opens the same page.
const done = arguments[arguments.length - 1];
(async () => {
  const wait = ms => new Promise(r => setTimeout(r, ms));
  await wait(4000);
  const sys = Services.scriptSecurityManager.getSystemPrincipal();
  const a11y = Cc["@mozilla.org/accessibilityService;1"].getService(Ci.nsIAccessibilityService);
  await wait(1000);
  const words = acc => {
    const out = [];
    const walk = node => {
      if (!node) return;
      if ([Ci.nsIAccessibleRole.ROLE_TEXT_LEAF, Ci.nsIAccessibleRole.ROLE_STATICTEXT].includes(node.role)) out.push(node.name);
      for (let child = node.firstChild; child; child = child.nextSibling) walk(child);
    };
    walk(acc);
    return out;
  };
  const urlOf = tab => {
    let spec = tab.linkedBrowser?.currentURI?.spec;
    if (!spec || spec === "about:blank") {
      try {
        const { entries = [], index = entries.length } = JSON.parse(SessionStore.getTabState(tab));
        spec = entries[index - 1]?.url ?? spec;
      } catch {}
    }
    return spec?.replace(/^https?:\/\//, "");
  };
  const rows = () => [...gBrowser.tabs]
    .filter(tab => !tab.hidden && !tab.hasAttribute("zen-essential") && !tab.hasAttribute("zen-empty-tab") && tab.getBoundingClientRect().height > 0)
    .sort((a, b) => a.getBoundingClientRect().y - b.getBoundingClientRect().y)
    .map(tab => {
      const all = words(a11y.getAccessibleFor(tab)).filter(word => word !== "Back to pinned url");
      const at = all.indexOf(tab.label);
      const head = at < 0 ? all.join("|") : all.slice(0, at).join("");
      const [, label = "", number = ""] = head.match(/^((?:LOCALHOST|PREVIEW|REVIEW|TICKETS) \d+)?(.*)$/);
      const style = getComputedStyle(tab);
      return {
        url: urlOf(tab),
        where: tab.closest("zen-folder") ? "folder" : tab.pinned ? "pinned" : "open",
        pending: tab.hasAttribute("pending"),
        label, number,
        tag: at < 0 ? "" : all.slice(at + 1).join(""),
        top: style.marginTop, bottom: style.marginBottom,
        line: getComputedStyle(tab.querySelector(".tab-stack"), "::after").content !== "none",
      };
    });
  const find = url => gBrowser.tabs.find(tab => urlOf(tab) === url);

  const restored = rows();
  for (const url of ["localhost:3000/issues.html", "localhost:3000/sheet.html"]) {
    gBrowser.selectedTab = find(url);
    await wait(2000);
  }
  const leaver = find("localhost:3000/cal.html"), home = find("plain.test:3000/news.html");
  gBrowser.selectedTab = leaver; await wait(2500);
  gBrowser.selectedTab = home; await wait(1500);
  const flagged = leaver.hasAttribute("zen-developer-mode");
  leaver.linkedBrowser.loadURI(Services.io.newURI("http://plain.test:3000/cal.html"), { triggeringPrincipal: sys });
  find("plain.test:3000/mail.html").linkedBrowser.loadURI(Services.io.newURI("http://plain.test:3000/news.html"), { triggeringPrincipal: sys });
  await wait(2500);
  const final = rows();

  // A picture of the tab list, for the before and after comparison.
  const list = document.querySelector("zen-workspace[active] .zen-workspace-tabs-section") ?? gBrowser.tabContainer;
  const box = list.closest("#navigator-toolbox")?.getBoundingClientRect() ?? list.getBoundingClientRect();
  const bottom = Math.max(...gBrowser.tabs.filter(tab => !tab.hidden).map(tab => tab.getBoundingClientRect().bottom)) + 24;
  const dpr = window.devicePixelRatio;
  const canvas = document.createElementNS("http://www.w3.org/1999/xhtml", "canvas");
  canvas.width = Math.ceil(box.width * dpr); canvas.height = Math.ceil((bottom - box.y) * dpr);
  const ctx = canvas.getContext("2d"); ctx.scale(dpr, dpr);
  ctx.drawWindow(window, box.x, box.y, box.width, bottom - box.y, "rgb(0,0,0)");
  const blob = await new Promise(res => canvas.toBlob(res));
  await IOUtils.write("__OUT__", new Uint8Array(await blob.arrayBuffer()));
  done({ restored, flagged, final });
})().catch(e => done(String(e) + e.stack));
