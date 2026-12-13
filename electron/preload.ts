import { contextBridge, ipcRenderer } from "electron";
export type Game = { id: string; title: string; source: string; launchPath?: string; launchArgs?: string; cover?: string; installDir?: string; };
contextBridge.exposeInMainWorld("gameDeck", {
  scanGames: (): Promise<Game[]> => ipcRenderer.invoke("games:scan"),
  launchGame: (game: Game): Promise<boolean> => ipcRenderer.invoke("games:launch", game),
  addManualGame: (): Promise<Game | null> => ipcRenderer.invoke("games:add-manual"),
  openUrl: (url: string): Promise<void> => ipcRenderer.invoke("app:open-url", url),
  platform: (): Promise<string> => ipcRenderer.invoke("app:platform")
});