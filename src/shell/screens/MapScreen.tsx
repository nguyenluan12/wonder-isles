import { motion } from "motion/react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import { totalStars } from "../../core/progression";
import { isMusicOn, setMusicOn } from "../../platform/music";
import { isMuted, setMuted } from "../../platform/sfx";
import { useGame } from "../../state/GameProvider";
import { isSleeping } from "../../state/gameStore";
import { Asset } from "../components/Asset";
import { IslandArt } from "../components/IslandArt";
import { SeaBackground } from "../components/SeaBackground";
import { Companion } from "../components/Companion";
import { Counter, TopBar } from "../components/TopBar";
import { suggestNext } from "../suggest";
import { GoalCard } from "../components/home/GoalCard";
import { houseLevel, levelDef } from "../../core/home";
import { companionOf, islandPath, regionStatus, regionsForTier, getSubjects, useActive } from "../hooks";

export function MapScreen() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { profile, progress } = useActive();
  const sleeping = useGame(isSleeping);
  const signOut = useGame((s) => s.signOut);
  const companion = companionOf(profile, progress);
  const [muted, setMutedState] = useState(isMuted);
  const [music, setMusicState] = useState(isMusicOn);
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
        <button
          type="button"
          className={`icon-btn ${music ? "" : "icon-off"}`}
          aria-label={music ? t("map.musicOff") : t("map.musicOn")}
          onClick={() => {
            setMusicOn(!music);
            setMusicState(!music);
          }}
        >
          <Asset k="ui-music" size="md" decorative />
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
        <SeaBackground />
        {getSubjects().map((subject, index) => {
          const regions = regionsForTier(subject, profile.tier);
          if (regions.length === 0) return null;
          const statuses = regions.map((r) => regionStatus(r, progress));
          const status = { conquered: statuses.every((x) => x.conquered), foggy: statuses.some((x) => x.foggy) };
          return (
            <motion.button
              type="button"
              key={subject.id}
              className="island"
              style={{ left: `${subject.island.mapPosition.x}%`, top: `${subject.island.mapPosition.y}%` }}
              initial={{ scale: 0.6, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              transition={{ type: "spring", stiffness: 180, damping: 14, delay: 0.08 * index }}
              whileHover={{ y: -6 }}
              whileTap={{ scale: 0.94 }}
              onClick={() => navigate(islandPath(subject, profile.tier))}
            >
              <IslandArt color={subject.island.color} icon={subject.island.icon} conquered={status.conquered} foggy={status.foggy} />
              <span className="island-name">
                {status.foggy ? <Asset k="fog" size="sm" decorative /> : status.conquered ? <Asset k="lighthouse" size="sm" decorative /> : null}
                {subject.island.name}
                {(status.foggy || status.conquered) && <span className="sr-only">{status.foggy ? t("map.foggy") : t("map.lit")}</span>}
              </span>
            </motion.button>
          );
        })}
        <motion.button
          type="button"
          className="island island-home"
          style={{ left: "84%", top: "66%" }}
          initial={{ scale: 0.6, opacity: 0, y: 20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          transition={{ type: "spring", stiffness: 180, damping: 14, delay: 0.3 }}
          whileHover={{ y: -6 }}
          whileTap={{ scale: 0.94 }}
          onClick={() => navigate("/home")}
        >
          <IslandArt color="#f59e0b" icon={levelDef(houseLevel(profile.ledger)).asset} conquered={false} foggy={false} />
          <span className="island-name">{t("home.island")}</span>
        </motion.button>
      </div>

      <GoalCard compact />

      <div className="map-companion">
        <Companion {...companion} sleeping={sleeping} mood="wave" message={sleeping ? t("sleep.title") : suggestionText} />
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
