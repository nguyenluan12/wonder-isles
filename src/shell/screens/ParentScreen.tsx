import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { getSubjects } from "../../content/registry";
import { TIERS, type Tier } from "../../content/types";
import { isRegionConquered, totalStars } from "../../core/progression";
import { useGame } from "../../state/GameProvider";
import type { ProfileProgress } from "../../platform/storage/model";
import type { ProfileReport } from "../../state/gameStore";
import { TopBar } from "../components/TopBar";
import { WeekChart } from "../components/WeekChart";
import { QuestionStudio } from "./QuestionStudio";
import { AccountPanel } from "./adult/AccountPanel";
import { BackupPanel } from "./adult/BackupPanel";
import { AddChild, AddStudents } from "./adult/AddChildren";
import { RolePicker } from "./adult/RolePicker";
import { useAdultRole, type AdultRole } from "./adult/role";
import { CompanionArt } from "../components/CompanionArt";
import { ClassOverview } from "./ClassOverview";
import { AssignPanel } from "./AssignPanel";
import { ClassJoinBox } from "./adult/ClassJoinBox";
import { OnlineClasses } from "./adult/OnlineClasses";
import { Certificate } from "../components/Certificate";
import { WorksheetPanel } from "./WorksheetPanel";
import { weekSummary } from "./weekSummary";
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

/** Báo cáo một bé. `preset`: báo cáo có sẵn (bé ở lớp trên mạng) — chỉ đọc, chỉ phần Tổng quan. */
function Report({ profileId, preset }: { profileId: string; preset?: ProfileReport }) {
  const { t, i18n } = useTranslation();
  const getReport = useGame((s) => s.getReport);
  const saveSettings = useGame((s) => s.saveSettings);
  const deleteProfile = useGame((s) => s.deleteProfile);
  const setTier = useGame((s) => s.setTier);
  const [report, setReport] = useState<ProfileReport | null>(null);
  const [cert, setCert] = useState<string | null>(null);
  const [part, setPart] = useState<"overview" | "work" | "settings">("overview");

  useEffect(() => {
    if (preset) return setReport(preset);
    let alive = true;
    void getReport(profileId).then((r) => alive && setReport(r));
    return () => {
      alive = false;
    };
  }, [profileId, getReport, preset]);

  if (!report) return null;
  const { profile, progress, settings, week, homeWeek } = report;
  const weekTotal = week.reduce((sum, d) => sum + d.seconds, 0);
  const regions = getSubjects().flatMap((s) => s.regions.filter((r) => skillsForTier(s, r, profile.tier).length > 0));
  const conquered = regions.filter((r) => isRegionConquered(r, progress.nodes)).length;
  const errors = Object.entries(progress.errorTags)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  const PARTS = ["overview", "work", "settings"] as const;
  return (
    <section className="report">
      <header className="report-head">
        <span className="report-avatar">
          <CompanionArt species={profile.companionSpecies} stage={1} />
        </span>
        <div>
          <h2 className="report-name">{profile.name}</h2>
          <p>
            {t("adult.ageOption", { count: profile.age })} · {t(`tiers.${profile.tier}`)} · {t("parent.stars", { count: totalStars(progress.nodes) })} ·{" "}
            {t("parent.conquered", { done: conquered, total: regions.length })}
          </p>
        </div>
      </header>
      {preset && <p className="parent-note">{t("online.readOnly")}</p>}
      {!preset && (
      <div className="tabs report-tabs" role="tablist" aria-label={t("adult.reportSections")}>
        {PARTS.map((k) => (
          <button key={k} type="button" role="tab" className="tab" aria-selected={part === k} onClick={() => setPart(k)}>
            {t(`adult.sub_${k}`)}
          </button>
        ))}
      </div>
      )}

      {part === "overview" && (
        <>
          <aside className="week-summary" aria-label={t("summary.title", { name: profile.name })}>
            <h3>{t("summary.title", { name: profile.name })}</h3>
            <ul>
              {weekSummary(report, getSubjects()).map((l) => (
                <li key={l.key}>{t(`summary.${l.key}`, l.values)}</li>
              ))}
            </ul>
          </aside>
      <h3>{t("parent.week")}</h3>
      <WeekChart week={week} limitMinutes={settings.dailyLimitMinutes} />
      {weekTotal > 0 && (
        <p className="parent-note">
          {t("parent.homeTime", { home: Math.round(homeWeek / 60), learn: Math.round((weekTotal - homeWeek) / 60) })}
        </p>
      )}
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
      <CustomMissed name={profile.name} tallies={progress.questions} />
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
      {!preset && <RewardsReport profile={profile} />}
          <div className="report-actions">
        <button type="button" className="btn print-btn" onClick={() => window.print()}>
          {t("class.print")}
        </button>
          </div>
        </>
      )}

      {part === "work" && (
        <>
      <ClassJoinBox
        profileId={profile.id}
        settings={settings}
        onChange={async () => {
          const next = await getReport(profile.id);
          if (next) setReport(next);
        }}
      />
      <AssignPanel
        tier={profile.tier}
        progress={progress}
        settings={settings}
        onSave={async (next) => {
          await saveSettings(profile.id, next);
          setReport({ ...report, settings: next });
        }}
      />
          <div className="report-actions">
        <WorksheetPanel profile={profile} progress={progress} />
          </div>
        </>
      )}

      {part === "settings" && (
        <>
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
      <FriendPreview profile={profile} stage={companionStage(totalStars(progress.nodes))} conquered={Object.keys(progress.regions)} />
      <button
        type="button"
        className="btn btn-danger"
        onClick={() => {
          if (window.confirm(t("parent.confirmDelete", { name: profile.name }))) void deleteProfile(profile.id);
        }}
      >
        {t("parent.deleteProfile")}
      </button>
        </>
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
    </section>
  );
}

type Section = "children" | "class" | "studio" | "account";
const SECTIONS: Record<AdultRole, Section[]> = { parent: ["children", "studio", "account"], teacher: ["class", "studio", "account"] };
const SECTION_ICON: Record<Section, string> = { children: "ui-child", class: "ui-teacher", studio: "ui-pencil", account: "ui-account" };

export function ParentScreen() {
  const { t } = useTranslation();
  const [unlocked, setUnlocked] = useState(false);
  const [role, setRole] = useAdultRole();
  const title = !unlocked || !role ? t("adult.titleChoose") : role === "parent" ? t("adult.titleParent") : t("adult.titleTeacher");

  return (
    <main className="screen parent-screen">
      <TopBar back="/" title={title} />
      {!unlocked ? (
        <ParentGate onPass={() => setUnlocked(true)} />
      ) : !role ? (
        <RolePicker onPick={setRole} />
      ) : (
        <AdultArea key={role} role={role} onSwitch={() => setRole(null)} />
      )}
    </main>
  );
}

/** Khu người lớn sau khi chọn vai trò: thanh mục rõ ràng, mỗi vai trò thấy đúng phần của mình. */
function AdultArea({ role, onSwitch }: { role: AdultRole; onSwitch(): void }) {
  const { t } = useTranslation();
  const profiles = useGame((s) => s.profiles);
  const recovery = useGame((s) => s.sync.recovery || s.sync.notice);
  const [section, setSection] = useState<Section>(recovery ? "account" : SECTIONS[role][0]!);
  const [selected, setSelected] = useState<string | null>(null);
  const [onlineChild, setOnlineChild] = useState<ProfileReport | null>(null);
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState<string | null>(null);
  const child = selected && profiles.some((p) => p.id === selected) ? selected : role === "parent" ? (profiles[0]?.id ?? null) : null;

  return (
    <>
      <div className="adult-head">
        <span className="role-badge">
          <Asset k={role === "parent" ? "ui-parent" : "ui-teacher"} size="sm" decorative /> {role === "parent" ? t("adult.roleParent") : t("adult.roleTeacher")}
        </span>
        <button type="button" className="link-btn" onClick={onSwitch}>
          {t("adult.switchRole")}
        </button>
      </div>
      <ParentGuide role={role} />
      <nav className="tabs adult-sections" role="tablist" aria-label={t("adult.sections")}>
        {SECTIONS[role].map((k) => (
          <button
            key={k}
            type="button"
            role="tab"
            className="tab"
            aria-selected={section === k}
            onClick={() => {
              setSection(k);
              if (k === "class") setSelected(null);
            }}
          >
            <Asset k={SECTION_ICON[k]} size="sm" decorative /> {t(`adult.section${k[0]!.toUpperCase()}${k.slice(1)}`)}
          </button>
        ))}
      </nav>

      {section === "children" && (
        <>
          <div className="tabs child-picker" role="tablist" aria-label={t("adult.pickChild")}>
            {profiles.map((p) => (
              <button
                type="button"
                role="tab"
                aria-selected={p.id === child && !adding}
                key={p.id}
                className="tab child-tab"
                onClick={() => {
                  setSelected(p.id);
                  setAdding(false);
                }}
              >
                {p.name}
              </button>
            ))}
            <button type="button" className="tab tab-add" aria-pressed={adding} onClick={() => setAdding(true)}>
              <Asset k="ui-plus" size="sm" decorative /> {t("adult.addChild")}
            </button>
          </div>
          {added && (
            <p role="status" className="account-ok">
              {t("adult.addedChild", { name: added })}
            </p>
          )}
          {adding || profiles.length === 0 ? (
            <>
              {profiles.length === 0 && <p>{t("adult.noChildren")}</p>}
              <AddChild
                onAdded={(p) => {
                  setAdded(p.name);
                  setSelected(p.id);
                  setAdding(false);
                }}
                onCancel={profiles.length > 0 ? () => setAdding(false) : undefined}
              />
            </>
          ) : (
            child && <Report key={child} profileId={child} />
          )}
        </>
      )}

      {section === "class" &&
        (onlineChild ? (
          <>
            <button type="button" className="btn btn-small back-to-class" onClick={() => setOnlineChild(null)}>
              ← {t("adult.backToClass")}
            </button>
            <Report key={onlineChild.profile.id} profileId={onlineChild.profile.id} preset={onlineChild} />
          </>
        ) : child ? (
          <>
            <button type="button" className="btn btn-small back-to-class" onClick={() => setSelected(null)}>
              ← {t("adult.backToClass")}
            </button>
            <Report key={child} profileId={child} />
          </>
        ) : (
          <>
            <AddStudents />
            {profiles.length > 0 && <ClassOverview onOpen={(id) => setSelected(id)} />}
            <OnlineClasses onOpen={setOnlineChild} />
          </>
        ))}

      {section === "studio" && <QuestionStudio />}
      {section === "account" && (
        <>
          <AccountPanel />
          <BackupPanel />
        </>
      )}
    </>
  );
}

const REASON_GROUP: Record<string, string> = {
  session: "learn",
  lesson: "learn",
  chest: "learn",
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

const GUIDE: Record<AdultRole, { key: string; title: string; items: string[] }> = {
  parent: { key: "qdtt-parent-guide", title: "guide.title", items: ["assign", "class", "tips", "worksheet", "studio", "cert", "limit"] },
  teacher: {
    key: "qdtt-teacher-guide",
    title: "guide.titleTeacher",
    items: ["teacher_add", "teacher_class", "teacher_online", "teacher_assign", "teacher_studio", "teacher_account"],
  },
};

/** Thẻ "Góc … có gì?" theo vai trò — tóm tắt tính năng, ẩn được (nhớ trong máy). */
function ParentGuide({ role }: { role: AdultRole }) {
  const { t } = useTranslation();
  const guide = GUIDE[role];
  const [hidden, setHidden] = useState(() => {
    try {
      return localStorage.getItem(guide.key) === "1";
    } catch {
      return false;
    }
  });
  if (hidden) return null;
  return (
    <aside className="parent-guide" aria-label={t(guide.title)}>
      <h2>{t(guide.title)}</h2>
      <ul>
        {guide.items.map((k) => (
          <li key={k}>{t(`guide.${k}`)}</li>
        ))}
      </ul>
      <button
        type="button"
        className="btn"
        onClick={() => {
          try {
            localStorage.setItem(guide.key, "1");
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

/** Câu tự soạn bé còn sai (sai nhiều nhất trước) — để bố mẹ ôn đúng chỗ hoặc sửa câu cho rõ. */
function CustomMissed({ name, tallies }: { name: string; tallies: ProfileProgress["questions"] }) {
  const { t } = useTranslation();
  const questions = useGame((s) => s.customQuestions);
  if (!tallies) return null;
  const missed = questions
    .map((q) => ({ q, tally: tallies[q.id] }))
    .filter((x) => x.tally && x.tally.wrong > 0)
    .sort((a, b) => b.tally!.wrong - a.tally!.wrong)
    .slice(0, 6);
  if (missed.length === 0) return null;
  const title = t("parent.customMissed", { name });
  return (
    <section aria-label={title} className="q-results">
      <h3>{title}</h3>
      <ol>
        {missed.map(({ q, tally }) => (
          <li key={q.id}>
            <span className="q-prompt">{q.prompt}</span>
            <span className="q-stat">{t("parent.customTally", { wrong: tally!.wrong, right: tally!.right })}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}
