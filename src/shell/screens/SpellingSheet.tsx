import { useState } from "react";
import { useTranslation } from "react-i18next";
import { getSubjects } from "../../content/registry";
import type { Profile } from "../../platform/storage/model";
import { Asset } from "../components/Asset";
import { ItemBankGate } from "../components/ItemBankGate";
import { spellingWords } from "./spellingWords";

/** Phiếu ghép chữ: mỗi dòng một hình, một ô cho mỗi thẻ và các chữ gợi ý (gồm thẻ nhiễu); đáp án ở cuối. Chồi và Tán. */
export function SpellingSheetPanel({ profile }: { profile: Profile }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [lang, setLang] = useState<"vi" | "en">("vi");
  const [seed, setSeed] = useState(() => Date.now() % 100000);
  if (profile.tier === "mam") return null;
  return (
    <>
      <button type="button" className="btn" onClick={() => setOpen(true)}>
        {t("spelling.open")}
      </button>
      {open && (
        <div className="cert-overlay" role="dialog" aria-modal="true" aria-label={t("spelling.title")}>
          <div className="ws-controls" role="radiogroup" aria-label={t("spelling.lang")}>
            {(["vi", "en"] as const).map((l) => (
              <label key={l} className="tracing-chip">
                <input type="radio" name="spell-lang" checked={lang === l} onChange={() => setLang(l)} /> {t(`spelling.lang_${l}`)}
              </label>
            ))}
            <button type="button" className="btn" onClick={() => setSeed((s) => s + 1)}>
              {t("worksheet.another")}
            </button>
          </div>
          <ItemBankGate fallback={null}>
            <SpellingSheet profile={profile} lang={lang} seed={seed} />
          </ItemBankGate>
          <div className="cert-actions">
            <button type="button" className="btn" onClick={() => setOpen(false)}>
              {t("common.back")}
            </button>
            <button type="button" className="btn btn-primary" onClick={() => window.print()}>
              {t("worksheet.print")}
            </button>
          </div>
        </div>
      )}
    </>
  );
}

function SpellingSheet({ profile, lang, seed }: { profile: Profile; lang: "vi" | "en"; seed: number }) {
  const { t } = useTranslation();
  const words = spellingWords(getSubjects(), profile.tier, lang, seed);
  return (
    <article className="ws-sheet print-sheet spelling-sheet" aria-label={t("spelling.title")}>
      <header className="ws-head">
        <h2>{t("spelling.title")}</h2>
        <p>{t("worksheet.for", { name: profile.name })}</p>
        <p className="ws-meta">{t("worksheet.dateLine")}</p>
      </header>
      <p className="ws-instr">{t("spelling.ask")}</p>
      <ol className="spelling-rows">
        {words.map((w) => (
          <li key={w.word} className="sheet-spell">
            <Asset k={w.asset} size="lg" decorative />
            <span className="sheet-spell-boxes">
              {w.letters.map((_, k) => (
                <span key={k} className="sheet-spell-box" />
              ))}
            </span>
            <span className="spelling-tiles">{w.tiles.join(" · ")}</span>
          </li>
        ))}
      </ol>
      <p className="ws-cheer">{t("spelling.cheer")}</p>
      <section className="ws-answers" aria-label={t("worksheet.answers")}>
        <h3>{t("worksheet.answers")}</h3>
        <ol>
          {words.map((w) => (
            <li key={w.word}>{w.word}</li>
          ))}
        </ol>
      </section>
    </article>
  );
}
