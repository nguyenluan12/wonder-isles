import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Navigate, useLocation, useNavigate, useParams } from "react-router";
import {
  fits,
  HOME_ITEMS,
  homeItem,
  houseLevel,
  inventory,
  isForSale,
  ownsPaint,
  paintDef,
  PAINTS,
  roomDef,
  roomTheme,
  visibleLayout,
  type CompanionAction,
  type RoomDef,
  type Spot,
  themeProgress,
  isOutdoor,
  roomOpen,
  unlockedRooms,
  THEME_SIZE,
} from "../../core/home";
import { checkoutQuestion, type CheckoutQuestion } from "../../core/checkout";
import { playSfx } from "../../platform/sfx";
import { playItemTune } from "../components/home/itemTunes";
import { useGame } from "../../state/GameProvider";
import { isHomeResting, isSleeping } from "../../state/gameStore";
import { HomeRest } from "./HomeScreen";
import { SleepScreen } from "./SleepScreen";
import { Asset } from "../components/Asset";
import { accessoryOf, SPECIES_NAMES } from "../components/Companion";
import { BreathingBreak } from "../components/BreathingBreak";
import { CompanionArt, type Mood } from "../components/CompanionArt";
import { RoomScene } from "../components/home/RoomScene";
import { doorsFor, floorBounds, logicalY, standAt, viewY, walkMs, walkTarget, wanderPlan, type Point } from "../components/home/walk";
import { dayPart } from "../daypart";
import { Stargaze } from "../components/home/Stargaze";
import { Counter, TopBar } from "../components/TopBar";
import { companionOf, useActive, useAutoSpeak } from "../hooks";
import { irisTo } from "../components/Iris";

type Pick = { from: "store" | "shop"; id: string } | { from: "placed"; spot: string };
type Pet = {
  x: number;
  y: number;
  mood: Mood;
  say: string | null;
  /** Quay mặt sang trái. */
  flip: boolean;
  /** Đang bước đi; `ms` = thời gian đi quãng hiện tại. */
  walking: boolean;
  ms: number;
  /** Đang ngồi/nằm trên một món (vẽ trước món đó). */
  on: boolean;
  /** Điểm đặt của món đang dùng (món đó "sống" lên: tivi chớp sáng, đèn tỏa sáng…). */
  using: string | null;
  /** Hành động đang làm với món đó (để vẽ hiệu ứng: vụn bánh, nốt nhạc, chăn…). */
  act: CompanionAction | null;
};

/** Ký hiệu bay lên quanh thú theo hành động; ngủ thì có chăn riêng. */
const ACT_FX: Partial<Record<CompanionAction, string[]>> = {
  eat: ["•", "•", "•", "♥"],
  play: ["♪", "♫", "♪"],
  read: ["A", "?", "★"],
  smell: ["♥", "✿", "♥"],
  watch: ["★", "✦"],
};

const ACTION_MOOD: Record<CompanionAction, Mood> = {
  sit: "idle",
  sleep: "sleep",
  eat: "cheer",
  play: "dance",
  read: "think",
  watch: "wow",
  smell: "cheer",
  dress: "wave",
  water: "cheer",
};

export function RoomScreen() {
  const { roomId = "" } = useParams();
  const { profile, progress } = useActive();
  const room = roomDef(roomId);
  const sleepingNow = useGame(isSleeping);
  const restingNow = useGame(isHomeResting);
  const [blocked] = useState(sleepingNow ? "sleep" : restingNow ? "rest" : null);
  if (blocked === "sleep") return <SleepScreen />;
  if (blocked === "rest") return <HomeRest />;
  if (!room || !roomOpen(room, houseLevel(profile.ledger), Object.keys(progress.regions))) return <Navigate to="/home" replace />;
  return <Room key={room.id} room={room} />;
}

const WALK_TIP_KEY = "qdtt-walk-tip";

/** Tới tủ quần áo rồi chờ thêm chút trước khi sang tiệm phụ kiện. */
const DRESS_PAUSE_MS = 600;

function Room({ room }: { room: RoomDef }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const dressTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [stargaze, setStargaze] = useState(false);
  const [breathing, setBreathing] = useState(false);
  useEffect(() => () => clearTimeout(dressTimer.current), []);
  const { profile, progress } = useActive();
  const place = useGame((s) => s.placeHomeItem);
  const move = useGame((s) => s.moveHomeItem);
  const store = useGame((s) => s.storeHomeItem);
  const setGoal = useGame((s) => s.setHomeGoal);
  const rewardCheckout = useGame((s) => s.rewardCheckout);
  const settings = useGame((s) => s.settings);
  const paint = useGame((s) => s.paintHomeRoom);
  const roomLayout = profile.home.rooms[room.id];
  const buyPaint = async (id: string) => {
    if (!(await paint(room.id, id, true))) {
      playSfx("coin");
      setPaintTrial(null);
    }
  };
  const [quiz, setQuiz] = useState<CheckoutQuestion | null>(null);
  const [note, setNote] = useState<string | null>(null);
  useEffect(() => {
    if (!note) return;
    const id = setTimeout(() => setNote(null), 3500);
    return () => clearTimeout(id);
  }, [note]);

  const [editing, setEditing] = useState(false);
  const [tab, setTab] = useState<"store" | "shop" | "paint">("store");
  const [paintTrial, setPaintTrial] = useState<string | null>(null);
  const [pick, setPick] = useState<Pick | null>(null);
  const [trial, setTrial] = useState<{ spot: string; id: string } | null>(null);
  const [goalSaved, setGoalSaved] = useState(false);

  const layout = visibleLayout(profile.home, profile.ledger, room.id);
  const stock = inventory(profile.ledger, profile.home).filter((i) => i.item.rooms.includes(room.id));
  const shop = HOME_ITEMS.filter((i) => isForSale(i) && i.rooms.includes(room.id)).sort((a, b) => a.price - b.price);
  const location = useLocation();
  const enter = (location.state as { enter?: "left" | "right" } | null)?.enter ?? null;
  const { pet, goTo, celebrate, walkOn, leave, poke } = usePet(room, layout, !editing, enter);
  const doors = doorsFor(room.id, unlockedRooms(houseLevel(profile.ledger), Object.keys(progress.regions)));
  const [mark, setMark] = useState<(Point & { k: number }) | null>(null);
  const tall = useTallRoom() && !isOutdoor(room.id);
  // Lần đầu vào phòng: bàn tay hướng dẫn "chạm sàn để dắt bạn đi" (ẩn sau lần chạm đầu tiên).
  const [tip, setTip] = useState(() => {
    try {
      return !localStorage.getItem(WALK_TIP_KEY);
    } catch {
      return false;
    }
  });
  const dismissTip = () => {
    if (!tip) return;
    setTip(false);
    try {
      localStorage.setItem(WALK_TIP_KEY, "1");
    } catch {
      /* bỏ qua */
    }
  };
  const onWalk = (e: React.PointerEvent<HTMLDivElement>) => {
    dismissTip();
    const rect = e.currentTarget.parentElement?.getBoundingClientRect();
    if (!rect || !rect.width || !rect.height) return;
    const to = walkOn(((e.clientX - rect.left) / rect.width) * 100, logicalY(((e.clientY - rect.top) / rect.height) * 100, tall));
    setMark({ ...to, k: Date.now() });
  };
  // Vừa hoàn thành một bộ sưu tập: phòng bừng sáng, thú nhảy múa.
  const themeId = roomTheme(layout)?.id ?? null;
  const prevTheme = useRef(themeId);
  useEffect(() => {
    if (themeId && themeId !== prevTheme.current) {
      const name = roomTheme(layout)?.name ?? "";
      playSfx("star");
      setNote(t("home.themeDone", { name }));
      celebrate(t("home.themeSay"));
    }
    prevTheme.current = themeId;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [themeId]);
  const companion = companionOf(profile, progress);

  const pickedItem = pick && pick.from !== "placed" ? homeItem(pick.id) : pick ? homeItem(layout[pick.spot] ?? "") : undefined;
  const spotValid = (spot: Spot) => {
    if (!pick) return false;
    if (pick.from === "placed") {
      const kind = room.spots.find((s) => s.id === pick.spot)?.kind;
      return spot.id !== pick.spot && spot.kind === kind;
    }
    const it = homeItem(pick.id);
    return !!it && fits(it, room.id, spot);
  };

  const resetPick = () => {
    setPick(null);
    setTrial(null);
    setQuiz(null);
    setPaintTrial(null);
  };

  const onSpot = async (spot: Spot) => {
    const here = layout[spot.id];
    if (pick && spotValid(spot)) {
      if (pick.from === "store") {
        await place(room.id, spot.id, pick.id);
        playSfx("tap");
        goTo(spot, pick.id, "wow");
        resetPick();
      } else if (pick.from === "shop") {
        setTrial({ spot: spot.id, id: pick.id });
        setGoalSaved(false);
      } else if (pick.from === "placed") {
        await move(room.id, pick.spot, spot.id);
        playSfx("tap");
        resetPick();
      }
      return;
    }
    if (here) {
      setTrial(null);
      setPick(pick?.from === "placed" && pick.spot === spot.id ? null : { from: "placed", spot: spot.id });
    } else resetPick();
  };

  const buy = async () => {
    if (!trial) return;
    const err = await place(room.id, trial.spot, trial.id, true);
    if (err) return;
    playSfx("coin");
    const spot = room.spots.find((s) => s.id === trial.spot)!;
    goTo(spot, trial.id, "wow");
    resetPick();
  };

  const trialItem = trial ? homeItem(trial.id) : undefined;

  const startBuy = () => {
    if (!trialItem) return;
    const q = settings.shopMath === false ? null : checkoutQuestion(profile.tier, profile.shells, trialItem.price, Date.now());
    if (q) setQuiz(q);
    else void buy();
  };

  const answerQuiz = async (choice: number | null) => {
    if (!quiz) return;
    if (choice === quiz.answer) {
      await rewardCheckout();
      playSfx("correct");
      setNote(t("home.mathRight"));
    } else if (choice !== null) setNote(t("home.mathWrong", { count: quiz.answer }));
    setQuiz(null);
    await buy();
  };
  const missing = trialItem ? Math.max(0, trialItem.price - profile.shells) : 0;
  const hint = note
    ? note
    : !editing
      ? tip
        ? t("home.walkTip")
        : null
      : pick?.from === "placed"
        ? t("home.pickedPlaced")
        : pickedItem
          ? t("home.pickSpot", { name: pickedItem.name })
          : null;
  // Bé Mầm chưa đọc được: tự đọc to gợi ý khi nó đổi.
  useAutoSpeak(profile.tier === "mam" ? hint : null, "vi-VN", hint);

  return (
    <main className={`screen room-screen room-${room.id} ${editing ? "is-editing" : ""}`}>
      <TopBar back="/home" title={room.name}>
        <Counter icon="shell" value={profile.shells} label={t("common.shells")} />
      </TopBar>

      <div className="room-frame">
        <RoomScene
          room={room}
          layout={layout}
          tall={tall}
          activeSpot={editing ? undefined : (pet.using ?? undefined)}
          wall={paintTrial && paintDef(paintTrial)?.kind === "wall" ? paintTrial : roomLayout?.wall}
          floor={paintTrial && paintDef(paintTrial)?.kind === "floor" ? paintTrial : roomLayout?.floor}
          onItem={
            editing
              ? undefined
              : (spot, id) => {
                  playSfx("boing");
                  dismissTip();
                  const ms = goTo(spot, id);
                  if (id === "kinh-thien-van") setStargaze(true);
                  // Tủ quần áo: thú đi tới tủ rồi sang tiệm phụ kiện; nút quay lại đưa về đúng phòng này.
                  if (homeItem(id)?.action === "dress") {
                    clearTimeout(dressTimer.current);
                    dressTimer.current = setTimeout(() => navigate("/shop", { state: { back: `/home/${room.id}` } }), ms + DRESS_PAUSE_MS);
                  }
                }
          }
          renderSpot={(spot, id) => (
            <>
              {trial?.spot === spot.id && trialItem && (
                <span className={`room-item item-trial ${trialItem.big ? "item-big" : ""}`}>
                  <Asset k={trialItem.asset} size="xl" decorative />
                </span>
              )}
              {editing && (
                <button
                  type="button"
                  className="spot-target"
                  data-valid={spotValid(spot) || undefined}
                  data-picked={(pick?.from === "placed" && pick.spot === spot.id) || undefined}
                  aria-label={
                    id
                      ? t("home.spotWith", {
                          name: homeItem(id)?.name,
                          n: room.spots.indexOf(spot) + 1,
                        })
                      : t("home.spot", { n: room.spots.indexOf(spot) + 1 })
                  }
                  onClick={() => void onSpot(spot)}
                />
              )}
            </>
          )}
        >
          {!editing && <div className="room-walk" style={{ top: `${viewY(floorBounds(isOutdoor(room.id)).minY - 8, tall)}%` }} onPointerDown={onWalk} aria-hidden />}
          {!editing && tip && (
            <div className="walk-tip" style={{ top: `${viewY(isOutdoor(room.id) ? 82 : 90, tall)}%` }} aria-hidden>
              <span className="walk-tip-ring" />
              <span className="walk-tip-hand">
                <Asset k="ui-hand" size="lg" decorative />
              </span>
            </div>
          )}
          {!editing && mark && <span key={mark.k} className="walk-mark" style={{ left: `${mark.x}%`, top: `${viewY(mark.y, tall)}%` }} aria-hidden />}
          {!editing &&
            (["left", "right"] as const).map((side) => {
              const to = doors[side];
              if (!to) return null;
              return (
                <button
                  key={side}
                  type="button"
                  className={`room-door door-${side}`}
                  aria-label={t("home.goTo", { room: to.name })}
                  onClick={(e) => {
                    playSfx("tap");
                    const door = e.currentTarget;
                    leave(side, () => irisTo(() => navigate(`/home/${to.id}`, { replace: true, state: { enter: side === "left" ? "right" : "left" } }), door));
                  }}
                >
                  <span className="door-arrow" aria-hidden>{side === "left" ? "◀" : "▶"}</span>
                  <Asset k={to.asset} size="md" decorative />
                  <span className="door-name">{to.name}</span>
                </button>
              );
            })}
          <div
            className="room-pet"
            style={{ left: `${pet.x}%`, top: `${viewY(pet.y, tall)}%`, zIndex: Math.round(pet.y) + (pet.on ? 6 : 1), ["--walk-ms" as string]: `${pet.ms}ms` }}
            data-flip={pet.flip || undefined}
            data-walking={pet.walking || undefined}
            data-lying={(pet.on && pet.mood === "sleep") || undefined}
            data-act={(!pet.walking && pet.act) || undefined}
          >
            {!pet.walking && pet.act && ACT_FX[pet.act] && (
              <span className={`pet-fx fx-${pet.act}`} aria-hidden>
                {ACT_FX[pet.act]!.map((c, i) => (
                  <span key={i} style={{ ["--i" as string]: i }}>
                    {c}
                  </span>
                ))}
              </span>
            )}
            {pet.on && pet.mood === "sleep" && <span className="pet-blanket" aria-hidden />}
            <AnimatePresence>
              {pet.say && (
                <motion.span
                  key={pet.say}
                  className="pet-say"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                >
                  {pet.say}
                </motion.span>
              )}
            </AnimatePresence>
            <button type="button" className="pet-tap" aria-label={t("home.pokePet", { name: SPECIES_NAMES[companion.species] })} disabled={editing} onClick={poke}>
              {pet.mood === "sleep" && (
                <span className="pet-zzz" aria-hidden>
                  <span>Z</span>
                  <span>z</span>
                  <span>z</span>
                </span>
              )}
              <span className="pet-bob">
                <CompanionArt
                  species={companion.species}
                  stage={companion.stage}
                  mood={pet.mood}
                  accessory={accessoryOf(companion.accessoryAsset)}
                />
              </span>
            </button>
          </div>
        </RoomScene>
        <button
          type="button"
          className={`btn ${editing ? "btn-primary" : ""} room-edit`}
          aria-pressed={editing}
          onClick={() => {
            setEditing(!editing);
            resetPick();
          }}
        >
          <Asset k={editing ? "ui-check" : "ui-paint"} size="sm" decorative /> {editing ? t("home.done") : t("home.decorate")}
        </button>
      </div>

      {!editing && tip && (
        <p className="room-tip" role="status">
          {t("home.walkTip")}
        </p>
      )}
      {!editing && <CollectionCard roomId={room.id} layout={layout} />}
      {stargaze && <Stargaze onClose={() => setStargaze(false)} />}
      {!editing && (
        <button type="button" className="btn btn-ghost breath-open" onClick={() => setBreathing(true)}>
          <Asset k="feel-calm" size="sm" decorative /> {t("breath.open", { name: SPECIES_NAMES[companion.species] })}
        </button>
      )}
      {breathing && <BreathingBreak {...companion} petName={SPECIES_NAMES[companion.species]} onClose={() => setBreathing(false)} />}

      {editing && (
        <section className="deco-panel">
          <p className="deco-hint" role="status">
            {hint}
          </p>

          {pick?.from === "placed" && (
            <button
              type="button"
              className="btn deco-store"
              onClick={() => {
                void store(room.id, pick.spot);
                playSfx("tap");
                resetPick();
              }}
            >
              <Asset k="ui-box" size="sm" decorative /> {t("home.storeIt")}
            </button>
          )}

          {quiz && trialItem && <CheckoutQuiz quiz={quiz} name={trialItem.name} onAnswer={(n) => void answerQuiz(n)} />}

          {trial && trialItem && !quiz && (
            <div className="trial-bar" role="group" aria-label={trialItem.name}>
              <button type="button" className="btn btn-primary" disabled={missing > 0} onClick={startBuy}>
                {t("home.buyFor", {
                  name: trialItem.name,
                  price: trialItem.price,
                })}
              </button>
              {missing > 0 && (
                <>
                  <span className="trial-missing">{t("home.missing", { count: missing })}</span>
                  <button
                    type="button"
                    className="btn"
                    disabled={goalSaved}
                    onClick={() => {
                      void setGoal(trialItem.id);
                      setGoalSaved(true);
                      playSfx("ting");
                    }}
                  >
                    <Asset k="ui-piggy" size="sm" decorative /> {goalSaved ? t("home.goalSet") : t("home.saveFor")}
                  </button>
                </>
              )}
              <button type="button" className="btn" onClick={resetPick}>
                {t("home.cancel")}
              </button>
            </div>
          )}

          <div className="deco-tabs" role="tablist">
            {(isOutdoor(room.id) ? (["store", "shop"] as const) : (["store", "shop", "paint"] as const)).map((k) => (
              <button
                key={k}
                type="button"
                role="tab"
                aria-selected={tab === k}
                className="deco-tab"
                onClick={() => {
                  setTab(k);
                  resetPick();
                }}
              >
                <Asset k={TAB_ICON[k]} size="sm" decorative /> {t(TAB_LABEL[k])}
              </button>
            ))}
          </div>

          {tab === "paint" && paintTrial && (
            <PaintBar id={paintTrial} shells={profile.shells} onBuy={() => void buyPaint(paintTrial)} onCancel={resetPick} />
          )}

          {tab === "paint" ? (
            <div className="deco-tray paint-tray" role="tabpanel">
              {(["wall", "floor"] as const).map((kind) => (
                <div key={kind} className="paint-group">
                  <h3>{t(kind === "wall" ? "home.paintWall" : "home.paintFloor")}</h3>
                  <div className="paint-row">
                    {PAINTS.filter((p) => p.kind === kind).map((p) => {
                      const owned = ownsPaint(profile.ledger, p.id);
                      const current = (kind === "wall" ? roomLayout?.wall : roomLayout?.floor) ?? (p.price === 0 ? p.id : undefined);
                      return (
                        <button
                          key={p.id}
                          type="button"
                          className="swatch"
                          style={{ background: `linear-gradient(${p.colors[0]}, ${p.colors[1]})` }}
                          aria-pressed={paintTrial === p.id || (!paintTrial && current === p.id)}
                          aria-label={owned ? t("home.paintOwned", { name: p.name }) : `${p.name}, ${t("home.price", { price: p.price })}`}
                          onClick={() => {
                            playSfx("tap");
                            if (owned) {
                              setPaintTrial(null);
                              void paint(room.id, p.id);
                            } else setPaintTrial(p.id);
                          }}
                        >
                          {!owned && <span className="swatch-price">🐚 {p.price}</span>}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="deco-tray" role="tabpanel">
              {tab === "store" && stock.length === 0 && <p className="deco-empty">{t("home.storeEmpty")}</p>}
              {tab === "store" &&
                stock.map(({ item, free }) => (
                  <TrayItem
                    key={item.id}
                    asset={item.asset}
                    label={`${item.name}, ${t("home.owned", { count: free })}`}
                    badge={`×${free}`}
                    selected={pick?.from === "store" && pick.id === item.id}
                    onClick={() => {
                      setTrial(null);
                      setPick({ from: "store", id: item.id });
                    }}
                  />
                ))}
              {tab === "shop" &&
                shop.map((item) => (
                  <TrayItem
                    key={item.id}
                    asset={item.asset}
                    label={`${item.name}, ${t("home.price", { price: item.price })}`}
                    badge={`🐚 ${item.price}`}
                    dim={item.price > profile.shells}
                    goal={profile.home.goal === item.id}
                    selected={pick?.from === "shop" && pick.id === item.id}
                    onClick={() => {
                      setTrial(null);
                      setPick({ from: "shop", id: item.id });
                    }}
                  />
                ))}
            </div>
          )}
        </section>
      )}
    </main>
  );
}

function TrayItem(props: {
  asset: string;
  label: string;
  badge: string;
  selected: boolean;
  dim?: boolean;
  goal?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className="tray-item"
      aria-label={props.label}
      aria-pressed={props.selected}
      data-dim={props.dim || undefined}
      onClick={() => {
        playSfx("tap");
        props.onClick();
      }}
    >
      <Asset k={props.asset} size="lg" decorative />
      <span className="tray-badge">{props.badge}</span>
      {props.goal && (
        <span className="tray-goal" aria-hidden>
          <Asset k="ui-piggy" size="sm" decorative />
        </span>
      )}
    </button>
  );
}

/**
 * Thú trong phòng, kiểu game Avatar: chạm sàn để dắt thú đi, chạm đồ để thú tới dùng (ngồi/nằm lên ghế,
 * giường), đi qua cửa sang phòng bên. Rảnh thì tự đi dạo; vừa được bé ra lệnh thì không tự đi trong 12 giây.
 */
function usePet(room: RoomDef, layout: Record<string, string>, wander: boolean, enter: "left" | "right" | null) {
  const { t } = useTranslation();
  const floorY = isOutdoor(room.id) ? 74 : 86;
  const start: Point = { x: enter === "left" ? 4 : enter === "right" ? 96 : 50, y: floorY };
  const [pet, setPet] = useState<Pet>({ ...start, mood: "wave", say: null, flip: enter === "right", walking: false, ms: 0, on: false, using: null, act: null });
  const pos = useRef<Point>(start);
  const busyUntil = useRef(0);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const layoutRef = useRef(layout);
  layoutRef.current = layout;

  /** Dừng giai điệu của món đang dùng (thú đi chỗ khác, được chạm, rời phòng). */
  const stopTune = useRef<() => void>(() => {});
  const clear = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    stopTune.current();
    stopTune.current = () => {};
  };
  const later = (ms: number, fn: () => void) => {
    timers.current.push(setTimeout(fn, ms));
  };

  /** Đi tới một điểm; tới nơi thì gọi `then`. Trả về số ms đi đường. */
  const walkTo = (to: Point, opts: { on?: boolean; then?: () => void } = {}) => {
    clear();
    const from = pos.current;
    const ms = walkMs(from, to);
    pos.current = to;
    setPet((p) => ({ ...p, x: to.x, y: to.y, ms, walking: true, on: opts.on ?? false, using: null, act: null, mood: "idle", say: null, flip: to.x === from.x ? p.flip : to.x < from.x }));
    later(ms, () => {
      setPet((p) => ({ ...p, walking: false }));
      opts.then?.();
    });
    return ms;
  };

  /**
   * Tới dùng một món. `arrive`: tâm trạng khi vừa tới (vd. "wow" với món mới đặt).
   * `quiet`: thú tự đi dạo thì không phát giai điệu của món (chỉ kêu khi bé chạm/đặt đồ).
   */
  const goTo = (spot: Spot, itemId: string, arrive?: Mood, quiet = false) => {
    const it = homeItem(itemId);
    if (!it) return 0;
    busyUntil.current = Date.now() + 12000;
    const at = standAt(spot, it, floorY);
    const mood: Mood = arrive ?? (it.action ? ACTION_MOOD[it.action] : "wave");
    const say = it.action ? t(`home.act.${it.action}`) : null;
    const action = it.action;
    return walkTo(at, {
      on: at.on,
      then: () => {
        setPet((p) => ({ ...p, mood, say, using: spot.id, act: action ?? null, flip: at.on ? false : spot.x < at.x }));
        if (!quiet) stopTune.current = playItemTune(itemId);
        later(2700, () => setPet((p) => ({ ...p, say: null })));
        // Món mới: ngạc nhiên trước rồi dùng thử luôn (spec 3.8).
        if (arrive && action) later(1100, () => setPet((p) => ({ ...p, mood: ACTION_MOOD[action] })));
      },
    });
  };

  /** Bé chạm sàn: thú đi tới đó. Trả về điểm đến (để vẽ dấu chạm). */
  const walkOn = (px: number, py: number) => {
    busyUntil.current = Date.now() + 12000;
    const to = walkTarget(px, py, isOutdoor(room.id));
    walkTo(to);
    return to;
  };

  /** Đi ra cửa bên trái/phải rồi gọi `then` (chuyển phòng). */
  const leave = (side: "left" | "right", then: () => void) => {
    busyUntil.current = Date.now() + 12000;
    walkTo({ x: side === "left" ? 2 : 98, y: floorY }, { then });
  };

  /** Chạm vào thú: vẫy tay, nói một câu. */
  const poke = () => {
    busyUntil.current = Date.now() + 12000;
    clear();
    playSfx("giggle");
    const say = t(`home.petSay${Math.floor(Math.random() * 4)}`);
    // Chạm là thức dậy chơi với bé (bỏ việc đang làm); ban đêm lát nữa sẽ tự về giường ngủ tiếp.
    setPet((p) => ({ ...p, walking: false, mood: "cheer", say, act: null, using: null }));
    later(2200, () => setPet((p) => ({ ...p, mood: "wave", say: null })));
  };

  // Vào từ cửa: bước vào giữa phòng.
  useEffect(() => {
    if (!enter) return;
    later(80, () => walkTo({ x: enter === "left" ? 24 : 76, y: floorY }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Hành động hiện tại cho vòng lặp tự chơi (đọc trong setInterval, không cần chạy lại effect).
  const actRef = useRef<CompanionAction | null>(null);
  useEffect(() => {
    actRef.current = pet.act;
  }, [pet.act]);

  useEffect(() => {
    if (!wander) return;
    const tick = () => {
      if (Date.now() < busyUntil.current) return;
      const items = Object.entries(layoutRef.current).flatMap(([spotId, id]) => {
        const action = homeItem(id)?.action;
        return action ? [[spotId, id, action] as const] : [];
      });
      const plan = wanderPlan(items, dayPart(new Date()) === "night", actRef.current, Math.random);
      if (plan.kind === "use") {
        const spot = room.spots.find((s) => s.id === plan.spotId);
        if (spot) {
          goTo(spot, plan.itemId, undefined, true);
          busyUntil.current = 0;
        }
      } else if (plan.kind === "stroll") {
        walkTo({ x: Math.round(15 + Math.random() * 70), y: floorY }, { then: () => setPet((p) => ({ ...p, mood: Math.random() < 0.5 ? "idle" : "wave" })) });
      }
    };
    const id = setInterval(tick, 7000);
    return () => {
      clearInterval(id);
      clear();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wander, room.id]);

  const celebrate = (say: string) => {
    clear();
    setPet((p) => ({ ...p, walking: false, mood: "dance", say }));
    later(3000, () => setPet((p) => ({ ...p, mood: "cheer", say: null })));
  };

  return { pet, goTo, celebrate, walkOn, leave, poke };
}

function CheckoutQuiz({ quiz, name, onAnswer }: { quiz: CheckoutQuestion; name: string; onAnswer: (n: number | null) => void }) {
  const { t } = useTranslation();
  const text = t("home.mathAsk", { have: quiz.have, name, price: quiz.price });
  useAutoSpeak(text, "vi-VN", text);
  return (
    <div className="trial-bar checkout-quiz" role="group" aria-label={t("home.mathTitle")}>
      <p className="checkout-text">
        <Asset k="ui-bulb" size="sm" decorative /> {text}
      </p>
      <div className="checkout-choices">
        {quiz.choices.map((n) => (
          <button key={n} type="button" className="btn choice-num" onClick={() => onAnswer(n)}>
            {n}
          </button>
        ))}
      </div>
      <button type="button" className="btn btn-ghost" onClick={() => onAnswer(null)}>
        {t("home.mathSkip")}
      </button>
    </div>
  );
}

const TAB_ICON = { store: "ui-box", shop: "ui-shop", paint: "ui-paint" } as const;
const TAB_LABEL = { store: "home.tabStore", shop: "home.tabShop", paint: "home.tabPaint" } as const;

function PaintBar({ id, shells, onBuy, onCancel }: { id: string; shells: number; onBuy: () => void; onCancel: () => void }) {
  const { t } = useTranslation();
  const p = paintDef(id);
  if (!p) return null;
  const missing = Math.max(0, p.price - shells);
  return (
    <div className="trial-bar" role="group" aria-label={p.name}>
      <button type="button" className="btn btn-primary" disabled={missing > 0} onClick={onBuy}>
        {t("home.paintBuy", { name: p.name, price: p.price })}
      </button>
      {missing > 0 && <span className="trial-missing">{t("home.missing", { count: missing })}</span>}
      <button type="button" className="btn" onClick={onCancel}>
        {t("home.cancel")}
      </button>
    </div>
  );
}

/** Thẻ "Bộ sưu tập": gom đủ 3 món cùng chủ đề để phòng bừng sáng (chỉ để vui, không thưởng vỏ). */
function CollectionCard({ roomId, layout }: { roomId: RoomDef["id"]; layout: Record<string, string> }) {
  const { t } = useTranslation();
  const list = themeProgress(roomId, layout).slice(0, 3);
  if (list.length === 0) return null;
  const placed = new Set(Object.values(layout));
  return (
    <section className="collection-card" aria-label={t("home.collections")}>
      <h2>{t("home.collections")}</h2>
      <ul>
        {list.map(({ theme, items, have, done }) => (
          <li key={theme.id} className={done ? "is-done" : undefined}>
            <span className="col-name">{theme.name}</span>
            <span className="col-count" aria-label={t("home.collectionCount", { have, total: THEME_SIZE })}>
              {done ? <Asset k="ui-check" size="sm" decorative /> : `${have}/${THEME_SIZE}`}
            </span>
            <span className="col-items" aria-hidden>
              {items.slice(0, 5).map((id) => (
                <span key={id} className={placed.has(id) ? "col-item has" : "col-item"}>
                  <Asset k={homeItem(id)!.asset} size="sm" decorative />
                </span>
              ))}
            </span>
          </li>
        ))}
      </ul>
      <p className="col-note">{t("home.collectionNote", { count: THEME_SIZE })}</p>
    </section>
  );
}

const TALL_QUERY = "(max-width: 600px) and (orientation: portrait)";

/** Điện thoại dọc: khung phòng cao 4:5 (khớp CSS `.room-frame > .room-scene`). */
function useTallRoom(): boolean {
  const mq = typeof window !== "undefined" && typeof window.matchMedia === "function" ? window.matchMedia(TALL_QUERY) : null;
  const [tall, setTall] = useState(() => mq?.matches ?? false);
  useEffect(() => {
    if (!mq) return;
    const on = () => setTall(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return tall;
}
