import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import {
  houseLevel,
  levelDef,
  ROOMS,
  isOutdoor,
  roomDef,
  roomOpen,
  unlockedRooms,
  upgradeStatus,
  visibleLayout,
  WELCOME_GIFT,
  homeItem,
  type HomeItem,
  type HouseLevelDef,
} from "../../core/home";
import { earnedBadges } from "../../core/badges";
import { totalStars } from "../../core/progression";
import { playSfx } from "../../platform/sfx";
import { useGame } from "../../state/GameProvider";
import { isHomeResting, isSleeping } from "../../state/gameStore";
import { SleepScreen } from "./SleepScreen";
import { Asset } from "../components/Asset";
import { Companion } from "../components/Companion";
import { GoalCard } from "../components/home/GoalCard";
import { RoomScene } from "../components/home/RoomScene";
import { GuardianVisit } from "../components/home/GuardianVisit";
import { ItemBankGate } from "../components/ItemBankGate";
import { KnowledgeTree } from "../components/home/KnowledgeTree";
import { GarageCard } from "../components/home/GarageCard";
import { ClassHomesCard } from "../components/home/ClassHomesCard";
import { visitorFor } from "../../core/visits";
import { dateKey } from "../../core/playtime";
import { Counter, TopBar } from "../components/TopBar";
import { badgeInputOf, companionOf, findRegion, useActive, useAutoSpeak } from "../hooks";

/** Hết giờ chơi trong ngày thì khu nhà cũng nghỉ (giới hạn của phụ huynh tính cả thời gian ở nhà). */
export function HomeScreen() {
  const sleepingNow = useGame(isSleeping);
  const restingNow = useGame(isHomeResting);
  // Chụp trạng thái lúc vào màn: đang trang trí dở thì không bị đuổi ra giữa chừng.
  const [blocked] = useState(sleepingNow ? "sleep" : restingNow ? "rest" : null);
  return blocked === "sleep" ? <SleepScreen /> : blocked === "rest" ? <HomeRest /> : <Home />;
}

/** Hết thời gian ở khu nhà hôm nay (phụ huynh đặt): thú mời bé quay lại các đảo học. */
export function HomeRest() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { profile, progress } = useActive();
  return (
    <main className="screen screen-center home-rest">
      <h1>
        <Asset k={levelDef(houseLevel(profile.ledger)).asset} size="lg" decorative /> {t("home.restTitle")}
      </h1>
      <Companion {...companionOf(profile, progress)} size="lg" mood="wave" message={t("home.restText")} />
      <button type="button" className="btn btn-primary" onClick={() => navigate("/map")}>
        {t("home.restGo")}
      </button>
    </main>
  );
}

function Home() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { profile, progress } = useActive();
  const upgrade = useGame((s) => s.upgradeHouse);
  const finishIntro = useGame((s) => s.finishHomeIntro);
  const [built, setBuilt] = useState<HouseLevelDef | null>(null);
  const claim = useGame((s) => s.claimHomeAwards);
  const [awards, setAwards] = useState<HomeItem[]>([]);
  const seenIntro = profile.home.seenIntro;

  // Đồ thành tích "đến nhà" khi bé ghé thăm (sau cảnh mở đầu).
  useEffect(() => {
    if (!seenIntro) return;
    let alive = true;
    void claim(earnedBadges(badgeInputOf(profile, progress))).then((got) => {
      if (alive && got.length) {
        playSfx("star");
        setAwards(got);
      }
    });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seenIntro]);

  const level = houseLevel(profile.ledger);
  const house = levelDef(level);
  const status = upgradeStatus(level, {
    stars: totalStars(progress.nodes),
    regions: Object.keys(progress.regions).length,
    shells: profile.shells,
  });
  const indoor = ROOMS.filter((r) => !isOutdoor(r.id));
  const garden = roomDef("garden")!;
  const playground = roomDef("playground")!;
  const pond = roomDef("pond")!;
  const conquered = Object.keys(progress.regions);
  const companion = companionOf(profile, progress);
  useAutoSpeak(profile.tier === "mam" && seenIntro ? t("home.tip") : null, "vi-VN", seenIntro);
  const visitor = visitorFor(Object.keys(progress.regions), dateKey(Date.now()));

  const build = async () => {
    if (!status) return;
    const next = status.next;
    if (await upgrade()) {
      playSfx("star");
      setBuilt(next);
    }
  };

  return (
    <main className="screen home-screen">
      <TopBar back="/map" title={t("home.title", { name: profile.name })}>
        <Counter icon="shell" value={profile.shells} label={t("common.shells")} />
      </TopBar>

      <section className="home-island" aria-label={t("home.island")}>
        <div className={`dollhouse lv-${level}`}>
          <div className="dh-roof">
            <Asset k={house.asset} size="lg" decorative />
            <span className="dh-name">{house.name}</span>
          </div>
          <div className="dh-rooms">
            {indoor.map((room) => {
              const open = room.level <= level;
              const layout = visibleLayout(profile.home, profile.ledger, room.id);
              return open ? (
                <button
                  key={room.id}
                  type="button"
                  className="dh-room"
                  aria-label={`${t("home.enter", { room: room.name })} · ${t("home.items", { count: Object.keys(layout).length })}`}
                  onClick={() => navigate(`/home/${room.id}`)}
                >
                  <RoomScene room={room} layout={layout} wall={profile.home.rooms[room.id]?.wall} floor={profile.home.rooms[room.id]?.floor} mini />
                  <span className="dh-label">{room.name}</span>
                </button>
              ) : (
                <div key={room.id} className="dh-room dh-locked" aria-label={`${room.name} · ${t("home.lockedRoom", { house: levelDef(room.level).name })}`}>
                  <Asset k="ui-lock" size="lg" decorative />
                  <span className="dh-label">{room.name}</span>
                  <span className="dh-need">{t("home.lockedRoom", { house: levelDef(room.level).name })}</span>
                </div>
              );
            })}
          </div>
        </div>
        <div className="dh-garden-wrap">
        <button
          type="button"
          className="dh-garden"
          aria-label={`${t("home.enter", { room: garden.name })} · ${t("home.items", { count: Object.keys(visibleLayout(profile.home, profile.ledger, "garden")).length })}`}
          onClick={() => navigate("/home/garden")}
        >
          <RoomScene room={garden} layout={visibleLayout(profile.home, profile.ledger, "garden")} mini />
          <span className="dh-label">{garden.name}</span>
        </button>
        {visitor && (
          <ItemBankGate fallback={null}>
            <GuardianVisit regionId={visitor} tier={profile.tier} />
          </ItemBankGate>
        )}
        </div>
        {[playground, pond].map((area) => {
          const layout = visibleLayout(profile.home, profile.ledger, area.id);
          if (roomOpen(area, level, conquered))
            return (
              <button
                key={area.id}
                type="button"
                className={`dh-garden dh-extra dh-${area.id}`}
                aria-label={`${t("home.enter", { room: area.name })} · ${t("home.items", { count: Object.keys(layout).length })}`}
                onClick={() => navigate(`/home/${area.id}`)}
              >
                <RoomScene room={area} layout={layout} mini />
                <span className="dh-label">{area.name}</span>
              </button>
            );
          const need = area.region
            ? t("home.lockedRegion", { region: findRegion(area.region)?.region.name ?? area.region })
            : t("home.lockedRoom", { house: levelDef(area.level).name });
          return (
            <div key={area.id} className={`dh-garden dh-extra dh-${area.id} dh-locked`} aria-label={`${area.name} · ${need}`}>
              <Asset k="ui-lock" size="lg" decorative />
              <span className="dh-label">{area.name}</span>
              <span className="dh-need">{need}</span>
            </div>
          );
        })}
        <div className="home-companion">
          <Companion {...companion} mood="wave" size="sm" message={t("home.tip")} />
        </div>
      </section>

      <div className="home-panels">
        <section className="planner" aria-label={t("home.plannerTitle")}>
          <h2>
            <Asset k="ui-hammer" size="sm" decorative /> {t("home.plannerTitle")}
          </h2>
          {status ? (
            <>
              <p className="planner-next">
                <Asset k={status.next.asset} size="xl" decorative />
                <strong>{t("home.plannerNext", { name: status.next.name })}</strong>
              </p>
              <Need icon="star" label={t("home.needStars")} have={totalStars(progress.nodes)} need={status.next.stars} />
              {status.next.regions > 0 && (
                <Need icon="lighthouse" label={t("home.needRegions")} have={Object.keys(progress.regions).length} need={status.next.regions} />
              )}
              <Need icon="shell" label={t("home.needShells")} have={profile.shells} need={status.next.price} />
              <button type="button" className="btn btn-primary planner-build" disabled={!status.ready} onClick={() => void build()}>
                {t("home.build", { name: status.next.name })}
              </button>
              {!(status.starsOk && status.regionsOk) && <p className="planner-hint">{t("home.buildHint")}</p>}
            </>
          ) : (
            <p className="planner-next">{t("home.plannerMax")}</p>
          )}
        </section>
        <KnowledgeTree />
        <GoalCard />
        <GarageCard />
        <ClassHomesCard />
      </div>

      {!profile.home.seenIntro && <HomeIntro onDone={() => void finishIntro()} />}
      <AnimatePresence>{built && <BuildCelebration level={built} onClose={() => setBuilt(null)} />}</AnimatePresence>
      <AnimatePresence>{!built && awards.length > 0 && <AwardArrival items={awards} onClose={() => setAwards([])} />}</AnimatePresence>
    </main>
  );
}

function Need({ icon, label, have, need }: { icon: string; label: string; have: number; need: number }) {
  const pct = Math.min(100, Math.round((have / Math.max(need, 1)) * 100));
  const ok = have >= need;
  return (
    <div className={`need ${ok ? "need-ok" : ""}`} role="group" aria-label={`${label}: ${Math.min(have, need)}/${need}`}>
      <Asset k={icon} size="sm" decorative />
      <span className="need-label">{label}</span>
      <span className="need-bar" aria-hidden>
        <span style={{ width: `${pct}%` }} />
      </span>
      <span className="need-num" aria-hidden>
        {Math.min(have, need)}/{need}
      </span>
    </div>
  );
}

function HomeIntro({ onDone }: { onDone: () => void }) {
  const { t } = useTranslation();
  const { profile, progress } = useActive();
  const [step, setStep] = useState(0);
  const lines = [t("home.intro1"), t("home.intro2"), t("home.intro3")];
  useAutoSpeak(lines[step], "vi-VN", step);
  const last = step === lines.length - 1;
  return (
    <div className="overlay home-intro" role="dialog" aria-modal="true" aria-label={t("home.introTitle")}>
      <motion.div className="intro-card" initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>
        <Companion {...companionOf(profile, progress)} mood={last ? "cheer" : step === 0 ? "wow" : "talk"} message={lines[step]} />
        {last && (
          <motion.div className="intro-gift" initial={{ scale: 0, rotate: -20 }} animate={{ scale: 1, rotate: 0 }}>
            <Asset k={homeItem(WELCOME_GIFT)!.asset} size="xxl" />
          </motion.div>
        )}
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => {
            playSfx("tap");
            if (last) onDone();
            else setStep(step + 1);
          }}
        >
          {last ? t("home.getGift") : t("home.next")}
        </button>
      </motion.div>
    </div>
  );
}

function BuildCelebration({ level, onClose }: { level: HouseLevelDef; onClose: () => void }) {
  const { t } = useTranslation();
  const rooms = unlockedRooms(level.level)
    .filter((r) => r.level === level.level)
    .map((r) => r.name)
    .join(", ");
  return (
    <motion.div className="overlay build-celebration" role="dialog" aria-modal="true" aria-label={t("home.built", { name: level.name })} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <div className="build-card">
        <div className="build-stage" aria-hidden>
          <motion.span className="build-dust" initial={{ scale: 0.4, opacity: 1 }} animate={{ scale: 2.2, opacity: 0 }} transition={{ duration: 1.2 }} />
          <motion.span
            className="build-hammer"
            initial={{ rotate: -40, opacity: 1 }}
            animate={{ rotate: [-40, 20, -40, 20, -40], opacity: [1, 1, 1, 1, 0] }}
            transition={{ duration: 1.2 }}
          >
            <Asset k="ui-hammer" size="xl" decorative />
          </motion.span>
          <motion.span initial={{ scale: 0, y: 30 }} animate={{ scale: 1, y: 0 }} transition={{ delay: 1.1, type: "spring", bounce: 0.55 }}>
            <Asset k={level.asset} size="xxl" decorative />
          </motion.span>
        </div>
        <h2>{t("home.built", { name: level.name })}</h2>
        {rooms && <p>{t("home.unlocked", { rooms })}</p>}
        <button type="button" className="btn btn-primary" onClick={onClose}>
          {t("home.great")}
        </button>
      </div>
    </motion.div>
  );
}

function AwardArrival({ items, onClose }: { items: HomeItem[]; onClose: () => void }) {
  const { t } = useTranslation();
  return (
    <motion.div className="overlay" role="dialog" aria-modal="true" aria-label={t("home.awardsTitle")} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <div className="build-card award-card">
        <Asset k="ui-gift" size="xl" decorative />
        <h2>{t("home.awardsTitle")}</h2>
        <ul className="award-list">
          {items.map((it, i) => (
            <motion.li key={it.id} initial={{ scale: 0, rotate: -15 }} animate={{ scale: 1, rotate: 0 }} transition={{ delay: 0.2 + i * 0.15, type: "spring", bounce: 0.5 }}>
              <Asset k={it.asset} size="xl" decorative />
              <span>{it.name}</span>
            </motion.li>
          ))}
        </ul>
        <p>{t("home.awardsText")}</p>
        <button type="button" className="btn btn-primary" onClick={onClose}>
          {t("home.great")}
        </button>
      </div>
    </motion.div>
  );
}
