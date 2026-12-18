/**
 * Bộ phận dùng chung của nhân vật hoạt hình: gradient, mắt, lông mày, má, miệng, nước mắt.
 * Mỗi phần mang class `char-*` để `character.css` tạo chuyển động theo `data-mood` của SVG gốc.
 */
import { ART } from "../../../assets/art.generated";
import { CUSTOM_ART } from "../../../assets/custom-art";

export type Mood = "idle" | "cheer" | "dance" | "sad" | "think" | "talk" | "sleep" | "wow" | "wave" | "cast";
export const MOODS: readonly Mood[] = ["idle", "cheer", "dance", "sad", "think", "talk", "sleep", "wow", "wave", "cast"];

export type Palette = {
  body: string;
  light: string;
  shade: string;
  line: string;
  belly: string;
  bellyLine: string;
  accent: string;
  accentLine: string;
  extra: string;
  extraLight: string;
  cheek: string;
  iris: string;
};

/** Lấy `url(#…)` của gradient theo tiền tố riêng mỗi nhân vật (tránh trùng id khi nhiều nhân vật trên màn). */
export const paint = (id: string) => (name: "body" | "belly" | "extra" | "accent" | "sclera" | "iris" | "cheek" | "flame") => `url(#${id}-${name})`;

/** Đối xứng một path (chỉ lệnh tuyệt đối có cặp x y: M L C Q S T Z) qua trục giữa x = 60. */
export const mirror = (d: string) => d.replace(/(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)/g, (_, x: string, y: string) => `${+(120 - Number(x)).toFixed(2)} ${y}`);

export function Defs({ id, p }: { id: string; p: Palette }) {
  return (
    <defs>
      <radialGradient id={`${id}-body`} cx="35%" cy="28%" r="85%">
        <stop offset="0" stopColor={p.light} />
        <stop offset="0.5" stopColor={p.body} />
        <stop offset="1" stopColor={p.shade} />
      </radialGradient>
      <radialGradient id={`${id}-belly`} cx="40%" cy="30%" r="80%">
        <stop offset="0" stopColor="#ffffff" />
        <stop offset="0.6" stopColor={p.belly} />
        <stop offset="1" stopColor={p.belly} />
      </radialGradient>
      <linearGradient id={`${id}-extra`} x1="0" y1="0" x2="0.4" y2="1">
        <stop offset="0" stopColor={p.extraLight} />
        <stop offset="1" stopColor={p.extra} />
      </linearGradient>
      <linearGradient id={`${id}-accent`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#fff7d6" />
        <stop offset="0.35" stopColor={p.accent} />
        <stop offset="1" stopColor={p.accentLine} />
      </linearGradient>
      <linearGradient id={`${id}-sclera`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#d7e0ec" />
        <stop offset="0.4" stopColor="#ffffff" />
      </linearGradient>
      <radialGradient id={`${id}-iris`} cx="50%" cy="70%" r="65%">
        <stop offset="0" stopColor="#fff7cc" />
        <stop offset="0.45" stopColor={p.iris} />
        <stop offset="1" stopColor={p.line} />
      </radialGradient>
      <radialGradient id={`${id}-cheek`}>
        <stop offset="0" stopColor={p.cheek} stopOpacity="0.85" />
        <stop offset="1" stopColor={p.cheek} stopOpacity="0" />
      </radialGradient>
      <linearGradient id={`${id}-flame`} x1="0" y1="1" x2="0" y2="0">
        <stop offset="0" stopColor="#ef4444" />
        <stop offset="0.5" stopColor="#f97316" />
        <stop offset="1" stopColor="#fde047" />
      </linearGradient>
    </defs>
  );
}

const happy = (m: Mood) => m === "cheer" || m === "dance";

export function Eye({ id, p, cx, cy, r, mood }: { id: string; p: Palette; cx: number; cy: number; r: number; mood: Mood }) {
  const u = paint(id);
  if (mood === "sleep") {
    return (
      <g stroke={p.line} strokeWidth={2.6} strokeLinecap="round" fill="none">
        {/* viền sáng để mắt nhắm vẫn rõ trên mảng lông tối (gấu trúc) */}
        <path d={`M${cx - r} ${cy} Q${cx} ${cy + r * 0.8} ${cx + r} ${cy}`} stroke="#ffffff" strokeWidth={4.4} opacity={0.75} />
        <path d={`M${cx - r} ${cy} Q${cx} ${cy + r * 0.8} ${cx + r} ${cy}`} />
        <path d={`M${cx - r * 0.6} ${cy + r * 0.45} L${cx - r * 0.85} ${cy + r * 0.85} M${cx + r * 0.6} ${cy + r * 0.45} L${cx + r * 0.85} ${cy + r * 0.85}`} strokeWidth={1.6} />
      </g>
    );
  }
  if (happy(mood)) {
    return <path d={`M${cx - r} ${cy + r * 0.35} Q${cx} ${cy - r * 1.05} ${cx + r} ${cy + r * 0.35}`} stroke={p.line} strokeWidth={3} strokeLinecap="round" fill="none" />;
  }
  const R = mood === "wow" ? r * 1.15 : r;
  const iris = mood === "wow" ? 0.46 : 0.64;
  const pupil = mood === "wow" ? 0.22 : 0.34;
  return (
    <g className="char-eye">
      <ellipse cx={cx} cy={cy} rx={R} ry={R * 1.12} fill={u("sclera")} stroke={p.line} strokeWidth={2} />
      <g className="char-pupil">
        <circle cx={cx} cy={cy + R * 0.12} r={R * iris} fill={u("iris")} />
        <circle cx={cx} cy={cy + R * 0.12} r={R * pupil} fill="#111827" />
        <circle cx={cx - R * 0.22} cy={cy - R * 0.2} r={R * 0.21} fill="#ffffff" />
        <circle cx={cx + R * 0.22} cy={cy + R * 0.36} r={R * 0.09} fill="#ffffff" />
      </g>
    </g>
  );
}

/** Lông mày chỉ hiện khi có biểu cảm (buồn, nghĩ, ngạc nhiên) để mặt "đọc" được cảm xúc. */
export function Brows({ p, x1, x2, y, r, mood }: { p: Palette; x1: number; x2: number; y: number; r: number; mood: Mood }) {
  const top = y - r * 1.45;
  let d: string | null = null;
  if (mood === "sad") d = `M${x1 - r} ${top + 3} L${x1 + r * 0.7} ${top - 1.5} M${x2 + r} ${top + 3} L${x2 - r * 0.7} ${top - 1.5}`;
  if (mood === "think") d = `M${x1 - r * 0.8} ${top + 1} L${x1 + r * 0.8} ${top + 1} M${x2 - r * 0.8} ${top - 1} Q${x2} ${top - 5} ${x2 + r * 0.8} ${top - 1}`;
  // cast: lông mày chụm xuống giữa — vẻ quyết tâm khi tung chiêu
  if (mood === "cast") d = `M${x1 - r} ${top - 2} L${x1 + r * 0.7} ${top + 3} M${x2 + r} ${top - 2} L${x2 - r * 0.7} ${top + 3}`;
  if (mood === "wow") d = `M${x1 - r * 0.8} ${top - 1} Q${x1} ${top - 6} ${x1 + r * 0.8} ${top - 1} M${x2 - r * 0.8} ${top - 1} Q${x2} ${top - 6} ${x2 + r * 0.8} ${top - 1}`;
  if (!d) return null;
  return <path className="char-brows" d={d} stroke={p.line} strokeWidth={2.6} strokeLinecap="round" fill="none" />;
}

export function Cheeks({ id, x1, x2, y }: { id: string; x1: number; x2: number; y: number }) {
  return (
    <g fill={paint(id)("cheek")}>
      <ellipse cx={x1} cy={y} rx={6.5} ry={4} />
      <ellipse cx={x2} cy={y} rx={6.5} ry={4} />
    </g>
  );
}

const MOUTH = "#7f1d1d";
const TONGUE = "#fb7185";

export function Mouth({ p, x, y, mood }: { p: Palette; x: number; y: number; mood: Mood }) {
  switch (mood) {
    case "cheer":
    case "dance":
    case "wave":
    case "cast":
      return (
        <g className="char-mouth">
          <path d={`M${x - 9} ${y - 1} Q${x} ${y + 15} ${x + 9} ${y - 1} Z`} fill={MOUTH} stroke={p.line} strokeWidth={2} strokeLinejoin="round" />
          <path d={`M${x - 5} ${y + 7.5} Q${x} ${y + 3.5} ${x + 5} ${y + 7.5} Q${x} ${y + 12} ${x - 5} ${y + 7.5} Z`} fill={TONGUE} />
        </g>
      );
    case "talk":
      return (
        <g className="char-mouth char-mouth-talk">
          <ellipse cx={x} cy={y + 3} rx={5.5} ry={5} fill={MOUTH} stroke={p.line} strokeWidth={2} />
          <ellipse cx={x} cy={y + 5.5} rx={3.2} ry={2} fill={TONGUE} />
        </g>
      );
    case "wow":
      return <ellipse className="char-mouth" cx={x} cy={y + 4} rx={4.2} ry={5.5} fill={MOUTH} stroke={p.line} strokeWidth={2} />;
    case "sad":
      return <path className="char-mouth" d={`M${x - 7} ${y + 6} Q${x} ${y - 1} ${x + 7} ${y + 6}`} stroke={p.line} strokeWidth={2.6} fill="none" strokeLinecap="round" />;
    case "think":
      return <path className="char-mouth" d={`M${x - 4} ${y + 4} Q${x + 1} ${y + 1} ${x + 6} ${y + 3}`} stroke={p.line} strokeWidth={2.6} fill="none" strokeLinecap="round" />;
    case "sleep":
      return <ellipse className="char-mouth char-mouth-sleep" cx={x} cy={y + 3} rx={2.6} ry={2.2} fill={MOUTH} />;
    default:
      return <path className="char-mouth" d={`M${x - 7.5} ${y} Q${x} ${y + 8} ${x + 7.5} ${y}`} stroke={p.line} strokeWidth={2.6} fill="none" strokeLinecap="round" />;
  }
}

export function Tear({ x, y }: { x: number; y: number }) {
  return <path className="char-tear" d={`M${x} ${y} C${x - 2.4} ${y + 3.5} ${x - 2.4} ${y + 6} ${x} ${y + 6.5} C${x + 2.4} ${y + 6} ${x + 2.4} ${y + 3.5} ${x} ${y} Z`} fill="#7dd3fc" stroke="#0284c7" strokeWidth={1} />;
}

/** Ba chấm suy nghĩ nổi lên cạnh đầu. */
export function ThinkDots({ x, y }: { x: number; y: number }) {
  return (
    <g className="char-think-dots" fill="#ffffff" stroke="#94a3b8" strokeWidth={1.2}>
      <circle cx={x} cy={y} r={2.4} />
      <circle cx={x + 6} cy={y - 6} r={3.4} />
      <circle cx={x + 14} cy={y - 13} r={4.6} />
    </g>
  );
}

/** Bóng sáng trên đỉnh đầu: làm khối tròn trông "bóng bẩy" như hoạt hình. */
export function Shine({ x, y, rx = 8, ry = 4.5 }: { x: number; y: number; rx?: number; ry?: number }) {
  return <ellipse cx={x} cy={y} rx={rx} ry={ry} fill="#ffffff" opacity={0.4} transform={`rotate(-22 ${x} ${y})`} />;
}

export type Slot = "head" | "eyes" | "neck";
export type Anchor = { x: number; y: number; w: number };

/** Phụ kiện vẽ ngay trong SVG để đi theo đầu/thân khi nhân vật chuyển động. */
export function AccessoryArt({ asset, slot, at }: { asset: string; slot: Slot; at: Anchor }) {
  const svg = CUSTOM_ART[asset] ?? ART[asset];
  if (!svg) return null;
  const sized = svg.replace("<svg ", `<svg x="${at.x - at.w / 2}" y="${at.y - at.w / 2}" width="${at.w}" height="${at.w}" `);
  return <g className={`companion-accessory acc-${slot}`} data-accessory={asset} dangerouslySetInnerHTML={{ __html: sized }} />;
}
