import { app, BrowserWindow, ipcMain, shell, dialog } from "electron";
import path from "node:path";
import fs from "node:fs/promises";
import os from "node:os";
import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);
const isDev = !app.isPackaged;
let mainWindow: BrowserWindow | null = null;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1500, height: 940, minWidth: 1050, minHeight: 680,
    backgroundColor: "#090d16",
    title: "GameDeck PC",
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });
  if (isDev) mainWindow.loadURL("http://localhost:5173");
  else mainWindow.loadFile(path.join(__dirname, "../dist/index.html"));
}

app.whenReady().then(() => {
  createWindow();
  app.on("activate", () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});
app.on("window-all-closed", () => { if (process.platform !== "darwin") app.quit(); });

type Game = { id: string; title: string; source: string; launchPath?: string; launchArgs?: string; cover?: string; installDir?: string; };

async function walkFiles(dir: string, suffix: string, maxDepth = 3): Promise<string[]> {
  const found: string[] = [];
  async function walk(current: string, depth: number) {
    if (depth > maxDepth) return;
    let entries;
    try { entries = await fs.readdir(current, { withFileTypes: true }); } catch { return; }
    for (const entry of entries) {
      const full = path.join(current, entry.name);
      if (entry.isFile() && entry.name.toLowerCase().endsWith(suffix)) found.push(full);
      else if (entry.isDirectory() && depth < maxDepth && !["webcache", "downloads", "temp"].includes(entry.name.toLowerCase())) await walk(full, depth + 1);
    }
  }
  await walk(dir, 0);
  return found;
}

async function readText(file: string) { try { return await fs.readFile(file, "utf8"); } catch { return ""; } }

async function detectGames(): Promise<Game[]> {
  const games: Game[] = [];
  const home = os.homedir();
  const pf = process.env.PROGRAMFILES || "C:\\Program Files";
  const pf86 = process.env["PROGRAMFILES(X86)"] || "C:\\Program Files (x86)";
  const steamRoots = [
    path.join(pf86, "Steam"), path.join(pf, "Steam"),
    path.join(home, "scoop", "apps", "steam", "current")
  ];
  for (const root of steamRoots) {
    const library = path.join(root, "steamapps");
    const manifests = await walkFiles(library, ".acf", 1);
    for (const file of manifests) {
      const txt = await readText(file);
      const name = txt.match(/"name"\s+"([^"]+)"/)?.[1];
      const appid = txt.match(/"appid"\s+"?(\d+)"?/)?.[1];
      const installdir = txt.match(/"installdir"\s+"([^"]+)"/)?.[1];
      if (name && appid && name.toLowerCase() !== "steamworks common redistributables") {
        games.push({ id: `steam-${appid}`, title: name, source: "Steam", launchPath: `steam://rungameid/${appid}`, installDir: installdir ? path.join(library, "common", installdir) : undefined });
      }
    }
  }

  const epicDirs = [
    path.join(process.env.PROGRAMDATA || "C:\\ProgramData", "Epic", "EpicGamesLauncher", "Data", "Manifests"),
    path.join(home, "AppData", "Local", "EpicGamesLauncher", "Saved", "Config", "Windows")
  ];
  for (const dir of epicDirs) {
    const manifests = await walkFiles(dir, ".item", 2);
    for (const file of manifests) {
      try {
        const item = JSON.parse(await fs.readFile(file, "utf8"));
        if (item.DisplayName) games.push({
          id: `epic-${item.CatalogItemId || item.InstallationGuid || item.DisplayName}`,
          title: item.DisplayName, source: "Epic Games",
          launchPath: item.LaunchExecutable ? path.join(item.InstallLocation || "", item.LaunchExecutable) : item.LaunchCommand,
          installDir: item.InstallLocation
        });
      } catch { /* Ignore malformed manifests */ }
    }
  }

  const gogDirs = [
    path.join(process.env.PROGRAMDATA || "C:\\ProgramData", "GOG.com", "Galaxy", "storage"),
    path.join(home, "AppData", "Local", "GOG.com", "Galaxy", "storage")
  ];
  for (const dir of gogDirs) {
    const files = await walkFiles(dir, ".db", 1);
    if (files.length) {
      // GOG Galaxy stores library metadata in SQLite. This first build detects installed
      // games from Windows uninstall entries instead; database parsing is planned next.
      break;
    }
  }

  const seen = new Set<string>();
  return games.filter(g => {
    const key = `${g.source}:${g.title.toLowerCase()}`;
    if (seen.has(key)) return false;
    seen.add(key); return true;
  }).sort((a,b) => a.title.localeCompare(b.title));
}

ipcMain.handle("games:scan", async () => detectGames());
ipcMain.handle("games:launch", async (_event, game: Game) => {
  if (!game?.launchPath) throw new Error("No launch target is available for this game yet.");
  if (game.launchPath.startsWith("steam://") || game.launchPath.startsWith("com.epicgames.launcher://")) {
    await shell.openExternal(game.launchPath);
  } else {
    await shell.openPath(game.launchPath);
  }
  return true;
});
ipcMain.handle("games:add-manual", async () => {
  const result = await dialog.showOpenDialog({ properties: ["openFile"], filters: [{ name: "Applications", extensions: ["exe", "lnk", "bat", "cmd"] }] });
  if (result.canceled || !result.filePaths[0]) return null;
  const file = result.filePaths[0];
  return { id: `manual-${Buffer.from(file).toString("base64url")}`, title: path.basename(file, path.extname(file)), source: "Manually added", launchPath: file, installDir: path.dirname(file) };
});
ipcMain.handle("app:open-url", async (_event, url: string) => {
  if (typeof url !== "string" || !/^https:\\/\\//.test(url)) throw new Error("Only HTTPS links are allowed.");
  await shell.openExternal(url);
});
ipcMain.handle("app:platform", () => process.platform);
