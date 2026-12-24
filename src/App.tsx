import { lazy, Suspense, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { motion, MotionConfig } from "motion/react";
import { HashRouter, Navigate, Outlet, Route, Routes, useLocation } from "react-router";
import { ProfilesScreen } from "./shell/screens/ProfilesScreen";
import { useGame } from "./state/GameProvider";
import { earnedBadges } from "./core/badges";
import { badgeInputOf } from "./shell/hooks";
import { ItemBankGate, LoadingIsland } from "./shell/components/ItemBankGate";
import { prefetchItemBanks } from "./content/bank";
import { IrisLayer } from "./shell/components/Iris";

// Màn hồ sơ tải ngay; các màn khác tải khi cần để mở app nhanh hơn.
const DevGallery = lazy(() => import("./shell/screens/DevGallery").then((m) => ({ default: m.DevGallery })));
const CertificateScreen = lazy(() => import("./shell/screens/CertificateScreen").then((m) => ({ default: m.CertificateScreen })));
const BadgesScreen = lazy(() => import("./shell/screens/BadgesScreen").then((m) => ({ default: m.BadgesScreen })));
const CreateProfileScreen = lazy(() =>
  import("./shell/screens/CreateProfileScreen").then((m) => ({ default: m.CreateProfileScreen })),
);
const HomeScreen = lazy(() => import("./shell/screens/HomeScreen").then((m) => ({ default: m.HomeScreen })));
const RoomScreen = lazy(() => import("./shell/screens/RoomScreen").then((m) => ({ default: m.RoomScreen })));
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
      if (document.visibilityState === "visible") void addPlaytime(PLAYTIME_TICK_SECONDS, window.location.hash.startsWith("#/home") ? "home" : undefined);
    }, PLAYTIME_TICK_SECONDS * 1000);
    return () => clearInterval(id);
  }, [profileId, addPlaytime]);
  return null;
}

/**
 * Ghi lại huy hiệu ngay khi bé đạt được, để huy hiệu không bao giờ mất đi
 * (vd. khi đảo có thêm vùng mới cho dải tuổi của bé).
 */
function BadgeKeeper() {
  const profile = useGame((s) => s.profile);
  const progress = useGame((s) => s.progress);
  const keepBadges = useGame((s) => s.keepBadges);
  useEffect(() => {
    if (!profile || !progress || profile.id !== progress.profileId) return;
    const earned = earnedBadges(badgeInputOf(profile, progress));
    if (earned.some((id) => !progress.badges?.includes(id))) void keepBadges(earned);
  }, [profile, progress, keepBadges]);
  return null;
}

/** Mỗi màn mới hiện ra mềm mại (chỉ hiệu ứng vào, không chặn điều hướng). */
function AnimatedRoutes() {
  const location = useLocation();
  return (
    <motion.div
      key={location.pathname}
      className="route-transition"
      initial={{ opacity: 0, y: 14, scale: 0.99 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.28, ease: "easeOut" }}
    >
      <Suspense
        fallback={<LoadingIsland />}
      >
        <Routes location={location}>
          <Route path="/" element={<ProfilesScreen />} />
          <Route path="/new" element={<CreateProfileScreen />} />
          <Route path="/parent" element={<ParentScreen />} />
          <Route element={<RequireProfile />}>
            <Route path="/map" element={<MapScreen />} />
            <Route path="/island/:islandId" element={<IslandScreen />} />
            <Route path="/region/:regionId" element={<RegionScreen />} />
            <Route path="/play/:regionId/:nodeId" element={<ItemBankGate><PlayScreen /></ItemBankGate>} />
            <Route path="/patrol/:regionId" element={<ItemBankGate><PlayScreen patrol /></ItemBankGate>} />
            <Route path="/shop" element={<ShopScreen />} />
            <Route path="/home" element={<HomeScreen />} />
            <Route path="/home/:roomId" element={<RoomScreen />} />
            <Route path="/badges" element={<BadgesScreen />} />
            <Route path="/certificate/:regionId" element={<CertificateScreen />} />
          </Route>
          {import.meta.env.DEV && <Route path="/dev/gallery" element={<ItemBankGate><DevGallery /></ItemBankGate>} />}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </motion.div>
  );
}

export function App() {
  const { t } = useTranslation();
  const persistent = useGame((s) => s.persistent);
  // Màn đầu đã hiện: tải sẵn ngân hàng câu lúc máy rảnh để vào bài không phải chờ.
  useEffect(() => prefetchItemBanks(), []);
  return (
    // reducedMotion="user": mọi hoạt ảnh motion tự bỏ chuyển động/biến dạng khi máy bật "giảm chuyển động".
    <MotionConfig reducedMotion="user">
      <HashRouter>
        <PlaytimeTracker />
        <BadgeKeeper />
        <IrisLayer />
        {!persistent && <div className="banner">{t("app.notSaved")}</div>}
        <AnimatedRoutes />
      </HashRouter>
    </MotionConfig>
  );
}
