// @vitest-environment node
/**
 * Kiểm tra thật với Supabase — tự bỏ qua nếu thiếu biến môi trường. Cách chạy:
 *   1. Tạo một tài khoản phụ huynh thử (trong app: Phụ huynh & giáo viên → Tài khoản → Tạo tài khoản mới, rồi xác nhận email).
 *   2. QDTT_IT_EMAIL=... QDTT_IT_PASSWORD=... npx vitest run src/platform/remote/supabase.integration.test.ts
 * Đọc VITE_SUPABASE_URL / VITE_SUPABASE_PUBLISHABLE_KEY từ .env.local. Dữ liệu thử được xóa sau khi chạy.
 */
import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";
import { afterAll, describe, expect, it } from "vitest";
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
const email = process.env.QDTT_IT_EMAIL;
const password = process.env.QDTT_IT_PASSWORD;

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
  ledger: { earned: {}, spent: {} },
});

describe.skipIf(!(url && key && email && password))("Supabase sync (integration)", () => {
  const client = createClient(url!, key!, { auth: { persistSession: false } });
  const id = `it-${Date.now()}`;
  let remote: SupabaseRemote | null = null;

  afterAll(async () => {
    if (remote) await remote.deleteProfile(id);
    await client.auth.signOut();
  });

  it("round-trips a family's data between two devices through Supabase", async () => {
    const { data, error } = await client.auth.signInWithPassword({ email: email!, password: password! });
    expect(error).toBeNull();
    remote = new SupabaseRemote(client, data.user!.id);

    const a = new SyncedRepo(new MemoryRepo(), new MemoryKeyValue(), "A");
    const b = new SyncedRepo(new MemoryRepo(), new MemoryKeyValue(), "B");
    await a.saveProfile(profile(id));
    await a.saveProgress({ ...emptyProgress(id), nodes: { n: { completed: true, stars: 3 } } });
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
  });

  it("does not expose any rows to signed-out clients (RLS)", async () => {
    const anon = createClient(url!, key!, { auth: { persistSession: false } });
    const { data } = await anon.from("profiles").select("id");
    expect(data ?? []).toEqual([]);
  });
});
