import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { MemoryRepo } from "../../platform/storage/memoryRepo";
import { GameProvider } from "../../state/GameProvider";
import { createGameStore } from "../../state/gameStore";
import { ResultScreen } from "./ResultScreen";

const played = vi.hoisted(() => [] as string[]);
vi.mock("../../platform/sfx", async (orig) => ({
  ...(await orig<typeof import("../../platform/sfx")>()),
  playSfx: (name: string) => played.push(name),
}));

async function renderResult(evolved: boolean, stars: 1 | 2 | 3 = 3, shells = 0, stats: { accuracy?: number; seconds?: number } = {}) {
  const store = createGameStore(new MemoryRepo(), { persistent: true });
  await store.getState().createProfile({ name: "Na", age: 6, species: "cu-meo" });
  store.setState((st) => ({ profile: st.profile && { ...st.profile, shells: 20 } }));
  played.length = 0;
  return render(
    <GameProvider store={store}>
      <ResultScreen title="Hoàn thành!" stars={stars} lines={["Cú Mèo đã tiến hóa!"]} shells={shells} evolved={evolved} {...stats} onContinue={() => {}} />
    </GameProvider>,
  );
}

describe("ResultScreen", () => {
  it("celebrates an evolution", async () => {
    await renderResult(true);
    expect(screen.getByTestId("evolution")).toBeInTheDocument();
    expect(screen.getByText("Cú Mèo đã tiến hóa!")).toBeInTheDocument();
  });

  it("plays an evolution cinematic: silhouettes flash between old and new, then the grown-up companion appears", async () => {
    await renderResult(true);
    const film = screen.getByRole("dialog", { name: "Tiến hóa" });
    expect(film).toHaveAttribute("data-phase", "flash");
    expect(film.querySelectorAll("svg.char").length).toBe(2);
    expect(await screen.findByText("Cú Mèo đã lớn lên!", {}, { timeout: 4000 })).toBeInTheDocument();
    expect(film).toHaveAttribute("data-phase", "reveal");
    expect(played).toContain("hatch");
    fireEvent.click(screen.getByRole("button", { name: "Tuyệt quá!" }));
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Tiến hóa" })).not.toBeInTheDocument());
  });

  it("lights the lighthouse first when a region is conquered for the first time, then the evolution", async () => {
    const store = createGameStore(new MemoryRepo(), { persistent: true });
    await store.getState().createProfile({ name: "Na", age: 6, species: "cu-meo" });
    render(
      <GameProvider store={store}>
        <ResultScreen title="Hoàn thành!" stars={3} lines={[]} evolved lighthouse="rung-cong-tru" onContinue={() => {}} />
      </GameProvider>,
    );
    const film = screen.getByRole("dialog", { name: "Hải đăng sáng" });
    expect(film).toHaveAttribute("data-phase", "dark");
    expect(screen.queryByRole("dialog", { name: "Tiến hóa" })).not.toBeInTheDocument();
    expect(await screen.findByText(/Cảm ơn Na! Từ nay mình là bạn của cậu nhé!/, {}, { timeout: 4000 })).toBeInTheDocument();
    expect(film).toHaveAttribute("data-phase", "friend");
    fireEvent.click(screen.getByRole("button", { name: "Tuyệt quá!" }));
    expect(await screen.findByRole("dialog", { name: "Tiến hóa" })).toBeInTheDocument();
    expect(screen.queryByRole("dialog", { name: "Hải đăng sáng" })).not.toBeInTheDocument();
  });

  it("shows the plain companion otherwise", async () => {
    await renderResult(false);
    expect(screen.queryByTestId("evolution")).not.toBeInTheDocument();
  });

  it("rings a ting for each star, then the fanfare", async () => {
    await renderResult(false, 2);
    await waitFor(() => expect(played).toEqual(["ting", "ting", "star"]), { timeout: 2500 });
  });

  it("flies the earned shells into the shell counter", async () => {
    const { container } = await renderResult(false, 3, 11);
    expect(screen.getByLabelText("Vỏ sò: 20")).toBeInTheDocument();
    expect(container.querySelectorAll("[data-testid='shell-flyer']")).toHaveLength(8);
  });

  it("shows Duolingo-style stat cards for accuracy, time and shells", async () => {
    await renderResult(false, 2, 7, { accuracy: 5 / 6, seconds: 84 });
    expect(screen.getByRole("group", { name: "Chính xác: 83%" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Thời gian: 1:24" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Vỏ sò: +7" })).toBeInTheDocument();
  });
});

describe("ResultScreen home news", () => {
  it("shows how far the savings goal is", async () => {
    const store = createGameStore(new MemoryRepo(), { persistent: true });
    await store.getState().createProfile({ name: "Na", age: 6, species: "cu-meo" });
    await store.getState().setHomeGoal("sofa");
    render(
      <GameProvider store={store}>
        <ResultScreen title="Xong!" stars={2} lines={[]} onContinue={() => {}} />
      </GameProvider>,
    );
    expect(screen.getByText("Còn 45 vỏ nữa là mua được Ghế sofa!")).toBeInTheDocument();
  });
});

describe("ResultScreen fun fact", () => {
  it("lets the companion share a “did you know?” fact about the region", async () => {
    const store = createGameStore(new MemoryRepo(), { persistent: true });
    await store.getState().createProfile({ name: "Na", age: 6, species: "cu-meo" });
    render(
      <GameProvider store={store}>
        <ResultScreen title="Xong!" stars={2} lines={[]} fact="Bạch tuộc có tới 3 quả tim!" onContinue={() => {}} />
      </GameProvider>,
    );
    const card = screen.getByRole("note", { name: "Bạn có biết?" });
    expect(card).toHaveTextContent("Bạch tuộc có tới 3 quả tim!");
  });
});
