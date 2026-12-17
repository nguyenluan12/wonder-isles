import Dexie, { type Table } from "dexie";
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

type PlaytimeRow = { key: string; profileId: string; date: string; seconds: number };
type SettingsRow = ProfileSettings & { profileId: string };
type CustomRow = CustomQuestion & { order: number };

class GameDb extends Dexie {
  declare profiles: Table<Profile, string>;
  declare progress: Table<ProfileProgress, string>;
  declare playtime: Table<PlaytimeRow, string>;
  declare settings: Table<SettingsRow, string>;
  declare custom: Table<CustomRow, string>;

  constructor(name: string) {
    super(name);
    // Đổi cấu trúc dữ liệu: thêm this.version(2)... kèm upgrade(), không sửa version(1).
    this.version(1).stores({
      profiles: "id",
      progress: "profileId",
      playtime: "key, profileId",
      settings: "profileId",
    });
    this.version(2).stores({ custom: "id, order" });
  }
}

const playtimeKey = (profileId: string, date: string) => `${profileId}|${date}`;

export class DexieRepo implements ProgressRepo {
  private db: GameDb;

  constructor(dbName: string) {
    this.db = new GameDb(dbName);
  }

  async open() {
    await this.db.open();
  }

  async listProfiles() {
    const all = await this.db.profiles.toArray();
    return all.sort((a, b) => a.createdAt - b.createdAt).map(normalizeProfile);
  }

  async saveProfile(p: Profile) {
    await this.db.profiles.put(p);
  }

  async deleteProfile(id: string) {
    const { profiles, progress, playtime, settings } = this.db;
    await this.db.transaction("rw", [profiles, progress, playtime, settings], async () => {
      await profiles.delete(id);
      await progress.delete(id);
      await settings.delete(id);
      await playtime.where("profileId").equals(id).delete();
    });
  }

  async getProgress(profileId: string) {
    const row = await this.db.progress.get(profileId);
    // Gộp với bản rỗng để dữ liệu cũ thiếu trường mới vẫn đủ trường.
    return { ...emptyProgress(profileId), ...row };
  }

  async saveProgress(p: ProfileProgress) {
    await this.db.progress.put(p);
  }

  async addPlaytime(profileId: string, date: string, seconds: number) {
    const key = playtimeKey(profileId, date);
    await this.db.transaction("rw", this.db.playtime, async () => {
      const row = await this.db.playtime.get(key);
      await this.db.playtime.put({ key, profileId, date, seconds: (row?.seconds ?? 0) + seconds });
    });
  }

  async getPlaytime(profileId: string, date: string) {
    return (await this.db.playtime.get(playtimeKey(profileId, date)))?.seconds ?? 0;
  }

  async listPlaytime(profileId: string) {
    const rows = await this.db.playtime.where("profileId").equals(profileId).toArray();
    return rows.map(({ date, seconds }) => ({ date, seconds })).sort((a, b) => a.date.localeCompare(b.date));
  }

  async getSettings(profileId: string) {
    const row = await this.db.settings.get(profileId);
    if (!row) return { ...DEFAULT_SETTINGS };
    const { profileId: _id, ...settings } = row;
    return { ...DEFAULT_SETTINGS, ...settings };
  }

  async saveSettings(profileId: string, s: ProfileSettings) {
    await this.db.settings.put({ profileId, ...s });
  }

  async getCustomQuestions() {
    const rows = await this.db.custom.orderBy("order").toArray();
    return rows.map(({ order: _order, ...q }) => q);
  }

  async saveCustomQuestions(questions: CustomQuestion[]) {
    await this.db.transaction("rw", this.db.custom, async () => {
      await this.db.custom.clear();
      await this.db.custom.bulkPut(questions.map((q, order) => ({ ...q, order })));
    });
  }
}
