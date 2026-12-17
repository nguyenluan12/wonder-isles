import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import { totalStars } from "../../core/progression";
import { useGame } from "../../state/GameProvider";
import { isSleeping } from "../../state/gameStore";
import { Asset } from "../components/Asset";
import { Companion } from "../components/Companion";
import { Counter, TopBar } from "../components/TopBar";
import { companionOf, regionStatus, SUBJECTS, useActive } from "../hooks";

export function MapScreen() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { profile, progress } = useActive();
  const sleeping = useGame(isSleeping);
  const signOut = useGame((s) => s.signOut);
  const companion = companionOf(profile, progress);

  return (
    <main className="screen sea map-screen">
      <TopBar>
        <Counter icon="⭐" value={totalStars(progress.nodes)} label={t("common.stars")} />
        <Counter icon="🐚" value={profile.shells} label={t("common.shells")} />
        <button type="button" className="icon-btn" aria-label={t("map.home")} onClick={() => navigate("/home")}>
          🏠
        </button>
        <button type="button" className="icon-btn" aria-label={t("map.shop")} onClick={() => navigate("/shop")}>
          🛍️
        </button>
        <button
          type="button"
          className="icon-btn"
          aria-label={t("map.switch")}
          onClick={() => {
            signOut();
            navigate("/");
          }}
        >
          👥
        </button>
      </TopBar>

      <div className="map">
        <span className="decor" aria-hidden style={{ left: "12%", top: "8%" }}>☁️</span>
        <span className="decor" aria-hidden style={{ left: "78%", top: "62%" }}>☁️</span>
        <span className="decor decor-wave" aria-hidden style={{ left: "30%", top: "30%" }}>🌊</span>
        <span className="decor decor-wave" aria-hidden style={{ left: "82%", top: "88%" }}>🌊</span>
        <span className="decor decor-boat" aria-hidden style={{ left: "40%", top: "50%" }}>⛵</span>
        <span className="decor" aria-hidden style={{ left: "10%", top: "88%" }}>🐬</span>
        {SUBJECTS.map((subject) => {
          const region = subject.regions[0];
          const status = regionStatus(region, progress);
          return (
            <button
              type="button"
              key={subject.id}
              className={`island ${status.foggy ? "island-foggy" : ""}`}
              style={{ left: `${subject.island.mapPosition.x}%`, top: `${subject.island.mapPosition.y}%`, background: subject.island.color }}
              onClick={() => navigate(`/region/${region.id}`)}
            >
              <Asset k={subject.island.icon} size="xl" />
              <span className="island-name">{subject.island.name}</span>
              {status.conquered && !status.foggy && <span className="island-badge" title={t("map.lit")}>🗼</span>}
              {status.foggy && <span className="island-badge" title={t("map.foggy")}>🌫️</span>}
            </button>
          );
        })}
      </div>

      <div className="map-companion">
        <Companion {...companion} sleeping={sleeping} message={sleeping ? t("sleep.title") : t("map.hello", { name: profile.name })} />
      </div>
    </main>
  );
}
