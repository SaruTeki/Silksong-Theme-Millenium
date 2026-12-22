# Silksong

**Silk and abyss dress up your Steam library.**

A Steam theme for [Millennium](https://steambrew.app/), inspired by **Hollow Knight: Silksong**.

[Showcase page](https://saruteki.github.io/silksong/) · [Download silksong-theme.zip](https://github.com/SaruTeki/silksong/releases/download/v1.4.0/silksong-theme.zip) · [Installation](#installation) · [After a Steam update](#after-a-steam-update)

`Steam` `Millennium` `Theme 1.4.0` `Fonts included` `Unofficial fan theme`

![Silksong theme preview: the Steam library in teal glass, with Hornet peeking over the panels](images/preview.jpg)

Silksong replaces the library background with a silk-and-abyss painting — teal night, crimson mist, golden silk threads — and lays tinted glass over panels, cards and windows. Two official Hornet illustrations peek over the edges, and the Friends, chat, Steam Settings and Game Properties windows share the same colours: abyssal teal, lacquered crimson, antique gold and bone.

## What the theme changes

| Library | Windows | Finishing touches |
| --- | --- | --- |
| Silk-and-abyss vector backdrop | Friends: backdrop, header, favourites and friend rows | Glass top bar with a crimson active tab |
| Glass sidebar and main pane | Chat: tabs, messages, input and send button | Menus, tooltips, notifications and dialogs with golden borders |
| Game pages: crimson Play button, Featured ribbon, golden achievements | Steam Settings and Game Properties: sidebar, active tab, cards, switches, radio buttons and lists | Cinzel titles, Alegreya Sans interface |

- **The Hornets**: front-facing Hornet (48 px) on the top-right corner of the Library sidebar, leaning Hornet (55 px) on the top-right corner of the main pane, front-facing Hornet (44 px) on the bottom edge of the Friends favourites. They never take clicks and adapt to the window size.
- **Every game page**: the native blurred backdrop is softened so the theme can show. Content below the header stays visible even with the Hide What's New plugin enabled, without changing the plugin.
- **Store and Community**: these Steam web pages keep their own colours; the theme dresses the top bar, menus and dialogs around them.
- **Settings and Properties**: rules shared by both windows are merged in `css/base.css`; each window keeps its own touches.

## Installation

1. Unzip `silksong-theme.zip` into `Steam/millennium/themes/`: the archive already contains the `silksong/` folder. To follow repository updates, clone the repository under that name instead: `git clone https://github.com/SaruTeki/silksong.git silksong`.
2. In Steam: **Millennium > Settings > Themes**, choose **Silksong**, then reload the interface when Steam asks.
   - Shortcut: open `steam://millennium/settings/themes/enable/silksong` (Start menu, or `steam.exe steam://millennium/settings/themes/enable/silksong`).

## Disabling

In **Millennium > Settings > Themes**, choose the default theme, then reload the interface. Nothing else is changed in Steam.

## After a Steam update

Steam sometimes updates its interface and renames the CSS classes of its windows. Part of the look may then vanish until the theme is updated. To find out quickly, the theme ships a check tool: `tools/check-theme.js`.

1. Open Steam with the Silksong theme active.
2. In a terminal, in the theme folder, run:

   ```
   node tools/check-theme.js
   ```

   Node.js 22 or newer is required. If Millennium's remote debugging uses another port than 8080: `node tools/check-theme.js --port 8081` (or the `STEAM_CDP_PORT` variable).
3. Read the lines: `[OK]`, `[FAIL]` or `[SKIPPED]`. A `[SKIPPED]` line is not an error (element absent from the current view, window closed). The Hornet check is skipped while the Steam window is hidden or minimized. The script changes nothing in Steam and exits with code 1 as soon as a check fails.

The script reads computed styles inside Steam (remote debugging port, 127.0.0.1:8080) and checks: the theme variables and font, the silk-and-abyss backdrop, the glass sidebar, the Hornets, the home shelves and their mask, the game page (crimson button, header mask, visible content), the "Post-Game Summary", and, when open, the Friends, chat, Game Properties and Settings windows.

If a `[FAIL]` appears after an update: restart Steam once, then run the check again. If the failure persists, a Steam class has changed; find it in Steam's files (`Steam/steamui/`, `css/` folder for stylesheets) and replace it in `css/library.css`, `css/base.css` or `css/friends.css`. For example, if "Silk-and-abyss backdrop" fails, the backdrop class (`.sVA9AvgOey4-`) is no longer the right one.

## Compatibility

- Requires Millennium and Steam's recent Library interface (two-row top bar).
- The theme embeds its own fonts and loads no remote files.
- The Store and Community pages are Steam web pages: they keep their own navy colours. The theme's look (top bar, bottom bar, menus, tooltips, scrollbars and dialogs) applies around them.
- The Hide What's New plugin, when enabled, still hides its "What's New" section on the Library home; the theme only prevents its wrong masking of game page content.
- Tested on Steam / Millennium with the Library home, the Silksong page, other game pages (Dead by Daylight), the Steam Settings window (Account, Downloads, Interface, Library, Storage, In Game, Notifications), the Game Properties window, the chat window, the friends list, the Store and the Community.

## Contents

```
silksong/
  skin.json               Millennium configuration (theme, images, patches)
  README.md               this file
  css/base.css            variables, fonts, menus, tooltips, buttons, Steam settings, game properties, Hornet
  css/fonts.css           local @font-face declarations
  css/library.css         main window: backdrop, top bar, panels, home, game page
  css/friends.css         Friends and chat windows
  friends.custom.css      empty file (avoids a 404; Friends and chat windows are styled by css/friends.css)
  friends.custom.js       empty file (avoids a 404; no custom script for the Friends window)
  libraryroot.custom.css  empty file (avoids a 404 in the Settings window)
  libraryroot.custom.js   empty file (avoids a 404 in the Settings window)
  js/hornets.js           Hornet placement
  tools/check-theme.js    quick theme check (run with Node.js; see "After a Steam update")
  images/
    backdrop.svg          silk-and-abyss backdrop (vector)
    hornet-peek-front.webp official front-facing Hornet peeking over an edge
    hornet-peek-lean.webp  official leaning Hornet peeking over an edge
    preview.jpg           theme preview
  fonts/                  Cinzel and Alegreya Sans (woff2, latin + latin-ext) and OFL licences
docs/                     showcase page (GitHub Pages), not part of the theme archive
silksong-theme.zip        archive ready to unzip into Steam/millennium/themes/
```

## Credits

- Theme created by **SaruTeki** for personal use. Unofficial fan theme.
- **Hollow Knight: Silksong** and **Hornet** belong to **Team Cherry**. The two Hornet illustrations peeking over an edge are the official artwork provided for this theme.
- Fonts: **Cinzel** (Natanael Gama) and **Alegreya Sans** (Huerta Tipográfica), under SIL Open Font License 1.1 (see `fonts/OFL-Cinzel.txt` and `fonts/OFL-AlegreyaSans.txt`).
