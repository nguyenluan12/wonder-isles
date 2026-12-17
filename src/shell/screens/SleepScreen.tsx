import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import { Companion, SPECIES_NAMES } from "../components/Companion";
import { companionOf, useActive } from "../hooks";
import { Asset } from "../components/Asset";

export function SleepScreen() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { profile, progress } = useActive();
  return (
    <main className="screen screen-center night">
      <h1><Asset k="moon" size="lg" decorative /> {t("sleep.title")}</h1>
      <Companion {...companionOf(profile, progress)} size="lg" sleeping message={t("sleep.text", { species: SPECIES_NAMES[profile.companionSpecies] })} />
      <button type="button" className="btn" onClick={() => navigate("/map")}>
        {t("common.back")}
      </button>
    </main>
  );
}
