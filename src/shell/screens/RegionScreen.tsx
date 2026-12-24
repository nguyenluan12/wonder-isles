import { motion } from "motion/react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Navigate, useNavigate, useParams } from "react-router";
import { isNodeUnlocked, isRegionUnlocked } from "../../core/progression";
import { Asset } from "../components/Asset";
import { Companion, SPECIES_NAMES } from "../components/Companion";
import { BreathingBreak } from "../components/BreathingBreak";
import { RegionStory, storySeen } from "../components/RegionStory";
import { TopBar } from "../components/TopBar";
import { companionOf, findRegion, regionStatus, regionsForTier, useActive } from "../hooks";
import { irisTo } from "../components/Iris";
import { GuardianFace } from "../components/GuardianFace";
import { TrailChest } from "../components/TrailChest";
import { chestAfter } from "../../core/chest";

const NODE_ICON = { lesson: "ui-lesson", practice: "ui-practice" } as const;
const STEP_PX = 175;
/** Lối đi uốn lượn kiểu Duolingo: nút lắc sang hai bên theo nhịp hình sin (x theo %, y theo px). */
const SWING = [50, 67, 76, 67, 50, 33, 24, 33];
const nodePoint = (i: number): [number, number] => [SWING[i % SWING.length], 110 + i * STEP_PX];
/** Cảnh vật hai bên đường (trang trí, ẩn với trình đọc màn hình). */
const DECOS = ["deco-tree", "deco-flower", "deco-bush", "deco-mushroom", "deco-rock", "deco-butterfly"];
/** Rương đứng cạnh lối đi, lệch về phía giữa màn hình (không đè lên sao của chặng, không chung chỗ với cây cỏ). */
const chestSide = (x: number) => (x > 50 ? x - 30 : x < 50 ? x + 30 : 74);
/** Vùng có nút "Thở cùng thú" (bài tự bình tĩnh) — đi cùng nội dung cảm xúc. */
const CALM_REGIONS = new Set(["nha-cay-ban-be"]);
const sideOf = (x: number, i: number) => (x > 50 ? 12 : x < 50 ? 88 : i % 2 ? 14 : 86);

export function RegionScreen() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { regionId = "" } = useParams();
  const { profile, progress } = useActive();
  const [breathing, setBreathing] = useState(false);
  const [storyDone, setStoryDone] = useState(false);
  const found = findRegion(regionId);
  if (!found) return <Navigate to="/map" replace />;
  const { subject, region } = found;
  const islandRegions = regionsForTier(subject, profile.tier);
  if (!isRegionUnlocked(islandRegions, region.id, progress.nodes)) return <Navigate to="/map" replace />;
  const back = islandRegions.length > 1 ? `/island/${subject.island.id}` : "/map";
  const status = regionStatus(region, progress);
  const nextNodeId = region.nodes.find((n) => !progress.nodes[n.id]?.completed)?.id;
  const doneCount = region.nodes.filter((n) => progress.nodes[n.id]?.completed).length;
  const height = region.nodes.length * STEP_PX + 80;
  const chestAt = chestAfter(region);
  const chestPos = chestAt === null ? null : ([nodePoint(chestAt), nodePoint(chestAt + 1)] as const);

  return (
    <main className="screen region-screen" style={{ ["--island" as string]: subject.island.color }}>
      <TopBar back={back} />

      <section className="unit-banner" aria-label={region.name}>
        <div className="unit-text">
          <span className="unit-island">{subject.island.name}</span>
          <h1>{region.name}</h1>
          <span className="unit-progress">
            <span className="unit-meter" aria-hidden>
              <span style={{ width: `${(doneCount / region.nodes.length) * 100}%` }} />
            </span>
            {t("region.progress", { done: doneCount, total: region.nodes.length })}
          </span>
        </div>
        <span className="unit-guardian">
          <GuardianFace regionId={region.id} size="xxl" decorative />
        </span>
      </section>

      {CALM_REGIONS.has(region.id) && (
        <button type="button" className="btn breath-open" onClick={() => setBreathing(true)}>
          <Asset k="feel-calm" size="sm" decorative /> {t("breath.open", { name: SPECIES_NAMES[profile.companionSpecies] })}
        </button>
      )}
      {breathing && (
        <BreathingBreak {...companionOf(profile, progress)} petName={SPECIES_NAMES[profile.companionSpecies]} onClose={() => setBreathing(false)} />
      )}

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
      {status.conquered && (
        <button type="button" className="btn cert-open" onClick={() => navigate(`/certificate/${region.id}`)}>
          <Asset k="ui-trophy" size="sm" decorative /> {t("cert.open")}
        </button>
      )}

      <div className="trail" style={{ height }}>
        <svg className="trail-path" viewBox={`0 0 100 ${height}`} preserveAspectRatio="none" aria-hidden>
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
        <div className="trail-decos" aria-hidden>
          {region.nodes.map((node, i) => {
            const [x, y] = nodePoint(i);
            if (node.id === nextNodeId) return null; // chỗ đó dành cho thú đồng hành
            return (
              <span key={node.id} className="trail-deco" style={{ left: `${sideOf(x, i)}%`, top: y + 10, animationDelay: `${i * 0.4}s` }}>
                <Asset k={DECOS[i % DECOS.length]} size="lg" decorative />
              </span>
            );
          })}
        </div>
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
                  <>
                    <span className="node-start" aria-hidden>
                      {t("region.start")}
                    </span>
                    <span className={`trail-companion ${x >= 50 ? "left" : "right"}`}>
                      <Companion {...companionOf(profile, progress)} size="md" mood="wave" />
                    </span>
                  </>
                )}
                <button
                  type="button"
                  className={`node node-${node.kind} ${result?.completed ? "node-done" : ""} ${current ? "node-current" : ""}`}
                  disabled={!unlocked}
                  aria-label={unlocked ? node.title : `${node.title} — ${t("region.locked")}`}
                  onClick={(e) => irisTo(() => navigate(`/play/${region.id}/${node.id}`), e.currentTarget)}
                >
                  <span className="node-disc">
                    <span className="node-icon">
                      {!unlocked ? (
                        <Asset k="lock" size="lg" decorative />
                      ) : node.kind === "challenge" ? (
                        <GuardianFace regionId={region.id} size="lg" />
                      ) : (
                        <Asset k={NODE_ICON[node.kind]} size="lg" decorative />
                      )}
                    </span>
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
        {chestAt !== null && chestPos && (
          <TrailChest region={region} left={chestSide((chestPos[0][0] + chestPos[1][0]) / 2)} top={(chestPos[0][1] + chestPos[1][1]) / 2 + 20} />
        )}
      </div>
      {!storyDone && doneCount === 0 && !storySeen(profile.id, region.id) && (
        <RegionStory regionId={region.id} regionName={region.name} onDone={() => setStoryDone(true)} />
      )}
    </main>
  );
}
