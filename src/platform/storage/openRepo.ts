import { DexieRepo } from "./dexieRepo";
import { MemoryRepo } from "./memoryRepo";
import type { ProgressRepo } from "./model";

/** Mở IndexedDB; nếu không được (vd. trình duyệt riêng tư) thì dùng bộ nhớ tạm. */
export async function openRepo(
  dbName = "quan-dao-tri-thuc",
): Promise<{ repo: ProgressRepo; persistent: boolean }> {
  try {
    const repo = new DexieRepo(dbName);
    await repo.open();
    return { repo, persistent: true };
  } catch (err) {
    console.warn("IndexedDB unavailable, progress will not be saved", err);
    return { repo: new MemoryRepo(), persistent: false };
  }
}
