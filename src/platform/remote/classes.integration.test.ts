// @vitest-environment node
/**
 * Lớp học trên mạng với Supabase thật (cần 0002_classes.sql đã chạy). Chạy bằng `npm run test:supabase`, cùng tài khoản
 * thử như supabase.integration.test.ts. Nếu máy chủ chưa có bảng lớp học thì test tự bỏ qua và in lời nhắc.
 * Lớp thử bị xóa sau khi chạy (thành viên xóa theo).
 */
import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";
import { afterAll, describe, expect, it } from "vitest";
import { isClassesNotReady, newMemberLink, supabaseClassApi, type ClassApi, type MemberReport } from "./classes";

function envFile(): Record<string, string> {
  try {
    return Object.fromEntries(
      readFileSync(".env.local", "utf8")
        .split("\n")
        .filter((l) => l.includes("="))
        .map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1).trim()]),
    );
  } catch {
    return {};
  }
}
const env = envFile();
const url = env.VITE_SUPABASE_URL;
const key = env.VITE_SUPABASE_PUBLISHABLE_KEY;
const email = process.env.QDTT_IT_EMAIL ?? env.QDTT_IT_EMAIL;
const password = process.env.QDTT_IT_PASSWORD ?? env.QDTT_IT_PASSWORD;

const report: MemberReport = {
  v: 1,
  age: 6,
  tier: "choi",
  companionSpecies: "cu-meo",
  week: [{ date: "2026-12-18", seconds: 300 }],
  progress: { nodes: { "rung-cong-tru.lesson": { completed: true, stars: 0 } }, skills: {}, errorTags: {} },
  assignedRegion: null,
};

describe.skipIf(process.env.QDTT_IT !== "1" || !(url && key && email && password))("online classes (integration)", { timeout: 60_000 }, () => {
  const made: string[] = [];
  let teacher: ClassApi;

  afterAll(async () => {
    for (const id of made) await teacher.deleteClass(id).catch(() => {});
  });

  it("a teacher makes a class; a family without an account joins, reports, gets the assignment; strangers see nothing", async (ctx) => {
    const tClient = createClient(url!, key!, { auth: { persistSession: false } });
    const signIn = await tClient.auth.signInWithPassword({ email: email!, password: password! });
    expect(signIn.error).toBeNull();
    teacher = supabaseClassApi(tClient);

    let cls;
    try {
      cls = await teacher.createClass("Lớp thử tự động");
    } catch (e) {
      if (isClassesNotReady(e)) {
        console.warn("Bỏ qua: máy chủ chưa chạy supabase/migrations/0002_classes.sql (Supabase → SQL Editor).");
        return ctx.skip();
      }
      throw e;
    }
    made.push(cls.id);
    await teacher.setAssignment(cls.id, { regionId: "rung-cong-tru", note: "Thử" });

    const anon = supabaseClassApi(createClient(url!, key!, { auth: { persistSession: false } }));
    const link = newMemberLink();
    expect(await anon.join("ZZZZZZ", link, "Bé thử")).toBeNull();
    await teacher.setSets(cls.id, [{ id: "it-1", prompt: "Một tuần có mấy ngày?", answers: ["7"], kind: "number", setId: "it", setName: "Thử" }]);
    expect(await anon.join(cls.code.toLowerCase(), link, "Bé thử")).toEqual({
      className: "Lớp thử tự động",
      assignment: { regionId: "rung-cong-tru", note: "Thử" },
      sets: [{ id: "it-1", prompt: "Một tuần có mấy ngày?", answers: ["7"], kind: "number", setId: "it", setName: "Thử" }],
      visits: false,
    });
    expect(await anon.report(link, report)).toMatchObject({ className: "Lớp thử tự động" });
    expect(await anon.report({ ...link, secret: "sai".repeat(8) }, report)).toBeNull();
    // Người lạ (chưa đăng nhập) không đọc được lớp hay thành viên.
    expect(await anon.listClasses()).toEqual([]);
    expect(await anon.listMembers(cls.id)).toEqual([]);

    const members = await teacher.listMembers(cls.id);
    expect(members.map((m) => m.name)).toEqual(["Bé thử"]);
    expect(members[0]!.report?.progress.nodes["rung-cong-tru.lesson"]?.completed).toBe(true);

    // Tham quan nhà: bạn thứ hai chia sẻ nhà; khi cô bật, bạn thứ nhất thấy (khóa băm, không lộ mã thành viên).
    const link2 = newMemberLink();
    await anon.join(cls.code, link2, "Bé thử 2");
    const home = { v: 1, nickname: "Cú Mèo Xanh Vui Vẻ", species: "cu-meo", stage: 1, level: 1, vehicle: null, rooms: {} } as const;
    await anon.report(link2, report, home);
    expect(await anon.classHomes(link)).toEqual([]);
    await teacher.setVisits(cls.id, true);
    const homes = await anon.classHomes(link);
    expect(homes.map((h) => h.home)).toEqual([home]);
    expect(homes[0]!.key).not.toContain(link2.memberId);

    await teacher.removeMember(members[0]!.id);
    expect(await anon.report(link, report)).toBeNull();
  });
});
