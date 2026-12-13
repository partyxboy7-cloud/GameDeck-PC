# GameDeck PC

A Windows-first unified PC game library and launcher. This is the first working project scaffold (v0.1.0), built with Electron, React, TypeScript and Vite.

## Included in this first build

- Windows desktop application shell with desktop and Big Picture layouts
- Dark gaming-library UI with search, favourites and game detail panel
- Steam installed-game detection by reading Steam `appmanifest_*.acf` files
- Epic Games installed-game detection by reading Epic `.item` manifests
- Launch detected Steam games through `steam://rungameid/...`
- Launch detected Epic games when the manifest provides a launch target
- Add a game manually by selecting an `.exe`, `.lnk`, `.bat` or `.cmd`
- Windows NSIS installer configuration

## Requirements

- Windows 10 or Windows 11 (64-bit)
- Node.js 20 or newer
- npm

## Run in development

1. Install Node.js LTS from https://nodejs.org/
2. Extract this folder.
3. Open PowerShell in the `GameDeck-PC` folder.
4. Run:

   ```powershell
   npm install
   npm run dev
   ```

The Vite UI runs on port 5173. In a second PowerShell window, run `npx electron .` only after building the Electron entry points; for the simplest packaged build, use the build command below.

## Build the Windows installer

```powershell
npm install
npm run build
```

The installer will be written to `release/`.

## Current limitations

This is an initial foundation, not a finished UniFiDeck-equivalent yet. Steam and Epic scanning are implemented. Other stores are shown in the interface as planned integrations but are not yet connected. GOG Galaxy database support, Xbox app package discovery, Ubisoft Connect, EA app, Battle.net, metadata/artwork lookup, playtime tracking, controller navigation, persistent user settings and cloud sync are future milestones. The initial favourites list is in memory and resets when the app closes.

## Security

The Electron renderer has context isolation enabled, Node integration disabled, and a narrow preload bridge. Game launching is performed in the main process. The app does not ask for store passwords or collect account credentials.
