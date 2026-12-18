import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { SUBJECTS } from "../../../content/registry";
import { CUSTOM_MIN, customSets, playableCount, type CustomQuestion } from "../../../content/custom";
import { isClassesNotReady, type ClassInfo, type ClassMember } from "../../../platform/remote/classes";
import { memberToReport } from "../../../state/classSync";
import type { ProfileReport } from "../../../state/gameStore";
import { useGame } from "../../../state/GameProvider";
import { compareVietnameseNames } from "../../../lib/names";
import { ClassResults } from "../ClassOverview";

/**
 * Phía giáo viên (đã đăng nhập): tạo lớp có mã, xem kết quả các bé chơi ở nhà, giao bài cho cả lớp.
 * Chỉ giao được vùng của các đảo cố định: bộ đề tự soạn chỉ nằm trong tài khoản của thầy cô, máy của bé không có.
 */
export function OnlineClasses({ onOpen }: { onOpen?(report: ProfileReport): void }) {
  const { t } = useTranslation();
  const online = useGame((s) => s.classesOnline);
  const email = useGame((s) => s.sync.email);
  const api = useGame((s) => s.classApi)();
  const [classes, setClasses] = useState<ClassInfo[] | null>(null);
  const [current, setCurrent] = useState<string>("");
  const [members, setMembers] = useState<ClassMember[] | null>(null);
  const [name, setName] = useState("");
  const [problem, setProblem] = useState<string | null>(null);

  const guard = useCallback(
    async <T,>(work: () => Promise<T>): Promise<T | undefined> => {
      setProblem(null);
      try {
        return await work();
      } catch (e) {
        setProblem(t(isClassesNotReady(e) ? "online.notReady" : "online.failed"));
        return undefined;
      }
    },
    [t],
  );

  useEffect(() => {
    if (!api || !email) return;
    void guard(async () => {
      const list = await api.listClasses();
      setClasses(list);
      setCurrent((c) => c || list[list.length - 1]?.id || "");
    });
  }, [api, email, guard]);

  const loadMembers = useCallback(async () => {
    if (!api || !current) return setMembers(null);
    await guard(async () => setMembers(await api.listMembers(current)));
  }, [api, current, guard]);
  useEffect(() => {
    void loadMembers();
  }, [loadMembers]);

  if (!online) return null;
  const cls = classes?.find((c) => c.id === current) ?? null;

  return (
    <section className="report online-classes" aria-label={t("online.title")}>
      <h3>{t("online.title")}</h3>
      <p className="parent-note">{t("online.intro")}</p>
      {!email || !api ? (
        <p className="parent-note">{t("online.needAccount")}</p>
      ) : (
        <>
          <form
            className="class-bulk"
            onSubmit={(e) => {
              e.preventDefault();
              if (!name.trim()) return;
              void guard(async () => {
                const made = await api.createClass(name);
                setClasses((l) => [...(l ?? []), made]);
                setCurrent(made.id);
                setName("");
              });
            }}
          >
            <label className="limit">
              {t("online.className")} <input value={name} maxLength={60} onChange={(e) => setName(e.target.value)} />
            </label>
            <button type="submit" className="btn" disabled={!name.trim()}>
              {t("online.create")}
            </button>
          </form>
          {classes && classes.length > 1 && (
            <label className="limit">
              {t("online.pick")}{" "}
              <select value={current} onChange={(e) => setCurrent(e.target.value)}>
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
          )}
          {cls && (
            <OneClass
              key={cls.id}
              cls={cls}
              members={members}
              onReload={() => void loadMembers()}
              onOpen={onOpen}
              onOpenClass={(open) =>
                void guard(async () => {
                  await api.setOpen(cls.id, open);
                  setClasses((l) => l?.map((c) => (c.id === cls.id ? { ...c, open } : c)) ?? null);
                })
              }
              onVisits={(on) =>
                void guard(async () => {
                  await api.setVisits(cls.id, on);
                  setClasses((l) => l?.map((c) => (c.id === cls.id ? { ...c, visits: on } : c)) ?? null);
                })
              }
              onShare={(sets) =>
                guard(async () => {
                  await api.setSets(cls.id, sets);
                  setClasses((l) => l?.map((c) => (c.id === cls.id ? { ...c, sets } : c)) ?? null);
                  return true;
                })
              }
              onAssign={(assignment) =>
                guard(async () => {
                  await api.setAssignment(cls.id, assignment);
                  setClasses((l) => l?.map((c) => (c.id === cls.id ? { ...c, assignment } : c)) ?? null);
                  return true;
                })
              }
              onRemove={(m) =>
                void guard(async () => {
                  await api.removeMember(m.id);
                  await loadMembers();
                })
              }
              onDelete={() =>
                void guard(async () => {
                  await api.deleteClass(cls.id);
                  const rest = (classes ?? []).filter((c) => c.id !== cls.id);
                  setClasses(rest);
                  setCurrent(rest[rest.length - 1]?.id ?? "");
                })
              }
            />
          )}
        </>
      )}
      {problem && (
        <p className="studio-problem" role="alert">
          {problem}
        </p>
      )}
    </section>
  );
}

function OneClass({
  cls,
  members,
  onReload,
  onOpen,
  onAssign,
  onVisits,
  onOpenClass,
  onShare,
  onRemove,
  onDelete,
}: {
  cls: ClassInfo;
  members: ClassMember[] | null;
  onReload(): void;
  onOpen?(report: ProfileReport): void;
  onAssign(a: { regionId: string | null; note?: string } | null): Promise<boolean | undefined>;
  onShare(sets: CustomQuestion[]): Promise<boolean | undefined>;
  onVisits(on: boolean): void;
  onOpenClass(open: boolean): void;
  onRemove(m: ClassMember): void;
  onDelete(): void;
}) {
  const { t } = useTranslation();
  const [region, setRegion] = useState(cls.assignment?.regionId ?? "");
  const [note, setNote] = useState(cls.assignment?.note ?? "");
  const [saved, setSaved] = useState(false);
  const sorted = [...(members ?? [])].sort((a, b) => compareVietnameseNames(a.name, b.name));
  const shared = customSets(cls.sets).filter((s) => playableCount(s) >= CUSTOM_MIN);
  const reports = sorted.map(memberToReport);

  return (
    <div className="online-class">
      <p className="online-code">
        <strong>{t("online.code", { code: cls.code })}</strong>
      </p>
      <p className="parent-note">{t("online.codeHelp")}</p>
      <InviteText cls={cls} />
      <p>{t("online.members", { count: sorted.length })}</p>
      {members && sorted.length === 0 && <p className="parent-note">{t("online.empty")}</p>}
      {reports.length > 0 && <ClassResults
          reports={reports}
          lastAssigned={cls.assignment?.regionId ?? ""}
          onOpen={onOpen && ((id) => onOpen(reports.find((r) => r.profile.id === id)!))}
        />}
      <ShareSets shared={cls.sets} onShare={onShare} />
      <form
        className="class-bulk"
        onSubmit={async (e) => {
          e.preventDefault();
          setSaved(false);
          const ok = await onAssign(region ? { regionId: region, note: note.trim() || undefined } : null);
          setSaved(!!ok);
        }}
      >
        <label className="limit">
          {t("online.assign")}{" "}
          <select value={region} onChange={(e) => setRegion(e.target.value)}>
            <option value="">{t("assign.none")}</option>
            {shared.length > 0 && (
              <optgroup label={t("online.sharedGroup")}>
                {shared.map((s) => (
                  <option key={s.regionId} value={s.regionId}>
                    {s.name}
                  </option>
                ))}
              </optgroup>
            )}
            {SUBJECTS.map((s) => (
              <optgroup key={s.id} label={s.island.name}>
                {s.regions.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>
        <label className="limit">
          {t("online.assignNote")} <input value={note} maxLength={80} onChange={(e) => setNote(e.target.value)} />
        </label>
        <button type="submit" className="btn">
          {t("online.assignSave")}
        </button>
        {saved && (
          <span className="assign-saved" role="status">
            {t("online.assignSaved")}
          </span>
        )}
      </form>
      <label className="check-row online-visits">
        <input type="checkbox" checked={cls.open} onChange={(e) => onOpenClass(e.target.checked)} /> {t("online.open")}
      </label>
      <label className="check-row online-visits">
        <input type="checkbox" checked={cls.visits} onChange={(e) => onVisits(e.target.checked)} /> {t("online.visits")}
      </label>
      <div className="class-actions">
        <button type="button" className="btn" onClick={onReload}>
          {t("online.refresh")}
        </button>
        {sorted.map((m) => (
          <button
            key={m.id}
            type="button"
            className="btn btn-small"
            onClick={() => window.confirm(t("online.removeConfirm", { name: m.name })) && onRemove(m)}
          >
            {t("online.remove", { name: m.name })}
          </button>
        ))}
        <button type="button" className="btn btn-small" onClick={() => window.confirm(t("online.deleteConfirm", { name: cls.name })) && onDelete()}>
          {t("online.deleteClass")}
        </button>
      </div>
    </div>
  );
}

/**
 * Chọn bộ đề tự soạn để lớp chơi ở nhà. Lớp giữ một bản chụp: sửa bộ đề xong cần lưu lại (có nhắc khi bản lớp đã cũ).
 */
function ShareSets({ shared, onShare }: { shared: CustomQuestion[]; onShare(sets: CustomQuestion[]): Promise<boolean | undefined> }) {
  const { t } = useTranslation();
  const mine = customSets(useGame((s) => s.customQuestions)).filter((s) => playableCount(s) >= CUSTOM_MIN);
  const sharedSets = customSets(shared);
  const [picked, setPicked] = useState(() => new Set(sharedSets.map((s) => s.id)));
  const [saved, setSaved] = useState(false);
  if (mine.length === 0 && sharedSets.length === 0) return <p className="parent-note">{t("online.noSets")}</p>;
  const stale = (id: string) => {
    const a = sharedSets.find((s) => s.id === id);
    const b = mine.find((s) => s.id === id);
    return !!a && !!b && JSON.stringify(a.questions) !== JSON.stringify(b.questions);
  };
  // Bộ đã chia sẻ nhưng không còn trên máy này (soạn ở máy khác): giữ nguyên bản của lớp.
  const elsewhere = sharedSets.filter((s) => !mine.some((m) => m.id === s.id));
  return (
    <fieldset className="online-sets">
      <legend>{t("online.setsTitle")}</legend>
      {[...mine, ...elsewhere].map((s) => (
        <label key={s.id} className="check-row">
          <input
            type="checkbox"
            checked={picked.has(s.id)}
            onChange={(e) => {
              const next = new Set(picked);
              if (e.target.checked) next.add(s.id);
              else next.delete(s.id);
              setPicked(next);
              setSaved(false);
            }}
          />{" "}
          {t("online.setItem", { name: s.name, count: s.questions.length })}
          {stale(s.id) && <span className="class-mid"> {t("online.setStale")}</span>}
        </label>
      ))}
      <button
        type="button"
        className="btn"
        onClick={async () => {
          const fromMine = mine.filter((s) => picked.has(s.id)).flatMap((s) => s.questions);
          const kept = elsewhere.filter((s) => picked.has(s.id)).flatMap((s) => s.questions);
          setSaved(!!(await onShare([...fromMine, ...kept])));
        }}
      >
        {t("online.setsSave")}
      </button>
      {saved && (
        <span className="assign-saved" role="status">
          {t("online.setsSaved")}
        </span>
      )}
    </fieldset>
  );
}

/** Lời mời gửi phụ huynh (Zalo, tin nhắn): chép một chạm; trình duyệt không cho chép thì hiện chữ để tự chép. */
function InviteText({ cls }: { cls: ClassInfo }) {
  const { t } = useTranslation();
  const [state, setState] = useState<"idle" | "copied" | "manual">("idle");
  const text = t("online.invite", { name: cls.name, code: cls.code, url: `${location.origin}${location.pathname}` });
  return (
    <div className="online-invite">
      <button
        type="button"
        className="btn btn-small"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(text);
            setState("copied");
          } catch {
            setState("manual");
          }
        }}
      >
        {t("online.inviteCopy")}
      </button>
      {state === "copied" && (
        <span className="assign-saved" role="status">
          {t("online.inviteCopied")}
        </span>
      )}
      {state === "manual" && <textarea readOnly rows={5} value={text} aria-label={t("online.inviteManual")} onFocus={(e) => e.target.select()} />}
    </div>
  );
}
