import type { CustomQuestion } from "../../content/custom";
import { mergeProfile, mergeProgress } from "../../state/merge";
import type { KeyValue, RemoteStore } from "../remote/types";
import { normalizeProfile, type Profile, type ProfileProgress, type ProfileSettings, type ProgressRepo } from "./model";

const DIRTY = "qdtt-sync-dirty";
const KNOWN = "qdtt-sync-known";
const OTHER_PLAYTIME = "qdtt-sync-other-playtime";

/** Thứ tự đẩy lên máy chủ: xóa trước, hồ sơ trước dữ liệu phụ thuộc (khóa ngoại). */
const PRIORITY = ["delete", "profile", "progress", "settings", "playtime", "custom"];

/**
 * Lưu trữ "offline trước" có đồng bộ: mọi đọc/ghi đi vào kho cục bộ; mỗi lần ghi đánh dấu khóa "bẩn".
 * `sync()` kéo dữ liệu máy chủ về gộp (khóa bẩn → bản cục bộ thắng; tiến trình → gộp không mất thành tích),
 * rồi đẩy các khóa bẩn lên. Thời gian chơi lưu theo từng thiết bị và được cộng khi đọc.
 */
export class SyncedRepo implements ProgressRepo {
  private listeners = new Set<() => void>();
  private dirtyListeners = new Set<() => void>();

  constructor(
    private local: ProgressRepo,
    private kv: KeyValue,
    private deviceId: string,
  ) {}

  // ---------- trạng thái đồng bộ (bền vững qua kv) ----------
  private readSet(key: string): Set<string> {
    try {
      return new Set(JSON.parse(this.kv.get(key) ?? "[]") as string[]);
    } catch {
      return new Set();
    }
  }
  private writeSet(key: string, set: Set<string>) {
    this.kv.set(key, JSON.stringify([...set]));
  }
  private otherPlaytime(): Record<string, number> {
    try {
      return JSON.parse(this.kv.get(OTHER_PLAYTIME) ?? "{}") as Record<string, number>;
    } catch {
      return {};
    }
  }
  private markDirty(...keys: string[]) {
    const d = this.readSet(DIRTY);
    keys.forEach((k) => d.add(k));
    this.writeSet(DIRTY, d);
    this.dirtyListeners.forEach((l) => l());
  }

  /** Còn thay đổi chưa đẩy lên máy chủ? */
  pendingCount(): number {
    return this.readSet(DIRTY).size;
  }
  /** Gọi khi dữ liệu máy chủ đã được gộp vào máy (để giao diện nạp lại). */
  onRemoteChange(cb: () => void): () => void {
    this.listeners.add(cb);
    return () => this.listeners.delete(cb);
  }
  /** Gọi khi có thay đổi cục bộ cần đẩy (để hẹn giờ đồng bộ). */
  onDirty(cb: () => void): () => void {
    this.dirtyListeners.add(cb);
    return () => this.dirtyListeners.delete(cb);
  }

  // ---------- ProgressRepo ----------
  listProfiles() {
    return this.local.listProfiles();
  }
  async saveProfile(p: Profile) {
    await this.local.saveProfile(p);
    this.markDirty(`profile:${p.id}`);
  }
  async deleteProfile(id: string) {
    await this.local.deleteProfile(id);
    const d = this.readSet(DIRTY);
    for (const k of [...d]) if (k.split(":")[1] === id) d.delete(k);
    d.add(`delete:${id}`);
    this.writeSet(DIRTY, d);
    this.dirtyListeners.forEach((l) => l());
  }
  getProgress(profileId: string) {
    return this.local.getProgress(profileId);
  }
  async saveProgress(p: ProfileProgress) {
    await this.local.saveProgress(p);
    this.markDirty(`progress:${p.profileId}`);
  }
  async addPlaytime(profileId: string, date: string, seconds: number) {
    await this.local.addPlaytime(profileId, date, seconds);
    this.markDirty(`playtime:${profileId}:${date}`);
  }
  async getPlaytime(profileId: string, date: string) {
    return (await this.local.getPlaytime(profileId, date)) + (this.otherPlaytime()[`${profileId}|${date}`] ?? 0);
  }
  async listPlaytime(profileId: string) {
    const totals = new Map((await this.local.listPlaytime(profileId)).map((r) => [r.date, r.seconds]));
    for (const [key, seconds] of Object.entries(this.otherPlaytime())) {
      const [pid, date] = key.split("|");
      if (pid === profileId) totals.set(date, (totals.get(date) ?? 0) + seconds);
    }
    return [...totals.entries()].map(([date, seconds]) => ({ date, seconds })).sort((a, b) => a.date.localeCompare(b.date));
  }
  getSettings(profileId: string) {
    return this.local.getSettings(profileId);
  }
  async saveSettings(profileId: string, s: ProfileSettings) {
    await this.local.saveSettings(profileId, s);
    this.markDirty(`settings:${profileId}`);
  }
  getCustomQuestions() {
    return this.local.getCustomQuestions();
  }
  async saveCustomQuestions(questions: CustomQuestion[]) {
    await this.local.saveCustomQuestions(questions);
    this.markDirty("custom");
  }

  // ---------- đồng bộ ----------
  /** Lần đầu đăng nhập: coi mọi dữ liệu trên máy là mới để đẩy lên. */
  async markAllDirty() {
    const keys = ["custom"];
    for (const p of await this.local.listProfiles()) {
      keys.push(`profile:${p.id}`, `progress:${p.id}`, `settings:${p.id}`);
      for (const r of await this.local.listPlaytime(p.id)) keys.push(`playtime:${p.id}:${r.date}`);
    }
    this.markDirty(...keys);
  }

  async sync(remote: RemoteStore): Promise<void> {
    await this.pull(remote);
    await this.push(remote);
  }

  private async pull(remote: RemoteStore) {
    const snap = await remote.pull();
    const dirty = this.readSet(DIRTY);
    const known = this.readSet(KNOWN);
    const remoteIds = new Set(snap.profiles.map((p) => p.id));
    let changed = false;

    const localById = new Map((await this.local.listProfiles()).map((p) => [p.id, p]));
    for (const raw of snap.profiles) {
      if (dirty.has(`delete:${raw.id}`)) continue;
      const rp = normalizeProfile(raw);
      const lp = localById.get(rp.id);
      // Trường thường: máy còn bẩn thắng (như cũ). Vỏ sò và đồ đã mua: luôn hợp hai bên.
      const merged = !lp ? rp : dirty.has(`profile:${rp.id}`) ? mergeProfile(lp, rp) : mergeProfile(rp, lp);
      await this.local.saveProfile(merged);
      const lostOnRemote =
        Object.keys(merged.ledger.earned).length !== Object.keys(rp.ledger.earned).length ||
        Object.keys(merged.ledger.spent).length !== Object.keys(rp.ledger.spent).length ||
        merged.accessories.length !== rp.accessories.length;
      if (lostOnRemote) dirty.add(`profile:${rp.id}`);
      changed = true;
    }
    for (const lp of await this.local.listProfiles()) {
      if (remoteIds.has(lp.id)) continue;
      if (known.has(lp.id) && !dirty.has(`profile:${lp.id}`)) {
        await this.local.deleteProfile(lp.id); // đã bị xóa ở thiết bị khác
        changed = true;
      } else {
        dirty.add(`profile:${lp.id}`).add(`progress:${lp.id}`).add(`settings:${lp.id}`);
      }
    }
    for (const rp of snap.progress) {
      if (!remoteIds.has(rp.profileId) || dirty.has(`delete:${rp.profileId}`)) continue;
      const merged = mergeProgress(await this.local.getProgress(rp.profileId), rp);
      await this.local.saveProgress(merged);
      if (JSON.stringify(mergeProgress(merged, rp)) !== JSON.stringify(rp)) dirty.add(`progress:${rp.profileId}`);
      changed = true;
    }
    for (const { profileId, settings } of snap.settings) {
      if (dirty.has(`settings:${profileId}`) || !remoteIds.has(profileId)) continue;
      await this.local.saveSettings(profileId, settings);
      changed = true;
    }
    const other: Record<string, number> = {};
    for (const r of snap.playtime) {
      if (r.deviceId === this.deviceId) continue;
      const key = `${r.profileId}|${r.date}`;
      other[key] = (other[key] ?? 0) + r.seconds;
    }
    this.kv.set(OTHER_PLAYTIME, JSON.stringify(other));
    if (snap.custom && !dirty.has("custom")) {
      await this.local.saveCustomQuestions(snap.custom);
      changed = true;
    }

    // Hợp với khóa bẩn mới phát sinh trong lúc kéo (người dùng vẫn đang chơi).
    const current = this.readSet(DIRTY);
    dirty.forEach((k) => current.add(k));
    this.writeSet(DIRTY, current);
    this.writeSet(KNOWN, new Set([...remoteIds].filter((id) => !dirty.has(`delete:${id}`))));
    if (changed) this.listeners.forEach((l) => l());
  }

  private async push(remote: RemoteStore) {
    const keys = [...this.readSet(DIRTY)].sort((a, b) => PRIORITY.indexOf(a.split(":")[0]) - PRIORITY.indexOf(b.split(":")[0]));
    const known = this.readSet(KNOWN);
    const profiles = new Map((await this.local.listProfiles()).map((p) => [p.id, p]));
    for (const key of keys) {
      const [kind, id, date] = key.split(":");
      if (kind === "delete") {
        await remote.deleteProfile(id);
        known.delete(id);
      } else if (kind === "profile") {
        const p = profiles.get(id);
        if (p) await remote.upsertProfile(p);
        known.add(id);
      } else if (kind === "progress") {
        if (profiles.has(id)) await remote.upsertProgress(await this.local.getProgress(id));
      } else if (kind === "settings") {
        if (profiles.has(id)) await remote.upsertSettings(id, await this.local.getSettings(id));
      } else if (kind === "playtime") {
        if (profiles.has(id)) await remote.upsertPlaytime({ profileId: id, date, deviceId: this.deviceId, seconds: await this.local.getPlaytime(id, date) });
      } else if (kind === "custom") {
        await remote.saveCustom(await this.local.getCustomQuestions());
      }
      const d = this.readSet(DIRTY);
      d.delete(key);
      this.writeSet(DIRTY, d);
      this.writeSet(KNOWN, known);
    }
  }
}
