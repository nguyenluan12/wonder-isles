import { useState } from "react";
import { useTranslation } from "react-i18next";
import { BreathingBreak } from "../components/BreathingBreak";
import { useNavigate } from "react-router";
import { Companion, SPECIES_NAMES } from "../components/Companion";
import { companionOf, useActive } from "../hooks";
import { Asset } from "../components/Asset";
import { homeItem, ownedCount } from "../../core/home";

export function SleepScreen() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { profile, progress } = useActive();
  const hasBed = ownedCount(profile.ledger, "giuong") > 0;
  const [breathing, setBreathing] = useState(false);
  const pet = SPECIES_NAMES[profile.companionSpecies];
  return (
    <main className="screen screen-center night">
      <h1><Asset k="moon" size="lg" decorative /> {t("sleep.title")}</h1>
      {/* Bé đã mua giường cho thú → thú ngủ trên chính chiếc giường đó (nối khu nhà với giới hạn giờ chơi). */}
      {hasBed ? (
        <>
          <div className="sleep-bed">
            <span className="sleep-bed-art" aria-hidden>
              <Asset k={homeItem("giuong")!.asset} size="xxl" decorative />
            </span>
            <span className="sleep-bed-pet">
              <Companion {...companionOf(profile, progress)} size="lg" sleeping />
            </span>
          </div>
          <p className="bubble sleep-text">{t("sleep.inBed", { species: SPECIES_NAMES[profile.companionSpecies] })}</p>
        </>
      ) : (
        <Companion {...companionOf(profile, progress)} size="lg" sleeping message={t("sleep.text", { species: SPECIES_NAMES[profile.companionSpecies] })} />
      )}
      {/* Thở chậm trước khi ngủ — dịu lại sau giờ chơi, không phải thêm giờ chơi. */}
      <button type="button" className="btn breath-open" onClick={() => setBreathing(true)}>
        <Asset k="feel-calm" size="sm" decorative /> {t("breath.open", { name: pet })}
      </button>
      {breathing && <BreathingBreak {...companionOf(profile, progress)} petName={pet} onClose={() => setBreathing(false)} />}
      <button type="button" className="btn" onClick={() => navigate("/map")}>
        {t("common.back")}
      </button>
    </main>
  );
}
