import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { HashRouter, Navigate, Outlet, Route, Routes } from "react-router";
import { CreateProfileScreen } from "./shell/screens/CreateProfileScreen";
import { HomeScreen } from "./shell/screens/HomeScreen";
import { IslandScreen } from "./shell/screens/IslandScreen";
import { MapScreen } from "./shell/screens/MapScreen";
import { ParentScreen } from "./shell/screens/ParentScreen";
import { PlayScreen } from "./shell/screens/PlayScreen";
import { ProfilesScreen } from "./shell/screens/ProfilesScreen";
import { RegionScreen } from "./shell/screens/RegionScreen";
import { ShopScreen } from "./shell/screens/ShopScreen";
import { useGame } from "./state/GameProvider";

export const PLAYTIME_TICK_SECONDS = 15;

function RequireProfile() {
  const profile = useGame((s) => s.profile);
  return profile ? <Outlet /> : <Navigate to="/" replace />;
}

/** Cộng thời gian chơi khi tab đang hiển thị. */
function PlaytimeTracker() {
  const profileId = useGame((s) => s.profile?.id);
  const addPlaytime = useGame((s) => s.addPlaytime);
  useEffect(() => {
    if (!profileId) return;
    const id = setInterval(() => {
      if (document.visibilityState === "visible") void addPlaytime(PLAYTIME_TICK_SECONDS);
    }, PLAYTIME_TICK_SECONDS * 1000);
    return () => clearInterval(id);
  }, [profileId, addPlaytime]);
  return null;
}

export function App() {
  const { t } = useTranslation();
  const persistent = useGame((s) => s.persistent);
  return (
    <HashRouter>
      <PlaytimeTracker />
      {!persistent && <div className="banner">{t("app.notSaved")}</div>}
      <Routes>
        <Route path="/" element={<ProfilesScreen />} />
        <Route path="/new" element={<CreateProfileScreen />} />
        <Route path="/parent" element={<ParentScreen />} />
        <Route element={<RequireProfile />}>
          <Route path="/map" element={<MapScreen />} />
          <Route path="/island/:islandId" element={<IslandScreen />} />
          <Route path="/region/:regionId" element={<RegionScreen />} />
          <Route path="/play/:regionId/:nodeId" element={<PlayScreen />} />
          <Route path="/patrol/:regionId" element={<PlayScreen patrol />} />
          <Route path="/shop" element={<ShopScreen />} />
          <Route path="/home" element={<HomeScreen />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </HashRouter>
  );
}
