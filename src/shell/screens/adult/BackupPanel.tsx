import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useGame } from "../../../state/GameProvider";
import { Asset } from "../../components/Asset";

/** Sao lưu / khôi phục toàn bộ dữ liệu bằng file — chuyển máy không cần tài khoản. */
export function BackupPanel() {
  const { t } = useTranslation();
  const exportData = useGame((s) => s.exportData);
  const restoreData = useGame((s) => s.restoreData);
  const [message, setMessage] = useState<string | null>(null);

  const download = async () => {
    const data = await exportData();
    const url = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `quan-dao-sao-luu-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.append(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const restore = async (file: File | undefined) => {
    if (!file) return;
    const r = await restoreData(await file.text());
    setMessage(r ? t("backup.restored", r) : t("backup.invalid"));
  };

  return (
    <section className="backup-panel">
      <h3>{t("backup.title")}</h3>
      <p>{t("backup.intro")}</p>
      <div className="studio-files">
        <button type="button" className="btn btn-small" onClick={() => void download()}>
          <Asset k="ui-download" size="sm" decorative /> {t("backup.download")}
        </button>
        <label className="btn btn-small file-btn">
          <Asset k="ui-upload" size="sm" decorative /> {t("backup.restore")}
          <input type="file" accept=".json,application/json" onChange={(e) => void restore(e.target.files?.[0])} />
        </label>
      </div>
      {message && (
        <p role="status" className="account-notice">
          {message}
        </p>
      )}
      <p className="studio-help">{t("backup.privacy")}</p>
    </section>
  );
}
