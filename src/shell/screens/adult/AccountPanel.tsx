import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useGame } from "../../../state/GameProvider";
import { Asset } from "../../components/Asset";
import { authErrorKey, EMAIL_RE, PASSWORD_MIN } from "./authErrors";

type Mode = "signup" | "signin" | "reset" | "check-email";

/**
 * Tài khoản phụ huynh/giáo viên: nói rõ để làm gì, tạo tài khoản (nhập lại mật khẩu, hiện/ẩn),
 * đăng nhập, quên mật khẩu, đặt mật khẩu mới; lỗi bằng tiếng Việt. Đã đăng nhập → trạng thái đồng bộ.
 */
export function AccountPanel() {
  const { t } = useTranslation();
  const sync = useGame((s) => s.sync);
  const signIn = useGame((s) => s.signInParent);
  const signUp = useGame((s) => s.signUpParent);
  const signOut = useGame((s) => s.signOutParent);
  const syncNow = useGame((s) => s.syncNow);
  const resetPassword = useGame((s) => s.resetParentPassword);
  const updatePassword = useGame((s) => s.updateParentPassword);
  const [mode, setMode] = useState<Mode>(sync.notice === "confirmed" || sync.notice === "reset-failed" ? "signin" : "signup");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [password2, setPassword2] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!sync.configured) return <p className="account-panel">{t("account.notConfigured")}</p>;

  const run = async (action: () => Promise<unknown>, done?: (result: unknown) => void) => {
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      // Gọi action trước: `done?.(await action())` sẽ bỏ qua cả action khi không có done.
      const result = await action();
      done?.(result);
    } catch (err) {
      const reason = err instanceof Error ? err.message : String(err);
      setError(t(`account.err_${authErrorKey(reason)}`, { reason }));
    } finally {
      setBusy(false);
    }
  };

  const notice = sync.notice ? <p className="account-notice" role="status">{t(`account.notice_${sync.notice}`)}</p> : null;
  const feedback = (
    <>
      {error && (
        <p className="account-error" role="alert">
          {error}
        </p>
      )}
      {message && (
        <p className="account-ok" role="status">
          {message}
        </p>
      )}
    </>
  );

  if (sync.recovery) {
    const ok = password.length >= PASSWORD_MIN;
    return (
      <form
        className="account-panel studio-form"
        onSubmit={(e) => {
          e.preventDefault();
          if (ok) void run(() => updatePassword(password), () => setMessage(t("account.passwordSaved")));
        }}
      >
        <h3>{t("account.newPasswordTitle")}</h3>
        <label>
          {t("account.newPassword")}
          <input type={show ? "text" : "password"} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
        </label>
        <ShowToggle show={show} setShow={setShow} />
        <button type="submit" className="btn btn-primary" disabled={!ok || busy}>
          {t("account.saveNewPassword")}
        </button>
        {feedback}
      </form>
    );
  }

  if (sync.state !== "signed-out") {
    const stateText =
      sync.state === "syncing"
        ? t("sync.syncing")
        : sync.state === "offline"
          ? t("sync.offline")
          : sync.state === "error"
            ? t("sync.error", { reason: sync.error ?? "" })
            : sync.lastSyncAt
              ? t("sync.syncedAt", { time: new Date(sync.lastSyncAt).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" }) })
              : t("sync.idle");
    return (
      <section className="account-panel">
        {notice}
        {message && <p role="status">{message}</p>}
        <p className="account-who">
          <Asset k="ui-cloud" size="md" decorative /> {t("sync.signedInAs", { email: sync.email ?? "" })}
        </p>
        <p role="status" className={`sync-state sync-${sync.state}`}>
          {stateText}
          {sync.pending > 0 && sync.state !== "syncing" ? ` · ${t("sync.pending", { count: sync.pending })}` : ""}
        </p>
        <div className="sync-actions">
          <button type="button" className="btn btn-primary" disabled={sync.state === "syncing"} onClick={() => void run(syncNow)}>
            {t("sync.now")}
          </button>
          <button type="button" className="btn" disabled={busy} onClick={() => void run(signOut)}>
            {t("sync.signOut")}
          </button>
        </div>
        {error && <p className="account-error">{error}</p>}
      </section>
    );
  }

  const emailOk = EMAIL_RE.test(email.trim());
  const longEnough = password.length >= PASSWORD_MIN;
  const same = password === password2;
  const problems =
    mode === "signup"
      ? [email && !emailOk && "email", password && !longEnough && "short", password2 && !same && "mismatch"].filter(Boolean)
      : [email && !emailOk && "email"].filter(Boolean);

  const switchTo = (m: Mode) => {
    setMode(m);
    setError(null);
    setMessage(null);
  };

  return (
    <section className="account-panel">
      <aside className="account-why">
        <h3>{t("account.why")}</h3>
        <ul>
          <li>{t("account.why1")}</li>
          <li>{t("account.why2")}</li>
          <li>{t("account.why3")}</li>
        </ul>
        <p>{t("account.optional")}</p>
      </aside>
      {notice}

      {mode === "check-email" ? (
        <div className="studio-form account-check">
          <h3>
            <Asset k="ui-mail" size="md" decorative /> {t("account.checkTitle")}
          </h3>
          <p>{t("account.checkBody", { email: email.trim() })}</p>
          <p className="studio-help">{t("account.checkSpam")}</p>
          <button type="button" className="btn btn-primary" onClick={() => switchTo("signin")}>
            {t("account.checkDone")}
          </button>
        </div>
      ) : mode === "reset" ? (
        <form
          className="studio-form"
          onSubmit={(e) => {
            e.preventDefault();
            if (emailOk) void run(() => resetPassword(email.trim()), () => setMessage(t("account.resetSent")));
          }}
        >
          <h3>{t("account.resetTitle")}</h3>
          <p className="studio-help">{t("account.resetHelp")}</p>
          <label>
            {t("account.email")}
            <input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
          <div className="sync-actions">
            <button type="submit" className="btn btn-primary" disabled={!emailOk || busy}>
              {t("account.resetSend")}
            </button>
            <button type="button" className="btn" onClick={() => switchTo("signin")}>
              {t("account.backToSignIn")}
            </button>
          </div>
          {feedback}
        </form>
      ) : (
        <>
          <div className="tabs account-modes" role="tablist">
            {(["signup", "signin"] as const).map((m) => (
              <button key={m} type="button" role="tab" className="tab" aria-selected={mode === m} onClick={() => switchTo(m)}>
                {m === "signup" ? t("account.modeSignUp") : t("account.modeSignIn")}
              </button>
            ))}
          </div>
          <form
            className="studio-form"
            onSubmit={(e) => {
              e.preventDefault();
              if (mode === "signup") {
                if (emailOk && longEnough && same)
                  void run(
                    () => signUp(email.trim(), password),
                    (r) => {
                      if (r === "check-email") setMode("check-email");
                    },
                  );
              } else if (emailOk && longEnough) void run(() => signIn(email.trim(), password));
            }}
          >
            <label>
              {t("account.email")}
              <input type="email" autoComplete="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            </label>
            <label>
              {t("account.password")}
              <input
                type={show ? "text" : "password"}
                autoComplete={mode === "signup" ? "new-password" : "current-password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </label>
            {mode === "signup" && (
              <label>
                {t("account.password2")}
                <input type={show ? "text" : "password"} autoComplete="new-password" value={password2} onChange={(e) => setPassword2(e.target.value)} />
              </label>
            )}
            <ShowToggle show={show} setShow={setShow} />
            {problems.map((p) => (
              <p key={p as string} className="studio-problem">
                {t(`account.problem_${p}`)}
              </p>
            ))}
            <div className="sync-actions">
              {mode === "signup" ? (
                <button type="submit" className="btn btn-primary" disabled={!emailOk || !longEnough || !same || busy}>
                  {t("account.createBtn")}
                </button>
              ) : (
                <>
                  <button type="submit" className="btn btn-primary" disabled={!emailOk || !longEnough || busy}>
                    {t("account.signInBtn")}
                  </button>
                  <button type="button" className="link-btn" onClick={() => switchTo("reset")}>
                    {t("account.forgot")}
                  </button>
                </>
              )}
            </div>
            {feedback}
          </form>
        </>
      )}
    </section>
  );
}

function ShowToggle({ show, setShow }: { show: boolean; setShow(v: boolean): void }) {
  const { t } = useTranslation();
  return (
    <label className="check show-password">
      <input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} /> {t("account.show")}
    </label>
  );
}
