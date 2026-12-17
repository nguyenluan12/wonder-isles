import type { SupabaseClient } from "@supabase/supabase-js";
import type { CustomQuestion } from "../../content/custom";
import type { Profile, ProfileProgress, ProfileSettings } from "../storage/model";
import type { PlaytimeRow, RemoteSnapshot, RemoteStore } from "./types";

type Result<T> = { data: T | null; error: { message: string } | null };

async function must<T>(q: PromiseLike<Result<T>>): Promise<T> {
  const { data, error } = await q;
  if (error) throw new Error(error.message);
  return data as T;
}

const now = () => new Date().toISOString();

/** Kho máy chủ trên Supabase (schema: supabase/migrations/0001_init.sql, RLS theo owner). */
export class SupabaseRemote implements RemoteStore {
  constructor(
    private db: SupabaseClient,
    private ownerId: string,
  ) {}

  async pull(): Promise<RemoteSnapshot> {
    const [profiles, progress, settings, playtime, custom] = await Promise.all([
      must(this.db.from("profiles").select("data")),
      must(this.db.from("progress").select("data")),
      must(this.db.from("settings").select("profile_id, data")),
      must(this.db.from("playtime").select("profile_id, date, device_id, seconds")),
      must(this.db.from("custom_questions").select("data").maybeSingle()),
    ]);
    return {
      profiles: (profiles as { data: Profile }[]).map((r) => r.data),
      progress: (progress as { data: ProfileProgress }[]).map((r) => r.data),
      settings: (settings as { profile_id: string; data: ProfileSettings }[]).map((r) => ({ profileId: r.profile_id, settings: r.data })),
      playtime: (playtime as { profile_id: string; date: string; device_id: string; seconds: number }[]).map((r) => ({
        profileId: r.profile_id,
        date: r.date,
        deviceId: r.device_id,
        seconds: r.seconds,
      })),
      custom: (custom as { data: CustomQuestion[] } | null)?.data ?? null,
    };
  }

  async upsertProfile(p: Profile) {
    await must(this.db.from("profiles").upsert({ id: p.id, owner: this.ownerId, data: p, updated_at: now() }));
  }
  async deleteProfile(id: string) {
    await must(this.db.from("profiles").delete().eq("id", id));
  }
  async upsertProgress(p: ProfileProgress) {
    await must(this.db.from("progress").upsert({ profile_id: p.profileId, owner: this.ownerId, data: p, updated_at: now() }));
  }
  async upsertSettings(profileId: string, s: ProfileSettings) {
    await must(this.db.from("settings").upsert({ profile_id: profileId, owner: this.ownerId, data: s, updated_at: now() }));
  }
  async upsertPlaytime(r: PlaytimeRow) {
    await must(
      this.db.from("playtime").upsert({ profile_id: r.profileId, date: r.date, device_id: r.deviceId, owner: this.ownerId, seconds: r.seconds, updated_at: now() }),
    );
  }
  async saveCustom(questions: CustomQuestion[]) {
    await must(this.db.from("custom_questions").upsert({ owner: this.ownerId, data: questions, updated_at: now() }));
  }
}
