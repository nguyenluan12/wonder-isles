import { useState } from "react";
import { useTranslation } from "react-i18next";
import { leastUsedSpecies } from "../../../core/companion";
import { useGame } from "../../../state/GameProvider";
import type { Profile } from "../../../platform/storage/model";

const AGES = [3, 4, 5, 6, 7, 8, 9, 10, 11];
const GRADES = [5, 6, 7, 8, 9, 10];

/** Phụ huynh thêm một bé (tên + tuổi) mà không cần qua màn ấp trứng. */
export function AddChild({
  onAdded,
  onCancel,
}: {
  onAdded(p: Profile): void;
  onCancel?: () => void;
}) {
  const { t } = useTranslation();
  const createProfile = useGame((s) => s.createProfile);
  const siblings = useGame((s) => s.profiles);
  const [name, setName] = useState("");
  const [age, setAge] = useState(6);
  const [busy, setBusy] = useState(false);
  return (
    <form
      className="studio-form add-child"
      aria-label={t("adult.addChild")}
      onSubmit={async (e) => {
        e.preventDefault();
        if (!name.trim() || busy) return;
        setBusy(true);
        const p = await createProfile({
          name: name.trim(),
          age,
          species: leastUsedSpecies(siblings.map((p) => p.companionSpecies)),
          select: false,
        });
        setBusy(false);
        setName("");
        onAdded(p);
      }}
    >
      <h3>{t("adult.addChild")}</h3>
      <label>
        {t("adult.childName")}
        <input
          value={name}
          maxLength={20}
          onChange={(e) => setName(e.target.value)}
        />
      </label>
      <label>
        {t("adult.childAge")}
        <select value={age} onChange={(e) => setAge(Number(e.target.value))}>
          {AGES.map((a) => (
            <option key={a} value={a}>
              {t("adult.ageOption", { count: a })}
            </option>
          ))}
        </select>
      </label>
      <div className="studio-form-actions">
        <button
          type="submit"
          className="btn btn-primary"
          disabled={!name.trim() || busy}
        >
          {t("adult.add")}
        </button>
        {onCancel && (
          <button type="button" className="btn" onClick={onCancel}>
            {t("adult.cancel")}
          </button>
        )}
      </div>
    </form>
  );
}

/** Tên trong danh sách dán vào: bỏ dòng trống, số thứ tự đầu dòng ("1. An"), trùng lặp. */
export function parseNames(text: string): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of text.split(/\r?\n|[,;\t]/)) {
    const name = raw
      .replace(/^\s*\d+[.)]?\s*/, "")
      .trim()
      .slice(0, 20);
    const key = name.toLocaleLowerCase("vi");
    if (!name || seen.has(key)) continue;
    seen.add(key);
    out.push(name);
  }
  return out;
}

/** Giáo viên dán danh sách tên → mỗi bạn một hồ sơ (cùng lớp/tuổi), bỏ qua tên đã có. */
export function AddStudents() {
  const { t } = useTranslation();
  const profiles = useGame((s) => s.profiles);
  const createProfile = useGame((s) => s.createProfile);
  const [text, setText] = useState("");
  const [age, setAge] = useState(6);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [open, setOpen] = useState(() => profiles.length === 0);
  const existing = new Set(profiles.map((p) => p.name.toLocaleLowerCase("vi")));
  const names = parseNames(text);
  const fresh = names.filter((n) => !existing.has(n.toLocaleLowerCase("vi")));
  return (
    <>
      <details
        className="studio-paste add-students"
        open={open}
        onToggle={(e) => setOpen(e.currentTarget.open)}
      >
        <summary>{t("adult.addStudents")}</summary>
        {profiles.length === 0 && <p>{t("adult.noStudents")}</p>}
        <label>
          {t("adult.studentNames")}
          <textarea
            rows={6}
            value={text}
            placeholder={"1. Nguyễn An\n2. Trần Bình\n3. Lê Chi"}
            onChange={(e) => setText(e.target.value)}
          />
        </label>
        <label className="limit">
          {t("adult.grade")}{" "}
          <select value={age} onChange={(e) => setAge(Number(e.target.value))}>
            {GRADES.map((g) => (
              <option key={g} value={g}>
                {t(`adult.grade_${g}`)}
              </option>
            ))}
          </select>
        </label>
        <p className="studio-help">{t("adult.studentsHelp")}</p>
        <button
          type="button"
          className="btn btn-primary"
          disabled={fresh.length === 0 || busy}
          onClick={async () => {
            setBusy(true);
            const taken = profiles.map((p) => p.companionSpecies);
            for (const name of fresh) {
              const species = leastUsedSpecies(taken);
              taken.push(species);
              await createProfile({ name, age, species, select: false });
            }
            const skipped = names.length - fresh.length;
            setMessage(
              t("adult.addedStudents", { count: fresh.length }) +
                (skipped ? ` ${t("adult.skipped", { count: skipped })}` : ""),
            );
            setText("");
            setBusy(false);
          }}
        >
          {t("adult.addN", { count: fresh.length })}
        </button>
      </details>
      {message && (
        <p role="status" className="account-notice">
          {message}
        </p>
      )}
    </>
  );
}
