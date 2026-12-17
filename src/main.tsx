import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import "./i18n";
import { browserKeyValue, createSupabaseSync, deviceId, remoteConfig } from "./platform/remote/syncService";
import { startMusicOnGesture } from "./platform/music";
import { openRepo } from "./platform/storage/openRepo";
import { SyncedRepo } from "./platform/storage/syncedRepo";
import { GameProvider } from "./state/GameProvider";
import { createGameStore } from "./state/gameStore";
import "./styles.css";

async function bootstrap() {
  const { repo: local, persistent } = await openRepo();
  const config = remoteConfig();
  const kv = browserKeyValue();
  const synced = config ? new SyncedRepo(local, kv, deviceId(kv)) : null;
  const store = createGameStore(synced ?? local, { persistent });
  await Promise.all([store.getState().loadProfiles(), store.getState().loadCustomQuestions()]);
  createRoot(document.getElementById("root")!).render(
    <StrictMode>
      <GameProvider store={store}>
        <App />
      </GameProvider>
    </StrictMode>,
  );

  // Đồng bộ gắn vào sau khi giao diện đã hiện, không bắt trẻ chờ mạng.
  if (synced && config) {
    synced.onRemoteChange(() => void store.getState().reloadFromRepo());
    createSupabaseSync(synced, kv, config)
      .then((service) => store.getState().attachSync(service))
      .catch((err) => console.warn("Sync unavailable", err));
  }
}

void bootstrap();
// Nhạc nền (nếu lần trước đã bật) phát sau lần chạm đầu tiên — trình duyệt chặn tự phát.
startMusicOnGesture();

if (import.meta.env.PROD && "serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch((err) => console.warn("Service worker registration failed", err));
  });
}
