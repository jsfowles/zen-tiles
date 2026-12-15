// The first line of this file is skipped. Local loader: runs chrome/JS/*.uc.js from the profile in each browser window.
try {
  const load = win => {
    if (win.location.href !== "chrome://browser/content/browser.xhtml") return;
    const dir = Services.dirsvc.get("UChrm", Components.interfaces.nsIFile);
    dir.append("JS");
    if (!dir.exists() || !dir.isDirectory()) return;
    // Firefox only runs scripts from trusted addresses, so map the folder to one.
    Services.io
      .getProtocolHandler("resource")
      .QueryInterface(Components.interfaces.nsIResProtocolHandler)
      .setSubstitution("tiles-uc", Services.io.newFileURI(dir));
    for (const file of dir.directoryEntries) {
      if (!file.leafName.endsWith(".uc.js")) continue;
      try {
        Services.scriptloader.loadSubScript(`resource://tiles-uc/${file.leafName}?${file.lastModifiedTime}`, win);
      } catch (err) {
        Components.utils.reportError(err);
      }
    }
  };
  Services.obs.addObserver(subject => load(subject), "browser-delayed-startup-finished");
} catch (err) {
  Components.utils.reportError(err);
}
