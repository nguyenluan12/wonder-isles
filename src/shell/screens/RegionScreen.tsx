import { useTranslation } from "react-i18next";
import { Navigate, useNavigate, useParams } from "react-router";
import { isNodeUnlocked, isRegionUnlocked } from "../../core/progression";
import { Asset } from "../components/Asset";
import { TopBar } from "../components/TopBar";
import { findRegion, regionStatus, regionsForTier, useActive } from "../hooks";

const NODE_ICON = { lesson: "ui-lesson", practice: "ui-practice" } as const;

export function RegionScreen() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { regionId = "" } = useParams();
  const { profile, progress } = useActive();
  const found = findRegion(regionId);
  if (!found) return <Navigate to="/map" replace />;
  const { subject, region } = found;
  const islandRegions = regionsForTier(subject, profile.tier);
  if (!isRegionUnlocked(islandRegions, region.id, progress.nodes)) return <Navigate to="/map" replace />;
  const back = islandRegions.length > 1 ? `/island/${subject.island.id}` : "/map";
  const status = regionStatus(region, progress);

  return (
    <main className="screen region-screen" style={{ ["--island" as string]: subject.island.color }}>
      <TopBar back={back} title={region.name} />

      {status.foggy && (
        <div className="fog-banner">
          <Asset k="fog" size="lg" decorative />
          <div>
            <strong>{t("region.patrolTitle", { region: region.name })}</strong>
            <p>{t("region.patrolText")}</p>
          </div>
          <button type="button" className="btn btn-primary" onClick={() => navigate(`/patrol/${region.id}`)}>
            {t("region.patrol")}
          </button>
        </div>
      )}
      {status.conquered && !status.foggy && <p className="lit-banner"><Asset k="lighthouse" size="md" decorative /> {t("region.lit")}</p>}

      <ol className="node-path">
        {region.nodes.map((node) => {
          const unlocked = isNodeUnlocked(region, node.id, progress.nodes);
          const result = progress.nodes[node.id];
          return (
            <li key={node.id}>
              <button
                type="button"
                className={`node node-${node.kind} ${result?.completed ? "node-done" : ""}`}
                disabled={!unlocked}
                aria-label={unlocked ? node.title : `${node.title} — ${t("region.locked")}`}
                onClick={() => navigate(`/play/${region.id}/${node.id}`)}
              >
                <span className="node-icon">
                  {!unlocked ? <Asset k="lock" size="lg" decorative /> : node.kind === "challenge" ? <Asset k={`guardian-${region.id}`} size="lg" /> : <Asset k={NODE_ICON[node.kind]} size="lg" decorative />}
                </span>
                <span className="node-title">{node.title}</span>
                {node.kind !== "lesson" && (
                  <span className="node-stars" aria-label={`${result?.stars ?? 0} ${t("common.stars")}`}>
                    {[1, 2, 3].map((i) => (
                      <Asset key={i} k="star" size="sm" decorative className={i <= (result?.stars ?? 0) ? "" : "star-empty"} />
                    ))}
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ol>
    </main>
  );
}
