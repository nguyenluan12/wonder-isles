import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { ProfileSettings } from "../../../platform/storage/model";
import { useGame } from "../../../state/GameProvider";

/** Phía gia đình: cho bé vào lớp học trên mạng bằng mã thầy cô đưa (không cần tài khoản). Ẩn khi bản này chưa có máy chủ. */
export function ClassJoinBox({ profileId, settings, onChange }: { profileId: string; settings: ProfileSettings; onChange(): void }) {
  const { t } = useTranslation();
  const joinClass = useGame((s) => s.joinClass);
  const leaveClass = useGame((s) => s.leaveClass);
  const available = useGame((s) => s.classesOnline);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const link = settings.classLink;
  if (!available && !link) return null;

  const join = async () => {
    setBusy(true);
    setProblem(null);
    const r = await joinClass(profileId, code);
    setBusy(false);
    if (r === "ok") {
      setCode("");
      onChange();
    } else setProblem(t(r === "bad-code" ? "online.badCode" : r === "not-ready" ? "online.joinNotReady" : "online.offline"));
  };

  return (
    <section className="assign-panel class-join" aria-label={t("online.joinTitle")}>
      <h3>{t("online.joinTitle")}</h3>
      {link ? (
        <>
          <p>{t("online.joined", { name: link.className, code: link.code })}</p>
          <p className="parent-note">{t("online.joinedHelp")}</p>
          <button
            type="button"
            className="btn btn-small"
            onClick={async () => {
              await leaveClass(profileId);
              onChange();
            }}
          >
            {t("online.leave")}
          </button>
        </>
      ) : (
        <>
          <p className="parent-note">{t("online.joinHelp")}</p>
          <form
            className="class-join-form"
            onSubmit={(e) => {
              e.preventDefault();
              void join();
            }}
          >
            <label className="limit">
              {t("online.joinCode")}{" "}
              <input
                value={code}
                maxLength={8}
                autoCapitalize="characters"
                autoComplete="off"
                spellCheck={false}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
              />
            </label>
            <button type="submit" className="btn btn-primary" disabled={busy || code.trim().length < 6}>
              {t("online.join")}
            </button>
          </form>
          {problem && (
            <p className="studio-problem" role="alert">
              {problem}
            </p>
          )}
        </>
      )}
    </section>
  );
}
