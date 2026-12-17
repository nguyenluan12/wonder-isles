import { motion } from "motion/react";
import { useTranslation } from "react-i18next";
import { Navigate, useNavigate, useParams } from "react-router";
import { isNodeUnlocked, isRegionUnlocked } from "../../core/progression";
import { Asset } from "../components/Asset";
import { Companion } from "../components/Companion";
import { TopBar } from "../components/TopBar";
import { companionOf, findRegion, regionStatus, regionsForTier, useActive } from "../hooks";

const NODE_ICON = { lesson: "ui-lesson", practice: "ui-practice" } as const;
const STEP_PX = 150;
/** Vị trí nút trên lối đi: zíc zắc trái–phải (x theo %, y theo px). */
const nodePoint = (i: number): [number, number] => [i % 2 === 0 ? 30 : 70, 70 + i * STEP_PX];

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
  const nextNodeId = region.nodes.find((n) => !progress.nodes[n.id]?.completed)?.id;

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

      <div className="trail" style={{ height: region.nodes.length * STEP_PX + 40 }}>
        <svg className="trail-path" viewBox={`0 0 100 ${region.nodes.length * STEP_PX + 40}`} preserveAspectRatio="none" aria-hidden>
          {region.nodes.slice(1).map((node, i) => {
            const [x1, y1] = nodePoint(i);
            const [x2, y2] = nodePoint(i + 1);
            const walked = progress.nodes[region.nodes[i].id]?.completed;
            return (
              <motion.path
                key={node.id}
                d={`M${x1} ${y1} C${x1} ${(y1 + y2) / 2} ${x2} ${(y1 + y2) / 2} ${x2} ${y2}`}
                className={walked ? "trail-walked" : "trail-locked"}
                vectorEffect="non-scaling-stroke"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.5, delay: 0.15 * i }}
              />
            );
          })}
        </svg>
        <ol className="node-path">
          {region.nodes.map((node, i) => {
            const unlocked = isNodeUnlocked(region, node.id, progress.nodes);
            const result = progress.nodes[node.id];
            const current = unlocked && !result?.completed && node.id === nextNodeId;
            const [x, y] = nodePoint(i);
            return (
              <motion.li
                key={node.id}
                style={{ left: `${x}%`, top: y }}
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: "spring", stiffness: 220, damping: 15, delay: 0.1 + 0.12 * i }}
              >
                {current && (
                  <span className="trail-companion">
                    <Companion {...companionOf(profile, progress)} size="sm" />
                  </span>
                )}
                <button
                  type="button"
                  className={`node node-${node.kind} ${result?.completed ? "node-done" : ""} ${current ? "node-current" : ""}`}
                  disabled={!unlocked}
                  aria-label={unlocked ? node.title : `${node.title} — ${t("region.locked")}`}
                  onClick={() => navigate(`/play/${region.id}/${node.id}`)}
                >
                  <span className="node-icon">
                    {!unlocked ? (
                      <Asset k="lock" size="lg" decorative />
                    ) : node.kind === "challenge" ? (
                      <Asset k={`guardian-${region.id}`} size="lg" />
                    ) : (
                      <Asset k={NODE_ICON[node.kind]} size="lg" decorative />
                    )}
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
              </motion.li>
            );
          })}
        </ol>
      </div>
    </main>
  );
}
