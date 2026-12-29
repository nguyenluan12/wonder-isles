import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { CustomQuestion } from "../../../content/custom";
import { getSubjects } from "../../../content/registry";
import type { Tier } from "../../../content/types";
import { bankQuestions, bankRegions } from "./bankSet";
import { answerSummary } from "./draft";

const TIERS: Tier[] = ["mam", "choi", "tan"];
const COUNTS = [6, 10, 15];

/** Lấy câu trắc nghiệm soạn sẵn của các đảo (Tiếng Anh, Vật lý…) vào bộ đề đang mở — giữ nguyên hình. */
export function BankPanel({ onAdd }: { onAdd(qs: Omit<CustomQuestion, "id">[]): Promise<void> }) {
  const { t } = useTranslation();
  const subjects = getSubjects();
  const [tier, setTier] = useState<Tier>("choi");
  const regions = bankRegions(subjects, tier);
  const [regionId, setRegionId] = useState("");
  const [count, setCount] = useState(10);
  const [seed, setSeed] = useState(() => Math.floor(Date.now() / 1000) % 100000);
  const [note, setNote] = useState<string | null>(null);
  const chosen = regions.find((r) => r.region.id === regionId) ?? regions[0];
  const questions = chosen ? bankQuestions(subjects, chosen.region.id, tier, count, seed) : [];

  return (
    <>
      <details className="studio-paste studio-math">
        <summary>{t("studio.bank")}</summary>
        <p>{t("studio.bankHelp")}</p>
        <div className="studio-math-grid">
          <label>
            {t("studio.bankTier")}
            <select value={tier} onChange={(e) => setTier(e.target.value as Tier)}>
              {TIERS.map((x) => (
                <option key={x} value={x}>
                  {t(`tiers.${x}`)}
                </option>
              ))}
            </select>
          </label>
          <label>
            {t("studio.bankRegion")}
            <select value={chosen?.region.id ?? ""} onChange={(e) => setRegionId(e.target.value)}>
              {regions.map(({ subject, region, count: n }) => (
                <option key={region.id} value={region.id}>
                  {subject.island.name} · {region.name} ({n})
                </option>
              ))}
            </select>
          </label>
          <label>
            {t("studio.bankCount")}
            <select value={count} onChange={(e) => setCount(Number(e.target.value))}>
              {COUNTS.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>
        </div>
        <ol className="studio-math-preview studio-bank-preview" aria-label={t("studio.bankPreview")}>
          {questions.map((q, i) => (
            <li key={`${i}:${q.prompt}`}>
              {q.prompt} <strong>{answerSummary({ id: "preview", ...q })}</strong>
            </li>
          ))}
        </ol>
        <div className="studio-row">
          <button type="button" className="btn" onClick={() => setSeed((s) => s + 1)}>
            {t("studio.bankAnother")}
          </button>
          <button
            type="button"
            className="btn btn-primary"
            disabled={questions.length === 0}
            onClick={async () => {
              await onAdd(questions);
              setNote(t("studio.bankAdded", { count: questions.length }));
              setSeed((s) => s + 1);
            }}
          >
            {t("studio.bankAdd", { count: questions.length })}
          </button>
        </div>
      </details>
      {note && (
        <p role="status" className="paste-status">
          {note}
        </p>
      )}
    </>
  );
}
