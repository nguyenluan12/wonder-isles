import { chartFindItem, chartSkipItem } from "../../subjects/math/chart";
import { shapeBuildItem } from "../../subjects/math/shapebuild";
import { physicsSubject } from "../../subjects/physics";
import { DOTS_SHAPES } from "../../subjects/math/dots";
import { LighthouseCinematic } from "../components/LighthouseCinematic";
import { countingMemoryItem } from "../../subjects/math/generator";
import { mulberry32 } from "../../lib/random";
import { generatePatterns, PATTERN_SKILL } from "../../subjects/math/patterns";
import { getPlugin } from "../../minigames/registry";
import { GUARDIANS } from "../components/character/guardians";
import { GuardianFace } from "../components/GuardianFace";
import { useState } from "react";
import { EvolutionCinematic } from "../components/EvolutionCinematic";
import { COMPANION_SPECIES } from "../../core/companion";
import { THEME } from "../../assets/theme";
import { Asset } from "../components/Asset";
import { Companion } from "../components/Companion";
import { MOODS } from "../components/CompanionArt";

/** Chỉ có khi `npm run dev` (route `#/dev/gallery`): xem nhanh mọi nhân vật, biểu cảm và hình. */
export function DevGallery() {
  const [film, setFilm] = useState(false);
  const [light, setLight] = useState(false);
  return (
    <main className="screen dev-gallery">
      <h1>Thư viện đồ họa (dev)</h1>
      <button type="button" className="btn" onClick={() => setFilm(true)}>
        Xem cảnh tiến hóa
      </button>
      {film && <EvolutionCinematic species="cao-nho" stage={3} onDone={() => setFilm(false)} />}
      <button type="button" className="btn" onClick={() => setLight(true)}>
        Xem cảnh hải đăng
      </button>
      {light && <LighthouseCinematic regionId="vuon-thu" name="Na" onDone={() => setLight(false)} />}
      <section className="dev-magnet">
        <h2>Nam châm</h2>
        <MagnetDemo />
        <LightDemo />
      </section>
      <section className="dev-ruler">
        <h2>Đọc thước</h2>
        <RulerDemo />
        <GuardianFace regionId="xuong-thuoc-do" size="xxl" />
      </section>
      <section className="dev-thermo">
        <h2>Nhiệt kế</h2>
        <ThermoDemo />
        <GuardianFace regionId="vuon-nhiet-do" size="xxl" />
      </section>
      <section className="dev-clock">
        <h2>Chỉnh đồng hồ</h2>
        <ClockDemo move="hour" />
        <ClockDemo move="both" />
      </section>
      <section className="dev-money">
        <h2>Trả tiền · Chạm để đếm · Tô chữ</h2>
        <MoneyDemo />
        <TapCountDemo />
        <TraceDemo letter="đ" hintLevel={2} />
        <TraceDemo letter="m" hintLevel={3} />
      </section>
      <section className="dev-build">
        <h2>Ghép hình</h2>
        <BuildDemo seed={2} hintLevel={0} />
        <BuildDemo seed={7} hintLevel={3} />
      </section>
      <section className="dev-pt">
        <h2>Tô màu theo lời</h2>
        <PaintDemo />
      </section>
      <section className="dev-cs">
        <h2>Vỗ tay theo tiếng</h2>
        <ClapDemo />
      </section>
      <section className="dev-ab">
        <h2>Thí nghiệm thấm nước</h2>
        <AbsorbDemo absorbs />
        <AbsorbDemo />
      </section>
      <section className="dev-pu">
        <h2>Đặt dấu câu</h2>
        <PunctDemo />
      </section>
      <section className="dev-gc">
        <h2>Vẽ theo mẫu</h2>
        <GridCopyDemo />
        <GridCopyDemo mirror />
      </section>
      <section className="dev-tf">
        <h2>Khung mười</h2>
        <TenFrameDemo />
        <TenFrameDemo take />
      </section>
      <section className="dev-ws">
        <h2>Tìm chữ</h2>
        <WordSearchDemo />
      </section>
      <section className="dev-code">
        <h2>Lập trình đường đi</h2>
        <CodeDemo />
      </section>
      <section className="dev-spot">
        <h2>Tìm điểm khác nhau</h2>
        <SpotDemo />
        <SpotDemo letters />
      </section>
      <section className="dev-size">
        <h2>Xếp theo thứ tự lớn nhỏ</h2>
        <SizeDemo sizes={[3, 1, 4, 2]} />
        <SizeDemo sizes={[2, 5, 3, 1, 4]} tower />
      </section>
      <section className="dev-share">
        <h2>Chia đều</h2>
        <ShareDemo total={12} groups={4} />
        <ShareDemo total={14} groups={6} remainder />
      </section>
      <section className="dev-calendar">
        <h2>Xem lịch</h2>
        <CalendarDemo ask={{ kind: "weekday", day: 15 }} />
        <CalendarDemo ask={{ kind: "weekday", day: 15 }} en />
        <CalendarDemo ask={{ kind: "shift", from: 12, by: 7 }} />
      </section>
      <section className="dev-compass">
        <h2>Bản đồ phương hướng</h2>
        <CompassDemo ask={{ kind: "dir", from: 0, to: 3, eight: true }} />
        <CompassDemo ask={{ kind: "walk", from: 1, steps: [{ dir: "n", n: 2 }, { dir: "e", n: 1 }] }} />
      </section>
      <section className="dev-shadow">
        <h2>Bóng nắng</h2>
        <ShadowDemo sun="morning" ask="shadow" />
        <ShadowDemo sun="afternoon" ask="sun" />
      </section>
      <section className="dev-area">
        <h2>Lưới diện tích</h2>
        <AreaDemo />
      </section>
      <section className="dev-graph">
        <h2>Biểu đồ tranh</h2>
        <GraphDemo />
      </section>
      <section className="dev-tone">
        <h2>Đặt dấu thanh</h2>
        <ToneDemo word="cá" asset="fish" hint={0} />
        <ToneDemo word="sữa" asset="milk" hint={3} />
      </section>
      <section className="dev-passage">
        <h2>Truyện kèm trò chơi</h2>
        <PassageDemo />
      </section>
      <section className="dev-place">
        <h2>Đặt đồ vật</h2>
        <PlaceDemo place="table" where="under" />
        <PlaceDemo place="chair" where="on" />
        <PlaceDemo place="bed" where="beside" />
        <PlaceDemo place="box" where="in" />
      </section>
      <section className="dev-melt">
        <h2>Tan chảy</h2>
        <MeltDemo heat="sun" />
        <MeltDemo heat="fire" />
      </section>
      <section className="dev-body">
        <h2>Cơ thể em</h2>
        <BodyDemo lang="vi-VN" hintLevel={0} />
        <BodyDemo lang="en-US" hintLevel={3} />
      </section>
      <section className="dev-chart">
        <h2>Bảng số</h2>
        <ChartDemo kind="find" hintLevel={2} />
        <ChartDemo kind="skip" hintLevel={3} />
      </section>
      <section className="dev-path">
        <h2>Đường an toàn</h2>
        <PathDemo hintLevel={0} />
        <PathDemo hintLevel={3} />
      </section>
      <section className="dev-balance">
        <h2>Cân đĩa</h2>
        <BalanceDemo hintLevel={0} unit="kg" />
        <BalanceDemo hintLevel={3} unit="g" />
        <BalanceCompareDemo />
      </section>
      <section className="dev-pick">
        <h2>Chọn hết</h2>
        <PickDemo hintLevel={0} />
        <PickDemo hintLevel={3} />
      </section>
      <section className="dev-fraction">
        <h2>Tô phân số</h2>
        <FractionDemo parts={8} num={3} den={4} shape="circle" />
        <FractionDemo parts={10} num={2} den={5} shape="bar" />
      </section>
      <section className="dev-circuit">
        <h2>Mạch điện</h2>
        <CircuitDemo asset="coin" name="đồng xu" conducts />
        <CircuitDemo asset="ruler" name="thước nhựa" conducts={false} />
      </section>
      <section className="dev-spell">
        <h2>Ghép chữ</h2>
        <SpellDemo hintLevel={0} />
        <SpellDemo hintLevel={3} />
      </section>
      <section className="dev-line">
        <h2>Tia số</h2>
        <LineDemo min={0} max={20} step={1} labelEvery={5} target={13} hintLevel={2} />
        <LineDemo min={0} max={1000} step={100} labelEvery={500} target={700} hintLevel={3} />
      </section>
      <section className="dev-pattern">
        <h2>Tìm quy luật</h2>
        <PatternDemo tier="mam" />
        <PatternDemo tier="tan" />
      </section>
      <section className="dev-sound">
        <h2>Thí nghiệm âm thanh</h2>
        <SoundDemo />
        <GuardianFace regionId="doi-am-thanh" size="xxl" />
      </section>
      <section className="dev-dots">
        <h2>Nối số</h2>
        {DOTS_SHAPES.map((sh) => (
          <DotsDemo key={sh.picture} shape={sh} />
        ))}
      </section>
      <section className="dev-memory">
        <h2>Lật thẻ</h2>
        <MemoryDemo />
      </section>
      <section className="dev-guardians">
        <h2>Hộ Vệ</h2>
        {Object.keys(GUARDIANS).map((id) => (
          <div key={id} className="dev-row">
            <strong style={{ width: 160 }}>{id}</strong>
            {(["idle", "proud", "hurt", "dizzy", "happy"] as const).map((m) => (
              <figure key={m}>
                <GuardianFace regionId={id} size="xl" mood={m} />
                <figcaption>{m}</figcaption>
              </figure>
            ))}
          </div>
        ))}
      </section>
      {COMPANION_SPECIES.map((species) => (
        <section key={species}>
          <h2>{species}</h2>
          <div className="dev-row">
            {([1, 2, 3] as const).map((stage) => (
              <Companion key={stage} species={species} stage={stage} size="lg" accessoryAsset={stage === 3 ? "acc-crown" : stage === 2 ? "acc-sunglasses" : "acc-scarf"} />
            ))}
          </div>
          <div className="dev-row">
            {MOODS.map((mood) => (
              <figure key={mood}>
                <Companion species={species} stage={2} mood={mood} size="lg" />
                <figcaption>{mood}</figcaption>
              </figure>
            ))}
          </div>
        </section>
      ))}
      <h2>Hình ({Object.keys(THEME).length})</h2>
      <div className="dev-row">
        {Object.keys(THEME).map((k) => (
          <figure key={k} title={k}>
            <Asset k={k} size="lg" />
          </figure>
        ))}
      </div>
    </main>
  );
}

function MemoryDemo() {
  const { Component } = getPlugin("memory-flip");
  const item = countingMemoryItem("math.add", 3, mulberry32(7));
  return <Component item={item as never} tier="mam" hintLevel={0} onAnswer={() => undefined} />;
}

function MagnetDemo() {
  const { Component } = getPlugin("magnet-lab");
  const item = { id: "dev.magnet", skillId: "phys.magnets", tier: "choi", difficulty: 2, minigame: "magnet-lab", prompt: "?", hints: ["", "", ""], payload: { object: { asset: "scissors", name: "Lưỡi kéo" }, magnetic: true } };
  return <Component item={item as never} tier="choi" hintLevel={0} onAnswer={() => undefined} />;
}

function LightDemo() {
  const { Component } = getPlugin("light-lab");
  const item = { id: "dev.light", skillId: "phys.light", tier: "choi", difficulty: 2, minigame: "light-lab", prompt: "?", hints: ["", "", ""], payload: { object: { asset: "teddy", name: "Gấu bông" }, transparent: false } };
  return <Component item={item as never} tier="choi" hintLevel={0} onAnswer={() => undefined} />;
}

function DotsDemo({ shape }: { shape: (typeof DOTS_SHAPES)[number] }) {
  const { Component } = getPlugin("connect-dots");
  const item = { id: `dev.dots.${shape.picture}`, skillId: "math.add", tier: "mam", difficulty: 1, minigame: "connect-dots", prompt: "?", hints: ["", "", ""], payload: { points: shape.points, picture: shape.picture, name: shape.name } };
  return <Component item={item as never} tier="mam" hintLevel={0} onAnswer={() => undefined} />;
}

function RulerDemo() {
  const { Component } = getPlugin("ruler-read");
  const payload = { asset: "pencil", label: "bút chì", start: 2, length: 7, choices: [{ id: "a", text: "7" }, { id: "w0", text: "9", errorTag: "length.ruler" }, { id: "w1", text: "8" }], answerId: "a" };
  const item = { id: "dev.ruler", skillId: "math.length", tier: "choi", difficulty: 3, minigame: "ruler-read", prompt: "?", hints: ["", "", ""], payload };
  return <Component item={item as never} tier="choi" hintLevel={2} onAnswer={() => undefined} />;
}

function ThermoDemo() {
  const { Component } = getPlugin("thermometer-read");
  const item = (physicsSubject.items ?? []).find((i) => i.minigame === "thermometer-read")!;
  return <Component item={item} tier={item.tier} hintLevel={2} onAnswer={() => undefined} />;
}

function ClockDemo({ move }: { move: "hour" | "both" }) {
  const { Component } = getPlugin("clock-set");
  const item = { id: `dev.clock.${move}`, skillId: "math.time", tier: "tan", difficulty: 3, minigame: "clock-set", prompt: "?", hints: ["", "", ""], payload: { hour: 4, minute: move === "both" ? 45 : 30, move } };
  return <Component item={item as never} tier="tan" hintLevel={move === "both" ? 3 : 0} onAnswer={() => undefined} />;
}

function MoneyDemo() {
  const { Component } = getPlugin("money-pay");
  const item = { id: "dev.money", skillId: "math.money", tier: "choi", difficulty: 2, minigame: "money-pay", prompt: "?", hints: ["", "", ""], payload: { price: 7000, notes: [1000, 2000, 5000, 10000], asset: "candy" } };
  return <Component item={item as never} tier="choi" hintLevel={3} onAnswer={() => undefined} />;
}

function TapCountDemo() {
  const { Component } = getPlugin("tap-count");
  const item = { id: "dev.tap", skillId: "math.add", tier: "mam", difficulty: 3, minigame: "tap-count", prompt: "?", hints: ["", "", ""], payload: { groups: [{ asset: "duck", count: 4 }, { asset: "duck", count: 3 }], choices: [6, 7, 4] } };
  return <Component item={item as never} tier="mam" hintLevel={0} onAnswer={() => undefined} />;
}

function TraceDemo({ letter, hintLevel }: { letter: string; hintLevel: 2 | 3 }) {
  const { Component } = getPlugin("trace-letter");
  const item = { id: `dev.trace.${letter}`, skillId: "vi.letters", tier: "mam", difficulty: 1, minigame: "trace-letter", prompt: "?", hints: ["", "", ""], payload: { letter } };
  return <Component item={item as never} tier="mam" hintLevel={hintLevel} onAnswer={() => undefined} />;
}

function BuildDemo({ seed, hintLevel }: { seed: number; hintLevel: 0 | 3 }) {
  const { Component } = getPlugin("shape-build");
  const item = shapeBuildItem("math.shapes", "choi", 5, mulberry32(seed));
  return <Component item={item} tier="choi" hintLevel={hintLevel} onAnswer={() => undefined} />;
}

function PaintDemo() {
  const { Component } = getPlugin("paint-it");
  const payload = { objects: [{ asset: "kite", name: "kite" }, { asset: "tree", name: "tree" }, { asset: "bus", name: "bus" }, { asset: "cat", name: "cat" }], palette: ["red", "yellow", "green", "blue", "white"], targets: ["red", "green", "yellow", null], lang: "en-US" };
  const item = { id: "dev.pt", skillId: "en.vocab", tier: "choi", difficulty: 2, minigame: "paint-it", prompt: "?", hints: ["", "", ""], payload };
  const shapes = { ...item, id: "dev.pt2", payload: { objects: [{ shape: "circle", name: "hình tròn" }, { shape: "triangle", name: "hình tam giác" }, { shape: "star", name: "hình ngôi sao" }, { shape: "heart", name: "hình trái tim" }, { shape: "rect", name: "hình chữ nhật" }], palette: ["red", "yellow", "blue"], targets: ["red", "yellow", null, "red", null] } };
  return (
    <>
      <Component item={item as never} tier="choi" hintLevel={0} onAnswer={() => undefined} />
      <Component item={shapes as never} tier="mam" hintLevel={0} onAnswer={() => undefined} />
    </>
  );
}

function ClapDemo() {
  const { Component } = getPlugin("clap-syllables");
  const item = { id: "dev.cs", skillId: "vi.words", tier: "mam", difficulty: 2, minigame: "clap-syllables", prompt: "?", hints: ["", "", ""], payload: { parts: ["quả", "bóng", "bay"], asset: "balloon" } };
  return <Component item={item as never} tier="mam" hintLevel={0} onAnswer={() => undefined} />;
}

function AbsorbDemo({ absorbs }: { absorbs?: boolean }) {
  const { Component } = getPlugin("absorb-lab");
  const payload = absorbs ? { object: { asset: "sponge", name: "Miếng bọt biển" }, absorbs: true } : { object: { asset: "spoon", name: "Chiếc thìa sắt" }, absorbs: false };
  const item = { id: absorbs ? "dev.ab.y" : "dev.ab.n", skillId: "phys.materials", tier: "choi", difficulty: 1, minigame: "absorb-lab", prompt: "?", hints: ["", "", ""], payload };
  return <Component item={item as never} tier="choi" hintLevel={0} onAnswer={() => undefined} />;
}

function PunctDemo() {
  const { Component } = getPlugin("punctuate");
  const payload = { words: ["Mẹ", "ơi", "con", "đi", "học", "nhé", "Mẹ", "có", "nhớ", "con", "không"], marks: [null, ",", null, null, null, ".", null, null, null, null, "?"], palette: [".", ",", "?"] };
  const item = { id: "dev.pu", skillId: "vi.sentences", tier: "tan", difficulty: 3, minigame: "punctuate", prompt: "?", hints: ["", "", ""], payload };
  return <Component item={item as never} tier="tan" hintLevel={0} onAnswer={() => undefined} />;
}

function GridCopyDemo({ mirror }: { mirror?: boolean }) {
  const { Component } = getPlugin("grid-copy");
  const payload = mirror ? { cols: 6, rows: 4, cells: [[0, 2], [1, 1], [1, 2], [2, 0], [2, 1], [3, 2]], mirror: true } : { cols: 3, rows: 3, cells: [[0, 1], [1, 0], [1, 1], [2, 1]] };
  const item = { id: mirror ? "dev.gc.m" : "dev.gc", skillId: "math.shapes", tier: "mam", difficulty: 2, minigame: "grid-copy", prompt: "?", hints: ["", "", ""], payload };
  return <Component item={item as never} tier="mam" hintLevel={0} onAnswer={() => undefined} />;
}

function TenFrameDemo({ take }: { take?: boolean }) {
  const { Component } = getPlugin("ten-frame");
  const payload = take ? { frames: 2, given: 13, target: 8, take: true } : { frames: 2, given: 8, target: 13 };
  const item = { id: take ? "dev.tf.take" : "dev.tf", skillId: "math.add", tier: "choi", difficulty: 3, minigame: "ten-frame", prompt: "?", hints: ["", "", ""], payload };
  return <Component item={item as never} tier="choi" hintLevel={0} onAnswer={() => undefined} />;
}

function WordSearchDemo() {
  const { Component } = getPlugin("word-search");
  const item = { id: "dev.ws", skillId: "vi.spelling", tier: "tan", difficulty: 3, minigame: "word-search", prompt: "?", hints: ["", "", ""], payload: { grid: [["L", "P", "S", "Á", "C", "H"], ["B", "Ú", "T", "V", "O", "S"], ["N", "E", "Â", "Ở", "H", "K"], ["Q", "A", "I", "V", "Q", "Ư"], ["A", "T", "H", "Ư", "Ớ", "C"], ["D", "C", "Ă", "R", "P", "A"]], words: [{ text: "sách", at: [0, 2], dir: "r" }, { text: "bút", at: [1, 0], dir: "r" }, { text: "vở", at: [1, 3], dir: "d" }, { text: "thước", at: [4, 1], dir: "r" }] } };
  return <Component item={item as never} tier="tan" hintLevel={0} onAnswer={() => undefined} />;
}

function CodeDemo() {
  const { Component } = getPlugin("code-path");
  const item = { id: "dev.code", skillId: "math.patterns", tier: "choi", difficulty: 3, minigame: "code-path", prompt: "?", hints: ["", "", ""], payload: { cols: 5, rows: 4, start: [3, 0], goal: [0, 4], walls: [[2, 1], [1, 3], [3, 3], [0, 1]], maxSteps: 9 } };
  return <Component item={item as never} tier="choi" hintLevel={0} onAnswer={() => undefined} />;
}

function SpotDemo({ letters }: { letters?: boolean }) {
  const { Component } = getPlugin("spot-difference");
  if (letters) {
    const item = { id: "dev.spot.letters", skillId: "vi.letters", tier: "choi", difficulty: 2, minigame: "spot-difference", prompt: "?", hints: ["", "", ""], payload: { cols: 3, rows: 3, left: ["b", "d", "p", "q", "b", "d", "p", "q", "b"], right: ["b", "d", "q", "q", "b", "b", "p", "q", "b"], glyphs: true } };
    return <Component item={item as never} tier="choi" hintLevel={0} onAnswer={() => undefined} />;
  }
  const item = { id: "dev.spot", skillId: "life.nature", tier: "mam", difficulty: 2, minigame: "spot-difference", prompt: "?", hints: ["", "", ""], payload: { cols: 3, rows: 3, left: ["sun", null, "rainbow", "tree", "cat", null, "tulip", "dog", "tulip"], right: ["sun", "bird", "rainbow", "tree", "rabbit", null, "tulip", "dog", null] } };
  return <Component item={item as never} tier="mam" hintLevel={0} onAnswer={() => undefined} />;
}

function SizeDemo({ sizes, tower }: { sizes: number[]; tower?: boolean }) {
  const { Component } = getPlugin("size-order");
  const item = { id: `dev.size.${sizes.join("")}`, skillId: "math.length", tier: "mam", difficulty: 2, minigame: "size-order", prompt: "?", hints: ["", "", ""], payload: { asset: "teddy", name: tower ? "tháp" : "gấu bông", sizes, order: "small-first", ...(tower ? { style: "tower" } : {}) } };
  return <Component item={item as never} tier="mam" hintLevel={0} onAnswer={() => undefined} />;
}

function ShareDemo({ total, groups, remainder }: { total: number; groups: number; remainder?: boolean }) {
  const { Component } = getPlugin("share-equal");
  const item = { id: `dev.share.${total}.${groups}`, skillId: "math.div", tier: "tan", difficulty: 3, minigame: "share-equal", prompt: "?", hints: ["", "", ""], payload: { thing: { asset: "candy", name: "cái kẹo" }, total, groups, ...(remainder ? { remainder } : {}) } };
  return <Component item={item as never} tier="tan" hintLevel={0} onAnswer={() => undefined} />;
}

function CalendarDemo({ ask, en }: { ask: object; en?: boolean }) {
  const { Component } = getPlugin("calendar-read");
  const item = { id: `dev.cal.${JSON.stringify(ask)}${en ? ".en" : ""}`, skillId: "math.time", tier: "choi", difficulty: 2, minigame: "calendar-read", prompt: "?", hints: ["", "", ""], payload: { year: 2027, month: 1, ask, ...(en ? { lang: "en-US" } : {}) } };
  return <Component item={item as never} tier="choi" hintLevel={0} onAnswer={() => undefined} />;
}

const DEMO_PLACES = [
  { asset: "school", name: "trường học", at: [2, 1] },
  { asset: "hospital", name: "bệnh viện", at: [3, 3] },
  { asset: "store", name: "cửa hàng", at: [0, 3] },
  { asset: "post-office", name: "bưu điện", at: [0, 0] },
  { asset: "library", name: "thư viện", at: [1, 2] },
];
function CompassDemo({ ask }: { ask: object }) {
  const { Component } = getPlugin("compass-map");
  const item = { id: `dev.map.${JSON.stringify(ask)}`, skillId: "life.community", tier: "tan", difficulty: 3, minigame: "compass-map", prompt: "?", hints: ["", "", ""], payload: { cols: 4, rows: 4, places: DEMO_PLACES, ask } };
  return <Component item={item as never} tier="tan" hintLevel={0} onAnswer={() => undefined} />;
}

function ShadowDemo({ sun, ask }: { sun: string; ask: string }) {
  const { Component } = getPlugin("shadow-lab");
  const item = { id: `dev.shadow.${sun}`, skillId: "phys.light", tier: "choi", difficulty: 2, minigame: "shadow-lab", prompt: "?", hints: ["", "", ""], payload: { sun, ask, object: { asset: "tree", name: "cái cây" } } };
  return <Component item={item as never} tier="choi" hintLevel={0} onAnswer={() => undefined} />;
}

function AreaDemo() {
  const { Component } = getPlugin("area-grid");
  const item = { id: "dev.area", skillId: "math.area", tier: "tan", difficulty: 4, minigame: "area-grid", prompt: "?", hints: ["", "", ""], payload: { cols: 10, rows: 6, area: 12, perimeter: 16 } };
  return <Component item={item as never} tier="tan" hintLevel={3} onAnswer={() => undefined} />;
}

function GraphDemo() {
  const { Component } = getPlugin("picture-graph");
  const rows = [
    { asset: "apple", name: "táo", count: 5 },
    { asset: "banana", name: "chuối", count: 3 },
    { asset: "grapes", name: "nho", count: 7 },
    { asset: "mango", name: "xoài", count: 2 },
  ];
  const item = { id: "dev.graph", skillId: "math.compare", tier: "choi", difficulty: 5, minigame: "picture-graph", prompt: "?", hints: ["", "", ""], payload: { rows } };
  return <Component item={item as never} tier="choi" hintLevel={3} onAnswer={() => undefined} />;
}

function ToneDemo({ word, asset, hint }: { word: string; asset: string; hint: 0 | 3 }) {
  const { Component } = getPlugin("tone-mark");
  const item = { id: `dev.tone.${word}`, skillId: "vi.tones", tier: "choi", difficulty: 1, minigame: "tone-mark", prompt: "?", hints: ["", "", ""], payload: { word, asset } };
  return <Component item={item as never} tier="choi" hintLevel={hint} onAnswer={() => undefined} />;
}

function PassageDemo() {
  const { Component } = getPlugin("pick-all");
  const item = {
    id: "dev.passage",
    skillId: "en.reading",
    tier: "choi",
    difficulty: 1,
    minigame: "pick-all",
    prompt: "?",
    hints: ["", "", ""],
    passage: "I have a dog. I have a cat. I have a duck too. We play in the garden.",
    passageLang: "en-US",
    payload: { cards: [{ id: "a", asset: "dog", ok: true }, { id: "b", asset: "cat", ok: true }, { id: "c", asset: "duck", ok: true }, { id: "d", asset: "cow", ok: false }, { id: "e", asset: "fish", ok: false }] },
  };
  return <Component item={item as never} tier="choi" hintLevel={0} onAnswer={() => undefined} />;
}

function PlaceDemo({ place, where }: { place: string; where: string }) {
  const { Component } = getPlugin("place-it");
  const item = { id: `dev.place.${place}`, skillId: "math.shapes", tier: "mam", difficulty: 1, minigame: "place-it", prompt: "?", hints: ["", "", ""], payload: { thing: { asset: "cat", name: "con mèo" }, place, where } };
  return <Component item={item as never} tier="mam" hintLevel={3} onAnswer={() => undefined} />;
}

function MeltDemo({ heat }: { heat: "sun" | "fire" }) {
  const { Component } = getPlugin("melt-lab");
  const payload = heat === "sun" ? { object: { asset: "ice-cream", name: "Que kem" }, melts: true } : { object: { asset: "stone", name: "Hòn đá" }, melts: false, heat };
  const item = { id: `dev.melt.${heat}`, skillId: "phys.heat", tier: "mam", difficulty: 1, minigame: "melt-lab", prompt: "?", hints: ["", "", ""], payload };
  return <Component item={item as never} tier="mam" hintLevel={0} onAnswer={() => undefined} />;
}

function BodyDemo({ lang, hintLevel }: { lang: "vi-VN" | "en-US"; hintLevel: 0 | 3 }) {
  const { Component } = getPlugin("body-map");
  const item = { id: `dev.body.${lang}`, skillId: "life.body", tier: "mam", difficulty: 1, minigame: "body-map", prompt: "?", hints: ["", "", ""], payload: { asks: ["nose", "knee", "shoulder"], lang } };
  return <Component item={item as never} tier="mam" hintLevel={hintLevel} onAnswer={() => undefined} />;
}

function ChartDemo({ kind, hintLevel }: { kind: "find" | "skip"; hintLevel: 2 | 3 }) {
  const { Component } = getPlugin("hundred-chart");
  const item = kind === "find" ? chartFindItem("math.compare", "tan", 4, mulberry32(5)) : chartSkipItem("math.mul", "choi", 1, mulberry32(3));
  return <Component item={item} tier={item.tier} hintLevel={hintLevel} onAnswer={() => undefined} />;
}

function PathDemo({ hintLevel }: { hintLevel: 0 | 3 }) {
  const { Component } = getPlugin("safe-path");
  const payload = { rows: ["....X..", "RRRRRZR", "W...X..", "..W....", "RZRRRRR", ".....W."], start: [0, 6], goal: [5, 0], goalAsset: "book" };
  const item = { id: `dev.path.${hintLevel}`, skillId: "life.traffic", tier: "tan", difficulty: 4, minigame: "safe-path", prompt: "?", hints: ["", "", ""], payload };
  return <Component item={item as never} tier="tan" hintLevel={hintLevel} onAnswer={() => undefined} />;
}

function BalanceCompareDemo() {
  const { Component } = getPlugin("balance-scale");
  const item = { id: "dev.balance.compare", skillId: "math.length", tier: "mam", difficulty: 1, minigame: "balance-scale", prompt: "?", hints: ["", "", ""], payload: { compare: { left: { asset: "feather" }, right: { asset: "watermelon" }, heavier: "right", ask: "heavier" } } };
  return <Component item={item as never} tier="mam" hintLevel={0} onAnswer={() => undefined} />;
}

function BalanceDemo({ hintLevel, unit }: { hintLevel: 0 | 3; unit: "kg" | "g" }) {
  const { Component } = getPlugin("balance-scale");
  const payload =
    unit === "kg"
      ? { object: { asset: "watermelon", name: "quả dưa hấu", mass: 7 }, unit, weights: [1, 2, 2, 5] }
      : { object: { asset: "book", name: "quyển sách", mass: 1300 }, unit, weights: [100, 200, 200, 500, 1000], label: "1 kg 300 g" };
  const item = { id: `dev.balance.${unit}`, skillId: "math.length", tier: "choi", difficulty: 1, minigame: "balance-scale", prompt: "?", hints: ["", "", ""], payload };
  return <Component item={item as never} tier="choi" hintLevel={hintLevel} onAnswer={() => undefined} />;
}

function PickDemo({ hintLevel }: { hintLevel: 0 | 3 }) {
  const { Component } = getPlugin("pick-all");
  const cards = [
    { id: "a", asset: "umbrella", text: "Cái ô", ok: true },
    { id: "b", asset: "boots", text: "Đôi ủng", ok: true },
    { id: "c", asset: "sunglasses", text: "Kính râm", ok: false },
    { id: "d", asset: "swimsuit", text: "Đồ bơi", ok: false },
  ];
  const item = { id: `dev.pick.${hintLevel}`, skillId: "life.weather", tier: "mam", difficulty: 1, minigame: "pick-all", prompt: "?", hints: ["", "", ""], payload: { scene: "rain", cards } };
  return <Component item={item as never} tier="mam" hintLevel={hintLevel} onAnswer={() => undefined} />;
}

function FractionDemo(p: { parts: number; num: number; den: number; shape: "circle" | "bar" }) {
  const { Component } = getPlugin("fraction-shade");
  const item = { id: `dev.fraction.${p.parts}`, skillId: "math.fraction", tier: "tan", difficulty: 4, minigame: "fraction-shade", prompt: "?", hints: ["", "", ""], payload: p };
  return <Component item={item as never} tier="tan" hintLevel={3} onAnswer={() => undefined} />;
}

function CircuitDemo({ asset, name, conducts }: { asset: string; name: string; conducts: boolean }) {
  const { Component } = getPlugin("circuit-lab");
  const item = { id: `dev.circuit.${asset}`, skillId: "phys.electricity", tier: "tan", difficulty: 1, minigame: "circuit-lab", prompt: "?", hints: ["", "", ""], payload: { object: { asset, name }, conducts } };
  return <Component item={item as never} tier="tan" hintLevel={0} onAnswer={() => undefined} />;
}

function SpellDemo({ hintLevel }: { hintLevel: 0 | 3 }) {
  const { Component } = getPlugin("spell-word");
  const item = { id: `dev.spell.${hintLevel}`, skillId: "vi.tones", tier: "choi", difficulty: 1, minigame: "spell-word", prompt: "?", hints: ["", "", ""], payload: { letters: ["ng", "ự", "a"], distractors: ["ừ", "ư"], asset: "horse" } };
  return <Component item={item as never} tier="choi" hintLevel={hintLevel} onAnswer={() => undefined} />;
}

function LineDemo({ hintLevel, ...p }: { min: number; max: number; step: number; labelEvery: number; target: number; hintLevel: 2 | 3 }) {
  const { Component } = getPlugin("number-line");
  const item = { id: `dev.line.${p.max}`, skillId: "math.compare", tier: "choi", difficulty: 3, minigame: "number-line", prompt: "?", hints: ["", "", ""], payload: p };
  return <Component item={item as never} tier="choi" hintLevel={hintLevel} onAnswer={() => undefined} />;
}

function PatternDemo({ tier }: { tier: "mam" | "tan" }) {
  const { Component } = getPlugin("pattern-next");
  const [item] = generatePatterns({ skillId: PATTERN_SKILL, tier, difficulty: 4, count: 1, seed: 5 });
  return <Component item={item} tier={tier} hintLevel={2} onAnswer={() => undefined} />;
}

function SoundDemo() {
  const { Component } = getPlugin("sound-lab");
  const item = (physicsSubject.items ?? []).find((i) => i.id === "snd.choi.007")!;
  return <Component item={item} tier="choi" hintLevel={0} onAnswer={() => undefined} />;
}
