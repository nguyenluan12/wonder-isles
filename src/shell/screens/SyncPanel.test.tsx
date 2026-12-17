import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { SyncService, SyncStatus } from "../../platform/remote/syncService";
import { MemoryRepo } from "../../platform/storage/memoryRepo";
import { GameProvider } from "../../state/GameProvider";
import { createGameStore } from "../../state/gameStore";
import { SyncPanel } from "./SyncPanel";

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
  };
  return service;
}

function renderPanel(service?: SyncService) {
  const store = createGameStore(new MemoryRepo(), { persistent: true });
  if (service) store.getState().attachSync(service);
  render(
    <GameProvider store={store}>
      <SyncPanel />
    </GameProvider>,
  );
}

describe("SyncPanel", () => {
  it("explains when sync is not configured", () => {
    renderPanel();
    expect(screen.getByText(/chưa bật đồng bộ/)).toBeInTheDocument();
  });

  it("signs a parent in and shows the sync status", async () => {
    const service = fakeService();
    renderPanel(service);
    fireEvent.change(screen.getByLabelText("Email phụ huynh"), { target: { value: "me@example.com" } });
    fireEvent.change(screen.getByLabelText(/Mật khẩu/), { target: { value: "secret1" } });
    fireEvent.click(screen.getByRole("button", { name: "Đăng nhập" }));
    expect(await screen.findByText("Đã đăng nhập: me@example.com")).toBeInTheDocument();
    expect(screen.getByText("Đã đồng bộ lúc 09:05")).toBeInTheDocument();
    expect(service.signIn).toHaveBeenCalledWith("me@example.com", "secret1");
  });

  it("asks to confirm the email after sign-up", async () => {
    renderPanel(fakeService());
    fireEvent.change(screen.getByLabelText("Email phụ huynh"), { target: { value: "me@example.com" } });
    fireEvent.change(screen.getByLabelText(/Mật khẩu/), { target: { value: "secret1" } });
    fireEvent.click(screen.getByRole("button", { name: "Tạo tài khoản" }));
    expect(await screen.findByText(/mở email để xác nhận/)).toBeInTheDocument();
  });

  it("shows sign-in errors", async () => {
    const service = fakeService();
    service.signIn = vi.fn(async () => {
      throw new Error("Invalid login credentials");
    });
    renderPanel(service);
    fireEvent.change(screen.getByLabelText("Email phụ huynh"), { target: { value: "me@example.com" } });
    fireEvent.change(screen.getByLabelText(/Mật khẩu/), { target: { value: "secret1" } });
    fireEvent.click(screen.getByRole("button", { name: "Đăng nhập" }));
    expect(await screen.findByText("Không thành công: Invalid login credentials")).toBeInTheDocument();
  });

  it("shows pending changes and errors when signed in", () => {
    renderPanel(fakeService({ state: "error", email: "me@example.com", error: "boom", pending: 3 }));
    expect(screen.getByText("Lỗi đồng bộ: boom · 3 thay đổi đang chờ")).toBeInTheDocument();
  });
});
