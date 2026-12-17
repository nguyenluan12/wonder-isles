import type { ReactNode } from "react";
import { useNavigate } from "react-router";
import { useTranslation } from "react-i18next";
import { Asset } from "./Asset";

export function TopBar({ back, title, children }: { back?: string; title?: string; children?: ReactNode }) {
  const navigate = useNavigate();
  const { t } = useTranslation();
  return (
    <header className="topbar">
      {back && (
        <button type="button" className="icon-btn" aria-label={t("common.back")} onClick={() => navigate(back)}>
          <Asset k="ui-back" size="md" decorative />
        </button>
      )}
      {title && <h1 className="topbar-title">{title}</h1>}
      <div className="topbar-right">{children}</div>
    </header>
  );
}

export function Counter({ icon, value, label }: { icon: string; value: number; label: string }) {
  return (
    <span className="counter" aria-label={`${label}: ${value}`}>
      <Asset k={icon} size="sm" decorative /> {value}
    </span>
  );
}
