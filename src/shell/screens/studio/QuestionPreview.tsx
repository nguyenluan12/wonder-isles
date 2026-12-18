import { useState } from "react";
import { useTranslation } from "react-i18next";
import { previewItem, type CustomQuestion } from "../../../content/custom";
import { getPlugin } from "../../../minigames/registry";
import { PluginBoundary } from "../../play/PluginBoundary";

/** "Chơi thử": người lớn chơi câu vừa soạn bằng đúng mini-game bé sẽ gặp. */
export function QuestionPreview({ question, onClose }: { question: Omit<CustomQuestion, "id"> & { id?: string }; onClose(): void }) {
  const { t } = useTranslation();
  const [round, setRound] = useState(0);
  const [result, setResult] = useState<boolean | null>(null);
  const item = previewItem({ id: question.id ?? "preview", ...question });
  if (!item) return null;
  const { Component } = getPlugin(item.minigame);
  return (
    <div className="cert-overlay" role="dialog" aria-modal="true" aria-label={t("studio.previewTitle")}>
      <div className="studio-preview">
        <p className="preview-prompt">{item.prompt}</p>
        <PluginBoundary key={round} onError={onClose}>
          <Component item={item} tier="choi" hintLevel={0} onAnswer={(r) => setResult((prev) => prev ?? r.correct)} />
        </PluginBoundary>
        {result !== null && (
          <p role="status" className={result ? "preview-right" : "preview-wrong"}>
            {result ? t("studio.previewRight") : t("studio.previewWrong")}
          </p>
        )}
      </div>
      <div className="cert-actions">
        <button
          type="button"
          className="btn"
          onClick={() => {
            setResult(null);
            setRound((r) => r + 1);
          }}
        >
          {t("studio.previewAgain")}
        </button>
        <button type="button" className="btn btn-primary" onClick={onClose}>
          {t("common.close")}
        </button>
      </div>
    </div>
  );
}
