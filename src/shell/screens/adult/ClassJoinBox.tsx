import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { ProfileSettings } from "../../../platform/storage/model";
import { useGame } from "../../../state/GameProvider";
import { nicknameFor } from "../../../core/snapshot";

const PROBLEM = { "bad-code": "online.badCode", closed: "online.closed", "not-ready": "online.joinNotReady", offline: "online.offline" } as const;

/** Phía gia đình: cho bé vào lớp học trên mạng bằng mã thầy cô đưa (không cần tài khoản). Ẩn khi bản này chưa có máy chủ. */
export function ClassJoinBox({ profileId, settings, onChange }: { profileId: string; settings: ProfileSettings; onChange(): void }) {
  const { t } = useTranslation();
  const joinClass = useGame((s) => s.joinClass);
  const leaveClass = useGame((s) => s.leaveClass);
  const setShareHome = useGame((s) => s.setShareHome);
  const profile = useGame((s) => s.profiles.find((p) => p.id === profileId));
  const nickname = profile ? nicknameFor(profile.id, profile.companionSpecies) : null;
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
    } else setProblem(t(PROBLEM[r]));
  };

  return (
    <section className="assign-panel class-join" aria-label={t("online.joinTitle")}>
      <h3>{t("online.joinTitle")}</h3>
      {link ? (
        <>
          <p>{t("online.joined", { name: link.className, code: link.code })}</p>
          <p className="parent-note">{t("online.joinedHelp")}</p>
          {link.visits ? (
            <>
              <label className="check-row">
                <input
                  type="checkbox"
                  checked={!!link.shareHome}
                  onChange={async (e) => {
                    await setShareHome(profileId, e.target.checked);
                    onChange();
                  }}
                />{" "}
                {t("online.shareHome")}
              </label>
              {nickname && <p className="parent-note">{t("online.shareHomeHelp", { nickname })}</p>}
            </>
          ) : (
            <p className="parent-note">{t("online.visitsOff")}</p>
          )}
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
