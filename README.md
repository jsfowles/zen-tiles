# Tiles for Zen

A dark theme for [Zen Browser](https://zen-browser.app). True black, square tiles with no gaps or borders, numbered tabs, and one accent color you can pick.

It started as my portfolio's look, carried over to the browser I stare at all day.

![Tiles in Zen's default layout: numbered tabs, flat essentials, a folder and the localhost group](screenshots/tiles.png)

With two toolbars, on a localhost tab, the developer bar is the only bar:

![Tiles with two toolbars on a localhost tab](screenshots/tiles-localhost.png)

## What it does

- **Flat tiles.** Tabs, essentials and the top bar are near-black tiles on true black. No rounded corners, no shadows, no drawn lines.
- **One accent.** The open tab and the open essential get a 2px accent edge. The workspace name uses it too. Everything else stays gray. Coral by default; see [Accent color](#accent-color).
- **Numbered tabs.** Each tab gets a mono number. It turns coral when open, pink while playing audio, and purple when pinned.
- **Tab-stack folders.** Zen's filled folder icon becomes a small gray outline of two stacked tiles.
- **One bar on localhost.** Zen 1.26b added a developer bar for local pages. Tiles flattens it to match. With two toolbars, it also hides the top bar on those tabs so you don't get two address bars.
- **Localhost on top.** Local tabs sort right under the space name, under an accent LOCALHOST label, and count on their own: LH1, LH2. Only the drawn order changes, so dragging near the group can jump a little. Pinned tabs and tabs in folders stay put.
- **One label style.** The space name, LOCALHOST and Clear share one 10px mono caps style, and tab numbers use even-width digits.
- **A quieter space header.** The chevron that folds pinned tabs is two thin bars that turn up or down. On a space without an icon it stays in view instead of sliding in on hover.
- **No New Tab row.** The New Tab button is gone from the tab list. Cmd+T opens a new tab.
- **Matching top bar.** With two toolbars, on every other site, the top bar looks like the developer bar: back, forward, reload, then a mono address. The buttons stay in the same place when you switch to a localhost tab. Buttons in both bars share one look: muted icons, a dim disabled arrow, and square tiles on hover and press.
- **A square address box.** When the address field opens, it keeps the bar's height and mono text, on solid black with square corners, instead of Zen's tall, rounded, see-through box.
- **Unloaded tabs sit back.** Tabs Zen hasn't loaded yet get a dim title and a gray icon until you open them.

## Install

### With Sine

[Sine](https://github.com/CosmoCreeper/Sine) is a mod manager for Zen. In its settings, install from a GitHub repo and enter `jsfowles/zen-tiles`. Sine keeps it updated, and the accent picker shows up in its settings.

### By hand

1. Open `about:support` in Zen and find **Profile Folder**. Click **Show in Finder**.
2. In that folder, make a folder named `chrome` if there isn't one.
3. Copy `chrome.css` from this repo into `chrome` and rename it to `userChrome.css`.
4. Open `about:config` and set `toolkit.legacyUserProfileCustomizations.stylesheets` to `true`.
5. Restart Zen.

If you already have a `userChrome.css`, paste this one's contents at the end of yours instead.

## Accent color

Pick a preset with the `tiles.accent` setting: `coral` (default), `amber`, `sage`, `blue` or `violet`.

- **Sine:** choose it in the mod's settings. Pick **Custom** to type any color, such as `#7aa2ff`.
- **By hand:** in `about:config`, add a string setting named `tiles.accent` with one of the presets. It changes right away, no restart. Custom colors need Sine, or edit `--tiles-accent` at the top of the file.

## Tweaking it

The colors are CSS variables at the top of the file, such as `--tiles-dim`. Change one and restart Zen.

Zen hides `http://` and `www.` in the top bar. To see full addresses like the developer bar does, set `browser.urlbar.trimURLs` to `false` in `about:config`.

## Good to know

- **Built against Zen 1.26b on macOS.** Checked in the default single-toolbar layout, two toolbars, a collapsed sidebar, compact mode and the sidebar on the right. Zen's internals change often, and the developer bar is brand new. If something looks off after an update, open an issue.
- **Dark only.** There's no light version.
- **It overrides your workspace colors.** The theme sets its own background, so Zen's workspace color picker won't change anything while it's on.
- **Custom folder icons are hidden.** The tab-stack icon replaces any icon you've set on a folder.
- **Web pages are untouched.** Sites keep their own light or dark mode.

## Extras

`extras/` holds an optional script for macOS that adds more on top: groups for preview, pull request and issue tabs, short tags at the end of each row, and extension buttons in the developer bar. It needs a script loader inside Zen.app, which its install script sets up. See [extras/README.md](extras/README.md).

## Uninstall

In Sine, remove the mod. By hand, delete `userChrome.css` from your profile's `chrome` folder and restart Zen.

## License

[MIT](LICENSE)
