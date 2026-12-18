import { useState } from "react";
import { useTranslation } from "react-i18next";
import { getSubjects } from "../../content/registry";
import type { Tier } from "../../content/types";
import type { ProfileProgress, ProfileSettings } from "../../platform/storage/model";
import { regionsForTier } from "../hooks";
import { assignmentStatus } from "../suggest";

export const NOTE_MAX = 80;

/** Danh sách vùng theo đảo cho một dải tuổi — dùng trong ô chọn "Giao bài". */
export function RegionOptions({ tier }: { tier: Tier }) {
  return (
    <>
      {getSubjects().map((s) => {
        const regions = regionsForTier(s, tier);
        if (regions.length === 0) return null;
        return (
          <optgroup key={s.id} label={s.island.name}>
            {regions.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </optgroup>
        );
      })}
    </>
  );
}

/** Giao bài cho một bé: chọn vùng + lời nhắn; thú sẽ gợi ý vùng này trước trên bản đồ. */
export function AssignPanel({
  tier,
  progress,
  settings,
  onSave,
}: {
  tier: Tier;
  progress: ProfileProgress;
  settings: ProfileSettings;
  onSave(next: ProfileSettings): Promise<void>;
}) {
  const { t } = useTranslation();
  const [region, setRegion] = useState(settings.assignedRegion ?? "");
  const [note, setNote] = useState(settings.assignedNote ?? "");
  const [saved, setSaved] = useState(false);
  const status = assignmentStatus(getSubjects(), tier, progress, settings.assignedRegion);
  return (
    <form
      className="assign-panel"
      aria-label={t("assign.title")}
      onSubmit={async (e) => {
        e.preventDefault();
        const trimmed = note.trim().slice(0, NOTE_MAX);
        await onSave({ ...settings, assignedRegion: region || null, assignedNote: region && trimmed ? trimmed : undefined });
        setSaved(true);
      }}
    >
      <h3>{t("assign.title")}</h3>
      <p className="parent-note">{t("assign.intro")}</p>
      {status && (
        <p className={`assign-status ${status.conquered ? "assign-done" : ""}`}>
          {status.conquered
            ? t("assign.done", { region: status.regionName })
            : t("assign.doing", { region: status.regionName, done: status.done, total: status.total })}
        </p>
      )}
      <label className="limit">
        {t("assign.region")}{" "}
        <select
          value={region}
          onChange={(e) => {
            setRegion(e.target.value);
            setSaved(false);
          }}
        >
          <option value="">{t("assign.none")}</option>
          <RegionOptions tier={tier} />
        </select>
      </label>
      <label className="limit">
        {t("assign.note")}{" "}
        <input
          type="text"
          value={note}
          maxLength={NOTE_MAX}
          placeholder={t("assign.notePlaceholder")}
          disabled={!region}
          onChange={(e) => {
            setNote(e.target.value);
            setSaved(false);
          }}
        />
      </label>
      <button type="submit" className="btn btn-primary">
        {t("assign.save")}
      </button>
      {saved && <span className="assign-saved" role="status">{t("assign.saved")}</span>}
    </form>
  );
}
