import type { Game } from "./preload";
declare global {
  interface Window {
    gameDeck: {
      scanGames(): Promise<Game[]>;
      launchGame(game: Game): Promise<boolean>;
      addManualGame(): Promise<Game | null>;
      openUrl(url: string): Promise<void>;
      platform(): Promise<string>;
    };
  }
}
export {};