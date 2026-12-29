import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../../App";
import { MemoryRepo } from "../../platform/storage/memoryRepo";
import { GameProvider } from "../../state/GameProvider";
import { exportQuestions } from "../../content/custom";
import { setCustomSubject } from "../../content/registry";
import { createGameStore } from "../../state/gameStore";
import { isMusicOn } from "../../platform/music";
import { withLedger } from "../../platform/storage/model";

const resetCustomIsland = async () => setCustomSubject(null);

beforeEach(() => localStorage.removeItem("qdtt-adult-role"));
afterEach(() => setCustomSubject(null));

/** Qua cổng phép nhân rồi chọn vai trò. */
async function enterAdult(role: "parent" | "teacher" = "parent") {
  await screen.findByText(/Để vào, hãy tính/);
  const label = screen.getByText(/Để vào, hãy tính/).textContent!.match(/(\d+) × (\d+)/)!;
  fireEvent.change(screen.getByLabelText(/Để vào, hãy tính/), { target: { value: String(Number(label[1]) * Number(label[2])) } });
  fireEvent.click(screen.getByRole("button", { name: "Vào" }));
  fireEvent.click(await screen.findByRole("button", { name: role === "parent" ? /Tôi là phụ huynh/ : /Tôi là giáo viên/ }));
}

async function renderApp(hash: string, setup?: (store: ReturnType<typeof createGameStore>) => Promise<void>, persistent = true) {
  const store = createGameStore(new MemoryRepo(), { persistent });
  await store.getState().loadProfiles();
  if (setup) await setup(store);
  window.location.hash = hash;
  render(
    <GameProvider store={store}>
      <App />
    </GameProvider>,
  );
  return store;
}

async function renderAppWithContainer(hash: string, setup?: (store: ReturnType<typeof createGameStore>) => Promise<void>) {
  const store = createGameStore(new MemoryRepo(), { persistent: true });
  await store.getState().loadProfiles();
  if (setup) await setup(store);
  window.location.hash = hash;
  const { container } = render(
    <GameProvider store={store}>
      <App />
    </GameProvider>,
  );
  return { store, container };
}

const withChild = (age = 5) => async (store: ReturnType<typeof createGameStore>) => {
  await store.getState().createProfile({ name: "Na", age, species: "rong-lua" });
};

describe("create profile flow", () => {
  it("goes from name to age to egg to hatching, then lands on the map", async () => {
    const store = await renderApp("#/");
    fireEvent.click(screen.getByRole("button", { name: /Thêm nhà thám hiểm/ }));
    fireEvent.change(await screen.findByRole("textbox", { name: "Nhập tên" }), { target: { value: "Bin" } });
    fireEvent.click(screen.getByRole("button", { name: /Tiếp/ }));
    fireEvent.click(screen.getByRole("button", { name: "7 tuổi" }));
    fireEvent.click(screen.getByRole("button", { name: "Cú Mèo" }));
    fireEvent.click(await screen.findByRole("button", { name: /Bắt đầu phiêu lưu/ }, { timeout: 3000 }));
    expect(screen.getByText("Kiểm tra hành trang!")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Bỏ qua/ }));
    expect(await screen.findByText("Đảo Số Học")).toBeInTheDocument();
    expect(screen.getByText("Đảo Ngôn Từ")).toBeInTheDocument();
    expect(screen.getByText("Đảo Năng Lượng")).toBeInTheDocument();
    expect(store.getState().profile).toMatchObject({ name: "Bin", tier: "choi", companionSpecies: "cu-meo" });
  });

  it("redirects to the profile list when no child is selected", async () => {
    await renderApp("#/map");
    expect(await screen.findByRole("button", { name: /Thêm nhà thám hiểm/ })).toBeInTheDocument();
  });
});

describe("map sound buttons", () => {
  it("switches the generated background music on and off", async () => {
    await renderApp("#/map", withChild());
    fireEvent.click(await screen.findByRole("button", { name: "Bật nhạc nền" }));
    expect(isMusicOn()).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: "Tắt nhạc nền" }));
    expect(isMusicOn()).toBe(false);
  });
});

describe("shop", () => {
  it("tries an accessory on the companion before buying", async () => {
    const { container } = await renderAppWithContainer("#/shop", withChild());
    const pedestal = await screen.findByRole("button", { name: "Thử Vương miện" });
    expect(pedestal).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(pedestal);
    expect(pedestal).toHaveAttribute("aria-pressed", "true");
    expect(container.querySelector(".shop-stage [data-accessory='acc-crown']")).not.toBeNull();
    expect(screen.getByText("Vương miện trông thế nào nhỉ?")).toBeInTheDocument();
    fireEvent.click(pedestal);
    expect(container.querySelector(".shop-stage [data-accessory]")).toBeNull();
  });
});

describe("map suggestion", () => {
  it("suggests the first lesson and goes there", async () => {
    await renderApp("#/map", withChild(4));
    expect(await screen.findByText(/Mình đi Khám phá ở Rừng Cộng Trừ nhé\?/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Đi thôi/ }));
    expect(await screen.findByRole("button", { name: /^Tiếp/ })).toBeInTheDocument();
  });
});

describe("region screen", () => {
  it("unlocks only the Khám phá node at first", async () => {
    await renderApp("#/region/rung-cong-tru", withChild());
    expect(await screen.findByRole("button", { name: "Khám phá" })).toBeEnabled();
    expect(screen.getByRole("button", { name: /Luyện tập 1 — Chưa mở/ })).toBeDisabled();
    expect(screen.getByRole("button", { name: /Hộ Vệ Rừng — Chưa mở/ })).toBeDisabled();
  });

  it("tells a short story the first time, with the region's guardian, then never again", async () => {
    const store = await renderApp("#/region/rung-cong-tru", withChild());
    const story = await screen.findByRole("dialog", { name: "Chuyện ở Rừng Cộng Trừ" });
    expect(story).toHaveTextContent("Tới Rừng Cộng Trừ rồi!");
    fireEvent.click(within(story).getByRole("button", { name: "Nghe tiếp" }));
    expect(await within(story).findByText(/Ta là Gấu Hộ Vệ, người gác Rừng Cộng Trừ\. Trong rừng của ta.*Học thật giỏi/)).toBeInTheDocument();
    fireEvent.click(within(story).getByRole("button", { name: "Nghe tiếp" }));
    fireEvent.click(await within(story).findByRole("button", { name: "Lên đường!" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(localStorage.getItem(`qdtt-story-${store.getState().profile!.id}-rung-cong-tru`)).toBe("1");
  });

  it("has a chest halfway along the path: locked, then opened once for a fixed number of shells", async () => {
    const played = { kind: "practice" as const, firstTryCorrect: 6, firstTryTotal: 6, ratio: 1, itemsUsed: 6, stars: 3 as const, shells: 11, errorTags: [], skills: {} };
    const store = await renderApp("#/region/rung-cong-tru", async (s) => {
      await withChild()(s);
      await s.getState().completeLesson("rung-cong-tru.lesson");
      await s.getState().finishSession("rung-cong-tru", "rung-cong-tru.practice-1", played);
    });
    expect(await screen.findByRole("button", { name: /Rương quà — còn khóa/ })).toBeDisabled();
    await store.getState().finishSession("rung-cong-tru", "rung-cong-tru.practice-2", played);
    const before = store.getState().profile!.shells;
    fireEvent.click(await screen.findByRole("button", { name: "Mở rương quà" }));
    expect(await screen.findByText("+5")).toBeInTheDocument();
    await waitFor(() => expect(store.getState().profile!.shells).toBe(before + 5));
    expect(await screen.findByRole("button", { name: "Rương đã mở" })).toBeDisabled();
  });

  it("offers a calm breathing break with the companion in Nhà Cây Bạn Bè only", async () => {
    const won = { kind: "challenge" as const, firstTryCorrect: 7, firstTryTotal: 7, ratio: 1, itemsUsed: 7, stars: 3 as const, shells: 12, errorTags: [], skills: {} };
    await renderApp("#/region/nha-cay-ban-be", async (s) => {
      await withChild(7)(s);
      await s.getState().finishSession("lang-cua-em", "lang-cua-em.challenge", won);
    });
    const story = await screen.findByRole("dialog", { name: /Chuyện ở Nhà Cây Bạn Bè/ });
    fireEvent.click(within(story).getByRole("button", { name: "Nghe tiếp" }));
    fireEvent.click(within(story).getByRole("button", { name: "Nghe tiếp" }));
    fireEvent.click(within(story).getByRole("button", { name: "Lên đường!" }));
    fireEvent.click(await screen.findByRole("button", { name: "Thở cùng Rồng Lửa" }));
    const dialog = await screen.findByRole("dialog", { name: "Thở cùng Rồng Lửa" });
    expect(dialog).toHaveTextContent("Hít vào");
    fireEvent.click(within(dialog).getByRole("button", { name: "Dừng" }));
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Thở cùng Rồng Lửa" })).toBeNull());
  });

  it("shows a unit banner with progress and a Bắt đầu tag over the current stop", async () => {
    await renderApp("#/region/rung-cong-tru", async (store) => {
      await withChild()(store);
      await store.getState().completeLesson("rung-cong-tru.lesson");
    });
    const banner = await screen.findByRole("region", { name: "Rừng Cộng Trừ" });
    expect(banner).toHaveTextContent("Đảo Số Học");
    expect(banner).toHaveTextContent("1/5 chặng");
    expect(screen.getByText("Bắt đầu")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Luyện tập 1" })).toHaveClass("node-current");
  });
});

describe("islands with several regions", () => {
  it("lists the regions and locks the next one until the guardian falls", async () => {
    await renderApp("#/island/so-hoc", withChild(7));
    expect(await screen.findByRole("button", { name: "Rừng Cộng Trừ" })).toBeEnabled();
    expect(screen.getByRole("button", { name: /Núi Nhân Chia — Chưa mở/ })).toBeDisabled();
    expect(screen.getByText("Mình cùng khám phá Rừng Cộng Trừ nhé!")).toBeInTheDocument();
  });

  it("opens the next region once the first is conquered", async () => {
    await renderApp("#/island/so-hoc", async (store) => {
      await withChild(7)(store);
      await store.getState().finishSession("rung-cong-tru", "rung-cong-tru.challenge", {
        kind: "challenge", firstTryCorrect: 6, firstTryTotal: 6, ratio: 1, itemsUsed: 6, stars: 3, shells: 11, errorTags: [], skills: {},
      });
    });
    expect(await screen.findByRole("button", { name: "Bãi Hình Khối" })).toBeEnabled();
    expect(screen.getByRole("button", { name: /Núi Nhân Chia — Chưa mở/ })).toBeDisabled();
  });

  it("hides regions a Mầm child cannot do and blocks direct links to them", async () => {
    await renderApp("#/region/nui-nhan-chia", withChild(4));
    expect(await screen.findByText("Đảo Số Học")).toBeInTheDocument();
  });
});

describe("lesson", () => {
  it("plays the Mầm math lesson to the end and unlocks practice", async () => {
    const store = await renderApp("#/play/rung-cong-tru/rung-cong-tru.lesson", withChild(4));
    // Bước kể chuyện/trình diễn → bấm Tiếp đến khi gặp câu thử.
    await screen.findByRole("button", { name: /^Tiếp/ });
    while (screen.queryByRole("button", { name: /^Tiếp/ })) {
      fireEvent.click(screen.getByRole("button", { name: /^Tiếp/ }));
    }
    fireEvent.click(screen.getByRole("button", { name: /2$/ }));
    expect(await screen.findByText("Đếm tất cả các quả táo nhé!")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /3$/ }));
    // Chạm từng con vịt để đếm, rồi chọn số.
    const ducks = await screen.findByRole("group", { name: "Chạm để đếm" }, { timeout: 3000 });
    for (const duck of within(ducks).getAllByRole("button")) fireEvent.click(duck);
    expect(within(ducks).getByRole("button", { name: "Đã đếm 5" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "5" }));
    expect(await screen.findByText("Khám phá xong!", {}, { timeout: 3000 })).toBeInTheDocument();
    expect(store.getState().profile?.shells).toBe(5);
    expect(store.getState().progress?.errorTags).toEqual({});
    expect(screen.getByText("🏅 Huy hiệu mới: Nhà Thám Hiểm!")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Tiếp tục/ }));
    expect(await screen.findByRole("button", { name: "Luyện tập 1" })).toBeEnabled();
  });
});

describe("practice session", () => {
  it("shows the first question and a progress bar of 6", async () => {
    await renderApp("#/play/ho-chim-noi/ho-chim-noi.practice-1", async (store) => {
      await withChild(4)(store);
      await store.getState().completeLesson("ho-chim-noi.lesson");
    });
    expect(await screen.findByText(/sẽ nổi hay chìm\?/)).toBeInTheDocument();
    expect(screen.getByLabelText("Câu 1/6")).toBeInTheDocument();
  });

  it("after three questions in a row missed first time, the companion kindly offers a breathing break, once", async () => {
    const questions = Array.from({ length: 8 }, (_, i) => ({ id: `q${i}`, kind: "choice" as const, prompt: `Câu số ${i}?`, answers: [`đúng${i}`, `sai${i}`] }));
    await renderApp("#/play/bo-cau-hoi/bo-cau-hoi.practice-1", async (s) => {
      await withChild(7)(s);
      await s.getState().saveCustomQuestions(questions);
    });
    const missThenFix = async () => {
      const prompt = await screen.findByText(/^Câu số \d\?$/);
      const n = prompt.textContent!.match(/\d/)![0];
      fireEvent.click(screen.getByRole("button", { name: `sai${n}` }));
      fireEvent.click(await screen.findByRole("button", { name: `đúng${n}` }));
      await waitFor(() => expect(screen.queryByText(`Câu số ${n}?`)).toBeNull(), { timeout: 3000 });
    };
    await missThenFix();
    await missThenFix();
    expect(screen.queryByRole("dialog", { name: /hơi khó/ })).toBeNull();
    const prompt = await screen.findByText(/^Câu số \d\?$/);
    fireEvent.click(screen.getByRole("button", { name: `sai${prompt.textContent!.match(/\d/)![0]}` }));
    const offer = await screen.findByRole("dialog", { name: /hơi khó/ });
    fireEvent.click(within(offer).getByRole("button", { name: "Thở cùng Rồng Lửa" }));
    fireEvent.click(await screen.findByRole("button", { name: "Dừng" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(screen.getByText(prompt.textContent!)).toBeInTheDocument();
  });

  it("sends a child who is over the daily limit to sleep", async () => {
    await renderApp("#/play/rung-cong-tru/rung-cong-tru.lesson", async (store) => {
      await withChild()(store);
      await store.getState().saveSettings(store.getState().profile!.id, { dailyLimitMinutes: 15 });
      await store.getState().addPlaytime(15 * 60);
    });
    expect(await screen.findByText(/Hôm nay chơi đủ rồi!/)).toBeInTheDocument();
    // Trước khi ngủ, bé có thể thở chậm cùng thú.
    fireEvent.click(screen.getByRole("button", { name: "Thở cùng Rồng Lửa" }));
    expect(await screen.findByRole("dialog", { name: "Thở cùng Rồng Lửa" })).toHaveTextContent("Hít vào");
  });
});

describe("badges", () => {
  it("shows earned and locked badges", async () => {
    await renderApp("#/badges", async (store) => {
      await withChild()(store);
      await store.getState().completeLesson("rung-cong-tru.lesson");
    });
    expect(await screen.findByText("Đã có 1/13 huy hiệu")).toBeInTheDocument();
    expect(screen.getByLabelText("Nhà Thám Hiểm")).toBeInTheDocument();
    expect(screen.getByLabelText("Siêu Sao — Chưa có")).toBeInTheDocument();
  });

  it("writes earned badges down and keeps showing them, even if they could no longer be earned today", async () => {
    const store = await renderApp("#/badges", async (s) => {
      await withChild()(s);
      await s.getState().completeLesson("rung-cong-tru.lesson");
    });
    await waitFor(() => expect(store.getState().progress!.badges).toEqual(["nha-tham-hiem"]));
    // Huy hiệu đã ghi (vd. "Bậc Thầy" trước khi đảo có thêm vùng) vẫn hiện là đã có.
    await act(() => store.getState().keepBadges(["bac-thay-so-hoc"]));
    expect(await screen.findByText("Đã có 2/13 huy hiệu")).toBeInTheDocument();
    expect(screen.getByLabelText("Bậc Thầy Số Học")).toBeInTheDocument();
    expect(store.getState().progress!.badges).toEqual(["bac-thay-so-hoc", "nha-tham-hiem"]);
  });
});

describe("home", () => {
  it("welcomes with a gift that can be placed in the garden", async () => {
    const store = await renderApp("#/home", withChild());
    const dialog = await screen.findByRole("dialog", { name: "Đảo Nhà Của Em" });
    expect(dialog).toHaveTextContent("Mới có một cái lều nhỏ");
    fireEvent.click(screen.getByRole("button", { name: "Tiếp" }));
    fireEvent.click(screen.getByRole("button", { name: "Tiếp" }));
    fireEvent.click(screen.getByRole("button", { name: "Nhận quà" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(screen.getByLabelText(/Phòng ngủ · Mở khi có Nhà gỗ/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Vào Vườn/ }));
    fireEvent.click(await screen.findByRole("button", { name: /Trang trí/ }));
    fireEvent.click(screen.getByRole("button", { name: "Đèn lồng, Có 1 trong kho" }));
    expect(screen.getByRole("status")).toHaveTextContent("Chạm vào chỗ sáng để đặt Đèn lồng");
    fireEvent.click(screen.getByRole("button", { name: "Chỗ đặt 3" }));
    expect(await screen.findByRole("button", { name: "Đèn lồng (chỗ 3)" })).toBeInTheDocument();
    expect(store.getState().profile?.home.rooms.garden?.placed).toEqual({ y3: "den-long" });
    expect(screen.getByText("Kho trống. Mua đồ ở Cửa hàng nhé!")).toBeInTheDocument();
  });

  it("lets the child take a breathing break with the companion at home, but not while decorating", async () => {
    await renderApp("#/home/living", async (s) => {
      await withChild()(s);
      await s.getState().finishHomeIntro();
    });
    fireEvent.click(await screen.findByRole("button", { name: "Thở cùng Rồng Lửa" }));
    expect(await screen.findByRole("dialog", { name: "Thở cùng Rồng Lửa" })).toHaveTextContent("Hít vào");
    fireEvent.click(screen.getByRole("button", { name: "Dừng" }));
    fireEvent.click(screen.getByRole("button", { name: /Trang trí/ }));
    expect(screen.queryByRole("button", { name: "Thở cùng Rồng Lửa" })).toBeNull();
  });

  it("tries a shop item on a spot, then buys it or saves up for it", async () => {
    const store = await renderApp("#/home/living", async (s) => {
      await withChild()(s);
      await s.getState().finishHomeIntro();
      await s.getState().completeLesson("rung-cong-tru.lesson");
      await s.getState().completeLesson("cho-cang.lesson");
    });
    fireEvent.click(await screen.findByRole("button", { name: /Trang trí/ }));
    fireEvent.click(screen.getByRole("tab", { name: /Cửa hàng/ }));
    fireEvent.click(screen.getByRole("button", { name: "Ghế sofa, 45 vỏ sò" }));
    fireEvent.click(screen.getByRole("button", { name: "Chỗ đặt 4" }));
    expect(screen.getByRole("button", { name: /Mua Ghế sofa/ })).toBeDisabled();
    expect(screen.getByText("Còn thiếu 35 vỏ")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Để dành món này/ }));
    await waitFor(() => expect(store.getState().profile?.home.goal).toBe("sofa"));

    fireEvent.click(screen.getByRole("button", { name: "Bình hoa, 10 vỏ sò" }));
    fireEvent.click(screen.getByRole("button", { name: "Chỗ đặt 5" }));
    fireEvent.click(screen.getByRole("button", { name: "Mua Bình hoa · 🐚 10" }));
    expect(await screen.findByRole("button", { name: "Bình hoa (chỗ 5)" })).toBeInTheDocument();
    expect(screen.getByLabelText("Vỏ sò: 0")).toBeInTheDocument();
  });

  it("delivers achievement items for earned badges when visiting home", async () => {
    const store = await renderApp("#/home", async (s) => {
      await withChild()(s);
      await s.getState().finishHomeIntro();
      await s.getState().completeLesson("rung-cong-tru.lesson");
    });
    expect(await screen.findByRole("dialog", { name: "Quà thành tích đến nhà!" })).toHaveTextContent("Nhà Thám Hiểm");
    fireEvent.click(screen.getByRole("button", { name: "Tuyệt quá!" }));
    expect(store.getState().profile?.ledger.spent["award:nha-tham-hiem"]).toBeDefined();
  });

  it("has a conquered guardian visit with a review question", async () => {
    await renderApp("#/home", async (s) => {
      await withChild(7)(s);
      await s.getState().finishHomeIntro();
      await s.getState().finishSession("rung-cong-tru", "rung-cong-tru.challenge", {
        kind: "challenge", firstTryCorrect: 6, firstTryTotal: 6, ratio: 1, itemsUsed: 6, stars: 3, shells: 11, errorTags: [], skills: {},
      });
    });
    const award = await screen.findByRole("dialog", { name: "Quà thành tích đến nhà!" });
    fireEvent.click(within(award).getByRole("button", { name: "Tuyệt quá!" }));
    fireEvent.click(await screen.findByRole("button", { name: "Gấu Hộ Vệ ghé chơi! Chạm để nghe câu đố" }));
    const dialog = await screen.findByRole("dialog", { name: "Gấu Hộ Vệ" });
    expect(within(dialog).getAllByRole("button").length).toBeGreaterThan(1);
    fireEvent.click(within(dialog).getByRole("button", { name: "Tạm biệt" }));
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Gấu Hộ Vệ" })).not.toBeInTheDocument());
  });

  it("grows the knowledge tree with learning and lets the child pick its fruit", async () => {
    const store = await renderApp("#/home", async (s) => {
      await withChild(7)(s);
      await s.getState().finishHomeIntro();
      await s.getState().finishSession("rung-cong-tru", "rung-cong-tru.practice-1", {
        kind: "practice", firstTryCorrect: 6, firstTryTotal: 6, ratio: 1, itemsUsed: 6, stars: 3, shells: 11, errorTags: [], skills: {},
      });
    });
    expect(await screen.findByText("Có 1 quả chín! Chạm để hái nhé.")).toBeInTheDocument();
    const before = store.getState().profile!.shells;
    fireEvent.click(screen.getByRole("button", { name: "Hái quả (+2 vỏ sò)" }));
    await waitFor(() => expect(store.getState().profile!.shells).toBe(before + 2));
  });

  it("asks an older child to work out the change before buying", async () => {
    const store = await renderApp("#/home/living", async (s) => {
      await withChild(7)(s);
      await s.getState().finishHomeIntro();
      await s.getState().completeLesson("rung-cong-tru.lesson");
      await s.getState().completeLesson("cho-cang.lesson");
    });
    fireEvent.click(await screen.findByRole("button", { name: /Trang trí/ }));
    fireEvent.click(screen.getByRole("tab", { name: /Cửa hàng/ }));
    fireEvent.click(screen.getByRole("button", { name: "Bình hoa, 10 vỏ sò" }));
    fireEvent.click(screen.getByRole("button", { name: "Chỗ đặt 5" }));
    fireEvent.click(screen.getByRole("button", { name: /Mua Bình hoa/ }));
    const quiz = screen.getByRole("group", { name: "Tính giúp thú" });
    expect(quiz).toHaveTextContent("Mình có 10 vỏ, Bình hoa giá 10 vỏ");
    fireEvent.click(within(quiz).getByRole("button", { name: "0" }));
    expect(await screen.findByRole("button", { name: "Bình hoa (chỗ 5)" })).toBeInTheDocument();
    await waitFor(() => expect(store.getState().profile?.shells).toBe(1));
    expect(screen.getByRole("status")).toHaveTextContent("Thưởng bạn 1 vỏ sò");
  });

  it("previews and buys a wall colour, then reuses it for free", async () => {
    const store = await renderApp("#/home/living", async (s) => {
      await withChild()(s);
      await s.getState().finishHomeIntro();
      await s.getState().completeLesson("rung-cong-tru.lesson");
      await s.getState().completeLesson("cho-cang.lesson");
    });
    fireEvent.click(await screen.findByRole("button", { name: /Trang trí/ }));
    fireEvent.click(screen.getByRole("tab", { name: /Sơn/ }));
    fireEvent.click(screen.getByRole("button", { name: "Tường hồng, 6 vỏ sò" }));
    fireEvent.click(screen.getByRole("button", { name: "Mua Tường hồng · 🐚 6" }));
    await waitFor(() => expect(store.getState().profile?.home.rooms.living?.wall).toBe("tuong-hong"));
    expect(store.getState().profile?.shells).toBe(4);
    fireEvent.click(screen.getByRole("button", { name: "Tường kem (đã có)" }));
    await waitFor(() => expect(store.getState().profile?.home.rooms.living?.wall).toBe("tuong-kem"));
    expect(screen.getByRole("button", { name: "Tường hồng (đã có)" })).toBeInTheDocument();
  });

  it("buys a bicycle in the garage and rides it to an island on the map", async () => {
    const store = await renderApp("#/home", async (s) => {
      await withChild()(s);
      await s.getState().finishHomeIntro();
      const p = s.getState().profile!;
      s.setState({ profile: withLedger(p, { ...p.ledger, earned: { ...p.ledger.earned, gift: { amount: 70, reason: "test", at: 1 } } }) });
    });
    expect(within(await screen.findByRole("region", { name: "Ga-ra" })).getByText("Cần Nhà gỗ")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Mua · 🐚 60 Xe đạp" }));
    await waitFor(() => expect(store.getState().profile?.home.vehicle).toBe("xe-dap"));
    expect(screen.getByRole("button", { name: "Đang lái: Xe đạp" })).toHaveAttribute("aria-pressed", "true");

    fireEvent.click(screen.getByRole("button", { name: "Quay lại" }));
    fireEvent.click(await screen.findByRole("button", { name: /Đảo Số Học/ }));
    await waitFor(() => expect(window.location.hash).toMatch(/#\/(island|region)\//), { timeout: 3000 });
  });

  it("lights up a room when a themed collection is complete", async () => {
    await renderApp("#/home/living", async (s) => {
      await withChild()(s);
      await s.getState().finishHomeIntro();
      const p = s.getState().profile!;
      const spent = Object.fromEntries(["dan-piano", "dan-guitar", "tivi"].map((id) => [`t:${id}`, { item: `home:${id}`, price: 0, at: 1 }]));
      s.setState({
        profile: withLedger({ ...p, home: { ...p.home, rooms: { living: { placed: { f1: "dan-piano", f2: "dan-guitar", f3: "tivi" }, at: 1 } } } }, { ...p.ledger, spent: { ...p.ledger.spent, ...spent } }),
      });
    });
    expect(await screen.findByText("✨ Phòng Âm Nhạc ✨")).toBeInTheDocument();
  });

  it("walks the companion where the child taps the floor, and plays when the companion is tapped", async () => {
    await renderApp("#/home/living", async (s) => {
      await withChild()(s);
      await s.getState().finishHomeIntro();
    });
    const walk = await waitFor(() => {
      const el = document.querySelector<HTMLElement>(".room-walk");
      if (!el) throw new Error("no walk layer");
      return el;
    });
    const rect = { left: 0, top: 0, width: 200, height: 125, right: 200, bottom: 125, x: 0, y: 0, toJSON: () => ({}) };
    const spy = vi.spyOn(walk.parentElement!, "getBoundingClientRect").mockReturnValue(rect as DOMRect);
    // Lần đầu vào phòng: có hướng dẫn chạm sàn; chạm xong thì ẩn và nhớ luôn.
    expect(screen.getByText("Chạm sàn để dắt bạn đi, chạm đồ để chơi cùng nhé!")).toBeInTheDocument();
    expect(document.querySelector(".walk-tip")).not.toBeNull();
    fireEvent.pointerDown(walk, { clientX: 150, clientY: 110 });
    expect(document.querySelector(".walk-tip")).toBeNull();
    expect(localStorage.getItem("qdtt-walk-tip")).toBe("1");
    const pet = document.querySelector<HTMLElement>(".room-pet")!;
    expect(pet.style.left).toBe("75%");
    expect(pet.style.top).toBe("88%");
    expect(pet).toHaveAttribute("data-walking");
    spy.mockRestore();
    fireEvent.click(screen.getByRole("button", { name: "Chơi với Rồng Lửa" }));
    expect(await screen.findByText(/Nhà mình đẹp quá!|Chạm sàn để dắt mình đi nhé!|Hì hì, nhột quá!|Mình thích ở đây lắm!/)).toBeInTheDocument();
  });

  it("walks through the door to the next room", async () => {
    await renderApp("#/home/living", async (s) => {
      await withChild()(s);
      await s.getState().finishHomeIntro();
    });
    fireEvent.click(await screen.findByRole("button", { name: "Sang Vườn" }));
    await waitFor(() => expect(window.location.hash).toBe("#/home/garden"), { timeout: 3000 });
    expect(await screen.findByRole("button", { name: "Sang Phòng khách" }, { timeout: 3000 })).toBeInTheDocument();
  });

  it("opens the accessory shop from the bedroom wardrobe, and comes back to the bedroom", async () => {
    await renderApp("#/home/bedroom", async (s) => {
      await withChild()(s);
      await s.getState().finishHomeIntro();
      const p = s.getState().profile!;
      const spent = { h2: { item: "house:2", price: 0, at: 1 }, w: { item: "home:tu-quan-ao", price: 0, at: 1 } };
      s.setState({
        profile: withLedger({ ...p, home: { ...p.home, rooms: { bedroom: { placed: { f1: "tu-quan-ao" }, at: 1 } } } }, { ...p.ledger, spent: { ...p.ledger.spent, ...spent } }),
      });
    });
    fireEvent.click(await screen.findByRole("button", { name: "Tủ quần áo" }));
    expect(await screen.findByText("Mình thay đồ nhé!")).toBeInTheDocument();
    await waitFor(() => expect(window.location.hash).toBe("#/shop"), { timeout: 3000 });
    // Tiệm được tải lười: chờ tiêu đề tiệm để chắc nút "Quay lại" là của tiệm, không phải của phòng đang rời đi.
    const shopTitle = await screen.findByRole("heading", { name: "Tiệm phụ kiện" }, { timeout: 3000 });
    fireEvent.click(within(shopTitle.closest("header")!).getByRole("button", { name: "Quay lại" }));
    await waitFor(() => expect(window.location.hash).toBe("#/home/bedroom"), { timeout: 3000 });
  });

  it("shows the playground next to the garden, locked until the wooden house", async () => {
    await renderApp("#/home", async (s) => {
      await withChild()(s);
      await s.getState().finishHomeIntro();
    });
    expect(await screen.findByLabelText("Sân chơi · Mở khi có Nhà gỗ")).toBeInTheDocument();
    expect(screen.getByLabelText("Ao cá · Mở khi chinh phục Hồ Chìm Nổi")).toBeInTheDocument();
  });

  it("shows the lit lighthouses through the attic telescope", async () => {
    await renderApp("#/home/study", async (s) => {
      await withChild()(s);
      await s.getState().finishHomeIntro();
      const p = s.getState().profile!;
      const spent = { h2: { item: "house:2", price: 0, at: 1 }, h3: { item: "house:3", price: 0, at: 1 }, h4: { item: "house:4", price: 0, at: 1 }, k: { item: "home:kinh-thien-van", price: 0, at: 1 } };
      s.setState({
        profile: withLedger({ ...p, home: { ...p.home, rooms: { study: { placed: { f1: "kinh-thien-van" }, at: 1 } } } }, { ...p.ledger, spent: { ...p.ledger.spent, ...spent } }),
      });
    });
    fireEvent.click(await screen.findByRole("button", { name: "Kính thiên văn" }));
    const dialog = await screen.findByRole("dialog", { name: "Ngắm các hải đăng" });
    expect(dialog).toHaveTextContent("Chưa có hải đăng nào sáng");
    expect(within(dialog).getByLabelText("Rừng Cộng Trừ: còn sương mù")).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole("button", { name: "Đóng" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("rests when today's play time is used up", async () => {
    await renderApp("#/home", async (s) => {
      await withChild()(s);
      await s.getState().saveSettings(s.getState().profile!.id, { dailyLimitMinutes: 1 });
      await s.getState().addPlaytime(60);
    });
    expect(await screen.findByText("Hôm nay chơi đủ rồi!")).toBeInTheDocument();
  });

  it("rests the home island (not the islands) when the parent's home-time limit is used", async () => {
    await renderApp("#/home/living", async (s) => {
      await withChild()(s);
      await s.getState().saveSettings(s.getState().profile!.id, { dailyLimitMinutes: null, homeLimitMinutes: 10 });
      await s.getState().addPlaytime(600, "home");
    });
    expect(await screen.findByText("Khu nhà nghỉ ngơi rồi!")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Ra các đảo" }));
    expect(await screen.findByText("Đảo Số Học")).toBeInTheDocument();
  });

  it("lets the companion sleep in the bed the child bought", async () => {
    await renderApp("#/home", async (s) => {
      await withChild()(s);
      await s.getState().saveSettings(s.getState().profile!.id, { dailyLimitMinutes: 1 });
      await s.getState().addPlaytime(60);
      const p = s.getState().profile!;
      s.setState({ profile: withLedger(p, { ...p.ledger, spent: { ...p.ledger.spent, b: { item: "home:giuong", price: 0, at: 1 } } }) });
    });
    expect(await screen.findByText(/đang ngủ ngon trên chiếc giường bạn mua/)).toBeInTheDocument();
  });

  it("shows the room's collections and how many items each still needs", async () => {
    await renderApp("#/home/living", async (s) => {
      await withChild()(s);
      await s.getState().finishHomeIntro();
    });
    const card = await screen.findByRole("region", { name: "Bộ sưu tập" });
    expect(within(card).getByText("Phòng Âm Nhạc")).toBeInTheDocument();
    expect(within(card).getAllByLabelText("Đã có 0/3 món").length).toBeGreaterThan(0);
  });

  it("shows the savings goal on the map", async () => {
    await renderApp("#/map", async (s) => {
      await withChild()(s);
      await s.getState().setHomeGoal("sofa");
    });
    expect(await screen.findByText("Còn 45 vỏ nữa là mua được Ghế sofa!")).toBeInTheDocument();
    expect(screen.getByText(/Còn 45 vỏ nữa là đủ mua Ghế sofa đó!/)).toBeInTheDocument();
  });
});

describe("parent corner", () => {
  it("asks a grown-up question before showing reports", async () => {
    await renderApp("#/parent", async (s) => {
      await withChild()(s);
      await s.getState().addPlaytime(120);
      await s.getState().addPlaytime(60, "home");
    });
    await screen.findByText(/Để vào, hãy tính/);
    const input = screen.getByLabelText(/Để vào, hãy tính/);
    fireEvent.change(input, { target: { value: "1" } });
    fireEvent.click(screen.getByRole("button", { name: "Vào" }));
    expect(screen.getByText("Chưa đúng, thử lại nhé.")).toBeInTheDocument();

    const again = screen.getByText(/Để vào, hãy tính/).textContent!.match(/(\d+) × (\d+)/)!;
    fireEvent.change(screen.getByLabelText(/Để vào, hãy tính/), { target: { value: String(Number(again[1]) * Number(again[2])) } });
    fireEvent.click(screen.getByRole("button", { name: "Vào" }));
    expect(await screen.findByRole("heading", { name: "Bạn là…" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Tôi là phụ huynh/ }));
    expect(await screen.findByRole("tab", { name: "Na", selected: true })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Na" })).toBeInTheDocument();
    const summary = screen.getByRole("complementary", { name: "Tuần này của Na" });
    expect(within(summary).getByText(/Na học 3 phút trong 1 ngày/)).toBeInTheDocument();
    expect(await screen.findByText("Phép cộng")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Phần thưởng & khu nhà" })).toBeInTheDocument();
    expect(screen.getByText(/Nhà: Lều nhỏ/)).toBeInTheDocument();
    expect(screen.getByText(/Trong 7 ngày: khoảng 2 phút học .*, 1 phút trang trí khu nhà/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("tab", { name: "Cài đặt" }));
    expect(screen.getByText(/Biệt danh: Rồng Lửa /)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/Thời gian ở khu nhà mỗi ngày/), { target: { value: "15" } });
    await waitFor(() => expect(screen.getByLabelText(/Thời gian ở khu nhà mỗi ngày/)).toHaveValue("15"));
    const shopMath = screen.getByRole("checkbox", { name: /mua xong còn bao nhiêu vỏ/ });
    expect(shopMath).toBeChecked();
    fireEvent.click(shopMath);
    await waitFor(() => expect(screen.getByRole("checkbox", { name: /mua xong còn bao nhiêu vỏ/ })).not.toBeChecked());
    fireEvent.change(screen.getByLabelText(/Dải học/), { target: { value: "tan" } });
    await waitFor(() => expect(screen.getByLabelText(/Dải học/)).toHaveValue("tan"));
    fireEvent.click(screen.getByRole("tab", { name: "Tổng quan" }));
    expect(await screen.findByText("Câu giao tiếp khi mua bán")).toBeInTheDocument();
  });
});

describe("question studio", () => {
  const enterStudio = async () => {
    await enterAdult();
    fireEvent.click(await screen.findByRole("tab", { name: /Soạn bài/ }));
  };

  it("lets answers be pictures — and picture-only for children who cannot read yet", async () => {
    const store = await renderApp("#/parent", withChild());
    await enterStudio();
    fireEvent.change(await screen.findByLabelText("Câu hỏi"), { target: { value: "Hình nào là 'cat'?" } });
    fireEvent.change(screen.getByLabelText(/Đáp án đúng/), { target: { value: "con mèo" } });
    fireEvent.change(screen.getByLabelText("Hình cho đáp án đúng"), { target: { value: "cat" } });
    fireEvent.change(screen.getByLabelText(/Đáp án sai 1/), { target: { value: "con chó" } });
    fireEvent.change(screen.getByLabelText("Hình cho đáp án sai 1"), { target: { value: "dog" } });
    fireEvent.click(screen.getByRole("checkbox", { name: /Chỉ hiện hình/ }));
    fireEvent.click(screen.getByRole("button", { name: "Thêm câu hỏi" }));
    await screen.findByText("Hình nào là 'cat'?");
    expect(store.getState().customQuestions[0]).toMatchObject({ answers: ["con mèo", "con chó"], answerImages: ["cat", "dog"], pictureOnly: true });

    fireEvent.click(screen.getByRole("button", { name: /Sửa câu: Hình nào là 'cat'/ }));
    expect(screen.getByLabelText("Hình cho đáp án sai 1")).toHaveValue("dog");
    expect(screen.getByRole("checkbox", { name: /Chỉ hiện hình/ })).toBeChecked();
  });

  it("gives an ordering question a reading passage too: put the story's events in order", async () => {
    const story = "Mướp ngủ dậy. Mướp ăn cá. Mướp ra vườn chơi.";
    const store = await renderApp("#/parent", withChild());
    await enterStudio();
    fireEvent.click(await screen.findByRole("radio", { name: /Sắp xếp/ }));
    fireEvent.click(screen.getByRole("button", { name: /Thêm đoạn văn đọc hiểu/ }));
    fireEvent.change(screen.getByLabelText(/Đoạn văn đọc hiểu/), { target: { value: story } });
    fireEvent.change(screen.getByLabelText("Câu hỏi"), { target: { value: "Xếp theo thứ tự trong truyện" } });
    ["Mướp ngủ dậy", "Mướp ăn cá", "Mướp ra vườn chơi"].forEach((v, i) => fireEvent.change(screen.getByLabelText(`Bước ${i + 1}`), { target: { value: v } }));
    fireEvent.click(screen.getByRole("button", { name: "Thêm câu hỏi" }));
    await waitFor(() => expect(store.getState().customQuestions).toHaveLength(1));
    expect(store.getState().customQuestions[0]).toMatchObject({ kind: "order", passage: story });
  });

  it("adds a reading passage to a question, keeps it when editing, and prints it once for questions that share it", async () => {
    const story = "Bé Na có một chú mèo tên là Mướp.";
    const store = await renderApp("#/parent", withChild());
    await enterStudio();
    fireEvent.click(await screen.findByRole("button", { name: /Thêm đoạn văn đọc hiểu/ }));
    fireEvent.change(screen.getByLabelText(/Đoạn văn đọc hiểu/), { target: { value: story } });
    fireEvent.change(screen.getByLabelText("Câu hỏi"), { target: { value: "Chú mèo tên là gì?" } });
    fireEvent.change(screen.getByLabelText(/Đáp án đúng/), { target: { value: "Mướp" } });
    fireEvent.change(screen.getByLabelText(/Đáp án sai 1/), { target: { value: "Mun" } });
    fireEvent.click(screen.getByRole("button", { name: "Thêm câu hỏi" }));
    await screen.findByText("Chú mèo tên là gì?");
    expect(store.getState().customQuestions[0]).toMatchObject({ passage: story });
    // Câu tiếp theo cho cùng đoạn văn: đoạn văn vẫn còn trong form.
    expect(screen.getByLabelText(/Đoạn văn đọc hiểu/)).toHaveValue(story);
    expect(screen.getByLabelText("Câu hỏi")).toHaveValue("");

    fireEvent.click(screen.getByRole("button", { name: /Sửa câu: Chú mèo tên là gì/ }));
    expect(screen.getByLabelText(/Đoạn văn đọc hiểu/)).toHaveValue(story);
    fireEvent.click(screen.getByRole("checkbox", { name: /Câu bằng tiếng Anh/ }));
    fireEvent.click(screen.getByRole("button", { name: "Lưu thay đổi" }));
    await waitFor(() => expect(store.getState().customQuestions[0]).toMatchObject({ passage: story, lang: "en-US" }));

    await act(() => store.getState().saveCustomQuestions([
      ...store.getState().customQuestions,
      { id: "r2", kind: "truefalse", prompt: "Mướp là một chú chó.", answers: ["Sai"], passage: story },
    ]));
    fireEvent.click(await screen.findByRole("button", { name: /In phiếu bài tập/ }));
    const sheet = await screen.findByRole("dialog", { name: "Phiếu bài tập" });
    expect(within(sheet).getAllByText(story)).toHaveLength(1);
  });

  it("prints picture answers as pictures on the worksheet", async () => {
    await renderApp("#/parent", async (s) => {
      await withChild()(s);
      await s.getState().saveCustomQuestions([
        { id: "p1", kind: "choice", prompt: "Hình nào là 'cat'?", answers: ["con mèo", "con chó"], answerImages: ["cat", "dog"], pictureOnly: true },
      ]);
    });
    await enterStudio();
    fireEvent.click(await screen.findByRole("button", { name: /In phiếu bài tập/ }));
    const sheet = await screen.findByRole("dialog", { name: "Phiếu bài tập" });
    const q = within(sheet).getByText("Hình nào là 'cat'?").closest("li")!;
    expect(within(q).getByRole("img", { name: "con mèo" })).toBeInTheDocument();
    expect(within(q).queryByText(/con chó/)).toBeNull();
  });

  it("copies ready-made questions from an island's bank into the open set, pictures included", async () => {
    // Bộ chép trộn câu theo giờ; ghim giờ để lần chọn luôn có câu trả lời bằng hình.
    vi.spyOn(Date, "now").mockReturnValue(1_001_000);
    const store = await renderApp("#/parent", withChild());
    await enterStudio();
    fireEvent.click(await screen.findByText("Lấy câu từ ngân hàng của đảo"));
    fireEvent.change(screen.getByLabelText("Dành cho"), { target: { value: "choi" } });
    fireEvent.change(screen.getByLabelText("Vùng"), { target: { value: "vuon-thu" } });
    fireEvent.change(screen.getByLabelText("Số câu lấy"), { target: { value: "6" } });
    expect(within(screen.getByRole("list", { name: "Câu sẽ chép" })).getAllByRole("listitem")).toHaveLength(6);
    fireEvent.click(screen.getByRole("button", { name: "Chép 6 câu vào bộ đề" }));
    await waitFor(() => expect(store.getState().customQuestions).toHaveLength(6));
    expect(store.getState().customQuestions.some((q) => q.pictureOnly && q.answerImages?.length)).toBe(true);
    vi.restoreAllMocks();
  });

  it("makes a ready Math set in one go: pick the operation, level and how many, preview, then add", async () => {
    const store = await renderApp("#/parent", withChild());
    await enterStudio();
    fireEvent.click(await screen.findByRole("button", { name: "Tạo bộ đề mới" }));
    fireEvent.change(screen.getByLabelText("Tên bộ đề mới"), { target: { value: "Cộng trong phạm vi 10" } });
    fireEvent.click(screen.getByRole("button", { name: "Tạo" }));
    await screen.findByText(/Bộ “Cộng trong phạm vi 10” có 0 câu/);

    fireEvent.click(screen.getByText("Tạo nhanh đề Toán"));
    fireEvent.change(screen.getByLabelText("Phép tính"), { target: { value: "math.add" } });
    fireEvent.change(screen.getByLabelText("Mức"), { target: { value: "0" } });
    fireEvent.change(screen.getByLabelText("Số câu"), { target: { value: "10" } });
    fireEvent.click(screen.getByRole("radio", { name: "Chọn đáp án" }));
    const preview = screen.getByRole("list", { name: "Câu sẽ thêm" });
    expect(within(preview).getAllByRole("listitem")).toHaveLength(10);
    // So cả danh sách (câu đầu có thể tình cờ trùng — ở mức dễ chỉ có vài chục phép cộng).
    const listText = () => within(screen.getByRole("list", { name: "Câu sẽ thêm" })).getAllByRole("listitem").map((li) => li.textContent).join("|");
    const before = listText();
    fireEvent.click(screen.getByRole("button", { name: "Đổi câu khác" }));
    expect(listText()).not.toBe(before);

    fireEvent.click(screen.getByRole("button", { name: "Thêm 10 câu Toán" }));
    expect(await screen.findByText(/Bộ “Cộng trong phạm vi 10” đang mở trên Đảo Của Em với 10 câu/)).toBeInTheDocument();
    const saved = store.getState().customQuestions;
    expect(saved).toHaveLength(10);
    expect(saved.every((q) => q.kind === "choice" && q.setName === "Cộng trong phạm vi 10" && q.answers.length === 4)).toBe(true);

    // Đọc thước: không cần chọn cách trả lời; danh sách cho biết vật nằm từ vạch nào và đáp số.
    fireEvent.change(screen.getByLabelText("Phép tính"), { target: { value: "ruler" } });
    fireEvent.change(screen.getByLabelText("Số câu"), { target: { value: "6" } });
    expect(screen.queryByRole("radio", { name: "Chọn đáp án" })).not.toBeInTheDocument();
    expect(within(screen.getByRole("list", { name: "Câu sẽ thêm" })).getAllByRole("listitem")[0]).toHaveTextContent(/dài bao nhiêu xăng-ti-mét \(vạch 0 → \d+\)\d+ cm/);
    fireEvent.click(screen.getByRole("button", { name: "Thêm 6 câu Toán" }));
    await waitFor(() => expect(store.getState().customQuestions).toHaveLength(16));
    expect(store.getState().customQuestions.slice(10).every((q) => q.kind === "ruler" && q.ruler!.start === 0)).toBe(true);
  });

  it("gives sorting cards pictures by their names, so a 4-year-old can sort without reading", async () => {
    const store = await renderApp("#/parent", withChild());
    await enterStudio();
    fireEvent.click(await screen.findByRole("radio", { name: /Xếp vào nhóm/ }));
    fireEvent.change(screen.getByLabelText("Câu hỏi"), { target: { value: "Con nào sống dưới nước?" } });
    fireEvent.change(screen.getByLabelText("Tên nhóm 1"), { target: { value: "Dưới nước" } });
    fireEvent.change(screen.getByLabelText("Các thẻ của nhóm 1"), { target: { value: "Con cá, Con tôm" } });
    fireEvent.change(screen.getByLabelText("Tên nhóm 2"), { target: { value: "Trên cạn" } });
    fireEvent.change(screen.getByLabelText("Các thẻ của nhóm 2"), { target: { value: "mèo" } });
    const found = screen.getByRole("list", { name: "Hình tự thêm cho nhóm 1" });
    expect(within(found).getByRole("img", { name: "con cá" })).toBeInTheDocument();
    expect(within(found).getAllByRole("listitem")).toHaveLength(1);
    fireEvent.click(screen.getByRole("button", { name: "Thêm câu hỏi" }));
    await screen.findByText("Con nào sống dưới nước?");
    expect(store.getState().customQuestions[0]!.groups).toEqual([
      { name: "Dưới nước", items: ["Con cá", "Con tôm"], images: ["fish", null] },
      { name: "Trên cạn", items: ["mèo"], images: ["cat"] },
    ]);
  });

  it("lets a teacher put an object on a ruler, try it and print it with the ruler drawn", async () => {
    const store = await renderApp("#/parent", withChild());
    await enterStudio();
    fireEvent.click(await screen.findByRole("radio", { name: /Đọc thước/ }));
    fireEvent.click(screen.getByRole("button", { name: "chiếc chìa khóa" }));
    fireEvent.change(screen.getByLabelText("Bắt đầu ở vạch"), { target: { value: "3" } });
    fireEvent.change(screen.getByLabelText("Dài (cm)"), { target: { value: "5" } });
    fireEvent.click(screen.getByRole("button", { name: "Chơi thử câu này" }));
    const preview = await screen.findByRole("dialog", { name: "Chơi thử" });
    expect(within(preview).getByRole("img", { name: /từ vạch 3 đến vạch 8/ })).toBeInTheDocument();
    fireEvent.click(within(preview).getByRole("button", { name: "5" }));
    expect(await within(preview).findByRole("status")).toHaveTextContent(/Đúng/);
    fireEvent.click(within(preview).getByRole("button", { name: "Đóng" }));
    fireEvent.click(screen.getByRole("button", { name: "Thêm câu hỏi" }));
    await screen.findByText("Chiếc chìa khóa dài bao nhiêu xăng-ti-mét?");
    expect(store.getState().customQuestions[0]).toMatchObject({ kind: "ruler", answers: [], ruler: { asset: "key", start: 3, length: 5 } });
  });

  it("lets a teacher set a thermometer below zero, try it and print it with the thermometer drawn", async () => {
    const store = await renderApp("#/parent", withChild());
    await enterStudio();
    fireEvent.click(await screen.findByRole("radio", { name: /Đọc nhiệt kế/ }));
    fireEvent.change(screen.getByLabelText("Thang đo"), { target: { value: "-20,40,2" } });
    fireEvent.change(screen.getByLabelText("Cột đỏ ở (°C)"), { target: { value: "-6" } });
    fireEvent.click(screen.getByRole("button", { name: "sáng mùa đông" }));
    fireEvent.click(screen.getByRole("button", { name: "Chơi thử câu này" }));
    const preview = await screen.findByRole("dialog", { name: "Chơi thử" });
    expect(within(preview).getByRole("img", { name: /sáng mùa đông/ })).toBeInTheDocument();
    fireEvent.click(within(preview).getByRole("button", { name: "-6" }));
    expect(await within(preview).findByRole("status")).toHaveTextContent(/Đúng/);
    fireEvent.click(within(preview).getByRole("button", { name: "Đóng" }));
    fireEvent.click(screen.getByRole("button", { name: "Thêm câu hỏi" }));
    await screen.findByText("Nhiệt kế chỉ bao nhiêu độ C?");
    expect(store.getState().customQuestions[0]).toMatchObject({ kind: "thermo", answers: [], thermo: { min: -20, max: 40, step: 2, value: -6, context: "coat" } });
  });

  it("lets a parent type a repeating row with pictures, hide a box and try it", async () => {
    const store = await renderApp("#/parent", withChild());
    await enterStudio();
    fireEvent.click(await screen.findByRole("radio", { name: /Tìm quy luật/ }));
    fireEvent.change(screen.getByLabelText("Các ô, cách nhau bằng dấu phẩy"), { target: { value: "mèo, chó, mèo, chó, mèo, chó" } });
    fireEvent.change(screen.getByLabelText("Ô bị ẩn"), { target: { value: "3" } });
    fireEvent.click(screen.getByRole("button", { name: "Chơi thử câu này" }));
    const preview = await screen.findByRole("dialog", { name: "Chơi thử" });
    expect(within(preview).getByRole("list", { name: "Dãy có quy luật" }).querySelector("[data-gap]")).toBeInTheDocument();
    fireEvent.click(within(preview).getByRole("button", { name: /chó/ }));
    expect(await within(preview).findByRole("status")).toHaveTextContent(/Đúng/);
    fireEvent.click(within(preview).getByRole("button", { name: "Đóng" }));
    fireEvent.click(screen.getByRole("button", { name: "Thêm câu hỏi" }));
    await screen.findByText("Cái gì còn thiếu ở ô có dấu hỏi?");
    expect(store.getState().customQuestions[0]).toMatchObject({ kind: "pattern", answers: ["mèo", "chó", "mèo", "chó", "mèo", "chó"], patternGap: 3, patternImages: ["cat", "dog", "cat", "dog", "cat", "dog"] });
  });

  it("writes a counting question: up to three groups of the chosen picture, at most 10 in all", async () => {
    const store = await renderApp("#/parent", withChild());
    await enterStudio();
    fireEvent.click(await screen.findByRole("radio", { name: /Chạm để đếm/ }));
    expect(document.querySelector(".studio-count-total")).toHaveTextContent("Tất cả có 5 hình");
    fireEvent.change(screen.getByLabelText("Nhóm 3"), { target: { value: "6" } });
    expect(document.querySelector(".studio-count-total")).toHaveTextContent(/không quá 10/);
    expect(screen.getByRole("button", { name: "Thêm câu hỏi" })).toBeDisabled();
    fireEvent.change(screen.getByLabelText("Nhóm 3"), { target: { value: "1" } });
    fireEvent.click(screen.getByRole("button", { name: "con mèo" }));
    fireEvent.click(screen.getByRole("button", { name: "Thêm câu hỏi" }));
    await screen.findByText("Có tất cả bao nhiêu? Chạm vào từng hình để đếm nhé!");
    expect(store.getState().customQuestions[0]).toMatchObject({ kind: "count", image: "cat", count: { counts: [3, 2, 1] } });
  });

  it("writes a tracing question: pick a lowercase letter and see the model with numbered strokes", async () => {
    const store = await renderApp("#/parent", withChild());
    await enterStudio();
    fireEvent.click(await screen.findByRole("radio", { name: /Tô chữ/ }));
    expect(screen.getByRole("img", { name: "Chữ a" })).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Chữ cần tô:"), { target: { value: "đ" } });
    expect(screen.getByRole("img", { name: "Chữ đ" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Thêm câu hỏi" }));
    await screen.findByText("Tô chữ đ nhé! Bắt đầu ở chấm xanh số 1.");
    expect(store.getState().customQuestions[0]).toMatchObject({ kind: "trace", trace: { letter: "đ" } });
  });

  it("writes a number-line question: pick a scale and the number to find among the unlabelled ticks", async () => {
    const store = await renderApp("#/parent", withChild());
    await enterStudio();
    fireEvent.click(await screen.findByRole("radio", { name: /Tia số/ }));
    fireEvent.change(screen.getByLabelText("Tia số:"), { target: { value: "0,100,10" } });
    const target = screen.getByLabelText("Số cần tìm:");
    expect([...(target as HTMLSelectElement).options].map((o) => o.value)).toEqual(["10", "20", "30", "40", "60", "70", "80", "90"]);
    fireEvent.change(target, { target: { value: "70" } });
    expect(screen.getByRole("button", { name: "Vạch số 50" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Thêm câu hỏi" }));
    await screen.findByText("Số 70 nằm ở vạch nào trên tia số? Chạm vào vạch đó nhé!");
    expect(store.getState().customQuestions[0]).toMatchObject({ kind: "line", line: { min: 0, max: 100, step: 10, target: 70 } });
  });

  it("writes a spelling question: the word's tiles in order, extra tiles, a picture, and a playable preview", async () => {
    const store = await renderApp("#/parent", withChild());
    await enterStudio();
    fireEvent.click(await screen.findByRole("radio", { name: /Ghép chữ/ }));
    fireEvent.change(screen.getByLabelText(/Các thẻ chữ/), { target: { value: "v - ị - t" } });
    fireEvent.change(screen.getByLabelText(/Thẻ nhiễu/), { target: { value: "ì, i" } });
    fireEvent.click(screen.getByRole("button", { name: "con vịt" }));
    expect(document.querySelectorAll(".studio-spell-preview .spell-slot")).toHaveLength(3);
    expect(document.querySelectorAll(".studio-spell-preview .spell-tile")).toHaveLength(5);
    fireEvent.click(screen.getByRole("button", { name: "Thêm câu hỏi" }));
    await screen.findByText("Chạm các chữ theo thứ tự để ghép thành từ nhé!");
    expect(store.getState().customQuestions[0]).toMatchObject({ kind: "spell", image: "duckling", spell: { letters: ["v", "ị", "t"], distractors: ["ì", "i"] } });
  });

  it("writes a fraction question: the fraction, how many parts the shape is cut into, cake or strip, with a preview", async () => {
    const store = await renderApp("#/parent", withChild());
    await enterStudio();
    fireEvent.click(await screen.findByRole("radio", { name: /Tô phân số/ }));
    fireEvent.change(screen.getByLabelText("Mẫu số:"), { target: { value: "3" } });
    fireEvent.change(screen.getByLabelText("Tử số:"), { target: { value: "2" } });
    fireEvent.change(screen.getByLabelText("Chia hình thành:"), { target: { value: "6" } });
    fireEvent.click(screen.getByRole("radio", { name: "Băng giấy" }));
    expect(document.querySelectorAll(".studio-fraction-preview .fs-part")).toHaveLength(6);
    fireEvent.click(screen.getByRole("button", { name: "Thêm câu hỏi" }));
    await screen.findByText("Tô màu 2/3 băng giấy nhé! Chạm vào từng phần để tô, rồi bấm Xong.");
    expect(store.getState().customQuestions[0]).toMatchObject({ kind: "fraction", fraction: { parts: 6, num: 2, den: 3, shape: "bar" } });
  });

  it("writes a paint question: names pick pictures, colours make the prompt", async () => {
    const store = await renderApp("#/parent", withChild());
    await enterStudio();
    fireEvent.click(await screen.findByRole("radio", { name: /^Tô màu theo lời/ }));
    fireEvent.change(screen.getByLabelText("Đồ vật 2"), { target: { value: "con cá" } });
    fireEvent.change(screen.getByLabelText("Màu 3"), { target: { value: "blue" } });
    expect(screen.getByRole("button", { name: /^con cá/ })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Thêm câu hỏi" }));
    await waitFor(() => expect(store.getState().customQuestions).toHaveLength(1));
    expect(store.getState().customQuestions[0]).toMatchObject({ kind: "paint", prompt: "Tô quả bóng màu đỏ, con cá màu vàng, ngôi sao màu xanh dương nhé!", paint: { things: [{ name: "quả bóng", image: "ball" }, { name: "con cá", image: "fish" }, { name: "ngôi sao" }] } });
  });

  it("writes a clap question: the word picks its picture, the preview has a drum", async () => {
    const store = await renderApp("#/parent", withChild());
    await enterStudio();
    fireEvent.click(await screen.findByRole("radio", { name: /^Vỗ tay theo tiếng/ }));
    fireEvent.change(screen.getByLabelText(/Từ cần vỗ/), { target: { value: "con mèo" } });
    expect(screen.getByRole("button", { name: "Vỗ tay" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Thêm câu hỏi" }));
    await waitFor(() => expect(store.getState().customQuestions).toHaveLength(1));
    expect(store.getState().customQuestions[0]).toMatchObject({ kind: "clap", clap: { text: "con mèo" } });
  });

  it("writes a punctuation question: type the sentence with its marks, play it without them", async () => {
    const store = await renderApp("#/parent", withChild());
    await enterStudio();
    fireEvent.click(await screen.findByRole("radio", { name: /^Đặt dấu câu/ }));
    fireEvent.change(screen.getByLabelText(/Câu có đủ dấu câu/), { target: { value: "Bạn tên là gì?" } });
    expect(document.querySelectorAll(".studio-build-preview .pu-gap")).toHaveLength(4);
    fireEvent.click(screen.getByRole("button", { name: "Thêm câu hỏi" }));
    await waitFor(() => expect(store.getState().customQuestions).toHaveLength(1));
    expect(store.getState().customQuestions[0]).toMatchObject({ kind: "punct", punct: { text: "Bạn tên là gì?" } });
  });

  it("writes a copy-a-picture question: tap model cells, switch to mirror", async () => {
    const store = await renderApp("#/parent", withChild());
    await enterStudio();
    fireEvent.click(await screen.findByRole("radio", { name: /^Vẽ theo mẫu/ }));
    const model = screen.getByRole("group", { name: "Hình mẫu" });
    fireEvent.click(within(model).getByRole("button", { name: "Ô mẫu hàng 3, cột 3" }));
    expect(document.querySelectorAll('.studio-build-preview [data-testid="gc-on"]')).toHaveLength(6);
    fireEvent.click(screen.getByRole("checkbox", { name: /Đối xứng/ }));
    expect(within(model).getByRole("button", { name: "Ô mẫu hàng 1, cột 4" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Thêm câu hỏi" }));
    await waitFor(() => expect(store.getState().customQuestions).toHaveLength(1));
    expect(store.getState().customQuestions[0]).toMatchObject({ kind: "copy", copy: { cols: 4, mirror: true, cells: [[0, 1], [1, 0], [1, 1], [2, 1]] } });
  });

  it("writes a ten-frame question: two frames appear past ten", async () => {
    const store = await renderApp("#/parent", withChild());
    await enterStudio();
    fireEvent.click(await screen.findByRole("radio", { name: /^Khung mười/ }));
    expect(document.querySelectorAll(".studio-build-preview .tf-cell")).toHaveLength(10);
    fireEvent.change(screen.getByLabelText("Có sẵn"), { target: { value: "8" } });
    fireEvent.change(screen.getByLabelText("Tổng cần đạt"), { target: { value: "13" } });
    expect(document.querySelectorAll(".studio-build-preview .tf-cell")).toHaveLength(20);
    fireEvent.click(screen.getByRole("button", { name: "Thêm câu hỏi" }));
    await waitFor(() => expect(store.getState().customQuestions).toHaveLength(1));
    expect(store.getState().customQuestions[0]).toMatchObject({ kind: "frame", frame: { given: 8, target: 13 }, prompt: expect.stringMatching(/8 \+ 5/) });
    fireEvent.click(await screen.findByRole("radio", { name: /^Khung mười/ }));
    fireEvent.click(screen.getByRole("checkbox", { name: /Bớt/ }));
    fireEvent.change(screen.getByLabelText("Có sẵn"), { target: { value: "13" } });
    fireEvent.change(screen.getByLabelText("Còn lại"), { target: { value: "8" } });
    expect(document.querySelectorAll(".studio-build-preview .tf-cell")).toHaveLength(20);
    fireEvent.click(screen.getByRole("button", { name: "Thêm câu hỏi" }));
    await waitFor(() => expect(store.getState().customQuestions).toHaveLength(2));
    expect(store.getState().customQuestions[1]).toMatchObject({ frame: { given: 13, target: 8, take: true }, prompt: expect.stringMatching(/13 − 5/) });
  });

  it("writes a word-search question: words in, a playable grid, another grid on demand", async () => {
    const store = await renderApp("#/parent", withChild());
    await enterStudio();
    fireEvent.click(await screen.findByRole("radio", { name: /^Tìm chữ/ }));
    fireEvent.change(screen.getByLabelText(/Các từ cần tìm/), { target: { value: "mèo, vịt, thỏ" } });
    const grid = () => [...document.querySelectorAll(".studio-build-preview .ws-cell")].map((c) => c.textContent).join("");
    expect(document.querySelectorAll(".studio-build-preview .ws-cell")).toHaveLength(25);
    const before = grid();
    fireEvent.click(screen.getByRole("button", { name: /Đổi bảng khác/ }));
    expect(grid()).not.toBe(before);
    fireEvent.click(screen.getByRole("button", { name: "Thêm câu hỏi" }));
    await waitFor(() => expect(store.getState().customQuestions).toHaveLength(1));
    expect(store.getState().customQuestions[0]).toMatchObject({ kind: "words", words: { list: ["mèo", "vịt", "thỏ"], size: 5 } });
  });

  it("writes a code-a-path question: moves the carrot, walls the rabbit in, then opens the way again", async () => {
    const store = await renderApp("#/parent", withChild());
    await enterStudio();
    fireEvent.click(await screen.findByRole("radio", { name: /^Lập trình đường đi/ }));
    expect(screen.getByText(/Đường ngắn nhất: 5 bước/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("radio", { name: "🥕 Cà rốt" }));
    fireEvent.click(screen.getByRole("button", { name: "Hàng 1, cột 1" }));
    expect(screen.getByText(/Đường ngắn nhất: 2 bước/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("radio", { name: /Đá/ }));
    // Đá ở hàng 2 cột 1 nhốt thỏ lại; chạm lần nữa để bỏ đá.
    fireEvent.click(screen.getByRole("button", { name: "Hàng 2, cột 1" }));
    expect(screen.getByText(/Thỏ chưa tới được cà rốt/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Hàng 2, cột 1" }));
    fireEvent.click(screen.getByRole("button", { name: "Hàng 3, cột 4" }));
    expect(screen.getByText(/Đường ngắn nhất: 2 bước/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Thêm câu hỏi" }));
    await waitFor(() => expect(store.getState().customQuestions).toHaveLength(1));
    expect(store.getState().customQuestions[0]).toMatchObject({ kind: "code", code: { cols: 4, rows: 3, start: [2, 0], goal: [0, 0], walls: [[1, 1], [2, 2], [2, 3]] } });
  });

  it("writes a code-a-path question on the way to school", async () => {
    const store = await renderApp("#/parent", withChild());
    await enterStudio();
    fireEvent.click(await screen.findByRole("radio", { name: /^Lập trình đường đi/ }));
    fireEvent.click(screen.getByRole("radio", { name: "🏫 Bạn nhỏ tới trường" }));
    expect(screen.getByRole("radio", { name: "🏫 Trường" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Thêm câu hỏi" }));
    await waitFor(() => expect(store.getState().customQuestions).toHaveLength(1));
    expect(store.getState().customQuestions[0]).toMatchObject({ kind: "code", prompt: expect.stringMatching(/tới trường/), code: { scene: "school" } });
  });

  it("writes a spot-the-difference question: a 4 × 3 picture of fruit with 3 differences, another picture on demand", async () => {
    const store = await renderApp("#/parent", withChild());
    await enterStudio();
    fireEvent.click(await screen.findByRole("radio", { name: /^Tìm điểm khác/ }));
    fireEvent.change(screen.getByLabelText("Số cột:"), { target: { value: "4" } });
    fireEvent.change(screen.getByLabelText("Số chỗ khác:"), { target: { value: "3" } });
    fireEvent.click(screen.getByRole("radio", { name: "Hoa quả" }));
    const cells = () => [...document.querySelectorAll(".studio-build-preview .sd-cell")].map((c) => c.innerHTML).join();
    expect(document.querySelectorAll(".studio-build-preview button.sd-cell")).toHaveLength(12);
    const before = cells();
    fireEvent.click(screen.getByRole("button", { name: /Đổi tranh khác/ }));
    expect(cells()).not.toBe(before);
    fireEvent.click(screen.getByRole("button", { name: "Thêm câu hỏi" }));
    await waitFor(() => expect(store.getState().customQuestions).toHaveLength(1));
    expect(store.getState().customQuestions[0]).toMatchObject({ kind: "spot", prompt: "Hai bức tranh có 3 chỗ khác nhau. Chạm vào chỗ khác ở tranh bên phải nhé!", spot: { cols: 4, rows: 3, diffs: 3, theme: "fruits" } });
  });

  it("writes a size-order question: four towers from the tallest", async () => {
    const store = await renderApp("#/parent", withChild());
    await enterStudio();
    fireEvent.click(await screen.findByRole("radio", { name: /^Xếp lớn nhỏ/ }));
    fireEvent.change(screen.getByLabelText("Số vật:"), { target: { value: "4" } });
    fireEvent.click(screen.getByRole("radio", { name: "Từ lớn nhất đến nhỏ nhất" }));
    fireEvent.click(screen.getByRole("checkbox", { name: /Dùng tháp khối/ }));
    expect(document.querySelectorAll(".studio-build-preview .so-thing")).toHaveLength(4);
    fireEvent.click(screen.getByRole("button", { name: "Thêm câu hỏi" }));
    await waitFor(() => expect(store.getState().customQuestions).toHaveLength(1));
    expect(store.getState().customQuestions[0]).toMatchObject({ kind: "size", prompt: "Chạm vào các tháp từ cao nhất đến thấp nhất nhé!", size: { count: 4, order: "big-first", tower: true } });
  });

  it("writes a share-equally question: naming the thing picks its picture; fewer things than friends is refused", async () => {
    const store = await renderApp("#/parent", withChild());
    await enterStudio();
    fireEvent.click(await screen.findByRole("radio", { name: /^Chia đều/ }));
    fireEvent.change(screen.getByLabelText("Số đồ vật:"), { target: { value: "2" } });
    fireEvent.change(screen.getByLabelText("Số bạn:"), { target: { value: "4" } });
    expect(screen.getByText(/Số đồ vật phải ít nhất bằng số bạn/)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Số đồ vật:"), { target: { value: "10" } });
    fireEvent.change(screen.getByLabelText(/Đồ vật \(để trống/), { target: { value: "quả táo" } });
    expect(document.querySelector(".studio-build-preview .share-equal")).not.toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Thêm câu hỏi" }));
    await waitFor(() => expect(store.getState().customQuestions).toHaveLength(1));
    expect(store.getState().customQuestions[0]).toMatchObject({ kind: "share", image: "apple", share: { total: 10, groups: 4, name: "quả táo" } });
    expect(store.getState().customQuestions[0]!.prompt).toContain("để lại trong bát");
  });

  it("writes a calendar question: count on from a day; counting off the month is refused", async () => {
    const store = await renderApp("#/parent", withChild());
    await enterStudio();
    fireEvent.click(await screen.findByRole("radio", { name: /^Xem lịch/ }));
    fireEvent.click(screen.getByRole("radio", { name: "Đếm tới / đếm lùi" }));
    fireEvent.change(screen.getByLabelText("Hôm nay là ngày:"), { target: { value: "30" } });
    expect(screen.getByText(/Ngày này không có trong tháng/)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Hỏi ngày:"), { target: { value: "-7" } });
    expect(document.querySelector(".studio-build-preview .calendar-read")).not.toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Thêm câu hỏi" }));
    await waitFor(() => expect(store.getState().customQuestions).toHaveLength(1));
    expect(store.getState().customQuestions[0]).toMatchObject({ kind: "calendar", prompt: "Hôm nay là ngày 30. Một tuần trước là ngày nào? Chạm vào ngày đó trên lịch.", calendar: { year: 2027, month: 1, ask: { kind: "shift", from: 30, by: -7 } } });
  });

  it("writes a map question: four directions need places in a line; a walk is set leg by leg", async () => {
    const store = await renderApp("#/parent", withChild());
    await enterStudio();
    fireEvent.click(await screen.findByRole("radio", { name: /^Bản đồ/ }));
    expect(document.querySelector(".studio-build-preview .compass-map")).not.toBeNull();
    fireEvent.change(screen.getByLabelText("Từ nơi:"), { target: { value: "1" } });
    fireEvent.change(screen.getByLabelText("Hỏi nơi:"), { target: { value: "2" } });
    expect(screen.getByText(/Bản đồ chưa hợp lệ/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("checkbox", { name: /Thêm 4 hướng chéo/ }));
    expect(screen.queryByText(/Bản đồ chưa hợp lệ/)).toBeNull();
    fireEvent.change(screen.getByLabelText("Từ nơi:"), { target: { value: "0" } });
    fireEvent.click(screen.getByRole("radio", { name: "Đi theo chỉ dẫn" }));
    fireEvent.change(screen.getByLabelText("Chặng 1 — số ô:"), { target: { value: "2" } });
    fireEvent.click(screen.getByRole("button", { name: "+ Thêm chặng" }));
    expect(document.querySelector(".studio-build-preview .compass-map")).not.toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Thêm câu hỏi" }));
    await waitFor(() => expect(store.getState().customQuestions).toHaveLength(1));
    expect(store.getState().customQuestions[0]).toMatchObject({ kind: "map", prompt: "Từ nhà em, đi 2 ô về phía Bắc rồi 1 ô về phía Đông. Em đến ô nào? Chạm vào ô đó nhé!", map: { ask: { kind: "walk", from: 0, steps: [{ dir: "n", n: 2 }, { dir: "e", n: 1 }] } } });
  });

  it("writes a sun-and-shadow question: the time of day and whether to find the shadow or the sun", async () => {
    const store = await renderApp("#/parent", withChild());
    await enterStudio();
    fireEvent.click(await screen.findByRole("radio", { name: /Bóng nắng/ }));
    fireEvent.click(screen.getByRole("radio", { name: /Buổi chiều/ }));
    fireEvent.click(screen.getByRole("radio", { name: /Chỗ Mặt Trời/ }));
    expect(document.querySelector(".studio-build-preview .shadow-lab")).toHaveAttribute("data-cast", "east");
    fireEvent.click(screen.getByRole("button", { name: "Thêm câu hỏi" }));
    await waitFor(() => expect(store.getState().customQuestions).toHaveLength(1));
    expect(store.getState().customQuestions[0]).toMatchObject({ kind: "shadow", shadow: { sun: "afternoon", ask: "sun" } });
  });

  it("writes an area-grid question: area, then a perimeter no rectangle can have is refused", async () => {
    const store = await renderApp("#/parent", withChild());
    await enterStudio();
    fireEvent.click(await screen.findByRole("radio", { name: /Lưới diện tích/ }));
    fireEvent.change(screen.getByLabelText("Diện tích (ô):"), { target: { value: "12" } });
    fireEvent.click(screen.getByRole("checkbox", { name: "Hỏi cả chu vi" }));
    fireEvent.change(screen.getByLabelText("Chu vi (cạnh ô):"), { target: { value: "15" } });
    expect(screen.getByText(/Không có hình chữ nhật nào vừa lưới/)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Chu vi (cạnh ô):"), { target: { value: "14" } });
    expect(document.querySelector(".studio-build-preview .area-grid")).not.toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Thêm câu hỏi" }));
    await waitFor(() => expect(store.getState().customQuestions).toHaveLength(1));
    expect(store.getState().customQuestions[0]).toMatchObject({ kind: "area", area: { cols: 8, rows: 5, area: 12, perimeter: 14 } });
  });

  it("writes a picture-graph question: names and counts per row, pictures by name, a third row added", async () => {
    const store = await renderApp("#/parent", withChild());
    await enterStudio();
    fireEvent.click(await screen.findByRole("radio", { name: /Biểu đồ tranh/ }));
    fireEvent.change(screen.getByLabelText("Hàng 1 — đồ vật:"), { target: { value: "táo" } });
    fireEvent.change(screen.getByLabelText("Hàng 2 — đồ vật:"), { target: { value: "chuối" } });
    fireEvent.click(screen.getByRole("button", { name: "+ Thêm hàng" }));
    fireEvent.change(screen.getByLabelText("Hàng 3 — đồ vật:"), { target: { value: "nho" } });
    fireEvent.change(screen.getByLabelText("Hàng 3 — số lượng:"), { target: { value: "5" } });
    expect(document.querySelector(".studio-build-preview .picture-graph")).not.toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Thêm câu hỏi" }));
    await waitFor(() => expect(store.getState().customQuestions).toHaveLength(1));
    expect(store.getState().customQuestions[0]).toMatchObject({
      kind: "graph",
      graph: { rows: [{ name: "táo", count: 3, image: "apple" }, { name: "chuối", count: 2, image: "banana" }, { name: "nho", count: 5, image: "grapes" }] },
    });
  });

  it("writes a tone-mark question: type the word with its mark, its picture comes by itself", async () => {
    const store = await renderApp("#/parent", withChild());
    await enterStudio();
    fireEvent.click(await screen.findByRole("radio", { name: /Đặt dấu thanh/ }));
    fireEvent.change(screen.getByLabelText("Tiếng (có dấu):"), { target: { value: "hoà bình" } });
    expect(screen.getByText(/Gõ một tiếng có dấu đặt đúng chỗ/)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Tiếng (có dấu):"), { target: { value: "cá" } });
    expect(screen.getByTestId("tone-word")).toHaveTextContent("ca");
    fireEvent.click(screen.getByRole("button", { name: "Thêm câu hỏi" }));
    await waitFor(() => expect(store.getState().customQuestions).toHaveLength(1));
    expect(store.getState().customQuestions[0]).toMatchObject({ kind: "tone", image: "fish", tone: { word: "cá" } });
  });

  it("writes a put-it-in-its-place question: the thing (its picture comes by itself), the spot and the furniture", async () => {
    const store = await renderApp("#/parent", withChild());
    await enterStudio();
    fireEvent.click(await screen.findByRole("radio", { name: /Đặt đồ vật/ }));
    fireEvent.change(screen.getByLabelText("Đồ vật:"), { target: { value: "con mèo" } });
    fireEvent.click(screen.getByRole("radio", { name: "dưới" }));
    fireEvent.click(screen.getByRole("radio", { name: "cái hộp" }));
    // Hộp không có "dưới": chọn lại chỗ đầu tiên hộp có.
    expect(screen.queryByRole("radio", { name: "dưới" })).toBeNull();
    expect(screen.getByRole("radio", { name: "trong" })).toBeChecked();
    expect(document.querySelector(".studio-build-preview .place-it")).not.toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Thêm câu hỏi" }));
    await waitFor(() => expect(store.getState().customQuestions).toHaveLength(1));
    expect(store.getState().customQuestions[0]).toMatchObject({ kind: "place", image: "cat", place: { name: "con mèo", place: "box", where: "in" } });
  });

  it("writes a lab question: the kind of lab, the thing (its picture comes by itself) and the answer", async () => {
    const store = await renderApp("#/parent", withChild());
    await enterStudio();
    fireEvent.click(await screen.findByRole("radio", { name: /Thí nghiệm/ }));
    fireEvent.click(screen.getByRole("radio", { name: "Nam châm hút" }));
    fireEvent.change(screen.getByLabelText("Tên vật:"), { target: { value: "con ốc sắt" } });
    fireEvent.click(screen.getByRole("radio", { name: "bị hút" }));
    expect(document.querySelector(".studio-build-preview .mlab")).not.toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Thêm câu hỏi" }));
    await waitFor(() => expect(store.getState().customQuestions).toHaveLength(1));
    expect(store.getState().customQuestions[0]).toMatchObject({ kind: "lab", image: "nail", lab: { lab: "magnet", name: "con ốc sắt", yes: true } });
  });

  it("writes a touch-your-body question: tap part names in order, in English if ticked", async () => {
    const store = await renderApp("#/parent", withChild());
    await enterStudio();
    fireEvent.click(await screen.findByRole("radio", { name: /Cơ thể em/ }));
    const parts = screen.getByRole("group", { name: "Các bộ phận cơ thể" });
    // Mặc định: mũi, tai. Bỏ tai, thêm đầu gối.
    fireEvent.click(within(parts).getByRole("button", { name: /cái tai/ }));
    fireEvent.click(within(parts).getByRole("button", { name: /đầu gối/ }));
    fireEvent.click(screen.getByRole("checkbox", { name: /tiếng Anh/ }));
    expect(within(parts).getByRole("button", { name: /knee/ })).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(screen.getByRole("button", { name: "Thêm câu hỏi" }));
    await waitFor(() => expect(store.getState().customQuestions).toHaveLength(1));
    expect(store.getState().customQuestions[0]).toMatchObject({ kind: "body", lang: "en-US", body: { parts: ["nose", "knee"] } });
  });

  it("writes a hundred-chart question: a range, then find a number or count on", async () => {
    const store = await renderApp("#/parent", withChild());
    await enterStudio();
    fireEvent.click(await screen.findByRole("radio", { name: /Bảng số/ }));
    fireEvent.change(screen.getByLabelText("Bảng bắt đầu từ:"), { target: { value: "41" } });
    fireEvent.change(screen.getByLabelText("Số cần tìm:"), { target: { value: "99" } });
    expect(screen.getByText(/phải nằm trong bảng/)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Số cần tìm:"), { target: { value: "57" } });
    expect(document.querySelectorAll(".studio-build-preview .hc-gap")).toHaveLength(5);
    fireEvent.click(screen.getByRole("radio", { name: "Tô các số đếm thêm" }));
    fireEvent.change(screen.getByLabelText("Đếm thêm:"), { target: { value: "5" } });
    fireEvent.click(screen.getByRole("button", { name: "Thêm câu hỏi" }));
    await waitFor(() => expect(store.getState().customQuestions).toHaveLength(1));
    expect(store.getState().customQuestions[0]).toMatchObject({ kind: "chart", chart: { from: 41, rows: 3, skip: { start: 45, step: 5 } } });
  });

  it("draws a safe-way map: pick a pen, tap squares, move home and school", async () => {
    const store = await renderApp("#/parent", withChild());
    await enterStudio();
    fireEvent.click(await screen.findByRole("radio", { name: /Đường an toàn/ }));
    // Bản đồ mặc định: vỉa hè / lòng đường có vạch kẻ ở cột 2 / vỉa hè. Lấp vạch kẻ thì không còn lối an toàn.
    fireEvent.click(screen.getByRole("radio", { name: /Lòng đường/ }));
    fireEvent.click(screen.getByRole("button", { name: "Hàng 2, cột 2: vạch kẻ đường" }));
    expect(screen.getByText(/một lối an toàn/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("radio", { name: /Vạch kẻ đường/ }));
    fireEvent.click(screen.getByRole("button", { name: "Hàng 2, cột 4: lòng đường" }));
    fireEvent.click(screen.getByRole("radio", { name: /Trường/ }));
    fireEvent.click(screen.getByRole("button", { name: "Hàng 3, cột 1: vỉa hè" }));
    fireEvent.click(screen.getByRole("button", { name: "Thêm câu hỏi" }));
    await waitFor(() => expect(store.getState().customQuestions).toHaveLength(1));
    expect(store.getState().customQuestions[0]).toMatchObject({ kind: "path", path: { rows: ["....", "RRRZ", "...."], start: [0, 0], goal: [2, 0] } });
  });

  it("stretches a road when the map gets wider", async () => {
    await renderApp("#/parent", withChild());
    await enterStudio();
    fireEvent.click(await screen.findByRole("radio", { name: /Đường an toàn/ }));
    fireEvent.change(screen.getByLabelText("Số cột:"), { target: { value: "5" } });
    expect(screen.getByRole("button", { name: "Hàng 2, cột 5: lòng đường" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Hàng 1, cột 5: vỉa hè" })).toBeInTheDocument();
  });

  it("writes a shape-building question: pick the picture and the spare pieces, and try it", async () => {
    const store = await renderApp("#/parent", withChild());
    await enterStudio();
    fireEvent.click(await screen.findByRole("radio", { name: /Ghép hình/ }));
    fireEvent.change(screen.getByLabelText("Bức hình (số mảnh):"), { target: { value: "tên lửa" } });
    fireEvent.change(screen.getByLabelText("Mảnh thừa:"), { target: { value: "2" } });
    expect(document.querySelectorAll(".studio-build-preview .sb-piece")).toHaveLength(7);
    fireEvent.click(screen.getByRole("button", { name: "Thêm câu hỏi" }));
    await screen.findByText(/thành tên lửa/);
    expect(store.getState().customQuestions[0]).toMatchObject({ kind: "build", build: { picture: "tên lửa", spares: 2 } });
  });

  it("writes a balance question: how heavy the thing is, the weights, and a scale to try", async () => {
    const store = await renderApp("#/parent", withChild());
    await enterStudio();
    fireEvent.click(await screen.findByRole("radio", { name: /Cân đĩa/ }));
    expect(document.querySelector(".studio-balance-preview .balance-scale")).not.toBeNull();
    fireEvent.change(screen.getByLabelText("Vật nặng:"), { target: { value: "9" } });
    fireEvent.change(screen.getByLabelText(/Các quả cân/), { target: { value: "2, 4" } });
    expect(screen.getByText(/cộng lại được đúng bằng khối lượng/)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/Các quả cân/), { target: { value: "2, 4, 5" } });
    fireEvent.click(screen.getByRole("button", { name: "Thêm câu hỏi" }));
    await screen.findByText(/Vật nặng 9 kg/);
    expect(store.getState().customQuestions[0]).toMatchObject({ kind: "balance", balance: { mass: 9, unit: "kg", weights: [2, 4, 5] } });
  });

  it("writes a pick-them-all question: the right cards, the wrong ones, and a playable preview", async () => {
    const store = await renderApp("#/parent", withChild());
    await enterStudio();
    fireEvent.click(await screen.findByRole("radio", { name: /Chọn hết/ }));
    fireEvent.change(screen.getByLabelText(/Các thẻ ĐÚNG/), { target: { value: "2, 4, 6" } });
    fireEvent.change(screen.getByLabelText(/Các thẻ SAI/), { target: { value: "3, 5" } });
    expect(document.querySelectorAll(".studio-pick-preview .pick-card")).toHaveLength(5);
    fireEvent.click(screen.getByRole("button", { name: "Thêm câu hỏi" }));
    await screen.findByText("Chạm vào TẤT CẢ thẻ đúng, rồi bấm Xong.");
    expect(store.getState().customQuestions[0]).toMatchObject({ kind: "pick", pick: { right: ["2", "4", "6"], wrong: ["3", "5"] } });
  });

  it("writes a paying question: a price, the notes in the wallet, and a picture of what is bought", async () => {
    const store = await renderApp("#/parent", withChild());
    await enterStudio();
    fireEvent.click(await screen.findByRole("radio", { name: /Trả tiền/ }));
    expect(document.querySelector(".studio-money-way")).toHaveTextContent("Một cách trả: 5.000 + 2.000 = 7.000 đồng.");
    fireEvent.change(screen.getByLabelText("Giá (đồng)"), { target: { value: "4500" } });
    expect(document.querySelector(".studio-money-way")).toHaveTextContent(/2–6 loại tờ tiền/);
    fireEvent.click(screen.getByRole("button", { name: "Chọn ví hợp giá" }));
    expect(screen.getByRole("checkbox", { name: "500 đồng" })).toBeChecked();
    expect(document.querySelector(".studio-money-way")).toHaveTextContent("2.000 + 2.000 + 500 = 4.500 đồng");
    fireEvent.click(screen.getByRole("checkbox", { name: "500 đồng" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "500 đồng" }));
    fireEvent.click(screen.getByRole("button", { name: "viên kẹo" }));
    fireEvent.click(screen.getByRole("button", { name: "Thêm câu hỏi" }));
    await screen.findByText("Chạm vào tờ tiền để trả đúng 4.500 đồng nhé!");
    expect(store.getState().customQuestions[0]).toMatchObject({ kind: "money", image: "candy", money: { price: 4500, notes: [500, 1000, 2000, 5000, 10000] } });
  });

  it("lets a grown-up write every kind of question into a named set until it opens on Đảo Của Em", async () => {
    const store = await renderApp("#/parent", withChild());
    await enterStudio();
    fireEvent.click(await screen.findByRole("button", { name: "Tạo bộ đề mới" }));
    fireEvent.change(screen.getByLabelText("Tên bộ đề mới"), { target: { value: "Toán lớp 1" } });
    fireEvent.click(screen.getByRole("button", { name: "Tạo" }));
    expect(await screen.findByText(/Bộ “Toán lớp 1” có 0 câu/)).toBeInTheDocument();

    // Trắc nghiệm, có hình
    fireEvent.change(screen.getByLabelText("Câu hỏi"), { target: { value: "Con nào kêu meo meo?" } });
    fireEvent.change(screen.getByLabelText(/Đáp án đúng/), { target: { value: "Con mèo" } });
    fireEvent.change(screen.getByLabelText(/Đáp án sai 1/), { target: { value: "Con chó" } });
    fireEvent.click(screen.getByRole("button", { name: "con mèo" }));
    fireEvent.click(screen.getByRole("button", { name: "Thêm câu hỏi" }));
    await screen.findByText("Con nào kêu meo meo?");

    // Đúng / Sai
    fireEvent.click(screen.getByRole("radio", { name: /Đúng \/ Sai/ }));
    fireEvent.change(screen.getByLabelText("Câu hỏi"), { target: { value: "Cá sống dưới nước." } });
    fireEvent.click(screen.getByRole("radio", { name: "Câu này đúng" }));
    fireEvent.click(screen.getByRole("button", { name: "Thêm câu hỏi" }));
    await screen.findByText("Cá sống dưới nước.");

    // Điền số
    fireEvent.click(screen.getByRole("radio", { name: /Điền số/ }));
    fireEvent.change(screen.getByLabelText("Câu hỏi"), { target: { value: "5 + 7 = ?" } });
    fireEvent.change(screen.getByLabelText("Đáp số"), { target: { value: "12" } });
    fireEvent.click(screen.getByRole("button", { name: "Thêm câu hỏi" }));
    await screen.findByText("5 + 7 = ?");

    // Sắp xếp
    fireEvent.click(screen.getByRole("radio", { name: /Sắp xếp/ }));
    fireEvent.change(screen.getByLabelText("Câu hỏi"), { target: { value: "Xếp từ bé đến lớn" } });
    ["1", "5", "9"].forEach((v, i) => fireEvent.change(screen.getByLabelText(`Bước ${i + 1}`), { target: { value: v } }));
    fireEvent.click(screen.getByRole("button", { name: "Thêm câu hỏi" }));
    await screen.findByText("Xếp từ bé đến lớn");

    // Nối cặp
    fireEvent.click(screen.getByRole("radio", { name: /Nối cặp/ }));
    fireEvent.change(screen.getByLabelText("Câu hỏi"), { target: { value: "Nối số với chữ" } });
    fireEvent.change(screen.getByLabelText("Cặp 1 — bên trái"), { target: { value: "1" } });
    fireEvent.change(screen.getByLabelText("Cặp 1 — bên phải"), { target: { value: "một" } });
    fireEvent.change(screen.getByLabelText("Cặp 2 — bên trái"), { target: { value: "2" } });
    fireEvent.change(screen.getByLabelText("Cặp 2 — bên phải"), { target: { value: "hai" } });
    fireEvent.click(screen.getByRole("button", { name: "Thêm câu hỏi" }));
    await screen.findByText("Nối số với chữ");

    expect(screen.getByText(/Bộ “Toán lớp 1” có 5 câu\. Cần ít nhất 6 câu/)).toBeInTheDocument();

    // Dán nhiều câu
    fireEvent.click(screen.getByText("Dán nhiều câu một lần (từ Word, Excel…)"));
    fireEvent.change(screen.getByLabelText("Các câu hỏi, mỗi dòng một câu"), { target: { value: "2 + 2 = ? | = 4\nchỉ có câu hỏi" } });
    expect(screen.getByText(/Đọc được 1 câu/)).toBeInTheDocument();
    expect(screen.getByText(/Dòng chưa đọc được: 2/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Thêm 1 câu" }));
    expect(await screen.findByText(/Bộ “Toán lớp 1” đang mở trên Đảo Của Em với 6 câu/)).toBeInTheDocument();

    // Xếp vào nhóm
    fireEvent.click(screen.getByRole("radio", { name: /Xếp vào nhóm/ }));
    fireEvent.change(screen.getByLabelText("Câu hỏi"), { target: { value: "Số chẵn hay số lẻ?" } });
    fireEvent.change(screen.getByLabelText("Tên nhóm 1"), { target: { value: "Chẵn" } });
    fireEvent.change(screen.getByLabelText("Các thẻ của nhóm 1"), { target: { value: "2, 4" } });
    fireEvent.change(screen.getByLabelText("Tên nhóm 2"), { target: { value: "Lẻ" } });
    expect(screen.getByText(/Cần 2–3 nhóm có tên/)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Các thẻ của nhóm 2"), { target: { value: "1, 3; 5" } });
    expect(screen.queryByText(/Cần 2–3 nhóm có tên/)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Thêm câu hỏi" }));
    expect(await screen.findByText(/Bộ “Toán lớp 1” đang mở trên Đảo Của Em với 7 câu/)).toBeInTheDocument();

    const qs = store.getState().customQuestions;
    expect(qs.map((q) => q.kind)).toEqual(["choice", "truefalse", "number", "order", "pairs", "number", "groups"]);
    expect(qs[6].groups).toEqual([{ name: "Chẵn", items: ["2", "4"] }, { name: "Lẻ", items: ["1", "3", "5"] }]);
    expect(qs.every((q) => q.setName === "Toán lớp 1" && q.setId === qs[0].setId)).toBe(true);
    expect(qs[0]).toMatchObject({ answers: ["Con mèo", "Con chó"], image: "cat" });
    expect(qs[1].answers).toEqual(["Đúng"]);
    expect(qs[4].pairs).toEqual([{ left: "1", right: "một" }, { left: "2", right: "hai" }]);
  });

  it("edits, previews, deletes, prints and shares questions; sample sets get a grown-up started", async () => {
    const store = await renderApp("#/parent", withChild());
    await enterStudio();
    fireEvent.click(await screen.findByRole("button", { name: /Dùng bộ mẫu “Thế giới quanh em”/ }));
    expect(await screen.findByText(/đang mở trên Đảo Của Em với 40 câu/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Sửa câu: Một tuần có mấy ngày?" }));
    expect(screen.getByLabelText("Đáp số")).toHaveValue("7");
    fireEvent.change(screen.getByLabelText("Câu hỏi"), { target: { value: "Một tuần có bao nhiêu ngày?" } });
    fireEvent.click(screen.getByRole("button", { name: "Lưu thay đổi" }));
    expect(await screen.findByText("Một tuần có bao nhiêu ngày?")).toBeInTheDocument();
    expect(store.getState().customQuestions).toHaveLength(40);

    fireEvent.click(screen.getByRole("button", { name: "Chơi thử: Con vật nào biết bay?" }));
    const preview = await screen.findByRole("dialog", { name: "Chơi thử" });
    expect(within(preview).getByText("Con vật nào biết bay?")).toBeInTheDocument();
    fireEvent.click(within(preview).getByRole("button", { name: /Con chim/ }));
    expect(await within(preview).findByText("Đúng rồi!")).toBeInTheDocument();
    fireEvent.click(within(preview).getByRole("button", { name: "Đóng" }));

    fireEvent.click(screen.getByRole("button", { name: "In phiếu bài tập" }));
    const sheet = await screen.findByRole("dialog", { name: "Phiếu bài tập" });
    expect(within(sheet).getByText("Thế giới quanh em")).toBeInTheDocument();
    expect(within(sheet).getAllByText(/Mặt Trời mọc vào ban đêm/).length).toBeGreaterThan(0);
    expect(within(sheet).getByRole("region", { name: "Đáp án" })).toHaveTextContent("Thức dậy → Đánh răng → Ăn sáng → Đi học");
    expect(within(sheet).getByRole("region", { name: "Đáp án" })).toHaveTextContent("Dưới nước: Con cá, Con cua | Trên cạn: Con mèo, Con gà, Con chó");
    expect(within(sheet).getByText("Viết mỗi từ vào đúng nhóm:")).toBeInTheDocument();
    expect(within(sheet).getByRole("img", { name: "Nhiệt kế: từ 0 đến 50 độ C, mỗi vạch nhỏ 1 độ" })).toBeInTheDocument();
    expect(within(sheet).getByRole("region", { name: "Đáp án" })).toHaveTextContent("33 °C");
    expect(within(sheet).getByRole("region", { name: "Đáp án" })).toHaveTextContent("6 cm");
    expect(within(sheet).getByText("Vẽ kim cho đồng hồ chỉ 6 giờ 30 phút.")).toBeInTheDocument();
    expect(within(sheet).getByRole("region", { name: "Đáp án" })).toHaveTextContent("6 giờ 30 phút");
    expect(within(sheet).getByText("Khoanh các tờ tiền để trả đúng 8.000 đồng.")).toBeInTheDocument();
    expect(within(sheet).getByText(/Có tất cả:/)).toBeInTheDocument();
    expect(within(sheet).getByRole("region", { name: "Đáp án" })).toHaveTextContent("8.000 đồng");
    expect(within(sheet).getByText("Vẽ mũi tên chỉ vào vạch số 7.")).toBeInTheDocument();
    fireEvent.click(within(sheet).getByRole("button", { name: "Quay lại" }));

    fireEvent.click(screen.getByRole("button", { name: "Xóa câu: Con mèo có mấy chân?" }));
    expect(await screen.findByText(/với 39 câu/)).toBeInTheDocument();

    const file = new File([exportQuestions([{ id: "new", prompt: "Câu nhập?", answers: ["A", "B"] }])], "bo.json", { type: "application/json" });
    fireEvent.change(screen.getByLabelText(/Nhập file/), { target: { files: [file] } });
    expect(await screen.findByText("Đã nhập thêm 1 câu.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Bộ câu hỏi của bố mẹ/ }));
    expect(await screen.findByText("Câu nhập?")).toBeInTheDocument();
  });
});

describe("home practice tips", () => {
  it("pairs each common mistake with a 5-minute activity to try at home", async () => {
    const repo = new MemoryRepo();
    const store = createGameStore(repo, { persistent: true });
    await store.getState().loadProfiles();
    await store.getState().createProfile({ name: "Na", age: 8, species: "rong-lua" });
    const id = store.getState().profile!.id;
    await repo.saveProgress({ ...(await repo.getProgress(id)), errorTags: { "physics.moon-glows": 3 } });
    window.location.hash = "#/parent";
    render(
      <GameProvider store={store}>
        <App />
      </GameProvider>,
    );
    await enterAdult();
    expect(await screen.findByText(/Nghĩ rằng mặt trăng tự phát sáng/)).toBeInTheDocument();
    expect(screen.getByText("Cùng con thử ở nhà (5 phút):")).toBeInTheDocument();
    expect(screen.getByText(/dùng đèn pin chiếu vào quả bóng/)).toBeInTheDocument();
  });
});

describe("class overview", () => {
  it("shows every child in one table for teachers, downloads a CSV, and opens a child's report", async () => {
    await renderApp("#/parent", async (s) => {
      await s.getState().createProfile({ name: "An", age: 6, species: "cu-meo" });
      await s.getState().createProfile({ name: "Bình", age: 8, species: "cao-nho" });
    });
    await enterAdult("teacher");
    const table = await screen.findByRole("table", { name: "Tổng quan lớp" });
    expect(within(table).getByText("An")).toBeInTheDocument();
    expect(within(table).getByText("Bình")).toBeInTheDocument();
    expect(screen.getByRole("complementary", { name: "Cả lớp tuần này" })).toHaveTextContent("0/2 bạn đã vào học tuần này.");
    const created: Blob[] = [];
    const origCreate = URL.createObjectURL;
    URL.createObjectURL = (b: Blob) => {
      created.push(b);
      return "blob:x";
    };
    URL.revokeObjectURL = () => {};
    fireEvent.click(screen.getByRole("button", { name: /Tải về Excel/ }));
    expect(created).toHaveLength(1);
    expect(await created[0].text()).toContain("Bình");
    URL.createObjectURL = origCreate;
    fireEvent.click(within(table).getByRole("button", { name: "Bình" }));
    expect(await screen.findByRole("heading", { name: "Bình" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Về lớp/ }));
    expect(await screen.findByRole("table", { name: "Tổng quan lớp" })).toBeInTheDocument();
  });
});

describe("assigning work", () => {

  it("lets a grown-up assign a region with a note; the companion suggests it and the island gets a pin", async () => {
    await renderApp("#/parent", withChild(6));
    await enterAdult();
    fireEvent.click(await screen.findByRole("tab", { name: "Bài tập" }));
    const form = await screen.findByRole("form", { name: "Giao bài" });
    fireEvent.change(within(form).getByLabelText(/Vùng được giao/), { target: { value: "cho-cang" } });
    fireEvent.change(within(form).getByLabelText(/Lời nhắn/), { target: { value: "Cố lên nhé!" } });
    fireEvent.click(within(form).getByRole("button", { name: "Giao bài" }));
    expect(await within(form).findByRole("status")).toHaveTextContent("Đã lưu!");
    expect(within(form).getByText(/Đang làm: Chợ Cảng — 0\/5 chặng/)).toBeInTheDocument();

    window.location.hash = "#/map";
    expect(await screen.findByText(/Có bài được giao nè: Chợ Cảng/)).toBeInTheDocument();
    expect(screen.getByText(/Cố lên nhé!/)).toBeInTheDocument();
    expect(screen.getByText("Bài được giao")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Đi thôi/ }));
    await waitFor(() => expect(window.location.hash).toBe("#/play/cho-cang/cho-cang.lesson"));
  });

  it("assigns a region to the whole class, skipping children whose band does not have it", async () => {
    const store = await renderApp("#/parent", async (s) => {
      await s.getState().createProfile({ name: "An", age: 6, species: "cu-meo" });
      await s.getState().createProfile({ name: "Bình", age: 4, species: "cao-nho" });
    });
    await enterAdult("teacher");
    await screen.findByRole("table", { name: "Tổng quan lớp" });
    fireEvent.change(screen.getByLabelText(/Giao cho cả lớp:/), { target: { value: "nui-nhan-chia" } });
    fireEvent.click(screen.getByRole("button", { name: "Giao cho cả lớp" }));
    expect(await screen.findByText(/Đã giao cho 1 bạn\. 1 bạn ở dải tuổi không có vùng này/)).toBeInTheDocument();
    const table = screen.getByRole("table", { name: "Tổng quan lớp" });
    expect(within(table).getByText(/Núi Nhân Chia/)).toBeInTheDocument();
    const [an, binh] = ["An", "Bình"].map((n) => store.getState().profiles.find((p) => p.name === n)!.id);
    expect((await store.getState().getReport(an!))!.settings.assignedRegion).toBe("nui-nhan-chia");
    const results = await screen.findByRole("table", { name: "Kết quả Núi Nhân Chia" });
    expect(within(results).getByText("An")).toBeInTheDocument();
    expect(within(results).queryByText("Bình")).toBeNull();
    const created: Blob[] = [];
    const origCreate = URL.createObjectURL;
    URL.createObjectURL = (b: Blob) => {
      created.push(b);
      return "blob:x";
    };
    URL.revokeObjectURL = () => {};
    fireEvent.click(screen.getByRole("button", { name: "Tải bảng này (Excel)" }));
    URL.createObjectURL = origCreate;
    expect(await created[0]!.text()).toContain("An,");
    expect((await store.getState().getReport(binh!))!.settings.assignedRegion ?? null).toBeNull();
  });
});

describe("sky by the clock", () => {
  it("turns the map to night with stars, and the companion suggests going to bed early", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 11, 18, 21, 0));
    try {
      const { container } = await renderAppWithContainer("#/map", withChild(6));
      expect(await screen.findByText(/đi ngủ sớm nhé/)).toBeInTheDocument();
      expect(container.querySelector(".map-screen")).toHaveAttribute("data-daypart", "night");
      expect(container.querySelectorAll(".sky-star").length).toBeGreaterThan(5);
    } finally {
      vi.useRealTimers();
    }
  });
});

describe("parent guide", () => {
  it("explains what the parent corner offers and can be hidden for good", async () => {
    localStorage.removeItem("qdtt-parent-guide");
    await renderApp("#/parent", withChild(6));
    await enterAdult();
    const guide = await screen.findByRole("complementary", { name: "Góc phụ huynh có gì?" });
    expect(within(guide).getByText(/Phiếu luyện tập/)).toBeInTheDocument();
    fireEvent.click(within(guide).getByRole("button", { name: "Đã hiểu, ẩn đi" }));
    expect(screen.queryByRole("complementary", { name: "Góc phụ huynh có gì?" })).toBeNull();
    expect(localStorage.getItem("qdtt-parent-guide")).toBe("1");
  });
});

describe("printable worksheet", () => {
  it("prints 12 written sums at the child's level with an answer key, and can make another one", async () => {
    await renderApp("#/parent", withChild(7));
    await enterAdult();
    fireEvent.click(await screen.findByRole("tab", { name: "Bài tập" }));
    fireEvent.click(await screen.findByRole("button", { name: "In phiếu luyện tập" }));
    const sheet = screen.getByRole("article", { name: "Phiếu luyện tập" });
    const list = within(sheet).getAllByRole("list")[0]!;
    const first = within(list).getAllByRole("listitem");
    expect(first).toHaveLength(12);
    expect(within(sheet).getByRole("region", { name: /Đáp án/ })).toBeInTheDocument();
    const before = first.map((li) => li.textContent).join("|");
    fireEvent.click(screen.getByRole("button", { name: "Đổi đề khác" }));
    const after = within(within(screen.getByRole("article", { name: "Phiếu luyện tập" })).getAllByRole("list")[0]!).getAllByRole("listitem").map((li) => li.textContent).join("|");
    expect(after).not.toBe(before);
    fireEvent.change(screen.getByLabelText(/Kỹ năng:/), { target: { value: "math.mul" } });
    expect(within(screen.getByRole("article", { name: "Phiếu luyện tập" })).getAllByText(/×/).length).toBeGreaterThan(5);
    fireEvent.change(screen.getByLabelText(/Kỹ năng:/), { target: { value: "math.compare" } });
    const lines = within(screen.getByRole("article", { name: "Phiếu luyện tập" }));
    expect(lines.getByText("Viết số còn thiếu vào ô trống dưới mỗi tia số.")).toBeInTheDocument();
    expect(lines.getAllByRole("listitem", { name: /^Tia số từ/ })).toHaveLength(6);
    expect(document.querySelectorAll(".ws-line .nl-blank")).toHaveLength(6);
  });
});

describe("printable tracing sheet", () => {
  it("prints a row per chosen letter: one solid letter to copy, then dotted ones to trace", async () => {
    await renderApp("#/parent", withChild(5));
    await enterAdult();
    fireEvent.click(await screen.findByRole("tab", { name: "Bài tập" }));
    fireEvent.click(await screen.findByRole("button", { name: "In vở tập tô" }));
    const sheet = () => screen.getByRole("article", { name: "Vở tập tô" });
    const rows = () => within(sheet()).getAllByRole("listitem");
    expect(rows()).toHaveLength(6);
    expect(rows()[0]!.querySelectorAll('[data-glyph="solid"]')).toHaveLength(1);
    expect(rows()[0]!.querySelectorAll('[data-glyph="dotted"]').length).toBeGreaterThanOrEqual(5);
    fireEvent.click(screen.getByRole("button", { name: "đ" }));
    expect(screen.getByRole("button", { name: "đ" })).toHaveAttribute("aria-pressed", "true");
    expect(rows()).toHaveLength(7);
    expect(within(rows()[6]!).getByRole("img", { name: "Chữ đ" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "o" }));
    expect(rows()).toHaveLength(6);
    // Chữ tiếng Anh không có trong tiếng Việt cũng in được.
    fireEvent.click(screen.getByRole("button", { name: "W" }));
    expect(within(rows()[6]!).getByRole("img", { name: "Chữ W" })).toBeInTheDocument();
  });

  it("is offered only to children still learning their letters", async () => {
    await renderApp("#/parent", withChild(9));
    await enterAdult();
    fireEvent.click(await screen.findByRole("tab", { name: "Bài tập" }));
    await screen.findByRole("button", { name: "In phiếu luyện tập" });
    expect(screen.queryByRole("button", { name: "In vở tập tô" })).toBeNull();
  });
});

describe("certificate", () => {
  async function withConquered(hash: string) {
    const repo = new MemoryRepo();
    const store = createGameStore(repo, { persistent: true });
    await store.getState().loadProfiles();
    await store.getState().createProfile({ name: "Na", age: 6, species: "tho-ngoc" });
    const id = store.getState().profile!.id;
    const nodes = Object.fromEntries(
      ["lesson", "practice-1", "practice-2", "practice-3", "challenge"].map((n) => [`rung-cong-tru.${n}`, { completed: true, stars: 3 as const }]),
    );
    await repo.saveProgress({ ...(await repo.getProgress(id)), nodes });
    await store.getState().selectProfile(id);
    window.location.hash = hash;
    render(
      <GameProvider store={store}>
        <App />
      </GameProvider>,
    );
  }

  it("opens a printable certificate from a conquered region", async () => {
    await withConquered("#/region/rung-cong-tru");
    fireEvent.click(await screen.findByRole("button", { name: /Giấy khen của em/ }));
    const cert = await screen.findByRole("article", { name: "Giấy khen" });
    expect(within(cert).getByText("Na")).toBeInTheDocument();
    expect(within(cert).getByText(/thắp sáng Hải Đăng Rừng Cộng Trừ/)).toBeInTheDocument();
    expect(within(cert).getByLabelText("15 trên 15 sao")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "In giấy khen" })).toBeInTheDocument();
  });

  it("is not available for a region that is not conquered yet", async () => {
    await withConquered("#/certificate/bai-hinh-khoi");
    await waitFor(() => expect(window.location.hash).toBe("#/map"));
  });
});

describe("Đảo Của Em", () => {
  it("appears on the map and plays the parent's questions", async () => {
    await renderApp("#/map", async (store) => {
      await withChild()(store);
      await store
        .getState()
        .saveCustomQuestions([1, 2, 3, 4, 5, 6].map((n) => ({ id: `q${n}`, prompt: `Câu của mẹ ${n}?`, answers: ["Đúng", "Sai"] })));
    });
    fireEvent.click(await screen.findByRole("button", { name: /Đảo Của Em/ }));
    fireEvent.click(await screen.findByRole("button", { name: "Luyện tập 1" }));
    expect(await screen.findByText(/Câu của mẹ \d\?/)).toBeInTheDocument();
    await resetCustomIsland();
  });
});

describe("storage warning", () => {
  it("warns when progress cannot be saved", async () => {
    await renderApp("#/", undefined, false);
    expect(screen.getByText(/không lưu được tiến trình/)).toBeInTheDocument();
  });
});

describe("profile list", () => {
  it("opens the map after choosing a child", async () => {
    await renderApp("#/", withChild());
    fireEvent.click(await screen.findByRole("button", { name: /Na/ }));
    await waitFor(() => expect(screen.getByText("Đảo Số Học")).toBeInTheDocument());
  });
});

describe("grown-up roles", () => {
  it("asks parent or teacher once, remembers it, and shows each role its own sections", async () => {
    await renderApp("#/parent", withChild(6));
    await enterAdult("teacher");
    expect(await screen.findByRole("heading", { name: "Góc giáo viên" })).toBeInTheDocument();
    const nav = screen.getByRole("tablist", { name: "Mục" });
    expect(within(nav).getAllByRole("tab").map((t) => t.textContent?.trim())).toEqual(["Lớp học", "Soạn bài", "Tài khoản"]);
    expect(screen.getByRole("complementary", { name: "Góc giáo viên có gì?" })).toBeInTheDocument();
    expect(localStorage.getItem("qdtt-adult-role")).toBe("teacher");

    fireEvent.click(screen.getByRole("button", { name: "Đổi vai trò" }));
    fireEvent.click(await screen.findByRole("button", { name: /Tôi là phụ huynh/ }));
    expect(await screen.findByRole("heading", { name: "Góc phụ huynh" })).toBeInTheDocument();
    expect(within(screen.getByRole("tablist", { name: "Mục" })).getAllByRole("tab").map((t) => t.textContent?.trim())).toEqual([
      "Các con",
      "Soạn bài",
      "Tài khoản",
    ]);
  });

  it("lets a parent add a child right here, without the egg-hatching flow", async () => {
    const store = await renderApp("#/parent");
    await enterAdult();
    expect(await screen.findByText(/Chưa có bé nào/)).toBeInTheDocument();
    const form = screen.getByRole("form", { name: "Thêm con" });
    fireEvent.change(within(form).getByLabelText("Tên của bé"), { target: { value: "Bi" } });
    fireEvent.change(within(form).getByLabelText("Tuổi"), { target: { value: "8" } });
    fireEvent.click(within(form).getByRole("button", { name: "Thêm" }));
    expect(await screen.findByText(/Đã thêm Bi!/)).toBeInTheDocument();
    expect(await screen.findByRole("tab", { name: "Bi", selected: true })).toBeInTheDocument();
    expect(store.getState().profiles[0]).toMatchObject({ name: "Bi", age: 8, tier: "tan" });
    expect(store.getState().profile).toBeNull();
  });

  it("lets a teacher paste the whole class list, skipping names already on this device", async () => {
    const store = await renderApp("#/parent", async (s) => {
      await s.getState().createProfile({ name: "An", age: 6, species: "cu-meo" });
    });
    await enterAdult("teacher");
    fireEvent.click(await screen.findByText("Thêm học sinh"));
    fireEvent.change(screen.getByLabelText("Tên học sinh, mỗi dòng một bạn"), { target: { value: "1. An\n2. Bình\n3. Chi\n\nbình" } });
    fireEvent.change(screen.getByLabelText(/Lớp/), { target: { value: "7" } });
    fireEvent.click(screen.getByRole("button", { name: "Thêm 2 học sinh" }));
    expect(await screen.findByText(/Đã thêm 2 bạn\..*Bỏ qua 1 tên đã có\./)).toBeInTheDocument();
    expect(store.getState().profiles.map((p) => [p.name, p.age])).toEqual([
      ["An", 6],
      ["Bình", 7],
      ["Chi", 7],
    ]);
    const table = await screen.findByRole("table", { name: "Tổng quan lớp" });
    expect(within(table).getByText("Chi")).toBeInTheDocument();
  });
});

describe("backup by file", () => {
  it("downloads everything as a file and restores it on another device", async () => {
    const source = createGameStore(new MemoryRepo(), { persistent: true });
    await source.getState().loadProfiles();
    await source.getState().createProfile({ name: "Na", age: 6, species: "cu-meo" });
    const text = JSON.stringify(await source.getState().exportData());

    const store = await renderApp("#/parent");
    await enterAdult();
    fireEvent.click(await screen.findByRole("tab", { name: /Tài khoản/ }));
    const created: Blob[] = [];
    const origCreate = URL.createObjectURL;
    URL.createObjectURL = (b: Blob) => {
      created.push(b);
      return "blob:x";
    };
    URL.revokeObjectURL = () => {};
    fireEvent.click(await screen.findByRole("button", { name: /Tải file sao lưu/ }));
    await waitFor(() => expect(created).toHaveLength(1));
    expect(await created[0]!.text()).toContain('"format":"qdtt-backup"');
    URL.createObjectURL = origCreate;

    fireEvent.change(screen.getByLabelText(/Khôi phục từ file/), { target: { files: [new File([text], "sao-luu.json")] } });
    expect(await screen.findByText("Đã khôi phục: thêm 1 hồ sơ, gộp 0 hồ sơ, 0 câu hỏi mới.")).toBeInTheDocument();
    expect(store.getState().profiles.map((p) => p.name)).toEqual(["Na"]);
    fireEvent.change(screen.getByLabelText(/Khôi phục từ file/), { target: { files: [new File(["{}"], "x.json")] } });
    expect(await screen.findByText(/không phải file sao lưu/)).toBeInTheDocument();
  });
});

describe("class worksheets", () => {
  it("prints one worksheet per student at their own level, with the whole class's answers at the end", async () => {
    await renderApp("#/parent", async (s) => {
      await s.getState().createProfile({ name: "An", age: 6, species: "cu-meo" });
      await s.getState().createProfile({ name: "Bình", age: 9, species: "cao-nho" });
    });
    await enterAdult("teacher");
    fireEvent.click(await screen.findByRole("button", { name: "In phiếu cho cả lớp" }));
    const dialog = await screen.findByRole("dialog", { name: "Phiếu luyện tập cả lớp" });
    for (const name of ["An", "Bình"]) {
      const sheet = within(dialog).getByRole("article", { name: `Phiếu của ${name}` });
      expect(within(sheet).getAllByRole("listitem")).toHaveLength(12);
    }
    const key = within(dialog).getByRole("region", { name: "Đáp án cả lớp" });
    expect(key).toHaveTextContent(/An:.*1\)/);
    expect(key).toHaveTextContent(/Bình:/);
  });
});

describe("profile list for a class", () => {
  it("orders many profiles like a class list (by given name) so each child finds their card", async () => {
    await renderApp("#/", async (s) => {
      for (const name of ["Trần Bình", "Lê Chi", "Nguyễn An", "Phạm Dũng", "Vũ Em", "Hồ Giang", "Mai Hoa"]) {
        await s.getState().createProfile({ name, age: 6, species: "cu-meo", select: false });
      }
    });
    await screen.findByText("Nguyễn An");
    const names = [...document.querySelectorAll(".profile-card .profile-name")].map((n) => n.textContent);
    expect(names.slice(0, 7)).toEqual(["Nguyễn An", "Trần Bình", "Lê Chi", "Phạm Dũng", "Vũ Em", "Hồ Giang", "Mai Hoa"]);
  });
});

describe("class name cards", () => {
  it("prints a card per student with their companion, ordered like the class list", async () => {
    await renderApp("#/parent", async (s) => {
      await s.getState().createProfile({ name: "Trần Bình", age: 6, species: "cu-meo", select: false });
      await s.getState().createProfile({ name: "Nguyễn An", age: 7, species: "rua-bien", select: false });
    });
    await enterAdult("teacher");
    fireEvent.click(await screen.findByRole("button", { name: "In thẻ tên" }));
    const dialog = await screen.findByRole("dialog", { name: "Thẻ tên cả lớp" });
    const cards = within(dialog).getAllByRole("article");
    expect(cards.map((c) => c.getAttribute("aria-label"))).toEqual(["Thẻ của Nguyễn An", "Thẻ của Trần Bình"]);
    expect(cards[0]).toHaveTextContent(/em chạm vào .* có tên mình/);
    fireEvent.click(within(dialog).getByRole("button", { name: "Đóng" }));
    expect(screen.queryByRole("dialog", { name: "Thẻ tên cả lớp" })).toBeNull();
  });
});

describe("question results for a home-made set", () => {
  it("shows the teacher which questions of a set most students missed on the first try", async () => {
    const { SAMPLE_SETS } = await import("../../content/custom");
    const repo = new MemoryRepo();
    const store = createGameStore(repo, { persistent: true });
    await store.getState().loadProfiles();
    const an = await store.getState().createProfile({ name: "An", age: 6, species: "cu-meo", select: false });
    const binh = await store.getState().createProfile({ name: "Bình", age: 7, species: "cao-nho", select: false });
    await store.getState().saveCustomQuestions(SAMPLE_SETS[0]!.questions);
    for (const [p, questions] of [
      [an, { "mau-the-gioi-4": { right: 0, wrong: 1 }, "mau-the-gioi-1": { right: 1, wrong: 0 } }],
      [binh, { "mau-the-gioi-4": { right: 1, wrong: 1 } }],
    ] as const) {
      await repo.saveProgress({ ...(await repo.getProgress(p.id)), questions });
    }
    window.location.hash = "#/parent";
    render(
      <GameProvider store={store}>
        <App />
      </GameProvider>,
    );
    await enterAdult("teacher");
    fireEvent.change(await screen.findByLabelText(/Kết quả theo vùng/), { target: { value: "bo-de-mau-the-gioi" } });
    const list = await screen.findByRole("list", { name: "Câu nhiều bạn sai" });
    const items = within(list).getAllByRole("listitem");
    expect(items[0]).toHaveTextContent("Một tuần có mấy ngày?");
    expect(items[0]).toHaveTextContent("2/2 bạn sai lần đầu: An, Bình");
    expect(items[1]).toHaveTextContent("Con vật nào biết bay?");
    expect(items[1]).toHaveTextContent("0/1 bạn sai lần đầu");

    fireEvent.click(screen.getByRole("button", { name: "Tạo bộ ôn từ các câu sai" }));
    expect(await screen.findByRole("status")).toHaveTextContent("Đã tạo bộ “Ôn lại: Thế giới quanh em” (6 câu)");
    const review = store.getState().customQuestions.filter((q) => q.setName === "Ôn lại: Thế giới quanh em");
    expect(review).toHaveLength(6);
    expect(review[0]!.prompt).toBe("Một tuần có mấy ngày?");
    expect(screen.getByRole("option", { name: "Ôn lại: Thế giới quanh em" })).toBeInTheDocument();
  });
});

describe("home-made questions in a child's report", () => {
  it("tells the parent which of their own questions the child still gets wrong", async () => {
    const { SAMPLE_SETS } = await import("../../content/custom");
    const repo = new MemoryRepo();
    const store = createGameStore(repo, { persistent: true });
    await store.getState().loadProfiles();
    const an = await store.getState().createProfile({ name: "An", age: 6, species: "cu-meo" });
    await store.getState().saveCustomQuestions(SAMPLE_SETS[0]!.questions);
    await repo.saveProgress({ ...(await repo.getProgress(an.id)), questions: { "mau-the-gioi-4": { right: 1, wrong: 2 }, "mau-the-gioi-1": { right: 2, wrong: 0 } } });
    window.location.hash = "#/parent";
    render(
      <GameProvider store={store}>
        <App />
      </GameProvider>,
    );
    await enterAdult("parent");
    const box = await screen.findByRole("region", { name: "Câu tự soạn An còn sai" });
    expect(within(box).getAllByRole("listitem")).toHaveLength(1);
    expect(box).toHaveTextContent("Một tuần có mấy ngày?");
    expect(box).toHaveTextContent("sai 2 lần, đúng 1 lần");
  });
});

describe("online class in the teacher's corner", () => {
  it("opens a read-only report for a child who joined from home", async () => {
    const { MemoryClassServer } = await import("../../platform/remote/classes");
    const server = new MemoryClassServer();
    const cls = await server.api("teacher").createClass("Lớp 1A");
    const family = createGameStore(new MemoryRepo(), { persistent: true });
    family.getState().attachClasses(server.api(null));
    await family.getState().loadProfiles();
    const an = await family.getState().createProfile({ name: "Bé An", age: 7, species: "cu-meo" });
    await family.getState().completeLesson("rung-cong-tru.lesson");
    await family.getState().joinClass(an.id, cls.code);

    await renderApp("#/parent", async (s) => {
      s.getState().attachClasses(server.api("teacher"));
      s.setState({ sync: { configured: true, email: "co@truong.vn", state: "idle", lastSyncAt: null, error: null, pending: 0 } });
    });
    await enterAdult("teacher");
    fireEvent.click(await screen.findByRole("tab", { name: /Lớp học/ }));
    const online = await screen.findByRole("region", { name: "Lớp học trên mạng" });
    fireEvent.click(await within(online).findByRole("button", { name: "Bé An" }));
    expect(await screen.findByRole("heading", { name: "Bé An" })).toBeInTheDocument();
    expect(screen.getByText(/chỉ xem/)).toBeInTheDocument();
    expect(screen.queryByRole("tablist", { name: "Phần báo cáo" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Về lớp/ }));
    expect(await screen.findByRole("region", { name: "Lớp học trên mạng" })).toBeInTheDocument();
  });
});

describe("printable spelling sheet", () => {
  it("prints pictures with a box per tile and the tiles to use, in Vietnamese or English, with an answer key", async () => {
    await renderApp("#/parent", withChild(7));
    await enterAdult();
    fireEvent.click(await screen.findByRole("tab", { name: "Bài tập" }));
    fireEvent.click(await screen.findByRole("button", { name: "In phiếu ghép chữ" }));
    const sheet = () => screen.getByRole("article", { name: "Phiếu ghép chữ" });
    const rows = () => within(within(sheet()).getAllByRole("list")[0]!).getAllByRole("listitem");
    expect(await screen.findByRole("article", { name: "Phiếu ghép chữ" })).toBeInTheDocument();
    expect(rows()).toHaveLength(8);
    expect(rows()[0]!.querySelectorAll(".sheet-spell-box").length).toBeGreaterThanOrEqual(2);
    expect(within(sheet()).getByRole("region", { name: /Đáp án/ })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("radio", { name: "Tiếng Anh" }));
    const key = within(within(sheet()).getByRole("region", { name: /Đáp án/ })).getAllByRole("listitem").map((li) => li.textContent);
    expect(key.every((w) => /^[a-z]+$/.test(w ?? ""))).toBe(true);
    const before = key.join();
    fireEvent.click(screen.getByRole("button", { name: "Đổi đề khác" }));
    expect(within(within(sheet()).getByRole("region", { name: /Đáp án/ })).getAllByRole("listitem").map((li) => li.textContent).join()).not.toBe(before);
  });

  it("is not offered to Mầm, who do not spell yet", async () => {
    await renderApp("#/parent", withChild(5));
    await enterAdult();
    fireEvent.click(await screen.findByRole("tab", { name: "Bài tập" }));
    await screen.findByRole("button", { name: "In vở tập tô" });
    expect(screen.queryByRole("button", { name: "In phiếu ghép chữ" })).toBeNull();
  });
});
