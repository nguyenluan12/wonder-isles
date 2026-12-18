import { z } from "zod";
import { mergeQuestions, type CustomQuestion } from "../content/custom";
import {
  emptyProgress,
  normalizeProfile,
  type Profile,
  type ProfileProgress,
  type ProfileSettings,
  type ProgressRepo,
} from "../platform/storage/model";
import { mergeProfile, mergeProgress } from "./merge";

/** File sao lưu toàn bộ dữ liệu trên máy — chuyển máy không cần tài khoản. */
export type Backup = {
  format: "qdtt-backup";
  version: 1;
  exportedAt: string;
  profiles: { profile: Profile; progress: ProfileProgress; settings: ProfileSettings; playtime: { date: string; seconds: number }[] }[];
  custom: CustomQuestion[];
};

export async function exportBackup(repo: ProgressRepo): Promise<Backup> {
  const profiles = await repo.listProfiles();
  return {
    format: "qdtt-backup",
    version: 1,
    exportedAt: new Date().toISOString(),
    profiles: await Promise.all(
      profiles.map(async (profile) => ({
        profile,
        progress: await repo.getProgress(profile.id),
        settings: await repo.getSettings(profile.id),
        playtime: await repo.listPlaytime(profile.id),
      })),
    ),
    custom: await repo.getCustomQuestions(),
  };
}

const record = z.record(z.string(), z.unknown());
const BackupSchema = z.object({
  format: z.literal("qdtt-backup"),
  version: z.literal(1),
  profiles: z
    .array(
      z.object({
        profile: z.object({ id: z.string().min(1), name: z.string().min(1), age: z.number(), tier: z.enum(["mam", "choi", "tan"]), companionSpecies: z.string().min(1) }).passthrough(),
        progress: z.object({ nodes: record, skills: record, regions: record, errorTags: record }).passthrough(),
        settings: z.object({}).passthrough(),
        playtime: z.array(z.object({ date: z.string().min(1), seconds: z.number().min(0) })),
      }),
    )
    .max(500),
  custom: z.array(z.object({ id: z.string().min(1), prompt: z.string(), answers: z.array(z.string()) }).passthrough()).max(2000),
});

export function parseBackup(text: string): { ok: true; value: Backup } | { ok: false } {
  try {
    const r = BackupSchema.safeParse(JSON.parse(text));
    return r.success ? { ok: true, value: r.data as unknown as Backup } : { ok: false };
  } catch {
    return { ok: false };
  }
}

export type RestoreResult = { added: number; merged: number; questions: number };

/**
 * Khôi phục bằng cách gộp (như đồng bộ): hồ sơ mới được thêm; hồ sơ đã có thì gộp tiến trình (không mất sao),
 * giữ cài đặt trên máy này; thời gian chơi lấy số lớn hơn mỗi ngày (không cộng đôi); bộ đề thêm câu chưa có.
 */
export async function restoreBackup(repo: ProgressRepo, backup: Backup): Promise<RestoreResult> {
  const existing = new Map((await repo.listProfiles()).map((p) => [p.id, p]));
  let added = 0;
  let merged = 0;
  for (const entry of backup.profiles) {
    const incoming = normalizeProfile(entry.profile);
    const id = incoming.id;
    const progress: ProfileProgress = { ...emptyProgress(id), ...entry.progress, profileId: id };
    const mine = existing.get(id);
    if (mine) {
      await repo.saveProfile(mergeProfile(mine, incoming));
      await repo.saveProgress(mergeProgress(await repo.getProgress(id), progress));
      merged++;
    } else {
      await repo.saveProfile(incoming);
      await repo.saveProgress(progress);
      await repo.saveSettings(id, entry.settings);
      added++;
    }
    for (const { date, seconds } of entry.playtime) {
      const have = await repo.getPlaytime(id, date);
      if (seconds > have) await repo.addPlaytime(id, date, seconds - have);
    }
  }
  const current = await repo.getCustomQuestions();
  const all = mergeQuestions(current, backup.custom);
  if (all.length > current.length) await repo.saveCustomQuestions(all);
  return { added, merged, questions: all.length - current.length };
}
