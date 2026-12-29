import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { balanceSet } from "../../content/balance";
import { BalanceScalePayloadSchema } from "../../content/payloads";
import type { BalanceScalePayload, BalanceWeighPayload } from "../../content/types";
import { playSfx } from "../../platform/sfx";
import { assetDef } from "../../assets/theme";
import { Asset } from "../../shell/components/Asset";
import type { HintLevel, MiniGamePlugin, MiniGameProps } from "../types";

/** Thời gian cân nghiêng / thăng bằng sau khi thả chốt, trước khi chấm. */
export const BALANCE_MS = 1100;

const massText = (n: number, unit: string) => `${n} ${unit}`;

/** Hình học (đơn vị của khung 400 × 250): trục ở (200, 58), nửa đòn cân 130, đĩa treo sâu 112. */
const PIVOT = { x: 200, y: 58 };
const HALF = 130;
const PAN_W = 124;
const PAN_H = 112;
const TILT_DEG = 11;

function panBox(side: -1 | 1, deg: number) {
  const rad = (deg * Math.PI) / 180;
  // deg > 0: bên trái nặng, đầu trái hạ xuống.
  const x = PIVOT.x + side * HALF * Math.cos(rad);
  const y = PIVOT.y - side * HALF * Math.sin(rad);
  return { left: `${((x - PAN_W / 2) / 400) * 100}%`, top: `${(y / 250) * 100}%`, width: `${(PAN_W / 400) * 100}%`, height: `${(PAN_H / 250) * 100}%` };
}

function Pan({ side, deg, label, children }: { side: -1 | 1; deg: number; label?: string; children: React.ReactNode }) {
  return (
    <div className="bal-pan" style={panBox(side, deg)} role={label ? "group" : undefined} aria-label={label}>
      <svg className="bal-strings" viewBox={`0 0 ${PAN_W} ${PAN_H}`} preserveAspectRatio="none" aria-hidden="true">
        <path d={`M${PAN_W / 2} 0 L6 ${PAN_H - 12} M${PAN_W / 2} 0 L${PAN_W - 6} ${PAN_H - 12}`} />
        <path className="bal-dish" d={`M0 ${PAN_H - 12} Q${PAN_W / 2} ${PAN_H + 6} ${PAN_W} ${PAN_H - 12} Z`} />
      </svg>
      <div className="bal-load">{children}</div>
    </div>
  );
}

/**
 * Cân đĩa: vật ở đĩa trái (có ghi khối lượng); chạm quả cân trong khay để đặt lên đĩa phải, chạm quả cân trên đĩa để lấy lại.
 * Đòn cân bị chốt (đứng yên) tới khi bấm "Thả cân": lúc đó cân nghiêng về bên nặng hơn hoặc thăng bằng, rồi mới chấm —
 * thiếu → `balance.too-little`, thừa → `balance.too-much`. Đổi quả cân thì cân chốt lại.
 * Gợi ý bậc 2 hiện tổng trên đĩa phải; bậc 3 làm sáng một nhóm quả cân cân đúng (ít quả nhất).
 */
function BalanceWeigh({ payload, hintLevel, onAnswer }: { payload: BalanceWeighPayload; hintLevel: HintLevel; onAnswer: MiniGameProps<BalanceScalePayload>["onAnswer"] }) {
  const { t } = useTranslation();
  const { object, unit, weights, label } = payload;
  const [placed, setPlaced] = useState<number[]>([]);
  const [released, setReleased] = useState(false);
  const [busy, setBusy] = useState(false);
  const [solved, setSolved] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const total = placed.reduce((s, i) => s + weights[i]!, 0);
  const diff = object.mass - total;
  const tilt = !released ? "0" : diff === 0 ? "level" : diff > 0 ? "left" : "right";
  const deg = tilt === "left" ? TILT_DEG : tilt === "right" ? -TILT_DEG : 0;
  const solution = balanceSet(weights, object.mass) ?? [];
  const ranks = [...new Set(weights)].sort((a, b) => a - b);
  const locked = busy || solved;

  const move = (i: number) => {
    if (locked) return;
    playSfx("pop");
    setReleased(false);
    setPlaced((p) => (p.includes(i) ? p.filter((x) => x !== i) : [...p, i]));
  };
  const release = () => {
    if (locked || placed.length === 0) return;
    playSfx("whoosh");
    setReleased(true);
    setBusy(true);
    const result = diff;
    timer.current = setTimeout(() => {
      setBusy(false);
      if (result === 0) {
        setSolved(true);
        onAnswer({ correct: true });
      } else onAnswer({ correct: false, errorTag: result > 0 ? "balance.too-little" : "balance.too-much" });
    }, BALANCE_MS);
  };

  const weight = (i: number, where: "tray" | "pan") => {
    const w = weights[i]!;
    const text = massText(w, unit);
    const hint = hintLevel >= 3 && where === "tray" && solution.includes(i) && !solved;
    return (
      <button
        key={i}
        type="button"
        className={`bal-weight${hint ? " hint-glow" : ""}`}
        data-rank={ranks.indexOf(w)}
        data-right={solution.includes(i) ? "true" : undefined}
        data-hint={hint ? "true" : undefined}
        aria-label={t("minigame.balanceWeight", { label: text })}
        disabled={locked}
        onClick={() => move(i)}
      >
        <span className="bal-weight-art" aria-hidden="true">
          {text}
        </span>
      </button>
    );
  };

  return (
    <div className="minigame balance-scale" data-tilt={tilt} data-solved={solved ? "true" : undefined}>
      <Stage deg={deg} label={t("minigame.balanceScale", { name: object.name ?? assetDef(object.asset).label })} rightLabel={t("minigame.balancePan")}
        left={
          <span className="bal-object">
            <Asset k={object.asset} size="lg" />
            <span className="bal-tag">{label ?? massText(object.mass, unit)}</span>
          </span>
        }
        right={placed.map((i) => weight(i, "pan"))}
      />
      {hintLevel >= 2 && <p className="bal-total">{t("minigame.balanceTotal", { label: massText(total, unit) })}</p>}
      {released && !busy && (
        <p className="lab-result" role="status">
          {t(tilt === "level" ? "minigame.balanceLevel" : tilt === "left" ? "minigame.balanceLeft" : "minigame.balanceRight")}
        </p>
      )}
      <div className="bal-tray" role="group" aria-label={t("minigame.balanceTray")}>
        {weights.map((_, i) => (placed.includes(i) ? null : weight(i, "tray")))}
      </div>
      <button type="button" className="btn btn-primary" disabled={locked || placed.length === 0} onClick={release}>
        {t("minigame.balanceRelease")}
      </button>
    </div>
  );
}

/** Khung cân: cột, đòn cân xoay `deg` độ (dương: bên trái hạ), hai đĩa treo. */
function Stage({ deg, label, left, right, rightLabel }: { deg: number; label: string; left: React.ReactNode; right: React.ReactNode; rightLabel?: string }) {
  return (
    <div className="bal-stage" aria-label={label} role="group">
      <svg className="bal-frame" viewBox="0 0 400 250" aria-hidden="true">
        <path className="bal-post" d={`M${PIVOT.x - 8} ${PIVOT.y} L${PIVOT.x - 14} 228 L${PIVOT.x + 14} 228 L${PIVOT.x + 8} ${PIVOT.y} Z`} />
        <ellipse className="bal-base" cx={PIVOT.x} cy="234" rx="70" ry="12" />
        <g className="bal-beam" style={{ transform: `rotate(${-deg}deg)`, transformOrigin: `${PIVOT.x}px ${PIVOT.y}px` }}>
          <rect x={PIVOT.x - HALF - 6} y={PIVOT.y - 6} width={HALF * 2 + 12} height="12" rx="6" />
          <polygon className="bal-needle" points={`${PIVOT.x - 6},${PIVOT.y} ${PIVOT.x + 6},${PIVOT.y} ${PIVOT.x},${PIVOT.y + 46}`} />
        </g>
        <circle className="bal-pivot" cx={PIVOT.x} cy={PIVOT.y} r="9" />
      </svg>
      <Pan side={-1} deg={deg}>
        {left}
      </Pan>
      <Pan side={1} deg={deg} label={rightLabel}>
        {right}
      </Pan>
    </div>
  );
}

/**
 * So sánh (Mầm): hai vật trên hai đĩa, cân chốt. Bé chạm vật nặng hơn (`ask: heavier`) hoặc nhẹ hơn; cân thả ra nghiêng
 * về vật nặng, rồi chấm (`length.compare` khi sai). Sai thì cân vẫn nghiêng — bé thấy và chạm lại. Gợi ý bậc 3 làm sáng đáp án.
 */
function BalanceCompare({ payload, hintLevel, onAnswer }: { payload: Extract<BalanceScalePayload, { compare: unknown }>; hintLevel: HintLevel; onAnswer: MiniGameProps<BalanceScalePayload>["onAnswer"] }) {
  const { t } = useTranslation();
  const { left, right, heavier, ask } = payload.compare;
  const answer = ask === "heavier" ? heavier : heavier === "left" ? "right" : "left";
  const [released, setReleased] = useState(false);
  const [busy, setBusy] = useState(false);
  const [solved, setSolved] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const deg = released ? (heavier === "left" ? TILT_DEG : -TILT_DEG) : 0;
  const name = (x: { asset: string; name?: string }) => x.name ?? assetDef(x.asset).label;

  const choose = (side: "left" | "right") => {
    if (busy || solved) return;
    playSfx("whoosh");
    setReleased(true);
    setBusy(true);
    timer.current = setTimeout(() => {
      setBusy(false);
      if (side === answer) {
        setSolved(true);
        onAnswer({ correct: true });
      } else onAnswer({ correct: false, errorTag: "length.compare" });
    }, BALANCE_MS);
  };
  const thing = (side: "left" | "right") => {
    const x = side === "left" ? left : right;
    const hint = hintLevel >= 3 && side === answer && !solved;
    return (
      <button
        type="button"
        className={`bal-pick${hint ? " hint-glow" : ""}`}
        data-right={side === answer ? "true" : undefined}
        data-hint={hint ? "true" : undefined}
        disabled={busy || solved}
        aria-label={name(x)}
        onClick={() => choose(side)}
      >
        <Asset k={x.asset} size="lg" decorative />
      </button>
    );
  };

  return (
    <div className="minigame balance-scale" data-tilt={!released ? "0" : heavier} data-solved={solved ? "true" : undefined}>
      <Stage deg={deg} label={t("minigame.balanceCompare", { left: name(left), right: name(right) })} left={thing("left")} right={thing("right")} />
      {released && !busy && (
        <p className="lab-result" role="status">
          {t("minigame.balanceHeavier", { name: name(heavier === "left" ? left : right) })}
        </p>
      )}
    </div>
  );
}

/** Cân đĩa: chế độ cân (đặt quả cân) hoặc so sánh hai vật (Mầm). */
function BalanceScale({ item, hintLevel, onAnswer }: MiniGameProps<BalanceScalePayload>) {
  const p = item.payload;
  return "compare" in p ? <BalanceCompare payload={p} hintLevel={hintLevel} onAnswer={onAnswer} /> : <BalanceWeigh payload={p} hintLevel={hintLevel} onAnswer={onAnswer} />;
}

export const balanceScalePlugin: MiniGamePlugin<BalanceScalePayload> = {
  type: "balance-scale",
  payloadSchema: BalanceScalePayloadSchema,
  Component: BalanceScale,
};
