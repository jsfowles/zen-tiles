const done = arguments[arguments.length - 1];
(async () => {
  const wait = ms => new Promise(r => setTimeout(r, ms));
  await wait(3500);
  const sys = Services.scriptSecurityManager.getSystemPrincipal();
  const dpr = window.devicePixelRatio;
  const XHTML = "http://www.w3.org/1999/xhtml";

  const canvasOf = (x, y, w, h) => {
    const c = document.createElementNS(XHTML, "canvas");
    c.width = Math.ceil(w * dpr); c.height = Math.ceil(h * dpr);
    const ctx = c.getContext("2d"); ctx.scale(dpr, dpr);
    ctx.drawWindow(window, x, y, w, h, "rgb(255,0,255)");
    return c;
  };
  const pixel = (c, x, y) => {
    const d = c.getContext("2d").getImageData(Math.round(x * dpr), Math.round(y * dpr), 1, 1).data;
    return d[0] === d[1] && d[1] === d[2] ? d[0] : `${d[0]},${d[1]},${d[2]}`;
  };
  const iconOf = b => b.querySelector(":scope > .toolbarbutton-badge-stack > .toolbarbutton-icon, :scope > .toolbarbutton-icon") ?? b;
  const nameOf = b => b.closest(".unified-extensions-item")?.id.replace(/-browser-action$/, "").slice(0, 24)
    ?? (b.id || [...b.classList].find(c => c.startsWith("zen-browser-toolbar-")) || b.className.split(" ")[0]);

  const look = (btn, detail) => {
    const icon = iconOf(btn), r = icon.getBoundingClientRect();
    const c = canvasOf(r.x, r.y, r.width, r.height);
    const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data;
    let ink = 0;
    for (let i = 0; i < d.length; i += 4) ink = Math.max(ink, Math.round((d[i] + d[i + 1] + d[i + 2]) / 3));
    const t = [btn, btn.querySelector(":scope > .toolbarbutton-badge-stack"), icon].find(e => e && getComputedStyle(e).backgroundColor !== "rgba(0, 0, 0, 0)") ?? icon;
    const tr = t.getBoundingClientRect(), tc = canvasOf(tr.x, tr.y, tr.width, tr.height);
    const out = `ink ${ink} bg ${pixel(tc, 1.5, tr.height / 2)} corner ${pixel(tc, 0.6, 0.6)}`;
    if (!detail) return out;
    const bs = getComputedStyle(btn), is = getComputedStyle(icon);
    return { seen: out, box: `${Math.round(r.width)}x${Math.round(r.height)} pad ${is.paddingTop}`,
      button: `opacity ${bs.opacity} | color ${bs.color} | bg ${bs.backgroundColor} | radius ${bs.borderTopLeftRadius}`,
      icon: `fill ${is.fill} | fill-opacity ${is.fillOpacity} | opacity ${is.opacity} | bg ${is.backgroundColor} | radius ${is.borderTopLeftRadius}` };
  };

  const trace = (el, props) => {
    const out = [];
    for (const r of InspectorUtils.getMatchingCSSRules(el)) {
      for (const p of props) {
        const v = r.style?.getPropertyValue(p);
        if (!v) continue;
        let line = "?";
        try { line = InspectorUtils.getRelativeRuleLine(r); } catch {}
        out.push(`${(r.parentStyleSheet?.href ?? "inline").split("/").pop()}:${line} ${p}: ${v.trim().replace(/\s+/g, " ").slice(0, 70)}${r.style.getPropertyPriority(p) ? " !important" : ""}`);
      }
    }
    return out;
  };
  const BTN_PROPS = ["opacity", "color", "background-color", "border-radius"];
  const ICON_PROPS = ["fill", "fill-opacity", "opacity", "background-color", "border-radius", "color"];

  const states = async (btn, detail) => {
    const out = { rest: look(btn, detail) };
    if (btn.hasAttribute("disabled")) return { ...out, disabled: true };
    InspectorUtils.addPseudoClassLock(btn, ":hover");
    await wait(350);
    out.hover = look(btn, detail);
    if (detail) out.hoverRules = { button: trace(btn, BTN_PROPS), icon: trace(iconOf(btn), ICON_PROPS) };
    InspectorUtils.addPseudoClassLock(btn, ":active");
    await wait(350);
    out.press = look(btn);
    InspectorUtils.clearPseudoClassLocks(btn);
    await wait(200);
    btn.setAttribute("open", "true");
    await wait(350);
    out.open = look(btn);
    btn.removeAttribute("open");
    await wait(200);
    return out;
  };

  const strips = [];
  const grab = (label, x, y, w, h) => strips.push({ label, c: canvasOf(x, y, w, h) });
  const visible = b => b.getBoundingClientRect().width > 0;
  const go = async (tab, url) => { tab.linkedBrowser.loadURI(Services.io.newURI(url), { triggeringPrincipal: sys }); await wait(1800); };
  const out = {};

  const site = gBrowser.addTab("http://plain.test:3000/board.html", { triggeringPrincipal: sys });
  gBrowser.selectedTab = site;
  await wait(1800);
  await go(site, "http://plain.test:3000/notes.html");
  const nav = document.getElementById("nav-bar"), back = document.getElementById("back-button");
  const target = document.getElementById("nav-bar-customization-target");
  const topButtons = [...nav.querySelectorAll("toolbarbutton")].filter(b => visible(b) && !b.closest("#urlbar-container")
    && (!b.closest(".unified-extensions-item") || b.classList.contains("unified-extensions-item-action-button")));
  const nr = nav.getBoundingClientRect(), br = back.getBoundingClientRect();
  out.topBar = { height: Math.round(nr.height), barBg: getComputedStyle(nav).backgroundColor, barColor: getComputedStyle(nav).color,
    vars: Object.fromEntries(["--toolbarbutton-icon-fill", "--toolbarbutton-icon-fill-opacity", "--toolbarbutton-hover-background", "--toolbarbutton-active-background", "--toolbarbutton-border-radius", "--toolbar-color", "--toolbarbutton-icon-fill-attention"].map(n => [n, getComputedStyle(iconOf(back)).getPropertyValue(n).trim()])),
    restRules: { button: trace(back, BTN_PROPS), icon: trace(iconOf(back), ICON_PROPS) }, buttons: {} };
  grab("TOP BAR · normal tab · rest", br.x - 6, nr.y, 330, nr.height);
  InspectorUtils.addPseudoClassLock(back, ":hover");
  await wait(350);
  grab("TOP BAR · back hovered", br.x - 6, nr.y, 330, nr.height);
  InspectorUtils.clearPseudoClassLocks(back);
  await wait(200);
  grab("TOP BAR · right end", nr.right - 330, nr.y, 330, nr.height);
  for (const b of topButtons) out.topBar.buttons[nameOf(b)] = await states(b, b === back);

  const local = gBrowser.addTab("http://localhost:3000/board.html", { triggeringPrincipal: sys });
  gBrowser.selectedTab = local;
  await wait(1800);
  await go(local, "http://localhost:3000/notes.html");
  document.querySelector("#feature-callout :is(button.secondary, .dismiss-button)")?.click();
  await wait(1200);
  const bar = gBrowser.selectedBrowser.closest(".browserStack").querySelector(":scope > .zen-browser-toolbar[developer]");
  const dr = bar.getBoundingClientRect();
  const dback = bar.querySelector(".zen-browser-toolbar-back");
  const devButtons = [...bar.querySelectorAll("toolbarbutton")].filter(visible)
    .filter(b => !b.closest(".unified-extensions-item") || b.classList.contains("unified-extensions-item-action-button"));
  out.devBar = { height: Math.round(dr.height), barBg: getComputedStyle(bar).backgroundColor, barColor: getComputedStyle(bar).color,
    vars: Object.fromEntries(["--zen-opacity-80", "--zen-opacity-40", "--zen-border-radius-6", "--toolbarbutton-icon-fill", "--toolbarbutton-hover-background"].map(n => [n, getComputedStyle(iconOf(dback)).getPropertyValue(n).trim()])),
    restRules: { button: trace(dback, BTN_PROPS), icon: trace(iconOf(dback), ICON_PROPS) }, buttons: {} };
  const firstShelf = bar.querySelector(".tiles-extensions toolbarbutton.unified-extensions-item-action-button");
  grab("DEVELOPER BAR · localhost tab · rest", dr.x, dr.y, 330, dr.height);
  InspectorUtils.addPseudoClassLock(dback, ":hover");
  await wait(350);
  grab("DEVELOPER BAR · back hovered", dr.x, dr.y, 330, dr.height);
  InspectorUtils.clearPseudoClassLocks(dback);
  await wait(200);
  grab("DEVELOPER BAR · right end", dr.right - 330, dr.y, 330, dr.height);
  for (const b of devButtons) out.devBar.buttons[nameOf(b)] = await states(b, b === dback || b === firstShelf);

  const W = Math.max(...strips.map(s => s.c.width)) + 24 * dpr;
  const rowH = s => s.c.height + 24 * dpr;
  const sheet = document.createElementNS(XHTML, "canvas");
  sheet.width = W;
  sheet.height = strips.reduce((n, s) => n + rowH(s), 0) + 8 * dpr;
  const ctx = sheet.getContext("2d");
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, sheet.width, sheet.height);
  let y = 4 * dpr;
  for (const s of strips) {
    ctx.fillStyle = "#8a8a8a";
    ctx.font = `${11 * dpr}px Menlo, monospace`;
    ctx.fillText(s.label, 12 * dpr, y + 13 * dpr);
    ctx.drawImage(s.c, 12 * dpr, y + 19 * dpr);
    y += rowH(s);
  }
  const blob = await new Promise(res => sheet.toBlob(res));
  await IOUtils.write("__OUT__", new Uint8Array(await blob.arrayBuffer()));
  done(out);
})().catch(e => done(String(e) + e.stack));
