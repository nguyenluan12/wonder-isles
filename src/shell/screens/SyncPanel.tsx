import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useGame } from "../../state/GameProvider";
import { Asset } from "../components/Asset";

/** Tab "Đồng bộ" trong góc phụ huynh: tài khoản phụ huynh (email + mật khẩu) và trạng thái đồng bộ. */
export function SyncPanel() {
  const { t } = useTranslation();
  const sync = useGame((s) => s.sync);
  const signIn = useGame((s) => s.signInParent);
  const signUp = useGame((s) => s.signUpParent);
  const signOut = useGame((s) => s.signOutParent);
  const syncNow = useGame((s) => s.syncNow);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  if (!sync.configured) return <p className="sync-panel">{t("sync.notConfigured")}</p>;

  const run = async (action: () => Promise<string | void>) => {
    setBusy(true);
    setMessage(null);
    try {
      const result = await action();
      if (result === "check-email") setMessage(t("sync.checkEmail"));
    } catch (err) {
      setMessage(t("sync.failed", { reason: err instanceof Error ? err.message : String(err) }));
    } finally {
      setBusy(false);
    }
  };

  if (sync.state === "signed-out") {
    const valid = /\S+@\S+\.\S+/.test(email) && password.length >= 6;
    return (
      <form
        className="sync-panel studio-form"
        onSubmit={(e) => {
          e.preventDefault();
          if (valid) void run(() => signIn(email.trim(), password));
        }}
      >
        <p>{t("sync.intro")}</p>
        <label>
          {t("sync.email")}
          <input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label>
          {t("sync.password")}
          <input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
        </label>
        <div className="sync-actions">
          <button type="submit" className="btn btn-primary" disabled={!valid || busy}>
            {t("sync.signIn")}
          </button>
          <button type="button" className="btn" disabled={!valid || busy} onClick={() => void run(() => signUp(email.trim(), password))}>
            {t("sync.signUp")}
          </button>
        </div>
        {message && <p role="status">{message}</p>}
      </form>
    );
  }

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
    <section className="sync-panel">
      <p>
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
      {message && <p role="status">{message}</p>}
    </section>
  );
}
