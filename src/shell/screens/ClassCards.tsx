import { useTranslation } from "react-i18next";
import type { ProfileReport } from "../../state/gameStore";
import { CompanionArt } from "../components/CompanionArt";
import { SPECIES_NAMES } from "../components/Companion";

/**
 * Thẻ tên cả lớp: dán lên bàn hoặc đeo cổ. Mỗi thẻ có tên và thú đồng hành — đúng hình bé thấy ở màn chọn hồ sơ —
 * để các bạn nhỏ chưa đọc thạo vẫn tìm ra hồ sơ của mình trên máy dùng chung.
 */
export function ClassCards({ reports, onClose }: { reports: ProfileReport[]; onClose(): void }) {
  const { t } = useTranslation();
  return (
    <div className="cert-overlay" role="dialog" aria-modal="true" aria-label={t("class.cardsTitle")}>
      <div className="ws-controls">
        <span>{t("class.cardsIntro")}</span>
      </div>
      <div className="class-cards print-sheet">
        {reports.map((r) => (
          <article key={r.profile.id} className="name-card" aria-label={t("class.cardOf", { name: r.profile.name })}>
            <span className="name-card-art">
              <CompanionArt species={r.profile.companionSpecies} stage={1} />
            </span>
            <strong className="name-card-name">{r.profile.name}</strong>
            <span className="name-card-tip">{t("class.cardTip", { species: SPECIES_NAMES[r.profile.companionSpecies] })}</span>
          </article>
        ))}
      </div>
      <div className="cert-actions">
        <button type="button" className="btn" onClick={onClose}>
          {t("common.close")}
        </button>
        <button type="button" className="btn btn-primary" onClick={() => window.print()}>
          {t("class.cardsPrint")}
        </button>
      </div>
    </div>
  );
}
