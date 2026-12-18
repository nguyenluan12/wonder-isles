import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { SUBJECTS } from "../../../content/registry";
import { isClassesNotReady, type ClassInfo, type ClassMember } from "../../../platform/remote/classes";
import { memberToReport } from "../../../state/classSync";
import { useGame } from "../../../state/GameProvider";
import { compareVietnameseNames } from "../../../lib/names";
import { ClassResults } from "../ClassOverview";

/**
 * Phía giáo viên (đã đăng nhập): tạo lớp có mã, xem kết quả các bé chơi ở nhà, giao bài cho cả lớp.
 * Chỉ giao được vùng của các đảo cố định: bộ đề tự soạn chỉ nằm trong tài khoản của thầy cô, máy của bé không có.
 */
export function OnlineClasses() {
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
  onAssign,
  onRemove,
  onDelete,
}: {
  cls: ClassInfo;
  members: ClassMember[] | null;
  onReload(): void;
  onAssign(a: { regionId: string | null; note?: string } | null): Promise<boolean | undefined>;
  onRemove(m: ClassMember): void;
  onDelete(): void;
}) {
  const { t } = useTranslation();
  const [region, setRegion] = useState(cls.assignment?.regionId ?? "");
  const [note, setNote] = useState(cls.assignment?.note ?? "");
  const [saved, setSaved] = useState(false);
  const sorted = [...(members ?? [])].sort((a, b) => compareVietnameseNames(a.name, b.name));
  const reports = sorted.map(memberToReport);

  return (
    <div className="online-class">
      <p className="online-code">
        <strong>{t("online.code", { code: cls.code })}</strong>
      </p>
      <p className="parent-note">{t("online.codeHelp")}</p>
      <p>{t("online.members", { count: sorted.length })}</p>
      {members && sorted.length === 0 && <p className="parent-note">{t("online.empty")}</p>}
      {reports.length > 0 && <ClassResults reports={reports} lastAssigned={cls.assignment?.regionId ?? ""} />}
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
