import { render, screen, waitFor } from "@testing-library/react";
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
