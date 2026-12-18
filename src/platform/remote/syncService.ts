import type { SyncedRepo } from "../storage/syncedRepo";
import type { KeyValue } from "./types";
import type { ClassApi } from "./classes";

export type SyncState = "signed-out" | "idle" | "syncing" | "error" | "offline";
/** Thông báo sau khi quay lại từ liên kết trong email. */
export type AuthNotice = "welcome" | "confirmed" | "reset-failed";
export type SyncStatus = {
  configured: boolean;
  email: string | null;
  state: SyncState;
  lastSyncAt: number | null;
  error: string | null;
  pending: number;
  /** Vừa mở liên kết "đặt lại mật khẩu" → cần nhập mật khẩu mới. */
  recovery?: boolean;
  notice?: AuthNotice | null;
};

/** Đăng nhập phụ huynh + đồng bộ. Giao diện chỉ làm việc với interface này (dễ thay/giả lập trong test). */
export interface SyncService {
  status(): SyncStatus;
  subscribe(cb: (s: SyncStatus) => void): () => void;
  signIn(email: string, password: string): Promise<void>;
  /** "signed-in" nếu vào được ngay, "check-email" nếu cần xác nhận email trước. */
  signUp(email: string, password: string): Promise<"signed-in" | "check-email">;
  signOut(): Promise<void>;
  syncNow(): Promise<void>;
  /** Gửi email có liên kết đặt lại mật khẩu (mở trên chính thiết bị này). */
  resetPassword(email: string): Promise<void>;
  /** Đặt mật khẩu mới (sau khi mở liên kết đặt lại). */
  updatePassword(password: string): Promise<void>;
  /** Lớp học qua mạng (cùng máy chủ); null nếu chưa cấu hình. */
  classes(): ClassApi | null;
}

export const UNCONFIGURED: SyncService = {
  status: () => ({ configured: false, email: null, state: "signed-out", lastSyncAt: null, error: null, pending: 0 }),
  subscribe: () => () => {},
  signIn: async () => {},
  signUp: async () => "check-email",
  signOut: async () => {},
  syncNow: async () => {},
  resetPassword: async () => {},
  updatePassword: async () => {},
  classes: () => null,
};

/** Địa chỉ quay về sau khi bấm liên kết trong email: đúng trang này, mở thẳng góc người lớn. */
function returnUrl(kind: "confirm" | "reset"): string {
  return `${location.origin}${location.pathname}?auth=${kind}#/parent`;
}

const USER_KEY = "qdtt-sync-user";
const DEBOUNCE_MS = 3000;
const PERIODIC_MS = 120_000;

/** Đọc cấu hình từ biến môi trường (Vite). */
export function remoteConfig(): { url: string; key: string } | null {
  const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
  const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;
  return url && key ? { url, key } : null;
}

/** Tạo dịch vụ đồng bộ Supabase (tải thư viện khi cần để không làm nặng gói chính). */
export async function createSupabaseSync(repo: SyncedRepo, kv: KeyValue, config: { url: string; key: string }): Promise<SyncService> {
  const [{ createClient }, { SupabaseRemote }] = await Promise.all([import("@supabase/supabase-js"), import("./supabaseRemote")]);
  const client = createClient(config.url, config.key, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, flowType: "pkce" } });
  const classApi = (await import("./classes")).supabaseClassApi(client);

  let user: { id: string; email: string | null } | null = null;
  let status: SyncStatus = { configured: true, email: null, state: "signed-out", lastSyncAt: null, error: null, pending: repo.pendingCount() };
  const listeners = new Set<(s: SyncStatus) => void>();
  const update = (patch: Partial<SyncStatus>) => {
    status = { ...status, ...patch, pending: repo.pendingCount() };
    listeners.forEach((l) => l(status));
  };

  let running: Promise<void> | null = null;
  const syncNow = async () => {
    if (!user) return;
    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      update({ state: "offline" });
      return;
    }
    if (running) return running;
    update({ state: "syncing", error: null });
    running = repo
      .sync(new SupabaseRemote(client, user.id))
      .then(() => update({ state: "idle", lastSyncAt: Date.now() }))
      .catch((err: unknown) => update({ state: "error", error: err instanceof Error ? err.message : String(err) }))
      .finally(() => {
        running = null;
      });
    return running;
  };

  const setUser = async (u: { id: string; email?: string | null } | null, wait = false) => {
    user = u ? { id: u.id, email: u.email ?? null } : null;
    if (!user) {
      update({ state: "signed-out", email: null });
      return;
    }
    // Tài khoản mới trên thiết bị này: đẩy toàn bộ dữ liệu đang có lên.
    if (kv.get(USER_KEY) !== user.id) {
      await repo.markAllDirty();
      kv.set(USER_KEY, user.id);
    }
    update({ state: "idle", email: user.email });
    if (wait) await syncNow();
    else void syncNow();
  };

  // Quay lại từ liên kết trong email: ?auth=confirm|reset&code=… (hoặc &error=… nếu liên kết hết hạn).
  let returned: Partial<SyncStatus> = {};
  if (typeof location !== "undefined") {
    const params = new URLSearchParams(location.search);
    const kind = params.get("auth");
    if (kind === "confirm" || kind === "reset") {
      const code = params.get("code");
      const result = code ? await client.auth.exchangeCodeForSession(code) : null;
      const ok = !!result && !result.error;
      if (kind === "reset") returned = ok ? { recovery: true, notice: null } : { notice: "reset-failed" };
      // Xác nhận email: email đã được xác nhận dù mở liên kết ở máy khác; chỉ là chưa đăng nhập sẵn.
      else returned = { notice: ok ? "welcome" : "confirmed" };
      history.replaceState(null, "", `${location.pathname}${location.hash}`);
    }
  }

  const { data } = await client.auth.getSession();
  await setUser(data.session?.user ?? null);
  update(returned);
  client.auth.onAuthStateChange((event, session) => {
    if (event === "SIGNED_OUT") void setUser(null);
  });

  let timer: ReturnType<typeof setTimeout> | null = null;
  repo.onDirty(() => {
    update({});
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => void syncNow(), DEBOUNCE_MS);
  });
  if (typeof window !== "undefined") {
    window.addEventListener("online", () => void syncNow());
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") void syncNow();
    });
    setInterval(() => void syncNow(), PERIODIC_MS);
  }

  return {
    status: () => status,
    subscribe(cb) {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    async signIn(email, password) {
      const { data, error } = await client.auth.signInWithPassword({ email, password });
      if (error) throw new Error(error.message);
      await setUser(data.user, true);
    },
    async signUp(email, password) {
      const { data, error } = await client.auth.signUp({ email, password, options: { emailRedirectTo: returnUrl("confirm") } });
      if (error) throw new Error(error.message);
      if (data.session) {
        await setUser(data.user, true);
        return "signed-in";
      }
      return "check-email";
    },
    async resetPassword(email) {
      const { error } = await client.auth.resetPasswordForEmail(email, { redirectTo: returnUrl("reset") });
      if (error) throw new Error(error.message);
    },
    async updatePassword(password) {
      const { error } = await client.auth.updateUser({ password });
      if (error) throw new Error(error.message);
      update({ recovery: false, notice: null });
    },
    async signOut() {
      await syncNow();
      await client.auth.signOut();
      await setUser(null);
    },
    syncNow,
    classes: () => classApi,
  };
}

/** localStorage an toàn (riêng tư / bị chặn → bộ nhớ tạm). */
export function browserKeyValue(): KeyValue {
  const mem = new Map<string, string>();
  return {
    get(key) {
      try {
        return localStorage.getItem(key);
      } catch {
        return mem.get(key) ?? null;
      }
    },
    set(key, value) {
      try {
        localStorage.setItem(key, value);
      } catch {
        mem.set(key, value);
      }
    },
  };
}

/** Mã thiết bị cố định (để cộng thời gian chơi theo từng máy). */
export function deviceId(kv: KeyValue): string {
  const existing = kv.get("qdtt-device-id");
  if (existing) return existing;
  const id = crypto.randomUUID();
  kv.set("qdtt-device-id", id);
  return id;
}
