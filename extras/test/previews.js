// The previews check: opens an https tab for each test host, sets the
// tiles.preview-hosts setting, and reads whether the script puts each tab in
// the PREVIEW group. __HOSTS__ maps each host to the answer it should get.
const done = arguments[arguments.length - 1];
(async () => {
  const want = __HOSTS__;
  const wait = ms => new Promise(r => setTimeout(r, ms));
  await wait(3000);
  const sys = Services.scriptSecurityManager.getSystemPrincipal();
  const tabs = Object.keys(want).map(host =>
    [host, gBrowser.addTab(`https://${host}/`, { triggeringPrincipal: sys, inBackground: true })]);
  await wait(4000);
  Services.prefs.setStringPref("tiles.preview-hosts", "*.*.example.dev");
  await wait(1000);
  done(tabs.map(([host, tab]) => ({ host, want: want[host], got: tab.getAttribute("tiles-group") === "preview" })));
})().catch(e => done(String(e) + e.stack));
