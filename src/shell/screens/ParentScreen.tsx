import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { getSubjects } from "../../content/registry";
import { TIERS, type Tier } from "../../content/types";
import { isRegionConquered, totalStars } from "../../core/progression";
import { useGame } from "../../state/GameProvider";
import type { ProfileReport } from "../../state/gameStore";
import { TopBar } from "../components/TopBar";
import { WeekChart } from "../components/WeekChart";
import { QuestionStudio } from "./QuestionStudio";
import { SyncPanel } from "./SyncPanel";
import { ClassOverview } from "./ClassOverview";
import { AssignPanel } from "./AssignPanel";
import { Certificate } from "../components/Certificate";
import { WorksheetPanel } from "./WorksheetPanel";
import { skillsForTier } from "../hooks";
import { houseLevel, levelDef } from "../../core/home";
import { earnedByReason, totalSpent } from "../../core/wallet";
import { homeSnapshot } from "../../core/snapshot";
import { companionStage, type CompanionStage } from "../../core/companion";
import { roomDef } from "../../core/home";
import { RoomScene } from "../components/home/RoomScene";
import { Asset } from "../components/Asset";
import type { Profile } from "../../platform/storage/model";

const LIMITS = [null, 15, 30, 45, 60, 90];
const HOME_LIMITS = [null, 10, 15, 20, 30];

function newQuestion() {
  return { a: 11 + Math.floor(Math.random() * 19), b: 3 + Math.floor(Math.random() * 7) };
}

export function ParentGate({ onPass }: { onPass(): void }) {
  const { t } = useTranslation();
  const [q, setQ] = useState(newQuestion);
  const [value, setValue] = useState("");
  const [wrong, setWrong] = useState(false);
  return (
    <form
      className="stack parent-gate"
      onSubmit={(e) => {
        e.preventDefault();
        if (Number(value) === q.a * q.b) onPass();
        else {
          setWrong(true);
          setValue("");
          setQ(newQuestion());
        }
      }}
    >
      <label htmlFor="gate">{t("parent.gateQuestion", { a: q.a, b: q.b })}</label>
      <input
        id="gate"
        className="big-input"
        inputMode="numeric"
        value={value}
        onChange={(e) => setValue(e.target.value.replace(/\D/g, ""))}
      />
      {wrong && <p className="error-text">{t("parent.gateWrong")}</p>}
      <button type="submit" className="btn btn-primary">
        {t("parent.enter")}
      </button>
    </form>
  );
}

function Report({ profileId }: { profileId: string }) {
  const { t, i18n } = useTranslation();
  const getReport = useGame((s) => s.getReport);
  const saveSettings = useGame((s) => s.saveSettings);
  const deleteProfile = useGame((s) => s.deleteProfile);
  const setTier = useGame((s) => s.setTier);
  const [report, setReport] = useState<ProfileReport | null>(null);
  const [cert, setCert] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    void getReport(profileId).then((r) => alive && setReport(r));
    return () => {
      alive = false;
    };
  }, [profileId, getReport]);

  if (!report) return null;
  const { profile, progress, settings, week, homeWeek } = report;
  const weekTotal = week.reduce((sum, d) => sum + d.seconds, 0);
  const regions = getSubjects().flatMap((s) => s.regions.filter((r) => skillsForTier(s, r, profile.tier).length > 0));
  const conquered = regions.filter((r) => isRegionConquered(r, progress.nodes)).length;
  const errors = Object.entries(progress.errorTags)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  return (
    <section className="report">
      <p>
        {t("parent.stars", { count: totalStars(progress.nodes) })} ·{" "}
        {t("parent.conquered", { done: conquered, total: regions.length })}
      </p>

      <div className="report-actions">
        <button type="button" className="btn print-btn" onClick={() => window.print()}>
          {t("class.print")}
        </button>
        <WorksheetPanel profile={profile} progress={progress} />
      </div>

      <AssignPanel
        tier={profile.tier}
        progress={progress}
        settings={settings}
        onSave={async (next) => {
          await saveSettings(profile.id, next);
          setReport({ ...report, settings: next });
        }}
      />

      {regions.some((r) => isRegionConquered(r, progress.nodes)) && (
        <div className="cert-list">
          <h3>{t("cert.listTitle")}</h3>
          {regions
            .filter((r) => isRegionConquered(r, progress.nodes))
            .map((r) => (
              <button key={r.id} type="button" className="btn" onClick={() => setCert(r.id)}>
                {t("cert.openFor", { region: r.name })}
              </button>
            ))}
        </div>
      )}
      {cert && (
        <div className="cert-overlay" role="dialog" aria-modal="true" aria-label={t("cert.title")}>
          <Certificate profile={profile} progress={progress} regionId={cert} />
          <div className="cert-actions">
            <button type="button" className="btn" onClick={() => setCert(null)}>
              {t("common.back")}
            </button>
            <button type="button" className="btn btn-primary" onClick={() => window.print()}>
              {t("cert.print")}
            </button>
          </div>
        </div>
      )}

      <h3>{t("parent.week")}</h3>
      <WeekChart week={week} limitMinutes={settings.dailyLimitMinutes} />
      {weekTotal > 0 && (
        <p className="parent-note">
          {t("parent.homeTime", { home: Math.round(homeWeek / 60), learn: Math.round((weekTotal - homeWeek) / 60) })}
        </p>
      )}

      <label className="limit">
        {t("parent.tierLabel")}{" "}
        <select
          value={profile.tier}
          onChange={async (e) => {
            const tier = e.target.value as Tier;
            await setTier(profile.id, tier);
            setReport({ ...report, profile: { ...profile, tier } });
          }}
        >
          {TIERS.map((tier) => (
            <option key={tier} value={tier}>
              {t(`tiers.${tier}`)}
            </option>
          ))}
        </select>
      </label>

      <label className="limit">
        {t("parent.limit")}{" "}
        <select
          value={settings.dailyLimitMinutes ?? ""}
          onChange={async (e) => {
            const next = { ...settings, dailyLimitMinutes: e.target.value === "" ? null : Number(e.target.value) };
            await saveSettings(profile.id, next);
            setReport({ ...report, settings: next });
          }}
        >
          {LIMITS.map((m) => (
            <option key={m ?? "none"} value={m ?? ""}>
              {m === null ? t("parent.noLimit") : t("parent.minutes", { count: m })}
            </option>
          ))}
        </select>
      </label>

      <label className="limit">
        {t("parent.homeLimit")}{" "}
        <select
          value={settings.homeLimitMinutes ?? ""}
          onChange={async (e) => {
            const next = { ...settings, homeLimitMinutes: e.target.value === "" ? null : Number(e.target.value) };
            await saveSettings(profile.id, next);
            setReport({ ...report, settings: next });
          }}
        >
          {HOME_LIMITS.map((m) => (
            <option key={m ?? "none"} value={m ?? ""}>
              {m === null ? t("parent.noLimit") : t("parent.minutes", { count: m })}
            </option>
          ))}
        </select>
      </label>

      <RewardsReport profile={profile} />
      <FriendPreview profile={profile} stage={companionStage(totalStars(progress.nodes))} conquered={Object.keys(progress.regions)} />

      <label className="limit check">
        <input
          type="checkbox"
          checked={settings.shopMath !== false}
          onChange={async (e) => {
            const next = { ...settings, shopMath: e.target.checked };
            await saveSettings(profile.id, next);
            setReport({ ...report, settings: next });
          }}
        />{" "}
        {t("parent.shopMath")}
      </label>

      <h3>{t("parent.skills")}</h3>
      {getSubjects().map((subject) => (
        <div key={subject.id} className="report-subject">
          <h4 style={{ color: subject.island.color }}>{subject.island.name}</h4>
          {subject.skills
            .filter((s) => s.tiers.includes(profile.tier))
            .map((skill) => {
              const p = progress.skills[skill.id];
              return (
                <div key={skill.id} className="skill-row">
                  <span className="skill-name">{skill.name}</span>
                  <span
                    className="bar"
                    role="meter"
                    aria-valuenow={p?.mastery ?? 0}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label={skill.name}
                  >
                    <span className="bar-fill" style={{ width: `${p?.mastery ?? 0}%`, background: subject.island.color }} />
                  </span>
                  <span className="skill-meta">
                    {p ? `${p.mastery}% · ${t("parent.difficulty", { level: p.difficulty })}` : t("parent.notStarted")}
                  </span>
                </div>
              );
            })}
        </div>
      ))}

      <h3>{t("parent.errors")}</h3>
      {errors.length === 0 ? (
        <p>{t("parent.noErrors")}</p>
      ) : (
        <ul>
          {errors.map(([tag, n]) => (
            <li key={tag} className="error-item">
              <span className="error-name">
                {t(`errorTags.${tag.replaceAll(".", "_")}`, { defaultValue: tag })} — {t("parent.times", { count: n })}
              </span>
              {i18n.exists(`homeTips.${tag.replaceAll(".", "_")}`) && (
                <span className="home-tip">
                  <strong>{t("parent.tryAtHome")}</strong> {t(`homeTips.${tag.replaceAll(".", "_")}`)}
                </span>
              )}
            </li>
          ))}
        </ul>
      )}

      <button
        type="button"
        className="btn btn-danger"
        onClick={() => {
          if (window.confirm(t("parent.confirmDelete", { name: profile.name }))) void deleteProfile(profile.id);
        }}
      >
        {t("parent.deleteProfile")}
      </button>
    </section>
  );
}

export function ParentScreen() {
  const { t } = useTranslation();
  const profiles = useGame((s) => s.profiles);
  const [unlocked, setUnlocked] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [tab, setTab] = useState<"report" | "class" | "studio" | "sync">("report");
  const studio = tab === "studio";
  const current = selected && profiles.some((p) => p.id === selected) ? selected : (profiles[0]?.id ?? null);

  return (
    <main className="screen parent-screen">
      <TopBar back="/" title={t("parent.title")} />
      {!unlocked ? (
        <ParentGate onPass={() => setUnlocked(true)} />
      ) : (
        <>
          <ParentGuide />
          <div className="tabs" role="tablist">
            {profiles.map((p) => (
              <button
                type="button"
                role="tab"
                aria-selected={tab === "report" && p.id === current}
                key={p.id}
                className="tab"
                onClick={() => {
                  setTab("report");
                  setSelected(p.id);
                }}
              >
                {p.name}
              </button>
            ))}
            {profiles.length > 0 && (
              <button type="button" role="tab" aria-selected={tab === "class"} className="tab" onClick={() => setTab("class")}>
                {t("class.tab")}
              </button>
            )}
            <button type="button" role="tab" aria-selected={studio} className="tab" onClick={() => setTab("studio")}>
              {t("studio.tab")}
            </button>
            <button type="button" role="tab" aria-selected={tab === "sync"} className="tab" onClick={() => setTab("sync")}>
              {t("sync.tab")}
            </button>
          </div>
          {tab === "class" ? (
            <ClassOverview
              onOpen={(id) => {
                setSelected(id);
                setTab("report");
              }}
            />
          ) : tab === "sync" ? <SyncPanel /> : studio ? <QuestionStudio /> : current ? <Report key={current} profileId={current} /> : <p>{t("parent.noProfiles")}</p>}
        </>
      )}
    </main>
  );
}

const REASON_GROUP: Record<string, string> = {
  session: "learn",
  lesson: "learn",
  patrol: "learn",
  legacy: "learn",
  fruit: "fruit",
  visit: "visit",
  checkout: "checkout",
};

/** Phần thưởng: vỏ sò kiếm từ đâu, đã tiêu bao nhiêu, nhà và đồ đã có. */
function RewardsReport({ profile }: { profile: Profile }) {
  const { t } = useTranslation();
  const groups: Record<string, number> = {};
  for (const [reason, n] of Object.entries(earnedByReason(profile.ledger))) {
    const g = REASON_GROUP[reason] ?? "other";
    groups[g] = (groups[g] ?? 0) + n;
  }
  const items = Object.values(profile.ledger.spent).filter((s) => s.item.startsWith("home:") && s.price > 0).length;
  return (
    <>
      <h3>{t("parent.rewards")}</h3>
      <p>
        {t("parent.house", { name: levelDef(houseLevel(profile.ledger)).name })} · {t("parent.itemsBought", { count: items })} ·{" "}
        {t("parent.shellsNow", { count: profile.shells })} · {t("parent.shellsSpent", { count: totalSpent(profile.ledger) })}
      </p>
      <ul className="rewards-breakdown">
        {["learn", "fruit", "visit", "checkout", "other"]
          .filter((g) => groups[g])
          .map((g) => (
            <li key={g}>
              {t(`parent.earn_${g}`)}: <strong>{groups[g]}</strong>
            </li>
          ))}
      </ul>
      <p className="parent-note">{t("parent.rewardsNote")}</p>
    </>
  );
}

/** Xem trước đúng những gì bạn bè sẽ thấy khi tham quan nhà (chưa chia sẻ gì cả). */
function FriendPreview({ profile, stage, conquered }: { profile: Profile; stage: CompanionStage; conquered: string[] }) {
  const { t } = useTranslation();
  const snap = homeSnapshot(profile, stage, conquered);
  return (
    <>
      <h3>{t("parent.friendsTitle")}</h3>
      <p className="friend-nick">
        <Asset k={levelDef(snap.level).asset} size="md" decorative /> {t("parent.friendsNick", { nickname: snap.nickname })}
      </p>
      <div className="friend-rooms">
        {Object.entries(snap.rooms).map(([id, r]) => {
          const room = roomDef(id);
          return room ? (
            <figure key={id} className="friend-room">
              <RoomScene room={room} layout={r.placed} wall={r.wall} floor={r.floor} mini />
              <figcaption>{room.name}</figcaption>
            </figure>
          ) : null;
        })}
      </div>
      <p className="parent-note">{t("parent.friendsNote")}</p>
    </>
  );
}

const GUIDE_KEY = "qdtt-parent-guide";
const GUIDE_ITEMS = ["assign", "tips", "worksheet", "cert", "class", "limit"] as const;

/** Thẻ "Góc phụ huynh có gì?" — tóm tắt tính năng, ẩn được (nhớ trong máy). */
function ParentGuide() {
  const { t } = useTranslation();
  const [hidden, setHidden] = useState(() => {
    try {
      return localStorage.getItem(GUIDE_KEY) === "1";
    } catch {
      return false;
    }
  });
  if (hidden) return null;
  return (
    <aside className="parent-guide" aria-label={t("guide.title")}>
      <h2>{t("guide.title")}</h2>
      <ul>
        {GUIDE_ITEMS.map((k) => (
          <li key={k}>{t(`guide.${k}`)}</li>
        ))}
      </ul>
      <button
        type="button"
        className="btn"
        onClick={() => {
          try {
            localStorage.setItem(GUIDE_KEY, "1");
          } catch {
            /* không lưu được thì chỉ ẩn trong lần này */
          }
          setHidden(true);
        }}
      >
        {t("guide.hide")}
      </button>
    </aside>
  );
}
