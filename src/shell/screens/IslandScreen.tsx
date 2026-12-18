import { guardianKey } from "../../assets/theme";
import { useTranslation } from "react-i18next";
import { Navigate, useNavigate, useParams } from "react-router";
import { isRegionUnlocked, totalStars } from "../../core/progression";
import { Asset } from "../components/Asset";
import { Companion } from "../components/Companion";
import { TopBar } from "../components/TopBar";
import { companionOf, regionStatus, regionsForTier, getSubjects, useActive } from "../hooks";

/** Danh sách vùng của một đảo; vùng sau mở khi đã hạ Hộ Vệ vùng trước. */
export function IslandScreen() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { islandId = "" } = useParams();
  const { profile, progress } = useActive();
  const subject = getSubjects().find((s) => s.island.id === islandId);
  if (!subject) return <Navigate to="/map" replace />;
  const regions = regionsForTier(subject, profile.tier);
  // Thú nói về tình hình đảo: vùng phủ sương cần tuần tra → vùng đang dở → cả đảo đã sáng.
  const open = regions.filter((r) => isRegionUnlocked(regions, r.id, progress.nodes));
  const foggy = open.find((r) => regionStatus(r, progress).foggy);
  const current = open.find((r) => !regionStatus(r, progress).conquered);
  const allLit = regions.length > 0 && regions.every((r) => regionStatus(r, progress).conquered);
  const say = foggy
    ? t("island.sayFoggy", { region: foggy.name })
    : current
      ? t("island.sayNext", { region: current.name })
      : allLit
        ? t("island.sayAllLit", { island: subject.island.name })
        : null;

  return (
    <main className="screen island-screen" style={{ ["--island" as string]: subject.island.color }}>
      <TopBar back="/map" title={subject.island.name} />
      <ol className="region-list">
        {regions.map((region) => {
          const unlocked = isRegionUnlocked(regions, region.id, progress.nodes);
          const status = regionStatus(region, progress);
          const nodeIds = new Set(region.nodes.map((n) => n.id));
          const stars = totalStars(Object.fromEntries(Object.entries(progress.nodes).filter(([id]) => nodeIds.has(id))));
          return (
            <li key={region.id}>
              <button
                type="button"
                className="region-card"
                disabled={!unlocked}
                aria-label={unlocked ? region.name : `${region.name} — ${t("region.locked")}`}
                onClick={() => navigate(`/region/${region.id}`)}
              >
                <span className="region-card-icon">{unlocked ? <Asset k={guardianKey(region.id)} size="xl" /> : <Asset k="lock" size="xl" decorative />}</span>
                <span className="region-card-name">{region.name}</span>
                <span className="region-card-status">
                  {status.foggy ? <Asset k="fog" size="sm" decorative /> : status.conquered ? <Asset k="lighthouse" size="sm" decorative /> : null} <Asset k="star" size="sm" decorative /> {stars}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
      {regions.length > 1 && !isRegionUnlocked(regions, regions[1].id, progress.nodes) && <p className="hint-text">{t("island.unlockHint")}</p>}
      {say && (
        <div className="island-companion">
          <Companion {...companionOf(profile, progress)} mood={allLit ? "cheer" : "wave"} message={say} />
        </div>
      )}
    </main>
  );
}
