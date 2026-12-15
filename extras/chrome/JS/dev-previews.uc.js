// Sorts tabs into the sidebar groups listed in GROUPS below, including tabs
// that haven't loaded since a restart. It writes each group's label, row
// numbers and draw order for userChrome.css to draw.
// Preview deploys also get Zen's developer toolbar, unless that was turned
// off by hand. It also tags each row (#1575, :3000, ABC-123, 2×).
(() => {
  const { setDeveloperModeAllowed, isDeveloperModeAllowed } = ChromeUtils.importESModule(
    "resource:///modules/zen/browsertoolbar/ZenBrowserToolbar.sys.mjs"
  );
  // Netlify deploy previews and branch deploys (branch--site), Vercel
  // deployments (project-a1b2c3d4e-team, project-git-branch-team) and ngrok
  // tunnels. A site's live address isn't a preview. Vercel's 9-character
  // code must hold a digit, so a word like "portfolio" doesn't count; the
  // rare all-letter code is missed. The string setting tiles.preview-hosts
  // adds more, comma-separated, where * stands for one part of the name:
  // "*.*.example.dev".
  const PREVIEW = [
    /^[a-z0-9-]+--[a-z0-9-]+\.netlify\.app$/,
    /-git-[a-z0-9-]+-[a-z0-9-]+\.vercel\.app$/,
    /-(?=[a-z]*\d)[a-z0-9]{9}-[a-z0-9-]+\.vercel\.app$/,
    /\.ngrok(-free)?\.(app|dev|io)$/,
  ];
  const HOSTS = "tiles.preview-hosts";
  const globToRegExp = glob => new RegExp(`^${glob.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replaceAll("*", "[a-z0-9-]+")}$`, "i");
  const readHosts = () => Services.prefs.getStringPref(HOSTS, "").split(/[\s,]+/).filter(Boolean).map(globToRegExp);
  let hosts = readHosts();

  const isPreview = uri => !!uri?.schemeIs("https") && [...PREVIEW, ...hosts].some(re => re.test(uri.asciiHost));

  const allow = uri => {
    const principal = Services.scriptSecurityManager.createContentPrincipal(uri, {});
    const known = Services.perms.testPermissionFromPrincipal(principal, "zen-developer-mode");
    if (known === Services.perms.UNKNOWN_ACTION) setDeveloperModeAllowed(uri, true);
  };

  // A tab restored after a restart shows about:blank until it loads, so read
  // the address it will load from the saved session instead.
  const addressOf = tab => {
    const uri = tab.linkedBrowser?.currentURI;
    if (uri && uri.spec !== "about:blank") return uri;
    try {
      const { entries = [], index = entries.length } = JSON.parse(SessionStore.getTabState(tab));
      const url = entries[index - 1]?.url;
      return url ? Services.io.newURI(url) : uri;
    } catch {
      return uri;
    }
  };

  // GitHub pull requests (REVIEW) and Linear issues (TICKETS), by address.
  const PULL = /^\/[^/]+\/[^/]+\/pull\/(\d+)/;
  const ISSUE = /^\/[^/]+\/issue\/([A-Z][A-Z0-9]*-\d+)/;
  const pullOf = uri => uri?.schemeIs("https") && uri.asciiHost === "github.com" ? uri.filePath.match(PULL)?.[1] : null;
  const issueOf = uri => uri?.schemeIs("https") && uri.asciiHost === "linear.app" ? uri.filePath.match(ISSUE)?.[1] : null;

  // The groups, in the order they're drawn under the space name. A tab joins
  // the first one whose test passes. LOCALHOST holds the sites Zen treats as
  // developer sites: localhost, or the site panel's developer toolbar turned
  // on. It leaves out previews, which get that toolbar from this script.
  // Each group's tag ends its rows: the PR number of a Netlify deploy
  // preview or a GitHub pull request (#1575), the port of a local server
  // (:3000), or a Linear issue's ID (ABC-123).
  const GROUPS = [
    {
      name: "localhost", label: "LOCALHOST", prefix: "LH",
      test: uri => !isPreview(uri) && isDeveloperModeAllowed(uri),
      tag: uri => uri.port > 0 ? `:${uri.port}` : "",
    },
    {
      name: "preview", label: "PREVIEW", prefix: "PV",
      test: isPreview,
      tag: uri => {
        const pr = uri.asciiHost.match(/^deploy-preview-(\d+)--/)?.[1];
        return pr ? `#${pr}` : "";
      },
    },
    { name: "review", label: "REVIEW", prefix: "RV", test: uri => !!pullOf(uri), tag: uri => `#${pullOf(uri)}` },
    { name: "tickets", label: "TICKETS", prefix: "TK", test: uri => !!issueOf(uri), tag: issueOf },
  ];

  const update = (tab, uri = tab && addressOf(tab)) => {
    if (!tab) return;
    const group = GROUPS.find(({ test }) => test(uri));
    if (group) tab.setAttribute("tiles-group", group.name);
    else tab.removeAttribute("tiles-group");
    if (group?.name === "preview") allow(uri);
    tab.tilesRef = group?.tag(uri) ?? "";
    tab.tilesKey = uri?.specIgnoringRef;
    queueRecount();
  };

  const updateAll = () => {
    for (const tab of gBrowser.tabs) update(tab);
  };

  // A new tab that opens a page already open in the space closes, and the
  // existing tab comes forward and reloads instead. Only a tab's first page
  // counts, so following links inside a tab never closes it. Tabs restored at
  // startup aren't new, so saved copies stay until you close them.
  const fresh = new WeakSet();
  let started = false;
  SessionStore.promiseAllWindowsRestored.then(() => { started = true; });

  const dedupe = (tab, uri) => {
    if (!fresh.has(tab) || uri.spec === "about:blank") return;
    fresh.delete(tab);
    if (!/^https?$/.test(uri.scheme)) return;
    const space = tab.getAttribute("zen-workspace-id");
    const twin = gBrowser.tabs.find(other => other !== tab && !other.hidden && !other.closing
      && other.getAttribute("zen-workspace-id") === space && other.tilesKey === uri.specIgnoringRef);
    if (!twin) return;
    gBrowser.selectedTab = twin;
    twin.linkedBrowser.reload();
    gBrowser.removeTab(tab);
  };

  gBrowser.addTabsProgressListener({
    onLocationChange: (browser, progress, request, location) => {
      if (!progress.isTopLevel) return;
      const tab = gBrowser.getTabForBrowser(browser);
      dedupe(tab, location);
      if (!tab?.closing) update(tab, location);
    },
  });

  // Tabs restored after a restart get their saved address once the window
  // finishes restoring, which can be after this script runs.
  gBrowser.tabContainer.addEventListener("TabOpen", event => {
    if (started) fresh.add(event.target);
    update(event.target);
  });
  window.addEventListener("SSWindowRestored", updateAll);

  // The site panel's switch can move a site in or out of LOCALHOST, and the
  // preview-hosts setting in or out of PREVIEW.
  const observer = { observe: (subject, topic, data) => {
    if (subject?.QueryInterface?.(Ci.nsIPermission)?.type === "zen-developer-mode") updateAll();
  } };
  const hostsObserver = { observe: () => { hosts = readHosts(); updateAll(); } };
  Services.obs.addObserver(observer, "perm-changed");
  Services.prefs.addObserver(HOSTS, hostsObserver);
  window.addEventListener("unload", () => {
    Services.obs.removeObserver(observer, "perm-changed");
    Services.prefs.removeObserver(HOSTS, hostsObserver);
  }, { once: true });

  // Each group's first row gets the group's label and size (LOCALHOST 3),
  // every row its number (LH2) and its group's place in the draw order, and
  // each group's last row [tiles-group-last] for the space under it. The last
  // row of the last group also gets [tiles-group-end] for the rule under the
  // groups. Only tabs sitting directly in the open tabs list join a group.
  const recount = () => {
    const rows = new Map();
    for (const section of document.querySelectorAll(".zen-workspace-normal-tabs-section")) {
      const tabs = [...section.children].filter(el => el.localName === "tab" && !el.hidden && !el.hasAttribute("zen-glance-tab"));
      const groups = GROUPS.map(({ name }) => tabs.filter(tab => tab.getAttribute("tiles-group") === name));
      const end = groups.findLast(members => members.length)?.at(-1);
      groups.forEach((members, place) => members.forEach((tab, i) => rows.set(tab, {
        label: i ? null : `${GROUPS[place].label} ${members.length}`,
        number: `${GROUPS[place].prefix}${i + 1}`,
        order: place - GROUPS.length,
        last: i === members.length - 1,
        end: tab === end,
      })));
    }

    for (const tab of document.querySelectorAll(".tabbrowser-tab")) {
      const row = rows.get(tab);
      const stack = tab.querySelector(".tab-stack"), content = tab.querySelector(".tab-content");
      if (row?.label) stack?.setAttribute("tiles-label", row.label);
      else stack?.removeAttribute("tiles-label");
      if (row) content?.setAttribute("tiles-number", row.number);
      else content?.removeAttribute("tiles-number");
      if (row) tab.style.setProperty("--tiles-order", row.order);
      else tab.style.removeProperty("--tiles-order");
      tab.toggleAttribute("tiles-group-last", !!row?.last);
      tab.toggleAttribute("tiles-group-end", !!row?.end);
    }

    // Every tab's tag: its group's ref, then 2× (or 3×…) when the same page
    // is open more than once in the space.
    for (const space of document.querySelectorAll("zen-workspace")) {
      const tabs = [...space.querySelectorAll(".tabbrowser-tab")].filter(tab => !tab.hidden);
      const copies = Map.groupBy(tabs.filter(tab => tab.tilesKey), tab => tab.tilesKey);
      for (const tab of tabs) {
        const count = copies.get(tab.tilesKey)?.length ?? 1;
        const tag = [tab.tilesRef, count > 1 ? `${count}×` : ""].filter(Boolean).join(" ");
        const content = tab.querySelector(".tab-content");
        if (tag) content?.setAttribute("tiles-tag", tag);
        else content?.removeAttribute("tiles-tag");
      }
    }
  };

  let queued = false;
  const queueRecount = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; recount(); });
  };

  new MutationObserver(queueRecount).observe(gBrowser.tabContainer, {
    subtree: true,
    childList: true,
    attributeFilter: ["hidden", "tiles-group"],
  });

  // Local and preview tabs swap the top toolbar for Zen's developer bar
  // (chrome.css), which has no extension buttons. So the pinned extension
  // buttons move into the developer bar while it shows, and back to the top
  // toolbar for other tabs, the phone view (which hides the developer bar and
  // brings the top toolbar back) and before Customize Toolbar opens.
  const home = document.getElementById("nav-bar-customization-target");
  const shelf = document.createXULElement("hbox");
  shelf.className = "tiles-extensions";
  shelf.setAttribute("align", "center");
  shelf.append(document.createXULElement("toolbarseparator"));
  let customizing = false;

  const placeExtensions = () => {
    const stack = gBrowser.selectedBrowser?.parentElement;
    const bar = customizing || stack?.closest(".responsive-mode") ? null : stack?.querySelector(":scope > .zen-browser-toolbar[developer]");
    if (bar) {
      if (shelf.parentNode !== bar) bar.insertBefore(shelf, bar.querySelector(".zen-browser-toolbar-split"));
      shelf.append(...home.querySelectorAll(":scope > .unified-extensions-item"));
    } else if (shelf.parentNode) {
      home.append(...shelf.querySelectorAll(":scope > .unified-extensions-item"));
      shelf.remove();
    }
  };

  let placing = false;
  const queuePlace = () => {
    if (placing) return;
    placing = true;
    requestAnimationFrame(() => { placing = false; placeExtensions(); });
  };

  gBrowser.tabContainer.addEventListener("TabSelect", queuePlace);
  new MutationObserver(queuePlace).observe(gBrowser.tabpanels, {
    subtree: true,
    childList: true,
    attributeFilter: ["developer", "class"],
  });
  new MutationObserver(queuePlace).observe(home, { childList: true });
  gNavToolbox.addEventListener("beforecustomization", () => { customizing = true; placeExtensions(); });
  gNavToolbox.addEventListener("aftercustomization", () => { customizing = false; queuePlace(); });

  // This script draws the groups, so chrome.css turns off its own simpler
  // localhost group.
  document.documentElement.setAttribute("tiles-groups", "");
  updateAll();
  queuePlace();
})();
