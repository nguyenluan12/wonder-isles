import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import { totalStars } from "../../core/progression";
import { isMuted, setMuted } from "../../platform/sfx";
import { useGame } from "../../state/GameProvider";
import { isSleeping } from "../../state/gameStore";
import { Asset } from "../components/Asset";
import { Companion } from "../components/Companion";
import { Counter, TopBar } from "../components/TopBar";
import { suggestNext } from "../suggest";
import { companionOf, islandPath, regionStatus, regionsForTier, getSubjects, useActive } from "../hooks";

export function MapScreen() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { profile, progress } = useActive();
  const sleeping = useGame(isSleeping);
  const signOut = useGame((s) => s.signOut);
  const companion = companionOf(profile, progress);
  const [muted, setMutedState] = useState(isMuted);
  const suggestion = suggestNext(getSubjects(), profile.tier, progress, Date.now());
  const suggestionText =
    suggestion.kind === "patrol"
      ? t("map.suggestPatrol", { name: profile.name, region: suggestion.regionName })
      : suggestion.kind === "node"
        ? t("map.suggestNode", { name: profile.name, node: suggestion.nodeTitle, region: suggestion.regionName })
        : t("map.suggestDone", { name: profile.name });

  return (
    <main className="screen sea map-screen">
      <TopBar>
        <Counter icon="star" value={totalStars(progress.nodes)} label={t("common.stars")} />
        <Counter icon="shell" value={profile.shells} label={t("common.shells")} />
        <button
          type="button"
          className="icon-btn"
          aria-label={muted ? t("map.soundOn") : t("map.soundOff")}
          onClick={() => {
            setMuted(!muted);
            setMutedState(!muted);
          }}
        >
          <Asset k={muted ? "ui-mute" : "speaker"} size="md" decorative />
        </button>
        <button type="button" className="icon-btn" aria-label={t("map.badges")} onClick={() => navigate("/badges")}>
          <Asset k="ui-badges" size="md" decorative />
        </button>
        <button type="button" className="icon-btn" aria-label={t("map.home")} onClick={() => navigate("/home")}>
          <Asset k="ui-home" size="md" decorative />
        </button>
        <button type="button" className="icon-btn" aria-label={t("map.shop")} onClick={() => navigate("/shop")}>
          <Asset k="ui-shop" size="md" decorative />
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
          <Asset k="ui-switch" size="md" decorative />
        </button>
      </TopBar>

      <div className="map">
        <span className="decor" aria-hidden style={{ left: "12%", top: "8%" }}><Asset k="ui-cloud" size="lg" decorative /></span>
        <span className="decor" aria-hidden style={{ left: "78%", top: "62%" }}><Asset k="ui-cloud" size="lg" decorative /></span>
        <span className="decor decor-wave" aria-hidden style={{ left: "30%", top: "30%" }}><Asset k="water" size="lg" decorative /></span>
        <span className="decor decor-wave" aria-hidden style={{ left: "82%", top: "88%" }}><Asset k="water" size="lg" decorative /></span>
        <span className="decor decor-boat" aria-hidden style={{ left: "40%", top: "50%" }}><Asset k="boat" size="lg" decorative /></span>
        <span className="decor" aria-hidden style={{ left: "10%", top: "88%" }}><Asset k="ui-dolphin" size="lg" decorative /></span>
        {getSubjects().map((subject) => {
          const regions = regionsForTier(subject, profile.tier);
          if (regions.length === 0) return null;
          const statuses = regions.map((r) => regionStatus(r, progress));
          const status = { conquered: statuses.every((x) => x.conquered), foggy: statuses.some((x) => x.foggy) };
          return (
            <button
              type="button"
              key={subject.id}
              className={`island ${status.foggy ? "island-foggy" : ""}`}
              style={{ left: `${subject.island.mapPosition.x}%`, top: `${subject.island.mapPosition.y}%`, background: subject.island.color }}
              onClick={() => navigate(islandPath(subject, profile.tier))}
            >
              <Asset k={subject.island.icon} size="xl" />
              <span className="island-name">{subject.island.name}</span>
              {status.conquered && !status.foggy && <span className="island-badge" title={t("map.lit")}><Asset k="lighthouse" size="lg" decorative /></span>}
              {status.foggy && <span className="island-badge" title={t("map.foggy")}><Asset k="fog" size="lg" decorative /></span>}
            </button>
          );
        })}
      </div>

      <div className="map-companion">
        <Companion {...companion} sleeping={sleeping} message={sleeping ? t("sleep.title") : suggestionText} />
        {!sleeping && suggestion.kind !== "done" && (
          <button
            type="button"
            className="btn btn-primary map-go"
            onClick={() =>
              navigate(suggestion.kind === "patrol" ? `/patrol/${suggestion.regionId}` : `/play/${suggestion.regionId}/${suggestion.nodeId}`)
            }
          >
            {t("map.go")} ▶
          </button>
        )}
      </div>
    </main>
  );
}
