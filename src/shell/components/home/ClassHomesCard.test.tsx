import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { MemoryClassServer } from "../../../platform/remote/classes";
import { MemoryRepo } from "../../../platform/storage/memoryRepo";
import { GameProvider } from "../../../state/GameProvider";
import { createGameStore } from "../../../state/gameStore";
import { nicknameFor } from "../../../core/snapshot";
import { ClassHomesCard } from "./ClassHomesCard";

async function classmates(visits: boolean) {
  const server = new MemoryClassServer();
  const teacher = server.api("t");
  const cls = await teacher.createClass("Lớp 1A");
  await teacher.setVisits(cls.id, visits);
  const join = async (name: string, species: "cu-meo" | "rong-lua") => {
    const store = createGameStore(new MemoryRepo(), { persistent: true });
    store.getState().attachClasses(server.api(null));
    await store.getState().loadProfiles();
    const p = await store.getState().createProfile({ name, age: 6, species });
    await store.getState().joinClass(p.id, cls.code);
    return { store, p };
  };
  const binh = await join("Bình", "rong-lua");
  // Bình nhận quà chào mừng (đèn lồng) và bày ra vườn.
  await binh.store.getState().finishHomeIntro();
  expect(await binh.store.getState().placeHomeItem("garden", "y1", "den-long")).toBeNull();
  await binh.store.getState().setShareHome(binh.p.id, true);
  const an = await join("An", "cu-meo");
  return { an, binh };
}

describe("ClassHomesCard", () => {
  it("is hidden unless the teacher allows visits", async () => {
    const { an } = await classmates(false);
    const { container } = render(
      <GameProvider store={an.store}>
        <ClassHomesCard />
      </GameProvider>,
    );
    expect(container).toBeEmptyDOMElement();
  });

  it("lists classmates' houses by nickname (never real names) and opens one read-only", async () => {
    const { an, binh } = await classmates(true);
    render(
      <GameProvider store={an.store}>
        <ClassHomesCard />
      </GameProvider>,
    );
    const nickname = nicknameFor(binh.p.id, "rong-lua");
    const card = await screen.findByRole("region", { name: "Nhà các bạn cùng lớp" });
    fireEvent.click(await within(card).findByRole("button", { name: `Ghé thăm nhà ${nickname}` }));
    expect(within(card).queryByText(/Bình/)).not.toBeInTheDocument();
    expect(within(card).getByText(`Nhà của ${nickname}`)).toBeInTheDocument();
    expect(within(card).getByRole("tab", { name: "Vườn", selected: true })).toBeInTheDocument();
    fireEvent.click(within(card).getByRole("button", { name: /Về các nhà/ }));
    expect(within(card).getByRole("button", { name: `Ghé thăm nhà ${nickname}` })).toBeInTheDocument();
  });

  it("offers to try again when the houses cannot be loaded", async () => {
    const { an } = await classmates(true);
    const real = an.store.getState().loadClassHomes;
    let fail = true;
    an.store.setState({ loadClassHomes: async (id: string) => (fail ? null : real(id)) });
    render(
      <GameProvider store={an.store}>
        <ClassHomesCard />
      </GameProvider>,
    );
    expect(await screen.findByText(/Chưa ghé được nhà các bạn/)).toBeInTheDocument();
    fail = false;
    fireEvent.click(screen.getByRole("button", { name: "Thử lại" }));
    expect(await screen.findByRole("button", { name: /Ghé thăm nhà/ })).toBeInTheDocument();
  });
});
