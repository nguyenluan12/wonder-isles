import { useTranslation } from "react-i18next";
import { RulerReadPayloadSchema } from "../../content/payloads";
import type { RulerReadPayload } from "../../content/types";
import { Asset } from "../../shell/components/Asset";
import { ChoiceGrid } from "../shared/ChoiceGrid";
import type { MiniGamePlugin, MiniGameProps } from "../types";

/** Khung vẽ: mỗi xăng-ti-mét rộng `CM` đơn vị, chừa lề hai bên cho số 0 và số cuối. */
const CM = 24;
const PAD = 14;
/** Vật có đầu nhọn (vẽ như bút); vật khác là thanh bo tròn. */
const POINTED = new Set(["pencil", "crayon"]);

/** Cây thước 0–max(10, cuối) cm với vật nằm từ vạch `start`; `edges` tô vạch đầu và vạch cuối. Dùng cả trên phiếu in. */
export function RulerSvg({
  asset,
  label,
  start,
  length,
  edges,
}: {
  asset: string;
  label: string;
  start: number;
  length: number;
  edges: boolean;
}) {
  const { t } = useTranslation();
  const end = start + length;
  const marks = Math.max(10, end);
  const width = marks * CM + PAD * 2;
  const x = (cm: number) => PAD + cm * CM;
  return (
    <svg
      viewBox={`0 0 ${width} 96`}
      role="img"
      aria-label={t("minigame.ruler", { label, start, end })}
      className="ruler-svg"
    >
      {/* Vật: một thanh màu từ vạch đầu đến vạch cuối, đầu nhọn như bút chì. */}
      <g data-object>
        {POINTED.has(asset) ? (
          <>
            <rect
              x={x(start)}
              y={10}
              width={length * CM - 10}
              height={18}
              rx={4}
              className="ruler-object"
            />
            <polygon
              points={`${x(end) - 10},10 ${x(end)},19 ${x(end) - 10},28`}
              className="ruler-object-tip"
            />
          </>
        ) : (
          <rect
            x={x(start)}
            y={10}
            width={length * CM}
            height={18}
            rx={9}
            className="ruler-object"
          />
        )}
      </g>
      <rect
        x={4}
        y={36}
        width={width - 8}
        height={56}
        rx={8}
        className="ruler-body"
      />
      {Array.from({ length: marks * 2 + 1 }, (_, i) => {
        const cm = i / 2;
        const whole = i % 2 === 0;
        return (
          <line
            key={i}
            x1={x(cm)}
            x2={x(cm)}
            y1={36}
            y2={whole ? 58 : 48}
            className="ruler-tick"
          />
        );
      })}
      {Array.from({ length: marks + 1 }, (_, cm) => (
        <text
          key={cm}
          data-cm={cm}
          x={x(cm)}
          y={78}
          textAnchor="middle"
          className="ruler-num"
          // Thước dài bị thu nhỏ trên điện thoại: chữ số to hơn để vẫn dễ đọc.
          style={marks > 12 ? { fontSize: 16 } : undefined}
        >
          {cm}
        </text>
      ))}
      {edges &&
        [start, end].map((cm) => (
          <line
            key={`edge-${cm}`}
            data-edge={cm}
            x1={x(cm)}
            x2={x(cm)}
            y1={6}
            y2={60}
            className="ruler-edge"
          />
        ))}
    </svg>
  );
}

/**
 * Đọc thước: vật nằm trên thước kẻ từ vạch `start` đến vạch `start + length`.
 * Bé chọn độ dài; chọn số ở đầu vật (quên trừ vạch bắt đầu) là lỗi đọc thước.
 * Gợi ý bậc 2 tô vạch đầu và vạch cuối của vật.
 */
function RulerRead({
  item,
  hintLevel,
  onAnswer,
}: MiniGameProps<RulerReadPayload>) {
  const { t } = useTranslation();
  const { asset, label, start, length, choices, answerId } = item.payload;

  return (
    <div className="minigame ruler-read">
      <figure className="ruler-figure">
        <Asset k={asset} size="md" decorative />
        <RulerSvg
          asset={asset}
          label={label}
          start={start}
          length={length}
          edges={hintLevel >= 2}
        />
        <figcaption className="ruler-unit">
          {t("minigame.rulerUnit")}
        </figcaption>
      </figure>
      <ChoiceGrid
        choices={choices}
        answerId={answerId}
        hintLevel={hintLevel}
        onAnswer={onAnswer}
      />
    </div>
  );
}

export const rulerReadPlugin: MiniGamePlugin<RulerReadPayload> = {
  type: "ruler-read",
  payloadSchema: RulerReadPayloadSchema,
  Component: RulerRead,
};
