import { AnimatePresence, motion } from "motion/react";
import { useTranslation } from "react-i18next";
import { bloomCount, FRUIT_SHELLS, ripeFruits, treeStage } from "../../../core/tree";
import { totalStars } from "../../../core/progression";
import { playSfx } from "../../../platform/sfx";
import { useGame } from "../../../state/GameProvider";
import { useActive } from "../../hooks";
import { Asset } from "../Asset";

const CANOPY = [0, 30, 44, 58, 72];
const TRUNK = [0, 34, 52, 64, 76];
const GROUND = 200;
const GOLDEN = 2.39996;

/** Vị trí thứ i trên tán cây (xoắn ốc vàng — rải đều, cố định). */
function onCanopy(i: number, r: number, cy: number) {
  const d = r * 0.78 * Math.sqrt((i + 0.5) / 12);
  return { x: 100 + d * Math.cos(i * GOLDEN), y: cy + d * Math.sin(i * GOLDEN) * 0.85 };
}

/** Cây Tri Thức: lớn theo sao, nở hoa theo kỹ năng thành thạo, ra quả sau mỗi lượt học. */
export function KnowledgeTree() {
  const { t } = useTranslation();
  const { profile, progress } = useActive();
  const pick = useGame((s) => s.harvestFruit);
  const stars = totalStars(progress.nodes);
  const stage = treeStage(stars);
  const blooms = Math.min(bloomCount(progress.skills), 12);
  const fruits = ripeFruits(profile.ledger);
  const r = CANOPY[stage - 1];
  const cy = GROUND - TRUNK[stage - 1] - r * 0.6;
  const fruitSpots = [3, 7, 10].map((i) => onCanopy(i, r, cy));
  // Khung nhìn ôm sát ngọn cây (cây nhỏ không để trống phía trên).
  const top = Math.max(0, Math.floor(stage === 1 ? GROUND - 80 : cy - r - 14));
  const height = 220 - top;

  return (
    <section className="tree-card" aria-label={t("home.treeTitle")}>
      <h2>
        <Asset k="deco-tree" size="sm" decorative /> {t("home.treeTitle")}
      </h2>
      <div className="tree-stage" data-stage={stage}>
        <svg viewBox={`0 ${top} 200 ${height}`} role="img" aria-label={t("home.treeLabel", { blooms, fruits: fruits.length })}>
          <defs>
            <radialGradient id="kt-leaf" cx="40%" cy="35%" r="70%">
              <stop offset="0" stopColor="#86efac" />
              <stop offset="1" stopColor="#16a34a" />
            </radialGradient>
          </defs>
          <ellipse cx="100" cy={GROUND + 6} rx="70" ry="12" fill="#a16207" opacity="0.35" />
          {stage === 1 ? (
            <g className="kt-sprout">
              <path d={`M100 ${GROUND} C100 ${GROUND - 20} 100 ${GROUND - 26} 100 ${GROUND - 34}`} stroke="#15803d" strokeWidth="5" fill="none" strokeLinecap="round" />
              <path d={`M100 ${GROUND - 30} C86 ${GROUND - 44} 72 ${GROUND - 36} 74 ${GROUND - 28} C82 ${GROUND - 24} 94 ${GROUND - 26} 100 ${GROUND - 30}Z`} fill="url(#kt-leaf)" />
              <path d={`M100 ${GROUND - 34} C112 ${GROUND - 52} 128 ${GROUND - 46} 126 ${GROUND - 38} C118 ${GROUND - 32} 106 ${GROUND - 32} 100 ${GROUND - 34}Z`} fill="url(#kt-leaf)" />
            </g>
          ) : (
            <g className="kt-tree">
              <path
                d={`M92 ${GROUND} C94 ${GROUND - TRUNK[stage - 1] * 0.5} 90 ${cy + 10} 96 ${cy} L104 ${cy} C110 ${cy + 10} 106 ${GROUND - TRUNK[stage - 1] * 0.5} 108 ${GROUND} Z`}
                fill="#92400e"
              />
              <circle cx={100 - r * 0.55} cy={cy + r * 0.2} r={r * 0.62} fill="url(#kt-leaf)" />
              <circle cx={100 + r * 0.55} cy={cy + r * 0.2} r={r * 0.62} fill="url(#kt-leaf)" />
              <circle cx="100" cy={cy - r * 0.15} r={r * 0.75} fill="url(#kt-leaf)" />
              <ellipse cx={100 - r * 0.3} cy={cy - r * 0.45} rx={r * 0.25} ry={r * 0.12} fill="#ffffff55" />
              {Array.from({ length: blooms }, (_, i) => {
                const p = onCanopy(i + 13, r, cy);
                return (
                  <g key={i} className="kt-bloom" transform={`translate(${p.x} ${p.y})`}>
                    {[0, 72, 144, 216, 288].map((a) => (
                      <circle key={a} cx={Math.cos((a * Math.PI) / 180) * 3.6} cy={Math.sin((a * Math.PI) / 180) * 3.6} r="3" fill={i % 2 ? "#f9a8d4" : "#fde68a"} />
                    ))}
                    <circle r="2.4" fill={i % 2 ? "#db2777" : "#f59e0b"} />
                  </g>
                );
              })}
            </g>
          )}
        </svg>
        <AnimatePresence>
          {stage > 1 &&
            fruits.map((id, i) => (
              <motion.button
                key={id}
                type="button"
                className="kt-fruit"
                style={{ left: `${(fruitSpots[i].x / 200) * 100}%`, top: `${((fruitSpots[i].y - top) / height) * 100}%` }}
                aria-label={t("home.pickFruit", { count: FRUIT_SHELLS })}
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                exit={{ y: 60, opacity: 0, transition: { duration: 0.5 } }}
                onClick={() => {
                  playSfx("coin");
                  void pick(id);
                }}
              >
                <Asset k="kt-apple" size="md" decorative />
              </motion.button>
            ))}
        </AnimatePresence>
      </div>
      <p className="tree-text">
        {stage === 1 ? t("home.treeSprout") : fruits.length > 0 ? t("home.treeFruits", { count: fruits.length }) : t("home.treeGrow")}
      </p>
    </section>
  );
}
