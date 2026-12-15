# Tiles

The Tiles theme for Zen, plus the optional script in `extras/` that groups tabs and moves extension buttons. This file names their parts, so changes and reviews use the same words.

## Language

**Top bar**:
The bar above the page on normal tabs. It holds back, forward, reload, the address field and the extension buttons.
_Avoid_: nav bar, navigation toolbar

**Developer bar**:
Zen's bar above the page on localhost and preview tabs. It holds its own back, forward and reload, a site info button, an address field and developer tools. On those tabs it is the only bar.
_Avoid_: developer toolbar, browser toolbar

**Extension shelf**:
The pinned extension buttons, shown at the end of the developer bar while the top bar is hidden.
_Avoid_: extension group, extensions area

**Bar button**:
Any button in the top bar, the developer bar or the extension shelf. The icons inside an address field are not bar buttons.
_Avoid_: toolbar button, icon

**Group**:
Open tabs of one kind, drawn together under a label at the top of the open tabs: LOCALHOST, PREVIEW, REVIEW and TICKETS. Only tabs sitting directly in the open tabs list join one; pinned tabs, essentials and tabs in a folder never do.
_Avoid_: tab group, folder (Firefox's and Zen's own features)

**Group label**:
The coral capitals line above a group, with its size, for example LOCALHOST 3.
_Avoid_: header, heading

**Row number**:
The mark at the start of a tab's row: 01, 02 for plain tabs, LH1, PV2 for tabs in a group.
_Avoid_: index, counter

**Tag**:
The short mark at the end of a tab's row: a pull request (#1575), a port (:3000), an issue (ABC-123), or 2× when the same page is open twice.
_Avoid_: badge, ref
