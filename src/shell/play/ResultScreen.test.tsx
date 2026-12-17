import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { MemoryRepo } from "../../platform/storage/memoryRepo";
import { GameProvider } from "../../state/GameProvider";
import { createGameStore } from "../../state/gameStore";
import { ResultScreen } from "./ResultScreen";

async function renderResult(evolved: boolean) {
  const store = createGameStore(new MemoryRepo(), { persistent: true });
  await store.getState().createProfile({ name: "Na", age: 6, species: "cu-meo" });
  render(
    <GameProvider store={store}>
      <ResultScreen title="Hoàn thành!" stars={3} lines={["Cú Mèo đã tiến hóa!"]} evolved={evolved} onContinue={() => {}} />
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
});
