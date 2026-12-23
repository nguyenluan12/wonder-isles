import { balance, EMPTY_LEDGER, type Ledger } from "../../core/wallet";
import type { CustomQuestion } from "../../content/custom";
import type { Tier } from "../../content/types";
import type { CompanionSpecies } from "../../core/companion";
import type { FogState } from "../../core/fog";
import { EMPTY_HOME, isOldHome, migrateHome, type HomeState } from "../../core/home";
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
  /** Đồ trang trí trong khu nhà. */
  home: HomeState;
  createdAt: number;
  /** Sổ cái vỏ sò — nguồn sự thật; `shells` luôn = balance(ledger) (giữ để đọc nhanh). */
  ledger: Ledger;
};

/** Gắn sổ cái mới và tính lại số dư. */
export function withLedger<P extends Profile>(profile: P, ledger: Ledger): P {
  return { ...profile, ledger, shells: balance(ledger) };
}

/** Bổ sung trường mới cho hồ sơ lưu từ phiên bản cũ. Số vỏ cũ thành khoản thu "legacy" (id cố định để mọi máy chuyển giống nhau). */
export function normalizeProfile(p: Partial<Profile> & Pick<Profile, "id">): Profile {
  const base = { accessories: [], equippedAccessory: null, shells: 0, home: EMPTY_HOME, createdAt: 0, ...p } as Profile;
  let ledger = p.ledger ?? (base.shells > 0 ? { earned: { legacy: { amount: base.shells, reason: "legacy", at: base.createdAt } }, spent: {} } : EMPTY_LEDGER);
  let home: HomeState = { ...EMPTY_HOME, ...base.home };
  if (isOldHome(base.home)) {
    const m = migrateHome(base.home, base.createdAt);
    home = m.home;
    ledger = { ...ledger, spent: { ...m.spent, ...ledger.spent } };
  }
  return withLedger({ ...base, home }, ledger);
}

export type ProfileProgress = {
  profileId: string;
  nodes: NodeResults;
  skills: Record<string, SkillProgress>;
  /** Trạng thái sương mù của các vùng đã chinh phục. */
  regions: Record<string, FogState>;
  /** Số lần gặp mỗi kiểu lỗi, vd. { "add.forgot-carry": 3 }. */
  errorTags: Record<string, number>;
  /** Kết quả lần thử đầu của câu tự soạn (id câu → số lần đúng/sai) — cho giáo viên xem câu nào nhiều bạn sai. */
  questions?: Record<string, QuestionTally>;
  /** Huy hiệu đã đạt (giữ mãi; xem `core/badges.ts`). */
  badges?: string[];
};

export type QuestionTally = { right: number; wrong: number };

export type ProfileSettings = {
  dailyLimitMinutes: number | null;
  /** "Tính giúp thú" khi mua đồ (mặc định bật; false = tắt). */
  shopMath?: boolean;
  /** Số phút tối đa ở khu nhà mỗi ngày (nằm trong giới hạn ngày); null/không có = không giới hạn riêng. */
  homeLimitMinutes?: number | null;
  /** Vùng phụ huynh/giáo viên giao cho bé: thú gợi ý vùng này trước. */
  assignedRegion?: string | null;
  /** Lời nhắn ngắn kèm bài được giao. */
  assignedNote?: string;
  /** Lớp học qua mạng mà bé đã vào (mã thành viên + bí mật do máy tạo; bài cô giao lần cuối đã nhận). */
  classLink?: ClassLink;
};

export type ClassLink = {
  code: string;
  memberId: string;
  secret: string;
  className: string;
  assignment?: { regionId: string | null; note?: string } | null;
  /** Bộ đề thầy cô chia sẻ cho lớp — chỉ hiện trong "Đảo Của Em" của bé này. */
  sets?: CustomQuestion[];
  /** Thầy cô cho cả lớp tham quan nhà nhau. */
  visits?: boolean;
  /** Phụ huynh đồng ý cho bạn cùng lớp xem nhà của bé (bản chụp có biệt danh, không tên thật). */
  shareHome?: boolean;
};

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
  /** Mọi ngày đã chơi của hồ sơ, sắp theo ngày tăng dần. */
  listPlaytime(profileId: string): Promise<{ date: string; seconds: number }[]>;
  getSettings(profileId: string): Promise<ProfileSettings>;
  saveSettings(profileId: string, s: ProfileSettings): Promise<void>;
  /** Bộ câu hỏi tự soạn — dùng chung cho cả gia đình/lớp, theo thứ tự tạo. */
  getCustomQuestions(): Promise<CustomQuestion[]>;
  saveCustomQuestions(questions: CustomQuestion[]): Promise<void>;
}
