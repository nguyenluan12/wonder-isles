// @vitest-environment node
/**
 * Kiểm tra thật với Supabase — tự bỏ qua nếu thiếu biến môi trường. Cách chạy:
 *   1. Tạo một tài khoản phụ huynh thử (trong app: Phụ huynh & giáo viên → Tài khoản → Tạo tài khoản mới, rồi xác nhận email).
 *      Cách nhanh: Supabase Dashboard → Authentication → Users → Add user, tick "Auto Confirm User".
 *   2. Ghi QDTT_IT_EMAIL / QDTT_IT_PASSWORD vào .env.local (không commit), hoặc đặt biến môi trường khi chạy.
 *   3. npm run test:supabase (bật QDTT_IT=1; `npm test` thường bỏ qua test này để không cần mạng)
 * Đọc VITE_SUPABASE_URL / VITE_SUPABASE_PUBLISHABLE_KEY từ .env.local. Hồ sơ thử bị xóa và bộ đề của tài khoản được
 * trả lại như cũ sau khi chạy.
 */
import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";
import { afterAll, describe, expect, it } from "vitest";
import type { CustomQuestion } from "../../content/custom";
import { MemoryRepo } from "../storage/memoryRepo";
import { emptyProgress, type Profile } from "../storage/model";
import { SyncedRepo } from "../storage/syncedRepo";
import { MemoryKeyValue } from "./memoryRemote";
import { SupabaseRemote } from "./supabaseRemote";

function envFile(): Record<string, string> {
  try {
    return Object.fromEntries(
      readFileSync(".env.local", "utf8")
        .split("\n")
        .filter((l) => l.includes("="))
        .map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1).trim()]),
    );
  } catch {
    return {};
  }
}

const env = envFile();
const url = env.VITE_SUPABASE_URL;
const key = env.VITE_SUPABASE_PUBLISHABLE_KEY;
const email = process.env.QDTT_IT_EMAIL ?? env.QDTT_IT_EMAIL;
const password = process.env.QDTT_IT_PASSWORD ?? env.QDTT_IT_PASSWORD;

const profile = (id: string): Profile => ({
  id,
  name: "Bé thử",
  age: 6,
  tier: "choi",
  companionSpecies: "cu-meo",
  accessories: [],
  equippedAccessory: null,
  shells: 7,
  home: { rooms: {}, goal: null, seenIntro: false },
  createdAt: 1,
  // Số vỏ = số dư sổ cái (core/wallet): 7 vỏ phải nằm trong sổ cái thì mới đi qua đồng bộ.
  ledger: { earned: { start: { amount: 7, reason: "test", at: 1 } }, spent: {} },
});

describe.skipIf(process.env.QDTT_IT !== "1" || !(url && key && email && password))("Supabase sync (integration)", { timeout: 60_000 }, () => {
  // Vitest vẫn chạy thân describe khi bỏ qua (máy CI không có .env.local) — chỉ tạo client khi có cấu hình.
  const client = url && key ? createClient(url, key, { auth: { persistSession: false } }) : (null as unknown as ReturnType<typeof createClient>);
  const id = `it-${Date.now()}`;
  let remote: SupabaseRemote | null = null;
  /** Bộ đề sẵn có của tài khoản thử — trả lại sau khi chạy. */
  let customBefore: CustomQuestion[] | null = null;

  afterAll(async () => {
    if (remote) {
      await remote.deleteProfile(id);
      await remote.saveCustom(customBefore ?? []);
    }
    await client.auth.signOut();
  });

  it("round-trips a family's data between two devices through Supabase", async () => {
    const { data, error } = await client.auth.signInWithPassword({ email: email!, password: password! });
    expect(error).toBeNull();
    remote = new SupabaseRemote(client, data.user!.id);
    customBefore = (await remote.pull()).custom;

    const a = new SyncedRepo(new MemoryRepo(), new MemoryKeyValue(), "A");
    const b = new SyncedRepo(new MemoryRepo(), new MemoryKeyValue(), "B");
    await a.saveProfile(profile(id));
    await a.saveProgress({ ...emptyProgress(id), nodes: { n: { completed: true, stars: 3 } }, questions: { q1: { right: 1, wrong: 2 } } });
    const set: CustomQuestion[] = [
      { id: `${id}-q1`, kind: "choice", prompt: "Hình nào là 'cat'?", answers: ["con mèo", "con chó"], answerImages: ["cat", "dog"], pictureOnly: true, setId: id, setName: "Bộ thử" },
      { id: `${id}-q2`, kind: "number", prompt: "2 + 3 = ?", answers: ["5"], setId: id, setName: "Bộ thử" },
    ];
    await a.saveCustomQuestions([...(customBefore ?? []), ...set]);
    await a.saveSettings(id, { dailyLimitMinutes: 20 });
    await a.addPlaytime(id, "2026-12-17", 45);
    await a.sync(remote);
    expect(a.pendingCount()).toBe(0);

    await b.addPlaytime(id, "2026-12-17", 15);
    await b.sync(remote);
    expect((await b.listProfiles()).find((p) => p.id === id)?.shells).toBe(7);
    expect((await b.getProgress(id)).nodes.n.stars).toBe(3);
    expect(await b.getSettings(id)).toEqual({ dailyLimitMinutes: 20 });
    expect(await b.getPlaytime(id, "2026-12-17")).toBe(60);
    expect((await b.getProgress(id)).questions).toEqual({ q1: { right: 1, wrong: 2 } });
    const synced = await b.getCustomQuestions();
    expect(synced.filter((q) => q.setId === id)).toEqual(set);
  });

  it("does not expose any rows to signed-out clients (RLS)", async () => {
    const anon = createClient(url!, key!, { auth: { persistSession: false } });
    const { data } = await anon.from("profiles").select("id");
    expect(data ?? []).toEqual([]);
  });
});
