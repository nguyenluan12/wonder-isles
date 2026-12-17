import type { CustomQuestion } from "../../content/custom";
import type { Profile, ProfileProgress, ProfileSettings } from "../storage/model";
import type { KeyValue, PlaytimeRow, RemoteSnapshot, RemoteStore } from "./types";

const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T;

/** Máy chủ giả trong bộ nhớ (dùng cho test, mô phỏng nhiều thiết bị chung một tài khoản). */
export class MemoryRemote implements RemoteStore {
  profiles = new Map<string, Profile>();
  progress = new Map<string, ProfileProgress>();
  settings = new Map<string, ProfileSettings>();
  playtime = new Map<string, PlaytimeRow>();
  custom: CustomQuestion[] | null = null;
  failNext = false;

  private check() {
    if (this.failNext) {
      this.failNext = false;
      throw new Error("network down");
    }
  }

  async pull(): Promise<RemoteSnapshot> {
    this.check();
    return clone({
      profiles: [...this.profiles.values()],
      progress: [...this.progress.values()],
      settings: [...this.settings.entries()].map(([profileId, settings]) => ({ profileId, settings })),
      playtime: [...this.playtime.values()],
      custom: this.custom,
    });
  }
  async upsertProfile(p: Profile) {
    this.check();
    this.profiles.set(p.id, clone(p));
  }
  async deleteProfile(id: string) {
    this.check();
    this.profiles.delete(id);
    this.progress.delete(id);
    this.settings.delete(id);
    for (const [k, r] of this.playtime) if (r.profileId === id) this.playtime.delete(k);
  }
  async upsertProgress(p: ProfileProgress) {
    this.check();
    this.progress.set(p.profileId, clone(p));
  }
  async upsertSettings(profileId: string, s: ProfileSettings) {
    this.check();
    this.settings.set(profileId, clone(s));
  }
  async upsertPlaytime(row: PlaytimeRow) {
    this.check();
    this.playtime.set(`${row.profileId}|${row.date}|${row.deviceId}`, clone(row));
  }
  async saveCustom(questions: CustomQuestion[]) {
    this.check();
    this.custom = clone(questions);
  }
}

export class MemoryKeyValue implements KeyValue {
  private map = new Map<string, string>();
  get(key: string) {
    return this.map.get(key) ?? null;
  }
  set(key: string, value: string) {
    this.map.set(key, value);
  }
}
