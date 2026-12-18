import { motion, useReducedMotion } from "motion/react";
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
import { assignmentStatus, suggestNext } from "../suggest";
import { dayPart } from "../daypart";
import { GoalCard } from "../components/home/GoalCard";
import { homeItem, houseLevel, levelDef } from "../../core/home";
import { vehicleDef } from "../../core/vehicles";
import { playSfx } from "../../platform/sfx";
import { companionOf, islandPath, regionStatus, regionsForTier, getSubjects, useActive, useMediaQuery } from "../hooks";
import { HOME_ID, islandLayout } from "./mapLayout";

export function MapScreen() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { profile, progress } = useActive();
  const sleeping = useGame(isSleeping);
  const signOut = useGame((s) => s.signOut);
  const companion = companionOf(profile, progress);
  const [muted, setMutedState] = useState(isMuted);
  const [music, setMusicState] = useState(isMusicOn);
  const vehicle = vehicleDef(profile.home.vehicle);
  const still = useReducedMotion() ?? false;
  const [travel, setTravel] = useState<{ x: number; y: number; to: string } | null>(null);
  /** Có xe thì thú lái xe tới đảo rồi mới vào; không có xe (hoặc giảm chuyển động) thì vào luôn. */
  const go = (to: string, x: number, y: number) => {
    if (!vehicle || still) return navigate(to);
    if (travel) return;
    playSfx("tap");
    setTravel({ x, y, to });
  };
  const portrait = useMediaQuery("(max-width: 520px) and (orientation: portrait)");
  const visibleSubjects = getSubjects().filter((s) => regionsForTier(s, profile.tier).length > 0);
  const layout = islandLayout(
    Object.fromEntries([...visibleSubjects.map((s) => [s.island.id, s.island.mapPosition]), [HOME_ID, { x: 84, y: 66 }]]),
    portrait,
  );
  const settings = useGame((s) => s.settings);
  const suggestion = suggestNext(getSubjects(), profile.tier, progress, Date.now(), settings.assignedRegion);
  const assigned = assignmentStatus(getSubjects(), profile.tier, progress, settings.assignedRegion);
  const assignedSubject = assigned && !assigned.conquered ? getSubjects().find((s) => s.regions.some((r) => r.id === assigned.regionId))?.id : undefined;
  const suggestionText =
    suggestion.kind === "node" && suggestion.assigned
      ? t("map.suggestAssigned", { name: profile.name, region: assigned?.regionName ?? suggestion.regionName }) +
        (settings.assignedNote ? ` ${t("map.assignedNote", { note: settings.assignedNote })}` : "")
      : suggestion.kind === "patrol"
      ? t("map.suggestPatrol", { name: profile.name, region: suggestion.regionName })
      : suggestion.kind === "node"
        ? t("map.suggestNode", { name: profile.name, node: suggestion.nodeTitle, region: suggestion.regionName })
        : t("map.suggestDone", { name: profile.name });
  // Nối việc học với món bé đang để dành (heo đất).
  const goal = profile.home.goal ? homeItem(profile.home.goal) : undefined;
  const goalMissing = goal ? goal.price - profile.shells : 0;
  const part = dayPart(new Date());
  const nudge =
    (goal && goalMissing > 0 && suggestion.kind !== "done" ? ` ${t("map.goalNudge", { count: goalMissing, name: goal.name })}` : "") +
    (part === "night" ? ` ${t("map.lateNudge")}` : "");

  return (
    <main className="screen sea map-screen" data-daypart={part}>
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
        <span className="sky-tint" aria-hidden>
          {part === "night" && (
            <>
              <span className="sky-moon" />
              {[8, 22, 37, 55, 68, 81, 92, 15, 47, 74].map((x, i) => (
                <span key={x} className="sky-star" style={{ left: `${x}%`, top: `${4 + ((i * 17) % 38)}%`, animationDelay: `${(i % 5) * 0.6}s` }} />
              ))}
            </>
          )}
          {(part === "evening" || part === "morning") && <span className="sky-sun" />}
        </span>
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
              style={{ left: `${layout[subject.island.id]!.x}%`, top: `${layout[subject.island.id]!.y}%` }}
              initial={{ scale: 0.6, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              transition={{ type: "spring", stiffness: 180, damping: 14, delay: 0.08 * index }}
              whileHover={{ y: -6 }}
              whileTap={{ scale: 0.94 }}
              onClick={() => go(islandPath(subject, profile.tier), layout[subject.island.id]!.x, layout[subject.island.id]!.y)}
            >
              <IslandArt color={subject.island.color} icon={subject.island.icon} conquered={status.conquered} foggy={status.foggy} />
              {assignedSubject === subject.id && (
                <span className="island-pin" title={t("map.assigned")}>
                  <Asset k="pin" size="md" decorative />
                  <span className="sr-only">{t("map.assigned")}</span>
                </span>
              )}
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
          style={{ left: `${layout[HOME_ID]!.x}%`, top: `${layout[HOME_ID]!.y}%` }}
          initial={{ scale: 0.6, opacity: 0, y: 20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          transition={{ type: "spring", stiffness: 180, damping: 14, delay: 0.3 }}
          whileHover={{ y: -6 }}
          whileTap={{ scale: 0.94 }}
          onClick={() => go("/home", layout[HOME_ID]!.x, layout[HOME_ID]!.y)}
        >
          <IslandArt color="#f59e0b" icon={levelDef(houseLevel(profile.ledger)).asset} conquered={false} foggy={false} />
          <span className="island-name">{t("home.island")}</span>
        </motion.button>
        {vehicle && (
          <motion.div
            className="map-vehicle"
            aria-hidden
            initial={false}
            animate={travel ? { left: `${travel.x}%`, top: `${travel.y}%`, scale: 1.25 } : { left: "90%", top: "88%", scale: 1 }}
            transition={{ duration: travel ? 0.75 : 0, ease: "easeInOut" }}
            onAnimationComplete={() => travel && navigate(travel.to)}
          >
            <Asset k={vehicle.asset} size="lg" decorative />
          </motion.div>
        )}
      </div>

      <GoalCard compact />

      <div className="map-companion">
        <Companion {...companion} sleeping={sleeping} mood="wave" message={sleeping ? t("sleep.title") : suggestionText + nudge} />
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
