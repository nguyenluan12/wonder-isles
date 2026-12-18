import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { getSubjects } from "../../content/registry";
import { useGame } from "../../state/GameProvider";
import { classCsv, classRow, type ClassRow } from "./classReport";

/**
 * Tab "Lớp học": mọi hồ sơ trên máy trong một bảng (giáo viên / gia đình nhiều con),
 * tải CSV mở bằng Excel, in. Chạm tên bé để mở báo cáo riêng của bé.
 */
export function ClassOverview({ onOpen }: { onOpen(profileId: string): void }) {
  const { t } = useTranslation();
  const profiles = useGame((s) => s.profiles);
  const getReport = useGame((s) => s.getReport);
  const [rows, setRows] = useState<ClassRow[] | null>(null);

  useEffect(() => {
    let alive = true;
    void Promise.all(profiles.map((p) => getReport(p.id))).then((reports) => {
      if (!alive) return;
      const subjects = getSubjects();
      setRows(reports.flatMap((r) => (r ? [classRow(r, subjects)] : [])).sort((a, b) => a.name.localeCompare(b.name, "vi")));
    });
    return () => {
      alive = false;
    };
  }, [profiles, getReport]);

  if (!rows) return null;
  const errorLabel = (tag: string) => t(`errorTags.${tag.replaceAll(".", "_")}`, { defaultValue: tag });
  const download = () => {
    const blob = new Blob([classCsv(rows, errorLabel)], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `bao-cao-lop-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.append(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };
  const idle = rows.filter((r) => r.weekMinutes === 0).length;

  return (
    <section className="report class-overview">
      <p className="parent-note">{t("class.intro", { count: rows.length })}</p>
      {idle > 0 && <p className="class-idle">{t("class.idle", { count: idle })}</p>}
      <div className="class-table-wrap">
        <table className="class-table" aria-label={t("class.title")}>
          <thead>
            <tr>
              <th scope="col">{t("class.name")}</th>
              <th scope="col">{t("class.stars")}</th>
              <th scope="col">{t("class.regions")}</th>
              <th scope="col">{t("class.minutes")}</th>
              <th scope="col">{t("class.weakest")}</th>
              <th scope="col">{t("class.error")}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <th scope="row">
                  <button type="button" className="link-btn" onClick={() => onOpen(r.id)}>
                    {r.name}
                  </button>
                  <span className="class-age">{t("class.age", { count: r.age })}</span>
                </th>
                <td>{r.stars}</td>
                <td>
                  {r.conquered}/{r.regionsTotal}
                </td>
                <td className={r.weekMinutes === 0 ? "class-zero" : undefined}>{r.weekMinutes}</td>
                <td>
                  {r.weakest ? (
                    <>
                      {r.weakest.name} <span className={r.weakest.mastery < 50 ? "class-low" : "class-mid"}>{r.weakest.mastery}%</span>
                    </>
                  ) : (
                    "—"
                  )}
                </td>
                <td>{r.topError ? errorLabel(r.topError) : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="class-actions">
        <button type="button" className="btn btn-primary" onClick={download}>
          {t("class.csv")}
        </button>
        <button type="button" className="btn" onClick={() => window.print()}>
          {t("class.print")}
        </button>
      </div>
    </section>
  );
}
