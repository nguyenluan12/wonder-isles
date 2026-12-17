import { useTranslation } from "react-i18next";
import { Navigate, useNavigate, useParams } from "react-router";
import { isRegionUnlocked, totalStars } from "../../core/progression";
import { Asset } from "../components/Asset";
import { TopBar } from "../components/TopBar";
import { regionStatus, regionsForTier, getSubjects, useActive } from "../hooks";

/** Danh sách vùng của một đảo; vùng sau mở khi đã hạ Hộ Vệ vùng trước. */
export function IslandScreen() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { islandId = "" } = useParams();
  const { profile, progress } = useActive();
  const subject = getSubjects().find((s) => s.island.id === islandId);
  if (!subject) return <Navigate to="/map" replace />;
  const regions = regionsForTier(subject, profile.tier);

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
                <span className="region-card-icon">{unlocked ? <Asset k={`guardian-${region.id}`} size="xl" /> : <Asset k="lock" size="xl" decorative />}</span>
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
    </main>
  );
}
