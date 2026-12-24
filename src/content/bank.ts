import { SUBJECTS } from "./registry";
import type { SubjectModule } from "./types";

/**
 * Ngân hàng câu soạn sẵn (~1,5 MB JSON) không nằm trong gói tải lúc mở app: mỗi môn khai `loadItems` (import động),
 * màn cần câu hỏi (chơi, tuần tra, Hộ Vệ đến thăm, Xưởng) chờ `loadItemBanks()` rồi đọc `subject.items` như cũ.
 * Nạp một lần cho mỗi danh sách môn; tải lỗi (mất mạng lần đầu) thì lần gọi sau thử lại.
 */
const pending = new WeakMap<readonly SubjectModule[], Promise<void>>();

export function itemBanksReady(subjects: readonly SubjectModule[] = SUBJECTS): boolean {
  return subjects.every((s) => s.items !== undefined || !s.loadItems);
}

export function loadItemBanks(subjects: readonly SubjectModule[] = SUBJECTS): Promise<void> {
  const running = pending.get(subjects);
  if (running) return running;
  const job = Promise.all(
    subjects.map(async (s) => {
      if (s.items === undefined && s.loadItems) s.items = await s.loadItems();
    }),
  ).then(
    () => undefined,
    (err: unknown) => {
      pending.delete(subjects);
      throw err;
    },
  );
  pending.set(subjects, job);
  return job;
}
