import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import { homeItem } from "../../../core/home";
import { useGame } from "../../../state/GameProvider";
import { useActive } from "../../hooks";
import { Asset } from "../Asset";

/** Heo đất: món bé đang để dành + thanh tiến độ. `compact` dùng trên bản đồ (bấm để vào nhà). */
export function GoalCard({ compact = false }: { compact?: boolean }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { profile } = useActive();
  const setGoal = useGame((s) => s.setHomeGoal);
  const goal = profile.home.goal ? homeItem(profile.home.goal) : undefined;

  if (!goal) {
    if (compact) return null;
    return (
      <section className="goal-card" aria-label={t("home.goalTitle")}>
        <h2>
          <Asset k="ui-piggy" size="sm" decorative /> {t("home.goalTitle")}
        </h2>
        <p>{t("home.goalNone")}</p>
      </section>
    );
  }

  const missing = Math.max(0, goal.price - profile.shells);
  const pct = Math.min(100, Math.round((profile.shells / goal.price) * 100));
  const text = missing > 0 ? t("home.goalNeed", { count: missing, name: goal.name }) : t(compact ? "home.goalReady" : "home.goalReadyHome", { name: goal.name });
  const body = (
    <>
      <span className="goal-pig" aria-hidden>
        <Asset k="ui-piggy" size={compact ? "md" : "lg"} decorative />
        <span className="goal-item">
          <Asset k={goal.asset} size="sm" decorative />
        </span>
      </span>
      <span className="goal-main">
        <span className="goal-text">{text}</span>
        <span className="goal-bar" role="progressbar" aria-valuemin={0} aria-valuemax={goal.price} aria-valuenow={Math.min(profile.shells, goal.price)} aria-label={t("map.goal", { name: goal.name })}>
          <span style={{ width: `${pct}%` }} data-ready={missing === 0 || undefined} />
        </span>
      </span>
    </>
  );

  if (compact) {
    return (
      <button type="button" className={`goal-card goal-compact ${missing === 0 ? "goal-ready" : ""}`} onClick={() => navigate("/home")}>
        {body}
      </button>
    );
  }
  return (
    <section className={`goal-card ${missing === 0 ? "goal-ready" : ""}`} aria-label={t("home.goalTitle")}>
      <h2>
        <Asset k="ui-piggy" size="sm" decorative /> {t("home.goalTitle")}
      </h2>
      <div className="goal-row">{body}</div>
      <button type="button" className="btn btn-ghost goal-clear" onClick={() => void setGoal(null)}>
        {t("home.goalClear")}
      </button>
    </section>
  );
}
