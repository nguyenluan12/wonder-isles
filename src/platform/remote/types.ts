import type { CustomQuestion } from "../../content/custom";
import type { Profile, ProfileProgress, ProfileSettings } from "../storage/model";

export type PlaytimeRow = { profileId: string; date: string; deviceId: string; seconds: number };

/** Toàn bộ dữ liệu của một phụ huynh trên máy chủ. */
export type RemoteSnapshot = {
  profiles: Profile[];
  progress: ProfileProgress[];
  settings: { profileId: string; settings: ProfileSettings }[];
  playtime: PlaytimeRow[];
  custom: CustomQuestion[] | null;
};

/** Kho dữ liệu trên máy chủ của phụ huynh đang đăng nhập. Cài thật: SupabaseRemote; test: MemoryRemote. */
export interface RemoteStore {
  pull(): Promise<RemoteSnapshot>;
  upsertProfile(p: Profile): Promise<void>;
  deleteProfile(id: string): Promise<void>;
  upsertProgress(p: ProfileProgress): Promise<void>;
  upsertSettings(profileId: string, s: ProfileSettings): Promise<void>;
  upsertPlaytime(row: PlaytimeRow): Promise<void>;
  saveCustom(questions: CustomQuestion[]): Promise<void>;
}

/** Kho khóa–giá trị nhỏ để nhớ trạng thái đồng bộ (localStorage trên trình duyệt). */
export interface KeyValue {
  get(key: string): string | null;
  set(key: string, value: string): void;
}
