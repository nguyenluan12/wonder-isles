import type { CustomQuestion } from "../../content/custom";
import {
  DEFAULT_SETTINGS,
  emptyProgress,
  normalizeProfile,
  type Profile,
  type ProfileProgress,
  type ProfileSettings,
  type ProgressRepo,
} from "./model";

const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T;
const playtimeKey = (profileId: string, date: string) => `${profileId}|${date}`;

/** Lưu trong RAM — dùng khi IndexedDB không khả dụng và trong test. */
export class MemoryRepo implements ProgressRepo {
  private profiles = new Map<string, Profile>();
  private progress = new Map<string, ProfileProgress>();
  private playtime = new Map<string, number>();
  private settings = new Map<string, ProfileSettings>();
  private custom: CustomQuestion[] = [];

  async listProfiles() {
    return [...this.profiles.values()].sort((a, b) => a.createdAt - b.createdAt).map((p) => normalizeProfile(clone(p)));
  }

  async saveProfile(p: Profile) {
    this.profiles.set(p.id, clone(p));
  }

  async deleteProfile(id: string) {
    this.profiles.delete(id);
    this.progress.delete(id);
    this.settings.delete(id);
    for (const key of this.playtime.keys()) {
      if (key.startsWith(`${id}|`)) this.playtime.delete(key);
    }
  }

  async getProgress(profileId: string) {
    const p = this.progress.get(profileId);
    return { ...emptyProgress(profileId), ...(p ? clone(p) : {}) };
  }

  async saveProgress(p: ProfileProgress) {
    this.progress.set(p.profileId, clone(p));
  }

  async addPlaytime(profileId: string, date: string, seconds: number) {
    const key = playtimeKey(profileId, date);
    this.playtime.set(key, (this.playtime.get(key) ?? 0) + seconds);
  }

  async getPlaytime(profileId: string, date: string) {
    return this.playtime.get(playtimeKey(profileId, date)) ?? 0;
  }

  async listPlaytime(profileId: string) {
    return [...this.playtime.entries()]
      .filter(([key]) => key.startsWith(`${profileId}|`))
      .map(([key, seconds]) => ({ date: key.slice(profileId.length + 1), seconds }))
      .sort((a, b) => a.date.localeCompare(b.date));
  }

  async getSettings(profileId: string) {
    return clone(this.settings.get(profileId) ?? DEFAULT_SETTINGS);
  }

  async saveSettings(profileId: string, s: ProfileSettings) {
    this.settings.set(profileId, clone(s));
  }

  async getCustomQuestions() {
    return clone(this.custom);
  }

  async saveCustomQuestions(questions: CustomQuestion[]) {
    this.custom = clone(questions);
  }
}
