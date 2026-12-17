import { createStore, type StoreApi } from "zustand";
import { buildCustomSubject, type CustomQuestion } from "../content/custom";
import { findRegion, setCustomSubject } from "../content/registry";
import type { Tier } from "../content/types";
import type { CompanionSpecies } from "../core/companion";
import { buyHomeItem, EMPTY_HOME, moveHomeItem, type HomeBuyError } from "../core/home";
import { dateKey, isOverLimit, lastNDays } from "../core/playtime";
import type { SessionSummary } from "../core/session";
import { buyAccessory, type BuyError } from "../core/shop";
import { tierForAge } from "../core/tier";
import {
  DEFAULT_SETTINGS,
  type Profile,
  type ProfileProgress,
  type ProfileSettings,
  type ProgressRepo,
} from "../platform/storage/model";
import { UNCONFIGURED, type SyncService, type SyncStatus } from "../platform/remote/syncService";
import { applyLessonComplete, applySessionSummary } from "./apply";

export type ProfileReport = {
  profile: Profile;
  progress: ProfileProgress;
  settings: ProfileSettings;
  playedToday: number;
  /** 7 ngày gần nhất (cũ → mới), ngày không chơi có 0 giây. */
  week: { date: string; seconds: number }[];
};

export type GameState = {
  persistent: boolean;
  profiles: Profile[];
  profile: Profile | null;
  progress: ProfileProgress | null;
  settings: ProfileSettings;
  /** Số giây đã chơi hôm nay của hồ sơ đang chọn. */
  playedToday: number;
  /** Bộ câu hỏi tự soạn (Đảo Của Em). */
  customQuestions: CustomQuestion[];
  /** Trạng thái tài khoản phụ huynh + đồng bộ. */
  sync: SyncStatus;

  loadProfiles(): Promise<void>;
  loadCustomQuestions(): Promise<void>;
  /** Nạp lại mọi thứ từ kho (sau khi dữ liệu máy chủ được gộp vào). */
  reloadFromRepo(): Promise<void>;
  attachSync(service: SyncService): void;
  signInParent(email: string, password: string): Promise<void>;
  signUpParent(email: string, password: string): Promise<"signed-in" | "check-email">;
  signOutParent(): Promise<void>;
  syncNow(): Promise<void>;
  saveCustomQuestions(questions: CustomQuestion[]): Promise<void>;
  /** `tier` bỏ trống thì lấy theo tuổi. */
  createProfile(input: { name: string; age: number; species: CompanionSpecies; tier?: Tier }): Promise<Profile>;
  setTier(profileId: string, tier: Tier): Promise<void>;
  selectProfile(id: string): Promise<void>;
  signOut(): void;
  completeLesson(nodeId: string): Promise<void>;
  /** `nodeId = null` cho lượt tuần tra. */
  finishSession(regionId: string, nodeId: string | null, summary: SessionSummary): Promise<void>;
  buyAccessory(id: string): Promise<BuyError | null>;
  equipAccessory(id: string | null): Promise<void>;
  buyHomeItem(id: string): Promise<HomeBuyError | null>;
  moveHomeItem(from: number, to: number): Promise<void>;
  saveSettings(profileId: string, settings: ProfileSettings): Promise<void>;
  addPlaytime(seconds: number): Promise<void>;
  getReport(profileId: string): Promise<ProfileReport | null>;
  deleteProfile(id: string): Promise<void>;
};

export type GameStore = StoreApi<GameState>;

type Options = { persistent: boolean; now?: () => number; newId?: () => string };

export function isSleeping(s: Pick<GameState, "playedToday" | "settings">): boolean {
  return isOverLimit(s.playedToday, s.settings.dailyLimitMinutes);
}

export function createGameStore(repo: ProgressRepo, opts: Options): GameStore {
  const now = opts.now ?? Date.now;
  const newId = opts.newId ?? (() => crypto.randomUUID());

  let syncService: SyncService = UNCONFIGURED;

  return createStore<GameState>()((set, get) => {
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
    };

    return {
      persistent: opts.persistent,
      profiles: [],
      profile: null,
      progress: null,
      settings: DEFAULT_SETTINGS,
      playedToday: 0,
      customQuestions: [],
      sync: UNCONFIGURED.status(),

      async loadProfiles() {
        set({ profiles: await repo.listProfiles() });
      },

      async reloadFromRepo() {
        await Promise.all([get().loadProfiles(), get().loadCustomQuestions()]);
        const current = get().profile;
        if (!current) return;
        if (get().profiles.some((p) => p.id === current.id)) await get().selectProfile(current.id);
        else get().signOut();
      },

      attachSync(service) {
        syncService = service;
        set({ sync: service.status() });
        service.subscribe((sync) => set({ sync }));
      },

      signInParent: (email, password) => syncService.signIn(email, password),
      signUpParent: (email, password) => syncService.signUp(email, password),
      signOutParent: () => syncService.signOut(),
      syncNow: () => syncService.syncNow(),

      async loadCustomQuestions() {
        const customQuestions = await repo.getCustomQuestions();
        setCustomSubject(buildCustomSubject(customQuestions));
        set({ customQuestions });
      },

      async saveCustomQuestions(customQuestions) {
        await repo.saveCustomQuestions(customQuestions);
        setCustomSubject(buildCustomSubject(customQuestions));
        set({ customQuestions });
      },

      async createProfile({ name, age, species, tier }) {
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
        };
        await repo.saveProfile(profile);
        set((s) => ({ profiles: [...s.profiles, profile] }));
        await get().selectProfile(profile.id);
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
        const [progress, settings, playedToday] = await Promise.all([
          repo.getProgress(id),
          repo.getSettings(id),
          repo.getPlaytime(id, dateKey(now())),
        ]);
        set({ profile, progress, settings, playedToday });
      },

      signOut() {
        set({ profile: null, progress: null, settings: DEFAULT_SETTINGS, playedToday: 0 });
      },

      async completeLesson(nodeId) {
        const { profile, progress } = active();
        const r = applyLessonComplete(progress, profile, nodeId);
        await commit(r.profile, r.progress);
      },

      async finishSession(regionId, nodeId, summary) {
        const found = findRegion(regionId);
        if (!found) return;
        const { profile, progress } = active();
        const r = applySessionSummary(progress, profile, found.region, nodeId, summary, now());
        await commit(r.profile, r.progress);
      },

      async buyAccessory(id) {
        const { profile, progress } = active();
        const r = buyAccessory(profile, id);
        if (!r.ok) return r.error;
        await commit(r.value, progress);
        return null;
      },

      async equipAccessory(id) {
        const { profile, progress } = active();
        if (id !== null && !profile.accessories.includes(id)) return;
        await commit({ ...profile, equippedAccessory: id }, progress);
      },

      async buyHomeItem(id) {
        const { profile, progress } = active();
        const r = buyHomeItem(profile, id);
        if (!r.ok) return r.error;
        await commit(r.value, progress);
        return null;
      },

      async moveHomeItem(from, to) {
        const { profile, progress } = active();
        await commit({ ...profile, home: moveHomeItem(profile.home, from, to) }, progress);
      },

      async saveSettings(profileId, settings) {
        await repo.saveSettings(profileId, settings);
        if (get().profile?.id === profileId) set({ settings });
      },

      async addPlaytime(seconds) {
        const profile = get().profile;
        if (!profile) return;
        await repo.addPlaytime(profile.id, dateKey(now()), seconds);
        set((s) => ({ playedToday: s.playedToday + seconds }));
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
        const week = lastNDays(now(), 7).map((date) => ({ date, seconds: byDate.get(date) ?? 0 }));
        return { profile, progress, settings, playedToday: week[week.length - 1].seconds, week };
      },

      async deleteProfile(id) {
        await repo.deleteProfile(id);
        set((s) => ({ profiles: s.profiles.filter((p) => p.id !== id) }));
        if (get().profile?.id === id) get().signOut();
      },
    };
  });
}
