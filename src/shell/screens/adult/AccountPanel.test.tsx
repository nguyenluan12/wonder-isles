import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { SyncService, SyncStatus } from "../../../platform/remote/syncService";
import { MemoryRepo } from "../../../platform/storage/memoryRepo";
import { GameProvider } from "../../../state/GameProvider";
import { createGameStore } from "../../../state/gameStore";
import { AccountPanel } from "./AccountPanel";

function fakeService(initial: Partial<SyncStatus> = {}) {
  let status: SyncStatus = { configured: true, email: null, state: "signed-out", lastSyncAt: null, error: null, pending: 0, ...initial };
  const listeners = new Set<(s: SyncStatus) => void>();
  const set = (patch: Partial<SyncStatus>) => {
    status = { ...status, ...patch };
    listeners.forEach((l) => l(status));
  };
  const service: SyncService = {
    status: () => status,
    subscribe: (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    signIn: vi.fn(async (email: string) => set({ state: "idle", email, lastSyncAt: new Date(2026, 11, 17, 9, 5).getTime() })),
    signUp: vi.fn(async () => "check-email" as const),
    signOut: vi.fn(async () => set({ state: "signed-out", email: null })),
    syncNow: vi.fn(async () => {}),
    resetPassword: vi.fn(async () => {}),
    updatePassword: vi.fn(async () => set({ recovery: false })),
    classes: () => null,
  };
  return service;
}

function renderPanel(service?: SyncService) {
  const store = createGameStore(new MemoryRepo(), { persistent: true });
  if (service) store.getState().attachSync(service);
  render(
    <GameProvider store={store}>
      <AccountPanel />
    </GameProvider>,
  );
}

const type = (label: string | RegExp, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });

describe("AccountPanel", () => {
  it("explains when accounts are not available in this build", () => {
    renderPanel();
    expect(screen.getByText(/chưa bật tài khoản/)).toBeInTheDocument();
  });

  it("explains why an account helps, and that it is optional", () => {
    renderPanel(fakeService());
    expect(screen.getByRole("heading", { name: "Tài khoản để làm gì?" })).toBeInTheDocument();
    expect(screen.getByText(/Không bắt buộc/)).toBeInTheDocument();
  });

  it("creates an account with a repeated password, then walks through the confirmation email", async () => {
    const service = fakeService();
    renderPanel(service);
    fireEvent.click(screen.getByRole("tab", { name: "Tạo tài khoản mới" }));
    type("Email", "me@example.com");
    type("Mật khẩu (ít nhất 6 ký tự)", "secret1");
    type("Nhập lại mật khẩu", "secret2");
    expect(screen.getByText("Hai mật khẩu chưa giống nhau.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Tạo tài khoản" })).toBeDisabled();
    type("Nhập lại mật khẩu", "secret1");
    fireEvent.click(screen.getByRole("checkbox", { name: "Hiện mật khẩu" }));
    expect(screen.getByLabelText("Mật khẩu (ít nhất 6 ký tự)")).toHaveAttribute("type", "text");
    fireEvent.click(screen.getByRole("button", { name: "Tạo tài khoản" }));
    expect(await screen.findByRole("heading", { name: "Gần xong rồi!" })).toBeInTheDocument();
    expect(screen.getByText(/vừa gửi thư tới me@example.com/)).toBeInTheDocument();
    expect(service.signUp).toHaveBeenCalledWith("me@example.com", "secret1");
    fireEvent.click(screen.getByRole("button", { name: "Tôi đã xác nhận — đăng nhập" }));
    expect(screen.getByLabelText("Email")).toHaveValue("me@example.com");
    type("Mật khẩu (ít nhất 6 ký tự)", "secret1");
    fireEvent.click(screen.getByRole("button", { name: "Đăng nhập" }));
    expect(await screen.findByText("Đã đăng nhập: me@example.com")).toBeInTheDocument();
    expect(screen.getByText("Đã đồng bộ lúc 09:05")).toBeInTheDocument();
  });

  it("shows sign-in errors in plain Vietnamese", async () => {
    const service = fakeService();
    service.signIn = vi.fn(async () => {
      throw new Error("Invalid login credentials");
    });
    renderPanel(service);
    fireEvent.click(screen.getByRole("tab", { name: "Tôi đã có tài khoản" }));
    type("Email", "me@example.com");
    type("Mật khẩu (ít nhất 6 ký tự)", "secret1");
    fireEvent.click(screen.getByRole("button", { name: "Đăng nhập" }));
    expect(await screen.findByText("Email hoặc mật khẩu chưa đúng.")).toBeInTheDocument();
  });

  it("sends a reset link, and lets the parent pick a new password after opening it", async () => {
    const service = fakeService();
    renderPanel(service);
    fireEvent.click(screen.getByRole("tab", { name: "Tôi đã có tài khoản" }));
    fireEvent.click(screen.getByRole("button", { name: "Quên mật khẩu?" }));
    type("Email", "me@example.com");
    fireEvent.click(screen.getByRole("button", { name: "Gửi liên kết" }));
    expect(await screen.findByText(/Đã gửi!/)).toBeInTheDocument();
    expect(service.resetPassword).toHaveBeenCalledWith("me@example.com");
  });

  it("asks for a new password when the reset link was opened", async () => {
    const service = fakeService({ state: "idle", email: "me@example.com", recovery: true });
    renderPanel(service);
    expect(screen.getByRole("heading", { name: "Đặt mật khẩu mới" })).toBeInTheDocument();
    type("Mật khẩu mới (ít nhất 6 ký tự)", "newpass1");
    fireEvent.click(screen.getByRole("button", { name: "Lưu mật khẩu mới" }));
    expect(await screen.findByText("Đã đổi mật khẩu!")).toBeInTheDocument();
    expect(service.updatePassword).toHaveBeenCalledWith("newpass1");
    await waitFor(() => expect(screen.queryByRole("heading", { name: "Đặt mật khẩu mới" })).toBeNull());
  });

  it("tells the parent their email is confirmed when they come back from the link on another device", () => {
    renderPanel(fakeService({ notice: "confirmed" }));
    expect(screen.getByText(/Email đã được xác nhận! Hãy đăng nhập/)).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Tôi đã có tài khoản", selected: true })).toBeInTheDocument();
  });

  it("shows pending changes and errors when signed in", () => {
    renderPanel(fakeService({ state: "error", email: "me@example.com", error: "boom", pending: 3 }));
    expect(screen.getByText("Lỗi đồng bộ: boom · 3 thay đổi đang chờ")).toBeInTheDocument();
  });
});
