import { createContext, useContext, type ReactNode } from "react";
import { useStore } from "zustand";
import type { GameState, GameStore } from "./gameStore";

const GameContext = createContext<GameStore | null>(null);

export function GameProvider({ store, children }: { store: GameStore; children: ReactNode }) {
  return <GameContext.Provider value={store}>{children}</GameContext.Provider>;
}

export function useGame<T>(selector: (s: GameState) => T): T {
  const store = useContext(GameContext);
  if (!store) throw new Error("useGame must be used inside <GameProvider>");
  return useStore(store, selector);
}
