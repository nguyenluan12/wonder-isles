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
import { Companion, SPECIES_NAMES } from "../components/Companion";
import { TopBar } from "../components/TopBar";
import { useAutoSpeak } from "../hooks";
import { Asset } from "../components/Asset";

const AGES = [4, 5, 6, 7, 8, 9, 10, 11];
const EGG_COLORS: Record<CompanionSpecies, string> = { "rong-lua": "#fb7185", "cu-meo": "#fbbf24", "rua-bien": "#34d399" };
export const HATCH_MS = 1800;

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

  useEffect(() => {
    if (step !== "hatch") return;
    const id = setTimeout(() => {
      setHatched(true);
      playSfx("hatch");
    }, HATCH_MS);
    return () => clearTimeout(id);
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
              {COMPANION_SPECIES.map((s) => (
                <button
                  type="button"
                  key={s}
                  className="egg"
                  style={{ background: EGG_COLORS[s] }}
                  aria-label={SPECIES_NAMES[s]}
                  onClick={() => {
                    setSpecies(s);
                    setStep("hatch");
                  }}
                >
                  <Asset k="egg" size="xxl" decorative />
                </button>
              ))}
            </div>
          </div>
        )}

        {step === "hatch" && species && (
          <div className="stack">
            {!hatched ? (
              <>
                <motion.div
                  className="egg egg-big"
                  style={{ background: EGG_COLORS[species] }}
                  animate={{ rotate: [0, -12, 12, -12, 12, 0] }}
                  transition={{ duration: 0.8, repeat: Infinity }}
                >
                  <Asset k="egg" size="xxl" decorative />
                </motion.div>
                <h2>{t("create.hatching")}</h2>
              </>
            ) : (
              <>
                <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring" }}>
                  <Companion species={species} stage={1} size="lg" message={greeting} />
                </motion.div>
                <button type="button" className="btn btn-primary" onClick={() => setStep("placement")}>
                  {t("create.start")} <Asset k="ui-rocket" size="md" decorative />
                </button>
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
