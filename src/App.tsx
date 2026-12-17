import { lazy, Suspense, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { HashRouter, Navigate, Outlet, Route, Routes } from "react-router";
import { ProfilesScreen } from "./shell/screens/ProfilesScreen";
import { useGame } from "./state/GameProvider";
import { Asset } from "./shell/components/Asset";

// Màn hồ sơ tải ngay; các màn khác tải khi cần để mở app nhanh hơn.
const DevGallery = lazy(() => import("./shell/screens/DevGallery").then((m) => ({ default: m.DevGallery })));
const BadgesScreen = lazy(() => import("./shell/screens/BadgesScreen").then((m) => ({ default: m.BadgesScreen })));
const CreateProfileScreen = lazy(() =>
  import("./shell/screens/CreateProfileScreen").then((m) => ({ default: m.CreateProfileScreen })),
);
const HomeScreen = lazy(() => import("./shell/screens/HomeScreen").then((m) => ({ default: m.HomeScreen })));
const IslandScreen = lazy(() => import("./shell/screens/IslandScreen").then((m) => ({ default: m.IslandScreen })));
const MapScreen = lazy(() => import("./shell/screens/MapScreen").then((m) => ({ default: m.MapScreen })));
const ParentScreen = lazy(() => import("./shell/screens/ParentScreen").then((m) => ({ default: m.ParentScreen })));
const PlayScreen = lazy(() => import("./shell/screens/PlayScreen").then((m) => ({ default: m.PlayScreen })));
const RegionScreen = lazy(() => import("./shell/screens/RegionScreen").then((m) => ({ default: m.RegionScreen })));
const ShopScreen = lazy(() => import("./shell/screens/ShopScreen").then((m) => ({ default: m.ShopScreen })));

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
      <Suspense fallback={<div className="screen screen-center sea loading"><Asset k="ui-island" size="xxl" decorative /></div>}>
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
          <Route path="/badges" element={<BadgesScreen />} />
          </Route>
          {import.meta.env.DEV && <Route path="/dev/gallery" element={<DevGallery />} />}
        <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </HashRouter>
  );
}
