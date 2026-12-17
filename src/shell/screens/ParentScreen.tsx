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
import { skillsForTier } from "../hooks";

const LIMITS = [null, 15, 30, 45, 60, 90];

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
  const { t } = useTranslation();
  const getReport = useGame((s) => s.getReport);
  const saveSettings = useGame((s) => s.saveSettings);
  const deleteProfile = useGame((s) => s.deleteProfile);
  const setTier = useGame((s) => s.setTier);
  const [report, setReport] = useState<ProfileReport | null>(null);

  useEffect(() => {
    let alive = true;
    void getReport(profileId).then((r) => alive && setReport(r));
    return () => {
      alive = false;
    };
  }, [profileId, getReport]);

  if (!report) return null;
  const { profile, progress, settings, week } = report;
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

      <h3>{t("parent.week")}</h3>
      <WeekChart week={week} limitMinutes={settings.dailyLimitMinutes} />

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
            const next = { dailyLimitMinutes: e.target.value === "" ? null : Number(e.target.value) };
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
            <li key={tag}>
              {t(`errorTags.${tag.replaceAll(".", "_")}`, { defaultValue: tag })} — {t("parent.times", { count: n })}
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
  const [tab, setTab] = useState<"report" | "studio" | "sync">("report");
  const studio = tab === "studio";
  const current = selected && profiles.some((p) => p.id === selected) ? selected : (profiles[0]?.id ?? null);

  return (
    <main className="screen parent-screen">
      <TopBar back="/" title={t("parent.title")} />
      {!unlocked ? (
        <ParentGate onPass={() => setUnlocked(true)} />
      ) : (
        <>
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
            <button type="button" role="tab" aria-selected={studio} className="tab" onClick={() => setTab("studio")}>
              {t("studio.tab")}
            </button>
            <button type="button" role="tab" aria-selected={tab === "sync"} className="tab" onClick={() => setTab("sync")}>
              {t("sync.tab")}
            </button>
          </div>
          {tab === "sync" ? <SyncPanel /> : studio ? <QuestionStudio /> : current ? <Report key={current} profileId={current} /> : <p>{t("parent.noProfiles")}</p>}
        </>
      )}
    </main>
  );
}
