# Tiles extras

Optional additions to the Tiles theme for Zen on macOS: a script that groups tabs, tags rows and moves extension buttons, the loader that runs it, and the checks. Your browser loads the same `chrome.css` the mod ships, with these styles on top. [GLOSSARY.md](../GLOSSARY.md) names the parts.

## What the script adds

- **Groups**: LOCALHOST, PREVIEW, REVIEW and TICKETS tabs sort under the space name, each under a label with its size, and number on their own (LH1, PV2).
- **Tags**: each row can end with a pull request number (#1575), a port (:3000), an issue ID (ABC-123), or 2× when the page is open twice.
- **Previews**: deploy previews get Zen's developer bar, like localhost.
- **Extension shelf**: pinned extension buttons move into the developer bar while it's the only bar.
- **No duplicates**: a new tab that opens a page already open in the space closes, and the open one comes forward.

## Layout

- `chrome/` is the profile's `chrome` folder. The profile links to it, so an edit here is live after a Zen restart. `chrome/tiles.css` links to the repo's `chrome.css`, which `userChrome.css` imports. Zen Mods writes `zen-themes.css` and `zen-themes/` here; git ignores them.
- `loader/` holds the two files that make Zen run `chrome/JS/*.uc.js`. They live inside Zen.app, as `Contents/Resources/config.js` and `Contents/Resources/defaults/pref/config-prefs.js`.
- `test/` holds the hidden-Zen checks and their test pages.

## Install

```sh
extras/install
```

Links the profile's `chrome` folder to `extras/chrome` and copies the loader into Zen.app. If the profile has a real `chrome` folder, it's moved aside first as `chrome.before-link-<time>`. It finds the profile Zen opens from `profiles.ini`; set `ZEN_PROFILE` to use another. Safe to run again. Remove the Tiles mod from Sine first, so the theme doesn't load twice.

## More previews

The script knows Netlify, Vercel and ngrok preview addresses. To add your own, set the string setting `tiles.preview-hosts` in `about:config`, comma-separated, where `*` stands for one part of the name. For example, `*.*.example.dev` matches `app.pr-12.example.dev`. A Vercel deployment counts when its 9-character code holds a digit, which leaves out the few codes that are all letters.

## Check

```sh
extras/check
```

Checks that the loader and the link are in place, then runs these:

- **Names**: no line or file name in the repo matches a pattern in `extras/private-names`, one extended regex per line (no `\b`). Git ignores that file, so the names stay on your Mac. Skipped if it doesn't exist.
- **Groups**: the groups, their labels, row numbers, spacing and tags, across a restart.
- **Bars**: every bar button has the one Tiles look.
- **Previews**: which addresses count as previews.

The last three run in a hidden Zen. Results, logs and pictures land in `test/out/`. Each check also runs on its own against another chrome folder, for example `test/check-groups.sh draft /path/to/chrome`.

## After a Zen update

Run `extras/check`. If it says the loader is missing, run `extras/install` and restart Zen.
