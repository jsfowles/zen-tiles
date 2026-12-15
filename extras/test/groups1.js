// Session 1 of the groups check: open one tab of each kind, pin one, put one
// in a folder, then quit so session 2 restores them unloaded.
const done = arguments[arguments.length - 1];
(async () => {
  const wait = ms => new Promise(r => setTimeout(r, ms));
  await wait(3000);
  const sys = Services.scriptSecurityManager.getSystemPrincipal();
  const add = url => gBrowser.addTab(url, { triggeringPrincipal: sys, inBackground: true });
  const local = "http://localhost:3000/", plain = "http://plain.test:3000/";
  [plain + "news.html", local + "notes.html", local + "board.html",
    "http://deploy-preview-12--tiles.netlify.app:3000/news.html", "http://tiles-git-main-team.vercel.app:3000/mail.html",
    "http://github.test:3000/o/r/pull/41", "http://linear.app:3000/team/issue/ABC-7/fix",
    local + "cal.html", plain + "mail.html"].forEach(add);
  const pinned = add(local + "issues.html"), foldered = add(local + "sheet.html");
  await wait(3000);
  gBrowser.pinTab(pinned);
  gZenFolders.createFolder([foldered], { label: "Folder", renameFolder: false });
  await wait(1500);
  setTimeout(() => Services.startup.quit(Services.startup.eAttemptQuit), 300);
  done("quitting");
})().catch(e => done(String(e) + e.stack));
