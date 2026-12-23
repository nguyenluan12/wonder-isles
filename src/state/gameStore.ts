import { openChest } from "../core/chest";
import { getSubjects } from "../content/registry";
import { createStore, type StoreApi } from "zustand";
import { buildCustomSubject, mergeQuestions, parseSharedQuestions, type CustomQuestion } from "../content/custom";
import { findRegion, setCustomSubject } from "../content/registry";
import type { Tier } from "../content/types";
import { companionStage, type CompanionSpecies } from "../core/companion";
import {
  claimAwards,
  EMPTY_HOME,
  homeItem,
  isForSale,
  houseLevel,
  moveItem,
  ownsPaint,
  paintDef,
  paintRoom,
  placeItem,
  storeItem,
  unlockedRooms,
  upgradeStatus,
  WELCOME_GIFT,
  type HomeItem,
  type RoomId,
} from "../core/home";
import { totalStars } from "../core/progression";
import { rewardVisit } from "../core/visits";
import { harvest, ripeFruits } from "../core/tree";
import { ownsVehicle, vehicleDef, vehicleStatus } from "../core/vehicles";
import { dateKey, homeTimeKey, isOverLimit, lastNDays } from "../core/playtime";
import type { SessionSummary } from "../core/session";
import { buyAccessory, type BuyError } from "../core/shop";
import { tierForAge } from "../core/tier";
import {
  DEFAULT_SETTINGS,
  withLedger,
  type Profile,
  type ProfileProgress,
  type ProfileSettings,
  type ProgressRepo,
} from "../platform/storage/model";
import { UNCONFIGURED, type SyncService, type SyncStatus } from "../platform/remote/syncService";
import { isClassesNotReady, newMemberLink, normalizeCode, type ClassApi, type ClassAssignment } from "../platform/remote/classes";
import { memberReport } from "./classSync";
import { homeSnapshot, parseSnapshot, type HomeSnapshot } from "../core/snapshot";
import { applyLessonComplete, applySessionSummary } from "./apply";
import { exportBackup, parseBackup, restoreBackup, type Backup, type RestoreResult } from "./backup";
import { earn, EMPTY_LEDGER, spend } from "../core/wallet";

export type ProfileReport = {
  profile: Profile;
  progress: ProfileProgress;
  settings: ProfileSettings;
  playedToday: number;
  /** 7 ngày gần nhất (cũ → mới), ngày không chơi có 0 giây. */
  week: { date: string; seconds: number }[];
  /** Số giây ở khu nhà trong 7 ngày đó (đã nằm trong `week`). */
  homeWeek: number;
};

export type GameState = {
  persistent: boolean;
  profiles: Profile[];
  profile: Profile | null;
  progress: ProfileProgress | null;
  settings: ProfileSettings;
  /** Số giây đã chơi hôm nay của hồ sơ đang chọn. */
  playedToday: number;
  /** Số giây ở khu nhà hôm nay (đã nằm trong `playedToday`). */
  homeToday: number;
  /** Bộ câu hỏi tự soạn (Đảo Của Em). */
  customQuestions: CustomQuestion[];
  /** Trạng thái tài khoản phụ huynh + đồng bộ. */
  sync: SyncStatus;

  loadProfiles(): Promise<void>;
  loadCustomQuestions(): Promise<void>;
  /** Nạp lại mọi thứ từ kho (sau khi dữ liệu máy chủ được gộp vào). */
  reloadFromRepo(): Promise<void>;
  /** Toàn bộ dữ liệu trên máy, để lưu thành file. */
  exportData(): Promise<Backup>;
  /** Khôi phục (gộp) từ nội dung file sao lưu; null nếu file không hợp lệ. */
  restoreData(text: string): Promise<RestoreResult | null>;
  attachSync(service: SyncService): void;
  /** Lớp học qua mạng (mặc định lấy từ dịch vụ đồng bộ; test gắn máy chủ giả). */
  attachClasses(api: ClassApi | null): void;
  /** Có máy chủ lớp học (để hiện ô "Vào lớp" / "Lớp học trên mạng"). */
  classesOnline: boolean;
  classApi(): ClassApi | null;
  /** Gia đình cho bé vào lớp bằng mã cô giáo đưa. */
  joinClass(profileId: string, code: string): Promise<"ok" | "bad-code" | "closed" | "offline" | "not-ready">;
  leaveClass(profileId: string): Promise<void>;
  /** Gửi tóm tắt tiến độ lên lớp (nếu bé đã vào lớp) và nhận bài cô giao mới. Lỗi mạng thì bỏ qua, lần sau gửi lại. */
  reportClass(profileId: string): Promise<void>;
  /** Phụ huynh bật/tắt cho bạn cùng lớp tham quan nhà của bé. */
  setShareHome(profileId: string, on: boolean): Promise<void>;
  /** Nhà của các bạn cùng lớp (đã kiểm); null nếu chưa tải được. */
  loadClassHomes(profileId: string): Promise<{ key: string; home: HomeSnapshot }[] | null>;
  signInParent(email: string, password: string): Promise<void>;
  signUpParent(email: string, password: string): Promise<"signed-in" | "check-email">;
  signOutParent(): Promise<void>;
  resetParentPassword(email: string): Promise<void>;
  updateParentPassword(password: string): Promise<void>;
  syncNow(): Promise<void>;
  saveCustomQuestions(questions: CustomQuestion[]): Promise<void>;
  /** `tier` bỏ trống thì lấy theo tuổi. */
  /** `select: false`: chỉ tạo hồ sơ (người lớn thêm con/học sinh), không chuyển sang chơi. */
  createProfile(input: { name: string; age: number; species: CompanionSpecies; tier?: Tier; select?: boolean }): Promise<Profile>;
  setTier(profileId: string, tier: Tier): Promise<void>;
  selectProfile(id: string): Promise<void>;
  signOut(): void;
  /** Trả về số vỏ thật sự nhận. */
  completeLesson(nodeId: string): Promise<number>;
  /** `nodeId = null` cho lượt tuần tra. */
  /** Trả về số vỏ thật sự nhận. */
  finishSession(regionId: string, nodeId: string | null, summary: SessionSummary): Promise<number>;
  buyAccessory(id: string): Promise<BuyError | null>;
  equipAccessory(id: string | null): Promise<void>;
  /** Mua một món đồ nhà vào kho. */
  buyHomeItem(id: string): Promise<HomeBuyError | null>;
  /** Đặt món từ kho vào điểm đặt (mua luôn nếu `buy` và kho chưa có). */
  placeHomeItem(room: RoomId, spot: string, itemId: string, buy?: boolean): Promise<HomeBuyError | null>;
  moveHomeItem(room: RoomId, from: string, to: string): Promise<void>;
  storeHomeItem(room: RoomId, spot: string): Promise<void>;
  /** Nâng cấp nhà nếu đủ điều kiện học + vỏ. */
  upgradeHouse(): Promise<boolean>;
  setHomeGoal(itemId: string | null): Promise<void>;
  /** Sơn tường/lát sàn một phòng (mua mẫu nếu `buy` và chưa có). */
  paintHomeRoom(room: RoomId, paintId: string, buy?: boolean): Promise<HomeBuyError | null>;
  /** Mua xe (cần đủ điều kiện) rồi chọn luôn. */
  buyVehicle(id: string): Promise<HomeBuyError | null>;
  selectVehicle(id: string | null): Promise<void>;
  /** Trả lời đúng "Tính giúp thú" khi mua: +1 vỏ. */
  rewardCheckout(): Promise<void>;
  /** Mở rương giữa đường của vùng (một lần, số vỏ cố định). */
  openRegionChest(regionId: string): Promise<boolean>;
  /** Hái một quả trên Cây Tri Thức (+2 vỏ, mỗi lượt học một quả). */
  harvestFruit(sessionId: string): Promise<boolean>;
  /** Trả lời đúng câu đố của Hộ Vệ ghé thăm: +1 vỏ nếu hôm nay chưa đủ 3 lần. */
  rewardGuardianVisit(): Promise<boolean>;
  /** Nhận đồ thành tích cho các huy hiệu đã đạt; trả về các món mới nhận. */
  claimHomeAwards(badgeIds: readonly string[]): Promise<HomeItem[]>;
  /** Ghi lại huy hiệu đã đạt (giữ mãi); chỉ lưu khi có huy hiệu mới. */
  keepBadges(badgeIds: readonly string[]): Promise<void>;
  /** Xong cảnh mở đầu: tặng món quà chào mừng (một lần). */
  finishHomeIntro(): Promise<void>;
  saveSettings(profileId: string, settings: ProfileSettings): Promise<void>;
  /** `area: "home"` = đang ở khu nhà: cộng cả vào tổng ngày lẫn bộ đếm riêng của khu nhà. */
  addPlaytime(seconds: number, area?: "home"): Promise<void>;
  getReport(profileId: string): Promise<ProfileReport | null>;
  deleteProfile(id: string): Promise<void>;
};

export type GameStore = StoreApi<GameState>;
export type HomeBuyError = "not-enough-shells" | "unknown";

type Options = { persistent: boolean; now?: () => number; newId?: () => string };

const CLASS_REPORT_DELAY_MS = 3000;

/** Hết thời gian ở khu nhà trong ngày (phụ huynh đặt) — các đảo học vẫn mở. */
export function isHomeResting(s: Pick<GameState, "homeToday" | "settings">): boolean {
  return isOverLimit(s.homeToday, s.settings.homeLimitMinutes ?? null);
}

export function isSleeping(s: Pick<GameState, "playedToday" | "settings">): boolean {
  return isOverLimit(s.playedToday, s.settings.dailyLimitMinutes);
}

/**
 * Áp bài cô giao cho cả lớp vào cài đặt của bé — chỉ khi bài đó MỚI (khác lần nhận trước), để phụ huynh vẫn tự đổi
 * bài giao được mà không bị ghi đè ở lần đồng bộ sau.
 */
function withClassAssignment(settings: ProfileSettings, assignment: ClassAssignment | null): ProfileSettings {
  const link = settings.classLink;
  if (!link) return settings;
  const same = JSON.stringify(link.assignment ?? null) === JSON.stringify(assignment ?? null);
  if (same) return settings;
  const previous = link.assignment?.regionId ?? null;
  let applied: Partial<ProfileSettings> = {};
  if (assignment?.regionId) applied = { assignedRegion: assignment.regionId, assignedNote: assignment.note || undefined };
  // Cô bỏ bài: chỉ gỡ nếu bé vẫn đang có đúng bài cô giao (phụ huynh tự giao bài khác thì giữ).
  else if (previous && settings.assignedRegion === previous) applied = { assignedRegion: null, assignedNote: undefined };
  return { ...settings, ...applied, classLink: { ...link, assignment: assignment ?? null } };
}

export function createGameStore(repo: ProgressRepo, opts: Options): GameStore {
  const now = opts.now ?? Date.now;
  const newId = opts.newId ?? (() => crypto.randomUUID());

  let syncService: SyncService = UNCONFIGURED;
  let classApi: ClassApi | null = null;

  return createStore<GameState>()((set, get) => {
    /** "Đảo Của Em" = câu soạn trên máy + bộ đề lớp trên mạng của bé đang chơi. */
    const refreshCustomIsland = () => {
      const { customQuestions, profile, settings } = get();
      const classSets = profile ? (settings.classLink?.sets ?? []) : [];
      setCustomSubject(buildCustomSubject(mergeQuestions(customQuestions, classSets)));
    };
    const active = () => {
      const { profile, progress } = get();
      if (!profile || !progress) throw new Error("No active profile");
      return { profile, progress };
    };

    const commit = async (profile: Profile, progress: ProfileProgress) => {
      set((s) => ({
        profile,
        progress,
        profiles: s.profiles.map((p) => (p.id === profile.id ? profile : p)),
      }));
      await Promise.all([repo.saveProfile(profile), repo.saveProgress(progress)]);
      scheduleClassReport(profile.id);
    };

    /** Bé ở lớp trên mạng: gom các thay đổi (bài học, đồ trong nhà…) rồi gửi một lần sau vài giây. */
    let reportTimer: ReturnType<typeof setTimeout> | null = null;
    const scheduleClassReport = (profileId: string) => {
      if (!classApi || !get().settings.classLink) return;
      if (reportTimer) clearTimeout(reportTimer);
      reportTimer = setTimeout(() => {
        reportTimer = null;
        void get().reportClass(profileId);
      }, CLASS_REPORT_DELAY_MS);
    };

    return {
      persistent: opts.persistent,
      profiles: [],
      profile: null,
      progress: null,
      settings: DEFAULT_SETTINGS,
      playedToday: 0,
      homeToday: 0,
      customQuestions: [],
      sync: UNCONFIGURED.status(),
      classesOnline: false,

      async loadProfiles() {
        set({ profiles: await repo.listProfiles() });
      },

      exportData: () => exportBackup(repo),

      async restoreData(text) {
        const parsed = parseBackup(text);
        if (!parsed.ok) return null;
        const result = await restoreBackup(repo, parsed.value);
        await get().reloadFromRepo();
        await get().loadCustomQuestions();
        return result;
      },

      async reloadFromRepo() {
        await Promise.all([get().loadProfiles(), get().loadCustomQuestions()]);
        const current = get().profile;
        if (!current) return;
        if (get().profiles.some((p) => p.id === current.id)) await get().selectProfile(current.id);
        else get().signOut();
      },

      attachClasses(api) {
        classApi = api;
        set({ classesOnline: api !== null });
      },
      classApi: () => classApi,

      async joinClass(profileId, code) {
        const profile = (await repo.listProfiles()).find((p) => p.id === profileId);
        if (!classApi || !profile) return "offline";
        const settings = await repo.getSettings(profileId);
        const link = settings.classLink ?? newMemberLink();
        let joined;
        try {
          joined = await classApi.join(code, link, profile.name);
        } catch (e) {
          return isClassesNotReady(e) ? "not-ready" : "offline";
        }
        if (!joined) return "bad-code";
        if ("closed" in joined) return "closed";
        const classLink = { code: normalizeCode(code), memberId: link.memberId, secret: link.secret, className: joined.className, assignment: null, sets: parseSharedQuestions(joined.sets) };
        await get().saveSettings(profileId, withClassAssignment({ ...settings, classLink }, joined.assignment));
        await get().reportClass(profileId);
        return "ok";
      },

      async leaveClass(profileId) {
        const settings = await repo.getSettings(profileId);
        if (!settings.classLink) return;
        try {
          await classApi?.leave(settings.classLink);
        } catch {
          // Mất mạng: vẫn rời lớp trên máy này; cô giáo có thể xóa tên khỏi lớp.
        }
        const { classLink: _gone, ...rest } = settings;
        await get().saveSettings(profileId, rest);
      },

      async reportClass(profileId) {
        if (!classApi) return;
        const report = await get().getReport(profileId);
        const link = report?.settings.classLink;
        if (!report || !link) return;
        let back;
        const { profile, progress } = report;
        const home = link.shareHome ? homeSnapshot(profile, companionStage(totalStars(progress.nodes)), Object.keys(progress.regions)) : null;
        try {
          back = await classApi.report(link, memberReport(report), home);
        } catch {
          return;
        }
        const settings = await repo.getSettings(profileId);
        if (!back) {
          // Cô giáo đã xóa bé khỏi lớp.
          const { classLink: _gone, ...rest } = settings;
          await get().saveSettings(profileId, rest);
          return;
        }
        if (!settings.classLink) return;
        const next = withClassAssignment({ ...settings, classLink: { ...settings.classLink, className: back.className, sets: parseSharedQuestions(back.sets), visits: !!back.visits } }, back.assignment);
        if (JSON.stringify(next) !== JSON.stringify(settings)) await get().saveSettings(profileId, next);
      },

      async setShareHome(profileId, on) {
        const settings = await repo.getSettings(profileId);
        if (!settings.classLink) return;
        await get().saveSettings(profileId, { ...settings, classLink: { ...settings.classLink, shareHome: on } });
        await get().reportClass(profileId);
      },

      async loadClassHomes(profileId) {
        const link = (await repo.getSettings(profileId)).classLink;
        if (!classApi || !link) return null;
        try {
          const homes = await classApi.classHomes(link);
          return homes.flatMap((h) => {
            const home = parseSnapshot(h.home);
            return home ? [{ key: String(h.key), home }] : [];
          });
        } catch {
          return null;
        }
      },

      attachSync(service) {
        syncService = service;
        classApi = service.classes();
        set({ classesOnline: classApi !== null });
        set({ sync: service.status() });
        service.subscribe((sync) => set({ sync }));
      },

      signInParent: (email, password) => syncService.signIn(email, password),
      signUpParent: (email, password) => syncService.signUp(email, password),
      signOutParent: () => syncService.signOut(),
      resetParentPassword: (email) => syncService.resetPassword(email),
      updateParentPassword: (password) => syncService.updatePassword(password),
      syncNow: () => syncService.syncNow(),

      async loadCustomQuestions() {
        const customQuestions = await repo.getCustomQuestions();
        set({ customQuestions });
        refreshCustomIsland();
      },

      async saveCustomQuestions(customQuestions) {
        await repo.saveCustomQuestions(customQuestions);
        set({ customQuestions });
        refreshCustomIsland();
      },

      async createProfile({ name, age, species, tier, select = true }) {
        const profile: Profile = {
          id: newId(),
          name: name.trim(),
          age,
          tier: tier ?? tierForAge(age),
          companionSpecies: species,
          accessories: [],
          equippedAccessory: null,
          shells: 0,
          home: EMPTY_HOME,
          createdAt: now(),
          ledger: EMPTY_LEDGER,
        };
        await repo.saveProfile(profile);
        set((s) => ({ profiles: [...s.profiles, profile] }));
        if (select) await get().selectProfile(profile.id);
        return profile;
      },

      async setTier(profileId, tier) {
        const profile = (await repo.listProfiles()).find((p) => p.id === profileId);
        if (!profile) return;
        const updated = { ...profile, tier };
        await repo.saveProfile(updated);
        set((s) => ({
          profiles: s.profiles.map((p) => (p.id === profileId ? updated : p)),
          profile: s.profile?.id === profileId ? { ...s.profile, tier } : s.profile,
        }));
      },

      async selectProfile(id) {
        const profile = get().profiles.find((p) => p.id === id) ?? (await repo.listProfiles()).find((p) => p.id === id);
        if (!profile) return;
        const today = dateKey(now());
        const [progress, settings, playedToday, homeToday] = await Promise.all([
          repo.getProgress(id),
          repo.getSettings(id),
          repo.getPlaytime(id, today),
          repo.getPlaytime(id, homeTimeKey(today)),
        ]);
        set({ profile, progress, settings, playedToday, homeToday });
        refreshCustomIsland();
        void get().reportClass(id);
      },

      signOut() {
        set({ profile: null, progress: null, settings: DEFAULT_SETTINGS, playedToday: 0, homeToday: 0 });
        refreshCustomIsland();
      },

      async completeLesson(nodeId) {
        const { profile, progress } = active();
        const r = applyLessonComplete(progress, profile, nodeId, { id: `lesson:${newId()}`, at: now() });
        await commit(r.profile, r.progress);
        return r.earned;
      },

      async finishSession(regionId, nodeId, summary) {
        const found = findRegion(regionId);
        if (!found) return 0;
        const { profile, progress } = active();
        const r = applySessionSummary(progress, profile, found.region, nodeId, summary, now(), `session:${newId()}`);
        await commit(r.profile, r.progress);
        return r.earned;
      },

      async buyAccessory(id) {
        const { profile, progress } = active();
        const r = buyAccessory(profile, id);
        if (!r.ok) return r.error;
        const paid = spend(profile.ledger, `acc:${id}`, `acc:${id}`, profile.shells - r.value.shells, now()); // id cố định: mua một lần
        if (!paid.ok) return paid.error;
        await commit(withLedger(r.value, paid.ledger), progress);
        return null;
      },

      async equipAccessory(id) {
        const { profile, progress } = active();
        if (id !== null && !profile.accessories.includes(id)) return;
        await commit({ ...profile, equippedAccessory: id }, progress);
      },

      async buyHomeItem(id) {
        const { profile, progress } = active();
        const it = homeItem(id);
        const level = houseLevel(profile.ledger);
        if (!it || !isForSale(it) || !unlockedRooms(level, Object.keys(progress.regions)).some((r) => it.rooms.includes(r.id))) return "unknown";
        const paid = spend(profile.ledger, `buy:${newId()}`, `home:${id}`, it.price, now());
        if (!paid.ok) return paid.error;
        const home = profile.home.goal === id ? { ...profile.home, goal: null } : profile.home;
        await commit(withLedger({ ...profile, home }, paid.ledger), progress);
        return null;
      },

      async placeHomeItem(room, spot, itemId, buy = false) {
        const { profile, progress } = active();
        const level = houseLevel(profile.ledger);
        let ledger = profile.ledger;
        let home = placeItem(profile.home, ledger, level, room, spot, itemId, now());
        if (!home && buy) {
          const it = homeItem(itemId);
          if (!it || !isForSale(it)) return "unknown";
          const paid = spend(ledger, `buy:${newId()}`, `home:${itemId}`, it.price, now());
          if (!paid.ok) return paid.error;
          ledger = paid.ledger;
          home = placeItem(profile.home, ledger, level, room, spot, itemId, now());
        }
        if (!home) return "unknown";
        if (home.goal === itemId && ledger !== profile.ledger) home = { ...home, goal: null };
        await commit(withLedger({ ...profile, home }, ledger), progress);
        return null;
      },

      async moveHomeItem(room, from, to) {
        const { profile, progress } = active();
        const home = moveItem(profile.home, room, from, to, now());
        if (home) await commit({ ...profile, home }, progress);
      },

      async storeHomeItem(room, spot) {
        const { profile, progress } = active();
        await commit({ ...profile, home: storeItem(profile.home, room, spot, now()) }, progress);
      },

      async upgradeHouse() {
        const { profile, progress } = active();
        const level = houseLevel(profile.ledger);
        const st = upgradeStatus(level, {
          stars: totalStars(progress.nodes),
          regions: Object.keys(progress.regions).length,
          shells: profile.shells,
        });
        if (!st?.ready) return false;
        const paid = spend(profile.ledger, `house:${st.next.level}`, `house:${st.next.level}`, st.next.price, now());
        if (!paid.ok) return false;
        await commit(withLedger(profile, paid.ledger), progress);
        return true;
      },

      async setHomeGoal(itemId) {
        const { profile, progress } = active();
        await commit({ ...profile, home: { ...profile.home, goal: itemId } }, progress);
      },

      async paintHomeRoom(room, paintId, buy = false) {
        const { profile, progress } = active();
        const level = houseLevel(profile.ledger);
        let ledger = profile.ledger;
        const p = paintDef(paintId);
        if (!p) return "unknown";
        if (!ownsPaint(ledger, paintId)) {
          if (!buy) return "unknown";
          const paid = spend(ledger, `paint:${paintId}`, `paint:${paintId}`, p.price, now()); // id cố định: mua một lần
          if (!paid.ok) return paid.error;
          ledger = paid.ledger;
        }
        const home = paintRoom(profile.home, ledger, level, room, paintId, now());
        if (!home) return "unknown";
        await commit(withLedger({ ...profile, home }, ledger), progress);
        return null;
      },

      async buyVehicle(id) {
        const { profile, progress } = active();
        const v = vehicleDef(id);
        if (!v) return "unknown";
        if (!ownsVehicle(profile.ledger, id)) {
          const st = vehicleStatus(v, { level: houseLevel(profile.ledger), regions: Object.keys(progress.regions).length, shells: profile.shells });
          if (!st.unlocked) return "unknown";
          const paid = spend(profile.ledger, `vehicle:${id}`, `vehicle:${id}`, v.price, now()); // id cố định: mua một lần
          if (!paid.ok) return paid.error;
          await commit(withLedger({ ...profile, home: { ...profile.home, vehicle: id } }, paid.ledger), progress);
          return null;
        }
        await commit({ ...profile, home: { ...profile.home, vehicle: id } }, progress);
        return null;
      },

      async selectVehicle(id) {
        const { profile, progress } = active();
        if (id !== null && !ownsVehicle(profile.ledger, id)) return;
        await commit({ ...profile, home: { ...profile.home, vehicle: id } }, progress);
      },

      async rewardCheckout() {
        const { profile, progress } = active();
        await commit(withLedger(profile, earn(profile.ledger, `checkout:${newId()}`, 1, "checkout", now())), progress);
      },

      async openRegionChest(regionId) {
        const { profile, progress } = active();
        const region = getSubjects().flatMap((s) => s.regions).find((r) => r.id === regionId);
        if (!region) return false;
        const ledger = openChest(profile.ledger, region, progress.nodes, now());
        if (ledger === profile.ledger) return false;
        await commit(withLedger(profile, ledger), progress);
        return true;
      },

      async harvestFruit(sessionId) {
        const { profile, progress } = active();
        if (!ripeFruits(profile.ledger).includes(sessionId)) return false;
        await commit(withLedger(profile, harvest(profile.ledger, sessionId, now())), progress);
        return true;
      },

      async rewardGuardianVisit() {
        const { profile, progress } = active();
        const r = rewardVisit(profile.ledger, dateKey(now()), now());
        if (r.paid) await commit(withLedger(profile, r.ledger), progress);
        return r.paid;
      },

      async keepBadges(badgeIds) {
        const { profile, progress } = active();
        const had = progress.badges ?? [];
        if (badgeIds.every((id) => had.includes(id))) return;
        await commit(profile, { ...progress, badges: [...new Set([...had, ...badgeIds])].sort() });
      },

      async claimHomeAwards(badgeIds) {
        const { profile, progress } = active();
        const r = claimAwards(profile.ledger, badgeIds, now());
        if (r.granted.length) await commit(withLedger(profile, r.ledger), progress);
        return r.granted;
      },

      async finishHomeIntro() {
        const { profile, progress } = active();
        if (profile.home.seenIntro) return;
        // id cố định: dù xem cảnh mở đầu trên nhiều máy, quà chỉ tính một lần khi gộp.
        const gift = spend(profile.ledger, "gift:welcome", `home:${WELCOME_GIFT}`, 0, now());
        const ledger = gift.ok ? gift.ledger : profile.ledger;
        await commit(withLedger({ ...profile, home: { ...profile.home, seenIntro: true } }, ledger), progress);
      },

      async saveSettings(profileId, settings) {
        await repo.saveSettings(profileId, settings);
        if (get().profile?.id === profileId) {
          set({ settings });
          refreshCustomIsland();
        }
      },

      async addPlaytime(seconds, area) {
        const profile = get().profile;
        if (!profile) return;
        const date = dateKey(now());
        await repo.addPlaytime(profile.id, date, seconds);
        if (area === "home") await repo.addPlaytime(profile.id, homeTimeKey(date), seconds);
        set((s) => ({ playedToday: s.playedToday + seconds, homeToday: s.homeToday + (area === "home" ? seconds : 0) }));
      },

      async getReport(profileId) {
        const profile = (await repo.listProfiles()).find((p) => p.id === profileId);
        if (!profile) return null;
        const [progress, settings, history] = await Promise.all([
          repo.getProgress(profileId),
          repo.getSettings(profileId),
          repo.listPlaytime(profileId),
        ]);
        const byDate = new Map(history.map((h) => [h.date, h.seconds]));
        const days = lastNDays(now(), 7);
        const week = days.map((date) => ({ date, seconds: byDate.get(date) ?? 0 }));
        const homeWeek = days.reduce((sum, date) => sum + (byDate.get(homeTimeKey(date)) ?? 0), 0);
        return { profile, progress, settings, playedToday: week[week.length - 1].seconds, week, homeWeek };
      },

      async deleteProfile(id) {
        await repo.deleteProfile(id);
        set((s) => ({ profiles: s.profiles.filter((p) => p.id !== id) }));
        if (get().profile?.id === id) get().signOut();
      },
    };
  });
}
