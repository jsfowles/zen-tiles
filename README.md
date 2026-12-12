# Tiles for Zen

A dark theme for [Zen Browser](https://zen-browser.app). True black, square tiles with no gaps or borders, numbered tabs, and one coral accent.

It started as my portfolio's look, carried over to the browser I stare at all day.

![Tiles in Zen: numbered tabs, flat essentials and a mono address bar](screenshots/tiles.png)

On localhost, the developer bar is the only bar:

![Tiles on a localhost tab with the DEV bar](screenshots/tiles-localhost.png)

<sub>Previews are mockups of the theme, not screen captures.</sub>

## What it does

- **Flat tiles.** Tabs, essentials and the top bar are near-black tiles on true black. No rounded corners, no shadows, no drawn lines.
- **One accent.** The open tab and the open essential get a 2px coral edge. The workspace name is coral too. Everything else stays gray.
- **Numbered tabs.** Each tab gets a mono number. It turns coral when open, pink while playing audio, and purple when pinned.
- **Tab-stack folders.** Zen's filled folder icon becomes a small gray outline of two stacked tiles.
- **One bar on localhost.** Zen 1.26b added a developer bar for local pages. Tiles flattens it to match, and hides the top bar on those tabs so you don't get two address bars.
- **Matching top bar.** On every other site, the top bar looks like the developer bar: back, forward, reload, then a mono address. The buttons stay in the same place when you switch to a localhost tab.

## Install

1. Open `about:support` in Zen and find **Profile Folder**. Click **Show in Finder**.
2. In that folder, make a folder named `chrome` if there isn't one.
3. Copy `userChrome.css` from this repo into `chrome`.
4. Open `about:config` and set `toolkit.legacyUserProfileCustomizations.stylesheets` to `true`.
5. Restart Zen.

If you already have a `userChrome.css`, paste this one's contents at the end of yours instead.

## Tweaking it

The colors are CSS variables at the top of `userChrome.css`, such as `--tiles-accent`. Change one and restart Zen.

Zen hides `http://` and `www.` in the top bar. To see full addresses like the developer bar does, set `browser.urlbar.trimURLs` to `false` in `about:config`.

## Good to know

- **Built against Zen 1.26b on macOS.** Zen's internals change often, and the developer bar is brand new. If something looks off after an update, open an issue.
- **It overrides your workspace colors.** The theme sets its own background, so Zen's workspace color picker won't change anything while it's on.
- **Custom folder icons are hidden.** The tab-stack icon replaces any icon you've set on a folder.
- **Web pages are untouched.** Sites keep their own light or dark mode.

## Uninstall

Delete `userChrome.css` from your profile's `chrome` folder and restart Zen.

## License

[MIT](LICENSE)
