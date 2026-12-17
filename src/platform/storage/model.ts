import type { Tier } from "../../content/types";
import type { CompanionSpecies } from "../../core/companion";
import type { FogState } from "../../core/fog";
import type { NodeResults } from "../../core/progression";
import type { SkillProgress } from "../../core/skill";

export type Profile = {
  id: string;
  name: string;
  age: number;
  tier: Tier;
  companionSpecies: CompanionSpecies;
  accessories: string[];
  equippedAccessory: string | null;
  shells: number;
  createdAt: number;
};

export type ProfileProgress = {
  profileId: string;
  nodes: NodeResults;
  skills: Record<string, SkillProgress>;
  /** Trạng thái sương mù của các vùng đã chinh phục. */
  regions: Record<string, FogState>;
  /** Số lần gặp mỗi kiểu lỗi, vd. { "add.forgot-carry": 3 }. */
  errorTags: Record<string, number>;
};

export type ProfileSettings = { dailyLimitMinutes: number | null };

export const DEFAULT_SETTINGS: ProfileSettings = { dailyLimitMinutes: null };

export function emptyProgress(profileId: string): ProfileProgress {
  return { profileId, nodes: {}, skills: {}, regions: {}, errorTags: {} };
}

/** Lớp lưu trữ. Mốc B sẽ có thêm bản đồng bộ server với cùng interface. */
export interface ProgressRepo {
  listProfiles(): Promise<Profile[]>;
  saveProfile(p: Profile): Promise<void>;
  deleteProfile(id: string): Promise<void>;
  getProgress(profileId: string): Promise<ProfileProgress>;
  saveProgress(p: ProfileProgress): Promise<void>;
  addPlaytime(profileId: string, date: string, seconds: number): Promise<void>;
  getPlaytime(profileId: string, date: string): Promise<number>;
  getSettings(profileId: string): Promise<ProfileSettings>;
  saveSettings(profileId: string, s: ProfileSettings): Promise<void>;
}
