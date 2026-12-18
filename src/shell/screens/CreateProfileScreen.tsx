import { motion } from "motion/react";
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import type { Tier } from "../../content/types";
import { COMPANION_SPECIES, type CompanionSpecies } from "../../core/companion";
import { PLACEMENT_LENGTH } from "../../core/placement";
import { playSfx } from "../../platform/sfx";
import { tierForAge } from "../../core/tier";
import { generateMath } from "../../subjects/math/generator";
import { PlacementQuiz } from "../play/PlacementQuiz";
import { useGame } from "../../state/GameProvider";
import { Burst } from "../components/Burst";
import { Companion, SPECIES_NAMES } from "../components/Companion";
import { EggArt, type EggPhase } from "../components/EggArt";
import { TopBar } from "../components/TopBar";
import { useAutoSpeak } from "../hooks";
import { Asset } from "../components/Asset";

const AGES = [4, 5, 6, 7, 8, 9, 10, 11];
const EGG_COLORS: Record<CompanionSpecies, string> = {
  "rong-lua": "#34d399", "cu-meo": "#f59e0b", "rua-bien": "#38bdf8",
  "tho-ngoc": "#c4b5fd", "gau-truc": "#a3e635", "cao-nho": "#fb923c", "chim-canh-cut": "#60a5fa",
};
export const HATCH_MS = 2200;

type Step = "name" | "age" | "egg" | "hatch" | "placement";

export function CreateProfileScreen() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const createProfile = useGame((s) => s.createProfile);
  const [step, setStep] = useState<Step>("name");
  const [name, setName] = useState("");
  const [age, setAge] = useState<number | null>(null);
  const [species, setSpecies] = useState<CompanionSpecies | null>(null);
  const [hatched, setHatched] = useState(false);

  // Nở trứng: lắc → nứt → bật nắp → thú nhảy ra (tổng HATCH_MS).
  const [hatchPhase, setHatchPhase] = useState<EggPhase>("wobble");
  useEffect(() => {
    if (step !== "hatch") return;
    setHatchPhase("wobble");
    const timers = [
      setTimeout(() => setHatchPhase("crack"), HATCH_MS * 0.45),
      setTimeout(() => setHatchPhase("open"), HATCH_MS * 0.8),
      setTimeout(() => {
        setHatched(true);
        playSfx("hatch");
      }, HATCH_MS),
    ];
    return () => timers.forEach(clearTimeout);
  }, [step]);

  const greeting = species ? t("create.hatched", { name: name.trim(), species: SPECIES_NAMES[species] }) : "";
  useAutoSpeak(hatched ? greeting : null, "vi-VN", hatched);

  const ageTier = tierForAge(age ?? 6);
  const placementItems = useMemo(
    () =>
      Array.from({ length: PLACEMENT_LENGTH }, (_, i) =>
        generateMath({ skillId: i % 2 ? "math.sub" : "math.add", tier: ageTier, difficulty: 3, count: 1, seed: Date.now() + i })[0],
      ),
    [ageTier],
  );

  const finish = async (tier: Tier) => {
    if (!age || !species) return;
    await createProfile({ name, age, species, tier });
    navigate("/map");
  };

  return (
    <main className="screen sea">
      <TopBar back="/" />
      <div className="screen-center">
        {step === "name" && (
          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault();
              if (name.trim()) setStep("age");
            }}
          >
            <h2>{t("create.nameTitle")}</h2>
            <input
              className="big-input"
              value={name}
              maxLength={20}
              autoFocus
              placeholder={t("create.namePlaceholder")}
              aria-label={t("create.namePlaceholder")}
              onChange={(e) => setName(e.target.value)}
            />
            <button type="submit" className="btn btn-primary" disabled={!name.trim()}>
              {t("common.next")} ▶
            </button>
          </form>
        )}

        {step === "age" && (
          <div className="stack">
            <h2>{t("create.ageTitle")}</h2>
            <div className="age-grid">
              {AGES.map((a) => (
                <button
                  type="button"
                  key={a}
                  className="btn btn-age"
                  onClick={() => {
                    setAge(a);
                    setStep("egg");
                  }}
                >
                  {t("create.age", { age: a })}
                </button>
              ))}
            </div>
          </div>
        )}

        {step === "egg" && (
          <div className="stack">
            <h2>{t("create.eggTitle")}</h2>
            <div className="egg-grid">
              {COMPANION_SPECIES.map((s, i) => (
                <motion.button
                  type="button"
                  key={s}
                  className="egg-choice"
                  aria-label={SPECIES_NAMES[s]}
                  initial={{ y: 40, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ type: "spring", delay: i * 0.12 }}
                  whileHover={{ y: -10, rotate: [0, -6, 6, 0] }}
                  whileTap={{ scale: 0.92 }}
                  onClick={() => {
                    setSpecies(s);
                    setStep("hatch");
                  }}
                >
                  <EggArt color={EGG_COLORS[s]} />
                </motion.button>
              ))}
            </div>
          </div>
        )}

        {step === "hatch" && species && (
          <div className="stack hatch-stage">
            {!hatched ? (
              <>
                <div className="egg-big">
                  <EggArt color={EGG_COLORS[species]} phase={hatchPhase} />
                </div>
                <h2>{t("create.hatching")}</h2>
              </>
            ) : (
              <>
                <Burst trigger="hatch" count={30} spread={180} />
                <motion.div initial={{ scale: 0, y: 40 }} animate={{ scale: 1, y: 0 }} transition={{ type: "spring", stiffness: 260, damping: 12 }}>
                  <Companion species={species} stage={1} size="lg" mood="cheer" message={greeting} />
                </motion.div>
                <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }}>
                  <button type="button" className="btn btn-primary" onClick={() => setStep("placement")}>
                    {t("create.start")} <Asset k="ui-rocket" size="md" decorative />
                  </button>
                </motion.div>
              </>
            )}
          </div>
        )}

        {step === "placement" && species && (
          <>
            <Companion species={species} stage={1} message={t("placement.intro")} />
            <PlacementQuiz items={placementItems} ageTier={ageTier} onDone={(tier) => void finish(tier)} />
          </>
        )}
      </div>
    </main>
  );
}
