import { useTranslation } from "react-i18next";
import { ThermometerReadPayloadSchema } from "../../content/payloads";
import type { ThermometerReadPayload } from "../../content/types";
import { Asset } from "../../shell/components/Asset";
import { ChoiceGrid } from "../shared/ChoiceGrid";
import type { MiniGamePlugin, MiniGameProps } from "../types";

/** Khung vẽ dọc: ống từ `TOP` xuống `BOTTOM`, bầu tròn ở dưới cùng. */
const W = 150;
const TOP = 16;
const BOTTOM = 300;
const TUBE_X = 58;

/** Nhiệt kế vẽ SVG — dùng cho mini-game, form soạn câu và phiếu in. `near`: tô vạch có số (gợi ý bậc 2). */
export function ThermoSvg({ min, max, step, value, label, near }: { min: number; max: number; step: number; value: number; label: string; near?: number }) {
  const y = (deg: number) => BOTTOM - ((deg - min) / (max - min)) * (BOTTOM - TOP);
  const ticks = Array.from({ length: (max - min) / step + 1 }, (_, i) => min + i * step);
  return (
    <svg viewBox={`0 0 ${W} ${BOTTOM + 44}`} role="img" aria-label={label} className="thermo-svg">
      <rect x={TUBE_X - 11} y={TOP - 10} width={22} height={BOTTOM - TOP + 24} rx={11} className="thermo-glass" />
      <circle cx={TUBE_X} cy={BOTTOM + 22} r={20} className="thermo-glass" />
      <circle cx={TUBE_X} cy={BOTTOM + 22} r={14} className="thermo-liquid" />
      <rect data-column data-level={(value - min) / (max - min)} x={TUBE_X - 5} y={y(value)} width={10} height={BOTTOM + 14 - y(value)} className="thermo-liquid" />
      {ticks.map((deg) => {
        const big = deg % 10 === 0;
        const mid = !big && deg % 5 === 0;
        return <line key={deg} data-tick x1={TUBE_X + 14} x2={TUBE_X + (big ? 34 : mid ? 28 : 22)} y1={y(deg)} y2={y(deg)} className="thermo-tick" />;
      })}
      {ticks
        .filter((deg) => deg % 10 === 0)
        .map((deg) => (
          <text key={deg} data-deg={deg} x={TUBE_X + 40} y={y(deg) + 6} className="thermo-num">
            {deg}
          </text>
        ))}
      {near !== undefined && <line data-near={near} x1={TUBE_X - 16} x2={TUBE_X + 38} y1={y(near)} y2={y(near)} className="thermo-near" />}
    </svg>
  );
}

/**
 * Đọc nhiệt kế: cột đỏ dâng tới `value` trên thang có số ở mỗi 10 độ, mỗi vạch nhỏ `step` độ.
 * Lỗi hay gặp: coi mỗi vạch nhỏ là 1 độ khi thang chia 2 hoặc 5 độ.
 * Gợi ý bậc 2 tô vạch có số ngay dưới đỉnh cột đỏ ("bắt đầu từ 20, đếm lên").
 */
function ThermometerRead({ item, hintLevel, onAnswer }: MiniGameProps<ThermometerReadPayload>) {
  const { t } = useTranslation();
  const { min, max, step, value, context, choices, answerId } = item.payload;
  const near = Math.floor(value / 10) * 10;
  const label = context ? t("minigame.thermoOf", { what: context.label, min, max, step }) : t("minigame.thermo", { min, max, step });

  return (
    <div className="minigame thermometer-read">
      <figure className="thermo-figure">
        {context && (
          <div className="thermo-context">
            <Asset k={context.asset} size="lg" decorative />
            <span>{context.label}</span>
          </div>
        )}
        <ThermoSvg min={min} max={max} step={step} value={value} label={label} near={hintLevel >= 2 ? near : undefined} />
        <figcaption className="thermo-unit">{t("minigame.thermoUnit")}</figcaption>
      </figure>
      <ChoiceGrid choices={choices} answerId={answerId} hintLevel={hintLevel} onAnswer={onAnswer} />
    </div>
  );
}

export const thermometerReadPlugin: MiniGamePlugin<ThermometerReadPayload> = {
  type: "thermometer-read",
  payloadSchema: ThermometerReadPayloadSchema,
  Component: ThermometerRead,
};
