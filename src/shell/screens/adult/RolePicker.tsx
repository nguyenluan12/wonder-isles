import { useTranslation } from "react-i18next";
import { Asset } from "../../components/Asset";
import type { AdultRole } from "./role";

/** "Bạn là…": chọn phụ huynh hay giáo viên — mỗi vai trò thấy đúng những gì mình cần. */
export function RolePicker({ onPick }: { onPick(r: AdultRole): void }) {
  const { t } = useTranslation();
  return (
    <section className="role-picker" aria-labelledby="role-title">
      <h2 id="role-title">{t("adult.whoAreYou")}</h2>
      <div className="role-cards">
        {(["parent", "teacher"] as const).map((r) => (
          <button key={r} type="button" className="role-card" onClick={() => onPick(r)}>
            <Asset k={r === "parent" ? "ui-parent" : "ui-teacher"} size="xl" decorative />
            <strong>{t(`adult.${r}`)}</strong>
            <span>{t(`adult.${r}Help`)}</span>
          </button>
        ))}
      </div>
      <p className="studio-help">{t("adult.pickLater")}</p>
    </section>
  );
}
