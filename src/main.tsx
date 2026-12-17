import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import "./i18n";
import { openRepo } from "./platform/storage/openRepo";
import { GameProvider } from "./state/GameProvider";
import { createGameStore } from "./state/gameStore";
import "./styles.css";

async function bootstrap() {
  const { repo, persistent } = await openRepo();
  const store = createGameStore(repo, { persistent });
  await Promise.all([store.getState().loadProfiles(), store.getState().loadCustomQuestions()]);
  createRoot(document.getElementById("root")!).render(
    <StrictMode>
      <GameProvider store={store}>
        <App />
      </GameProvider>
    </StrictMode>,
  );
}

void bootstrap();

if (import.meta.env.PROD && "serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch((err) => console.warn("Service worker registration failed", err));
  });
}
