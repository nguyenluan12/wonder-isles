import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { MemoryClassServer } from "../../../platform/remote/classes";
import type { SyncStatus } from "../../../platform/remote/syncService";
import { MemoryRepo } from "../../../platform/storage/memoryRepo";
import { GameProvider } from "../../../state/GameProvider";
import { createGameStore } from "../../../state/gameStore";
import { ClassJoinBox } from "./ClassJoinBox";
import { OnlineClasses } from "./OnlineClasses";

const signedIn: SyncStatus = { configured: true, email: "co@truong.vn", state: "idle", lastSyncAt: null, error: null, pending: 0 };

function teacherStore(server: MemoryClassServer, email: string | null = signedIn.email) {
  const store = createGameStore(new MemoryRepo(), { persistent: true });
  store.getState().attachClasses(server.api("teacher"));
  store.setState({ sync: { ...signedIn, email } });
  return store;
}

describe("OnlineClasses (teacher)", () => {
  it("asks the teacher to sign in first", () => {
    render(
      <GameProvider store={teacherStore(new MemoryClassServer(), null)}>
        <OnlineClasses />
      </GameProvider>,
    );
    expect(screen.getByText(/hãy đăng nhập ở mục Tài khoản/)).toBeInTheDocument();
  });

  it("creates a class with a code, shows children who joined from home, and assigns a region to the class", async () => {
    const server = new MemoryClassServer();
    render(
      <GameProvider store={teacherStore(server)}>
        <OnlineClasses />
      </GameProvider>,
    );
    fireEvent.change(await screen.findByLabelText("Tên lớp mới"), { target: { value: "Lớp 1A" } });
    fireEvent.click(screen.getByRole("button", { name: "Tạo lớp" }));
    const code = (await screen.findByText(/Mã lớp: /)).textContent!.replace("Mã lớp: ", "");
    expect(code).toMatch(/^[A-HJ-NP-Z2-9]{6}$/);
    expect(await screen.findByText(/Chưa có bạn nào vào lớp/)).toBeInTheDocument();

    // Một gia đình vào lớp từ máy khác.
    const family = createGameStore(new MemoryRepo(), { persistent: true });
    family.getState().attachClasses(server.api(null));
    await family.getState().loadProfiles();
    const an = await family.getState().createProfile({ name: "An", age: 6, species: "cu-meo" });
    expect(await family.getState().joinClass(an.id, code)).toBe("ok");

    fireEvent.click(screen.getByRole("button", { name: "Tải lại kết quả" }));
    const table = await screen.findByRole("table", { name: "Tổng quan lớp" });
    expect(within(table).getByText("An")).toBeInTheDocument();
    expect(screen.getByText("1 học sinh đã vào lớp")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Giao bài cho cả lớp:"), { target: { value: "rung-cong-tru" } });
    fireEvent.click(screen.getByRole("button", { name: "Giao bài" }));
    expect(await screen.findByText(/Đã giao!/)).toBeInTheDocument();
    await family.getState().reportClass(an.id);
    expect(family.getState().settings.assignedRegion).toBe("rung-cong-tru");

    vi.spyOn(window, "confirm").mockReturnValue(true);
    fireEvent.click(screen.getByRole("button", { name: "Xóa An khỏi lớp" }));
    expect(await screen.findByText(/Chưa có bạn nào vào lớp/)).toBeInTheDocument();
  });
});

describe("ClassJoinBox (family)", () => {
  it("hides when there is no class server", () => {
    const store = createGameStore(new MemoryRepo(), { persistent: true });
    const { container } = render(
      <GameProvider store={store}>
        <ClassJoinBox profileId="x" settings={{ dailyLimitMinutes: 30, assignedRegion: null }} onChange={() => {}} />
      </GameProvider>,
    );
    expect(container).toBeEmptyDOMElement();
  });

  it("joins with a code, explains what the teacher sees, and can leave", async () => {
    const server = new MemoryClassServer();
    const cls = await server.api("t").createClass("Lớp Mầm Chồi");
    const store = createGameStore(new MemoryRepo(), { persistent: true });
    store.getState().attachClasses(server.api(null));
    await store.getState().loadProfiles();
    const an = await store.getState().createProfile({ name: "An", age: 5, species: "cu-meo" });
    const onChange = vi.fn();
    const { rerender } = render(
      <GameProvider store={store}>
        <ClassJoinBox profileId={an.id} settings={store.getState().settings} onChange={onChange} />
      </GameProvider>,
    );
    fireEvent.change(screen.getByLabelText("Mã lớp (6 ký tự)"), { target: { value: "zzzzzz" } });
    fireEvent.click(screen.getByRole("button", { name: "Vào lớp" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Không tìm thấy lớp");

    fireEvent.change(screen.getByLabelText("Mã lớp (6 ký tự)"), { target: { value: cls.code.toLowerCase() } });
    fireEvent.click(screen.getByRole("button", { name: "Vào lớp" }));
    await waitFor(() => expect(onChange).toHaveBeenCalled());
    rerender(
      <GameProvider store={store}>
        <ClassJoinBox profileId={an.id} settings={store.getState().settings} onChange={onChange} />
      </GameProvider>,
    );
    expect(screen.getByText(`Bé đang ở lớp Lớp Mầm Chồi (mã ${cls.code}).`)).toBeInTheDocument();
    expect(screen.getByText(/Không gửi vỏ sò/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Rời lớp" }));
    await waitFor(() => expect(store.getState().settings.classLink).toBeUndefined());
  });
});

describe("OnlineClasses: sharing a question set", () => {
  it("shares a ready set with the class, lists it for assignment, and the child's island gets it", async () => {
    const { SAMPLE_SETS } = await import("../../../content/custom");
    const { getSubjects } = await import("../../../content/registry");
    const server = new MemoryClassServer();
    const store = teacherStore(server);
    const sample = SAMPLE_SETS[0]!;
    await store.getState().saveCustomQuestions(sample.questions);
    const cls = await server.api("teacher").createClass("Lớp 2A");
    render(
      <GameProvider store={store}>
        <OnlineClasses />
      </GameProvider>,
    );
    const box = await screen.findByRole("group", { name: "Bộ đề cho lớp chơi ở nhà" });
    fireEvent.click(within(box).getByRole("checkbox", { name: new RegExp(sample.name) }));
    fireEvent.click(within(box).getByRole("button", { name: "Lưu bộ đề cho lớp" }));
    expect(await within(box).findByRole("status")).toHaveTextContent("Đã lưu!");
    const regionId = `bo-de-${sample.questions[0]!.setId}`;
    expect(within(screen.getByLabelText("Giao bài cho cả lớp:")).getByRole("option", { name: sample.name })).toHaveValue(regionId);

    // Máy của bé (không có bộ đề nào) vào lớp và nhận bộ đề.
    const family = createGameStore(new MemoryRepo(), { persistent: true });
    family.getState().attachClasses(server.api(null));
    await family.getState().loadProfiles();
    const an = await family.getState().createProfile({ name: "An", age: 6, species: "cu-meo" });
    await family.getState().joinClass(an.id, cls.code);
    expect(getSubjects().some((s) => s.regions.some((r) => r.id === regionId && r.name === sample.name))).toBe(true);
  });

  it("points to the studio when the teacher has no ready set yet", async () => {
    const server = new MemoryClassServer();
    await server.api("teacher").createClass("Lớp 2A");
    render(
      <GameProvider store={teacherStore(server)}>
        <OnlineClasses />
      </GameProvider>,
    );
    expect(await screen.findByText(/Soạn một bộ đề \(ít nhất 6 câu\)/)).toBeInTheDocument();
  });
});

describe("OnlineClasses: a child's details", () => {
  it("opens the child's report when the teacher taps a name", async () => {
    const server = new MemoryClassServer();
    const cls = await server.api("teacher").createClass("Lớp 1A");
    const family = createGameStore(new MemoryRepo(), { persistent: true });
    family.getState().attachClasses(server.api(null));
    await family.getState().loadProfiles();
    const an = await family.getState().createProfile({ name: "An", age: 7, species: "cu-meo" });
    await family.getState().joinClass(an.id, cls.code);
    const onOpen = vi.fn();
    render(
      <GameProvider store={teacherStore(server)}>
        <OnlineClasses onOpen={onOpen} />
      </GameProvider>,
    );
    const table = await screen.findByRole("table", { name: "Tổng quan lớp" });
    fireEvent.click(within(table).getByRole("button", { name: "An" }));
    expect(onOpen).toHaveBeenCalledWith(expect.objectContaining({ profile: expect.objectContaining({ name: "An", age: 7 }) }));
  });
});

describe("OnlineClasses: inviting parents", () => {
  it("copies a ready-to-send invitation with the code and steps, or shows it when copying is blocked", async () => {
    const server = new MemoryClassServer();
    const cls = await server.api("teacher").createClass("Lớp 1A");
    const writeText = vi.fn(async () => {});
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    render(
      <GameProvider store={teacherStore(server)}>
        <OnlineClasses />
      </GameProvider>,
    );
    fireEvent.click(await screen.findByRole("button", { name: "Sao chép lời mời gửi phụ huynh" }));
    expect(await screen.findByText(/Đã chép!/)).toBeInTheDocument();
    const sent = (writeText.mock.calls[0] as unknown as [string])[0];
    expect(sent).toContain(`Nhập mã lớp ${cls.code}`);
    expect(sent).toContain("phụ huynh Lớp 1A");
    expect(sent).toContain("Không cần tạo tài khoản");
    expect(sent).toContain(`Mở ${location.origin}${location.pathname} trên máy của bé`);

    writeText.mockRejectedValueOnce(new Error("blocked"));
    fireEvent.click(screen.getByRole("button", { name: "Sao chép lời mời gửi phụ huynh" }));
    expect(await screen.findByLabelText(/Lời mời — chép/)).toHaveValue(sent);
  });
});

describe("class home visits (teacher switch, parent consent)", () => {
  it("the teacher turns visits on; the parent then sees the consent box with the child's nickname", async () => {
    const { nicknameFor } = await import("../../../core/snapshot");
    const server = new MemoryClassServer();
    const cls = await server.api("teacher").createClass("Lớp 1A");
    render(
      <GameProvider store={teacherStore(server)}>
        <OnlineClasses />
      </GameProvider>,
    );
    fireEvent.click(await screen.findByRole("checkbox", { name: /Cho cả lớp tham quan nhà nhau/ }));
    await waitFor(async () => expect((await server.api("teacher").listClasses())[0]!.visits).toBe(true));

    const family = createGameStore(new MemoryRepo(), { persistent: true });
    family.getState().attachClasses(server.api(null));
    await family.getState().loadProfiles();
    const an = await family.getState().createProfile({ name: "An", age: 6, species: "tho-ngoc" });
    await family.getState().joinClass(an.id, cls.code);
    const box = () => (
      <GameProvider store={family}>
        <ClassJoinBox profileId={an.id} settings={family.getState().settings} onChange={() => {}} />
      </GameProvider>
    );
    const { rerender } = render(box());
    const consent = screen.getByRole("checkbox", { name: "Cho bạn cùng lớp tham quan nhà của bé" });
    expect(consent).not.toBeChecked();
    expect(screen.getByText(new RegExp(nicknameFor(an.id, "tho-ngoc")))).toBeInTheDocument();
    fireEvent.click(consent);
    await waitFor(() => expect(family.getState().settings.classLink?.shareHome).toBe(true));
    rerender(box());
    expect(screen.getByRole("checkbox", { name: "Cho bạn cùng lớp tham quan nhà của bé" })).toBeChecked();
  });
});

describe("OnlineClasses: locking a class", () => {
  it("the teacher locks the class so a leaked code lets nobody new in", async () => {
    const server = new MemoryClassServer();
    const cls = await server.api("teacher").createClass("Lớp 1A");
    render(
      <GameProvider store={teacherStore(server)}>
        <OnlineClasses />
      </GameProvider>,
    );
    const open = await screen.findByRole("checkbox", { name: /Lớp đang nhận bạn mới/ });
    expect(open).toBeChecked();
    fireEvent.click(open);
    await waitFor(async () => expect((await server.api("teacher").listClasses())[0]!.open).toBe(false));
    const family = createGameStore(new MemoryRepo(), { persistent: true });
    family.getState().attachClasses(server.api(null));
    await family.getState().loadProfiles();
    const an = await family.getState().createProfile({ name: "An", age: 6, species: "cu-meo" });
    expect(await family.getState().joinClass(an.id, cls.code)).toBe("closed");
  });
});
