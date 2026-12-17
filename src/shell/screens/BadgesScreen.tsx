import { useTranslation } from "react-i18next";
import { BADGES, earnedBadges } from "../../core/badges";
import { Asset } from "../components/Asset";
import { TopBar } from "../components/TopBar";
import { badgeInputOf, useActive } from "../hooks";

export function BadgesScreen() {
  const { t } = useTranslation();
  const { profile, progress } = useActive();
  const earned = new Set(earnedBadges(badgeInputOf(profile, progress)));

  return (
    <main className="screen badges-screen">
      <TopBar back="/map" title={t("badges.title")} />
      <p className="badges-count">{t("badges.count", { count: earned.size, total: BADGES.length })}</p>
      <ul className="badge-grid">
        {BADGES.map((b) => {
          const has = earned.has(b.id);
          return (
            <li
              key={b.id}
              className={`badge ${has ? "badge-earned" : "badge-locked"}`}
              aria-label={`${b.name}${has ? "" : ` — ${t("badges.locked")}`}`}
            >
              <Asset k={b.asset} size="xl" />
              <strong>{b.name}</strong>
              <span>{b.description}</span>
            </li>
          );
        })}
      </ul>
    </main>
  );
}
