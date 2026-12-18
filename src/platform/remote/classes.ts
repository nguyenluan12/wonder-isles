/**
 * Lớp học qua mạng (bảng `classes`, `class_members` + hàm RPC trong supabase/migrations/0002_classes.sql).
 * Giáo viên đăng nhập để tạo/xem lớp; máy của bé vào lớp bằng mã, không cần tài khoản, và gửi bản tóm tắt tiến độ
 * (`MemberReport`) — chỉ những gì giáo viên cần: điểm, kỹ năng, lỗi, thời gian học; không có vỏ sò, nhà, cài đặt riêng.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import type { CompanionSpecies } from "../../core/companion";
import type { Tier } from "../../content/types";
import type { CustomQuestion } from "../../content/custom";
import type { HomeSnapshot } from "../../core/snapshot";
import type { ProfileProgress } from "../storage/model";

export type ClassAssignment = { regionId: string | null; note?: string };
export type ClassInfo = { id: string; code: string; name: string; assignment: ClassAssignment | null; sets: CustomQuestion[]; visits: boolean; open: boolean; createdAt: number };
export type MemberLink = { memberId: string; secret: string };
/** Máy bé nhận về sau khi vào lớp / báo cáo: tên lớp, bài giao, bộ đề cô chia sẻ (chưa kiểm — dùng `parseSharedQuestions`). */
export type ClassJoin = { className: string; assignment: ClassAssignment | null; sets?: unknown; visits?: boolean };
/** Nhà một bạn cùng lớp: khóa băm + bản chụp (chưa kiểm — dùng `parseSnapshot`). */
export type ClassHome = { key: string; home: unknown };

export type MemberReport = {
  v: 1;
  age: number;
  tier: Tier;
  companionSpecies: CompanionSpecies;
  week: { date: string; seconds: number }[];
  progress: Pick<ProfileProgress, "nodes" | "skills" | "errorTags" | "questions">;
  assignedRegion: string | null;
};
export type ClassMember = { id: string; name: string; report: MemberReport | null; updatedAt: number };

/** Phía giáo viên cần đăng nhập; phía gia đình (join/report/leave) thì không. */
export interface ClassApi {
  listClasses(): Promise<ClassInfo[]>;
  createClass(name: string): Promise<ClassInfo>;
  deleteClass(id: string): Promise<void>;
  setAssignment(classId: string, assignment: ClassAssignment | null): Promise<void>;
  /** Bộ đề tự soạn chia sẻ cho lớp (thay toàn bộ). */
  setSets(classId: string, questions: CustomQuestion[]): Promise<void>;
  /** Cho cả lớp tham quan nhà nhau (chỉ nhà được phụ huynh đồng ý). */
  setVisits(classId: string, on: boolean): Promise<void>;
  /** Mở/khóa lớp: khóa thì không ai vào thêm được (bé đã trong lớp vẫn bình thường). */
  setOpen(classId: string, open: boolean): Promise<void>;
  listMembers(classId: string): Promise<ClassMember[]>;
  removeMember(memberId: string): Promise<void>;
  /** null = sai mã; `{ closed: true }` = lớp đang khóa. */
  join(code: string, link: MemberLink, name: string): Promise<ClassJoin | { closed: true } | null>;
  /** `home`: bản chụp nhà nếu phụ huynh đồng ý chia sẻ, null = không chia sẻ. */
  report(link: MemberLink, report: MemberReport, home?: HomeSnapshot | null): Promise<ClassJoin | null>;
  classHomes(link: MemberLink): Promise<ClassHome[]>;
  leave(link: MemberLink): Promise<void>;
}

/** Chữ dễ đọc, bỏ các ký tự dễ nhầm (I/1, O/0). */
const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function randomChars(n: number, alphabet: string): string {
  const bytes = crypto.getRandomValues(new Uint8Array(n));
  return [...bytes].map((b) => alphabet[b % alphabet.length]).join("");
}

export const newClassCode = () => randomChars(6, CODE_ALPHABET);
export const newMemberLink = (): MemberLink => ({
  memberId: crypto.randomUUID(),
  secret: randomChars(32, "abcdefghijklmnopqrstuvwxyz0123456789"),
});
export const normalizeCode = (code: string) => code.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");

/** Máy chủ giả trong bộ nhớ, cùng luật với các hàm SQL — cho test và cho máy chưa cấu hình. */
export class MemoryClassServer {
  private classes = new Map<string, ClassInfo & { owner: string }>();
  private members = new Map<string, ClassMember & { classId: string; secret: string; home: HomeSnapshot | null; joinedAt: number }>();

  api(userId: string | null): ClassApi {
    const mine = (id: string) => {
      const c = this.classes.get(id);
      return c && userId && c.owner === userId ? c : null;
    };
    const info = (c: ClassInfo): ClassJoin => ({ className: c.name, assignment: c.assignment, sets: c.sets, visits: c.visits });
    const strip = ({ owner: _o, ...c }: ClassInfo & { owner: string }): ClassInfo => c;
    return {
      listClasses: async () => [...this.classes.values()].filter((c) => c.owner === userId).map(strip),
      createClass: async (name) => {
        if (!userId) throw new Error("not signed in");
        const c = { id: crypto.randomUUID(), code: newClassCode(), name: name.trim().slice(0, 60), assignment: null, sets: [], visits: false, open: true, createdAt: Date.now(), owner: userId };
        this.classes.set(c.id, c);
        return strip(c);
      },
      deleteClass: async (id) => {
        if (!mine(id)) return;
        this.classes.delete(id);
        for (const [k, m] of this.members) if (m.classId === id) this.members.delete(k);
      },
      setAssignment: async (classId, assignment) => {
        const c = mine(classId);
        if (c) c.assignment = assignment;
      },
      setSets: async (classId, questions) => {
        const c = mine(classId);
        if (c) c.sets = questions;
      },
      setVisits: async (classId, on) => {
        const c = mine(classId);
        if (c) c.visits = on;
      },
      setOpen: async (classId, open) => {
        const c = mine(classId);
        if (c) c.open = open;
      },
      listMembers: async (classId) =>
        mine(classId) ? [...this.members.values()].filter((m) => m.classId === classId).map(({ id, name, report, updatedAt }) => ({ id, name, report, updatedAt })) : [],
      removeMember: async (memberId) => {
        const m = this.members.get(memberId);
        if (m && mine(m.classId)) this.members.delete(memberId);
      },
      join: async (code, link, name) => {
        if (link.secret.length < 16) return null;
        const c = [...this.classes.values()].find((x) => x.code === normalizeCode(code));
        if (!c) return null;
        const old = this.members.get(link.memberId);
        if (old && old.secret !== link.secret) return null;
        if (!c.open && old?.classId !== c.id) return { closed: true };
        this.members.set(link.memberId, {
          id: link.memberId,
          name: name.trim().slice(0, 40),
          report: old?.report ?? null,
          home: old?.home ?? null,
          updatedAt: Date.now(),
          joinedAt: old?.joinedAt ?? Date.now(),
          classId: c.id,
          secret: link.secret,
        });
        return info(c);
      },
      report: async (link, report, home = null) => {
        const m = this.members.get(link.memberId);
        if (!m || m.secret !== link.secret) return null;
        m.report = report;
        m.home = home;
        m.updatedAt = Date.now();
        return info(this.classes.get(m.classId)!);
      },
      classHomes: async (link) => {
        const me = this.members.get(link.memberId);
        if (!me || me.secret !== link.secret || !this.classes.get(me.classId)?.visits) return [];
        return [...this.members.values()]
          .filter((o) => o.classId === me.classId && o.id !== me.id && o.home)
          .sort((a, b) => a.joinedAt - b.joinedAt)
          .map((o) => ({ key: `k-${o.id.slice(0, 8)}`, home: o.home }));
      },
      leave: async (link) => {
        const m = this.members.get(link.memberId);
        if (m && m.secret === link.secret) this.members.delete(link.memberId);
      },
    };
  }
}

/** Máy chủ chưa chạy 0002_classes.sql (thiếu bảng / hàm). */
export const CLASSES_NOT_READY = "classes-not-ready";
export const isClassesNotReady = (e: unknown) => e instanceof Error && e.message === CLASSES_NOT_READY;

function must<T>(r: { data: T; error: { message: string; code?: string } | null }): T {
  if (r.error) {
    if (["PGRST202", "PGRST205", "42P01", "42883"].includes(r.error.code ?? "")) throw new Error(CLASSES_NOT_READY);
    throw new Error(r.error.message);
  }
  return r.data;
}

type ClassRow = { id: string; code: string; name: string; assignment: ClassAssignment | null; sets: CustomQuestion[] | null; visits: boolean | null; open: boolean | null; created_at: string };

/** Bản thật trên Supabase (bảng + RPC của 0002_classes.sql). */
export function supabaseClassApi(db: SupabaseClient): ClassApi {
  const toInfo = (r: ClassRow): ClassInfo => ({ id: r.id, code: r.code, name: r.name, assignment: r.assignment, sets: r.sets ?? [], visits: !!r.visits, open: r.open !== false, createdAt: Date.parse(r.created_at) });
  const COLS = "id, code, name, assignment, sets, visits, open, created_at";
  return {
    async listClasses() {
      return (must(await db.from("classes").select(COLS).order("created_at")) as ClassRow[]).map(toInfo);
    },
    async createClass(name) {
      // Mã trùng (rất hiếm) → thử mã khác.
      for (let i = 0; ; i++) {
        const r = await db.from("classes").insert({ code: newClassCode(), name: name.trim().slice(0, 60) }).select(COLS).single();
        if (!r.error) return toInfo(r.data as ClassRow);
        if (i >= 4 || !/duplicate|unique/i.test(r.error.message)) must(r);
      }
    },
    async deleteClass(id) {
      must(await db.from("classes").delete().eq("id", id));
    },
    async setAssignment(classId, assignment) {
      must(await db.from("classes").update({ assignment }).eq("id", classId));
    },
    async setSets(classId, questions) {
      must(await db.from("classes").update({ sets: questions }).eq("id", classId));
    },
    async setVisits(classId, on) {
      must(await db.from("classes").update({ visits: on }).eq("id", classId));
    },
    async setOpen(classId, open) {
      must(await db.from("classes").update({ open }).eq("id", classId));
    },
    async listMembers(classId) {
      const rows = must(await db.from("class_members").select("id, name, report, updated_at").eq("class_id", classId)) as {
        id: string;
        name: string;
        report: MemberReport | null;
        updated_at: string;
      }[];
      return rows.map((r) => ({ id: r.id, name: r.name, report: r.report, updatedAt: Date.parse(r.updated_at) }));
    },
    async removeMember(memberId) {
      must(await db.from("class_members").delete().eq("id", memberId));
    },
    async join(code, link, name) {
      return must(await db.rpc("join_class", { p_code: normalizeCode(code), p_member: link.memberId, p_secret: link.secret, p_name: name })) as
        | ClassJoin
        | { closed: true }
        | null;
    },
    async report(link, report, home = null) {
      return must(await db.rpc("report_to_class", { p_member: link.memberId, p_secret: link.secret, p_report: report, p_home: home })) as ClassJoin | null;
    },
    async classHomes(link) {
      return (must(await db.rpc("class_homes", { p_member: link.memberId, p_secret: link.secret })) as ClassHome[] | null) ?? [];
    },
    async leave(link) {
      must(await db.rpc("leave_class", { p_member: link.memberId, p_secret: link.secret }));
    },
  };
}
