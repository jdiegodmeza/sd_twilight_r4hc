# sd_twilight_r4hc

Firmware and menu setup for an **R4i-SDHC** (r4i-sdhc.com) Nintendo DS flashcard, running **TWiLight Menu++** through the R4i-SDHC autoboot loader, with a custom **Nocturne (Emerald)** theme.

ROMs, save files, box art and personal files are **not** included.

## Contents

| Path | What it is |
|---|---|
| `sd/` | Everything that goes on the root of the microSD card |
| `sd/R4.dat`, `sd/TTMenu.dat` | TWiLight Menu++ autoboot loader for R4i-SDHC (replaces the stock kernel so the cart boots straight into TWiLight) |
| `sd/_nds/` | TWiLight Menu++ v27.25.1, nds-bootstrap v2.17.0, GBARunner2, Virtual Console emulators |
| `sd/_nds/TWiLightMenu/dsimenu/themes/Nocturne/` | Custom dark DSi-style theme (Emerald palette, solid text) |
| `sd/_nds/TWiLightMenu/settings.ini` | Selects the DSi theme style with the Nocturne skin |
| `sd/BOOT.NDS`, `sd/BOOT_ALT.NDS` | TWiLight launchers (only needed with the stock kernel) |
| `sd/R4iMenu/`, `sd/DEMON*.SYS`, `sd/SWRESET.SYS` | Stock R4i-SDHC kernel data (2016-08-30 build): skins, cheat DB, real-time save, soft reset |
| `sd/moonshl2/`, `sd/ichflyr4igoldgbaemu/`, `sd/GBA_Backup_Tool.*` | Homebrew: MoonShell 2, ichfly GBA emulator, GBA save backup tool |
| `sd/roms/` | Empty ROM folders (`nds`, `gba`, `nes`, `snes`, `gb`, `gen`, ...) |
| `original-kernel/R4.dat` | Stock R4i-SDHC kernel, to restore the original R4i menu |
| `theme-source/` | Node.js generator for the Nocturne theme |

## Install

1. Format the microSD card as FAT32 (back it up first).
2. Copy the **contents** of `sd/` to the root of the card.
3. Put DS ROMs in `roms/nds/`. Saves go in `roms/nds/saves/<rom name>.sav`.
4. Power on the DS: it boots straight into TWiLight Menu++.

### Back to the stock R4i menu

Copy `original-kernel/R4.dat` over `R4.dat` on the card and delete `TTMenu.dat`. With the stock kernel, launching `BOOT.NDS` from the R4i menu gave `load rom errcode=-4` on this cart, which is why autoboot is used.

## Controls (nds-bootstrap)

- **L + R + START + SELECT**: reset the game (hold 2 s to force)
- **L + Down + SELECT**: in-game menu

## Rebuilding the theme

```sh
cd theme-source
npm install pngjs@7
node gen.mjs base-dark-example ../sd/_nds/TWiLightMenu/dsimenu/themes/Nocturne
node mock.mjs ../sd/_nds/TWiLightMenu/dsimenu/themes/Nocturne preview.png
```

Edit the palette at the top of `gen.mjs`. `base-dark-example` is the official DS-Homebrew example dark theme, used for the console icons and image formats.

## Credits

- [TWiLight Menu++](https://github.com/DS-Homebrew/TWiLightMenu) and [nds-bootstrap](https://github.com/DS-Homebrew/nds-bootstrap) by the DS-Homebrew team (GPL-3.0)
- Example themes from the [DS-Homebrew wiki](https://wiki.ds-homebrew.com/twilightmenu/custom-dsi-3ds-themes)
- R4i-SDHC kernel by its vendor; MoonShell 2 by Moonlight; homebrew by their respective authors
